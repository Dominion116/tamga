import { PixelButton, PixelPanel } from '../components/ui';
import { goTo } from '../state/actions';
import styles from './PlaceholderScreen.module.css';

interface PlaceholderScreenProps {
  title: string;
  /** The PRD phase that builds this screen. */
  phase: number;
  note?: string;
}

/** Stands in for a screen a later phase builds, so every menu item already leads somewhere. */
export function PlaceholderScreen({ title, phase, note }: PlaceholderScreenProps) {
  return (
    <div className={styles.wrap}>
      <PixelPanel variant="glass" title={title} className={styles.panel}>
        <p className={styles.text}>This part of Vitrea is still being built. It opens in phase {phase}.</p>
        {note && <p className={styles.text}>{note}</p>}
        <PixelButton variant="candle" size="sm" autoFocus onClick={() => goTo('menu')}>
          Main menu
        </PixelButton>
      </PixelPanel>
    </div>
  );
}
