import { PixelButton } from '../../components/ui';
import { useStore } from '../../state/store';
import { clearTrouble, useTableFrame } from '../trouble';
import styles from './kit.module.css';

const MODE_WORDS = {
  chain: 'On Sepolia',
  standIn: 'Stand-in table · nothing here is on Sepolia',
  offline: 'Offline stand-in · nothing here is on Sepolia',
} as const;

/**
 * Under every board (PRD §6.4): where the table is played, and the last thing that went wrong,
 * in the world's words. With Under the Hood on, the real reason too.
 */
export function TableFrame() {
  const { mode, trouble } = useTableFrame();
  const underTheHood = useStore((s) => s.settings.advanced.underTheHood);
  if (!mode && !trouble) return null;
  return (
    <div className={styles.frame}>
      {mode && <span className={styles.frameMode}>{MODE_WORDS[mode]}</span>}
      {trouble && (
        <span className={styles.trouble} role="alert">
          {trouble.words}
          {underTheHood ? ` (${trouble.detail})` : ''}
        </span>
      )}
      {trouble && (
        <PixelButton variant="glass" size="sm" onClick={clearTrouble}>
          Dismiss
        </PixelButton>
      )}
    </div>
  );
}
