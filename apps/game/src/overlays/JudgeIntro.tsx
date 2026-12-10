import type { OverlayProps } from '../app/OverlayStack';
import { Modal, PixelButton } from '../components/ui';
import { judgesPath } from '../state/storyActions';
import { topUp } from '../wallet/account';
import styles from './JudgeIntro.module.css';

/**
 * The Judge's Path explainer card (PRD §5.3): Play now opens Chapter I's sealed game directly,
 * with a guest purse and Under the hood on.
 */
export function JudgeIntro({ onClose }: OverlayProps) {
  return (
    <Modal
      open
      onClose={onClose}
      title="The Judge’s Path"
      variant="brass"
      width={220}
      footer={
        <>
          <PixelButton variant="glass" size="sm" onClick={onClose}>
            Not now
          </PixelButton>
          <PixelButton
            variant="candle"
            size="sm"
            autoFocus
            onClick={() => {
              onClose();
              judgesPath();
              // The Judge's Path drips automatically (PRD §10.4); a purse topped up today stays as it is.
              void topUp({ quiet: true });
            }}
          >
            Play now
          </PixelButton>
        </>
      }
    >
      <div className={styles.body}>
        <p>Short on time? Skip the story and play the first game, the Long Wick. It takes about three minutes.</p>
        <p>
          Everyone burns a wick whose length is hidden. Nobody can see it until the game ends: not you, not the other players, and not us. That is
          what makes the game fair, and it is the idea behind all of Tamga.
        </p>
        <p className={styles.small}>You get free coins to play with. Open “Technical details” in the game to see what happens on the blockchain.</p>
      </div>
    </Modal>
  );
}
