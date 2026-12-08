import { useEffect, useRef, useState } from 'react';
import { PixelButton } from '../../components/ui';
import { changeWax } from '../../state/actions';
import type { SealedResult } from '../../state/progress';
import { useStore } from '../../state/store';
import type { LongWickState, RevealResult, Seat, TableRef, WickBand } from '../engine';
import { WICK_BANDS } from '../engine';
import { engines } from '../engines';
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
  long: 'Long. Plenty of wick left.',
  low: 'Burning low.',
  embers: 'Embers. The next spark could be the last.',
};

/** Under glass, the way it was: the wick in plain sight, and the Bureau's runner sniping the end. */
const GLASS_STEPS = [
  { left: 100, text: 'Under glass the wick is in plain sight. Anyone can measure it: 100 lengths.' },
  { left: 69, text: 'Nell buys a spark. It burns 31. Everyone can see 69 left.' },
  { left: 42, text: 'Tuck buys a spark. It burns 27. 42 left.' },
  { left: 12, text: 'A stall-keeper buys a spark. It burns 30. 12 left. Nobody else moves.' },
  { left: 12, text: 'A Bureau queue-runner steps up. He has been watching the glass all night.' },
  { left: 0, text: 'His spark burns the last 12. The Bureau takes the pot, as it has 412 times.' },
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
      <p className={styles.kicker}>Round one: under glass</p>
      <div className={styles.glassWick} role="img" aria-label={`The wick: ${now.left} of 100 left, in plain sight`}>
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
            Round two: seal a wick from the Moon Well
          </PixelButton>
        ) : (
          <PixelButton variant="glass" size="sm" onClick={() => setStep(GLASS_STEPS.length - 1)}>
            Skip ahead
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
      if (seat === 0) changeWax(-SPARK_COST);
      const result = await engine.act(ref, { type: 'spark', seat });
      if (result.reveal?.value === 'BURST') setBurst(result.reveal);
      else if (result.reveal) setFlash(`${result.reveal.label}: still burning…`);
    } catch (error) {
      // Shown on the table's frame; the spark can be tried again.
      if (seat === 0) changeWax(SPARK_COST);
      console.warn(error);
    } finally {
      setBusy(false);
    }
  };

  const hold = async () => {
    if (!ref) return;
    setFlash('Wren holds. Her chip stays in her pocket.');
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
      changeWax(table.pot);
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
    ? 'The wick has burst.'
    : table.turn === 0
      ? 'Your turn: buy a spark, or hold.'
      : `${table.seats[table.turn]?.name ?? 'Someone'} is choosing…`;

  const finish = () => {
    const txs = [burst?.tx, log?.tx].filter((t) => t !== undefined);
    onFinish(true, {
      game: 'longWick',
      table: table.id,
      outcome: `${winner?.name ?? 'Someone'}’s spark burst the wick after ${table.sparks} sparks`,
      reveals: txs.map((tx) => ({ txHash: tx.hash, label: tx.label })),
      mock: txs.some((tx) => tx.mock) || undefined,
    });
  };

  return (
    <div className={styles.board}>
      <div className={styles.topRow}>
        <TurnBanner text={turnText} stage={table.stage} />
        <span className={styles.stat}>Pot · {table.pot} Wax</span>
        <span className={styles.stat}>Purse · {wax} Wax</span>
      </div>

      {log ? (
        <div className={styles.scroll}>
          <p className={styles.kicker}>The burn log, unsealed</p>
          <ol className={styles.logList}>
            {(table.log ?? []).map((entry, i) => (
              <li key={i}>
                {table.seats[entry.seat]?.name}: burned {entry.burn}
              </li>
            ))}
          </ol>
          <p className={styles.text}>
            {log.value}. {winner?.name}’s spark burst it{table.winner === 0 ? `: the pot of ${table.pot} Wax is yours.` : `, and takes the pot of ${table.pot} Wax.`}
          </p>
          <PixelButton variant="candle" size="sm" autoFocus onClick={finish}>
            Leave the table
          </PixelButton>
        </div>
      ) : burst ? (
        <UnsealCeremony reveal={burst} doneLabel="Unseal the burn log" onDone={() => void afterBurst()} />
      ) : (
        <>
          <div className={styles.lantern}>
            <div className={styles.ironLantern} aria-hidden="true">
              <TamgaToken size="lg" state="sealed" label="The wick" />
            </div>
            <div className={styles.lanternText}>
              <p className={styles.text}>The great lantern burns a sealed wick. Nobody knows how long it is.</p>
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
              Buy a spark · {SPARK_COST} Wax
            </PixelButton>
            <PixelButton variant="glass" size="sm" disabled={!yourTurn} onClick={() => void hold()}>
              Hold
            </PixelButton>
            <LampReading
              what="the wick"
              cost={READ_COST}
              disabled={!table.burning || table.stage !== 'ready' || busy}
              moment={table.sparks}
              read={async () => {
                if (!ref) return '';
                const band = WICK_BANDS[Number(await engine.readOwn(ref, 'wickBand'))] ?? 'long';
                return BAND_WORDS[band];
              }}
            />
            {yourTurn && wax < SPARK_COST && <span className={styles.note}>Your purse is empty: hold, and watch.</span>}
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
