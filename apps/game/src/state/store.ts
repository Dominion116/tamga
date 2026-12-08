import { useSyncExternalStore } from 'react';
import type { ChapterId } from '@tamga/content';
import { readJson, writeJsonDebounced } from './persist';
import type { PlayerState } from './player';
import { RESTED } from './player';
import type { Progress } from './progress';
import { readAutosave, writeAutosave } from './saves';
import type { Settings } from './settings';
import { sanitizeSettings } from './settings';

/**
 * The single app store (PRD §6.2): plain state, plain-function actions (see actions.ts), and
 * `useStore(selector)` built on useSyncExternalStore. No state library.
 *
 * Slices still to come: inventory and flags (Phase 6), sealed (Phase 7). The
 * progress rules themselves are pure functions in progress.ts.
 */

/** One active screen at a time (PRD §6.1). */
export type ScreenId = 'boot' | 'menu' | 'chapterSelect' | 'worldMap' | 'gameplay' | 'chapterComplete' | 'credits';

/** Overlays stack over the screen; Escape closes the top one. More kinds arrive with their phases. */
export type OverlayId = 'settings' | 'judgeIntro' | 'devMenu' | 'pause';

export interface SessionState {
  screen: ScreenId;
  overlays: readonly OverlayId[];
  /** The chapter the Chapter Complete screen celebrates. */
  completedChapter: ChapterId | null;
  /**
   * Where gameplay should (re)start Wren: x in the current location, or null for its entrance.
   * Bumping `token` asks the viewport to reload the scene (loading a save, running out of Nerve).
   */
  spawn: { x: number | null; token: number };
}

export type AccountMode = 'unset' | 'guest' | 'account';

export interface AccountState {
  /** unset until the first-visit choice is made. 'account' is a local stub until Phase 10. */
  mode: AccountMode;
  displayName: string | null;
}

export interface ProgressState {
  /** null until a game is started: then there is no save, and Continue is disabled. */
  current: Progress | null;
}

export interface AppState {
  session: SessionState;
  settings: Settings;
  account: AccountState;
  progress: ProgressState;
  player: PlayerState;
}

function sanitizeAccount(raw: unknown): AccountState {
  const r = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const mode: AccountMode = r.mode === 'guest' || r.mode === 'account' ? r.mode : 'unset';
  const displayName = typeof r.displayName === 'string' ? r.displayName : null;
  return mode === 'unset' ? { mode, displayName: null } : { mode, displayName };
}

let state: AppState = {
  session: { screen: 'boot', overlays: [], completedChapter: null, spawn: { x: null, token: 0 } },
  settings: sanitizeSettings(readJson('settings')),
  account: sanitizeAccount(readJson('account')),
  progress: { current: readAutosave() },
  player: RESTED,
};

const listeners = new Set<() => void>();

export function getState(): AppState {
  return state;
}

/** Replaces the state with `update(state)`. Return the same object to change nothing. */
export function setState(update: (current: AppState) => AppState): void {
  const next = update(state);
  if (next === state) return;
  state = next;
  listeners.forEach((listener) => listener());
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Reads part of the state and re-renders when it changes. Selectors must return something stable
 * (a slice, a primitive): building a new object here would re-render on every change.
 */
export function useStore<T>(selector: (state: AppState) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => selector(state),
    () => selector(state),
  );
}

/** While any overlay is open, gameplay input is frozen (PRD §6.1). */
export const selectInputFrozen = (s: AppState): boolean => s.session.overlays.length > 0;

// Settings, the account choice and progress write through to localStorage, debounced (PRD §6.3).
let saved = { settings: state.settings, account: state.account, progress: state.progress.current };
subscribe(() => {
  if (state.settings !== saved.settings) writeJsonDebounced('settings', state.settings);
  if (state.account !== saved.account) writeJsonDebounced('account', state.account);
  if (state.progress.current !== saved.progress && state.progress.current) writeAutosave(state.progress.current);
  saved = { settings: state.settings, account: state.account, progress: state.progress.current };
});
