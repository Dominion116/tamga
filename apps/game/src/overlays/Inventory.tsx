import { useMemo, useState } from 'react';
import type { ItemCategory } from '@tamga/content';
import type { OverlayProps } from '../app/OverlayStack';
import { EquipmentSlots } from '../components/items/EquipmentSlots';
import { GRID_COLS, GRID_ROWS, InventoryGrid } from '../components/items/InventoryGrid';
import { ItemDetail } from '../components/items/ItemDetail';
import type { SatchelEntry } from '../components/items/satchel';
import { satchel } from '../components/items/satchel';
import { WaxPurse } from '../components/items/WaxPurse';
import { Modal } from '../components/ui';
import { openOverlay } from '../state/actions';
import { newProgress } from '../state/progress';
import { useStore } from '../state/store';
import { inspect } from '../state/storyActions';
import styles from './Satchel.module.css';

const RAIL: readonly { id: ItemCategory; label: string }[] = [
  { id: 'key', label: 'Key Items' },
  { id: 'letter', label: 'Letters' },
  { id: 'tool', label: 'Tools' },
  { id: 'collectible', label: 'Collectibles' },
  { id: 'wax', label: 'Wax' },
];

/**
 * The satchel (PRD §5.8): the category rail along the top, the 6×4 grid, the selected item's detail, and the Ring
 * and Lantern slots. Tamsin's letter opens the letter view; anything with a note can be inspected.
 */
export function Inventory({ onClose }: OverlayProps) {
  const saved = useStore((s) => s.progress.current);
  const entries = useMemo(() => satchel(saved ?? newProgress()), [saved]);
  const [filter, setFilter] = useState<ItemCategory>('key');
  const shown = entries.filter((e) => e.category === filter);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = shown.find((e) => e.id === selectedId) ?? shown[0];

  const use = (entry: SatchelEntry) => {
    if (entry.readable) openOverlay('letter');
    else if (entry.note) inspect(entry.id);
  };

  return (
    <Modal open onClose={onClose} title="Satchel" width={300}>
      <div className={styles.inventory}>
        <div className={styles.rail} role="group" aria-label="Show">
          {RAIL.map((r) => (
            <button
              key={r.id}
              type="button"
              className={styles.railItem}
              aria-pressed={filter === r.id}
              onClick={() => {
                setFilter(r.id);
                setSelectedId(null);
              }}
            >
              {r.label}
            </button>
          ))}
        </div>

        {filter === 'wax' ? (
          <div className={styles.wide}>
            <WaxPurse />
          </div>
        ) : entries.length === 0 ? (
          <p className={`${styles.empty} ${styles.wide}`}>Your satchel is empty. Couriers travel light.</p>
        ) : (
          <>
            <div className={styles.gridColumn}>
              {shown.length === 0 ? (
                <p className={styles.empty} style={{ width: `calc(${GRID_COLS * 21} * var(--px))`, minHeight: `calc(${GRID_ROWS * 21} * var(--px))` }}>
                  Nothing of this kind yet.
                </p>
              ) : (
                <InventoryGrid entries={shown} selected={selected?.id ?? null} onSelect={setSelectedId} onUse={use} />
              )}
              <EquipmentSlots entries={entries} />
            </div>
            {selected && <ItemDetail entry={selected} onInspect={() => inspect(selected.id)} onRead={() => openOverlay('letter')} />}
          </>
        )}
      </div>
    </Modal>
  );
}
