import { useEffect, useRef } from 'react';
import { NPC_NAMES } from '@tamga/content';
import type { OverlayProps } from '../app/OverlayStack';
import { Modal, PixelButton } from '../components/ui';
import { useStore } from '../state/store';
import styles from './Satchel.module.css';

/** The dialogue history (PRD §5.7), opened with H: the last lines spoken, newest at the bottom. */
export function DialogueHistory({ onClose }: OverlayProps) {
  const log = useStore((s) => s.session.log);
  const endRef = useRef<HTMLLIElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  // In braces on purpose: Chrome's scrollIntoView now returns a promise, and an effect that returns
  // one is taken for cleanup code, which crashes the page when this window closes.
  useEffect(() => {
    void endRef.current?.scrollIntoView({ block: 'end' });
  }, []);

  return (
    <Modal
      open
      onClose={onClose}
      title="What was said"
      width={260}
      initialFocusRef={closeRef}
      footer={
        <PixelButton ref={closeRef} variant="candle" size="sm" onClick={onClose}>
          Back
        </PixelButton>
      }
    >
      {log.length === 0 ? (
        <p className={styles.empty}>Nothing has been said yet.</p>
      ) : (
        <ol className={styles.history} tabIndex={0} aria-label="Lines, oldest first">
          {log.map((line, i) => (
            <li key={i} ref={i === log.length - 1 ? endRef : undefined} data-narrator={line.speaker === 'narrator' || undefined}>
              {line.speaker !== 'narrator' && <span className={styles.who}>{NPC_NAMES[line.speaker]}</span>}
              {line.text}
            </li>
          ))}
        </ol>
      )}
    </Modal>
  );
}
