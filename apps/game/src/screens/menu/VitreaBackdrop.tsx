import type { ReactElement } from 'react';
import { useMemo } from 'react';
import { BASE_HEIGHT, BASE_WIDTH } from '@tamga/shared';
import { between, rng } from '../../art/rng';
import styles from './VitreaBackdrop.module.css';

/*
 * Placeholder parallax for the Main Menu (PRD §5.3): Vitrea at night in three layers, slow
 * snowfall and the Spire glinting. Drawn as SVG rects from fixed seeds until the recoloured
 * background art replaces it. Each layer tile is 320 art px wide and drawn three times, so a
 * 320-px drift loops without a seam on a stage up to 640 wide. Curtains go up in the windows as chapters complete (PRD §7.4).
 */

interface LayerSpec {
  className: string;
  seed: number;
  minH: number;
  maxH: number;
  minW: number;
  maxW: number;
  body: string;
  edge: string;
  /** Chance that a window is lit, and the colours lit windows take. */
  lit: number;
  windows: readonly string[];
  /** Whether this layer's windows take curtains as the city warms. */
  curtains: boolean;
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
  /** Windows only: a fixed random rank; the lowest ranks get curtains first. */
  rank?: number;
}

function skyline(spec: LayerSpec): Rect[] {
  const random = rng(spec.seed);
  const rects: Rect[] = [];
  let x = 0;
  while (x < BASE_WIDTH) {
    const w = Math.min(between(random, spec.minW, spec.maxW), BASE_WIDTH - x);
    const h = between(random, spec.minH, spec.maxH);
    const top = BASE_HEIGHT - h;
    rects.push({ x, y: top, w, h, fill: spec.body });
    rects.push({ x, y: top, w, h: 1, fill: spec.edge });
    for (let wy = top + 3; wy < BASE_HEIGHT - 3; wy += 4) {
      for (let wx = x + 2; wx < x + w - 2; wx += 3) {
        const roll = random();
        const rank = random();
        const fill = spec.windows[Math.floor(random() * spec.windows.length)] ?? spec.edge;
        if (roll < spec.lit) rects.push({ x: wx, y: wy, w: 1, h: 2, fill, rank: spec.curtains ? rank : undefined });
        else if (spec.curtains) rects.push({ x: wx, y: wy, w: 1, h: 2, fill: 'none', rank });
      }
    }
    x += w + between(random, 0, 2);
  }
  return rects;
}

const LAYERS: readonly LayerSpec[] = [
  { className: 'far', seed: 11, minH: 50, maxH: 90, minW: 10, maxW: 22, body: '#16283f', edge: '#22395a', lit: 0.08, windows: ['#4f7a9e', '#78a3c2'], curtains: false },
  { className: 'mid', seed: 23, minH: 30, maxH: 62, minW: 14, maxW: 30, body: '#0e1a2b', edge: '#345577', lit: 0.14, windows: ['#a6c9de', '#cfe4ef', '#f2b950'], curtains: true },
  { className: 'near', seed: 37, minH: 14, maxH: 34, minW: 22, maxW: 44, body: '#0a1320', edge: '#22395a', lit: 0.12, windows: ['#e8913a', '#f2b950', '#a6c9de'], curtains: true },
];

const LAYER_RECTS = LAYERS.map((layer) => ({ className: layer.className, rects: skyline(layer) }));

/**
 * With `warmth` chapters complete (0–5), that share of windows hangs a curtain with a candle behind
 * it: an oxblood top pixel over a warm one. Unlit windows light up too, so the city visibly warms.
 */
function warmed(rects: Rect[], warmth: number): Rect[] {
  const share = Math.min(5, Math.max(0, warmth)) * 0.1;
  return rects.flatMap((r): Rect[] => {
    if (r.rank === undefined) return [r];
    if (r.rank < share) {
      return [
        { x: r.x, y: r.y, w: 1, h: 1, fill: '#7a2418' },
        { x: r.x, y: r.y + 1, w: 1, h: 1, fill: '#f2b950' },
      ];
    }
    return r.fill === 'none' ? [] : [r];
  });
}

function Layer({ rects, className }: { rects: Rect[]; className: string }) {
  const draw = (offset: number): ReactElement[] =>
    rects.map((r, i) => <rect key={`${offset}-${i}`} x={r.x + offset} y={r.y} width={r.w} height={r.h} fill={r.fill} />);
  return (
    <svg
      className={`${styles.layer} ${styles[className] ?? ''}`}
      viewBox={`0 0 ${BASE_WIDTH * 3} ${BASE_HEIGHT}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {draw(0)}
      {draw(BASE_WIDTH)}
      {draw(BASE_WIDTH * 2)}
    </svg>
  );
}

/** One-pixel points scattered over a 320-wide tile, as a background image that repeats to fill any stage. */
function specks(seed: number, count: number, height: number, colours: readonly string[]): string {
  const random = rng(seed);
  const rects = Array.from({ length: count }, (_, i) => {
    const x = Math.floor(random() * BASE_WIDTH);
    const y = Math.floor(random() * height);
    return `<rect x="${x}" y="${y}" width="1" height="1" fill="${colours[i % colours.length] ?? '#fff'}"/>`;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${BASE_WIDTH}" height="${height}" viewBox="0 0 ${BASE_WIDTH} ${height}" shape-rendering="crispEdges">${rects.join('')}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

const SNOW = ['#eaf5fa', '#cfe4ef', '#a6c9de'] as const;
const STARS = specks(5, 46, 100, ['#cfe4ef', '#78a3c2', '#a6c9de']);
const SNOW_NEAR = specks(71, 36, BASE_HEIGHT, SNOW);
const SNOW_FAR = specks(83, 52, BASE_HEIGHT, SNOW);

export function VitreaBackdrop({ warmth = 0 }: { warmth?: number }) {
  const layers = useMemo(() => LAYER_RECTS.map((l) => ({ ...l, rects: warmed(l.rects, warmth) })), [warmth]);
  const [far, mid, near] = layers;
  return (
    <div className={styles.backdrop} aria-hidden="true">
      <div className={styles.stars} style={{ backgroundImage: STARS }} />
      <div className={styles.moon} />
      {far && <Layer {...far} />}
      <svg className={styles.spire} viewBox="0 0 24 150" shapeRendering="crispEdges">
        {/* The Spire: a glass needle over the city, with a glint that catches the moon. */}
        <rect x={11} y={0} width={2} height={20} fill="#a6c9de" />
        <rect x={10} y={20} width={4} height={30} fill="#78a3c2" />
        <rect x={8} y={50} width={8} height={40} fill="#4f7a9e" />
        <rect x={6} y={90} width={12} height={60} fill="#345577" />
        <rect x={11} y={20} width={1} height={130} fill="#cfe4ef" />
        <rect className={styles.glint} x={11} y={6} width={2} height={2} fill="#fff8e6" />
      </svg>
      {mid && <Layer {...mid} />}
      <div className={`${styles.snow} ${styles.snowFar}`} style={{ backgroundImage: SNOW_FAR }} />
      {near && <Layer {...near} />}
      <div className={`${styles.snow} ${styles.snowNear}`} style={{ backgroundImage: SNOW_NEAR }} />
    </div>
  );
}
