import { useEffect, useState } from 'react';
import { PixelButton } from '../../components/ui';
import { CharacterPortrait } from '../../components/dialogue/CharacterPortrait';
import type { AppraisalMove, RevealResult, Seat, SilasMove } from '../engine';
import { NotGranted } from '../engine';
import { engines } from '../engines';
import { LampReading, MoonWellDraw, TableSeat, TamgaToken, TurnBanner, UnderTheHood, UnsealCeremony } from '../kit';
import type { FinishTable } from './LongWickBoard';
import { idle, useTable } from './useTable';
import styles from './boards.module.css';

const SEATS: readonly Seat[] = [
  { name: 'Wren', kind: 'player', npc: 'wren' },
  { name: 'Silas Crane', kind: 'npc', npc: 'silas' },
];

const NPC_DELAY = 1000;

const SILAS_FACE: Record<SilasMove, string> = {
  offer: 'Silas smiles a little too quickly. “A trade, my dear? Purely for sport.”',
  hold: 'Silas folds his hands. “I am quite content.” His monocle catches nothing.',
  blind: 'Silas sighs, and pushes his own card back into the Well for another. He cannot see it either.',
};

const WREN_MOVES: readonly { move: AppraisalMove; label: string }[] = [
  { move: 'trade', label: 'Offer trade' },
  { move: 'refuse', label: 'Refuse' },
  { move: 'blind', label: 'Swap blind' },
];

/** Ledger's archive (story bible Chapter 4): every early purchase, noted and timestamped. */
const ARCHIVE = [
  'Ledger opens his archive. Brass leaves turn, and the Clear Room’s mirrors fill with them.',
  'Night 412 before Midwinter, 05:11. Assessor Crane buys the Marrow’s cargo. Manifest posted 06:00.',
  'Night 380, 05:09. Assessor Crane buys the Millreach harvest, forward. Tally posted 06:00.',
  'Eleven winters ago. A mint clerk signs out a sack of crowns that ring like spoons. Hand: S. Crane.',
  '“I record everything. It is my nature. Today, it is useful.”',
  'Orrin reads it all. The wardens of Silas’s own Bureau take him by the arms.',
] as const;

/**
 * The Appraisal (PRD §5.11 Board 4b, story bible Chapter 4): a mirror table. Wren sees Silas's
 * card by her own lamp; her own is an unopenable tamga, and its reflections are drawn blank. Three
 * rounds, then both cards unseal together, and Ledger opens his archive.
 */
export function AppraisalBoard({ onFinish }: { onFinish: FinishTable }) {
  const [attempt, setAttempt] = useState(0);
  return <MirrorTable key={attempt} onFinish={onFinish} onRetry={() => setAttempt((n) => n + 1)} />;
}

function MirrorTable({ onFinish, onRetry }: { onFinish: FinishTable; onRetry: () => void }) {
  const t = useTable(engines.appraisal, () => ({ seats: SEATS }));
  const [face, setFace] = useState<string | null>(null);
  const [refused, setRefused] = useState<string | null>(null);
  const [cards, setCards] = useState<RevealResult | null>(null);
  const [archive, setArchive] = useState<number | null>(null);
  const [proof, setProof] = useState<RevealResult | null>(null);
  const table = t.state;

  // Silas's turn each round: his sealed policy runs, and only its action is unsealed.
  useEffect(() => {
    if (!table || !idle(t) || cards) return;
    if (table.phase !== 'silas' && table.phase !== 'reveal') return;
    const timer = setTimeout(() => {
      if (table.phase === 'silas') {
        void t.act({ type: 'silas' }).then(() => setRefused(null));
      } else {
        void t.act({ type: 'unseal' }).then((r) => r?.reveal && setCards(r.reveal));
      }
    }, NPC_DELAY);
    return () => clearTimeout(timer);
  });

  useEffect(() => {
    if (!table) return;
    const last = table.silas[table.round];
    if (table.phase === 'wren' && last) setFace(SILAS_FACE[last]);
  }, [table]);

  // The archive plays itself out, a leaf at a time.
  useEffect(() => {
    if (archive === null || archive >= ARCHIVE.length - 1) return;
    const timer = setTimeout(() => setArchive((n) => (n ?? 0) + 1), 2200);
    return () => clearTimeout(timer);
  }, [archive]);

  useEffect(() => {
    if (!table || table.phase !== 'done' || cards || proof || !idle(t)) return;
    void t.reveal().then((r) => r && setProof(r));
  });

  if (!table) return <TurnBanner text="" stage="sealing" />;

  const won = table.result === 'won';
  const turnText =
    table.phase === 'wren'
      ? `Round ${table.round + 1} of ${table.rounds}: your move.`
      : table.phase === 'silas'
        ? `Round ${table.round + 1}: Silas considers your card.`
        : table.phase === 'reveal'
          ? 'Three rounds. The cards go to the Square.'
          : 'Both cards are open.';

  const tryOwn = async () => {
    try {
      await t.readOwn('ownCard');
    } catch (error) {
      if (error instanceof NotGranted) setRefused('“Not yours to see.” The seal will not open for its holder. Ledger: “Verified.”');
      else throw error;
    }
  };

  const finish = () => {
    const txs = table.txs.filter((tx) => /unsealed|own card/.test(tx.label)).slice(-3);
    onFinish(won, {
      game: 'appraisal',
      table: table.id,
      outcome: proof?.value ?? '',
      reveals: txs.map((tx) => ({ txHash: tx.hash, label: tx.label })),
      mock: txs.some((tx) => tx.mock) || undefined,
    });
  };

  return (
    <div className={styles.board}>
      <div className={styles.topRow}>
        <TurnBanner text={turnText} stage={table.stage} />
        <span className={styles.stat}>
          Round {Math.min(table.round + 1, table.rounds)}/{table.rounds}
        </span>
      </div>

      <div className={styles.mirror}>
        <div className={styles.mirrorSide}>
          <CharacterPortrait npc="silas" size={32} />
          <span className={styles.seatLabel}>Silas’s card</span>
          {table.cards ? (
            <TamgaToken size="md" state="revealed" label="Silas’s card" value={table.cards.silas} />
          ) : (
            <LampReading what="his card" read={async () => `Silas holds ${String((await t.readOwn('theirCard')) ?? '?')}`} disabled={!idle(t)} moment={table.txs.length} />
          )}
        </div>
        <div className={styles.mirrorGlass} aria-hidden="true">
          {/* The mirrors reflect everything glass, and never a seal. */}
          <span className={styles.reflection} />
          <span className={styles.reflection} />
        </div>
        <div className={styles.mirrorSide}>
          <CharacterPortrait npc="wren" size={32} />
          <span className={styles.seatLabel}>Your card</span>
          {table.cards ? (
            <TamgaToken size="md" state="revealed" label="Your card" value={table.cards.wren} />
          ) : (
            <>
              <TamgaToken size="md" state="sealed" label="Your card, sealed to you" />
              <PixelButton variant="glass" size="sm" disabled={!idle(t)} onClick={() => void tryOwn()}>
                Try to read your own
              </PixelButton>
            </>
          )}
        </div>
      </div>
      <MoonWellDraw block={table.drawBlock} />

      {archive !== null ? (
        <div className={styles.scroll}>
          <p className={styles.kicker}>Ledger’s archive</p>
          <ol className={styles.glassLog} aria-live="polite">
            {ARCHIVE.slice(0, archive + 1).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ol>
          <div className={styles.actions}>
            {archive >= ARCHIVE.length - 1 ? (
              <PixelButton variant="candle" size="sm" autoFocus onClick={finish}>
                Continue
              </PixelButton>
            ) : (
              <PixelButton variant="glass" size="sm" onClick={() => setArchive(ARCHIVE.length - 1)}>
                Skip ahead
              </PixelButton>
            )}
          </div>
        </div>
      ) : proof ? (
        <div className={styles.scroll}>
          <p className={styles.kicker}>{won ? 'The higher card is yours.' : table.result === 'tied' ? 'Even cards. The Glazier calls it again.' : 'Silas holds the higher card.'}</p>
          <p className={styles.text}>{proof.value}. Neither of you ever saw your own.</p>
          <div className={styles.actions}>
            {won ? (
              <PixelButton variant="candle" size="sm" autoFocus onClick={() => setArchive(0)}>
                “Noted,” says Ledger
              </PixelButton>
            ) : (
              <>
                <PixelButton variant="candle" size="sm" autoFocus onClick={onRetry}>
                  Deal again
                </PixelButton>
                <PixelButton variant="glass" size="sm" onClick={finish}>
                  Leave for now
                </PixelButton>
              </>
            )}
          </div>
        </div>
      ) : cards ? (
        <UnsealCeremony reveal={cards} onDone={() => setCards(null)} />
      ) : table.phase === 'wren' ? (
        <div className={styles.pack}>
          {face && <p className={styles.flash}>{face}</p>}
          {refused && <p className={styles.note}>{refused}</p>}
          <div className={styles.actions}>
            {WREN_MOVES.map((m) => (
              <PixelButton key={m.move} variant={m.move === 'trade' ? 'candle' : 'glass'} size="sm" disabled={!idle(t)} onClick={() => void t.act({ type: 'wren', move: m.move })}>
                {m.label}
              </PixelButton>
            ))}
          </div>
          <p className={styles.note}>A trade happens only if Silas offered one. A blind swap trades your card for a fresh one from the Well, unseen.</p>
        </div>
      ) : (
        <p className={styles.flash}>{refused ?? 'Silas studies your card, and the mirrors, and finds nothing of his own.'}</p>
      )}

      <div className={styles.seats}>
        {table.seats.map((seat, i) => (
          <TableSeat key={seat.name} seat={seat} active={(i === 0 && table.phase === 'wren') || (i === 1 && table.phase === 'silas')}>
            <span className={styles.tell}>{(i === 0 ? table.wren : table.silas).join(' · ') || '—'}</span>
          </TableSeat>
        ))}
      </div>
      <UnderTheHood contract={table.contract} functions={['deal()', 'silasMove()', 'trade()', 'refuse()', 'blind()', 'finalize(revealId, cleartexts, proof)']} handles={table.handles} txs={table.txs} />
    </div>
  );
}
