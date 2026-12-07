import { Glyph } from '../ui';
import styles from './WaxSeal.module.css';

/**
 * One wax seal on Tamsin's letter (PRD §5.4, §5.13).
 * - blank: plain wax; this seal has not been granted yet.
 * - pressed: wax with the brass tamga pressed in; the seal is granted.
 * - cracking: the letter beat on Chapter Complete; the pressed seal cracks open in 6 steps.
 */
export type WaxSealState = 'blank' | 'pressed' | 'cracking';

interface WaxSealProps {
  state: WaxSealState;
  /** For assistive tech, e.g. "Seal II". */
  label: string;
  /** Called when the cracking animation ends. */
  onCracked?: () => void;
}

export function WaxSeal({ state, label, onCracked }: WaxSealProps) {
  const spoken = state === 'blank' ? 'not yet granted' : state === 'pressed' ? 'granted' : 'opening';
  return (
    <span className={styles.seal} data-state={state} role="img" aria-label={`${label}: ${spoken}`}>
      {state !== 'blank' && <Glyph name="tamga" className={styles.mark} />}
      {state === 'cracking' && (
        <svg className={styles.crack} viewBox="0 0 16 16" shapeRendering="crispEdges" onAnimationEnd={onCracked} aria-hidden="true">
          <path d="M8 0h1v3h1v3h-1v3h1v3h-1v4h-1v-4h-1v-3h1v-3h-1v-3h1z" fill="#2a0f0c" />
        </svg>
      )}
    </span>
  );
}
