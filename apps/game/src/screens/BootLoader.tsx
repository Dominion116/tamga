import { useEffect } from 'react';
import { Glyph } from '../components/ui';
import { goTo, openOverlay } from '../state/actions';
import { playAsGuest } from '../wallet/account';
import { getState } from '../state/store';
import styles from './BootLoader.module.css';

/** Never hold the player at the door longer than this, even if the fonts are slow. */
const FONT_TIMEOUT_MS = 2500;
/** Long enough to read the line; short enough not to feel like a loading screen. */
const MIN_BOOT_MS = 600;

function wait(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

/** Resolves when both UI fonts are ready, or after the timeout (falls back to the system font). */
function fontsReady(): Promise<unknown> {
  if (!('fonts' in document)) return Promise.resolve();
  const load = Promise.all([
    document.fonts.load("16px 'Pixelify Sans'"),
    document.fonts.load("16px 'Silkscreen'"),
  ]).catch(() => undefined);
  return Promise.race([load, wait(FONT_TIMEOUT_MS)]);
}

/**
 * The boot screen: waits for the fonts (art and audio join this in later phases), then opens the
 * Main Menu. `?judge=1` boots straight into the Judge's Path (PRD §6.1).
 */
export function BootLoader() {
  useEffect(() => {
    let cancelled = false;
    void Promise.all([fontsReady(), wait(MIN_BOOT_MS)]).then(() => {
      if (cancelled) return;
      const judge = new URLSearchParams(window.location.search).get('judge') === '1';
      if (judge) {
        // The Judge's Path plays with a guest wallet (PRD §5.3).
        if (getState().account.mode === 'unset') playAsGuest();
        openOverlay('judgeIntro');
      }
      goTo('menu');
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className={styles.boot} role="status">
      <Glyph name="tamga" scale={3} className={styles.mark} />
      <p className={styles.line}>Lighting the lamps…</p>
      <div className={styles.bar} aria-hidden="true">
        <span className={styles.fill} />
      </div>
    </div>
  );
}
