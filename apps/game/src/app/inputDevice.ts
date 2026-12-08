import { useSyncExternalStore } from 'react';
import type { InputDevice } from '../phaser/bridge';

/*
 * The last input device used (PRD §5.6): the HUD and prompts show its glyphs, and touch shows the
 * on-screen controls. Keys and the mouse mean keyboard, a touch means touch, and the gamepad is
 * reported by whoever reads it (the Phaser scene, or the DOM gamepad navigator).
 */

let device: InputDevice =
  typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches ? 'touch' : 'keyboard';
const listeners = new Set<() => void>();

export function setInputDevice(next: InputDevice): void {
  if (next === device) return;
  device = next;
  listeners.forEach((l) => l());
}

let watching = false;
function watch() {
  if (watching) return;
  watching = true;
  window.addEventListener('keydown', () => setInputDevice('keyboard'), true);
  window.addEventListener(
    'pointerdown',
    (event) => setInputDevice(event.pointerType === 'touch' || event.pointerType === 'pen' ? 'touch' : 'keyboard'),
    true,
  );
}

function subscribe(listener: () => void) {
  watch();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useInputDevice(): InputDevice {
  return useSyncExternalStore(subscribe, () => device);
}
