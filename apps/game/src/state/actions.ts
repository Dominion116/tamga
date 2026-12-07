import { clearAllSaves, writeAutosave } from './saves';
import type { Settings } from './settings';
import { DEFAULT_SETTINGS } from './settings';
import type { OverlayId, ScreenId } from './store';
import { setState } from './store';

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

// ── Saves ───────────────────────────────────────────────────────────────────

/** Starts the Prologue, replacing any existing saves. */
export function startNewGame(): void {
  clearAllSaves();
  const autosave = { chapter: 'prologue', updatedAt: Date.now() };
  writeAutosave(autosave);
  setState((s) => ({ ...s, progress: { ...s.progress, autosave } }));
  goTo('gameplay');
}

export function continueGame(): void {
  goTo('gameplay');
}
