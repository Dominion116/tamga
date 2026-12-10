import { useEffect, useState } from 'react';
import { CREDITS } from '@tamga/content';
import { useReducedMotion } from '../app/motion';
import { CharacterPortrait } from '../components/dialogue/CharacterPortrait';
import { MotionButton } from '../components/shell/MotionButton';
import { PixelButton } from '../components/ui';
import { goTo } from '../state/actions';
import { ACHIEVEMENTS } from '../state/progress';
import { useStore } from '../state/store';
import { VitreaBackdrop } from './menu/VitreaBackdrop';
import styles from './Ending.module.css';

const NONE: readonly (keyof typeof ACHIEVEMENTS)[] = [];

/** The morning, a beat at a time (story bible Chapter 5, Resolution). */
const BEATS = [
  'It is Midwinter morning.',
  'For the first time in eleven years, there are curtains in the windows of Vitrea.',
  'The Glass Law is gone. The city has a new rule:',
  'NOTHING PEEKED, EVERYTHING PROVEN',
  'Ledger looks out over the city, and closes his book.',
  '“Not noted.”',
] as const;
const BEAT_MS = 2200;

/**
 * The ending (PRD Phase 8): the city with every window curtained, the new motto, Ledger's last
 * line, any achievements, and the credits rolling under them.
 */
export function Ending() {
  const reduced = useReducedMotion();
  const [beat, setBeat] = useState(reduced ? BEATS.length : 0);
  const earned = useStore((s) => s.progress.current?.achievements ?? NONE);
  const done = beat >= BEATS.length;

  useEffect(() => {
    if (done) return;
    const timer = setTimeout(() => setBeat((b) => b + 1), BEAT_MS);
    return () => clearTimeout(timer);
  }, [beat, done]);

  return (
    <div className={styles.ending}>
      <VitreaBackdrop warmth={5} />
      <div className={styles.curtains} data-drawn={beat >= 2 || undefined} aria-hidden="true" />
      <h1 className="visually-hidden">The ending</h1>
      <div className={styles.text} aria-live="polite">
        {BEATS.slice(0, beat).map((line, i) =>
          i === 3 ? (
            <p key={line} className={styles.motto}>
              {line}
            </p>
          ) : i === 5 ? (
            <p key={line} className={styles.last}>
              <CharacterPortrait npc="ledger" size={32} />
              {line}
            </p>
          ) : (
            <p key={line} className={styles.line}>
              {line}
            </p>
          ),
        )}

        {done && (
          <>
            {earned.length > 0 && (
              <ul className={styles.achievements} aria-label="Achievements">
                {earned.map((id) => (
                  <li key={id} className={styles.achievement}>
                    <span className={styles.badge}>{ACHIEVEMENTS[id].hidden ? 'Hidden achievement' : 'Achievement'}</span>
                    <strong>{ACHIEVEMENTS[id].title}</strong>
                    <span>{ACHIEVEMENTS[id].body}</span>
                  </li>
                ))}
              </ul>
            )}
            <div className={styles.roll} aria-label="Credits">
              {CREDITS.map((section) => (
                <section key={section.title}>
                  <h2 className={styles.heading}>{section.title}</h2>
                  {section.entries.map((entry) => (
                    <p key={`${entry.role}-${entry.name}`} className={styles.credit}>
                      {entry.role} · {entry.name}
                    </p>
                  ))}
                </section>
              ))}
              <p className={styles.credit}>Thank you for playing.</p>
            </div>
            <div className={styles.actions}>
              <PixelButton variant="candle" size="sm" autoFocus onClick={() => goTo('chapterComplete')}>
                Your proof card
              </PixelButton>
              <PixelButton variant="glass" size="sm" onClick={() => goTo('credits')}>
                Full credits
              </PixelButton>
              <PixelButton variant="glass" size="sm" onClick={() => goTo('menu')}>
                Main menu
              </PixelButton>
            </div>
          </>
        )}
        {!done && (
          <PixelButton variant="glass" size="sm" className={styles.skip} onClick={() => setBeat(BEATS.length)}>
            Skip
          </PixelButton>
        )}
      </div>
      {/* Last, so it sits over the scrolling text. */}
      <MotionButton className={styles.motion} />
    </div>
  );
}
