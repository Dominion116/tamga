import { useEffect, useRef, useState } from 'react';
import { Glyph, PixelButton, PixelChoice, PixelSlider, PixelToggle, toast } from '../../components/ui';
import type { TableInvite } from '../../net/api';
import { api } from '../../net/api';
import { getSession } from '../../net/session';
import { changeWax } from '../../state/actions';
import { useStore } from '../../state/store';
import { refreshCoins } from '../../wallet/cusdt';
import type { GateOutcome, Goods, RevealResult, Seat, TableRef, TidegateState } from '../engine';
import { GOODS } from '../engine';
import { engines } from '../engines';
import { useTableFrame } from '../trouble';
import { COMPENSATION, FINE, GATES, TOLL } from '../mock/tidegate';
import { SealedHand, TableSeat, TurnBanner, UnderTheHood, UnsealCeremony } from '../kit';
import type { FinishTable } from './LongWickBoard';
import styles from './boards.module.css';

const engine = engines.tidegate;

const SEATS: readonly Seat[] = [
  { name: 'Wren', kind: 'player', npc: 'wren' },
  { name: 'Grell', kind: 'npc', npc: 'grell' },
];

/** A beat before the inspector moves, so his turn can be seen. */
const NPC_DELAY = 900;

const OUTCOME_WORDS: Record<GateOutcome, string> = { waved: 'Let through', tolled: 'Fee paid', honest: 'Label true', lied: 'Caught' };

/**
 * The Tidegate (PRD §5.11 Board 2, story bible Chapter 2): two gates, a crate packed in secret
 * at each, a public slate, and Grell's call. Two press pieces must get through. Losing starts the
 * gates again, with the pieces back in Wren's hands.
 */
export function TidegateBoard({ onFinish }: { onFinish: FinishTable }) {
  const [attempt, setAttempt] = useState(0);
  /** A friend in the inspector's seat (an invite over the API, on Sepolia), instead of Grell. */
  const [withFriend, setWithFriend] = useState(false);
  const restart = (friend: boolean) => {
    setWithFriend(friend);
    setAttempt((n) => n + 1);
  };
  return (
    <TidegateTable
      key={attempt}
      withFriend={withFriend}
      onFinish={onFinish}
      onRetry={() => restart(withFriend)}
      onInvite={() => restart(true)}
      onGrell={() => restart(false)}
    />
  );
}

const FRIEND_SEATS: readonly Seat[] = [SEATS[0]!, { name: 'Your friend', kind: 'friend' }];

interface TableProps {
  withFriend: boolean;
  onFinish: FinishTable;
  onRetry: () => void;
  onInvite: () => void;
  onGrell: () => void;
}

function TidegateTable({ withFriend, onFinish, onRetry, onInvite, onGrell }: TableProps) {
  const [ref, setRef] = useState<TableRef<'tidegate'> | null>(null);
  const [table, setTable] = useState<TidegateState | null>(null);
  const [busy, setBusy] = useState(false);
  const [goods, setGoods] = useState<Goods>('apples');
  const [count, setCount] = useState(4);
  const [piece, setPiece] = useState(true);
  /** What Wren packed: her own crates, known to her (she packed them before sealing). */
  const [packed, setPacked] = useState<boolean[]>([]);
  const [call, setCall] = useState<string | null>(null);
  const [ceremony, setCeremony] = useState<RevealResult | null>(null);
  const [final, setFinal] = useState<RevealResult | null>(null);
  const [invite, setInvite] = useState<TableInvite | 'opening' | null>(withFriend ? 'opening' : null);
  const wax = useStore((s) => s.progress.current?.wax ?? 0);
  // On the live network the coins are real cUSDT in the player's wallet: read them, never count them here.
  const live = useTableFrame().mode === 'chain';
  useEffect(() => {
    if (live) void refreshCoins();
  }, [live]);

  useEffect(() => {
    let alive = true;
    let opened: TableRef<'tidegate'> | null = null;
    let off: (() => void) | null = null;
    void engine.open({ seats: withFriend ? FRIEND_SEATS : SEATS }).then((r) => {
      opened = r;
      if (!alive) {
        engine.close(r);
        return;
      }
      setRef(r);
      off = engine.subscribe(r, setTable);
      if (withFriend) void openInvite(r);
    });
    return () => {
      alive = false;
      off?.();
      if (opened) engine.close(opened);
    };
  }, []);

  /** Registers the friend's seat with the API once the table is on Sepolia; on the stand-in, Grell sits back down. */
  async function openInvite(r: TableRef<'tidegate'>) {
    const back = (body: string) => {
      toast.show({ tone: 'warning', title: 'You will play against Grell', body });
      onGrell();
    };
    try {
      const seat = await engine.chainSeat(r);
      if (!seat) return back('Friends can only join games on the Sepolia network. This is a practice game.');
      const session = getSession();
      if (!session) return back('You need to be online to invite a friend. Check Settings → Account.');
      setInvite(await api.createInvite(session.token, seat.contract, seat.tableId));
    } catch (error) {
      back(error instanceof Error ? error.message : 'The invite could not be created.');
    }
  }

  // Fines, compensation and tolls move sealed Wax in and out of Wren's purse.
  const money = useRef({ fines: 0, compensation: 0, tolls: 0 });
  useEffect(() => {
    if (!table) return;
    const was = money.current;
    const delta = table.compensation - was.compensation - (table.fines - was.fines) - (table.tolls - was.tolls);
    money.current = { fines: table.fines, compensation: table.compensation, tolls: table.tolls };
    if (delta === 0) return;
    if (live) void refreshCoins();
    else changeWax(delta);
  }, [table]);

  const act = async (action: Parameters<typeof engine.act>[1]) => {
    if (!ref) return undefined;
    setBusy(true);
    try {
      return await engine.act(ref, action);
    } catch (error) {
      // Shown on the table's frame; the board stays where it was.
      console.warn(error);
      return undefined;
    } finally {
      setBusy(false);
    }
  };

  // Grell's turns: his call, then (if he inspects) the question to the crate.
  useEffect(() => {
    if (!table || table.stage !== 'ready' || busy || ceremony) return;
    if (table.phase !== 'inspector' && table.phase !== 'inspect') return;
    const timer = setTimeout(() => {
      if (table.phase === 'inspector') {
        void act({ type: 'inspector' }).then((r) => setCall(r?.reveal ? `${inspector} ${r.reveal.value.toLowerCase()}.` : null));
      } else {
        void act({ type: 'ask' }).then((r) => {
          if (r?.reveal) setCeremony(r.reveal);
        });
      }
    }, NPC_DELAY);
    return () => clearTimeout(timer);
  });

  // When the run is over (and any ceremony seen), the gates are settled in the Square.
  useEffect(() => {
    if (!ref || !table || table.phase !== 'done' || ceremony || final || busy) return;
    setBusy(true);
    void engine
      .reveal(ref)
      .then(setFinal)
      .catch((error: unknown) => console.warn(error))
      .finally(() => setBusy(false));
  });

  if (!table) return <TurnBanner text="" stage="sealing" />;

  const inspector = table.seats[1]?.name ?? 'The inspector';

  const seal = async () => {
    setPacked((p) => [...p, piece]);
    setCall(null);
    await act({ type: 'pack', goods, count, piece });
  };

  const turnText =
    table.phase === 'pack'
      ? `Gate ${table.gate + 1} of ${GATES}: pack your crate.`
      : table.phase === 'toll'
        ? `${inspector} asks for a fee of ${TOLL} coins.`
        : table.phase === 'done'
          ? 'That was the last gate.'
          : withFriend
            ? `${inspector} is deciding…`
            : 'Grell’s turn.';

  const finish = () => {
    const txs = [...table.txs].filter((tx) => /honest|lied|decision is revealed|settled/.test(tx.label)).slice(-4);
    onFinish(table.result === 'won', {
      game: 'tidegate',
      table: table.id,
      outcome: `${Math.min(table.piecesThrough, table.piecesNeeded)} of ${table.piecesNeeded} machine ${table.piecesNeeded === 1 ? 'part' : 'parts'} through · fines ${table.fines} · payments ${table.compensation}`,
      reveals: txs.map((tx) => ({ txHash: tx.hash, label: tx.label })),
      mock: txs.some((tx) => tx.mock) || undefined,
    });
  };

  return (
    <div className={styles.board}>
      <div className={styles.topRow}>
        <TurnBanner text={turnText} stage={table.stage} />
        <span className={styles.stat}>
          Parts through: {Math.min(table.piecesThrough, table.piecesNeeded)}/{table.piecesNeeded}
        </span>
        <span className={styles.stat}>You have: {wax} {wax === 1 ? 'coin' : 'coins'}</span>
      </div>

      <ol className={styles.gates} aria-label="The two gates">
        {Array.from({ length: GATES }, (_, i) => {
          const outcome = table.outcomes[i];
          const declared = table.declarations[i];
          return (
            <li key={i} className={styles.gate} data-current={i === table.gate && table.phase !== 'done' ? true : undefined} data-outcome={outcome}>
              <span className={styles.gateName}>Gate {i + 1}</span>
              <span className={styles.slate}>{declared ? `${declared.count} ${declared.goods}` : '—'}</span>
              {outcome && (
                <span className={styles.gateOutcome}>
                  <Glyph name={outcome === 'lied' ? 'cross' : 'check'} /> {OUTCOME_WORDS[outcome]}
                </span>
              )}
            </li>
          );
        })}
      </ol>

      {final ? (
        <div className={styles.scroll}>
          <p className={styles.kicker}>{table.result === 'won' ? 'You did it! The machine is through.' : 'The machine did not get through.'}</p>
          <p className={styles.text}>{final.value}.</p>
          <div className={styles.actions}>
            {table.result === 'won' ? (
              <PixelButton variant="candle" size="sm" autoFocus onClick={finish}>
                Continue the story
              </PixelButton>
            ) : (
              <>
                <PixelButton variant="candle" size="sm" autoFocus onClick={onRetry}>
                  Try again
                </PixelButton>
                <PixelButton variant="glass" size="sm" onClick={finish}>
                  Leave for now
                </PixelButton>
              </>
            )}
          </div>
        </div>
      ) : ceremony ? (
        <UnsealCeremony reveal={ceremony} onDone={() => setCeremony(null)} />
      ) : table.phase === 'pack' ? (
        <div className={styles.pack}>
          {call && <p className={styles.flash}>At the last gate, {call}</p>}
          <PixelChoice label="Label: what is inside?" options={GOODS.map((g) => ({ value: g, label: g }))} value={goods} onChange={setGoods} />
          <PixelSlider label="Label: how many?" value={count} min={1} max={6} onChange={setCount} />
          <PixelToggle label="Hide a machine part inside" checked={piece} onChange={setPiece} />
          <p className={styles.text}>
            Your label says <strong>{count} {goods}</strong>. {piece ? 'A part is hidden inside, so the label is false.' : 'Nothing is hidden, so the label is true.'}
          </p>
          <PixelButton variant="candle" size="sm" disabled={busy || table.stage !== 'ready'} onClick={() => void seal()}>
            Seal the crate
          </PixelButton>
        </div>
      ) : table.phase === 'toll' ? (
        <div className={styles.actions}>
          <PixelButton variant="candle" size="sm" disabled={busy || wax < TOLL} onClick={() => void act({ type: 'pay' })}>
            Pay {TOLL} coins
          </PixelButton>
          <PixelButton variant="glass" size="sm" disabled={busy} onClick={() => void act({ type: 'refuse' })}>
            Refuse (the crate is checked)
          </PixelButton>
        </div>
      ) : (
        <p className={styles.flash}>{call ?? `${inspector} is looking at your crate.`}</p>
      )}

      <div className={styles.seats}>
        <TableSeat seat={table.seats[0] ?? SEATS[0]!} active={table.phase === 'pack' || table.phase === 'toll'}>
          <SealedHand
            label="Your crates"
            items={table.declarations.map((_, i) => ({
              label: `Gate ${i + 1}`,
              state: 'sealed' as const,
              note: packed[i] ? 'part hidden inside' : 'nothing hidden',
            }))}
          />
        </TableSeat>
        <TableSeat seat={table.seats[1] ?? SEATS[1]!} active={table.phase === 'inspector' || table.phase === 'inspect'}>
          {table.phase === 'pack' && !withFriend && (
            <span className={styles.tell} data-twitch={table.twitch || undefined}>
              {table.twitch ? 'His ear twitches. He may check this one.' : 'His ear is still. He may let you pass.'}
            </span>
          )}
          {call && table.phase !== 'pack' && <span className={styles.tell}>{call}</span>}
        </TableSeat>
        {!withFriend && table.gate === 0 && table.phase === 'pack' && table.declarations.length === 0 && (
          <PixelButton variant="glass" size="sm" disabled={busy || table.stage !== 'ready'} onClick={onInvite}>
            Invite a friend to be the inspector
          </PixelButton>
        )}
      </div>
      {invite && (
        <div className={styles.invite}>
          {invite === 'opening' ? (
            <p className={styles.text}>Setting up the game for your friend…</p>
          ) : (
            <>
              <p className={styles.text}>
                Game code <strong>{invite.code}</strong> · link <code>{invite.link}</code>
              </p>
              <PixelButton
                variant="glass"
                size="sm"
                onClick={() => {
                  void navigator.clipboard?.writeText(invite.link);
                  toast.show({ title: 'Link copied', body: 'Send it to your friend. They can play as a guest, as the inspector.' });
                }}
              >
                Copy link
              </PixelButton>
              <PixelButton variant="glass" size="sm" disabled={busy} onClick={onGrell}>
                Play against Grell instead
              </PixelButton>
            </>
          )}
          <p className={styles.note}>Your friend sees your label and decides what to do. They can’t see inside your crate.</p>
        </div>
      )}
      <p className={styles.note}>
        If a false label is checked, you are caught and pay {FINE} coins. If a true label is checked, you get {COMPENSATION} coins.
      </p>
      <UnderTheHood contract={table.contract} functions={['packCrate(goods, count, piece, inputProof)', 'inspectorMove()', 'payToll()', 'inspect()', 'finalize(revealId, cleartexts, proof)', 'settle()']} handles={table.handles} txs={table.txs} />
    </div>
  );
}
