import { useEffect, useState } from 'react';
import { BASE_HEIGHT, BASE_WIDTH } from '@tamga/shared';

/**
 * The scale at which the 320×180 canvas fills the viewport: the largest that fits, to a hundredth.
 * It used to be whole numbers only (PRD D10), which left wide black borders on most laptop screens;
 * a fixed whole-number scale is still offered in Settings for crisp pixels.
 */
export function computeScale(viewportWidth: number, viewportHeight: number): number {
  const fit = Math.min(viewportWidth / BASE_WIDTH, viewportHeight / BASE_HEIGHT);
  return Math.max(1, Math.floor(fit * 100) / 100);
}

function readViewport(): { width: number; height: number } {
  const vv = window.visualViewport;
  return { width: vv?.width ?? window.innerWidth, height: vv?.height ?? window.innerHeight };
}

/**
 * Tracks the scale and publishes it as the `--px` CSS variable, so every component can size
 * itself in art pixels. A fixed scale (from Settings) overrides the automatic one, capped to what
 * fits the window unless `allowOverflow` is set (the #dev page previews scales larger than the window).
 */
export function useIntegerScale(fixedScale?: number, allowOverflow = false): number {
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

  const scale = fixedScale === undefined ? auto : allowOverflow ? fixedScale : Math.min(fixedScale, auto);

  useEffect(() => {
    document.documentElement.style.setProperty('--px', `${scale}px`);
  }, [scale]);

  return scale;
}
