import type { ChapterId, GameId, LocationId } from '@tamga/content';
import { CHAPTERS, chapterFor, collectiblesFor, objectivesFor } from '@tamga/content';
import type { Progress, SealedResult } from './progress';
import * as rules from './progress';
import * as map from './map';
import { MAX_NERVE, MAX_OIL, RESTED } from './player';
import type { SlotNumber } from './saves';
import { clearAllSaves, newestSlot, readSlot, writeSlot } from './saves';
import type { Settings } from './settings';
import { DEFAULT_SETTINGS } from './settings';
import type { OverlayId, ScreenId } from './store';
import { getState, setState } from './store';

/* Actions are plain functions (PRD §6.2). */

// ── Screens and overlays ────────────────────────────────────────────────────

export function goTo(screen: ScreenId): void {
  setState((s) => (s.session.screen === screen ? s : { ...s, session: { ...s.session, screen } }));
}

export function openOverlay(id: OverlayId): void {
  setState((s) =>
    s.session.overlays.includes(id)
      ? s
      : { ...s, session: { ...s.session, overlays: [...s.session.overlays, id] } },
  );
}

export function closeOverlay(id: OverlayId): void {
  setState((s) =>
    s.session.overlays.includes(id)
      ? { ...s, session: { ...s.session, overlays: s.session.overlays.filter((o) => o !== id) } }
      : s,
  );
}

// ── Settings ────────────────────────────────────────────────────────────────

/** Changes some fields of one settings section, e.g. `patchSettings('audio', { music: 40 })`. */
export function patchSettings<K extends keyof Settings>(section: K, patch: Partial<Settings[K]>): void {
  setState((s) => ({
    ...s,
    settings: { ...s.settings, [section]: { ...s.settings[section], ...patch } },
  }));
}

export function resetSettings(): void {
  setState((s) => ({ ...s, settings: DEFAULT_SETTINGS }));
}

// ── Account (local stub until Phase 10) ─────────────────────────────────────

export function playAsGuest(): void {
  const name = `Courier ${1000 + Math.floor(Math.random() * 9000)}`;
  setState((s) => (s.account.mode === 'guest' ? s : { ...s, account: { mode: 'guest', displayName: name } }));
}

/** Records the sign-in choice only. Real sign-in (Privy) arrives in Phase 10. */
export function signInStub(): void {
  setState((s) => ({ ...s, account: { mode: 'account', displayName: 'Signed-in courier' } }));
}

/** Shows the first-visit choice again. */
export function resetAccountChoice(): void {
  setState((s) => ({ ...s, account: { mode: 'unset', displayName: null } }));
}

// ── Progress (the rules live in progress.ts) ────────────────────────────────

function updateProgress(update: (progress: Progress) => Progress): void {
  setState((s) => {
    const current = s.progress.current ?? rules.newProgress();
    const next = update(current);
    return next === s.progress.current ? s : { ...s, progress: { current: next } };
  });
}

/** Starts the Prologue, replacing any existing saves. */
export function startNewGame(): void {
  clearAllSaves();
  setState((s) => ({ ...s, progress: { current: rules.startChapter(rules.newProgress(), 'prologue') }, player: RESTED }));
  respawn(null);
  goTo('gameplay');
}

/** Resumes the chapter the save was in. */
export function continueGame(): void {
  const current = getState().progress.current;
  if (current) playChapter(current.currentChapter);
}

/** Begin, Resume, Replay or Next Chapter. Starts a game if there is none; locked chapters do nothing. */
export function playChapter(id: ChapterId): void {
  updateProgress((p) => rules.startChapter(p, id));
  if (getState().progress.current?.currentChapter === id) goTo('gameplay');
}

/**
 * Next Chapter, from Chapter Complete: the new chapter begins on the World Map, where the night
 * counter has moved on and its hub is waiting (PRD §5.5).
 */
export function startNextChapter(id: ChapterId): void {
  updateProgress((p) => rules.startChapter(p, id));
  if (getState().progress.current?.currentChapter === id) goTo('worldMap');
}

/**
 * Travels on the World Map (PRD §5.5). Starts a game if there is none. Returns why not when the
 * map refuses (undiscovered or locked); null on success.
 */
export function travelTo(id: LocationId): string | null {
  const block = map.travelBlock(getState().progress.current ?? rules.newProgress(), id);
  if (block) return block;
  updateProgress((p) => map.travel(p, id));
  return null;
}

// ── Gameplay: Nerve, Lamp oil and the scene (PRD §5.6) ────────────────────────

/** Asks the viewport to (re)load the current location with Wren at x (null: its entrance). */
export function respawn(x: number | null): void {
  setState((s) => ({ ...s, session: { ...s.session, spawn: { x, token: s.session.spawn.token + 1 } } }));
}

/**
 * Takes Nerve away. Running out restarts the scene, never the chapter (PRD §5.6): Wren is back at
 * the entrance with full Nerve. Returns true when that happened.
 */
export function loseNerve(amount = 1): boolean {
  const nerve = Math.max(0, getState().player.nerve - amount);
  if (nerve > 0) {
    setState((s) => ({ ...s, player: { ...s.player, nerve } }));
    return false;
  }
  setState((s) => ({ ...s, player: { ...s.player, nerve: MAX_NERVE } }));
  respawn(null);
  return true;
}

/** Rest points refill Nerve and Lamp oil. */
export function rest(): void {
  setState((s) => (s.player.nerve === MAX_NERVE && s.player.oil === MAX_OIL ? s : { ...s, player: RESTED }));
}

/** Spends or adds sealed Wax (a spark, a toll, a fine, a pot won). */
export function changeWax(amount: number): void {
  updateProgress((p) => rules.addWax(p, amount));
}

export function setOil(oil: number): void {
  const next = Math.min(MAX_OIL, Math.max(0, oil));
  setState((s) => (s.player.oil === next ? s : { ...s, player: { ...s.player, oil: next } }));
}

/** Records a collectible Wren picked up. Returns its name and the chapter's count, or null. */
export function pickUp(id: string): { name: string; done: number; total: number } | null {
  const item = collectiblesFor(getState().progress.current?.currentChapter ?? 'prologue').find((c) => c.id === id);
  if (!item) return null;
  updateProgress((p) => rules.collect(p, id));
  const progress = getState().progress.current;
  if (!progress) return null;
  const { done, total } = rules.collectibleCount(progress, progress.currentChapter);
  return { name: item.name, done, total };
}

// ── Save slots (PRD §5.9, §6.3) ─────────────────────────────────────────────

/** Saves to a manual slot, with Wren's position in the current location. */
export function saveToSlot(slot: SlotNumber, x: number | null): boolean {
  const { progress, player } = getState();
  if (!progress.current) return false;
  writeSlot(slot, {
    savedAt: new Date().toISOString(),
    progress: progress.current,
    player,
    position: x === null ? null : { location: progress.current.currentLocation, x: Math.round(x) },
  });
  return true;
}

/** Loads a manual slot and puts Wren where she was saved. */
export function loadSlot(slot: SlotNumber): boolean {
  const save = readSlot(slot);
  if (!save) return false;
  setState((s) => ({ ...s, progress: { current: save.progress }, player: save.player }));
  respawn(save.position?.x ?? null);
  return true;
}

/**
 * Whether leaving would lose progress since the last manual save (PRD §5.9), and when that save
 * was. With no manual save at all, any progress counts as unsaved.
 */
export function unsavedSince(): { unsaved: boolean; savedAt: string | null; slot: SlotNumber | null } {
  const current = getState().progress.current;
  const newest = newestSlot();
  if (!current) return { unsaved: false, savedAt: newest?.save.savedAt ?? null, slot: newest?.slot ?? null };
  const unsaved = !newest || newest.save.progress.lastPlayed !== current.lastPlayed;
  return { unsaved, savedAt: newest?.save.savedAt ?? null, slot: newest?.slot ?? null };
}

export function recordPlayTime(id: ChapterId, ms: number): void {
  setState((s) =>
    s.progress.current ? { ...s, progress: { current: rules.addPlayTime(s.progress.current, id, ms) } } : s,
  );
}

/**
 * Completes a chapter and opens Chapter Complete. Returns the reason when the rules refuse
 * (PRD §7.4), so the caller can say why; null on success.
 */
export function finishChapter(id: ChapterId, results: readonly SealedResult[] = []): string | null {
  const verdict = rules.canComplete(getState().progress.current ?? rules.newProgress(), id);
  if (!verdict.ok) return verdict.reason;
  updateProgress((p) => rules.completeChapter(p, id, results));
  setState((s) => ({ ...s, session: { ...s.session, completedChapter: id } }));
  if (id === CHAPTERS.at(-1)?.id) {
    // The last chapter: Midwinter. A player who never tried the fifth seal has Never Peeked.
    updateProgress((p) => {
      const next = rules.grantAchievement(p, 'curtains-up');
      return p.flags['peeked'] ? next : rules.grantAchievement(next, 'never-peeked');
    });
    goTo('ending');
    return null;
  }
  goTo('chapterComplete');
  return null;
}

// ── Dev menu (Phase 3: exercises unlocking before there is gameplay) ────────

const REVEAL_LABELS: Record<GameId, readonly string[]> = {
  longWick: ['The wick’s length is unsealed', 'The winning spark is proven'],
  tidegate: ['Gate one’s inspection is unsealed', 'The declaration is proven honest'],
  granary: ['The morning stock is unsealed'],
  lanternVote: ['The count is unsealed in the Meeting Barn'],
  lanternfall: ['The last sighting is unsealed'],
  appraisal: ['Both cards are unsealed', 'Neither player saw their own card'],
  giftRing: ['The Gift Ring is unsealed, link by link'],
};

function mockHash(): `0x${string}` {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return `0x${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
}

function mockResults(id: ChapterId): SealedResult[] {
  const at = new Date().toISOString();
  return chapterFor(id).sealedGames.map((game) => ({
    game,
    chapter: id,
    table: 'mock',
    outcome: 'Won (mock)',
    reveals: REVEAL_LABELS[game].map((label) => ({ txHash: mockHash(), label })),
    at,
    mock: true,
  }));
}

/**
 * Dev: marks the current chapter's required objectives done, adds mock reveals and completes it.
 * Returns why not, when the rules refuse (for example Chapter I before the Prologue).
 */
export function devCompleteCurrentChapter(): string | null {
  const id = getState().progress.current?.currentChapter ?? 'prologue';
  const verdictBefore = rules.canComplete(
    objectivesFor(id)
      .filter((o) => o.required)
      .reduce((acc, o) => rules.completeObjective(acc, o.id), getState().progress.current ?? rules.newProgress()),
    id,
  );
  if (!verdictBefore.ok) return verdictBefore.reason;
  updateProgress((p) =>
    objectivesFor(id)
      .filter((o) => o.required)
      .reduce((acc, o) => rules.completeObjective(acc, o.id), rules.startChapter(p, id)),
  );
  return finishChapter(id, mockResults(id));
}

/** Dev: marks the current chapter's next unfinished objective done. Returns its title, or null. */
export function devCompleteNextObjective(): string | null {
  const current = getState().progress.current;
  if (!current) return null;
  const next = objectivesFor(current.currentChapter).find((o) => !current.completedObjectives.includes(o.id));
  if (!next) return null;
  updateProgress((p) => rules.completeObjective(p, next.id));
  return next.title;
}

/** Dev: finds the current chapter's next collectible. Returns its name, or null. */
export function devCollectNext(): string | null {
  const current = getState().progress.current;
  if (!current) return null;
  const next = collectiblesFor(current.currentChapter).find((c) => !current.collectedItems.includes(c.id));
  if (!next) return null;
  updateProgress((p) => rules.collect(p, next.id));
  return next.name;
}

/** Dev: Wren loses a point of Nerve, to exercise the HUD and the scene restart. */
export function devLoseNerve(): boolean {
  return loseNerve(1);
}

/** Dev: deletes all progress, as if the game had never been played. Settings are kept. */
export function devResetProgress(): void {
  clearAllSaves();
  setState((s) => ({ ...s, progress: { current: null }, session: { ...s.session, completedChapter: null } }));
}
