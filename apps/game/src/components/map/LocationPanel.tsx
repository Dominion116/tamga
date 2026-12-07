import { chapterFor, chapterNumeral, GAME_NAMES, objectiveFor, WARD_NAMES } from '@tamga/content';
import { ChapterArt } from '../../art/ChapterArt';
import type { Marker } from '../../state/map';
import type { Progress } from '../../state/progress';
import { Glyph, PixelButton, PixelPanel } from '../ui';
import styles from './LocationPanel.module.css';

interface LocationPanelProps {
  marker: Marker;
  progress: Progress;
  /** Why Travel is refused, or null when Wren may go. */
  block: string | null;
  onTravel: () => void;
  onEnter: () => void;
  onClose: () => void;
}

/** A stable art variation per place, so each thumbnail differs from its chapter's card. */
function seedOf(id: string): number {
  let h = 7;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/**
 * The selected place (PRD §5.5): a side panel, or a bottom sheet on touch screens. Art thumbnail,
 * name, ward, the objectives here, collectibles found, and Travel (or Go in, where Wren stands).
 */
export function LocationPanel({ marker, progress, block, onTravel, onEnter, onClose }: LocationPanelProps) {
  const { location, state } = marker;
  const chapter = chapterFor(location.chapter);
  const numeral = chapterNumeral(chapter);
  const locked = state === 'locked';
  const objectives = location.objectives.flatMap((id) => objectiveFor(id) ?? []);
  const found = location.collectibles.filter((id) => progress.collectedItems.includes(id)).length;

  return (
    <PixelPanel
      variant="parchment"
      title={location.name}
      className={styles.panel}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          onClose();
        }
      }}
    >
      <ChapterArt chapter={chapter} ward={location.ward} seed={seedOf(location.id)} frosted={locked} className={styles.art} />
      <p className={styles.meta}>
        {WARD_NAMES[location.ward]} · {numeral ? `Chapter ${numeral}` : 'Prologue'}
      </p>
      <p className={styles.blurb}>{locked ? `Through the frost: ${chapter.title}.` : location.blurb}</p>

      {!locked && objectives.length > 0 && (
        <ul className={styles.objectives} aria-label="Objectives here">
          {objectives.map((o) => {
            const done = progress.completedObjectives.includes(o.id);
            return (
              <li key={o.id} data-done={done || undefined}>
                <span className={styles.tick}>{done ? <Glyph name="check" title="Done" /> : <Glyph name="drop" />}</span>
                {o.title}
              </li>
            );
          })}
        </ul>
      )}
      {!locked && location.sealedGame && (
        <p className={styles.game}>
          <Glyph name="tamgaSmall" /> Sealed game: {GAME_NAMES[location.sealedGame]}
        </p>
      )}
      {!locked && location.collectibles.length > 0 && (
        <p className={styles.meta}>
          Found here: {found} / {location.collectibles.length}
        </p>
      )}
      {block && state !== 'current' && <p className={styles.block}>{block}</p>}

      <div className={styles.actions}>
        {state === 'current' ? (
          <PixelButton variant="candle" size="sm" autoFocus onClick={onEnter}>
            Go in
          </PixelButton>
        ) : (
          <PixelButton variant="candle" size="sm" autoFocus disabled={block !== null} onClick={onTravel}>
            Travel
          </PixelButton>
        )}
        <PixelButton variant="glass" size="sm" onClick={onClose}>
          Close
        </PixelButton>
      </div>
    </PixelPanel>
  );
}
