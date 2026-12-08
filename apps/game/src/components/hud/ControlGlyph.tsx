import type { InputDevice } from '../../phaser/bridge';
import { Glyph, KeyGlyph } from '../ui';

export type ControlAction = 'interact' | 'inventory' | 'codex' | 'map' | 'pause';

/** The key, pad button or touch mark for an action on the current device (PRD §5.6). */
const GLYPHS: Record<ControlAction, { key: string; pad: string }> = {
  interact: { key: 'e', pad: 'A' },
  inventory: { key: 'i', pad: 'Y' },
  codex: { key: 'c', pad: 'X' },
  map: { key: 'm', pad: 'View' },
  pause: { key: 'Escape', pad: 'Menu' },
};

export function ControlGlyph({ action, device }: { action: ControlAction; device: InputDevice }) {
  if (device === 'touch') return action === 'interact' ? <Glyph name="hand" /> : null;
  return <KeyGlyph keyName={device === 'gamepad' ? GLYPHS[action].pad : GLYPHS[action].key} />;
}
