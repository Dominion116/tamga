import { CHAPTERS } from './chapters';
import { CODEX } from './codex';
import { ITEMS } from './items';
import { LOCATIONS } from './locations';
import { COLLECTIBLES, OBJECTIVES } from './objectives';
import { SCENES } from './scenes';
import type { Chapter, ChapterId, CodexId, CodexPage, Collectible, Item, ItemId, Location, LocationId, Objective, Scene, SceneId } from './types';

const byId = new Map(CHAPTERS.map((c) => [c.id, c]));

/** The chapter record for an id. Every ChapterId has one (checked by validateContent). */
export function chapterFor(id: ChapterId): Chapter {
  const chapter = byId.get(id);
  if (!chapter) throw new Error(`Unknown chapter ${id}`);
  return chapter;
}

/** The chapter that completing `id` unlocks, if any. */
export function nextChapter(id: ChapterId): Chapter | undefined {
  return CHAPTERS.find((c) => c.unlockCondition.type === 'chapterComplete' && c.unlockCondition.chapter === id);
}

export function objectivesFor(id: ChapterId): Objective[] {
  return OBJECTIVES.filter((o) => o.chapter === id);
}

const objectiveById = new Map(OBJECTIVES.map((o) => [o.id, o]));

export function objectiveFor(id: string): Objective | undefined {
  return objectiveById.get(id);
}

export function requiredObjectives(id: ChapterId): Objective[] {
  return objectivesFor(id).filter((o) => o.required);
}

export function collectiblesFor(id: ChapterId): Collectible[] {
  return COLLECTIBLES.filter((c) => c.chapter === id);
}

const locationById = new Map(LOCATIONS.map((l) => [l.id, l]));

export function locationFor(id: LocationId): Location | undefined {
  return locationById.get(id);
}

/** A chapter's locations, hub first. */
export function locationsFor(id: ChapterId): Location[] {
  return chapterFor(id).locations.flatMap((l) => locationById.get(l) ?? []);
}

/** Where Wren arrives in a chapter. */
export function hubFor(id: ChapterId): Location {
  const hub = locationsFor(id)[0];
  if (!hub) throw new Error(`Chapter ${id} has no locations`);
  return hub;
}

/** Roman numerals for chapter numbers; the Prologue has none. */
export function chapterNumeral(chapter: Chapter): string {
  return ['', 'I', 'II', 'III', 'IV', 'V'][chapter.number] ?? '';
}

const ITEM_INDEX = new Map(ITEMS.map((i) => [i.id, i]));
const CODEX_INDEX = new Map(CODEX.map((p) => [p.id, p]));
const SCENE_INDEX = new Map(SCENES.map((s) => [s.id, s]));

export function itemFor(id: ItemId): Item | undefined {
  return ITEM_INDEX.get(id);
}

export function codexFor(id: CodexId): CodexPage | undefined {
  return CODEX_INDEX.get(id);
}

export function sceneFor(id: SceneId): Scene | undefined {
  return SCENE_INDEX.get(id);
}

/** The scenes that play at a location, in story order. */
export function scenesAt(id: LocationId): Scene[] {
  return SCENES.filter((s) => s.location === id);
}
