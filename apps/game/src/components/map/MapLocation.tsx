import type { CSSProperties } from 'react';
import { Glyph } from '../ui';
import type { Marker } from '../../state/map';
import styles from './MapLocation.module.css';

interface MapLocationProps {
  marker: Marker;
  zoom: number;
  selected: boolean;
  /** "Chapter III" when the place belongs to another chapter than the one being played. */
  chapterLabel?: string;
  /** This is where the next step is: a gold arrow bobs above it and its name stays shown. */
  next?: boolean;
  onSelect: () => void;
}

const STATE_TEXT = { hidden: '', locked: ', locked', available: '', current: ', Wren is here' } as const;

/**
 * One place on the World Map (PRD §5.5). States never rely on colour alone (§5.16): locked is
 * frosted with a lock, available is a candle pin, current is Wren's portrait pin. Badges: a wax drop
 * where objectives wait, a brass tamga where a sealed game is played. Hidden places are not drawn.
 */
export function MapLocation({ marker, zoom, selected, chapterLabel, next, onSelect }: MapLocationProps) {
  const { location, state, hasObjective, hasSealedGame } = marker;
  const x = location.mapPos.x * zoom;
  const y = location.mapPos.y * zoom;
  const current = state === 'current';
  // The pin's point sits on the place: a 9×9 box centred on it, or Wren's taller pin above it.
  const style = {
    left: `calc(${x - 4} * var(--px))`,
    top: `calc(${current ? y - 10 : y - 4} * var(--px))`,
    // Neighbouring pins are 17 map pixels apart at the closest, so only 2× has room for a full 44 px.
    '--hit': zoom === 2 ? '44px' : '34px',
  } as CSSProperties;
  const name = chapterLabel ? `${chapterLabel}: ${location.name}` : location.name;
  const label =
    name +
    STATE_TEXT[state] +
    (hasObjective ? ', goal here' : '') +
    (hasSealedGame ? ', game here' : '') +
    (next ? ', your next step' : '');

  return (
    <button
      type="button"
      className={styles.marker}
      data-state={state}
      data-selected={selected || undefined}
      data-next={next || undefined}
      style={style}
      aria-label={label}
      aria-pressed={selected}
      onClick={onSelect}
    >
      {next && <span className={styles.arrow} aria-hidden="true" />}
      <span className={styles.pin}>
        <Glyph name={current ? 'wren' : state === 'locked' ? 'lock' : 'pin'} />
      </span>
      {hasObjective && (
        <span className={styles.drop}>
          <Glyph name="drop" />
        </span>
      )}
      {hasSealedGame && (
        <span className={styles.tamga}>
          <Glyph name="tamgaSmall" />
        </span>
      )}
      <span className={styles.name} aria-hidden="true">
        {location.name}
      </span>
    </button>
  );
}
