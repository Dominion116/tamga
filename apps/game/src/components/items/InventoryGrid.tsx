import type { KeyboardEvent } from 'react';
import { useRef } from 'react';
import { ItemIcon } from './ItemIcon';
import type { SatchelEntry } from './satchel';
import styles from './Items.module.css';

export const GRID_COLS = 6;
export const GRID_ROWS = 4;

interface InventoryGridProps {
  entries: readonly SatchelEntry[];
  selected: string | null;
  onSelect: (id: string) => void;
  /** Enter on a cell: the item's main action (inspect, or read the letter). */
  onUse: (entry: SatchelEntry) => void;
}

/**
 * The satchel's 6×4 grid (PRD §5.8): 16×16 icons in framed cells, a count on stacks. One tab stop;
 * the arrow keys (or the d-pad) move between items, Enter uses one.
 */
export function InventoryGrid({ entries, selected, onSelect, onUse }: InventoryGridProps) {
  const refs = useRef(new Map<number, HTMLButtonElement>());
  const active = Math.max(0, entries.findIndex((e) => e.id === selected));

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: GRID_COLS, ArrowUp: -GRID_COLS }[event.key];
    if (step === undefined) return;
    const next = active + step;
    const entry = entries[next];
    if (!entry) return;
    event.preventDefault();
    onSelect(entry.id);
    refs.current.get(next)?.focus();
  };

  return (
    <div className={styles.grid} role="grid" aria-label="Your bag" aria-rowcount={GRID_ROWS} onKeyDown={onKeyDown}>
      {Array.from({ length: GRID_ROWS }, (_, row) => (
        <div key={row} role="row" className={styles.row}>
          {Array.from({ length: GRID_COLS }, (_, col) => {
            const i = row * GRID_COLS + col;
            const entry = entries[i];
            if (!entry) return <div key={col} role="gridcell" className={styles.cell} />;
            const isSelected = i === active;
            return (
              <div key={col} role="gridcell" className={styles.cell}>
                <button
                  ref={(node) => {
                    if (node) refs.current.set(i, node);
                    else refs.current.delete(i);
                  }}
                  type="button"
                  className={styles.item}
                  aria-selected={isSelected}
                  aria-label={entry.count > 1 ? `${entry.name}, ${entry.count}` : entry.name}
                  tabIndex={isSelected ? 0 : -1}
                  onFocus={() => onSelect(entry.id)}
                  onClick={() => (isSelected ? onUse(entry) : onSelect(entry.id))}
                >
                  <ItemIcon name={entry.icon} />
                  {entry.count > 1 && <span className={styles.count}>{entry.count}</span>}
                </button>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
