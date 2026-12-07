import { Glyph } from '../ui';
import styles from './CourierWipe.module.css';

export type CourierPhase = 'idle' | 'cover' | 'reveal';

interface CourierWipeProps {
  phase: CourierPhase;
  /** Where Wren is going, shown on the band. */
  to: string;
  /** Called when the cover or reveal half finishes. */
  onDone: () => void;
}

/**
 * Travel on the World Map (PRD §5.5): a 6-step courier-walk wipe. The band covers the map in six
 * steps with Wren walking at its edge, the map moves while covered, and the band walks off.
 * Reduced motion skips it (the caller travels at once).
 */
export function CourierWipe({ phase, to, onDone }: CourierWipeProps) {
  if (phase === 'idle') return null;
  return (
    <div className={styles.wrap} data-phase={phase} aria-hidden="true">
      <div className={styles.band} onAnimationEnd={(e) => e.target === e.currentTarget && onDone()}>
        <p className={styles.label}>To {to}</p>
      </div>
      <span className={styles.courier}>
        <span className={styles.frameA}>
          <Glyph name="courierA" scale={2} />
        </span>
        <span className={styles.frameB}>
          <Glyph name="courierB" scale={2} />
        </span>
      </span>
    </div>
  );
}
