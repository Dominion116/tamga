import type { Collectible, Objective } from './types';

/**
 * Chapter objectives, from the story beats. Required ones gate chapter completion (PRD §7.4);
 * the sealed game is always required. Optional ones are the side activities.
 */
export const OBJECTIVES: readonly Objective[] = [
  { id: 'prologue-deliver-slate', chapter: 'prologue', title: 'Deliver the last letter of the day', required: true },
  { id: 'prologue-first-seal', chapter: 'prologue', title: 'Seal a secret number with Tamsin’s ring', required: true },
  { id: 'prologue-add-three', chapter: 'prologue', title: 'Watch Tamsin add three to the hidden number', required: true },
  { id: 'prologue-escape', chapter: 'prologue', title: 'Escape with the ring and the letter', required: true },

  { id: 'ch1-lantern-night', chapter: 'ch1', title: 'Find out why the market closed', required: true },
  { id: 'ch1-meet-ossery', chapter: 'ch1', title: 'Ask Mother Ossery for help', required: true },
  { id: 'ch1-seal-wick', chapter: 'ch1', title: 'Get a hidden wick from the Moon Well', required: true },
  { id: 'ch1-long-wick', chapter: 'ch1', title: 'Play the Long Wick game', required: true },

  { id: 'ch2-find-press', chapter: 'ch2', title: 'Find Tamsin’s seal machine', required: true },
  { id: 'ch2-tidegate-rules', chapter: 'ch2', title: 'Find out how the customs gates work', required: true },
  { id: 'ch2-tidegate', chapter: 'ch2', title: 'Get two machine parts through the gates', required: true },
  { id: 'ch2-grell', chapter: 'ch2', title: 'See whether Grell lets you go', required: true },

  { id: 'ch3-hide-press', chapter: 'ch3', title: 'Hide the machine at Hesper’s farmhouse', required: true },
  { id: 'ch3-granary-nights', chapter: 'ch3', title: 'Make the food last five nights', required: true },
  { id: 'ch3-petition', chapter: 'ch3', title: 'Take the petition to the villagers', required: true },
  { id: 'ch3-lantern-vote', chapter: 'ch3', title: 'Hold a secret vote', required: true },

  { id: 'ch4-enter-spire', chapter: 'ch4', title: 'Get into the Glass Spire', required: true },
  { id: 'ch4-lanternfall', chapter: 'ch4', title: 'Cross the Archive Floors without being caught', required: true },
  { id: 'ch4-free-prisoners', chapter: 'ch4', title: 'Free Tamsin, Hesper and Captain Marrow', required: true },
  { id: 'ch4-appraisal', chapter: 'ch4', title: 'Beat Silas in the card game', required: true },
  { id: 'ch4-prison-pacts', chapter: 'ch4', title: 'Hold the prison stairs together', required: false },

  { id: 'ch5-gift-ring', chapter: 'ch5', title: 'Start the secret gift exchange', required: true },
  { id: 'ch5-deliveries', chapter: 'ch5', title: 'Deliver the three presents', required: true },
  { id: 'ch5-last-seal', chapter: 'ch5', title: 'Give Orrin his letter', required: true },
  { id: 'ch5-midwinter-morning', chapter: 'ch5', title: 'Find out who gave you your present', required: true },
  { id: 'ch5-festivals', chapter: 'ch5', title: 'Visit every celebration', required: false },
];

const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

/** Collectibles (PRD §7.3): Wick Stubs, Manifest Scraps, Grain Tallies and Archive Folios. */
export const COLLECTIBLES: readonly Collectible[] = [
  ...range(6).map((i): Collectible => ({ id: `ch1-wick-stub-${i}`, chapter: 'ch1', name: 'Wick Stub' })),
  ...range(5).map((i): Collectible => ({ id: `ch2-manifest-scrap-${i}`, chapter: 'ch2', name: 'Manifest Scrap' })),
  ...range(5).map((i): Collectible => ({ id: `ch3-grain-tally-${i}`, chapter: 'ch3', name: 'Grain Tally' })),
  ...range(6).map((i): Collectible => ({ id: `ch4-archive-folio-${i}`, chapter: 'ch4', name: 'Archive Folio' })),
];
