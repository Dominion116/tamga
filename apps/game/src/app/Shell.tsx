import { useStore } from '../state/store';
import { OverlayStack } from './OverlayStack';
import { useIntegerScale } from './scale';
import { ScreenRouter } from './ScreenRouter';
import { Stage } from './Stage';

/** The game: the scaled 320×180 stage with the current screen, and the overlays above it. */
export function Shell() {
  const scaleSetting = useStore((s) => s.settings.display.scale);
  const scale = useIntegerScale(scaleSetting === 'auto' ? undefined : scaleSetting);
  return (
    <>
      <Stage scale={scale}>
        <ScreenRouter />
      </Stage>
      <OverlayStack />
    </>
  );
}
