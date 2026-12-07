import { useEffect, useRef } from 'react';
import { useStore } from '../state/store';

/**
 * Runs `handler` on Escape, for screens where Escape means "back". It stands down while any
 * overlay is open, because the top overlay owns Escape (PRD §6.1).
 */
export function useEscapeKey(handler: () => void): void {
  const overlayOpen = useStore((s) => s.session.overlays.length > 0);
  const latest = useRef(handler);
  latest.current = handler;

  useEffect(() => {
    if (overlayOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) latest.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [overlayOpen]);
}
