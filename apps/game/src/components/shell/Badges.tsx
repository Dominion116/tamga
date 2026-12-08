import { Glyph } from '../ui';
import type { AccountState } from '../../state/store';
import styles from './Badges.module.css';

/** Says plainly that this runs on a test network, with play money (PRD §5.3). */
export function TestnetBadge() {
  return (
    <span className={styles.testnet}>
      <Glyph name="info" />
      Sepolia testnet
    </span>
  );
}

interface AccountChipProps {
  account: AccountState;
  /** The purse in Sepolia ETH ("0.010"); null shows a dash until it is read. */
  balance?: string | null;
}

/** Who is playing, and their purse in a tiny brass counter. */
export function AccountChip({ account, balance = null }: AccountChipProps) {
  if (account.mode === 'unset') return null;
  const kind = account.mode === 'guest' ? 'Guest' : 'Account';
  const name = account.displayName ?? kind;
  return (
    <span className={styles.chip} aria-label={`${kind}: ${name}. Purse: ${balance === null ? 'not read yet' : `${balance} Sepolia ETH`}.`}>
      <span className={styles.name}>{name}</span>
      <span className={styles.purse} aria-hidden="true">
        {balance ?? '—'}
      </span>
    </span>
  );
}
