import { useRef, useState } from 'react';
import { GAME_NAMES } from '@tamga/content';
import type { OverlayProps } from '../app/OverlayStack';
import { ConfirmDialog, Modal, PixelButton } from '../components/ui';
import type { GameId } from '@tamga/content';
import { AppraisalBoard } from '../sealed/boards/AppraisalBoard';
import { GiftRingBoard, ringPart } from '../sealed/boards/GiftRingBoard';
import { GranaryBoard } from '../sealed/boards/GranaryBoard';
import { LanternfallBoard } from '../sealed/boards/LanternfallBoard';
import { LanternVoteBoard } from '../sealed/boards/LanternVoteBoard';
import type { FinishTable } from '../sealed/boards/LongWickBoard';
import { LongWickBoard } from '../sealed/boards/LongWickBoard';
import { TidegateBoard } from '../sealed/boards/TidegateBoard';
import { RulesCard, TableFrame } from '../sealed/kit';
import { GAME_RULES, MORNING_RULES } from '../sealed/rules';
import { useStore } from '../state/store';
import { finishTable, leaveTable } from '../state/storyActions';

const BOARDS: Record<GameId, (props: { onFinish: FinishTable }) => React.JSX.Element> = {
  longWick: LongWickBoard,
  tidegate: TidegateBoard,
  granary: GranaryBoard,
  lanternVote: LanternVoteBoard,
  lanternfall: LanternfallBoard,
  appraisal: AppraisalBoard,
  giftRing: GiftRingBoard,
};

const NONE: readonly string[] = [];

/**
 * A sealed table, over the scene (PRD §5.11): first the rules in plain words, then the game's board
 * in a brass frame that fills the stage. Getting up before the end asks first, because the table is
 * lost; it can be sat at again.
 */
export function SealedTable(_: OverlayProps) {
  const sealed = useStore((s) => s.session.sealed);
  const done = useStore((s) => s.progress.current?.completedObjectives ?? NONE);
  const [started, setStarted] = useState(false);
  const [asking, setAsking] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const startRef = useRef<HTMLButtonElement>(null);
  if (!sealed) return null;
  const Board = BOARDS[sealed.game];
  const name = GAME_NAMES[sealed.game];
  const part = sealed.game === 'giftRing' ? ringPart(done) : null;
  const rules = part === 'morning' ? MORNING_RULES : GAME_RULES[sealed.game];

  // Between the Gift Ring's two sittings there is nothing to play, so no rules to read first.
  if (!started && part !== 'waiting') {
    return (
      <Modal
        key="rules"
        open
        onClose={leaveTable}
        title={`How to play: ${name}`}
        variant="brass"
        width={280}
        initialFocusRef={startRef}
        footer={
          <>
            <PixelButton variant="glass" size="sm" onClick={leaveTable}>
              Not now
            </PixelButton>
            <PixelButton ref={startRef} variant="candle" size="sm" onClick={() => setStarted(true)}>
              Start the game
            </PixelButton>
          </>
        }
      >
        <RulesCard rules={rules} />
      </Modal>
    );
  }

  return (
    <>
      <Modal key="board" open onClose={() => setAsking(true)} title={name} variant="brass" width={316} height={176}>
        <Board onFinish={finishTable} />
        <TableFrame onRules={() => setShowRules(true)} />
      </Modal>
      <Modal
        open={showRules}
        onClose={() => setShowRules(false)}
        title={`How to play: ${name}`}
        variant="brass"
        width={280}
        footer={
          <PixelButton variant="candle" size="sm" onClick={() => setShowRules(false)}>
            Back to the game
          </PixelButton>
        }
      >
        <RulesCard rules={rules} />
      </Modal>
      <ConfirmDialog
        open={asking}
        title="Leave the game?"
        confirmLabel="Leave"
        cancelLabel="Stay"
        onConfirm={() => {
          setAsking(false);
          leaveTable();
        }}
        onCancel={() => setAsking(false)}
      >
        This game will end. You can come back and start it again from the beginning.
      </ConfirmDialog>
    </>
  );
}
