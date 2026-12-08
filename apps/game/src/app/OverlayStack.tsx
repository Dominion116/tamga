import type { ComponentType } from 'react';
import { DevMenu } from '../overlays/DevMenu';
import { JudgeIntro } from '../overlays/JudgeIntro';
import { PauseMenu } from '../overlays/PauseMenu';
import { SettingsPanel } from '../overlays/SettingsPanel';
import { closeOverlay } from '../state/actions';
import type { OverlayId } from '../state/store';
import { useStore } from '../state/store';

export interface OverlayProps {
  onClose: () => void;
}

const OVERLAYS: Record<OverlayId, ComponentType<OverlayProps>> = {
  settings: SettingsPanel,
  judgeIntro: JudgeIntro,
  devMenu: DevMenu,
  pause: PauseMenu,
};

/**
 * Renders `session.overlays` in order, so the last one opened sits on top (PRD §6.1). Each overlay
 * is a Modal: focus is trapped in the top one, so Escape always closes the top one.
 */
export function OverlayStack() {
  const overlays = useStore((s) => s.session.overlays);
  return (
    <>
      {overlays.map((id) => {
        const Overlay = OVERLAYS[id];
        return <Overlay key={id} onClose={() => closeOverlay(id)} />;
      })}
    </>
  );
}
