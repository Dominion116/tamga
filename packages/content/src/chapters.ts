import type { Chapter } from './types';

/**
 * The Prologue and the three chapters (PRD §7.3), from the story bible (draft 2, 6 Dec 2026).
 * Screens render whatever is here; no component imports a specific chapter.
 */
export const CHAPTERS: readonly Chapter[] = [
  {
    id: 'prologue',
    number: 0,
    title: 'The Hidden Number',
    description: 'Tamsin is arrested for inventing privacy. Escape with her ring and letter.',
    summary:
      'Tamsin showed you a seal: it hides a number from everyone, yet the number can still be used and checked. The Bureau arrested her for it. Now you carry her ring, and a letter for the Governor.',
    theme: 'Seal-craft: a number nobody can see that can still be added to',
    ward: 'lowerRing',
    nights: 'Night 11',
    art: { card: null, complete: null, palette: { glass: 0.9, candle: 0.1 } },
    locations: ['hask-and-daughter'],
    objectives: ['prologue-deliver-slate', 'prologue-first-seal', 'prologue-add-three', 'prologue-escape'],
    collectibles: [],
    scenes: ['prologue-last-slate', 'prologue-sealing', 'prologue-arrest'],
    sealedGames: [],
    unlockCondition: { type: 'start' },
  },
  {
    id: 'ch1',
    number: 1,
    title: 'The Lamplit Market',
    description: 'Bring a dying market back to life with a game nobody can cheat.',
    summary:
      'You hid the wick, so nobody could wait for the end and steal the prize. The market is busy again. Mother Ossery opened the first seal and told you where Tamsin’s seal machine is hidden.',
    theme: 'Fair chance that nobody can see or control',
    ward: 'lowerRing',
    nights: 'Nights 10–9',
    art: { card: null, complete: null, palette: { glass: 0.85, candle: 0.15 } },
    locations: ['market-row', 'ossery-dice-stall', 'lantern-square', 'lower-ring-moon-well'],
    objectives: ['ch1-lantern-night', 'ch1-meet-ossery', 'ch1-seal-wick', 'ch1-long-wick'],
    collectibles: ['ch1-wick-stub-1', 'ch1-wick-stub-2', 'ch1-wick-stub-3', 'ch1-wick-stub-4', 'ch1-wick-stub-5', 'ch1-wick-stub-6'],
    scenes: ['ch1-arrival', 'ch1-lantern-night', 'ch1-ossery', 'ch1-moon-well', 'ch1-challenge', 'ch1-verdict', 'ch1-first-seal'],
    sealedGames: ['longWick'],
    letterSeal: {
      index: 1,
      grantedBy: 'ossery',
      fragment:
        'Dear Orrin, do you remember the first night of the market? You counted the money three times because you were so nervous. I laughed, and then you laughed too. We were nineteen. I still have the dice we carved that summer. I have kept something for you, with the last part of this letter.',
    },
    unlockCondition: { type: 'start' },
  },
  {
    id: 'ch2',
    number: 2,
    title: 'Brinehook Docks',
    description: 'Smuggle Tamsin’s seal machine past three customs gates.',
    summary:
      'Customs Master Grell could check your labels without seeing inside your crates, and he stood up to Silas Crane. Captain Marrow opened the second seal: the fake coins came from inside the mint.',
    theme: 'Proving something without showing it',
    ward: 'brinehook',
    nights: 'Nights 8–7',
    art: { card: null, complete: null, palette: { glass: 0.7, candle: 0.3 } },
    locations: ['quayside', 'the-marrow', 'fish-market', 'customs-house', 'harbour-moon-well'],
    objectives: ['ch2-find-press', 'ch2-tidegate-rules', 'ch2-tidegate', 'ch2-grell'],
    collectibles: ['ch2-manifest-scrap-1', 'ch2-manifest-scrap-2', 'ch2-manifest-scrap-3', 'ch2-manifest-scrap-4', 'ch2-manifest-scrap-5'],
    scenes: ['ch2-arrival', 'ch2-the-window', 'ch2-silas-offer', 'ch2-wrong-coin', 'ch2-gates', 'ch2-final-gate', 'ch2-second-seal'],
    sealedGames: ['tidegate'],
    letterSeal: {
      index: 2,
      grantedBy: 'marrow',
      fragment:
        'The coins were fake before they ever reached your father’s bank. They came from inside the mint. Someone there could tell which coins were real, and he chose who would be left with the fakes. Secrets did not ruin your family, Orrin. One man who could see what nobody else could did.',
    },
    unlockCondition: { type: 'chapterComplete', chapter: 'ch1' },
  },
  {
    id: 'ch3',
    number: 3,
    title: 'The Longest Night',
    description: 'Bring back Midwinter, and deliver Tamsin’s letter at last.',
    summary:
      'Orrin read the last part of the letter in private, and he ended the Glass Law. Curtains went up all over the city. Its new motto is “Nothing peeked, everything proven.”',
    theme: 'Secret gifts',
    ward: 'city',
    nights: 'Night 1, then Midwinter morning',
    art: { card: null, complete: null, palette: { glass: 0.1, candle: 0.9 } },
    locations: ['spire-lobby', 'lit-market', 'busy-harbour', 'millreach-bonfire', 'spire-door', 'midwinter-square'],
    objectives: ['ch3-gift-ring', 'ch3-deliveries', 'ch3-last-seal', 'ch3-midwinter-morning', 'ch3-festivals'],
    collectibles: [],
    scenes: ['ch3-longest-night', 'ch3-the-ring', 'ch3-market', 'ch3-harbour', 'ch3-bonfire', 'ch3-last-seal', 'ch3-morning', 'ch3-curtains'],
    sealedGames: ['giftRing'],
    // The last seal is addressed to Orrin Vale and opens for no one else. Its text is never shown.
    letterSeal: { index: 3, grantedBy: 'orrin', fragment: null },
    unlockCondition: { type: 'chapterComplete', chapter: 'ch2' },
  },
];
