import { useEffect, useMemo, useRef, useState } from 'react';
import { NPC_NAMES } from '@tamga/content';
import type { OverlayProps } from '../../app/OverlayStack';
import { useInputDevice } from '../../app/inputDevice';
import { useReducedMotion } from '../../app/motion';
import { openOverlay } from '../../state/actions';
import { newProgress } from '../../state/progress';
import { getState, useStore } from '../../state/store';
import { choiceOpen, conditionHint, paginate } from '../../state/story';
import { advance, nodeOf } from '../../state/storyActions';
import { Glyph } from '../ui';
import { CharacterPortrait } from './CharacterPortrait';
import styles from './DialogueBox.module.css';

/** Characters per second for each text-speed setting (PRD §5.10); instant shows the page at once. */
const CPS = { slow: 20, normal: 40 } as const;
/** About three lines of the box at the default text size. */
const PAGE_CHARS = 160;

/**
 * The dialogue box (PRD §5.7): the speaker's portrait (Wren's on the right, whoever she is talking
 * to on the left) and name on a brass tab, the line typed out,
 * ▼ when it is done, and the choices at the end of a line, greyed out with the reason when
 * their condition is not met. Enter, Space or E (A on a pad), or a click or tap anywhere, moves on:
 * the first press shows the whole line at once, however long, and the next goes to the next line.
 * 1–4 pick a choice; H opens the history.
 */
export function DialogueBox(_: OverlayProps) {
  const dialogue = useStore((s) => s.session.dialogue);
  const saved = useStore((s) => s.progress.current);
  const speed = useStore((s) => s.settings.text.speed);
  const textSize = useStore((s) => s.settings.text.size);
  const reduced = useReducedMotion();
  const device = useInputDevice();
  const node = dialogue ? nodeOf(dialogue) : undefined;
  const progress = saved ?? newProgress();

  const key = dialogue ? `${dialogue.scene ?? 'idle'}:${dialogue.node}` : '';
  const pages = useMemo(() => (node ? paginate(node.text, Math.round(PAGE_CHARS / textSize)) : []), [node, textSize]);
  const [pos, setPos] = useState({ key, page: 0 });
  // Set when a press skips ahead: the whole line, every page of it, is on screen at once.
  const [fullKey, setFullKey] = useState('');
  const full = fullKey === key;
  const page = full ? Math.max(0, pages.length - 1) : pos.key === key ? pos.page : 0;
  const text = full ? (node?.text ?? '') : (pages[page] ?? '');
  const lastPage = full || page >= pages.length - 1;

  // The typewriter. Its count belongs to one page of one node, so a new line never starts "done".
  const instant = speed === 'instant' || reduced || full;
  const pageId = `${key}#${page}`;
  const [typed, setTyped] = useState({ id: pageId, n: 0 });
  const shown = instant ? text.length : typed.id === pageId ? typed.n : 0;
  const done = shown >= text.length;
  useEffect(() => {
    if (instant) return;
    const start = performance.now();
    const cps = CPS[speed === 'slow' ? 'slow' : 'normal'];
    const timer = setInterval(() => {
      const n = Math.min(text.length, Math.floor(((performance.now() - start) / 1000) * cps));
      setTyped({ id: pageId, n });
      if (n >= text.length) clearInterval(timer);
    }, 30);
    return () => clearInterval(timer);
  }, [pageId, text, instant, speed]);

  const choices = node?.choices ?? [];
  const showChoices = lastPage && done && choices.length > 0;

  const press = () => {
    if (!done) setFullKey(key);
    else if (!lastPage) setPos({ key, page: page + 1 });
    else if (choices.length === 0) advance();
  };
  const pressRef = useRef(press);
  pressRef.current = press;

  const choose = (i: number) => {
    const choice = choices[i];
    if (showChoices && choice && choiceOpen(getState().progress.current ?? newProgress(), choice)) advance(i);
  };
  const chooseRef = useRef(choose);
  chooseRef.current = choose;

  const boxRef = useRef<HTMLDivElement>(null);

  // Keys, while the dialogue is the top overlay (the history may sit over it).
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const overlays = getState().session.overlays;
      if (overlays[overlays.length - 1] !== 'dialogue' || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const k = event.key;
      // A focused choice, or the history button, answers Enter and Space itself.
      const onButton = document.activeElement instanceof HTMLButtonElement && boxRef.current?.contains(document.activeElement);
      if ((k === 'Enter' || k === ' ') && onButton) return;
      if (k === 'Enter' || k === ' ' || k.toLowerCase() === 'e') {
        event.preventDefault();
        pressRef.current();
      } else if (/^[1-4]$/.test(k)) {
        event.preventDefault();
        chooseRef.current(Number(k) - 1);
      } else if (k.toLowerCase() === 'h') {
        event.preventDefault();
        openOverlay('history');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Focus: the box itself (so a pad's A or a tap moves on), then the first open choice.
  const choicesRef = useRef<HTMLOListElement>(null);
  useEffect(() => {
    if (showChoices) choicesRef.current?.querySelector<HTMLButtonElement>('button:not([aria-disabled="true"])')?.focus();
    else boxRef.current?.focus({ preventScroll: true });
  }, [showChoices, key]);

  if (!dialogue || !node) return null;
  const speaker = node.speaker;
  const narrator = speaker === 'narrator';

  return (
    <>
      {/* Any click or tap on the screen moves on, not only one on the box. */}
      <div className={styles.catcher} onClick={() => pressRef.current()} aria-hidden="true" />
      <div className={styles.anchor}>
      {!narrator && (
        <p className={styles.name} data-side={speaker === 'wren' ? 'right' : 'left'}>
          {NPC_NAMES[speaker]}
        </p>
      )}
      <div
        ref={boxRef}
        className={styles.box}
        data-narrator={narrator || undefined}
        data-side={speaker === 'wren' ? 'right' : 'left'}
        role="dialog"
        aria-label={narrator ? 'Story' : `${NPC_NAMES[speaker]} speaks`}
        tabIndex={0}
        onClick={(e) => {
          if (!(e.target instanceof HTMLElement && e.target.closest('button'))) press();
        }}
      >
        {!narrator && (
          <div className={styles.portrait}>
            <CharacterPortrait npc={speaker} expression={node.portrait} />
          </div>
        )}
        <div className={styles.body}>
          {/* The typed text keeps its full size from the start (the rest is invisible), so lines never reflow. */}
          <p className={styles.text} aria-hidden="true">
            <span>{text.slice(0, shown)}</span>
            <span className={styles.ghost}>{text.slice(shown)}</span>
          </p>
          <p className={styles.sr} aria-live="polite">
            {text}
          </p>
          {showChoices && (
            <ol ref={choicesRef} className={styles.choices} aria-label="Choices">
              {choices.map((choice, i) => {
                const open = choiceOpen(progress, choice);
                return (
                  <li key={choice.label}>
                    <button
                      type="button"
                      data-choice={i}
                      className={styles.choice}
                      aria-disabled={!open || undefined}
                      onClick={() => choose(i)}
                    >
                      <span className={styles.number}>{i + 1}</span>
                      {choice.label}
                      {!open && choice.requires && (
                        <span className={styles.locked}>
                          <Glyph name="lock" /> {conditionHint(choice.requires)}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
          <p className={styles.footer}>
            <button type="button" className={styles.hint} onClick={() => openOverlay('history')}>
              {device === 'keyboard' ? 'H: history' : 'History'}
            </button>
            {done && !showChoices && (
              <span className={styles.more} aria-label={lastPage ? 'Continue' : 'More'}>
                <Glyph name="down" />
              </span>
            )}
          </p>
        </div>
      </div>
    </div>
    </>
  );
}
