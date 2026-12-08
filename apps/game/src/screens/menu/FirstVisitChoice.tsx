import { useState } from 'react';
import { ConsentDialog } from '../../components/account/ConsentDialog';
import { PixelButton, PixelPanel } from '../../components/ui';
import { accountsEnabled } from '../../net/config';
import { useStore } from '../../state/store';
import { playAsGuest, signIn } from '../../wallet/account';
import styles from './FirstVisitChoice.module.css';

/**
 * The one-screen choice on a first visit (PRD §5.3, §11): play as a guest, or sign in. It can be
 * changed later in Settings → Account (a guest can upgrade without losing anything).
 */
export function FirstVisitChoice() {
  const consented = useStore((s) => s.account.consented);
  const [asking, setAsking] = useState(false);
  const startSignIn = () => (consented ? void signIn() : setAsking(true));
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
          <PixelButton variant="parchment" onClick={startSignIn}>
            Sign in
          </PixelButton>
          <p className={styles.text}>
            {accountsEnabled ? 'Use email, Google or a wallet, and carry your letters to any device.' : 'Accounts are not open on this build yet.'}
          </p>
        </div>
      </div>
      <ConsentDialog
        open={asking}
        action="Sign in"
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false);
          void signIn();
        }}
      />
    </PixelPanel>
  );
}
