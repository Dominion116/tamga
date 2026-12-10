import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../../app/motion';
import { PixelButton } from '../../components/ui';
import type { RevealResult } from '../engine';
import { TxLink } from './TxLink';
import styles from './kit.module.css';

type Step = 'bell' | 'crack' | 'value' | 'stamp';
const STEPS: readonly Step[] = ['bell', 'crack', 'value', 'stamp'];
/** How long each step holds before the next, in ms. The crack plays six frames in its 600. */
const HOLD: Record<Step, number> = { bell: 700, crack: 600, value: 800, stamp: 0 };

interface UnsealCeremonyProps {
  reveal: RevealResult;
  /** The Continue button at the end; leave it out to show the ceremony without one. */
  onDone?: () => void;
  doneLabel?: string;
}

/**
 * A public reveal in four steps (PRD §5.11): the bell rings, the wax cracks in six frames, the
 * value appears, and Ledger stamps it VERIFIED, with the transaction that proves it. Reduced
 * motion goes straight to the stamp.
 */
export function UnsealCeremony({ reveal, onDone, doneLabel = 'Continue' }: UnsealCeremonyProps) {
  const reduced = useReducedMotion();
  const [step, setStep] = useState<Step>(reduced ? 'stamp' : 'bell');
  const doneRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (step === 'stamp') {
      doneRef.current?.focus();
      return;
    }
    const timer = setTimeout(() => setStep(STEPS[STEPS.indexOf(step) + 1] ?? 'stamp'), HOLD[step]);
    return () => clearTimeout(timer);
  }, [step]);

  const at = STEPS.indexOf(step);
  return (
    <div className={styles.ceremony} data-step={step} role="status" aria-live="polite">
      <p className={styles.ceremonyLabel}>{reveal.label}</p>
      <div className={styles.ceremonyStage}>
        {at === 0 && <span className={styles.bell}>Revealing the result…</span>}
        {at === 1 && <span className={styles.crackWax} aria-label="The wax cracks" />}
        {at >= 2 && <span className={styles.ceremonyValue}>{reveal.value}</span>}
      </div>
      {at >= 3 && (
        <div className={styles.stampRow}>
          <span className={styles.stamp}>VERIFIED</span>
          <span className={styles.note}>
            Ledger checked that nothing was changed. <TxLink tx={reveal.tx} />
          </span>
        </div>
      )}
      {at >= 3 && onDone && (
        <PixelButton ref={doneRef} variant="candle" size="sm" onClick={onDone}>
          {doneLabel}
        </PixelButton>
      )}
    </div>
  );
}
