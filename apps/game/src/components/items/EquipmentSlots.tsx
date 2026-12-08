import { ItemIcon } from './ItemIcon';
import type { SatchelEntry } from './satchel';
import styles from './Items.module.css';

const SLOTS = [
  { id: 'ring', label: 'Ring', empty: 'No ring' },
  { id: 'lantern', label: 'Lantern', empty: 'Empty' },
] as const;

/**
 * What Wren wears (PRD §5.8): the Ring and the Lantern. Owning an item that belongs in a slot puts
 * it there; there is nothing to swap in v1. The Lantern slot fills in Chapter IV.
 */
export function EquipmentSlots({ entries }: { entries: readonly SatchelEntry[] }) {
  return (
    <ul className={styles.slots} aria-label="Equipment">
      {SLOTS.map((slot) => {
        const worn = entries.find((e) => e.equip === slot.id);
        return (
          <li key={slot.id} className={styles.slot} data-empty={!worn || undefined}>
            <span className={styles.slotIcon}>
              <ItemIcon name={worn?.icon ?? (slot.id === 'lantern' ? 'lantern' : 'ring')} />
            </span>
            <span className={styles.slotText}>
              <span className={styles.slotLabel}>{slot.label}</span>
              <span>{worn?.name ?? slot.empty}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
