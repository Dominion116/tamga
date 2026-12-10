import type { ComponentType } from 'react';
import { DialogueBox } from '../components/dialogue/DialogueBox';
import { Codex } from '../overlays/Codex';
import { DevMenu } from '../overlays/DevMenu';
import { DialogueHistory } from '../overlays/DialogueHistory';
import { FriendSeat } from '../overlays/FriendSeat';
import { HowToPlay } from '../overlays/HowToPlay';
import { Inventory } from '../overlays/Inventory';
import { ItemInspect } from '../overlays/ItemInspect';
import { JudgeIntro } from '../overlays/JudgeIntro';
import { LetterView } from '../overlays/LetterView';
import { PauseMenu } from '../overlays/PauseMenu';
import { SaveConflict } from '../overlays/SaveConflict';
import { SealedTable } from '../overlays/SealedTable';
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
  howToPlay: HowToPlay,
  devMenu: DevMenu,
  pause: PauseMenu,
  dialogue: DialogueBox,
  history: DialogueHistory,
  inventory: Inventory,
  codex: Codex,
  inspect: ItemInspect,
  letter: LetterView,
  sealed: SealedTable,
  saveConflict: SaveConflict,
  friendSeat: FriendSeat,
};

/**
 * Renders `session.overlays` in order, so the last one opened sits on top (PRD §6.1). Each overlay
 * is a Modal (focus is trapped in the top one, so Escape always closes the top one), except the
 * dialogue box, which sits on the stage's bottom edge and moves on with its own keys.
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
