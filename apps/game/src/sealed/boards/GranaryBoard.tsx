import { useEffect, useState } from 'react';
import { PixelButton, PixelSlider } from '../../components/ui';
import { useStore } from '../../state/store';
import type { RevealResult, Seat, StockBand } from '../engine';
import { engines } from '../engines';
import { HOUSEHOLD_NEEDS, HOUSEHOLDS, MAX_TAKE } from '../mock/granary';
import { LampReading, MoonWellDraw, SealedHand, TableSeat, TurnBanner, UnderTheHood, UnsealCeremony } from '../kit';
import type { FinishTable } from './LongWickBoard';
import { idle, useTable } from './useTable';
import styles from './boards.module.css';

const SEATS: readonly Seat[] = [{ name: 'Wren', kind: 'player', npc: 'wren' }, ...HOUSEHOLDS.map((h): Seat => ({ name: h.name, kind: 'npc' }))];

const NPC_DELAY = 900;

const BAND_WORDS: Record<StockBand, string> = {
  plenty: 'The bell says: plenty of food left.',
  low: 'The bell says: food is low.',
  critical: 'The bell says: almost nothing left!',
};

/**
 * Granary Nights (PRD §5.11 Board 3a, story bible Chapter 3): the glass granary drawn opaque once
 * sealed, six households each with a sealed take, and a bell each morning. Starving starts the
 * nights again.
 */
export function GranaryBoard({ onFinish }: { onFinish: FinishTable }) {
  const [attempt, setAttempt] = useState(0);
  return <GranaryTable key={attempt} onFinish={onFinish} onRetry={() => setAttempt((n) => n + 1)} />;
}

function GranaryTable({ onFinish, onRetry }: { onFinish: FinishTable; onRetry: () => void }) {
  const flags = useStore((s) => s.progress.current?.flags);
  const t = useTable(engines.granary, () => ({
    seats: SEATS,
    influence: { tollers: !!flags?.['granary-tollers'], fenn: !!flags?.['granary-fenn'], ames: !!flags?.['granary-ames'] },
  }));
  const [sacks, setSacks] = useState(3);
  const [taken, setTaken] = useState<number[]>([]);
  const [bell, setBell] = useState<RevealResult | null>(null);
  const [final, setFinal] = useState<RevealResult | null>(null);
  const table = t.state;

  // The households' turn, then dawn.
  useEffect(() => {
    if (!table || !idle(t) || bell || table.phase === 'done') return;
    const households = table.phase === 'take' && table.sealedTonight.includes(0) && table.sealedTonight.length === 1;
    if (!households && table.phase !== 'night') return;
    const timer = setTimeout(() => {
      if (households) void t.act({ type: 'households' });
      else void t.act({ type: 'morning' }).then((r) => r?.reveal && setBell(r.reveal));
    }, NPC_DELAY);
    return () => clearTimeout(timer);
  });

  useEffect(() => {
    if (!table || table.phase !== 'done' || bell || final || !idle(t)) return;
    void t.reveal().then((r) => r && setFinal(r));
  });

  if (!table) return <TurnBanner text="" stage="sealing" />;

  const band = table.mornings.at(-1)?.band ?? 'plenty';
  const waiting = table.phase !== 'take' || table.sealedTonight.includes(0);
  const turnText =
    table.phase === 'done' ? 'The five nights are over.' : waiting ? 'The other families are taking food…' : `Night ${table.night + 1} of ${table.nights}: how many sacks will you take?`;

  const seal = () => {
    setTaken((list) => [...list, sacks]);
    void t.act({ type: 'take', sacks });
  };

  const finish = () => {
    const txs = table.txs.filter((tx) => /survived|starved|settled/.test(tx.label)).slice(-4);
    onFinish(table.result === 'won', {
      game: 'granary',
      table: table.id,
      outcome: final?.value ?? '',
      reveals: txs.map((tx) => ({ txHash: tx.hash, label: tx.label })),
      mock: txs.some((tx) => tx.mock) || undefined,
    });
  };

  return (
    <div className={styles.board}>
      <div className={styles.topRow}>
        <TurnBanner text={turnText} stage={table.stage} />
        <span className={styles.stat}>
          Night {Math.min(table.night + 1, table.nights)}/{table.nights}
        </span>
      </div>

      <div className={styles.lantern}>
        <div className={styles.granary} data-band={band} role="img" aria-label={`The food store, sealed. ${BAND_WORDS[band]}`} />
        <div className={styles.lanternText}>
          <ol className={styles.bells} aria-label="The morning bells">
            {Array.from({ length: table.nights }, (_, i) => {
              const m = table.mornings[i];
              return (
                <li key={i} className={styles.bell} data-band={m?.band} data-starved={m && !m.survived ? true : undefined}>
                  {m ? (m.survived ? m.band : 'starved') : '·'}
                </li>
              );
            })}
          </ol>
          <p className={styles.text}>{table.mornings.length ? BAND_WORDS[band] : 'Nobody can see how much food is left, so nobody needs to panic.'}</p>
          <MoonWellDraw block={table.drawBlock} />
        </div>
      </div>

      {final ? (
        <div className={styles.scroll}>
          <p className={styles.kicker}>{table.result === 'won' ? 'You did it! Everyone had enough to eat.' : table.result === 'hungry' ? 'The village survived, but your own home went hungry. Take a little more next time.' : 'The food ran out. Take a little less next time.'}</p>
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
      ) : bell ? (
        <UnsealCeremony reveal={bell} onDone={() => setBell(null)} />
      ) : !waiting ? (
        <div className={styles.pack}>
          <PixelSlider label="Sacks to take tonight" value={sacks} min={0} max={MAX_TAKE} onChange={setSacks} />
          <p className={styles.note}>
            Your home needs {HOUSEHOLD_NEEDS} sacks a night. If you take too much, the village may run out.
          </p>
          <PixelButton variant="candle" size="sm" disabled={!idle(t)} onClick={seal}>
            Take the food
          </PixelButton>
        </div>
      ) : (
        <p className={styles.flash}>It’s night in the village.</p>
      )}

      <div className={styles.seats}>
        <TableSeat seat={table.seats[0] ?? SEATS[0]!} active={!waiting && table.phase === 'take'}>
          <SealedHand label="What you took" items={taken.map((n, i) => ({ label: `Night ${i + 1}`, state: 'sealed' as const, note: `${n} sacks` }))} />
        </TableSeat>
        {table.seats.slice(1).map((seat, i) => (
          <TableSeat key={seat.name} seat={seat} active={table.phase === 'take' && table.sealedTonight.includes(0) && !table.sealedTonight.includes(i + 1)}>
            <span className={styles.tell}>{table.sealedTonight.includes(i + 1) ? 'Has taken food' : '…'}</span>
          </TableSeat>
        ))}
      </div>
      <LampReading what="Check your food at home" read={async () => `${String((await t.readOwn('pantry')) ?? 0n)} sacks saved at home`} disabled={!idle(t)} moment={table.txs.length} />
      <UnderTheHood contract={table.contract} functions={['take(sacks, inputProof)', 'npcTakes()', 'dawn()', 'finalize(revealId, cleartexts, proof)']} handles={table.handles} txs={table.txs} />
    </div>
  );
}
