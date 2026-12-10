import { useEffect, useState } from 'react';
import { PixelButton } from '../../components/ui';
import { useStore } from '../../state/store';
import type { RevealResult, Seat } from '../engine';
import { engines } from '../engines';
import { LampReading, TableSeat, TamgaToken, TurnBanner, UnderTheHood, UnsealCeremony } from '../kit';
import type { FinishTable } from './LongWickBoard';
import { idle, useTable } from './useTable';
import styles from './boards.module.css';

const SEATS: readonly Seat[] = [
  { name: 'Wren', kind: 'player', npc: 'wren' },
  { name: 'Hesper', kind: 'npc', npc: 'hesper' },
  { name: 'Captain Marrow', kind: 'npc', npc: 'marrow' },
  { name: 'Widow Ames', kind: 'npc' },
  { name: 'Old Toller', kind: 'npc' },
  { name: 'Bet Fenn', kind: 'npc' },
  { name: 'Jory Corrin', kind: 'npc' },
  { name: 'Old Haddow', kind: 'npc' },
];

const NPC_DELAY = 700;
/** The chapter's public trust score: a base, and a point for each household Wren talked round. */
const TRUST_BASE = 10;
const TRUST_FLAGS = ['granary-tollers', 'granary-fenn', 'granary-ames'];

/**
 * The Lantern Vote (PRD §5.11 Board 3b, story bible Chapter 3): eight sealed ballots, and only the
 * count unsealed, as tally marks on the barn door. No ballot is ever shown.
 */
export function LanternVoteBoard({ onFinish }: { onFinish: FinishTable }) {
  const [attempt, setAttempt] = useState(0);
  return <VoteTable key={attempt} onFinish={onFinish} onRetry={() => setAttempt((n) => n + 1)} />;
}

function VoteTable({ onFinish, onRetry }: { onFinish: FinishTable; onRetry: () => void }) {
  const flags = useStore((s) => s.progress.current?.flags);
  const trust = TRUST_BASE + TRUST_FLAGS.filter((f) => flags?.[f]).length;
  const t = useTable(engines.lanternVote, () => ({ seats: SEATS, trust }));
  const [count, setCount] = useState<RevealResult | null>(null);
  const [proof, setProof] = useState<RevealResult | null>(null);
  const table = t.state;

  // The villagers file past the box one by one, then the ballots are added and the count unsealed.
  useEffect(() => {
    if (!table || !idle(t) || count) return;
    if (table.phase !== 'casting' && table.phase !== 'counting') return;
    const next = table.seats.findIndex((_, i) => !table.cast.includes(i));
    const timer = setTimeout(() => {
      if (table.phase === 'casting' && next > 0) void t.act({ type: 'villager', seat: next });
      else if (table.phase === 'counting') void t.act({ type: 'count' }).then((r) => r?.reveal && setCount(r.reveal));
    }, NPC_DELAY);
    return () => clearTimeout(timer);
  });

  useEffect(() => {
    if (!table || table.phase !== 'done' || count || proof || !idle(t)) return;
    void t.reveal().then((r) => r && setProof(r));
  });

  if (!table) return <TurnBanner text="" stage="sealing" />;

  const turnText =
    table.phase === 'ballot'
      ? 'End the Glass Law? Choose yes or no.'
      : table.phase === 'casting'
        ? 'The others are voting…'
        : table.phase === 'counting'
          ? 'Everyone has voted. Counting…'
          : 'The result is in.';

  const finish = () => {
    const txs = table.txs.filter((tx) => /count|proven/i.test(tx.label)).slice(-3);
    onFinish(table.result === 'passed', {
      game: 'lanternVote',
      table: table.id,
      outcome: `${table.yes ?? 0} of ${table.seats.length} said yes · the petition ${table.result ?? ''}`,
      reveals: txs.map((tx) => ({ txHash: tx.hash, label: tx.label })),
      mock: txs.some((tx) => tx.mock) || undefined,
    });
  };

  return (
    <div className={styles.board}>
      <div className={styles.topRow}>
        <TurnBanner text={turnText} stage={table.stage} />
        <span className={styles.stat}>
          Votes: {table.cast.length}/{table.seats.length}
        </span>
        <span className={styles.stat}>Yes votes needed: {table.needed}</span>
      </div>

      <div className={styles.barnDoor} role="img" aria-label={table.yes === null ? 'The barn door, with no count yet' : `The barn door: ${table.yes} tally marks`}>
        {table.yes === null ? (
          <span className={styles.note}>The total number of yes votes will appear here.</span>
        ) : (
          <span className={styles.tally} aria-hidden="true">
            {Array.from({ length: Math.ceil(table.yes / 5) }, (_, g) => (
              <span key={g} className={styles.tallyGroup} data-five={table.yes! - g * 5 >= 5 || undefined}>
                {'|'.repeat(Math.min(4, table.yes! - g * 5))}
              </span>
            ))}
          </span>
        )}
      </div>

      {proof ? (
        <div className={styles.scroll}>
          <p className={styles.kicker}>{table.result === 'passed' ? 'The petition passes!' : 'The petition did not get enough votes.'}</p>
          <p className={styles.text}>{proof.value}. Nobody will ever know who voted for what.</p>
          <div className={styles.actions}>
            {table.result === 'passed' ? (
              <PixelButton variant="candle" size="sm" autoFocus onClick={finish}>
                Continue the story
              </PixelButton>
            ) : (
              <>
                <PixelButton variant="candle" size="sm" autoFocus onClick={onRetry}>
                  Vote again
                </PixelButton>
                <PixelButton variant="glass" size="sm" onClick={finish}>
                  Leave for now
                </PixelButton>
              </>
            )}
          </div>
        </div>
      ) : count ? (
        <UnsealCeremony reveal={count} onDone={() => setCount(null)} />
      ) : table.phase === 'ballot' ? (
        <div className={styles.actions}>
          <PixelButton variant="candle" size="sm" disabled={!idle(t)} onClick={() => void t.act({ type: 'ballot', yes: true })}>
            Vote YES
          </PixelButton>
          <PixelButton variant="glass" size="sm" disabled={!idle(t)} onClick={() => void t.act({ type: 'ballot', yes: false })}>
            Vote NO
          </PixelButton>
        </div>
      ) : (
        <p className={styles.flash}>The Bureau’s clerks are watching, but they can’t see how anyone votes.</p>
      )}

      <div className={styles.seats}>
        {table.seats.map((seat, i) => (
          <TableSeat key={seat.name} seat={seat} active={table.phase === 'casting' && table.seats.findIndex((_, j) => !table.cast.includes(j)) === i}>
            {table.cast.includes(i) && <TamgaToken size="sm" state="sealed" label={`${seat.name}’s vote`} />}
          </TableSeat>
        ))}
      </div>
      {table.phase !== 'ballot' && (
        <LampReading what="Check your own vote" read={async () => ((await t.readOwn('ballot')) ? 'You voted YES.' : 'You voted NO.')} disabled={!idle(t)} />
      )}
      <p className={styles.note}>How much the village trusts you: {trust} out of 16. The higher it is, the more likely they are to vote yes.</p>
      <UnderTheHood contract={table.contract} functions={['castBallot(vote, inputProof)', 'npcBallot(seat)', 'tally()', 'finalize(revealId, cleartexts, proof)']} handles={table.handles} txs={table.txs} />
    </div>
  );
}
