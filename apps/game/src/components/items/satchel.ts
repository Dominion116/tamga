import type { ChapterId, ItemCategory } from '@tamga/content';
import { chapterFor, COLLECTIBLES, ITEMS } from '@tamga/content';
import type { Progress } from '../../state/progress';
import type { IconId } from './ItemIcon';

/** One cell of the satchel: an item, or a collectible Wren has found. */
export interface SatchelEntry {
  id: string;
  name: string;
  description: string;
  /** Ledger's note, shown on a close look. */
  note: string | null;
  icon: IconId;
  category: ItemCategory;
  count: number;
  equip?: 'ring' | 'lantern';
  /** Only Tamsin's letter can be read. */
  readable: boolean;
}

const COLLECTIBLE_ICONS: Partial<Record<ChapterId, IconId>> = { ch1: 'stub', ch2: 'scrap', ch3: 'tally', ch4: 'folio' };

/** Everything Wren carries, items first in story order, then the collectibles she has found. */
export function satchel(progress: Progress): SatchelEntry[] {
  const items = ITEMS.filter((i) => (progress.inventory[i.id] ?? 0) > 0).map(
    (i): SatchelEntry => ({
      id: i.id,
      name: i.name,
      description: i.description,
      note: i.note,
      icon: i.icon,
      category: i.category,
      count: progress.inventory[i.id] ?? 0,
      equip: i.equip,
      readable: i.category === 'letter',
    }),
  );
  // Collectibles stack by chapter, so a whole game's worth still fits the grid.
  const byChapter = new Map<ChapterId, string[]>();
  COLLECTIBLES.filter((c) => progress.collectedItems.includes(c.id)).forEach((c) =>
    byChapter.set(c.chapter, [...(byChapter.get(c.chapter) ?? []), c.name]),
  );
  const found = [...byChapter].map(([id, names]): SatchelEntry => {
    const chapter = chapterFor(id);
    return {
      id: `collectibles:${id}`,
      name: names[0] ?? 'Keepsake',
      description: `${names.length} of the ${chapter.collectibles.length} hidden in ${chapter.title}.`,
      note: null,
      icon: COLLECTIBLE_ICONS[id] ?? 'scrap',
      category: 'collectible',
      count: names.length,
      readable: false,
    };
  });
  return [...items, ...found];
}

/** Things in the street that can be looked at closely, keyed 'prop:<id>'. */
const PROPS: Record<string, Omit<SatchelEntry, 'id' | 'count' | 'category' | 'readable'>> = {
  'prop:lantern': {
    name: 'Glass lantern',
    description: 'A street lamp in a glass case, as the Decree requires. The wick inside is in plain view, and so is how much of it is left.',
    note: 'Anyone may measure it. That was the trouble. Noted.',
    icon: 'lantern',
  },
};

/** What the inspect overlay shows for an item, a found collectible, or a prop. */
export function inspectable(progress: Progress, id: string): SatchelEntry | undefined {
  const prop = PROPS[id];
  if (prop) return { ...prop, id, count: 1, category: 'tool', readable: false };
  return satchel(progress).find((e) => e.id === id);
}
