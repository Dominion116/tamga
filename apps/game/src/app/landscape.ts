/** Whether the main pointer is a finger: phones and tablets. */
export function coarsePointer(): boolean {
  return window.matchMedia('(pointer: coarse)').matches;
}

/** Browsers that can hold the screen sideways (Chrome on Android) have this; iPhones do not. */
type Lockable = { lock?: (orientation: 'landscape') => Promise<void> } | undefined;

/** Holds the screen in landscape. It only works in fullscreen; anywhere else it quietly does nothing. */
export function lockLandscape(): Promise<void> {
  const orientation = window.screen.orientation as unknown as Lockable;
  return orientation?.lock ? orientation.lock('landscape').catch(() => undefined) : Promise.resolve();
}

/**
 * Called from a tap on a phone or tablet: fullscreen, then landscape. Where the browser cannot do
 * it, or refuses, the game turns itself instead (scale.ts).
 */
export function enterLandscape(): void {
  const orientation = window.screen.orientation as unknown as Lockable;
  if (!coarsePointer() || !orientation?.lock || !document.fullscreenEnabled) return;
  document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(lockLandscape, () => undefined);
}
