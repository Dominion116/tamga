import { useEffect, useRef, useState } from 'react';
import { PixelButton } from '../../components/ui';
import { changeWax } from '../../state/actions';
import type { SealedResult } from '../../state/progress';
import { useStore } from '../../state/store';
import { refreshCoins } from '../../wallet/cusdt';
import type { LongWickState, RevealResult, Seat, TableRef, WickBand } from '../engine';
import { WICK_BANDS } from '../engine';
import { engines } from '../engines';
import { useTableFrame } from '../trouble';
import { LampReading, MoonWellDraw, TableSeat, TamgaToken, TurnBanner, UnderTheHood, UnsealCeremony } from '../kit';
import styles from './boards.module.css';

export type FinishTable = (won: boolean, result: Omit<SealedResult, 'chapter' | 'at'>) => void;

const engine = engines.longWick;

const SEATS: readonly Seat[] = [
  { name: 'Wren', kind: 'player', npc: 'wren' },
  { name: 'Nell', kind: 'npc', npc: 'nell' },
  { name: 'Tuck', kind: 'npc', npc: 'tuck' },
  { name: 'Ossery', kind: 'npc', npc: 'ossery' },
];

const SPARK_COST = 1;
const READ_COST = 30;
/** A beat before each of the crowd's sparks, so the turns can be followed. */
const NPC_DELAY = 900;

const BAND_WORDS: Record<WickBand, string> = {
  long: 'Long. More than half is left.',
  low: 'Low. Less than half is left.',
  embers: 'Almost gone. Any turn could be the last.',
};

/** Under glass, the way it was: the wick in plain sight, and the Bureau's runner sniping the end. */
const GLASS_STEPS = [
  { left: 100, text: 'Everyone can see the wick. It is 100 long.' },
  { left: 69, text: 'Nell pays a coin and burns 31. Everyone can see that 69 is left.' },
  { left: 42, text: 'Tuck pays a coin and burns 27. Now 42 is left.' },
  { left: 12, text: 'A neighbour pays a coin and burns 30. Only 12 is left.' },
  { left: 12, text: 'Now a Bureau player steps in. He was waiting for this moment.' },
  { left: 0, text: 'He pays one coin, burns the last 12 and takes the whole pot. That isn’t fair.' },
] as const;

/**
 * The Long Wick (PRD §5.11 Board 1, story bible Chapter 1). Pell's challenge runs it twice: first
 * under glass, the old way, then sealed, with the wick drawn from the Moon Well.
 */
export function LongWickBoard({ onFinish }: { onFinish: FinishTable }) {
  const [sealed, setSealed] = useState(false);
  return sealed ? <SealedRound onFinish={onFinish} /> : <GlassRound onSeal={() => setSealed(true)} />;
}

function GlassRound({ onSeal }: { onSeal: () => void }) {
  const [step, setStep] = useState(0);
  const last = step >= GLASS_STEPS.length - 1;
  useEffect(() => {
    if (last) return;
    const timer = setTimeout(() => setStep((s) => s + 1), 1800);
    return () => clearTimeout(timer);
  }, [step, last]);
  const now = GLASS_STEPS[step] ?? GLASS_STEPS[0];

  return (
    <div className={styles.board}>
      <p className={styles.kicker}>Round 1: a wick everyone can see (just watch)</p>
      <div className={styles.glassWick} role="img" aria-label={`The wick: ${now.left} of 100 left, visible to everyone`}>
        <span className={styles.glassFill} style={{ width: `${now.left}%` }} />
      </div>
      <ol className={styles.glassLog} aria-live="polite">
        {GLASS_STEPS.slice(0, step + 1).map((s) => (
          <li key={s.text}>{s.text}</li>
        ))}
      </ol>
      <div className={styles.actions}>
        {last ? (
          <PixelButton variant="candle" size="sm" autoFocus onClick={onSeal}>
            Round 2: play with a hidden wick
          </PixelButton>
        ) : (
          <PixelButton variant="glass" size="sm" onClick={() => setStep(GLASS_STEPS.length - 1)}>
            Skip
          </PixelButton>
        )}
      </div>
    </div>
  );
}

function SealedRound({ onFinish }: { onFinish: FinishTable }) {
  const [ref, setRef] = useState<TableRef<'longWick'> | null>(null);
  const [table, setTable] = useState<LongWickState | null>(null);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);
  const [burst, setBurst] = useState<RevealResult | null>(null);
  const [log, setLog] = useState<RevealResult | null>(null);
  const wax = useStore((s) => s.progress.current?.wax ?? 0);
  const paid = useRef(false);
  // On the live network the coins are real cUSDT in the player's wallet: read them, never count them here.
  const live = useTableFrame().mode === 'chain';
  useEffect(() => {
    if (live) void refreshCoins();
  }, [live]);

  // Open a table, and follow it.
  useEffect(() => {
    let alive = true;
    let opened: TableRef<'longWick'> | null = null;
    let off: (() => void) | null = null;
    void engine.open({ seats: SEATS }).then((r) => {
      opened = r;
      if (!alive) {
        engine.close(r);
        return;
      }
      setRef(r);
      off = engine.subscribe(r, setTable);
    });
    return () => {
      alive = false;
      off?.();
      if (opened) engine.close(opened);
    };
  }, []);

  const spark = async (seat: number) => {
    if (!ref) return;
    setBusy(true);
    try {
      if (seat === 0 && !live) changeWax(-SPARK_COST);
      const result = await engine.act(ref, { type: 'spark', seat });
      if (seat === 0 && live) void refreshCoins();
      if (result.reveal?.value === 'BURNED OUT') setBurst(result.reveal);
      else if (result.reveal) setFlash(`${result.reveal.label}: the wick is still burning.`);
    } catch (error) {
      // Shown on the table's frame; the spark can be tried again.
      if (seat === 0 && !live) changeWax(SPARK_COST);
      console.warn(error);
    } finally {
      setBusy(false);
    }
  };

  const hold = async () => {
    if (!ref) return;
    setFlash('You skipped this turn.');
    await engine.act(ref, { type: 'hold', seat: 0 }).catch((error: unknown) => console.warn(error));
  };

  // The crowd's turns: scripted NPC sparks (PRD §8), sent by the board like any other action.
  useEffect(() => {
    if (!table || !table.burning || table.stage !== 'ready' || busy || table.turn === 0) return;
    const timer = setTimeout(() => void spark(table.turn), NPC_DELAY);
    return () => clearTimeout(timer);
  });

  // After the burst ceremony: the pot to the winner, then the burn log unsealed.
  const afterBurst = async () => {
    if (!ref || !table) return;
    if (table.winner === 0 && !paid.current) {
      paid.current = true;
      if (live) void refreshCoins();
      else changeWax(table.pot);
    }
    setBusy(true);
    try {
      setLog(await engine.reveal(ref));
    } catch (error) {
      console.warn(error);
    } finally {
      setBusy(false);
    }
  };

  if (!table) return <TurnBanner text="" stage="sealing" />;

  const winner = table.winner === null ? null : table.seats[table.winner];
  const yourTurn = table.burning && table.turn === 0 && table.stage === 'ready' && !busy;
  const turnText = !table.burning
    ? 'The wick has burned out.'
    : table.turn === 0
      ? 'Your turn: pay to burn some wick, or skip.'
      : `${table.seats[table.turn]?.name ?? 'Someone'} is taking a turn…`;

  const finish = () => {
    const txs = [burst?.tx, log?.tx].filter((t) => t !== undefined);
    onFinish(true, {
      game: 'longWick',
      table: table.id,
      outcome: `${winner?.name ?? 'Someone'}burned the last piece of the wick, on turn ${table.sparks}`,
      reveals: txs.map((tx) => ({ txHash: tx.hash, label: tx.label })),
      mock: txs.some((tx) => tx.mock) || undefined,
    });
  };

  return (
    <div className={styles.board}>
      <div className={styles.topRow}>
        <TurnBanner text={turnText} stage={table.stage} />
        <span className={styles.stat}>Pot: {table.pot} {table.pot === 1 ? 'coin' : 'coins'}</span>
        <span className={styles.stat}>You have: {wax} {wax === 1 ? 'coin' : 'coins'}</span>
      </div>

      {log ? (
        <div className={styles.scroll}>
          <p className={styles.kicker}>{table.winner === 0 ? 'You won!' : `${winner?.name ?? 'Someone'} won this time.`}</p>
          <ol className={styles.logList}>
            {(table.log ?? []).map((entry, i) => (
              <li key={i}>
                {table.seats[entry.seat]?.name}: burned {entry.burn}
              </li>
            ))}
          </ol>
          <p className={styles.text}>
            {log.value}. {table.winner === 0 ? `You burned the last piece, so the ${table.pot} coins are yours.` : `${winner?.name ?? 'Someone'} burned the last piece and takes the ${table.pot} coins.`}
          </p>
          <PixelButton variant="candle" size="sm" autoFocus onClick={finish}>
            Continue the story
          </PixelButton>
        </div>
      ) : burst ? (
        <UnsealCeremony reveal={burst} doneLabel="Show every turn" onDone={() => void afterBurst()} />
      ) : (
        <>
          <div className={styles.lantern}>
            <div className={styles.ironLantern} aria-hidden="true">
              <TamgaToken size="lg" state="sealed" label="The wick" />
            </div>
            <div className={styles.lanternText}>
              <p className={styles.text}>The wick is hidden. Nobody knows how long it is.</p>
              <MoonWellDraw block={table.drawBlock} />
              {flash && (
                <p className={styles.flash} role="status">
                  {flash}
                </p>
              )}
            </div>
          </div>
          <div className={styles.actions}>
            <PixelButton variant="candle" size="sm" disabled={!yourTurn || wax < SPARK_COST} onClick={() => void spark(0)}>
              Burn some wick · {SPARK_COST} coin
            </PixelButton>
            <PixelButton variant="glass" size="sm" disabled={!yourTurn} onClick={() => void hold()}>
              Skip turn
            </PixelButton>
            <LampReading
              what="Get a hint"
              cost={READ_COST}
              disabled={!table.burning || table.stage !== 'ready' || busy}
              moment={table.sparks}
              read={async () => {
                if (!ref) return '';
                const band = WICK_BANDS[Number(await engine.readOwn(ref, 'wickBand'))] ?? 'long';
                return BAND_WORDS[band];
              }}
            />
            {yourTurn && wax < SPARK_COST && <span className={styles.note}>You have no coins left. You can still skip and watch.</span>}
          </div>
        </>
      )}

      <div className={styles.seats}>
        {table.seats.map((seat, i) => (
          <TableSeat key={seat.name} seat={seat} active={table.burning && table.turn === i} />
        ))}
      </div>
      <UnderTheHood contract={table.contract} functions={['spark()', 'finalize(revealId, cleartexts, proof)', 'revealLog(revealId, cleartexts, proof)']} handles={table.handles} txs={table.txs} />
    </div>
  );
}
