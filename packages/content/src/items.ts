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
    name: 'Tamsin’s ring',
    description: 'Press it into warm wax to seal something. Whatever is under the seal stays hidden from everyone.',
    note: 'I cannot see what it seals. I have tried. Noted.',
    icon: 'ring',
    category: 'key',
    stackable: false,
    equip: 'ring',
  },
  {
    id: 'tamsins-letter',
    chapter: 'prologue',
    name: 'Tamsin’s Letter',
    description: 'A letter to Governor Orrin Vale, closed with three seals. Deliver it on Midwinter’s Eve.',
    note: 'Two seals can be opened by Tamsin’s friends. The third opens only for the Governor.',
    icon: 'letter',
    category: 'letter',
    stackable: false,
  },
  {
    id: 'glass-slates',
    chapter: 'prologue',
    name: 'Glass letters',
    description: 'Normal post in Vitrea. It is written on clear glass, so anyone can read it.',
    note: 'By the time a letter arrives, the whole street knows what it says.',
    icon: 'slates',
    category: 'tool',
    stackable: true,
  },

  // Chapter I
  {
    id: 'market-chips',
    chapter: 'ch1',
    name: 'Old market tokens',
    description: 'Wooden tokens from the market’s good old days. Tuck gave them to you for luck.',
    note: 'They cannot buy anything. He gave them away with a smile, so I think they are worth something.',
    icon: 'chips',
    category: 'tool',
    stackable: true,
  },
  {
    id: 'sealed-wick',
    chapter: 'ch1',
    name: 'The sealed wick',
    description: 'A wick from the Moon Well. Nobody knows how long it is, not even you.',
    note: 'Nobody can measure it, so nobody can cheat.',
    icon: 'wick',
    category: 'key',
    stackable: false,
  },
  {
    id: 'chestnuts',
    chapter: 'ch1',
    name: 'Bag of chestnuts',
    description: 'Hot chestnuts from Nell, to say thank you.',
    note: 'I am made of brass, so I cannot eat them. They look good.',
    icon: 'chestnuts',
    category: 'tool',
    stackable: true,
  },

  // Chapter II
  {
    id: 'press-crate',
    chapter: 'ch2',
    name: 'Tamsin’s seal machine',
    description: 'The machine that makes the seals. It is in pieces, so it can be hidden in other crates.',
    note: 'If the Bureau finds this, nobody will ever make a seal again.',
    icon: 'crate',
    category: 'key',
    stackable: false,
  },
  {
    id: 'wrong-coin',
    chapter: 'ch2',
    name: 'The fake coin',
    description: 'It looks real, but it makes a dull sound. Coins like this ruined many families years ago.',
    note: 'Very good work, made inside the mint. I think I know who did it.',
    icon: 'coin',
    category: 'tool',
    stackable: false,
  },


  // Chapter III
  {
    id: 'sealed-gifts',
    chapter: 'ch3',
    name: 'Wrapped presents',
    description: 'Presents to deliver across the city. You don’t know who sent them or what is inside.',
    note: 'Three presents: the market, the harbour and the village bonfire, in that order.',
    icon: 'gift',
    category: 'tool',
    stackable: true,
  },
  {
    id: 'sealed-die',
    chapter: 'ch3',
    name: 'A little box',
    description: 'Tamsin’s present for Orrin. Something small rattles inside.',
    note: 'It is not for you, and it is not for me. Let us leave it closed.',
    icon: 'die',
    category: 'key',
    stackable: false,
  },
];
