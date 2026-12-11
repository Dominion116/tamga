import { useState } from 'react';
import { followLink } from '../../app/route';
import { readJson, writeJson } from '../../state/persist';
import { PixelButton } from '../ui';
import styles from './StorageNotice.module.css';

const KEY = 'notice:storage';

/**
 * The cookie notice. Tamga sets no cookies of its own and keeps only what the game needs in the
 * browser, so there is nothing to agree to: it says so once, with a link to the privacy policy.
 */
export function StorageNotice() {
  const [seen, setSeen] = useState(() => readJson(KEY) === true);
  if (seen) return null;

  const close = () => {
    writeJson(KEY, true);
    setSeen(true);
  };

  return (
    <section className={styles.notice} aria-label="Cookies and storage">
      <p className={styles.text}>
        <strong>No tracking here.</strong> Tamga keeps your progress and settings in this browser so you can come back to them. It sets no
        advertising or tracking cookies. If you sign in, Privy sets cookies to keep you signed in.{' '}
        <a href="/privacy" onClick={followLink}>
          Read the privacy policy
        </a>
      </p>
      <PixelButton size="sm" onClick={close}>
        Got it
      </PixelButton>
    </section>
  );
}
