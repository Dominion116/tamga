// Story content (PRD §7): chapters, objectives, collectibles and credits, separate from the UI.
// zod schemas (schemas.ts) and validateContent (validate.ts) are deliberately not exported here,
// so the game bundle never includes zod; tests import them directly.
export { CHAPTERS } from './chapters';
export { COLLECTIBLES, OBJECTIVES } from './objectives';
export { COURIER_ROUTE, LOCATIONS, MAP_HEIGHT, MAP_WIDTH } from './locations';
export {
  chapterFor,
  chapterNumeral,
  codexFor,
  collectiblesFor,
  hubFor,
  itemFor,
  locationFor,
  locationsFor,
  nextChapter,
  objectiveFor,
  objectivesFor,
  requiredObjectives,
  sceneFor,
  scenesAt,
} from './lookup';
export { CODEX } from './codex';
export { ITEMS } from './items';
export { NPC_IDLE } from './npcs';
export { SCENES } from './scenes';
export {
  CHAPTER_IDS,
  EXPRESSIONS,
  GAME_IDS,
  GAME_NAMES,
  ITEM_CATEGORIES,
  ITEM_ICONS,
  NPC_IDS,
  NPC_NAMES,
  WARD_IDS,
  WARD_NAMES,
} from './types';
export type {
  Chapter,
  ChapterId,
  ChapterNumber,
  Collectible,
  CodexId,
  CodexPage,
  CollectibleId,
  Condition,
  DialogueChoice,
  DialogueNode,
  Effect,
  Expression,
  GameId,
  Item,
  ItemCategory,
  ItemIcon,
  ItemId,
  LetterSeal,
  Location,
  LocationCondition,
  LocationId,
  NodeId,
  NpcId,
  Objective,
  ObjectiveId,
  PaletteWeighting,
  Scene,
  SceneId,
  SceneTrigger,
  UnlockCondition,
  WardId,
} from './types';
export { CREDITS } from './credits';
export type { CreditEntry, CreditSection } from './credits';
