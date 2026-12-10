import { useState } from 'react';
import { CODEX, codexFor } from '@tamga/content';
import type { OverlayProps } from '../app/OverlayStack';
import { CharacterPortrait } from '../components/dialogue/CharacterPortrait';
import { Modal } from '../components/ui';
import { useStore } from '../state/store';
import styles from './Satchel.module.css';

const NONE: readonly string[] = [];

/**
 * Ledger's Codex (PRD §5.12): the Noted pages found so far, in the order he noted them. Each page
 * is in his voice; the footnote under it names the real idea.
 */
export function Codex({ onClose }: OverlayProps) {
  const noted = useStore((s) => s.progress.current?.codexPages ?? NONE);
  const [selected, setSelected] = useState<string | null>(null);
  const pages = noted.flatMap((id) => {
    const page = codexFor(id);
    return page ? [page] : [];
  });
  const page = pages.find((p) => p.id === selected) ?? pages[pages.length - 1];

  return (
    <Modal open onClose={onClose} title={`Ledger’s notes · ${pages.length} of ${CODEX.length}`} width={290}>
      {pages.length === 0 ? (
        <div className={styles.codexEmpty}>
          <CharacterPortrait npc="ledger" expression="stern" />
          <p className={styles.text}>No notes yet. Ledger explains new ideas here as you find them.</p>
        </div>
      ) : (
        <div className={styles.codex}>
          <ol className={styles.pageList} aria-label="Pages">
            {pages.map((p) => (
              <li key={p.id}>
                <button type="button" className={styles.pageLink} aria-current={p.id === page?.id || undefined} onClick={() => setSelected(p.id)}>
                  {p.title}
                </button>
              </li>
            ))}
          </ol>
          {page && (
            <article className={styles.page} tabIndex={0} aria-labelledby={`codex-${page.id}`}>
              <h3 id={`codex-${page.id}`} className={styles.pageTitle}>
                {page.title}
              </h3>
              <p className={styles.text}>{page.body}</p>
              <p className={styles.footnote}>
                <span className={styles.who}>How it really works</span>
                {page.footnote}
              </p>
            </article>
          )}
        </div>
      )}
    </Modal>
  );
}
