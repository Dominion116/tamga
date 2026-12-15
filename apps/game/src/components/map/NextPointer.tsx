import type { MouseEvent, PointerEvent } from 'react';
import styles from './NextPointer.module.css';

interface NextPointerProps {
  /** Where the next place is on screen, in art pixels from the viewport's top-left (may be off screen). */
  x: number;
  y: number;
  /** The viewport's size, in art pixels. */
  view: { w: number; h: number };
  /** The place's name, for the label and the screen reader. */
  name: string;
  /** Pans the map to the place. */
  onGo: () => void;
}

/** The edge of the viewport the pointer may sit on: clear of the header, the corner buttons and the side panel. */
const EDGE = { left: 18, right: 18, top: 44, bottom: 40 };

/**
 * An arrow at the edge of the map that points at the next place when it is out of view. Pressing it
 * pans the map there. Nothing is drawn while the place is on screen: its own pin has the arrow then.
 */
export function NextPointer({ x, y, view, name, onGo }: NextPointerProps) {
  const inside = x >= EDGE.left && x <= view.w - EDGE.right && y >= EDGE.top && y <= view.h - EDGE.bottom;
  if (inside) return null;

  // Along the line from the middle of the view to the place, to the last point inside the edges.
  const cx = view.w / 2;
  const cy = view.h / 2;
  const dx = x - cx;
  const dy = y - cy;
  const reachX = dx === 0 ? Infinity : (dx > 0 ? view.w - EDGE.right - cx : cx - EDGE.left) / Math.abs(dx);
  const reachY = dy === 0 ? Infinity : (dy > 0 ? view.h - EDGE.bottom - cy : cy - EDGE.top) / Math.abs(dy);
  const k = Math.min(reachX, reachY);
  const left = cx + dx * k;
  const top = cy + dy * k;
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;

  // The map underneath must not start a drag or a click from this button.
  const stop = (event: PointerEvent | MouseEvent) => event.stopPropagation();

  return (
    <button
      type="button"
      className={styles.pointer}
      style={{ left: `calc(${Math.round(left)} * var(--px))`, top: `calc(${Math.round(top)} * var(--px))` }}
      aria-label={`Your next step is off screen: ${name}. Press to go there.`}
      onPointerDown={stop}
      onClick={(event) => {
        stop(event);
        onGo();
      }}
    >
      <span className={styles.arrow} style={{ transform: `rotate(${angle}deg)` }} aria-hidden="true" />
      <span className={styles.label} aria-hidden="true">
        Next: {name}
      </span>
    </button>
  );
}
