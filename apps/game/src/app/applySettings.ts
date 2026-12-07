import { useEffect } from 'react';
import { useStore } from '../state/store';
import { useReducedMotion } from './motion';

/**
 * Publishes the settings that CSS needs on <html>: the text size as `--text-scale`, and the
 * resolved motion preference as `data-motion="reduced" | "full"` (tokens.css reads both).
 */
export function useApplySettings(): void {
  const textSize = useStore((s) => s.settings.text.size);
  const reduced = useReducedMotion();

  useEffect(() => {
    document.documentElement.style.setProperty('--text-scale', String(textSize));
  }, [textSize]);

  useEffect(() => {
    document.documentElement.dataset.motion = reduced ? 'reduced' : 'full';
  }, [reduced]);
}
