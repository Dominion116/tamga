import { useEffect, useRef, useState } from 'react';
import type { NpcId } from '@tamga/content';
import { NPC_NAMES } from '@tamga/content';
import { PixelButton, PixelChoice, PixelSlider } from '../../components/ui';
import { changeWax } from '../../state/actions';
import { useStore } from '../../state/store';
import { refreshCoins } from '../../wallet/cusdt';
import type { RevealResult, Seat, TableRef } from '../engine';
import { engines } from '../engines';
import { useTableFrame } from '../trouble';
import { MAX_GIFT } from '../mock/giftRing';
import { LampReading, TableSeat, TamgaToken, TurnBanner, UnderTheHood, UnsealCeremony } from '../kit';
import type { FinishTable } from './LongWickBoard';
import { idle, useTable } from './useTable';
import styles from './boards.module.css';

const RING_NPCS: readonly NpcId[] = ['wren', 'tamsin', 'orrin', 'hesper', 'marrow', 'grell', 'ossery', 'pell'];
const SEATS: readonly Seat[] = RING_NPCS.map((npc, i) => ({ name: npc === 'wren' ? 'Wren' : NPC_NAMES[npc], kind: i === 0 ? 'player' : 'npc', npc }));
const ORRIN = RING_NPCS.indexOf('orrin');

const NPC_DELAY = 900;
const LINK_DELAY = 1400;

/**
 * What Orrin's giver says when that link unseals (story bible Chapter 5): whoever the Moon Well
 * drew, the scene has a line for them.
 */
const TO_ORRIN: Record<NpcId, string> = {
  wren: 'You gave Orrin his present. “Thank you, Wren,” he says. “For this, and for knocking.”',
  tamsin: 'Orrin’s present came from Tamsin. He laughs for the first time in years.',
  hesper: 'Orrin’s present came from his mother. “Open it, dear,” says Hesper. “It’s a surprise.”',
  marrow: 'Orrin’s present came from Captain Marrow. “Don’t thank me,” she says. “Just let my ship trade.”',
  grell: 'Orrin’s present came from Grell. “I wrapped it myself,” he says. “I didn’t inspect it once.”',
  ossery: 'Orrin’s present came from Mother Ossery. “Come back to the market,” she says. “We’ve missed you.”',
  pell: 'Orrin’s present came from Inspector Pell. “I hope you like it, sir,” he says. “It isn’t see-through.”',
  orrin: '',
  ledger: '',
  silas: '',
  tuck: '',
  nell: '',
};

/**
 * The ring waits overnight in the Well while Wren carries the gifts (PRD §5.11 Board 5, step 4):
 * the table is kept between the evening and the morning. The MockEngine forgets it on a reload, and
 * then the Well turns it again in the morning; on the chain (Phase 12) it simply waits.
 */
let evening: TableRef<'giftRing'> | null = null;

export type RingPart = 'evening' | 'waiting' | 'morning';

/** Which sitting this is, from the story so far. */
export function ringPart(done: readonly string[]): RingPart {
  if (!done.includes('ch3-gift-ring')) return 'evening';
  return done.includes('ch3-last-seal') ? 'morning' : 'waiting';
}

/**
 * The Gift Ring (PRD §5.11 Board 5, story bible Chapter 5): eight seats round the Midwinter tree.
 * In the evening the ring forms, each giver reads their receiver by their own lamp, and gifts are
 * sealed. In the morning everyone seals a guess, and the ring unseals link by link.
 */
export function GiftRingBoard({ onFinish }: { onFinish: FinishTable }) {
  const done = useStore((s) => s.progress.current?.completedObjectives ?? NONE);
  const part = ringPart(done);
  if (part === 'waiting') {
    return (
      <div className={styles.board}>
        <p className={styles.kicker}>The presents are ready.</p>
        <p className={styles.text}>You will find out who gave what on Midwinter morning. First, deliver the three presents and the letter.</p>
        <div className={styles.actions}>
          <PixelButton variant="candle" size="sm" autoFocus onClick={() => onFinish(false, { game: 'giftRing', table: 'waiting', outcome: '', reveals: [] })}>
            Continue the story
          </PixelButton>
        </div>
      </div>
    );
  }
  return <RingTable part={part} onFinish={onFinish} />;
}

const NONE: readonly string[] = [];

function RingTable({ part, onFinish }: { part: Exclude<RingPart, 'waiting'>; onFinish: FinishTable }) {
  const rejoin = useRef(part === 'morning' ? evening : null);
  const t = useTable(engines.giftRing, () => ({ seats: SEATS }), {
    existing: rejoin.current,
    keep: true,
    onOpen: (ref) => {
      evening = ref;
    },
  });
  const wax = useStore((s) => s.progress.current?.wax ?? 0);
  // On the live network the coins are real cUSDT in the player's wallet: read them, never count them here.
  const live = useTableFrame().mode === 'chain';
  useEffect(() => {
    if (live) void refreshCoins();
  }, [live]);
  const [gift, setGift] = useState(2);
  const [guess, setGuess] = useState(1);
  const [link, setLink] = useState<string | null>(null);
  const [final, setFinal] = useState<RevealResult | null>(null);
  const [received, setReceived] = useState(false);
  const [stamped, setStamped] = useState(false);
  const table = t.state;
  const lost = part === 'morning' && !rejoin.current;

  // The Well turns in batches; the other seats give; in the morning the links unseal one by one.
  useEffect(() => {
    if (!table || !idle(t) || final) return;
    const step = (() => {
      if (table.phase === 'forming') return () => t.act({ type: 'form' });
      if (table.phase === 'gifts' && table.gifted.includes(0)) return () => t.act({ type: 'others' });
      if (table.phase === 'night' && part === 'morning') return () => t.act({ type: 'morning' });
      if (table.phase === 'unsealing' && table.links.length < table.seats.length)
        return () => t.act({ type: 'unsealLink' }).then((r) => r?.reveal && setLink(r.reveal.value));
      if (table.phase === 'unsealing') return () => t.act({ type: 'score' });
      return null;
    })();
    if (!step) return;
    const timer = setTimeout(() => void step(), table.phase === 'unsealing' ? LINK_DELAY : NPC_DELAY);
    return () => clearTimeout(timer);
  });

  useEffect(() => {
    if (!table || table.phase !== 'done' || final || !idle(t)) return;
    void t.reveal().then((r) => r && setFinal(r));
  });

  if (!table) return <TurnBanner text="" stage="sealing" />;

  const name = (seat: number) => table.seats[seat]?.name ?? '?';
  const orrinLink = table.links.find((l) => l.receiver === ORRIN);
  const turnText =
    table.phase === 'forming'
      ? `The Moon Well is choosing… (${table.batches}/${table.batchesNeeded})`
      : table.phase === 'gifts'
        ? 'See who you give to, then choose a present.'
        : table.phase === 'night'
          ? 'All the presents are ready.'
          : table.phase === 'guess'
            ? 'Who gave you your present? Make a guess.'
            : table.phase === 'unsealing'
              ? 'Revealing who gave to whom…'
              : 'Everything has been revealed.';

  const sealGift = () => {
    const amount = Math.max(1, Math.min(gift, wax, MAX_GIFT));
    if (!live) changeWax(-amount);
    void t.act({ type: 'gift', amount }).then(() => {
      if (live) void refreshCoins();
    });
  };

  const finish = (won: boolean) => {
    const txs = table.txs.filter((tx) => (part === 'evening' ? /batch 4|seals a gift/ : /gives to|scored|proven/).test(tx.label)).slice(-4);
    onFinish(won, {
      game: 'giftRing',
      table: table.id,
      outcome: part === 'evening' ? 'Eight people were matched in secret, and nobody got their own name' : final?.value ?? '',
      reveals: txs.map((tx) => ({ txHash: tx.hash, label: tx.label })),
      mock: txs.some((tx) => tx.mock) || undefined,
    });
  };

  return (
    <div className={styles.board}>
      <div className={styles.topRow}>
        <TurnBanner text={turnText} stage={table.stage} />
        <span className={styles.stat}>You have: {wax} {wax === 1 ? 'coin' : 'coins'}</span>
      </div>
      {lost && table.phase !== 'unsealing' && table.phase !== 'done' && (
        <p className={styles.note}>This practice game was reset when the page reloaded, so the names are being matched again.</p>
      )}

      <ol className={styles.ring} aria-label="The eight people in the gift exchange">
        {table.seats.map((seat, i) => {
          const out = table.links.find((l) => l.giver === i);
          return (
            <li key={seat.name} className={styles.ringSeat} style={{ ['--i' as string]: i }} data-open={out ? true : undefined}>
              <TamgaToken size="sm" state={out ? 'revealed' : table.gifted.includes(i) ? 'sealed' : 'reading'} label={seat.name} value={out ? '→' : undefined} />
              <span className={styles.seatLabel}>{seat.name}</span>
              {out && <span className={styles.note}>to {name(out.receiver)}</span>}
            </li>
          );
        })}
      </ol>

      {final && !stamped ? (
        <UnsealCeremony reveal={final} onDone={() => setStamped(true)} />
      ) : final ? (
        <div className={styles.scroll}>
          <p className={styles.kicker}>Happy Midwinter!</p>
          {orrinLink && <p className={styles.text}>{TO_ORRIN[RING_NPCS[orrinLink.giver] ?? 'wren']}</p>}
          <ul className={styles.logList}>
            {table.seats.map((seat, i) => (
              <li key={seat.name}>
                {seat.name}: {table.scores?.[i] ?? 0} {table.scores?.[i] === 1 ? 'point' : 'points'}
                {table.guesses[i] !== null && table.guesses[i] !== undefined ? ` (guessed ${name(table.guesses[i]!)})` : ''}
              </li>
            ))}
          </ul>
          <PixelButton variant="candle" size="sm" autoFocus onClick={() => finish(true)}>
            Continue the story
          </PixelButton>
        </div>
      ) : link ? (
        <div className={styles.pack}>
          <p className={styles.flash}>{link.toLowerCase()}</p>
          {orrinLink && table.links.at(-1) === orrinLink && <p className={styles.text}>{TO_ORRIN[RING_NPCS[orrinLink.giver] ?? 'wren']}</p>}
        </div>
      ) : table.phase === 'gifts' && !table.gifted.includes(0) ? (
        <div className={styles.pack}>
          <LampReading what="See who you give to" read={async () => `Your present is for ${name(Number((await t.readOwn('receiver')) ?? 0n))}.`} disabled={!idle(t)} />
          <PixelSlider label="Coins to give" value={Math.min(gift, Math.max(1, wax))} min={1} max={Math.max(1, Math.min(MAX_GIFT, wax))} onChange={setGift} />
          <PixelButton variant="candle" size="sm" disabled={!idle(t) || wax < 1} onClick={sealGift}>
            Seal the present
          </PixelButton>
          {wax < 1 && <p className={styles.note}>{live ? 'You have no coins left. Ask for more in Settings, then Account.' : 'You have no coins left, but Tamsin will give you one.'}</p>}
          {wax < 1 && !live && (
            <PixelButton variant="glass" size="sm" onClick={() => changeWax(1)}>
              Take one coin
            </PixelButton>
          )}
        </div>
      ) : table.phase === 'night' && part === 'evening' ? (
        <div className={styles.pack}>
          <p className={styles.text}>Every present is sealed. Each person knows only who they give to. Not even Tamsin knows the rest.</p>
          <PixelButton variant="candle" size="sm" autoFocus onClick={() => finish(true)}>
            Continue the story
          </PixelButton>
        </div>
      ) : table.phase === 'guess' ? (
        <div className={styles.pack}>
          {!received && (
            <LampReading
              what="Open your present"
              read={async () => {
                const got = Number((await t.readOwn('gift')) ?? 0n);
                if (live) void refreshCoins();
                else changeWax(got);
                setReceived(true);
                return `${got} ${got === 1 ? 'coin' : 'coins'}! But who is it from?`;
              }}
              disabled={!idle(t)}
            />
          )}
          <PixelChoice label="Who gave it to you?" options={table.seats.slice(1).map((s, i) => ({ value: i + 1, label: s.name }))} value={guess} onChange={setGuess} />
          <PixelButton variant="candle" size="sm" disabled={!idle(t)} onClick={() => void t.act({ type: 'guess', seat: guess })}>
            Make your guess
          </PixelButton>
        </div>
      ) : (
        <p className={styles.flash}>{table.phase === 'forming' ? 'The Moon Well is secretly matching eight names.' : 'Please wait a moment.'}</p>
      )}

      <div className={styles.seats}>
        <TableSeat seat={SEATS[0]!} active={table.phase === 'gifts' || table.phase === 'guess'} />
      </div>
      <UnderTheHood
        contract={table.contract}
        functions={['joinAndDraw()', 'sortBatch(k)', 'receiverOf(seat)', 'confidentialTransfer(to, amount, inputProof)', 'guess(seat, inputProof)', 'finalize(revealId, cleartexts, proof)']}
        handles={table.handles}
        txs={table.txs}
      />
    </div>
  );
}
