import styles from './Wipe.module.css';

export type WipePhase = 'idle' | 'cover' | 'reveal';

interface WipeProps {
  phase: WipePhase;
  /** Called when the cover or reveal half finishes. */
  onDone: () => void;
}

/**
 * The screen transition (PRD §5.1): an ink band sweeps across in 7 discrete steps, the screen
 * swaps while it is covered, and the band sweeps off. Reduced motion skips it (a cut).
 */
export function Wipe({ phase, onDone }: WipeProps) {
  if (phase === 'idle') return null;
  return <div className={styles.wipe} data-phase={phase} onAnimationEnd={onDone} aria-hidden="true" />;
}
