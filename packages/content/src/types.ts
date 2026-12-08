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

export const NPC_IDS = ['wren', 'ledger', 'tamsin', 'orrin', 'silas', 'ossery', 'marrow', 'grell', 'hesper', 'pell', 'tuck', 'nell'] as const;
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
  tuck: 'Tuck',
  nell: 'Nell',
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
  /** Dialogue scenes, in story order (Chapters II–V fill theirs in later phases). */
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

// ── Items, codex and dialogue (PRD §5.7, §5.8, §7.2), from Phase 6 ───────────────

export type ItemId = string;
export type CodexId = string;
export type NodeId = string;

export const ITEM_CATEGORIES = ['key', 'letter', 'tool', 'collectible', 'wax'] as const;
export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

/** Icons the game knows how to draw (16×16). */
export const ITEM_ICONS = ['ring', 'letter', 'slates', 'chips', 'wick', 'chestnuts', 'stub', 'purse', 'scrap', 'tally', 'folio', 'crate', 'coin', 'lantern', 'keys', 'gift', 'die'] as const;
export type ItemIcon = (typeof ITEM_ICONS)[number];

export interface Item {
  id: ItemId;
  chapter: ChapterId;
  name: string;
  description: string;
  /** Ledger's one-line note, shown when the item is inspected. */
  note: string;
  icon: ItemIcon;
  category: ItemCategory;
  stackable: boolean;
  /** Items that sit in an equipment slot once owned (PRD §5.8). */
  equip?: 'ring' | 'lantern';
}

/** One of Ledger's Noted pages: the in-world idea, then (in a footnote) the real one. */
export interface CodexPage {
  id: CodexId;
  chapter: ChapterId;
  title: string;
  body: string;
  /** The real concept behind the page. The only place the cryptography is named (PRD §5.14). */
  footnote: string;
}

export const EXPRESSIONS = ['neutral', 'smile', 'worried', 'stern'] as const;
export type Expression = (typeof EXPRESSIONS)[number];

/** Gates on choices and scenes. */
export type Condition =
  | { type: 'item'; item: ItemId }
  | { type: 'flag'; flag: string; value: boolean }
  | { type: 'objective'; objective: ObjectiveId }
  | { type: 'scene'; scene: SceneId };

/** What a node or choice does when it is reached or picked. */
export type Effect =
  | { type: 'give'; item: ItemId; qty?: number }
  | { type: 'take'; item: ItemId; qty?: number }
  | { type: 'flag'; flag: string; value: boolean }
  | { type: 'objective'; objective: ObjectiveId }
  | { type: 'codex'; page: CodexId }
  /** Opens the game's board; `then` (a follow scene) plays once the game is won. */
  | { type: 'startSealedGame'; game: GameId; then?: SceneId }
  /** Sealed Wax into Wren's purse (PRD §5.8). */
  | { type: 'wax'; amount: number }
  | { type: 'camera'; cue: 'shake' | 'flash' }
  | { type: 'startScene'; scene: SceneId }
  | { type: 'completeChapter'; chapter: ChapterId };

export interface DialogueChoice {
  label: string;
  next: NodeId;
  /** Unmet, the choice shows greyed with its requirement. */
  requires?: Condition;
  effects?: readonly Effect[];
}

export interface DialogueNode {
  speaker: NpcId | 'narrator';
  text: string;
  portrait?: Expression;
  /** The line after this one. A node with neither next nor choices ends the scene. */
  next?: NodeId;
  choices?: readonly DialogueChoice[];
  effects?: readonly Effect[];
}

/**
 * What starts a scene: arriving at its location, talking to an NPC there, or another scene's
 * `startScene` effect (follow).
 */
export type SceneTrigger = { type: 'enter' } | { type: 'talk'; npc: NpcId } | { type: 'follow' };

/** A dialogue graph (PRD §5.7). Every scene plays once; NPCs then say their idle line. */
export interface Scene {
  id: SceneId;
  chapter: ChapterId;
  location: LocationId;
  trigger: SceneTrigger;
  /** All must hold for the scene to start. */
  requires?: readonly Condition[];
  /** Who stands in the street for it, and who may speak (besides Wren and the narrator). */
  participants: readonly NpcId[];
  /** Who is gone from the location once this scene has played (Tamsin, after the arrest). */
  leaves?: readonly NpcId[];
  start: NodeId;
  nodes: Readonly<Record<NodeId, DialogueNode>>;
}
