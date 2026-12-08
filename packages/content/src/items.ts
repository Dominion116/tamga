import type { Item } from './types';

/**
 * Inventory items (PRD §5.8, §7.3). Collectibles are listed separately (objectives.ts) and appear
 * in the inventory's Collectibles category when found.
 */
export const ITEMS: readonly Item[] = [
  // Prologue
  {
    id: 'tamga-ring',
    chapter: 'prologue',
    name: 'The Tamga Ring',
    description: 'Tamsin’s brass ring. Pressed into warm wax, it leaves a mark nobody can see behind.',
    note: 'One brass ring. Contents of anything it seals: unknown. Noted, with some irritation.',
    icon: 'ring',
    category: 'key',
    stackable: false,
    equip: 'ring',
  },
  {
    id: 'tamsins-letter',
    chapter: 'prologue',
    name: 'Tamsin’s Letter',
    description: 'Five seals of oxblood wax. To be delivered on the Longest Night, and not before.',
    note: 'Five seals. Zero readable. A personal record. Noted.',
    icon: 'letter',
    category: 'letter',
    stackable: false,
  },
  {
    id: 'glass-slates',
    chapter: 'prologue',
    name: 'Glass slates',
    description: 'Bureau post. Every word written on them can be read through the satchel.',
    note: 'Fully transparent. Fully compliant. Fully read by everyone on the street.',
    icon: 'slates',
    category: 'tool',
    stackable: true,
  },

  // Chapter I
  {
    id: 'market-chips',
    chapter: 'ch1',
    name: 'Market chips',
    description: 'Wooden chips from the Night Market, from before the Decree. Tuck swears they will be worth something again.',
    note: 'Legal tender at no lanterns whatsoever. Yet. Noted.',
    icon: 'chips',
    category: 'tool',
    stackable: true,
  },
  {
    id: 'sealed-wick',
    chapter: 'ch1',
    name: 'Sealed wick',
    description: 'A wick drawn from the Moon Well and sealed with the Ring. Nobody knows its length. Not even Wren.',
    note: 'Length: unknown. Length: unknowable. Length: fair. I have checked all three.',
    icon: 'wick',
    category: 'key',
    stackable: false,
  },
  {
    id: 'chestnuts',
    chapter: 'ch1',
    name: 'Bag of chestnuts',
    description: 'Hot chestnuts from Nell’s brazier. Paid for with a spark she did not need.',
    note: 'Edible. I am told. Noted.',
    icon: 'chestnuts',
    category: 'tool',
    stackable: true,
  },

  // Chapter II
  {
    id: 'press-crate',
    chapter: 'ch2',
    name: 'Tamsin’s press',
    description: 'Tamsin’s tamga press, taken apart into pieces small enough to hide in a crate of anything.',
    note: 'Evidence, says the Bureau. A workshop, says the courier. Weight: considerable. Noted.',
    icon: 'crate',
    category: 'key',
    stackable: false,
  },
  {
    id: 'wrong-coin',
    chapter: 'ch2',
    name: 'The wrong coin',
    description: 'Wren’s pay at the Fish Market. It looks like a crown and rings like a spoon.',
    note: 'Counterfeit. Struck at least twenty-five winters ago, by a very good hand. Noted, for later.',
    icon: 'coin',
    category: 'tool',
    stackable: false,
  },
];
