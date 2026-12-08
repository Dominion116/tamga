import type { ItemIcon as IconName } from '@tamga/content';

/*
 * The satchel's 16×16 item icons (PRD §5.8), drawn from character maps like Glyph but in several
 * palette colours, as crisp SVG rects. Original pixel art; each map is centred in the 16×16 box.
 */

const COLORS: Record<string, string> = {
  k: 'var(--ink-800)',
  e: 'var(--ink-700)',
  b: 'var(--candle-300)',
  B: 'var(--candle-200)',
  w: 'var(--candle-800)',
  W: 'var(--candle-700)',
  r: 'var(--candle-400)',
  c: 'var(--candle-500)',
  C: 'var(--candle-600)',
  g: 'var(--glass-400)',
  G: 'var(--glass-100)',
  p: 'var(--ink-100)',
  P: 'var(--ink-200)',
};

export type IconId = IconName;

const MAPS: Record<IconId, readonly string[]> = {
  ring: [
    '.....kkkk.....',
    '....kwwwwk....',
    '...kwWbbWwk...',
    '....kwwwwk....',
    '...kbkkkkbk...',
    '..kbk....kbk..',
    '..kb......bk..',
    '..kb......bk..',
    '..kbk....kbk..',
    '...kbBkkBbk...',
    '....kbbbbk....',
    '.....kkkk.....',
  ],
  letter: [
    'kkkkkkkkkkkkkk',
    'kpppppppppppPk',
    'kPpppppppppPPk',
    'kpPpppppppPpPk',
    'kppPppppppPppk',
    'kpppPwwwwPpppk',
    'kppppwWbwppppk',
    'kpppPwwwwPpppk',
    'kppPpppppPPppk',
    'kPPPPPPPPPPPPk',
    'kkkkkkkkkkkkkk',
  ],
  slates: [
    'kkkkkkk.....',
    'kgGgggk.....',
    'kgGgggkkkkkk',
    'kgGgggkgGggk',
    'kgGgggkgGggk',
    'kgGgggkgGggk',
    'kgGgggkgGggk',
    'kgggggkgGggk',
    'kkkkkkkgGggk',
    '......kggggk',
    '......kkkkkk',
  ],
  chips: [
    '..kkkkkk..',
    '.kbBBBBbk.',
    '.kkbbbbkk.',
    '.kbBBBBbk.',
    '.kkbbbbkk.',
    '.kCrrrrCk.',
    '.kkCCCCkk.',
    '.kbBBBBbk.',
    '.kkbbbbkk.',
    '..kkkkkk..',
  ],
  wick: [
    '....kkkkk....',
    '...kbBBBbk...',
    '..kbkkkkkbk..',
    '..kbk.kbkbk..',
    '..kbkkbbkbk..',
    '..kbbbbbbbk..',
    '.kkkkkkkkkkk.',
    '.kwwwwwwwwwk.',
    '.kwWWbbbWWwk.',
    '.kwwwwwwwwwk.',
    '..kkkkkkkkk..',
  ],
  chestnuts: [
    '..kkkkkkkk..',
    '.kPpPpPpPpk.',
    '.kpWWkWWkpk.',
    '.kpkWWkWWpk.',
    '.kpppppppPk.',
    '.kppppppppk.',
    '.kpprrrrppk.',
    '.kppppppppk.',
    '.kPPPPPPPPk.',
    '..kkkkkkkk..',
  ],
  stub: [
    '....k....',
    '...kBk...',
    '...kbk...',
    '..kkkkk..',
    '..kpPpk..',
    '..kpPpk..',
    '..kpPpk..',
    '.kkkkkkk.',
    '.kCCCCCk.',
    '.kkkkkkk.',
  ],
  purse: [
    '...kk.kk...',
    '....kkk....',
    '...kwwwk...',
    '..kwWwWwk..',
    '.kwWwwwWwk.',
    '.kwwwbwwwk.',
    '.kwwbbbwwk.',
    '.kwwwbwwwk.',
    '..kwwwwwk..',
    '...kkkkk...',
  ],
  scrap: [
    'kkkkkkkk..',
    'kppppppk..',
    'kpeeeepkk.',
    'kppppppPk.',
    'kpeeepppk.',
    'kppppppPk.',
    'kpeeeepk..',
    '.kppppk...',
    '..kkkk....',
  ],
  tally: [
    '.........kk',
    '........kck',
    '.......kcCk',
    '......kcCk.',
    '.....kpCk..',
    '....kcpk...',
    '...kpCk....',
    '..kcpk.....',
    '.kcCk......',
    'kcck.......',
    'kkk........',
  ],
  folio: [
    'kkkkkkkkkk',
    'kgggggggGk',
    'kgkkkkkkGk',
    'kgppppppGk',
    'kgpeeeepGk',
    'kgppppppGk',
    'kgpeeeepGk',
    'kgppppppGk',
    'kgkkkkkkGk',
    'kkkkkkkkkk',
  ],
  crate: [
    'kkkkkkkkkkkk',
    'kCcCcCcCcCck',
    'kckkkkkkkkck',
    'kCkCcCcCckCk',
    'kckcCcCcCkck',
    'kCkCcwwCckCk',
    'kckcCwbCCkck',
    'kCkCcCcCckCk',
    'kckkkkkkkkck',
    'kCcCcCcCcCck',
    'kkkkkkkkkkkk',
  ],
  coin: [
    '...kkkkk...',
    '..kbBBBbk..',
    '.kbBbbbbbk.',
    'kbBbkkkbbbk',
    'kbBbkbbbbbk',
    'kbbbkbbbbbk',
    'kbbbkkkbbbk',
    '.kbbbbbbbk.',
    '..kbbbbbk..',
    '...kkkkk...',
  ],
  lantern: [
    '....kkk....',
    '...k...k...',
    '..kkkkkkk..',
    '..kgGgggk..',
    '..kgGbggk..',
    '..kgGrggk..',
    '..kgGgggk..',
    '..kkkkkkk..',
    '...kkkkk...',
  ],
  keys: [
    '..kkk.......',
    '.kbBbk......',
    '.kb.bk......',
    '.kbBbk......',
    '..kbkkkkkkk.',
    '...kbbbbbbbk',
    '....kkkkbkbk',
    '........k.k.',
  ],
  gift: [
    '....kk.kk...',
    '...kbbkbbk..',
    '..kkkkkkkkk.',
    '..kCcCbCcCk.',
    '..kkkkbkkkk.',
    '..kcCcbcCck.',
    '..kCcCbCcCk.',
    '..kcCcbcCck.',
    '..kkkkkkkkk.',
  ],
  die: [
    '.kkkkkkkk.',
    'kpPpppppPk',
    'kpkppppkpk',
    'kpppppppPk',
    'kppppkpppk',
    'kpppppppPk',
    'kpkppppkpk',
    'kPPPPPPPPk',
    '.kkkkkkkk.',
  ],
};

/** The rects of one icon, merged along each row and grouped by colour, centred in 16×16. */
function shapes(name: IconId): { fill: string; d: string }[] {
  const rows = MAPS[name];
  const width = Math.max(...rows.map((r) => r.length));
  const ox = Math.floor((16 - width) / 2);
  const oy = Math.floor((16 - rows.length) / 2);
  const paths = new Map<string, string>();
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x]!;
      let run = 1;
      while (row[x + run] === ch) run++;
      const fill = COLORS[ch];
      if (fill) paths.set(fill, `${paths.get(fill) ?? ''}M${ox + x} ${oy + y}h${run}v1h-${run}z`);
      x += run;
    }
  });
  return [...paths].map(([fill, d]) => ({ fill, d }));
}

const CACHE = new Map<IconId, { fill: string; d: string }[]>();

export function ItemIcon({ name, size = 16, className }: { name: IconId; size?: number; className?: string }) {
  let drawn = CACHE.get(name);
  if (!drawn) {
    drawn = shapes(name);
    CACHE.set(name, drawn);
  }
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
      style={{ width: `calc(${size} * var(--px))`, height: `calc(${size} * var(--px))`, display: 'block' }}
    >
      {drawn.map((p) => (
        <path key={p.fill} d={p.d} fill={p.fill} />
      ))}
    </svg>
  );
}
