import type { OverlayProps } from '../app/OverlayStack';
import { Modal, PixelButton } from '../components/ui';
import { judgesPath } from '../state/storyActions';
import { topUp } from '../wallet/account';
import styles from './JudgeIntro.module.css';

/**
 * The Judge's Path explainer card (PRD §5.3): Take a seat opens Chapter I's sealed game directly,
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
            Take a seat
          </PixelButton>
        </>
      }
    >
      <div className={styles.body}>
        <p>Skip the story and sit straight down at Chapter I’s sealed table.</p>
        <p>
          Every move you make there is sealed with wax: no one can read it, not the other players and not us, until the
          bell rings in the Square.
        </p>
        <p className={styles.small}>You play with a guest purse, and the table shows what happens under the hood.</p>
      </div>
    </Modal>
  );
}
