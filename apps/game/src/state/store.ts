import { useSyncExternalStore } from 'react';
import type { ChapterId, GameId, NodeId, NpcId, SceneId } from '@tamga/content';
import { readJson, writeJsonDebounced } from './persist';
import type { PlayerState } from './player';
import { RESTED } from './player';
import type { Progress } from './progress';
import type { WorldEffect } from './story';
import { readAutosave, writeAutosave } from './saves';
import type { Settings } from './settings';
import { sanitizeSettings } from './settings';

/**
 * The single app store (PRD §6.2): plain state, plain-function actions (see actions.ts), and
 * `useStore(selector)` built on useSyncExternalStore. No state library.
 *
 * Sealed tables keep their own state in their engine (src/sealed); the session only says which is
 * open. The progress and story rules themselves are pure functions in progress.ts and story.ts.
 */

/** One active screen at a time (PRD §6.1). */
export type ScreenId = 'boot' | 'landing' | 'menu' | 'chapterSelect' | 'worldMap' | 'gameplay' | 'chapterComplete' | 'ending' | 'credits';

/** Overlays stack over the screen; Escape closes the top one. More kinds arrive with their phases. */
export type OverlayId =
  | 'settings'
  | 'judgeIntro'
  | 'howToPlay'
  | 'devMenu'
  | 'pause'
  | 'dialogue'
  | 'history'
  | 'inventory'
  | 'codex'
  | 'inspect'
  | 'letter'
  | 'sealed'
  | 'saveConflict'
  | 'friendSeat';

/** The conversation on screen (PRD §5.7). */
export interface DialogueState {
  /** The scene being played, or null for someone's idle line. */
  scene: SceneId | null;
  node: NodeId;
  /** For an idle line: who says it, and what. */
  idle: { npc: NpcId; text: string } | null;
  /** World effects met so far (a sealed game, the next scene, the chapter's end): done when the scene ends. */
  pending: readonly WorldEffect[];
}

/** One line in the dialogue history (H). */
export interface LogLine {
  speaker: NpcId | 'narrator';
  text: string;
}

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
  dialogue: DialogueState | null;
  /** The current conversation's lines so far, oldest first, for the history (H). */
  log: readonly LogLine[];
  /** What the inspect overlay shows: an item id, or a prop such as 'prop:lantern'. */
  inspect: string | null;
  /** The sealed table that is open, and the scene to play once it is won (PRD §5.11). */
  sealed: { game: GameId; then: SceneId | null } | null;
  /** The link to the API (PRD §10): whether saves sync, and why not. */
  net: NetState;
  /** The purse: Sepolia ETH at the player's address, as wei in a string (null: not read yet). */
  purse: { wei: string | null; reading: boolean; toppingUp: boolean };
  /** Mounts the Privy bridge: true while signing in, and whenever the player has an account. */
  privy: boolean;
  /** A newer save in the cloud than on this device (PRD §6.3): the prompt asks which to keep. */
  conflict: SaveConflict | null;
}

export type NetStatus = 'offline' | 'connecting' | 'online' | 'signedOut' | 'failed';

export interface NetState {
  status: NetStatus;
  /** Why it is not online, in words for the player. */
  message: string | null;
}

export interface SaveConflict {
  local: Progress;
  remote: Progress;
  remoteAt: string;
}

export type AccountMode = 'unset' | 'guest' | 'account';

export interface AccountState {
  /** unset until the first-visit choice is made. */
  mode: AccountMode;
  displayName: string | null;
  /** The address that signs for the player: the guest key's, or the Privy wallet's. */
  address: string | null;
  /** The one consent screen before an account's wallet signs silently (PRD §11.1). */
  consented: boolean;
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
  const address = typeof r.address === 'string' && /^0x[0-9a-fA-F]{40}$/.test(r.address) ? r.address : null;
  const consented = r.consented === true;
  return mode === 'unset' ? { mode, displayName: null, address: null, consented } : { mode, displayName, address, consented };
}

let state: AppState = {
  session: {
    screen: 'boot',
    overlays: [],
    completedChapter: null,
    spawn: { x: null, token: 0 },
    dialogue: null,
    log: [],
    inspect: null,
    sealed: null,
    net: { status: 'offline', message: null },
    purse: { wei: null, reading: false, toppingUp: false },
    privy: false,
    conflict: null,
  },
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
