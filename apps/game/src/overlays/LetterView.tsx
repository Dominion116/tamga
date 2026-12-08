import { useRef } from 'react';
import { CHAPTERS } from '@tamga/content';
import type { OverlayProps } from '../app/OverlayStack';
import { WaxSeal } from '../components/chapters/WaxSeal';
import { Modal, PixelButton } from '../components/ui';
import { useStore } from '../state/store';
import styles from './Satchel.module.css';

const NUMERALS = ['I', 'II', 'III', 'IV', 'V'] as const;
const NONE: readonly number[] = [];

/**
 * Tamsin's letter (PRD §5.8, story bible §6): five seals of oxblood wax. A seal opened for Wren
 * shows its fragment; the others stay shut. The fifth is not hers to open, ever: it only says who
 * the letter is for.
 */
export function LetterView({ onClose }: OverlayProps) {
  const opened = useStore((s) => s.progress.current?.letterSealsOpened ?? NONE);
  const closeRef = useRef<HTMLButtonElement>(null);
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
          Fold it away
        </PixelButton>
      }
    >
      <div className={styles.letter} tabIndex={0} aria-label="The letter">
        <p className={styles.address}>Addressed to Orrin Vale.</p>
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
                    <p className={styles.shut}>Not yours to open. It is for him.</p>
                  ) : (
                    <p className={styles.shut}>Sealed.</p>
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
