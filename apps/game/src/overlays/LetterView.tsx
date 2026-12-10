import { useRef, useState } from 'react';
import { CHAPTERS } from '@tamga/content';
import type { OverlayProps } from '../app/OverlayStack';
import { WaxSeal } from '../components/chapters/WaxSeal';
import { Modal, PixelButton } from '../components/ui';
import { NotGranted, STAGE_WORDS } from '../sealed/engine';
import { askLastSeal } from '../sealed/letter';
import { useStore } from '../state/store';
import { notePeeked } from '../state/storyActions';
import styles from './Satchel.module.css';

const NUMERALS = ['I', 'II', 'III', 'IV', 'V'] as const;
const NONE: readonly number[] = [];
const NO_OBJECTIVES: readonly string[] = [];

/**
 * Tamsin's letter (PRD §5.8, story bible §6): five seals of oxblood wax. A seal opened for Wren
 * shows its fragment; the others stay shut. The fifth is not hers to open, ever: it only says who
 * the letter is for.
 */
export function LetterView({ onClose }: OverlayProps) {
  const opened = useStore((s) => s.progress.current?.letterSealsOpened ?? NONE);
  const closeRef = useRef<HTMLButtonElement>(null);
  const chapter = useStore((s) => s.progress.current?.currentChapter);
  const done = useStore((s) => s.progress.current?.completedObjectives ?? NO_OBJECTIVES);
  const [asking, setAsking] = useState<'idle' | 'asking' | 'refused'>('idle');
  // Chapter V, four seals open, the letter not yet delivered: the game offers the choice.
  const canTry = chapter === 'ch5' && [1, 2, 3, 4].every((n) => opened.includes(n)) && !done.includes('ch5-last-seal');

  const tryLast = async () => {
    setAsking('asking');
    notePeeked();
    try {
      await askLastSeal();
    } catch (error) {
      if (!(error instanceof NotGranted)) throw error;
    }
    setAsking('refused');
  };
  const seals = CHAPTERS.flatMap((c) => (c.letterSeal ? [{ ...c.letterSeal, chapter: c.title }] : [])).sort((a, b) => a.index - b.index);

  return (
    <Modal
      open
      onClose={onClose}
      title="Tamsin’s letter"
      width={260}
      initialFocusRef={closeRef}
      footer={
        <PixelButton ref={closeRef} variant="candle" size="sm" onClick={onClose}>
          Close the letter
        </PixelButton>
      }
    >
      <div className={styles.letter} tabIndex={0} aria-label="The letter">
        <p className={styles.address}>To Governor Orrin Vale. Deliver it on Midwinter’s Eve.</p>
        <ol className={styles.seals}>
          {seals.map((seal) => {
            const open = opened.includes(seal.index) && seal.fragment !== null;
            const numeral = NUMERALS[seal.index - 1] ?? String(seal.index);
            return (
              <li key={seal.index} className={styles.sealRow} data-open={open || undefined}>
                <WaxSeal state={open ? 'pressed' : 'blank'} label={`Seal ${numeral}`} />
                <div className={styles.sealText}>
                  <span className={styles.who}>Seal {numeral}</span>
                  {open ? (
                    <blockquote className={styles.fragment}>{seal.fragment}</blockquote>
                  ) : seal.fragment === null ? (
                    <>
                      <p className={styles.shut}>This part is only for Orrin.</p>
                      {asking === 'asking' && <p className={styles.shut}>{STAGE_WORDS.unsealing}</p>}
                      {asking === 'refused' && (
                        <p className={styles.refused} role="status">
                          This seal is not addressed to you.
                          <span className={styles.who}>Ledger: “It only opens for Orrin.”</span>
                        </p>
                      )}
                      {canTry && asking === 'idle' && (
                        <PixelButton variant="glass" size="sm" onClick={() => void tryLast()}>
                          Try to open the last seal
                        </PixelButton>
                      )}
                    </>
                  ) : (
                    <p className={styles.shut}>Still sealed. One of Tamsin’s friends can open it.</p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </Modal>
  );
}
