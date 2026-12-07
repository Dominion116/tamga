import { useSyncExternalStore } from 'react';
import { useStore } from '../state/store';

const QUERY = '(prefers-reduced-motion: reduce)';

function subscribe(listener: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener('change', listener);
  return () => media.removeEventListener('change', listener);
}

function useSystemReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches);
}

/**
 * Whether motion is reduced: the Settings choice, or the OS setting when it is left on "System".
 * Reduced motion turns wipes into cuts and stops idle animations (PRD §5.1).
 */
export function useReducedMotion(): boolean {
  const mode = useStore((s) => s.settings.motion.mode);
  const system = useSystemReducedMotion();
  return mode === 'system' ? system : mode === 'reduced';
}
