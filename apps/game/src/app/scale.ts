import { useEffect, useState } from 'react';
import { BASE_HEIGHT, BASE_WIDTH } from '@tamga/shared';

/** The largest whole-number scale at which the 320×180 canvas fits the viewport (PRD §5.1, D10). */
export function computeScale(viewportWidth: number, viewportHeight: number): number {
  const fit = Math.min(viewportWidth / BASE_WIDTH, viewportHeight / BASE_HEIGHT);
  return Math.max(1, Math.floor(fit));
}

function readViewport(): { width: number; height: number } {
  const vv = window.visualViewport;
  return { width: vv?.width ?? window.innerWidth, height: vv?.height ?? window.innerHeight };
}

/**
 * Tracks the integer scale and publishes it as the `--px` CSS variable, so every component can size
 * itself in art pixels. A fixed scale (from Settings, Phase 2) overrides the automatic one.
 */
export function useIntegerScale(fixedScale?: number): number {
  const [auto, setAuto] = useState(() => {
    const { width, height } = readViewport();
    return computeScale(width, height);
  });

  useEffect(() => {
    const update = () => {
      const { width, height } = readViewport();
      setAuto(computeScale(width, height));
    };
    window.addEventListener('resize', update);
    window.visualViewport?.addEventListener('resize', update);
    return () => {
      window.removeEventListener('resize', update);
      window.visualViewport?.removeEventListener('resize', update);
    };
  }, []);

  const scale = fixedScale ?? auto;

  useEffect(() => {
    document.documentElement.style.setProperty('--px', `${scale}px`);
  }, [scale]);

  return scale;
}
