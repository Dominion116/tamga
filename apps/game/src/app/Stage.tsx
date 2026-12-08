import type { CSSProperties, ReactNode } from 'react';
import { createContext, useContext } from 'react';
import { BASE_HEIGHT, BASE_WIDTH } from '@tamga/shared';
import styles from './Stage.module.css';

const ScaleContext = createContext(1);

/** The stage's whole-number scale, for things that size themselves in screen pixels (the Phaser canvas). */
export function useStageScale(): number {
  return useContext(ScaleContext);
}

interface StageProps {
  /** The integer scale from useIntegerScale(). */
  scale: number;
  /** Letterbox colour around the canvas; defaults to the current ward's backdrop. */
  backdrop?: string;
  children: ReactNode;
}

/**
 * The 320×180 logical canvas, scaled by a whole number and centred, with the rest of the window
 * letterboxed. Screens render inside it; overlays may extend past it.
 */
export function Stage({ scale, backdrop, children }: StageProps) {
  const frame: CSSProperties = { width: BASE_WIDTH * scale, height: BASE_HEIGHT * scale };
  return (
    <div className={styles.letterbox} style={backdrop ? { background: backdrop } : undefined}>
      <div className={styles.stage} style={frame}>
        <ScaleContext.Provider value={scale}>{children}</ScaleContext.Provider>
      </div>
    </div>
  );
}
