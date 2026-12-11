import type { PointerEvent } from 'react';
import { useRef, useState } from 'react';
import { boxOf, pointOf } from '../../app/scale';
import { toPhaser } from '../../phaser/bridge';
import { Glyph } from '../ui';
import styles from './TouchControls.module.css';

/** Shares of the stick's half-width: under DEAD Wren stands still, from RUN on she runs. */
const DEAD = 0.2;
const RUN = 0.85;

/**
 * Touch controls (PRD §5.6): a left-thumb stick and right-thumb A (interact) and B (run) buttons.
 * Pushing the stick fully also runs. They talk to Phaser only through the bridge.
 */
export function TouchControls() {
  const padRef = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState(0);
  const running = useRef(false);
  const last = useRef({ dx: 0, run: false });

  const send = (dx: number, run: boolean) => {
    if (dx === last.current.dx && run === last.current.run) return;
    last.current = { dx, run };
    toPhaser.emit('input:virtual', { dx, run });
  };

  const fromPointer = (event: PointerEvent<HTMLDivElement>) => {
    if (!padRef.current) return;
    const box = boxOf(padRef.current);
    const raw = (pointOf(event).x - (box.left + box.width / 2)) / (box.width / 2);
    const x = Math.max(-1, Math.min(1, raw));
    const dx = Math.abs(x) < DEAD ? 0 : Math.sign(x);
    // The knob is 42% of the pad, so 69% of its own width takes its edge to the rim.
    setKnob(Math.round(x * 69));
    send(dx, Math.abs(x) >= RUN || running.current);
  };

  const release = () => {
    setKnob(0);
    send(0, running.current);
  };

  const holdRun = (down: boolean) => {
    running.current = down;
    send(last.current.dx, down);
  };

  return (
    <div className={styles.controls}>
      <div
        ref={padRef}
        className={styles.stick}
        role="group"
        aria-label="Move: drag left or right"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          fromPointer(e);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) fromPointer(e);
        }}
        onPointerUp={release}
        onPointerCancel={release}
      >
        <span className={styles.knob} style={{ transform: `translateX(${knob}%)` }} />
      </div>
      <div className={styles.buttons}>
        <button
          type="button"
          className={styles.b}
          aria-label="Run (hold)"
          onPointerDown={() => holdRun(true)}
          onPointerUp={() => holdRun(false)}
          onPointerCancel={() => holdRun(false)}
          onPointerLeave={() => holdRun(false)}
        >
          B
        </button>
        <button type="button" className={styles.a} aria-label="Interact" onPointerDown={() => toPhaser.emit('input:interact')}>
          <Glyph name="hand" scale={2} />
        </button>
      </div>
    </div>
  );
}
