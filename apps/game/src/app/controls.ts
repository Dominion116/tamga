/**
 * The control bindings, shown read-only in Settings → Controls (PRD §5.10). Gameplay input
 * (Phase 5) reads the keyboard keys from here too, so the chart and the game cannot disagree.
 */
export interface Binding {
  action: string;
  /** KeyboardEvent.key values, drawn with KeyGlyph. */
  keys: readonly string[];
  keyNote?: string;
  gamepad: string;
  touch: string;
}

export const BINDINGS: readonly Binding[] = [
  { action: 'Walk', keys: ['ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight'], keyNote: 'or WASD', gamepad: 'Left stick', touch: 'Joystick' },
  { action: 'Run', keys: ['Shift'], gamepad: 'Hold B', touch: 'Push the stick fully' },
  { action: 'Talk or use', keys: ['e', ' '], gamepad: 'A', touch: 'Hand button' },
  { action: 'Next line', keys: [' ', 'Enter'], gamepad: 'A', touch: 'Tap the dialogue' },
  { action: 'Your bag', keys: ['i'], gamepad: 'Y', touch: 'Bag button' },
  { action: 'World map', keys: ['m'], gamepad: 'View', touch: 'Map button' },
  { action: 'Ledger’s notes', keys: ['c'], gamepad: 'X', touch: 'Book button' },
  { action: 'Pause, back', keys: ['Escape'], gamepad: 'Menu', touch: 'Pause button' },
];
