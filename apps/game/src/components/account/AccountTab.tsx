import { useState } from 'react';
import { closeOverlay } from '../../state/actions';
import { useStore } from '../../state/store';
import { exportGuestKey, signIn, signOut, topUp, upgradeToAccount } from '../../wallet/account';
import { explorerAddress, formatPurse, shortAddress } from '../../wallet/chain';
import { ConfirmDialog, PixelButton, toast } from '../ui';
import { ConsentDialog } from './ConsentDialog';
import styles from './AccountTab.module.css';

const SYNC_WORDS = {
  online: 'Your saves sync to the post office.',
  connecting: 'Reaching the post office…',
  offline: 'Saves stay on this device.',
  signedOut: 'Signed out on this device.',
  failed: 'The post office cannot be reached.',
} as const;

/** Settings → Account (PRD §11.2): who is playing, the purse, and the guest's way to an account. */
export function AccountTab() {
  const account = useStore((s) => s.account);
  const net = useStore((s) => s.session.net);
  const purse = useStore((s) => s.session.purse);
  const [consent, setConsent] = useState<'signIn' | 'upgrade' | null>(null);
  const [askExport, setAskExport] = useState(false);
  const [key, setKey] = useState<string | null>(null);

  const withConsent = (what: 'signIn' | 'upgrade') => {
    if (!account.consented) setConsent(what);
    else void (what === 'signIn' ? signIn() : upgradeToAccount());
  };

  const reveal = async () => {
    setAskExport(false);
    const found = await exportGuestKey();
    if (found) setKey(found);
    else toast.show({ tone: 'warning', title: 'No key in this browser', body: 'This browser has no guest seal-key to export.' });
  };

  const copy = async () => {
    if (!key) return;
    try {
      await navigator.clipboard.writeText(key);
      toast.show({ tone: 'success', title: 'Key copied', body: 'Keep it somewhere only you can read.', duration: 3000 });
    } catch {
      toast.show({ tone: 'warning', title: 'Could not copy', body: 'Select the key and copy it by hand.' });
    }
  };

  const leave = () => {
    void signOut();
    closeOverlay('settings');
  };

  if (account.mode === 'unset') {
    return (
      <div className={styles.tab}>
        <p className={styles.line}>No choice made yet. Close Settings to choose how you play.</p>
      </div>
    );
  }

  const guest = account.mode === 'guest';
  const online = net.status === 'online';
  return (
    <div className={styles.tab}>
      <p className={styles.line}>
        {guest ? 'Playing as a guest' : 'Signed in'}: <strong>{account.displayName ?? 'Courier'}</strong>
        {account.address && (
          <>
            {' · '}
            <a href={explorerAddress(account.address)} target="_blank" rel="noreferrer" className={styles.link}>
              {shortAddress(account.address)}
            </a>
          </>
        )}
      </p>
      <p className={styles.note}>{net.status === 'online' || !net.message ? SYNC_WORDS[net.status] : net.message}</p>

      <div className={styles.row}>
        <span className={styles.purse}>
          Purse: {purse.wei === null ? '—' : `${formatPurse(BigInt(purse.wei))} Sepolia ETH`}
        </span>
        <PixelButton variant="candle" size="sm" disabled={!online || purse.toppingUp} onClick={() => void topUp()}>
          {purse.toppingUp ? 'Sending…' : 'Top up your purse'}
        </PixelButton>
      </div>
      <p className={styles.note}>Test coin for the sealed tables&rsquo; fees. It has no value, and comes once a day.</p>

      {guest ? (
        <>
          <p className={styles.warning}>Guest progress lives on this device. Upgrade to keep it if this browser is cleared.</p>
          <div className={styles.buttons}>
            <PixelButton variant="candle" size="sm" onClick={() => withConsent('upgrade')}>
              Upgrade to an account
            </PixelButton>
            <PixelButton variant="parchment" size="sm" onClick={() => setAskExport(true)}>
              Export key
            </PixelButton>
            <PixelButton variant="parchment" size="sm" onClick={leave}>
              Change how you play
            </PixelButton>
          </div>
          {key && (
            <div className={styles.key}>
              <code className={styles.code}>{key}</code>
              <PixelButton variant="parchment" size="sm" onClick={() => void copy()}>
                Copy
              </PixelButton>
            </div>
          )}
        </>
      ) : (
        <div className={styles.buttons}>
          {net.status === 'signedOut' && (
            <PixelButton variant="candle" size="sm" onClick={() => withConsent('signIn')}>
              Sign in again
            </PixelButton>
          )}
          <PixelButton variant="parchment" size="sm" onClick={leave}>
            Sign out
          </PixelButton>
        </div>
      )}

      <ConsentDialog
        open={consent !== null}
        action={consent === 'upgrade' ? 'Upgrade' : 'Sign in'}
        onCancel={() => setConsent(null)}
        onConfirm={() => {
          const what = consent;
          setConsent(null);
          void (what === 'upgrade' ? upgradeToAccount() : signIn());
        }}
      />
      <ConfirmDialog
        open={askExport}
        tone="danger"
        title="Show your seal-key?"
        confirmLabel="Show it"
        onCancel={() => setAskExport(false)}
        onConfirm={() => void reveal()}
      >
        Anyone who sees this key can play as you and spend your purse. Show it only to copy it somewhere safe.
      </ConfirmDialog>
    </div>
  );
}
