import { readJson, removeKey, writeJson } from './persist';

/**
 * Save slots (PRD §6.3): one autosave plus three manual slots. Only the summary exists for now;
 * the full save (progress, inventory, flags) fills in from Phase 3.
 */
export interface SaveSummary {
  /** The chapter id the save is in, e.g. 'prologue'. */
  chapter: string;
  /** Epoch milliseconds of the last write. */
  updatedAt: number;
}

const AUTOSAVE = 'save:auto';
const MANUAL = ['save:1', 'save:2', 'save:3'] as const;

function parse(raw: unknown): SaveSummary | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const { chapter, updatedAt } = raw as Record<string, unknown>;
  if (typeof chapter !== 'string' || typeof updatedAt !== 'number') return null;
  return { chapter, updatedAt };
}

export function readAutosave(): SaveSummary | null {
  return parse(readJson(AUTOSAVE));
}

export function writeAutosave(save: SaveSummary): void {
  writeJson(AUTOSAVE, save);
}

export function clearAllSaves(): void {
  removeKey(AUTOSAVE);
  MANUAL.forEach(removeKey);
}
