import { useSyncExternalStore } from 'react';
import { Glyph } from '../ui';
import styles from './RotateCard.module.css';

const QUERY = '(orientation: portrait) and (pointer: coarse)';

function subscribe(listener: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener('change', listener);
  return () => media.removeEventListener('change', listener);
}

/** Phones held upright: gameplay waits for landscape (PRD §5.15). */
export function usePortraitPhone(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches);
}

export function RotateCard() {
  return (
    <div className={styles.card} role="alert">
      <span className={styles.phone}>
        <Glyph name="phone" scale={3} />
      </span>
      <p>Turn your phone sideways to play.</p>
    </div>
  );
}
