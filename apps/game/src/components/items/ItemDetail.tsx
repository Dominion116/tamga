import { PixelButton } from '../ui';
import { ItemIcon } from './ItemIcon';
import type { SatchelEntry } from './satchel';
import styles from './Items.module.css';

interface ItemDetailProps {
  entry: SatchelEntry;
  onInspect: () => void;
  onRead: () => void;
}

/** The selected item (PRD §5.8): its icon, name, count and description, and what can be done with it. */
export function ItemDetail({ entry, onInspect, onRead }: ItemDetailProps) {
  return (
    <section className={styles.detail} aria-label="Selected item">
      <div className={styles.detailHead}>
        <span className={styles.detailIcon}>
          <ItemIcon name={entry.icon} size={32} />
        </span>
        <h3 className={styles.detailName}>
          {entry.name}
          {entry.count > 1 && <span className={styles.detailCount}> ×{entry.count}</span>}
        </h3>
      </div>
      <p className={styles.detailText}>{entry.description}</p>
      <div className={styles.detailActions}>
        {entry.readable && (
          <PixelButton variant="candle" size="sm" onClick={onRead}>
            Read
          </PixelButton>
        )}
        {entry.note && (
          <PixelButton variant="parchment" size="sm" onClick={onInspect}>
            Inspect
          </PixelButton>
        )}
      </div>
    </section>
  );
}
