import { useEffect } from 'react';
import { openOverlay } from '../state/actions';
import { getState, useStore } from '../state/store';
import { OverlayStack } from './OverlayStack';
import { useStageFit } from './scale';
import { ScreenRouter } from './ScreenRouter';
import { useGamepadNav } from './useGamepadNav';
import { Stage } from './Stage';

/** The game: the stage, fitted to the screen, with the current screen in it and the overlays above. */
export function Shell() {
  const scaleSetting = useStore((s) => s.settings.display.scale);
  // The loading and landing pages read well upright; everything after them is played in landscape.
  const upright = useStore((s) => s.session.screen === 'boot' || s.session.screen === 'landing');
  const fit = useStageFit(scaleSetting === 'auto' ? undefined : scaleSetting, !upright);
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
      <Stage fit={fit}>
        <ScreenRouter />
      </Stage>
      <OverlayStack />
    </>
  );
}
