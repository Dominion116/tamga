import type { KeyboardEvent } from 'react';
import { useState } from 'react';
import { AccountChip, TestnetBadge } from '../components/shell/Badges';
import { MotionButton } from '../components/shell/MotionButton';
import { ConfirmDialog, Glyph, PixelButton, Tooltip } from '../components/ui';
import { continueGame, goTo, openOverlay, startNewGame } from '../state/actions';
import { useStore } from '../state/store';
import { formatPurse } from '../wallet/chain';
import { Disclaimer } from '../components/shell/Disclaimer';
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
  const wei = useStore((s) => s.session.purse.wei);
  const save = useStore((s) => s.progress.current);
  const completedCount = save?.completedChapters.filter((c) => c !== 'prologue').length ?? 0;
  const [confirmNew, setConfirmNew] = useState(false);

  const newGame = () => (save ? setConfirmNew(true) : startNewGame());

  return (
    <div className={styles.menu}>
      <VitreaBackdrop warmth={completedCount} />

      <div className={styles.badges}>
        <MotionButton />
        <TestnetBadge />
        <AccountChip account={account} balance={wei === null ? null : formatPurse(BigInt(wei))} />
      </div>

      {account.mode === 'unset' ? (
        <div className={styles.centre}>
          <h1 className="visually-hidden">Tamga</h1>
          <FirstVisitChoice />
          <Disclaimer className={styles.disclaimer} />
        </div>
      ) : (
        <div className={styles.column}>
          <h1 className={styles.logo}>
            <Glyph name="tamga" scale={2} className={styles.mark} />
            TAMGA
          </h1>
          <nav aria-label="Main menu" className={styles.buttons} onKeyDown={onMenuKeyDown}>
            <PixelButton variant="candle" size="sm" autoFocus={!save} onClick={newGame}>
              New game
            </PixelButton>
            {save ? (
              <PixelButton variant="candle" size="sm" autoFocus onClick={continueGame}>
                Continue
              </PixelButton>
            ) : (
              <Tooltip content="No save yet. Start a new game first.">
                <PixelButton variant="candle" size="sm" disabled>
                  Continue
                </PixelButton>
              </Tooltip>
            )}
            <PixelButton variant="glass" size="sm" onClick={() => openOverlay('howToPlay')}>
              How to play
            </PixelButton>
            <PixelButton variant="glass" size="sm" onClick={() => goTo('chapterSelect')}>
              Chapter select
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
          <Disclaimer className={styles.disclaimer} />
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
        Your save from {save ? formatAgo(Date.parse(save.lastPlayed)) : 'earlier'} will be deleted, and the story will start again from the beginning.
      </ConfirmDialog>
    </div>
  );
}
