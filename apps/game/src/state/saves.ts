import type { LocationId } from '@tamga/content';
import { locationFor } from '@tamga/content';
import { readJson, removeKey, writeJson, writeJsonDebounced } from './persist';
import type { PlayerState } from './player';
import { sanitizePlayer } from './player';
import type { Progress } from './progress';
import { sanitizeProgress } from './progress';

/**
 * Save slots (PRD §6.3): one autosave plus three manual slots, saved and loaded from the pause
 * menu. A save is versioned, so a later format can migrate an older one.
 */
const AUTOSAVE = 'save:auto';
const MANUAL = ['save:1', 'save:2', 'save:3'] as const;
const VERSION = 1;

export function readAutosave(): Progress | null {
  const raw = readJson(AUTOSAVE);
  if (typeof raw !== 'object' || raw === null) return null;
  const { version, progress } = raw as Record<string, unknown>;
  // Phase 2's placeholder saves had no version: they are ignored, as if there were no save.
  return version === VERSION ? sanitizeProgress(progress) : null;
}

/** Debounced to 250 ms (PRD §6.3) and flushed when the page closes. */
export function writeAutosave(progress: Progress): void {
  writeJsonDebounced(AUTOSAVE, { version: VERSION, progress });
}

export function clearAllSaves(): void {
  removeKey(AUTOSAVE);
  MANUAL.forEach(removeKey);
}

export const SLOTS = [1, 2, 3] as const;
export type SlotNumber = (typeof SLOTS)[number];

/** A manual save: progress, Nerve and Lamp oil, and where Wren stood. */
export interface SlotSave {
  savedAt: string;
  progress: Progress;
  player: PlayerState;
  position: { location: LocationId; x: number } | null;
}

const slotKey = (n: SlotNumber): (typeof MANUAL)[number] => `save:${n}`;

export function readSlot(n: SlotNumber): SlotSave | null {
  const raw = readJson(slotKey(n));
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (r.version !== VERSION) return null;
  const progress = sanitizeProgress(r.progress);
  if (!progress) return null;
  const pos = typeof r.position === 'object' && r.position !== null ? (r.position as Record<string, unknown>) : null;
  const position =
    pos && typeof pos.location === 'string' && locationFor(pos.location)?.id === progress.currentLocation && typeof pos.x === 'number'
      ? { location: pos.location, x: Math.round(pos.x) }
      : null;
  return {
    savedAt: typeof r.savedAt === 'string' ? r.savedAt : '',
    progress,
    player: sanitizePlayer(r.player),
    position,
  };
}

export const SAVE_VERSION = VERSION;

const slotListeners = new Set<(n: SlotNumber, save: SlotSave) => void>();

/** Cloud sync listens here, so a manual save goes up at once (PRD §6.3). */
export function onSlotWritten(listener: (n: SlotNumber, save: SlotSave) => void): () => void {
  slotListeners.add(listener);
  return () => {
    slotListeners.delete(listener);
  };
}

/**
 * Written at once, not debounced: the player is waiting to see "Saved". `fromCloud` marks a slot
 * brought down from the cloud, which need not go back up.
 */
export function writeSlot(n: SlotNumber, save: SlotSave, fromCloud = false): void {
  writeJson(slotKey(n), { version: VERSION, ...save });
  if (!fromCloud) slotListeners.forEach((l) => l(n, save));
}

/** A slot from the cloud's copy of it; null if it does not read as a save. */
export function slotFromCloud(raw: { progress: unknown; gameState: unknown }, savedAt: string): SlotSave | null {
  const progress = sanitizeProgress(raw.progress);
  if (!progress) return null;
  const game = typeof raw.gameState === 'object' && raw.gameState !== null ? (raw.gameState as Record<string, unknown>) : {};
  const pos = typeof game.position === 'object' && game.position !== null ? (game.position as Record<string, unknown>) : null;
  const position =
    pos && pos.location === progress.currentLocation && typeof pos.x === 'number' ? { location: progress.currentLocation, x: Math.round(pos.x) } : null;
  return { savedAt, progress, player: sanitizePlayer(game.player), position };
}

/** The most recently written manual save, if any. */
export function newestSlot(): { slot: SlotNumber; save: SlotSave } | null {
  let best: { slot: SlotNumber; save: SlotSave } | null = null;
  SLOTS.forEach((slot) => {
    const save = readSlot(slot);
    if (save && (!best || save.savedAt > best.save.savedAt)) best = { slot, save };
  });
  return best;
}
