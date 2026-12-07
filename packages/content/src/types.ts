/*
 * Content types (PRD §7.2). Handwritten, so importing content never pulls zod into the game
 * bundle; schemas.ts holds the matching zod schemas and a compile-time check that they agree.
 */

export const CHAPTER_IDS = ['prologue', 'ch1', 'ch2', 'ch3', 'ch4', 'ch5'] as const;
export type ChapterId = (typeof CHAPTER_IDS)[number];
export type ChapterNumber = 0 | 1 | 2 | 3 | 4 | 5;

export const WARD_IDS = ['lowerRing', 'brinehook', 'millreach', 'spire', 'city'] as const;
export type WardId = (typeof WARD_IDS)[number];

export const WARD_NAMES: Record<WardId, string> = {
  lowerRing: 'The Lower Ring',
  brinehook: 'Brinehook Docks',
  millreach: 'The Millreach',
  spire: 'The Glass Spire',
  city: 'The whole city',
};

export const NPC_IDS = ['wren', 'ledger', 'tamsin', 'orrin', 'silas', 'ossery', 'marrow', 'grell', 'hesper', 'pell'] as const;
export type NpcId = (typeof NPC_IDS)[number];

/** How each character is named on screen. */
export const NPC_NAMES: Record<NpcId, string> = {
  wren: 'Wren',
  ledger: 'Ledger',
  tamsin: 'Tamsin Hask',
  orrin: 'Orrin Vale',
  silas: 'Silas Crane',
  ossery: 'Mother Ossery',
  marrow: 'Captain Marrow',
  grell: 'Customs Master Grell',
  hesper: 'Hesper Vale',
  pell: 'Inspector Pell',
};

/** The seven sealed games (PRD §8). */
export const GAME_IDS = ['longWick', 'tidegate', 'granary', 'lanternVote', 'lanternfall', 'appraisal', 'giftRing'] as const;
export type GameId = (typeof GAME_IDS)[number];

/** The sealed games’ names, as the player sees them. */
export const GAME_NAMES: Record<GameId, string> = {
  longWick: 'The Long Wick',
  tidegate: 'The Tidegates',
  granary: 'Granary Nights',
  lanternVote: 'The Lantern Vote',
  lanternfall: 'Lanternfall',
  appraisal: 'The Appraisal',
  giftRing: 'The Gift Ring',
};

/** Location, scene, objective and collectible ids are kebab-case strings, checked by validate.ts. */
export type LocationId = string;
export type SceneId = string;
export type ObjectiveId = string;
export type CollectibleId = string;

/** How far a chapter's colours lean cold (glass) or warm (candle); the two add up to 1. */
export interface PaletteWeighting {
  glass: number;
  candle: number;
}

export interface LetterSeal {
  /** Which of the five seals on Tamsin's letter this chapter opens. */
  index: 1 | 2 | 3 | 4 | 5;
  grantedBy: NpcId;
  /** The fragment Wren reads, in Tamsin's voice. Null for the fifth seal, which is never shown. */
  fragment: string | null;
}

export type UnlockCondition = { type: 'start' } | { type: 'chapterComplete'; chapter: ChapterId };

export interface Chapter {
  id: ChapterId;
  number: ChapterNumber;
  title: string;
  /** One line, for the Chapter Select card. */
  description: string;
  /** Two or three lines, for the Chapter Complete screen. */
  summary: string;
  theme: string;
  ward: WardId;
  /** When in the eleven nights before Midwinter it takes place. */
  nights: string;
  /** Art paths under public/assets; null until the recoloured art exists (placeholders are drawn). */
  art: { card: string | null; complete: string | null; palette: PaletteWeighting };
  /** The first location is the chapter's hub, where Wren arrives. */
  locations: readonly LocationId[];
  objectives: readonly ObjectiveId[];
  collectibles: readonly CollectibleId[];
  /** Dialogue scenes arrive in Phase 6. */
  scenes: readonly SceneId[];
  sealedGames: readonly GameId[];
  letterSeal?: LetterSeal;
  unlockCondition: UnlockCondition;
}

/** When a location appears on the map. Flags join these with dialogue in Phase 6. */
export type LocationCondition =
  | { type: 'chapterStarted' }
  | { type: 'objective'; objective: ObjectiveId };

export interface Location {
  id: LocationId;
  chapter: ChapterId;
  ward: WardId;
  name: string;
  /** One line for the location panel. */
  blurb: string;
  /** Position on the 640×360 map, in map pixels. */
  mapPos: { x: number; y: number };
  discoveredBy: LocationCondition;
  /** Objectives done here; each objective is at exactly one location. */
  objectives: readonly ObjectiveId[];
  collectibles: readonly CollectibleId[];
  sealedGame?: GameId;
}

export interface Objective {
  id: ObjectiveId;
  chapter: ChapterId;
  title: string;
  /** A chapter completes when all its required objectives are done (PRD §7.4). */
  required: boolean;
}

export interface Collectible {
  id: CollectibleId;
  chapter: ChapterId;
  name: string;
}
