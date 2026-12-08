import { useRef } from 'react';
import { NPC_NAMES } from '@tamga/content';
import type { OverlayProps } from '../app/OverlayStack';
import { CharacterPortrait } from '../components/dialogue/CharacterPortrait';
import { ItemIcon } from '../components/items/ItemIcon';
import { inspectable } from '../components/items/satchel';
import { Modal, PixelButton } from '../components/ui';
import { newProgress } from '../state/progress';
import { useStore } from '../state/store';
import { closeInspect } from '../state/storyActions';
import styles from './Satchel.module.css';

/** A close look at an item or a prop (PRD §5.8): large art, its name, and Ledger's note on it. */
export function ItemInspect(_: OverlayProps) {
  const target = useStore((s) => s.session.inspect);
  const saved = useStore((s) => s.progress.current);
  const entry = target ? inspectable(saved ?? newProgress(), target) : undefined;
  const closeRef = useRef<HTMLButtonElement>(null);

  return (
    <Modal
      open
      onClose={closeInspect}
      title={entry?.name ?? 'Nothing to see'}
      width={220}
      initialFocusRef={closeRef}
      footer={
        <PixelButton ref={closeRef} variant="candle" size="sm" onClick={closeInspect}>
          Done
        </PixelButton>
      }
    >
      {entry && (
        <div className={styles.inspect}>
          <span className={styles.inspectArt}>
            <ItemIcon name={entry.icon} size={64} />
          </span>
          <p className={styles.text}>{entry.description}</p>
          {entry.note && (
            <figure className={styles.ledger}>
              <CharacterPortrait npc="ledger" expression="neutral" />
              <figcaption>
                <span className={styles.who}>{NPC_NAMES.ledger}</span>
                {entry.note}
              </figcaption>
            </figure>
          )}
        </div>
      )}
    </Modal>
  );
}
