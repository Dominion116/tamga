import type { GlyphName } from './Glyph';
import { Glyph } from './Glyph';
import styles from './KeyGlyph.module.css';

/** KeyboardEvent.key values with a drawn glyph or a short cap label, and their spoken names. */
const KEYS: Record<string, { glyph?: GlyphName; cap?: string; name: string }> = {
  ArrowUp: { glyph: 'up', name: 'Up arrow' },
  ArrowDown: { glyph: 'down', name: 'Down arrow' },
  ArrowLeft: { glyph: 'left', name: 'Left arrow' },
  ArrowRight: { glyph: 'right', name: 'Right arrow' },
  Escape: { cap: 'Esc', name: 'Escape' },
  Enter: { cap: 'Enter', name: 'Enter' },
  ' ': { cap: 'Space', name: 'Space' },
  Space: { cap: 'Space', name: 'Space' },
  Tab: { cap: 'Tab', name: 'Tab' },
  Shift: { cap: 'Shift', name: 'Shift' },
};

export interface KeyGlyphProps {
  /** A KeyboardEvent.key value ('e', 'Escape', 'ArrowUp') or any short label. */
  keyName: string;
}

/** A keycap, for prompts like "[E] Inspect" and the controls list. */
export function KeyGlyph({ keyName }: KeyGlyphProps) {
  const known = KEYS[keyName];
  const label = known?.cap ?? keyName.toUpperCase();
  return (
    <kbd className={styles.key} aria-label={known?.name ?? keyName.toUpperCase()}>
      {known?.glyph ? <Glyph name={known.glyph} /> : label}
    </kbd>
  );
}
