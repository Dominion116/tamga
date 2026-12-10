import { useRef } from 'react';
import type { OverlayProps } from '../app/OverlayStack';
import { Modal, PixelButton } from '../components/ui';
import styles from './JudgeIntro.module.css';

/** What the game is, what the player does, and the keys, on one page. Opened from the Main Menu. */
export function HowToPlay({ onClose }: OverlayProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  return (
    <Modal
      open
      onClose={onClose}
      title="How to play"
      width={280}
      initialFocusRef={closeRef}
      footer={
        <PixelButton ref={closeRef} variant="candle" size="sm" onClick={onClose}>
          Got it
        </PixelButton>
      }
    >
      <div className={styles.body}>
        <p>
          <strong>The story.</strong> Vitrea is a city of glass where privacy is against the law. You are Wren, a young courier. Your guardian,
          Tamsin, is arrested for inventing a wax seal that keeps things private and still proves they are honest. Deliver her letter to
          the Governor, and change his mind.
        </p>
        <p>
          <strong>What you do.</strong> Walk around, talk to people and play seven short games. In each one, something stays hidden from
          everyone, and that is what makes it fair. The rules are shown before each game.
        </p>
        <p>
          <strong>Where to go.</strong> Your goal and your next step are always in the top right corner. Open the map to travel.
        </p>
        <p>
          <strong>Keys.</strong> Arrow keys or WASD to walk. E to talk or use something. Space for the next line. M for the map, I for your
          bag, C for Ledger’s notes, Esc to pause.
        </p>
      </div>
    </Modal>
  );
}
