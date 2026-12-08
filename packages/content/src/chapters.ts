import type { Chapter } from './types';

/**
 * The Prologue and the five chapters (PRD §7.3), from the story bible (draft 2, 6 Dec 2026).
 * Screens render whatever is here; no component imports a specific chapter.
 */
export const CHAPTERS: readonly Chapter[] = [
  {
    id: 'prologue',
    number: 0,
    title: 'Opaque Object',
    description: 'Night 11. Tamsin is taken, and Wren is left holding a ring and a letter.',
    summary:
      'You sealed a number Tamsin could not guess, and added three to it without opening it. Then the wardens came. The Ring and the five-sealed letter are yours now: deliver it on the Longest Night.',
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
    description: 'Bring the Night Market back with a wick that nobody can measure.',
    summary:
      'The great lantern burns again, and nobody could know when the wick would end. Mother Ossery opens the first seal, and points you to the docks, where Tamsin’s press lies hidden in a crate.',
    theme: 'Provable chance, private outcome',
    ward: 'lowerRing',
    nights: 'Nights 10–9',
    art: { card: null, complete: null, palette: { glass: 0.85, candle: 0.15 } },
    locations: ['market-row', 'ossery-dice-stall', 'lantern-square', 'lower-ring-moon-well'],
    objectives: ['ch1-meet-ossery', 'ch1-lantern-night', 'ch1-seal-wick', 'ch1-long-wick', 'ch1-kettle', 'ch1-cups-and-pea'],
    collectibles: ['ch1-wick-stub-1', 'ch1-wick-stub-2', 'ch1-wick-stub-3', 'ch1-wick-stub-4', 'ch1-wick-stub-5', 'ch1-wick-stub-6'],
    scenes: ['ch1-arrival', 'ch1-lantern-night', 'ch1-ossery', 'ch1-moon-well', 'ch1-challenge', 'ch1-verdict', 'ch1-first-seal'],
    sealedGames: ['longWick'],
    letterSeal: {
      index: 1,
      grantedBy: 'ossery',
      fragment:
        'O. — Do you remember the first night of the market? You counted the till three times because you didn’t trust yourself, and I laughed, and then you laughed, and we were nineteen. I kept the dice we carved that summer. One of them is under the last seal of this letter. It has never been rolled where anyone could see. Not even me.',
    },
    unlockCondition: { type: 'start' },
  },
  {
    id: 'ch2',
    number: 2,
    title: 'Brinehook Docks',
    description: 'Get Tamsin’s press past three Tidegates that see into every crate.',
    summary:
      'Grell waved a sealed crate through on an honest declaration, and Silas noticed. Captain Marrow opens the second seal: the coins were fake before they ever reached the bank.',
    theme: 'Hidden economies',
    ward: 'brinehook',
    nights: 'Nights 8–7',
    art: { card: null, complete: null, palette: { glass: 0.7, candle: 0.3 } },
    locations: ['quayside', 'the-marrow', 'fish-market', 'customs-house', 'harbour-moon-well'],
    objectives: ['ch2-find-press', 'ch2-tidegate-rules', 'ch2-tidegate', 'ch2-grell', 'ch2-haggle'],
    collectibles: ['ch2-manifest-scrap-1', 'ch2-manifest-scrap-2', 'ch2-manifest-scrap-3', 'ch2-manifest-scrap-4', 'ch2-manifest-scrap-5'],
    scenes: ['ch2-arrival', 'ch2-the-window', 'ch2-silas-offer', 'ch2-wrong-coin', 'ch2-gates', 'ch2-final-gate', 'ch2-second-seal'],
    sealedGames: ['tidegate'],
    letterSeal: {
      index: 2,
      grantedBy: 'marrow',
      fragment:
        'The coins were wrong before they ever reached your father’s bank. Every fake passed through the mint’s back room. Someone there could see which coins were good, and chose who would be left holding which. That was not a secret, O. That was a window only one man could look through.',
    },
    unlockCondition: { type: 'chapterComplete', chapter: 'ch1' },
  },
  {
    id: 'ch3',
    number: 3,
    title: 'The Millreach',
    description: 'Keep a village fed through five nights, then let it vote in secret.',
    summary:
      'The petition passed by one vote, and Hesper never said how she cast hers. The third seal held the hardest truth: Tamsin taught Silas Crane to cheat. That night, the Tallymen came.',
    theme: 'The sealed crowd',
    ward: 'millreach',
    nights: 'Nights 6–5',
    art: { card: null, complete: null, palette: { glass: 0.55, candle: 0.45 } },
    locations: ['mill-green', 'glass-granary', 'hesper-farmhouse', 'meeting-barn', 'millreach-moon-well'],
    objectives: ['ch3-hide-press', 'ch3-granary-nights', 'ch3-petition', 'ch3-lantern-vote'],
    collectibles: ['ch3-grain-tally-1', 'ch3-grain-tally-2', 'ch3-grain-tally-3', 'ch3-grain-tally-4', 'ch3-grain-tally-5'],
    scenes: ['ch3-arrival', 'ch3-hesper', 'ch3-granary', 'ch3-granary-dawn', 'ch3-petition', 'ch3-vote', 'ch3-count'],
    sealedGames: ['granary', 'lanternVote'],
    letterSeal: {
      index: 3,
      grantedBy: 'hesper',
      fragment:
        'Here is the part I have never told anyone. The clerk who ran those coins learned his hands from me: the palm, the switch, the false count. I taught a bright boy to cheat because it amused me. His name is Silas Crane. You made him your Assessor. I made him first.',
    },
    unlockCondition: { type: 'chapterComplete', chapter: 'ch2' },
  },
  {
    id: 'ch4',
    number: 4,
    title: 'The Glass Spire',
    description: 'Cross floors where every warden sees everything, except a sealed courier.',
    summary:
      'Silas could not read his own card, and the Clear Room watched him lose. Ledger opens the fourth seal with his witness ring. Orrin keeps the Decree. Two nights to Midwinter.',
    theme: 'The contract as referee, blind to yourself',
    ward: 'spire',
    nights: 'Nights 4–2',
    // The coldest, brightest palette in the game: the one place the seals glow like coals.
    art: { card: null, complete: null, palette: { glass: 0.75, candle: 0.25 } },
    // Wren gets in through the dry Moon Well, so it is the hub.
    locations: ['spire-moon-well', 'lobby-of-clarity', 'archive-floors', 'prison-gallery', 'clear-room'],
    objectives: ['ch4-enter-spire', 'ch4-lanternfall', 'ch4-free-prisoners', 'ch4-appraisal', 'ch4-prison-pacts'],
    collectibles: ['ch4-archive-folio-1', 'ch4-archive-folio-2', 'ch4-archive-folio-3', 'ch4-archive-folio-4', 'ch4-archive-folio-5', 'ch4-archive-folio-6'],
    scenes: ['ch4-dry-well', 'ch4-lobby', 'ch4-archive', 'ch4-pell-passes', 'ch4-prisoners', 'ch4-clear-room', 'ch4-archive-opens'],
    sealedGames: ['lanternfall', 'appraisal'],
    letterSeal: {
      index: 4,
      grantedBy: 'ledger',
      fragment:
        'You built a city where everyone can see. But someone always sees first. A seal is the other answer: a promise that nobody peeks, not the player, not the dealer, not even the one who made it, and that anyone can check the result. I built it for you. I’m sorry it took me eleven years.',
    },
    unlockCondition: { type: 'chapterComplete', chapter: 'ch3' },
  },
  {
    id: 'ch5',
    number: 5,
    title: 'The Longest Night',
    description: 'Carry the whole city’s sealed gifts, and the last letter, on Midwinter’s eve.',
    summary:
      'Orrin read the last seal by his own lamp, and you never saw a word. Curtains went up across Vitrea, and over the Spire door the city carved its new motto: Nothing peeked, everything proven.',
    theme: 'Holiday',
    ward: 'city',
    nights: 'Night 1, then Midwinter morning',
    art: { card: null, complete: null, palette: { glass: 0.1, candle: 0.9 } },
    locations: ['spire-lobby', 'lit-market', 'busy-harbour', 'millreach-bonfire', 'spire-door', 'midwinter-square'],
    objectives: ['ch5-gift-ring', 'ch5-deliveries', 'ch5-last-seal', 'ch5-midwinter-morning', 'ch5-festivals'],
    collectibles: [],
    scenes: ['ch5-longest-night', 'ch5-the-ring', 'ch5-market', 'ch5-harbour', 'ch5-bonfire', 'ch5-last-seal', 'ch5-morning', 'ch5-curtains'],
    sealedGames: ['giftRing'],
    // The fifth seal is addressed to Orrin Vale and opens for no one else. Its text is never shown.
    letterSeal: { index: 5, grantedBy: 'orrin', fragment: null },
    unlockCondition: { type: 'chapterComplete', chapter: 'ch4' },
  },
];
