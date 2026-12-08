import { useState } from 'react';
import { GAME_NAMES } from '@tamga/content';
import type { OverlayProps } from '../app/OverlayStack';
import { ConfirmDialog, Modal } from '../components/ui';
import { LongWickBoard } from '../sealed/boards/LongWickBoard';
import { TidegateBoard } from '../sealed/boards/TidegateBoard';
import { useStore } from '../state/store';
import { finishTable, leaveTable } from '../state/storyActions';

/**
 * A sealed table, over the scene (PRD §5.11): the game's board in a brass frame that fills the
 * stage. Getting up before the end asks first, because the table is lost; it can be sat at again.
 */
export function SealedTable(_: OverlayProps) {
  const sealed = useStore((s) => s.session.sealed);
  const [asking, setAsking] = useState(false);
  if (!sealed) return null;

  return (
    <>
      <Modal open onClose={() => setAsking(true)} title={GAME_NAMES[sealed.game]} variant="brass" width={316} height={176}>
        {sealed.game === 'longWick' ? (
          <LongWickBoard onFinish={finishTable} />
        ) : sealed.game === 'tidegate' ? (
          <TidegateBoard onFinish={finishTable} />
        ) : (
          <p>This table opens in Phase 8.</p>
        )}
      </Modal>
      <ConfirmDialog
        open={asking}
        title="Leave the table?"
        confirmLabel="Leave"
        cancelLabel="Stay"
        onConfirm={() => {
          setAsking(false);
          leaveTable();
        }}
        onCancel={() => setAsking(false)}
      >
        This game ends here, and starts again from the beginning when you sit back down.
      </ConfirmDialog>
    </>
  );
}
