import type { CSSProperties } from 'react';

/**
 * Tiny pixel glyphs drawn from character maps ('#' = filled), rendered as crisp SVG rects so they
 * stay sharp at every integer scale. States never rely on colour alone (PRD §5.16): each state
 * colour is paired with one of these.
 */
const MAPS = {
  lock: ['..###..', '.#...#.', '.#...#.', '#######', '###.###', '###.###', '#######'],
  check: ['......#', '.....##', '#...##.', '##.##..', '.###...', '..#....'],
  cross: ['#....#', '##..##', '.####.', '..##..', '.####.', '##..##', '#....#'],
  bang: ['##', '##', '##', '##', '..', '##'],
  info: ['##', '..', '##', '##', '##', '##'],
  up: ['...#...', '..###..', '.#####.', '#######', '..###..', '..###..'],
  down: ['..###..', '..###..', '#######', '.#####.', '..###..', '...#...'],
  left: ['...#..', '..##..', '.#####', '######', '.#####', '..##..', '...#..'],
  right: ['..#...', '..##..', '#####.', '######', '#####.', '..##..', '..#...'],
  // HUD (PRD §5.6): a Nerve pip full and spent (shape, not only colour, tells them apart), the lamp,
  // the touch interact hand, and the phone on the rotate card.
  pip: ['..#..', '.###.', '.###.', '#####', '#####', '.###.'],
  pipEmpty: ['..#..', '.#.#.', '.#.#.', '#...#', '#...#', '.###.'],
  lamp: ['...#...', '..###..', '.#####.', '#######', '#.....#', '#######', '.#####.'],
  hand: ['.#.#.#.', '.#.#.#.', '.#####.', '#######', '.######', '..#####', '..####.'],
  phone: ['#######', '#.....#', '#.....#', '#.....#', '#.....#', '#.....#', '#.....#', '#.....#', '#.....#', '#..#..#', '#######'],
  // The motion button: two bars, or a wedge.
  pause: ['##.##', '##.##', '##.##', '##.##', '##.##', '##.##', '##.##'],
  play: ['#....', '###..', '####.', '#####', '####.', '###..', '#....'],
  // World Map markers (PRD §5.5).
  pin: ['...#...', '..###..', '.#####.', '###.###', '.#####.', '..###..', '...#...'],
  // Wren's portrait pin: a hooded face, pointing down at where she stands.
  wren: [
    '..#####..',
    '.#######.',
    '##.....##',
    '#..#.#..#',
    '#.......#',
    '#..###..#',
    '##.....##',
    '.#######.',
    '..#####..',
    '...###...',
    '....#....',
  ],
  drop: ['..#..', '.###.', '#####', '#####', '#####', '.###.'],
  tamgaSmall: ['.#####.', '#..#..#', '#.#.#.#', '#..#..#', '#..#..#', '#.###.#', '.#####.'],
  // The courier on the travel wipe: two walking frames.
  courierA: ['..##...', '..##...', '...#...', '.####..', '#.###..', '..###.#', '..#.#..', '.#...#.', '#.....#'],
  courierB: ['..##...', '..##...', '...#...', '.####..', '.####..', '..####.', '..##...', '..#.#..', '..#.#..'],
  // The tamga mark: a seal ring around a forked staff. Placeholder until the drawn 16×16 mark (PRD §13).
  tamga: [
    '....#####....',
    '..##.....##..',
    '.#..#...#..#.',
    '.#..#...#..#.',
    '#...#...#...#',
    '#....#.#....#',
    '#.....#.....#',
    '#.....#.....#',
    '#.....#.....#',
    '.#....#....#.',
    '.#...###...#.',
    '..##.....##..',
    '....#####....',
  ],
} as const satisfies Record<string, readonly string[]>;

export type GlyphName = keyof typeof MAPS;

interface Run {
  x: number;
  y: number;
  w: number;
}

function runs(map: readonly string[]): Run[] {
  const out: Run[] = [];
  map.forEach((row, y) => {
    let start = -1;
    for (let x = 0; x <= row.length; x++) {
      const on = row[x] === '#';
      if (on && start < 0) start = x;
      if (!on && start >= 0) {
        out.push({ x: start, y, w: x - start });
        start = -1;
      }
    }
  });
  return out;
}

const RUNS = Object.fromEntries(
  Object.entries(MAPS).map(([name, map]) => [name, runs(map)]),
) as Record<GlyphName, Run[]>;

interface GlyphProps {
  name: GlyphName;
  /** Accessible name. Without one the glyph is decorative and hidden from assistive tech. */
  title?: string;
  className?: string;
  /** Whole-number size multiplier: 2 draws each glyph pixel as 2×2 art pixels. */
  scale?: number;
}

export function Glyph({ name, title, className, scale = 1 }: GlyphProps) {
  const map = MAPS[name];
  const w = map[0]?.length ?? 0;
  const h = map.length;
  const style: CSSProperties = { width: `calc(${w * scale} * var(--px))`, height: `calc(${h * scale} * var(--px))` };
  return (
    <svg
      className={className}
      style={{ ...style, flex: 'none', display: 'inline-block' }}
      viewBox={`0 0 ${w} ${h}`}
      shapeRendering="crispEdges"
      fill="currentColor"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {RUNS[name].map((r) => (
        <rect key={`${r.x}-${r.y}`} x={r.x} y={r.y} width={r.w} height={1} />
      ))}
    </svg>
  );
}

/** The raw pixel rows of a glyph ('#' = filled), for drawing it elsewhere (e.g. on a canvas). */
export function glyphRows(name: GlyphName): readonly string[] {
  return MAPS[name];
}
