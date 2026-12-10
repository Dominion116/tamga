import { useState } from 'react';
import { CHAPTERS, chapterFor, chapterNumeral, NPC_NAMES } from '@tamga/content';
import { ChapterArt } from '../art/ChapterArt';
import { useEscapeKey } from '../app/useEscapeKey';
import { LetterSealStrip } from '../components/chapters/LetterSealStrip';
import { PixelButton, PixelPanel, toast } from '../components/ui';
import { goTo, startNextChapter } from '../state/actions';
import type { Progress } from '../state/progress';
import { collectibleCount, objectiveCount, resultsFor } from '../state/progress';
import { useStore } from '../state/store';
import { downloadBlob, renderProofImage, shortHash } from './complete/proofImage';
import styles from './ChapterComplete.module.css';

const ETHERSCAN = 'https://sepolia.etherscan.io/tx/';

export function formatPlayTime(ms: number): string {
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 1) return 'under a minute';
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

/**
 * Chapter Complete (PRD §5.13). First the letter beat: the chapter's seal on Tamsin's letter cracks
 * and its fragment appears. Then the summary, the tallies and the Proof Card.
 */
export function ChapterComplete() {
  const progress = useStore((s) => s.progress.current);
  const completed = useStore((s) => s.session.completedChapter);
  const chapter = chapterFor(completed ?? progress?.currentChapter ?? 'prologue');
  const [phase, setPhase] = useState<'letter' | 'summary'>(chapter.letterSeal ? 'letter' : 'summary');
  useEscapeKey(() => goTo('chapterSelect'));

  if (!progress) {
    return (
      <div className={styles.screen}>
        <PixelButton variant="candle" size="sm" autoFocus onClick={() => goTo('chapterSelect')}>
          Return to chapter select
        </PixelButton>
      </div>
    );
  }
  return phase === 'letter' ? (
    <LetterBeat progress={progress} chapterId={chapter.id} onDone={() => setPhase('summary')} />
  ) : (
    <Summary progress={progress} chapterId={chapter.id} />
  );
}

function LetterBeat({ progress, chapterId, onDone }: { progress: Progress; chapterId: Progress['currentChapter']; onDone: () => void }) {
  const chapter = chapterFor(chapterId);
  const seal = chapter.letterSeal;
  const [cracked, setCracked] = useState(false);
  if (!seal) return null;
  const numeral = chapterNumeral(chapter);

  return (
    <div className={styles.letterWrap}>
      <PixelPanel variant="parchment" title="Tamsin’s letter" className={styles.letter}>
        <div className={styles.letterBody}>
          <LetterSealStrip opened={progress.letterSealsOpened} cracking={cracked ? undefined : seal.index} onCracked={() => setCracked(true)} numerals />
          {!cracked ? (
            <p className={styles.waiting}>
              {NPC_NAMES[seal.grantedBy]} is opening seal {numeral}…
            </p>
          ) : seal.fragment ? (
            <blockquote className={styles.fragment} aria-live="polite">
              {seal.fragment}
            </blockquote>
          ) : (
            <div className={styles.fragment} aria-live="polite">
              <p>This part is only for {NPC_NAMES[seal.grantedBy]}. It doesn’t open for anyone else.</p>
              <p>He reads it alone. “She kept the dice,” he says.</p>
            </div>
          )}
          <PixelButton variant="candle" size="sm" autoFocus onClick={onDone}>
            {cracked ? 'Continue' : 'Skip'}
          </PixelButton>
        </div>
      </PixelPanel>
    </div>
  );
}

function Summary({ progress, chapterId }: { progress: Progress; chapterId: Progress['currentChapter'] }) {
  const chapter = chapterFor(chapterId);
  const numeral = chapterNumeral(chapter);
  const heading = numeral ? `Chapter ${numeral} — Complete` : 'Prologue — Complete';
  const objectives = objectiveCount(progress, chapter.id);
  const collectibles = collectibleCount(progress, chapter.id);
  const results = resultsFor(progress, chapter.id);
  const reveals = results.flatMap((r) => r.reveals.map((rev) => ({ ...rev, mock: r.mock === true })));
  // The next chapter in order; the Prologue leads to Chapter I.
  const next = CHAPTERS[chapter.number + 1];
  const nextOpen = next ? progress.unlockedChapters.includes(next.id) : false;
  const [saving, setSaving] = useState(false);

  const copy = async () => {
    const lines = reveals.map((r) => `${r.label}: ${r.mock ? `${r.txHash} (mock)` : ETHERSCAN + r.txHash}`);
    try {
      await navigator.clipboard.writeText([`Tamga · ${heading}: ${chapter.title}`, ...lines].join('\n'));
      toast.show({ tone: 'success', title: 'Proof links copied' });
    } catch {
      toast.show({ tone: 'danger', title: 'The links could not be copied', body: 'Your browser did not allow it. Save the image instead.' });
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      const blob = await renderProofImage({
        heading,
        title: chapter.title,
        results,
        sealsOpened: progress.letterSealsOpened,
        site: window.location.host,
      });
      downloadBlob(blob, `tamga-${chapter.id}-proof.png`);
    } catch {
      toast.show({ tone: 'danger', title: 'The image could not be made' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={styles.screen}>
      <header className={styles.header}>
        <h1 className={styles.heading}>{heading}</h1>
        <p className={styles.title}>{chapter.title}</p>
      </header>

      <div className={styles.top}>
        <div className={styles.art}>
          <ChapterArt chapter={chapter} />
        </div>
        <p className={styles.summary}>{chapter.summary}</p>
      </div>

      <div className={styles.bottom}>
        <dl className={styles.stats}>
          <div>
            <dt>Goals</dt>
            <dd>
              {objectives.done} / {objectives.total}
            </dd>
          </div>
          <div>
            <dt>Collectibles</dt>
            <dd>{collectibles.total ? `${collectibles.done} / ${collectibles.total}` : 'none here'}</dd>
          </div>
          <div>
            <dt>Time played</dt>
            <dd>{formatPlayTime(progress.playTimeMs[chapter.id] ?? 0)}</dd>
          </div>
        </dl>

        <PixelPanel variant="brass" title="Proof card" className={styles.proof}>
          {reveals.length === 0 ? (
            <p className={styles.empty}>There was no game in this chapter, so there is nothing to prove.</p>
          ) : (
            <ul className={styles.reveals}>
              {reveals.map((r) => (
                <li key={r.txHash}>
                  <span>{r.label}</span>
                  {r.mock ? (
                    <span className={styles.hash}>{shortHash(r.txHash)} · mock</span>
                  ) : (
                    <a className={styles.hash} href={ETHERSCAN + r.txHash} target="_blank" rel="noreferrer">
                      {shortHash(r.txHash)}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          )}
          <div className={styles.proofActions}>
            <PixelButton variant="glass" size="sm" disabled={reveals.length === 0} onClick={() => void copy()}>
              Copy
            </PixelButton>
            <PixelButton variant="glass" size="sm" disabled={saving} onClick={() => void save()}>
              Save image
            </PixelButton>
          </div>
        </PixelPanel>
      </div>

      <footer className={styles.footer}>
        <PixelButton variant="glass" size="sm" onClick={() => goTo('chapterSelect')}>
          Return to chapter select
        </PixelButton>
        {next && nextOpen ? (
          <PixelButton variant="candle" size="sm" autoFocus onClick={() => startNextChapter(next.id)}>
            Next chapter
          </PixelButton>
        ) : !next ? (
          <PixelButton variant="candle" size="sm" autoFocus onClick={() => goTo('ending')}>
            See the ending
          </PixelButton>
        ) : null}
      </footer>
    </div>
  );
}
