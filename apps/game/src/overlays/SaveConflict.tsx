import { chapterFor, chapterNumeral, locationFor } from '@tamga/content';
import type { OverlayProps } from '../app/OverlayStack';
import { Modal, PixelButton } from '../components/ui';
import { resolveConflict } from '../net/cloudSync';
import type { Progress } from '../state/progress';
import { useStore } from '../state/store';
import { formatAgo } from '../screens/MainMenu';
import styles from './SaveConflict.module.css';

/** "Chapter II · Grain Hall, 3 seals" */
function where(p: Progress): string {
  const chapter = chapterFor(p.currentChapter);
  const numeral = chapterNumeral(chapter);
  const place = locationFor(p.currentLocation)?.name ?? chapter.title;
  return `${numeral ? `Chapter ${numeral}` : 'Prologue'} · ${place}`;
}

function Side({ label, progress, at }: { label: string; progress: Progress; at: string }) {
  const done = progress.completedChapters.length;
  return (
    <div className={styles.side}>
      <span className={styles.label}>{label}</span>
      <span>{where(progress)}</span>
      <span className={styles.meta}>
        {done} chapter{done === 1 ? '' : 's'} done · played {formatAgo(Date.parse(at))}
      </span>
    </div>
  );
}

/**
 * A newer save in the cloud than on this device (PRD §6.3): the player picks one. Nothing is lost
 * by waiting; the prompt cannot be dismissed, because either answer is a real choice.
 */
export function SaveConflict({ onClose }: OverlayProps) {
  const conflict = useStore((s) => s.session.conflict);
  const choose = (keep: 'device' | 'cloud') => {
    resolveConflict(keep);
    onClose();
  };
  if (!conflict) return null;
  return (
    <Modal
      open
      onClose={onClose}
      dismissible={false}
      title="Which save do you want?"
      variant="parchment"
      width={240}
      footer={
        <>
          <PixelButton variant="parchment" size="sm" onClick={() => choose('device')}>
            Use this device&rsquo;s save
          </PixelButton>
          <PixelButton variant="candle" size="sm" onClick={() => choose('cloud')}>
            Use the newer save
          </PixelButton>
        </>
      }
    >
      <p className={styles.text}>You have a newer save from another device. Choose one to continue. The other will be replaced.</p>
      <div className={styles.sides}>
        <Side label="This device" progress={conflict.local} at={conflict.local.lastPlayed} />
        <Side label="Another device (newer)" progress={conflict.remote} at={conflict.remoteAt} />
      </div>
    </Modal>
  );
}
