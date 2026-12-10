import { useEffect, useRef, useState } from 'react';
import { Glyph, PixelButton } from '../../components/ui';
import { loseNerve, rest } from '../../state/actions';
import { useStore } from '../../state/store';
import type { Dir, RevealResult, Seat, Tile } from '../engine';
import { GRID } from '../engine';
import { engines } from '../engines';
import { SIGHTING_EVERY } from '../mock/lanternfall';
import { TableSeat, TurnBanner, UnderTheHood, UnsealCeremony } from '../kit';
import type { FinishTable } from './LongWickBoard';
import { idle, useTable } from './useTable';
import styles from './boards.module.css';

const SEATS: readonly Seat[] = [
  { name: 'Wren', kind: 'player', npc: 'wren' },
  { name: 'The guards', kind: 'npc', npc: 'pell' },
];

const DIRS: readonly { dir: Dir; label: string; key: string }[] = [
  { dir: 'up', label: 'Up', key: 'ArrowUp' },
  { dir: 'left', label: 'Left', key: 'ArrowLeft' },
  { dir: 'down', label: 'Down', key: 'ArrowDown' },
  { dir: 'right', label: 'Right', key: 'ArrowRight' },
];

const QUADRANTS = ['the top left', 'the top right', 'the bottom left', 'the bottom right'];
const inQuadrant = (x: number, y: number, q: number) => (x >= GRID / 2 ? 1 : 0) + (y >= GRID / 2 ? 2 : 0) === q;

/**
 * Lanternfall (PRD §5.11 Board 4a, story bible Chapter 4): the one top-down board. A 12×12 floor,
 * public wardens, and Wren's place shown only here, by her own lamp. Caught: a ceremony, a floor
 * down and a pip of Nerve. Out of Nerve, the floors start again.
 */
export function LanternfallBoard({ onFinish }: { onFinish: FinishTable }) {
  const [attempt, setAttempt] = useState(0);
  return <FallTable key={attempt} onFinish={onFinish} onRetry={() => setAttempt((n) => n + 1)} />;
}

function FallTable({ onFinish, onRetry }: { onFinish: FinishTable; onRetry: () => void }) {
  const t = useTable(engines.lanternfall, () => ({ seats: SEATS }));
  const nerve = useStore((s) => s.player.nerve);
  const [me, setMe] = useState<Tile | null>(null);
  const [caught, setCaught] = useState<RevealResult | null>(null);
  const [spent, setSpent] = useState(false);
  const [final, setFinal] = useState<RevealResult | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const table = t.state;
  const floorWas = useRef(0);
  const pellWas = useRef(false);

  // Her own place, read by her own lamp: at the start and after every step.
  const look = async () => {
    const at = await t.readOwn('position');
    if (typeof at === 'bigint') setMe({ x: Number(at % BigInt(GRID)), y: Number(at / BigInt(GRID)) });
  };
  const first = useRef(false);
  useEffect(() => {
    if (!t.ref || first.current) return;
    first.current = true;
    void look();
  });

  useEffect(() => {
    if (!table) return;
    if (table.pellPassed && !pellWas.current) setFlash('Inspector Pell sees you, and lowers his lantern. He is letting you pass.');
    else if (table.floor > floorWas.current) setFlash(`You reached floor ${table.floor + 1}. The guards here walk different paths.`);
    pellWas.current = table.pellPassed;
    floorWas.current = table.floor;
  }, [table]);

  useEffect(() => {
    if (!table || table.phase !== 'done' || final || !idle(t)) return;
    void t.reveal().then((r) => r && setFinal(r));
  });

  const move = async (dir: Dir) => {
    if (!table || !idle(t) || caught || table.phase !== 'move') return;
    setFlash(null);
    const result = await t.act({ type: 'move', dir });
    if (result?.reveal) {
      setCaught(result.reveal);
      // A pip of Nerve; the last pip sends her back to the bottom floor with her Nerve restored.
      if (nerve <= 1) {
        rest();
        setSpent(true);
      } else {
        loseNerve(1);
      }
    }
    await look();
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const d = DIRS.find((x) => x.key === event.key);
      if (!d) return;
      event.preventDefault();
      void move(d.dir);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!table) return <TurnBanner text="" stage="sealing" />;

  const toSighting = SIGHTING_EVERY - (table.turn % SIGHTING_EVERY);
  const turnText = table.phase === 'done' ? 'You crossed all three floors!' : `Floor ${table.floor + 1} of ${table.floors}. Get to the stairs, top right.`;
  const wardenAt = (x: number, y: number) => table.wardens.find((w) => w.at.x === x && w.at.y === y);
  const onRoute = (x: number, y: number) => table.wardens.some((w) => w.route.some((r) => r.x === x && r.y === y));

  const finish = () => {
    const txs = table.txs.filter((tx) => /caught|crossed/.test(tx.label)).slice(-4);
    onFinish(true, {
      game: 'lanternfall',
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
        <span className={styles.stat}>Moves: {table.turn}</span>
        <span className={styles.stat}>Guards search in: {toSighting}</span>
        <span className={styles.stat}>Lives: {nerve}</span>
      </div>

      <div className={styles.fall}>
        <div className={styles.floor} role="grid" aria-label={`Floor ${table.floor + 1}: 12 by 12 tiles`}>
          {Array.from({ length: GRID * GRID }, (_, i) => {
            const x = i % GRID;
            const y = Math.floor(i / GRID);
            const w = wardenAt(x, y);
            const here = me?.x === x && me?.y === y;
            const stairs = table.stairs.x === x && table.stairs.y === y;
            const sighted = table.sighting !== null && inQuadrant(x, y, table.sighting.quadrant);
            return (
              <span
                key={i}
                className={styles.tile}
                data-route={onRoute(x, y) || undefined}
                data-sighted={sighted || undefined}
                data-stairs={stairs || undefined}
                data-warden={w ? (w.pell ? 'pell' : 'warden') : undefined}
                data-reading={w?.reading ?? undefined}
                data-wren={here || undefined}
                title={w ? `${w.name}${w.reading ? `: ${w.reading}` : ''}` : undefined}
              />
            );
          })}
        </div>

        <div className={styles.fallSide}>
          {final ? (
            <div className={styles.scroll}>
              <p className={styles.kicker}>You made it!</p>
              <p className={styles.text}>{final.value}.</p>
              <PixelButton variant="candle" size="sm" autoFocus onClick={finish}>
                Continue the story
              </PixelButton>
            </div>
          ) : caught ? (
            <UnsealCeremony
              reveal={caught}
              doneLabel={spent ? 'Start again from floor 1' : 'Go back one floor'}
              onDone={() => {
                setCaught(null);
                if (spent) onRetry();
              }}
            />
          ) : (
            <>
              <div className={styles.dpad}>
                {DIRS.map((d) => (
                  <PixelButton key={d.dir} variant="glass" size="sm" aria-label={`Step ${d.label.toLowerCase()}`} disabled={!idle(t) || table.phase !== 'move'} onClick={() => void move(d.dir)} data-dir={d.dir}>
                    <Glyph name={d.dir} />
                  </PixelButton>
                ))}
              </div>
              {flash && <p className={styles.flash}>{flash}</p>}
              <ul className={styles.readings} aria-label="Lanterns">
                {table.wardens.map((w) => (
                  <li key={w.name}>
                    {w.name}: {w.reading ? w.reading.toUpperCase() : 'lantern off'}
                  </li>
                ))}
              </ul>
              {table.sighting && <p className={styles.note}>On move {table.sighting.turn}, the guards learned you were in {QUADRANTS[table.sighting.quadrant]}.</p>}
            </>
          )}
        </div>
      </div>

      <div className={styles.seats}>
        <TableSeat seat={SEATS[0]!} active={table.phase === 'move'}>
          <span className={styles.tell}>{me ? `You are at row ${me.y + 1}, column ${me.x + 1}. Only you can see this.` : 'Finding your position…'}</span>
        </TableSeat>
        <TableSeat seat={SEATS[1]!} active={false}>
          <span className={styles.tell}>WARM means a guard is within 2 squares. If a guard is right next to you, you are caught.</span>
        </TableSeat>
      </div>
      <UnderTheHood contract={table.contract} functions={['move(dir, inputProof)', 'lantern(warden)', 'sighting()', 'finalize(revealId, cleartexts, proof)']} handles={table.handles} txs={table.txs} />
    </div>
  );
}
