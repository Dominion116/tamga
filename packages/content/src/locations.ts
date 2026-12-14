import type { Location, LocationId } from './types';

/**
 * Every location (PRD §7.3), from the story bible's chapter settings, placed on the 640×360 map of
 * Vitrea: the Millreach farmlands to the north-west, the Lower Ring to the south-west, the Glass
 * Spire in the middle, and Brinehook Docks on the harbour to the east. The first location of each
 * chapter is its hub, where Wren arrives. Chapter III revisits every ward.
 */
export const LOCATIONS: readonly Location[] = [
  // Prologue
  {
    id: 'hask-and-daughter',
    chapter: 'prologue',
    ward: 'lowerRing',
    name: 'Tamsin’s Post Shop',
    blurb: 'Home. Wren works here as a courier, and Tamsin invents things in the back.',
    mapPos: { x: 236, y: 276 },
    discoveredBy: { type: 'chapterStarted' },
    objectives: ['prologue-deliver-slate', 'prologue-first-seal', 'prologue-add-three', 'prologue-escape'],
    collectibles: [],
  },

  // Chapter I: the Lower Ring
  {
    id: 'market-row',
    chapter: 'ch1',
    ward: 'lowerRing',
    name: 'Market Row',
    blurb: 'A street of closed stalls. Only Tuck’s noodle cart is still open.',
    mapPos: { x: 196, y: 248 },
    discoveredBy: { type: 'chapterStarted' },
    objectives: ['ch1-lantern-night'],
    collectibles: ['ch1-wick-stub-1', 'ch1-wick-stub-2'],
  },
  {
    id: 'ossery-dice-stall',
    chapter: 'ch1',
    ward: 'lowerRing',
    name: 'Ossery’s Dice Stall',
    blurb: 'Mother Ossery, an old friend of Tamsin’s, carves and sells dice here.',
    mapPos: { x: 156, y: 268 },
    discoveredBy: { type: 'chapterStarted' },
    objectives: ['ch1-meet-ossery'],
    collectibles: ['ch1-wick-stub-3'],
  },
  {
    id: 'lantern-square',
    chapter: 'ch1',
    ward: 'lowerRing',
    name: 'Lantern Square',
    blurb: 'The giant lantern stands here. This is where the Long Wick game is played.',
    mapPos: { x: 228, y: 222 },
    discoveredBy: { type: 'objective', objective: 'ch1-meet-ossery' },
    objectives: ['ch1-long-wick'],
    collectibles: ['ch1-wick-stub-4', 'ch1-wick-stub-5'],
    sealedGame: 'longWick',
  },
  {
    id: 'lower-ring-moon-well',
    chapter: 'ch1',
    ward: 'lowerRing',
    name: 'The Moon Well',
    blurb: 'A well that gives random results. Nobody can choose or predict them.',
    mapPos: { x: 172, y: 300 },
    discoveredBy: { type: 'objective', objective: 'ch1-lantern-night' },
    objectives: ['ch1-seal-wick'],
    collectibles: ['ch1-wick-stub-6'],
  },

  // Chapter II: Brinehook Docks
  {
    id: 'quayside',
    chapter: 'ch2',
    ward: 'brinehook',
    name: 'The Quayside',
    blurb: 'Where the ships tie up. Their cargo lists are posted on a glass wall.',
    mapPos: { x: 484, y: 238 },
    discoveredBy: { type: 'chapterStarted' },
    objectives: ['ch2-tidegate-rules'],
    collectibles: ['ch2-manifest-scrap-1'],
  },
  {
    id: 'the-marrow',
    chapter: 'ch2',
    ward: 'brinehook',
    name: 'The Marrow',
    blurb: 'Captain Marrow’s ship. Tamsin’s seal machine is hidden on board.',
    mapPos: { x: 548, y: 266 },
    discoveredBy: { type: 'chapterStarted' },
    objectives: ['ch2-find-press'],
    collectibles: ['ch2-manifest-scrap-2'],
  },
  {
    id: 'fish-market',
    chapter: 'ch2',
    ward: 'brinehook',
    name: 'The Fish Market',
    blurb: 'Half the stalls are empty. You might learn something about the fake coins.',
    mapPos: { x: 462, y: 276 },
    discoveredBy: { type: 'objective', objective: 'ch2-find-press' },
    objectives: [],
    collectibles: ['ch2-manifest-scrap-3'],
  },
  {
    id: 'customs-house',
    chapter: 'ch2',
    ward: 'brinehook',
    name: 'The Customs House',
    blurb: 'Three customs gates, run by Grell. Everything leaving the docks is checked here.',
    mapPos: { x: 512, y: 202 },
    discoveredBy: { type: 'objective', objective: 'ch2-tidegate-rules' },
    objectives: ['ch2-tidegate', 'ch2-grell'],
    collectibles: ['ch2-manifest-scrap-4'],
    sealedGame: 'tidegate',
  },
  {
    id: 'harbour-moon-well',
    chapter: 'ch2',
    ward: 'brinehook',
    name: 'Harbour Moon Well',
    blurb: 'The docks’ own Moon Well, at the end of the harbour wall.',
    mapPos: { x: 596, y: 304 },
    discoveredBy: { type: 'objective', objective: 'ch2-tidegate-rules' },
    objectives: [],
    collectibles: ['ch2-manifest-scrap-5'],
  },



  // Chapter III: the whole city
  {
    id: 'spire-lobby',
    chapter: 'ch3',
    ward: 'city',
    name: 'The Spire Entrance',
    blurb: 'People from all over the city have gathered here for Midwinter.',
    mapPos: { x: 338, y: 204 },
    discoveredBy: { type: 'chapterStarted' },
    objectives: [],
    collectibles: [],
  },
  {
    id: 'lit-market',
    chapter: 'ch3',
    ward: 'city',
    name: 'The Night Market',
    blurb: 'Open and busy again. The first present goes here.',
    mapPos: { x: 212, y: 262 },
    discoveredBy: { type: 'chapterStarted' },
    objectives: ['ch3-festivals'],
    collectibles: [],
  },
  {
    id: 'busy-harbour',
    chapter: 'ch3',
    ward: 'city',
    name: 'The Harbour',
    blurb: 'Ships are trading again. The second present goes here.',
    mapPos: { x: 500, y: 252 },
    discoveredBy: { type: 'chapterStarted' },
    objectives: [],
    collectibles: [],
  },
  {
    id: 'millreach-bonfire',
    chapter: 'ch3',
    ward: 'city',
    name: 'The Village Bonfire',
    blurb: 'The Millreach is celebrating. The third present goes here.',
    mapPos: { x: 164, y: 110 },
    discoveredBy: { type: 'chapterStarted' },
    objectives: ['ch3-deliveries'],
    collectibles: [],
  },
  {
    id: 'spire-door',
    chapter: 'ch3',
    ward: 'city',
    name: 'The Spire Door',
    blurb: 'Orrin’s front door. This is where Tamsin’s letter ends its journey.',
    mapPos: { x: 318, y: 140 },
    discoveredBy: { type: 'objective', objective: 'ch3-deliveries' },
    objectives: ['ch3-last-seal'],
    collectibles: [],
  },
  {
    id: 'midwinter-square',
    chapter: 'ch3',
    ward: 'city',
    name: 'Midwinter Square',
    blurb: 'The gift exchange starts here at the tree, and ends here in the morning.',
    mapPos: { x: 262, y: 236 },
    // The ring forms here on the evening, and unseals here in the morning (two sittings).
    discoveredBy: { type: 'chapterStarted' },
    objectives: ['ch3-gift-ring', 'ch3-midwinter-morning'],
    collectibles: [],
    sealedGame: 'giftRing',
  },
];

/** Chapter III's static courier route (PRD §5.5): the order of the Longest Night's gift deliveries. */
export const COURIER_ROUTE: readonly LocationId[] = [
  'spire-lobby',
  'lit-market',
  'busy-harbour',
  'millreach-bonfire',
  'spire-door',
  'midwinter-square',
];

/** The map is drawn at 2× the 320×180 canvas (PRD §5.5). */
export const MAP_WIDTH = 640;
export const MAP_HEIGHT = 360;
