import type { KeyboardEvent } from 'react';
import { useState } from 'react';
import { AccountChip, TestnetBadge } from '../components/shell/Badges';
import { ConfirmDialog, Glyph, PixelButton, Tooltip } from '../components/ui';
import { continueGame, goTo, openOverlay, startNewGame } from '../state/actions';
import { useStore } from '../state/store';
import { FirstVisitChoice } from './menu/FirstVisitChoice';
import { VitreaBackdrop } from './menu/VitreaBackdrop';
import styles from './MainMenu.module.css';

/** "3 minutes ago", "2 days ago". */
export function formatAgo(timestamp: number, now = Date.now()): string {
  const minutes = Math.max(0, Math.round((now - timestamp) / 60000));
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
}

/** Up and Down move through the menu, like a controller's D-pad. */
function onMenuKeyDown(event: KeyboardEvent<HTMLElement>) {
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
  const items = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button'));
  if (items.length === 0) return;
  const index = items.findIndex((item) => item === document.activeElement);
  const step = event.key === 'ArrowDown' ? 1 : -1;
  const next = index < 0 ? 0 : (index + step + items.length) % items.length;
  event.preventDefault();
  items[next]?.focus();
}

/** The Main Menu (PRD §5.3). */
export function MainMenu() {
  const account = useStore((s) => s.account);
  const autosave = useStore((s) => s.progress.autosave);
  const [confirmNew, setConfirmNew] = useState(false);

  const newGame = () => (autosave ? setConfirmNew(true) : startNewGame());

  return (
    <div className={styles.menu}>
      <VitreaBackdrop />

      <div className={styles.badges}>
        <TestnetBadge />
        <AccountChip account={account} />
      </div>

      {account.mode === 'unset' ? (
        <div className={styles.centre}>
          <FirstVisitChoice />
        </div>
      ) : (
        <div className={styles.column}>
          <h1 className={styles.logo}>
            <Glyph name="tamga" scale={2} className={styles.mark} />
            TAMGA
          </h1>
          <nav aria-label="Main menu" className={styles.buttons} onKeyDown={onMenuKeyDown}>
            <PixelButton variant="candle" size="sm" autoFocus={!autosave} onClick={newGame}>
              New Game
            </PixelButton>
            {autosave ? (
              <PixelButton variant="candle" size="sm" autoFocus onClick={continueGame}>
                Continue
              </PixelButton>
            ) : (
              <Tooltip content="No save yet. Start a New Game first.">
                <PixelButton variant="candle" size="sm" disabled>
                  Continue
                </PixelButton>
              </Tooltip>
            )}
            <PixelButton variant="glass" size="sm" onClick={() => goTo('chapterSelect')}>
              Chapter Select
            </PixelButton>
            <PixelButton variant="glass" size="sm" onClick={() => openOverlay('judgeIntro')}>
              Judge&rsquo;s Path
            </PixelButton>
            <PixelButton variant="glass" size="sm" onClick={() => openOverlay('settings')}>
              Settings
            </PixelButton>
            <PixelButton variant="glass" size="sm" onClick={() => goTo('credits')}>
              Credits
            </PixelButton>
          </nav>
        </div>
      )}

      <ConfirmDialog
        open={confirmNew}
        tone="danger"
        title="Start a new game?"
        confirmLabel="Start over"
        onCancel={() => setConfirmNew(false)}
        onConfirm={() => {
          setConfirmNew(false);
          startNewGame();
        }}
      >
        Your save from {autosave ? formatAgo(autosave.updatedAt) : 'earlier'} will be replaced. The Prologue begins again.
      </ConfirmDialog>
    </div>
  );
}
