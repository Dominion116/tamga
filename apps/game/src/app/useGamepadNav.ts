import { useEffect } from 'react';
import { getState } from '../state/store';
import { setInputDevice } from './inputDevice';

/*
 * Controller support for the DOM (PRD §5.16: every interactive element can be reached by keyboard
 * and controller). While the gameplay viewport does not own the pad (any screen but gameplay, or
 * an overlay open over it), the d-pad or stick moves focus through the top dialog, A clicks, and
 * B or Menu act as Escape.
 */

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const REPEAT_MS = 220;

function scope(): ParentNode {
  const dialogs = document.querySelectorAll('[role="dialog"]');
  return dialogs[dialogs.length - 1] ?? document.getElementById('root') ?? document;
}

function moveFocus(step: 1 | -1) {
  const items = Array.from(scope().querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null);
  if (items.length === 0) return;
  const index = items.indexOf(document.activeElement as HTMLElement);
  const next = items[(index + step + items.length) % items.length] ?? items[0];
  next?.focus();
}

function escape() {
  const target = (document.activeElement as HTMLElement | null) ?? document.body;
  target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
}

export function useGamepadNav(): void {
  useEffect(() => {
    let frame = 0;
    const was: Record<string, boolean> = {};
    let lastMove = 0;
    let owned = false;

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const pad = navigator.getGamepads?.().find((p) => p !== null) ?? null;
      if (!pad) return;
      const { session } = getState();
      const domOwns = session.screen !== 'gameplay' || session.overlays.length > 0;
      const read = {
        up: (pad.buttons[12]?.pressed ?? false) || (pad.axes[1] ?? 0) < -0.5,
        down: (pad.buttons[13]?.pressed ?? false) || (pad.axes[1] ?? 0) > 0.5,
        left: (pad.buttons[14]?.pressed ?? false) || (pad.axes[0] ?? 0) < -0.5,
        right: (pad.buttons[15]?.pressed ?? false) || (pad.axes[0] ?? 0) > 0.5,
        a: pad.buttons[0]?.pressed ?? false,
        b: pad.buttons[1]?.pressed ?? false,
        menu: pad.buttons[9]?.pressed ?? false,
      };
      // On taking over, buttons already held (the Menu press that opened the pause) do not count.
      if (domOwns && !owned) Object.assign(was, read);
      owned = domOwns;
      if (!domOwns) return;

      const edge = (name: keyof typeof read) => read[name] && !was[name];
      const any = Object.values(read).some(Boolean);
      if (any) setInputDevice('gamepad');

      const dir = read.up || read.left ? -1 : read.down || read.right ? 1 : 0;
      if (dir !== 0 && (edge('up') || edge('down') || edge('left') || edge('right') || now - lastMove > REPEAT_MS)) {
        lastMove = now;
        moveFocus(dir);
      }
      if (edge('a')) (document.activeElement as HTMLElement | null)?.click();
      if (edge('b') || edge('menu')) escape();
      Object.assign(was, read);
    };

    // Poll only once a pad is there: browsers announce one after its first button press.
    const start = () => {
      if (frame === 0) frame = requestAnimationFrame(tick);
    };
    if (navigator.getGamepads?.().some((p) => p !== null)) start();
    window.addEventListener('gamepadconnected', start);
    return () => {
      window.removeEventListener('gamepadconnected', start);
      cancelAnimationFrame(frame);
    };
  }, []);
}
