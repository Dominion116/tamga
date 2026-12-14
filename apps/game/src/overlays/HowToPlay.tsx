import { useRef } from 'react';
import type { OverlayProps } from '../app/OverlayStack';
import { followLink } from '../app/route';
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
          <strong>What you do.</strong> Walk around, talk to people and play three short games. In each one, something stays hidden from
          everyone, and that is what makes it fair. The rules are shown before each game.
        </p>
        <p>
          <strong>Lamp oil.</strong> The bar under your lives. Running uses it, and walking or resting on a bench fills it up again. Save
          some: a hint at the Long Wick costs 30.
        </p>
        <p>
          <strong>Built on Zama.</strong> The hidden values are encrypted on the Sepolia test network with Zama’s FHEVM. The contracts work on
          them without ever seeing them, and every reveal is checked on the blockchain.{' '}
          <a href="/docs#zama" onClick={followLink}>
            How Tamga uses Zama
          </a>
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
