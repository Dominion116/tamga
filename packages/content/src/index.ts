// Story content (PRD §7): chapters, objectives, collectibles and credits, separate from the UI.
// Locations arrive in Phase 4, scenes, items and codex pages in Phase 6.
// zod schemas (schemas.ts) and validateContent (validate.ts) are deliberately not exported here,
// so the game bundle never includes zod; tests import them directly.
export { CHAPTERS } from './chapters';
export { COLLECTIBLES, OBJECTIVES } from './objectives';
export { chapterFor, chapterNumeral, collectiblesFor, nextChapter, objectivesFor, requiredObjectives } from './lookup';
export { CHAPTER_IDS, GAME_IDS, NPC_IDS, NPC_NAMES, WARD_IDS } from './types';
export type {
  Chapter,
  ChapterId,
  ChapterNumber,
  Collectible,
  CollectibleId,
  GameId,
  LetterSeal,
  NpcId,
  Objective,
  ObjectiveId,
  PaletteWeighting,
  UnlockCondition,
  WardId,
} from './types';
export { CREDITS } from './credits';
export type { CreditEntry, CreditSection } from './credits';
