import type { Collectible, Objective } from './types';

/**
 * Chapter objectives, from the story beats. Required ones gate chapter completion (PRD §7.4);
 * the sealed game is always required. Optional ones are the side activities.
 */
export const OBJECTIVES: readonly Objective[] = [
  { id: 'prologue-deliver-slate', chapter: 'prologue', title: 'Deliver the last glass slate of the day', required: true },
  { id: 'prologue-first-seal', chapter: 'prologue', title: 'Seal a number with the Ring', required: true },
  { id: 'prologue-add-three', chapter: 'prologue', title: 'Add three to it without opening the seal', required: true },
  { id: 'prologue-escape', chapter: 'prologue', title: 'Slip out the back with the letter', required: true },

  { id: 'ch1-meet-ossery', chapter: 'ch1', title: 'Ask Mother Ossery about Tamsin', required: true },
  { id: 'ch1-lantern-night', chapter: 'ch1', title: 'Learn why Lantern Night died', required: true },
  { id: 'ch1-seal-wick', chapter: 'ch1', title: 'Seal a wick at the Moon Well', required: true },
  { id: 'ch1-long-wick', chapter: 'ch1', title: 'Play the Long Wick in Lantern Square', required: true },
  { id: 'ch1-kettle', chapter: 'ch1', title: 'Drop a sealed coin in the Kettle', required: false },
  { id: 'ch1-cups-and-pea', chapter: 'ch1', title: 'Beat the honest shell game', required: false },

  { id: 'ch2-find-press', chapter: 'ch2', title: 'Find the press in Captain Marrow’s hold', required: true },
  { id: 'ch2-tidegate-rules', chapter: 'ch2', title: 'Learn how the Tidegates inspect', required: true },
  { id: 'ch2-tidegate', chapter: 'ch2', title: 'Pass all three Tidegates', required: true },
  { id: 'ch2-grell', chapter: 'ch2', title: 'Stand before Customs Master Grell', required: true },
  { id: 'ch2-haggle', chapter: 'ch2', title: 'Strike a fair deal in the Fish Market', required: false },

  { id: 'ch3-hide-press', chapter: 'ch3', title: 'Hide the press in Hesper’s cellar', required: true },
  { id: 'ch3-granary-nights', chapter: 'ch3', title: 'Keep the village fed through Granary Nights', required: true },
  { id: 'ch3-petition', chapter: 'ch3', title: 'Carry the petition to every household', required: true },
  { id: 'ch3-lantern-vote', chapter: 'ch3', title: 'Hold the Lantern Vote', required: true },

  { id: 'ch4-enter-spire', chapter: 'ch4', title: 'Enter the Spire through the dry Moon Well', required: true },
  { id: 'ch4-lanternfall', chapter: 'ch4', title: 'Cross the Archive Floors unseen', required: true },
  { id: 'ch4-free-prisoners', chapter: 'ch4', title: 'Free Tamsin, Hesper and Marrow', required: true },
  { id: 'ch4-appraisal', chapter: 'ch4', title: 'Face Silas in the Appraisal', required: true },
  { id: 'ch4-prison-pacts', chapter: 'ch4', title: 'Broker a pact in the Prison Gallery', required: false },

  { id: 'ch5-gift-ring', chapter: 'ch5', title: 'Form the Gift Ring at the Midwinter tree', required: true },
  { id: 'ch5-deliveries', chapter: 'ch5', title: 'Deliver every sealed gift', required: true },
  { id: 'ch5-last-seal', chapter: 'ch5', title: 'Deliver the letter to Orrin', required: true },
  { id: 'ch5-midwinter-morning', chapter: 'ch5', title: 'Unseal the Gift Ring in the Square', required: true },
  { id: 'ch5-festivals', chapter: 'ch5', title: 'Visit every ward’s festival', required: false },
];

const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

/** Collectibles (PRD §7.3): Wick Stubs, Manifest Scraps, Grain Tallies and Archive Folios. */
export const COLLECTIBLES: readonly Collectible[] = [
  ...range(6).map((i): Collectible => ({ id: `ch1-wick-stub-${i}`, chapter: 'ch1', name: 'Wick Stub' })),
  ...range(5).map((i): Collectible => ({ id: `ch2-manifest-scrap-${i}`, chapter: 'ch2', name: 'Manifest Scrap' })),
  ...range(5).map((i): Collectible => ({ id: `ch3-grain-tally-${i}`, chapter: 'ch3', name: 'Grain Tally' })),
  ...range(6).map((i): Collectible => ({ id: `ch4-archive-folio-${i}`, chapter: 'ch4', name: 'Archive Folio' })),
];
