import type { FocusEvent } from 'react';
import type { Chapter } from '@tamga/content';
import { chapterNumeral } from '@tamga/content';
import { ChapterArt } from '../../art/ChapterArt';
import type { ChapterStatus, Count } from '../../state/progress';
import type { GlyphName } from '../ui';
import { Glyph, PixelButton } from '../ui';
import { WaxSeal } from './WaxSeal';
import styles from './ChapterCard.module.css';

/** Every state carries a glyph and a word, never colour alone (PRD §5.16). */
const STATUS: Record<ChapterStatus, { glyph: GlyphName; label: string }> = {
  locked: { glyph: 'lock', label: 'Locked' },
  available: { glyph: 'right', label: 'Available' },
  inProgress: { glyph: 'info', label: 'In progress' },
  completed: { glyph: 'check', label: 'Completed' },
};

const ACTION: Record<Exclude<ChapterStatus, 'locked'>, string> = {
  available: 'Begin',
  inProgress: 'Resume',
  completed: 'Replay',
};

export interface ChapterCardProps {
  chapter: Chapter;
  status: ChapterStatus;
  /** Required objectives done, for the progress bar. */
  progress: Count;
  /** Whether this chapter's letter seal has been granted. */
  sealGranted: boolean;
  /** The chapter before this one, for the locked text "Complete Chapter N−1". */
  previous?: Chapter;
  onPlay: () => void;
  autoFocus?: boolean;
}

/** A chapter on the Chapter Select scroll (PRD §5.4), in one of four states. */
export function ChapterCard({ chapter, status, progress, sealGranted, previous, onPlay, autoFocus }: ChapterCardProps) {
  const numeral = chapterNumeral(chapter);
  const heading = numeral ? `Chapter ${numeral}` : 'Prologue';
  const badge = STATUS[status];
  const compact = chapter.number === 0;

  // Keep the focused card in view as the keyboard moves along the scroll.
  const onFocus = (event: FocusEvent<HTMLElement>) =>
    event.target.scrollIntoView({ block: 'nearest', inline: 'nearest' });

  return (
    <article className={styles.card} data-status={status} data-compact={compact || undefined} onFocus={onFocus} aria-label={`${heading}: ${chapter.title}. ${badge.label}.`}>
      <div className={styles.art}>
        <ChapterArt chapter={chapter} frosted={status === 'locked'} />
        {status === 'locked' && (
          <span className={styles.padlock}>
            <Glyph name="lock" scale={2} />
          </span>
        )}
        {status === 'completed' && (
          <span className={styles.stamp}>
            <Glyph name="tamga" />
          </span>
        )}
      </div>

      <header className={styles.head}>
        <div className={styles.headText}>
          <span className={styles.numeral}>{heading}</span>
          <h3 className={styles.title}>{chapter.title}</h3>
        </div>
        {chapter.letterSeal && <WaxSeal state={sealGranted ? 'pressed' : 'blank'} label={`Letter seal ${numeral}`} />}
      </header>

      <p className={styles.description}>{chapter.description}</p>

      <div className={styles.meta}>
        <span className={styles.badge}>
          <Glyph name={badge.glyph} />
          {badge.label}
        </span>
        {status === 'inProgress' && (
        <div
          className={styles.bar}
          role="progressbar"
          aria-label="Objectives"
          aria-valuemin={0}
          aria-valuemax={progress.total}
          aria-valuenow={progress.done}
          aria-valuetext={`${progress.done} of ${progress.total} objectives`}
        >
          <span style={{ width: `${progress.total ? (progress.done / progress.total) * 100 : 0}%` }} />
        </div>
        )}
      </div>

      <div className={styles.action}>
        {status === 'locked' ? (
          <p className={styles.lockedText}>
            Complete {previous ? (chapterNumeral(previous) ? `Chapter ${chapterNumeral(previous)}` : 'the Prologue') : 'the chapter before'}
          </p>
        ) : (
          <PixelButton variant={status === 'completed' ? 'glass' : 'candle'} size="sm" autoFocus={autoFocus} onClick={onPlay}>
            {ACTION[status]}
          </PixelButton>
        )}
      </div>
    </article>
  );
}
