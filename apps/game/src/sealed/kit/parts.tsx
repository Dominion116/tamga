import type { ReactNode } from 'react';
import { CharacterPortrait } from '../../components/dialogue/CharacterPortrait';
import { useStore } from '../../state/store';
import type { Seat, Stage, TxRecord } from '../engine';
import { STAGE_WORDS } from '../engine';
import type { TokenState } from './TamgaToken';
import { TamgaToken } from './TamgaToken';
import { TxLink } from './TxLink';
import styles from './kit.module.css';

/*
 * The smaller pieces of the sealed-table kit (PRD §5.11): MoonWellDraw, SealedHand, TableSeat,
 * TurnBanner and UnderTheHood.
 */

/** Shows that a value came from onchain chance. */
export function MoonWellDraw({ block }: { block: number }) {
  return <p className={styles.well}>Chosen at random by the Moon Well · block {block}</p>;
}

/** A row of tamga tokens: a player's hidden holdings. */
export function SealedHand({ label, items }: { label: string; items: readonly { label: string; state: TokenState; value?: ReactNode; note?: string }[] }) {
  return (
    <ul className={styles.hand} aria-label={label}>
      {items.map((item) => (
        <li key={item.label} className={styles.handItem}>
          <TamgaToken size="sm" state={item.state} label={item.label} value={item.value} />
          <span className={styles.handLabel}>{item.label}</span>
          {item.note && <span className={styles.note}>{item.note}</span>}
        </li>
      ))}
    </ul>
  );
}

const KIND_WORDS = { player: 'You', npc: 'Computer', friend: 'Friend' } as const;

/** A seat: portrait, name, seat type and a turn marker. */
export function TableSeat({ seat, active, children }: { seat: Seat; active: boolean; children?: ReactNode }) {
  return (
    <div className={styles.seat} data-active={active || undefined} aria-current={active || undefined}>
      {seat.npc ? <CharacterPortrait npc={seat.npc} size={24} /> : <TamgaToken size="sm" state="sealed" label={seat.name} />}
      <span className={styles.seatText}>
        <span className={styles.seatName}>{seat.name}</span>
        <span className={styles.seatKind}>{KIND_WORDS[seat.kind]}</span>
        {children}
      </span>
      {active && <span className={styles.turnMark} aria-label="Their turn" />}
    </div>
  );
}

/** Whose turn it is, or what the table is waiting for, named in-world. */
export function TurnBanner({ text, stage }: { text: string; stage: Stage }) {
  const waiting = stage !== 'ready';
  return (
    <p className={styles.banner} data-waiting={waiting || undefined} role="status" aria-live="polite">
      {waiting ? STAGE_WORDS[stage] : text}
      {waiting && <span className={styles.dots} aria-hidden="true" />}
    </p>
  );
}

/** The contract, its functions, handle count and transactions: only with Under the Hood on. */
export function UnderTheHood({ contract, functions, handles, txs }: { contract: string; functions: readonly string[]; handles: number; txs: readonly TxRecord[] }) {
  const on = useStore((s) => s.settings.advanced.underTheHood);
  if (!on) return null;
  return (
    <details className={styles.hood}>
      <summary>Technical details · {contract}.sol</summary>
      <p>Functions: {functions.join(', ')}</p>
      <p>Encrypted values: {handles}</p>
      <ol className={styles.hoodTxs}>
        {txs.map((tx) => (
          <li key={tx.hash}>
            {tx.label} · <code>{tx.fn}</code> <TxLink tx={tx} />
          </li>
        ))}
      </ol>
    </details>
  );
}
