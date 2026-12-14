import type { KeyboardEvent, WheelEvent } from 'react';
import { Fragment, useMemo } from 'react';
import { CHAPTERS } from '@tamga/content';
import { useEscapeKey } from '../app/useEscapeKey';
import { ChapterCard } from '../components/chapters/ChapterCard';
import { LetterSealStrip } from '../components/chapters/LetterSealStrip';
import { PixelButton } from '../components/ui';
import { goTo, playChapter } from '../state/actions';
import { chapterStatus, newProgress, requiredCount } from '../state/progress';
import { useStore } from '../state/store';
import styles from './ChapterSelect.module.css';

/** Left and Right move between the cards' buttons, like a D-pad. */
function onStripKeyDown(event: KeyboardEvent<HTMLDivElement>) {
  if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
  const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button'));
  const index = buttons.findIndex((b) => b === document.activeElement);
  const next = buttons[index + (event.key === 'ArrowRight' ? 1 : -1)];
  if (!next) return;
  event.preventDefault();
  next.focus();
}

/** A mouse wheel scrolls the strip sideways. */
function onStripWheel(event: WheelEvent<HTMLDivElement>) {
  if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) event.currentTarget.scrollLeft += event.deltaY;
}

/**
 * Chapter Select (PRD §5.4): the Prologue and three chapters on one scroll of Vitrea, linked by a
 * candle path that lights up as chapters complete. Works with no save: a new game's view.
 */
export function ChapterSelect() {
  const saved = useStore((s) => s.progress.current);
  const progress = useMemo(() => saved ?? newProgress(), [saved]);
  useEscapeKey(() => goTo('menu'));

  // Focus lands on the chapter Continue would resume, or else the first one that can be played.
  const focusId =
    CHAPTERS.find((c) => c.id === progress.currentChapter && chapterStatus(progress, c.id) !== 'completed')?.id ??
    CHAPTERS.find((c) => chapterStatus(progress, c.id) !== 'locked' && chapterStatus(progress, c.id) !== 'completed')?.id ??
    'prologue';

  return (
    <div className={styles.screen}>
      <header className={styles.header}>
        <PixelButton variant="glass" size="sm" onClick={() => goTo('menu')}>
          Back
        </PixelButton>
        <h1 className={styles.title}>Chapter select</h1>
        <PixelButton variant="glass" size="sm" aria-label="World map" onClick={() => goTo('worldMap')}>
          Map
        </PixelButton>
        <LetterSealStrip opened={progress.letterSealsOpened} />
      </header>

      <div className={styles.strip} onKeyDown={onStripKeyDown} onWheel={onStripWheel}>
        {CHAPTERS.map((chapter, i) => {
          const previous = CHAPTERS[i - 1];
          const lit = previous ? chapterStatus(progress, previous.id) === 'completed' : false;
          return (
            <Fragment key={chapter.id}>
              {previous && (
                <span className={styles.path} data-lit={lit || undefined} aria-hidden="true">
                  <span className={styles.flame} />
                </span>
              )}
              <ChapterCard
                chapter={chapter}
                status={chapterStatus(progress, chapter.id)}
                progress={requiredCount(progress, chapter.id)}
                sealGranted={chapter.letterSeal ? progress.letterSealsOpened.includes(chapter.letterSeal.index) : false}
                previous={previous}
                autoFocus={chapter.id === focusId}
                onPlay={() => playChapter(chapter.id)}
              />
            </Fragment>
          );
        })}
      </div>
    </div>
  );
}
