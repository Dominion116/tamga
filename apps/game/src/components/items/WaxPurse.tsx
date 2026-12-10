import { LampReading } from '../../sealed/kit';
import { getState } from '../../state/store';
import { ItemIcon } from './ItemIcon';
import styles from './Items.module.css';

/**
 * The wax purse (PRD §5.8): sealed Wax, the currency of the sealed tables. The amount shows only
 * when Wren reads it by her own lamp. Until the chain holds it (Phase 12) the balance is kept
 * locally; reading it costs no oil.
 */
export function WaxPurse() {
  return (
    <div className={styles.purse}>
      <ItemIcon name="purse" size={32} />
      <p className={styles.detailText}>Your coins, used to play the games. Nobody else can see how many you have.</p>
      <LampReading what="Count your coins" read={async () => `${getState().progress.current?.wax ?? 0} coins`} />
    </div>
  );
}
