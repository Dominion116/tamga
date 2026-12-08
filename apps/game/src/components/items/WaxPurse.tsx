import { ItemIcon } from './ItemIcon';
import styles from './Items.module.css';

/**
 * The wax purse (PRD §5.8): sealed wax, the currency of the sealed tables. A placeholder until the
 * sealed games and their balances arrive in Phase 7.
 */
export function WaxPurse() {
  return (
    <div className={styles.purse}>
      <ItemIcon name="purse" size={32} />
      <p className={styles.detailText}>
        The wax purse is empty. Tamsin’s wax went with the wardens; you will press your own at the sealed tables.
      </p>
      <p className={styles.note}>Sealed wax arrives with the sealed games in Phase 7.</p>
    </div>
  );
}
