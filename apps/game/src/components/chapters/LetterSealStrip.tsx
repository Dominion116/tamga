import type { WaxSealState } from './WaxSeal';
import { WaxSeal } from './WaxSeal';
import styles from './LetterSealStrip.module.css';

const NUMERALS = ['I', 'II', 'III', 'IV', 'V'] as const;

interface LetterSealStripProps {
  /** Seal indices (1–5) granted so far. */
  opened: readonly number[];
  /** A seal to show cracking open (the Chapter Complete letter beat). */
  cracking?: number;
  onCracked?: () => void;
  /** Print the numeral under each seal. */
  numerals?: boolean;
}

/** The five seals on Tamsin's letter, I to V (PRD §5.4, story bible §6). */
export function LetterSealStrip({ opened, cracking, onCracked, numerals = false }: LetterSealStripProps) {
  return (
    <ol className={styles.strip} aria-label={`Tamsin’s letter: ${opened.length} of 5 seals granted`}>
      {NUMERALS.map((numeral, i) => {
        const index = i + 1;
        const state: WaxSealState = index === cracking ? 'cracking' : opened.includes(index) ? 'pressed' : 'blank';
        return (
          <li key={numeral} className={styles.item}>
            <WaxSeal state={state} label={`Seal ${numeral}`} onCracked={index === cracking ? onCracked : undefined} />
            {numerals && (
              <span className={styles.numeral} aria-hidden="true">
                {numeral}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
