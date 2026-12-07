import { PixelButton, PixelPanel, toast } from '../../components/ui';
import { playAsGuest, signInStub } from '../../state/actions';
import styles from './FirstVisitChoice.module.css';

/**
 * The one-screen choice on a first visit (PRD §5.3, §11): play as a guest, or sign in. Both are
 * local flags for now; real accounts arrive in Phase 10. It can be changed in Settings → Account.
 */
export function FirstVisitChoice() {
  return (
    <PixelPanel variant="parchment" title="Before you set out" className={styles.panel}>
      <div className={styles.options}>
        <div className={styles.option}>
          <PixelButton variant="candle" autoFocus onClick={playAsGuest}>
            Play as guest
          </PixelButton>
          <p className={styles.text}>Start at once. Your seal-key stays in this browser, and you can make an account later.</p>
        </div>
        <div className={styles.option}>
          <PixelButton
            variant="parchment"
            onClick={() => {
              signInStub();
              toast.show({
                tone: 'info',
                title: 'Sign-in is not wired up yet',
                body: 'You are marked as signed in on this device for now.',
              });
            }}
          >
            Sign in
          </PixelButton>
          <p className={styles.text}>Use email or a wallet, and carry your letters to any device.</p>
        </div>
      </div>
    </PixelPanel>
  );
}
