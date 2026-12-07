import { useEffect } from 'react';
import { chapterFor, chapterNumeral, collectiblesFor, locationFor, objectivesFor } from '@tamga/content';
import { Glyph, KeyGlyph, PixelButton, PixelPanel } from '../components/ui';
import { goTo, openOverlay, recordPlayTime } from '../state/actions';
import { useStore } from '../state/store';
import styles from './GameplayStub.module.css';

/** Play time is banked this often, and when the screen is left. */
const BANK_MS = 15_000;

/**
 * Stands in for the gameplay viewport until Phase 5. It shows the chapter being played and its
 * objectives, counts play time, and points at the dev menu, which can complete the chapter.
 */
export function GameplayStub() {
  const progress = useStore((s) => s.progress.current);
  const id = progress?.currentChapter ?? 'prologue';
  const chapter = chapterFor(id);
  const numeral = chapterNumeral(chapter);
  const here = progress ? locationFor(progress.currentLocation) : undefined;

  useEffect(() => {
    // `since` is when the page last became visible; null while it is hidden, so a hidden tab
    // never counts as play.
    let since: number | null = document.visibilityState === 'visible' ? performance.now() : null;
    const bank = () => {
      const now = performance.now();
      if (since !== null) recordPlayTime(id, now - since);
      since = document.visibilityState === 'visible' ? now : null;
    };
    const timer = setInterval(bank, BANK_MS);
    document.addEventListener('visibilitychange', bank);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', bank);
      bank();
    };
  }, [id]);

  const done = new Set(progress?.completedObjectives ?? []);
  const found = collectiblesFor(id).filter((c) => progress?.collectedItems.includes(c.id)).length;
  const total = collectiblesFor(id).length;

  return (
    <div className={styles.wrap}>
      <PixelPanel variant="glass" title={`${numeral ? `Chapter ${numeral}` : 'Prologue'} · ${chapter.title}`} className={styles.panel}>
        <p className={styles.lede}>
          {chapter.nights}.{here ? ` Wren is at ${here.name}.` : ''} The streets of this chapter are still being
          built; they open in phase 5.
        </p>
        <ul className={styles.objectives} aria-label="Objectives">
          {objectivesFor(id).map((o) => (
            <li key={o.id} data-done={done.has(o.id) || undefined}>
              <span className={styles.tick}>{done.has(o.id) ? <Glyph name="check" title="Done" /> : null}</span>
              {o.title}
              {!o.required && <span className={styles.optional}> (optional)</span>}
            </li>
          ))}
        </ul>
        {total > 0 && (
          <p className={styles.lede}>
            Collectibles found: {found} / {total}
          </p>
        )}
        <div className={styles.actions}>
          <PixelButton variant="candle" size="sm" autoFocus onClick={() => goTo('worldMap')}>
            World Map
          </PixelButton>
          <PixelButton variant="glass" size="sm" onClick={() => goTo('chapterSelect')}>
            Chapter Select
          </PixelButton>
          <PixelButton variant="glass" size="sm" onClick={() => goTo('menu')}>
            Main menu
          </PixelButton>
          <PixelButton variant="glass" size="sm" onClick={() => openOverlay('devMenu')}>
            Dev menu
          </PixelButton>
          <span className={styles.hint}>
            or <KeyGlyph keyName="`" />
          </span>
        </div>
      </PixelPanel>
    </div>
  );
}
