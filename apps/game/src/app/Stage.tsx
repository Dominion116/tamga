import type { ReactNode } from 'react';
import { createContext, useContext } from 'react';
import type { StageFit } from './scale';
import styles from './Stage.module.css';

const StageContext = createContext<StageFit>({ scale: 1, width: 320, height: 180 });

/** The stage's scale and size, for things that size themselves in screen pixels (the Phaser canvas). */
export function useStage(): StageFit {
  return useContext(StageContext);
}

/**
 * Where the screens are drawn: at least 320×180 art pixels, and as much more as fills the window
 * (scale.ts). Only very tall or very wide windows, or a fixed scale, leave a border around it.
 */
export function Stage({ fit, children }: { fit: StageFit; children: ReactNode }) {
  return (
    <div className={styles.letterbox}>
      <div className={styles.stage} style={{ width: fit.width, height: fit.height }}>
        <StageContext.Provider value={fit}>{children}</StageContext.Provider>
      </div>
    </div>
  );
}
