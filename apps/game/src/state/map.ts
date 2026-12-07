import type { ChapterId, Location, LocationId } from '@tamga/content';
import { chapterFor, LOCATIONS, locationFor, requiredObjectives } from '@tamga/content';
import type { Progress } from './progress';
import { chapterStatus, moveTo, startChapter } from './progress';

/*
 * The World Map's rules (PRD §5.5), as pure functions over Progress. The current chapter's
 * locations appear as they are discovered; every other chapter shows only its hub, frosted while
 * that chapter is locked, so the player can see where the story goes next and travel back to
 * chapters already open.
 */

export type MarkerState = 'hidden' | 'locked' | 'available' | 'current';

export interface Marker {
  location: Location;
  state: MarkerState;
  /** Objectives here are still to do (the wax drop). */
  hasObjective: boolean;
  /** A sealed game is played here (the brass tamga). */
  hasSealedGame: boolean;
}

/** Whether a location of the current chapter has been found. */
export function isDiscovered(progress: Progress, location: Location): boolean {
  if (location.discoveredBy.type === 'chapterStarted') return true;
  return progress.completedObjectives.includes(location.discoveredBy.objective);
}

function isHub(location: Location): boolean {
  return chapterFor(location.chapter).locations[0] === location.id;
}

export function markerFor(progress: Progress, location: Location): Marker {
  const here = location.chapter === progress.currentChapter;
  const locked = chapterStatus(progress, location.chapter) === 'locked';
  let state: MarkerState;
  if (progress.currentLocation === location.id) state = 'current';
  else if (here) state = isDiscovered(progress, location) ? 'available' : 'hidden';
  else if (!isHub(location)) state = 'hidden';
  else state = locked ? 'locked' : 'available';

  const open = state === 'available' || state === 'current';
  return {
    location,
    state,
    hasObjective: open && location.objectives.some((id) => !progress.completedObjectives.includes(id)),
    hasSealedGame: open && location.sealedGame !== undefined,
  };
}

/** Every marker the map draws, hidden ones left out. */
export function visibleMarkers(progress: Progress): Marker[] {
  return LOCATIONS.map((l) => markerFor(progress, l)).filter((m) => m.state !== 'hidden');
}

/** Why Wren cannot go somewhere, or null if she can. */
export function travelBlock(progress: Progress, id: LocationId): string | null {
  const location = locationFor(id);
  if (!location) return 'There is no such place.';
  const { state } = markerFor(progress, location);
  if (state === 'current') return 'Wren is already here.';
  if (state === 'hidden') return 'Wren has not found this place yet.';
  if (state === 'locked') {
    const unlock = chapterFor(location.chapter).unlockCondition;
    const after = unlock.type === 'chapterComplete' ? chapterFor(unlock.chapter).title : null;
    return after ? `This part of the story opens after “${after}”.` : 'This part of the story is still locked.';
  }
  return null;
}

/**
 * Travels to a discovered location (PRD §5.5). A hub of another open chapter switches to that
 * chapter. Returns the input unchanged when travel is not allowed.
 */
export function travel(progress: Progress, id: LocationId): Progress {
  const location = locationFor(id);
  if (!location || travelBlock(progress, id) !== null) return progress;
  const inChapter = location.chapter === progress.currentChapter ? progress : startChapter(progress, location.chapter);
  return moveTo(inChapter, id);
}

// ── Night counter ───────────────────────────────────────────────────────────

/** The story's clock: nights left to Midwinter as each chapter begins and ends (story bible). */
const NIGHTS: Record<ChapterId, { from: number; to: number }> = {
  prologue: { from: 11, to: 11 },
  ch1: { from: 10, to: 9 },
  ch2: { from: 8, to: 7 },
  ch3: { from: 6, to: 5 },
  ch4: { from: 4, to: 2 },
  ch5: { from: 1, to: 0 },
};

/**
 * Nights to Midwinter in the current chapter, driven by its required objectives: the clock runs
 * from the chapter's first night to its last as they are done. 0 means Midwinter morning.
 */
export function nightsToMidwinter(progress: Progress): number {
  const id = progress.currentChapter;
  const { from, to } = NIGHTS[id];
  if (progress.completedChapters.includes(id)) return to;
  const required = requiredObjectives(id);
  const done = required.filter((o) => progress.completedObjectives.includes(o.id)).length;
  const share = required.length === 0 ? 0 : done / required.length;
  return Math.max(to, from - Math.floor((from - to) * share));
}
