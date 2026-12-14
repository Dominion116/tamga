import type { ReactElement, ReactNode } from 'react';
import { memo, useMemo } from 'react';
import { MAP_HEIGHT, MAP_WIDTH } from '@tamga/content';
import { between, rng } from './rng';

/*
 * Placeholder map of Vitrea (PRD §5.5, §13: 640×360, plus the Chapter 5 lit variant), drawn as
 * crisp SVG rects from a fixed seed until the painted map exists. The Millreach fields lie to the
 * north-west, the Lower Ring to the south-west, the Glass Spire inside its ring road in the middle,
 * and Brinehook Docks on the harbour to the east. A river runs from the hills to the harbour.
 * `warmth` (0–1) is the share of windows lit; Chapter 3 lights every ward.
 */

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
}

const C = {
  sea: '#0a1320',
  wave: '#16283f',
  land: '#16283f',
  field: '#1b3049',
  snow: '#a6c9de',
  road: '#2c3b52',
  river: '#0e1a2b',
  house: '#22395a',
  roof: '#345577',
  glass: '#4f7a9e',
  glassHi: '#a6c9de',
  spire: '#78a3c2',
  spireHi: '#eaf5fa',
  window: '#0e1a2b',
  lit: ['#f2b950', '#f8d98a', '#e8913a'],
  flake: '#cfe4ef',
};

/** Where the coast lies on row y: open sea north-east, the docks reach further out to the south-east. */
function coastAt(y: number): number {
  const wobble = Math.round(Math.sin(y * 0.09) * 5 + Math.sin(y * 0.031) * 7);
  return (y < 176 ? 452 : 604) + wobble;
}

/** Stamps a w×w brush along a polyline. */
function stroke(out: Rect[], points: readonly [number, number][], w: number, fill: string) {
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1]!;
    const [x1, y1] = points[i]!;
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) / 2;
    for (let s = 0; s <= steps; s++) {
      const t = steps === 0 ? 0 : s / steps;
      out.push({ x: Math.round(x0 + (x1 - x0) * t), y: Math.round(y0 + (y1 - y0) * t), w, h: w, fill });
    }
  }
}

function drawMap(warmth: number): Rect[] {
  const random = rng(1709);
  const out: Rect[] = [{ x: 0, y: 0, w: MAP_WIDTH, h: MAP_HEIGHT, fill: C.land }];
  const pane = () => (random() < warmth ? C.lit[between(random, 0, 2)]! : C.window);

  // Sea and harbour, row by row, with a little surf along the coast.
  for (let y = 0; y < MAP_HEIGHT; y += 2) {
    const x = coastAt(y);
    out.push({ x, y, w: MAP_WIDTH - x, h: 2, fill: C.sea });
    if (y % 6 === 0) out.push({ x: x - 1, y, w: 2, h: 2, fill: C.snow });
  }
  out.push({ x: 528, y: 248, w: 52, h: 44, fill: C.sea }); // the harbour basin
  for (let i = 0; i < 70; i++) {
    const y = between(random, 2, MAP_HEIGHT - 4);
    const x = between(random, coastAt(y) + 6, MAP_WIDTH - 8);
    out.push({ x, y, w: between(random, 3, 7), h: 1, fill: C.wave });
  }

  // Millreach: snowy fields in furrowed patches, and farmhouses.
  for (let i = 0; i < 16; i++) {
    const x = between(random, 24, 220);
    const y = between(random, 24, 150);
    const w = between(random, 24, 46);
    const h = between(random, 14, 24);
    out.push({ x, y, w, h, fill: C.field });
    for (let r = y + 2; r < y + h; r += 4) out.push({ x: x + 1, y: r, w: w - 2, h: 1, fill: C.snow });
  }
  for (let i = 0; i < 14; i++) {
    const x = between(random, 40, 220);
    const y = between(random, 40, 150);
    out.push({ x, y, w: 8, h: 6, fill: C.house }, { x: x - 1, y: y - 2, w: 10, h: 2, fill: C.roof });
    out.push({ x: x + 3, y: y + 2, w: 2, h: 2, fill: pane() });
  }

  // The river, from the hills to the harbour.
  stroke(
    out,
    [[256, 0], [244, 48], [266, 104], [254, 160], [300, 192], [362, 236], [442, 252], [530, 266]],
    5,
    C.river,
  );

  // The ring road around the Spire, and the roads out to the wards.
  for (let a = 0; a < 360; a += 3) {
    const r = (a * Math.PI) / 180;
    out.push({ x: Math.round(320 + Math.cos(r) * 78), y: Math.round(168 + Math.sin(r) * 58), w: 2, h: 2, fill: C.road });
  }
  stroke(out, [[262, 202], [212, 250], [160, 300]], 2, C.road);
  stroke(out, [[268, 132], [200, 100], [120, 80]], 2, C.road);
  stroke(out, [[394, 180], [470, 220], [560, 250]], 2, C.road);

  // The Lower Ring: tight streets of small houses.
  for (let i = 0; i < 190; i++) {
    const x = 60 + 11 * between(random, 0, 20);
    const y = 216 + 10 * between(random, 0, 12);
    if (x > 240 && y < 232) continue;
    const w = between(random, 5, 9);
    const h = between(random, 4, 7);
    out.push({ x, y, w, h, fill: C.house }, { x, y: y - 1, w, h: 1, fill: C.roof });
    if (random() < 0.7) out.push({ x: x + 2, y: y + 2, w: 1, h: 1, fill: pane() });
  }

  // Brinehook Docks: warehouses, piers and moored ships.
  for (let i = 0; i < 34; i++) {
    const x = between(random, 440, 600);
    const y = between(random, 184, 340);
    if (x + 12 > coastAt(y) || (x > 520 && x < 584 && y > 240 && y < 296)) continue;
    const w = between(random, 8, 14);
    out.push({ x, y, w, h: 6, fill: C.house }, { x, y: y - 1, w, h: 1, fill: C.roof });
    out.push({ x: x + 2, y: y + 2, w: 1, h: 1, fill: pane() }, { x: w + x - 4, y: y + 2, w: 1, h: 1, fill: pane() });
  }
  [254, 268, 282].forEach((y) => out.push({ x: 528, y, w: 22, h: 2, fill: C.roof }));
  [[540, 262], [556, 276], [476, 120], [520, 60], [600, 150]].forEach(([x, y]) => {
    out.push({ x: x!, y: y!, w: 12, h: 3, fill: C.house }, { x: x! + 5, y: y! - 7, w: 1, h: 7, fill: C.glassHi });
    out.push({ x: x! + 3, y: y! - 5, w: 5, h: 3, fill: C.flake });
  });

  // The Glass Spire ward: glass houses in the ring, and the Spire itself.
  for (let i = 0; i < 40; i++) {
    const a = random() * Math.PI * 2;
    const d = 18 + random() * 50;
    const x = Math.round(320 + Math.cos(a) * d * 1.3);
    const y = Math.round(168 + Math.sin(a) * d * 0.9);
    const w = between(random, 5, 9);
    out.push({ x, y, w, h: 6, fill: C.glass }, { x, y, w, h: 1, fill: C.glassHi });
    out.push({ x: x + 2, y: y + 3, w: 1, h: 1, fill: pane() });
  }
  out.push(
    { x: 312, y: 150, w: 16, h: 30, fill: C.glass },
    { x: 315, y: 118, w: 10, h: 32, fill: C.spire },
    { x: 318, y: 92, w: 4, h: 26, fill: C.spire },
    { x: 319, y: 80, w: 2, h: 12, fill: C.spireHi },
    { x: 316, y: 120, w: 1, h: 58, fill: C.spireHi },
  );

  // Snow over everything.
  for (let i = 0; i < 260; i++) {
    out.push({ x: between(random, 0, MAP_WIDTH - 1), y: between(random, 0, MAP_HEIGHT - 1), w: 1, h: 1, fill: C.flake });
  }

  // Midwinter: every ward's festival fires.
  if (warmth >= 0.8) {
    [[164, 110], [212, 262], [262, 236], [500, 252], [338, 204]].forEach(([x, y]) => {
      out.push({ x: x! - 6, y: y! + 6, w: 12, h: 2, fill: C.lit[2]! }, { x: x! - 3, y: y! + 3, w: 6, h: 3, fill: C.lit[0]! });
    });
  }
  return out;
}

interface VitreaMapProps {
  /** Share of windows lit, 0–1. */
  warmth: number;
  /** Drawn over the map, in map pixels (the courier route). */
  children?: ReactNode;
}

export const VitreaMap = memo(function VitreaMap({ warmth, children }: VitreaMapProps) {
  const rects = useMemo(() => drawMap(warmth), [warmth]);
  return (
    <svg
      viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      style={{ display: 'block', width: '100%', height: '100%' }}
      aria-hidden="true"
    >
      {rects.map((r, i): ReactElement => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill={r.fill} />
      ))}
      {children}
    </svg>
  );
});
