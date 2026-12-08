import { toast } from '../components/ui';
import { openOverlay, replaceProgress } from '../state/actions';
import type { PlayerState } from '../state/player';
import { sanitizePlayer } from '../state/player';
import type { Progress } from '../state/progress';
import { sanitizeProgress } from '../state/progress';
import type { SlotNumber, SlotSave } from '../state/saves';
import { onSlotWritten, readSlot, SAVE_VERSION, slotFromCloud, SLOTS, writeSlot } from '../state/saves';
import { getState, setState, subscribe } from '../state/store';
import type { CloudSave, CloudSlot } from './api';
import { api, ApiError } from './api';
import { getSession } from './session';

/*
 * Cloud saves (PRD §6.3), local-first: the device's save is always the one played, and the cloud
 * follows. The autosave goes up five seconds after the last change, and at once when the game is
 * paused; a manual save goes up as soon as it is written. On connecting, each slot keeps the newer
 * copy, except the autosave: when the cloud's is newer and different, the player chooses.
 */

const PUSH_DELAY_MS = 5_000;

let running = false;
let stopListening: (() => void) | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
/** The autosave's lastPlayed as the cloud last took it. */
let pushedAt: string | null = null;
/** True while the game itself replaces progress from the cloud, so that does not go back up. */
let adopting = false;
const inFlight = new Set<Promise<unknown>>();

const track = <T>(work: Promise<T>): Promise<T> => {
  inFlight.add(work);
  void work.finally(() => inFlight.delete(work));
  return work;
};

/** The same progress, apart from when it was played. */
const sameGame = (a: Progress, b: Progress): boolean => JSON.stringify({ ...a, lastPlayed: '' }) === JSON.stringify({ ...b, lastPlayed: '' });

const playedAt = (p: Progress): string => p.lastPlayed || new Date(0).toISOString();

async function fetchSave(token: string, slot: CloudSlot): Promise<CloudSave | null> {
  try {
    return await api.getSave(token, slot);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

// ── Up ──────────────────────────────────────────────────────────────────────

async function pushAuto(): Promise<void> {
  const session = getSession();
  const { progress, player, settings } = getState();
  const current = progress.current;
  if (!session || !current || playedAt(current) === pushedAt) return;
  try {
    await api.putSave(session.token, 'auto', {
      progress: current,
      gameState: { player },
      settings,
      version: SAVE_VERSION,
      updatedAt: playedAt(current),
    });
    pushedAt = playedAt(current);
  } catch (error) {
    if (error instanceof ApiError && error.code === 'newer_save') offerConflict(error.body.current as CloudSave);
    else console.warn('Cloud save did not go up; it will try again with the next change.', error);
  }
}

async function pushSlot(n: SlotNumber, save: SlotSave): Promise<void> {
  const session = getSession();
  if (!session) return;
  try {
    await api.putSave(session.token, n, {
      progress: save.progress,
      gameState: { player: save.player, position: save.position },
      settings: null,
      version: SAVE_VERSION,
      updatedAt: save.savedAt,
    });
  } catch (error) {
    // A newer copy of this slot in the cloud: it comes down at the next connect (newer wins).
    if (!(error instanceof ApiError && error.code === 'newer_save')) console.warn(`Slot ${n} did not go up.`, error);
  }
}

function schedule(): void {
  if (timer !== null) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    void track(pushAuto());
  }, PUSH_DELAY_MS);
}

/** Sends what is waiting now: on pause, before sign-out and upgrade. */
export async function flushCloud(): Promise<void> {
  if (timer !== null) {
    clearTimeout(timer);
    timer = null;
    if (running) void track(pushAuto());
  }
  await Promise.allSettled([...inFlight]);
}

// ── Down ────────────────────────────────────────────────────────────────────

function adopt(progress: Progress, player: PlayerState | undefined): void {
  adopting = true;
  try {
    replaceProgress(progress, player);
  } finally {
    adopting = false;
  }
  pushedAt = playedAt(progress);
}

function offerConflict(remote: CloudSave): void {
  const local = getState().progress.current;
  const theirs = sanitizeProgress(remote.progress);
  if (!local || !theirs) return;
  setState((s) => ({ ...s, session: { ...s.session, conflict: { local, remote: theirs, remoteAt: remote.updatedAt } } }));
  openOverlay('saveConflict');
}

const playerOf = (save: CloudSave): PlayerState | undefined => {
  const player = save.gameState?.player;
  return player === undefined ? undefined : sanitizePlayer(player);
};

/** Matches this device and the cloud, slot by slot. */
async function reconcile(): Promise<void> {
  const session = getSession();
  if (!session) return;
  try {
    const remote = await fetchSave(session.token, 'auto');
    const local = getState().progress.current;
    const theirs = remote ? sanitizeProgress(remote.progress) : null;
    if (remote && theirs && !local) {
      adopt(theirs, playerOf(remote));
      toast.show({ tone: 'info', title: 'Your save came by post', body: 'The game you played on another device is ready to continue.' });
    } else if (remote && theirs && local && Date.parse(remote.updatedAt) > Date.parse(playedAt(local))) {
      if (sameGame(local, theirs)) pushedAt = playedAt(local);
      else offerConflict(remote);
    } else if (local) {
      await pushAuto();
    }

    for (const n of SLOTS) {
      const cloud = await fetchSave(session.token, n);
      const mine = readSlot(n);
      if (cloud && (!mine || Date.parse(cloud.updatedAt) > Date.parse(mine.savedAt))) {
        const save = slotFromCloud(cloud, cloud.updatedAt);
        if (save) writeSlot(n, save, true);
      } else if (mine && (!cloud || Date.parse(mine.savedAt) > Date.parse(cloud.updatedAt))) {
        await pushSlot(n, mine);
      }
    }
  } catch (error) {
    console.warn('Cloud saves could not be matched; this device keeps playing.', error);
  }
}

/** The conflict prompt's answer: keep this device's game, or take the cloud's. */
export function resolveConflict(keep: 'device' | 'cloud'): void {
  const conflict = getState().session.conflict;
  setState((s) => ({ ...s, session: { ...s.session, conflict: null } }));
  if (!conflict) return;
  if (keep === 'cloud') {
    adopt(conflict.remote, undefined);
    return;
  }
  // Played "now", so it is the newer save everywhere.
  const now = new Date().toISOString();
  setState((s) => (s.progress.current ? { ...s, progress: { current: { ...s.progress.current, lastPlayed: now } } } : s));
  void flushCloud();
}

// ── Start and stop ──────────────────────────────────────────────────────────

/** Called when a session comes online (and again after an upgrade): matches, then follows changes. */
export function startCloudSync(): void {
  if (!running) {
    running = true;
    let state = getState();
    const unsubscribe = subscribe(() => {
      const next = getState();
      if (next.progress.current !== state.progress.current && next.progress.current && !adopting && !next.session.conflict) schedule();
      if (next.session.overlays.includes('pause') && !state.session.overlays.includes('pause')) void flushCloud();
      state = next;
    });
    const unSlot = onSlotWritten((n, save) => void track(pushSlot(n, save)));
    stopListening = () => {
      unsubscribe();
      unSlot();
    };
  }
  pushedAt = null;
  void track(reconcile());
}

export function stopCloudSync(): void {
  running = false;
  stopListening?.();
  stopListening = null;
  if (timer !== null) clearTimeout(timer);
  timer = null;
  pushedAt = null;
}
