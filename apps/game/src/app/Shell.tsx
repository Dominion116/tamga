import { useEffect } from 'react';
import { openOverlay } from '../state/actions';
import { getState, useStore } from '../state/store';
import { OverlayStack } from './OverlayStack';
import { useIntegerScale } from './scale';
import { ScreenRouter } from './ScreenRouter';
import { useGamepadNav } from './useGamepadNav';
import { Stage } from './Stage';

/** The game: the scaled 320×180 stage with the current screen, and the overlays above it. */
export function Shell() {
  const scaleSetting = useStore((s) => s.settings.display.scale);
  const scale = useIntegerScale(scaleSetting === 'auto' ? undefined : scaleSetting);
  useGamepadNav();

  // The dev menu opens with the backquote key (PRD Phase 3), when nothing else is open.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.code !== 'Backquote' || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const { session } = getState();
      if (session.overlays.length > 0 || session.screen === 'boot') return;
      event.preventDefault();
      openOverlay('devMenu');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return (
    <>
      <Stage scale={scale}>
        <ScreenRouter />
      </Stage>
      <OverlayStack />
    </>
  );
}
