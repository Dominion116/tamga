import { readJson, removeKey, writeJsonDebounced } from './persist';
import type { Progress } from './progress';
import { sanitizeProgress } from './progress';

/**
 * Save slots (PRD §6.3): one autosave plus three manual slots (the manual slots arrive with the
 * pause menu in Phase 5). A save is versioned, so a later format can migrate an older one.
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
