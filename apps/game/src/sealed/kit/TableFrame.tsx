import { PixelButton } from '../../components/ui';
import { useStore } from '../../state/store';
import { clearTrouble, useTableFrame } from '../trouble';
import styles from './kit.module.css';

const MODE_WORDS = {
  chain: 'Live on the Sepolia test network',
  standIn: 'Practice mode · not on the blockchain',
  offline: 'Practice mode · the network could not be used',
} as const;

/**
 * Under every board (PRD §6.4): where the table is played, and the last thing that went wrong,
 * in plain words, with a button that shows the rules again. With Under the Hood on, the real reason too.
 */
export function TableFrame({ onRules }: { onRules: () => void }) {
  const { mode, trouble } = useTableFrame();
  const underTheHood = useStore((s) => s.settings.advanced.underTheHood);
  return (
    <div className={styles.frame}>
      <PixelButton variant="glass" size="sm" onClick={onRules}>
        How to play
      </PixelButton>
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
