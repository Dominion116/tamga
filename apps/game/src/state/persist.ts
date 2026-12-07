/**
 * localStorage persistence under `tamga:v1:*` (PRD §6.3). Reads never throw: a missing, blocked or
 * corrupt entry reads as null and the caller falls back to defaults.
 */
const PREFIX = 'tamga:v1:';

const timers = new Map<string, ReturnType<typeof setTimeout>>();
const pending = new Map<string, unknown>();

export function readJson(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    return raw === null ? null : (JSON.parse(raw) as unknown);
  } catch {
    return null;
  }
}

export function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Storage is full or blocked (private mode). The value still applies for this visit.
  }
}

/** Removes a key, and cancels any debounced write still waiting for it (or it would come back). */
export function removeKey(key: string): void {
  const timer = timers.get(key);
  if (timer !== undefined) clearTimeout(timer);
  timers.delete(key);
  pending.delete(key);
  try {
    window.localStorage.removeItem(PREFIX + key);
  } catch {
    // Nothing to do: storage is unavailable.
  }
}

/** Writes after `delay` ms of quiet; later writes to the same key replace earlier ones. */
export function writeJsonDebounced(key: string, value: unknown, delay = 250): void {
  pending.set(key, value);
  const previous = timers.get(key);
  if (previous !== undefined) clearTimeout(previous);
  timers.set(
    key,
    setTimeout(() => {
      timers.delete(key);
      pending.delete(key);
      writeJson(key, value);
    }, delay),
  );
}

/** Writes everything still waiting on a debounce, e.g. when the page is closing. */
export function flushPending(): void {
  timers.forEach((timer) => clearTimeout(timer));
  timers.clear();
  pending.forEach((value, key) => writeJson(key, value));
  pending.clear();
}

// A refresh inside the debounce window must not lose the last change.
window.addEventListener('pagehide', flushPending);
