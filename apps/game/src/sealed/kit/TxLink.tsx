import { useStore } from '../../state/store';
import type { TxRecord } from '../engine';
import styles from './kit.module.css';

const short = (hash: string) => `${hash.slice(0, 6)}…${hash.slice(-4)}`;

/**
 * A transaction, shown small (PRD §5.11 "optional tx link"): only with Under the Hood on. Mock
 * transactions say so and link nowhere; real ones link to Sepolia's explorer.
 */
export function TxLink({ tx }: { tx: TxRecord }) {
  const on = useStore((s) => s.settings.advanced.underTheHood);
  if (!on) return null;
  if (tx.mock) {
    return (
      <span className={styles.tx} title={tx.hash}>
        {short(tx.hash)} · block {tx.block} (mock)
      </span>
    );
  }
  return (
    <a className={styles.tx} href={`https://sepolia.etherscan.io/tx/${tx.hash}`} target="_blank" rel="noreferrer">
      {short(tx.hash)} · block {tx.block}
    </a>
  );
}
