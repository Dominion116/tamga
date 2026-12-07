import type { CSSProperties, ReactElement } from 'react';
import { BASE_HEIGHT, BASE_WIDTH } from '@tamga/shared';
import styles from './VitreaBackdrop.module.css';

/*
 * Placeholder parallax for the Main Menu (PRD §5.3): Vitrea at night in three layers, slow
 * snowfall and the Spire glinting. Drawn as SVG rects from a fixed seed, so it is identical on
 * every visit, until the recoloured background art replaces it. Each layer tile is 320 art px
 * wide and drawn twice, so a 320-px drift loops without a seam.
 */

/** A small seeded PRNG (mulberry32), so the skyline is the same every time. */
function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface LayerSpec {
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
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
}

function skyline(spec: LayerSpec): Rect[] {
  const random = rng(spec.seed);
  const between = (lo: number, hi: number) => lo + Math.floor(random() * (hi - lo + 1));
  const rects: Rect[] = [];
  let x = 0;
  while (x < BASE_WIDTH) {
    const w = Math.min(between(spec.minW, spec.maxW), BASE_WIDTH - x);
    const h = between(spec.minH, spec.maxH);
    const top = BASE_HEIGHT - h;
    rects.push({ x, y: top, w, h, fill: spec.body });
    rects.push({ x, y: top, w, h: 1, fill: spec.edge });
    for (let wy = top + 3; wy < BASE_HEIGHT - 3; wy += 4) {
      for (let wx = x + 2; wx < x + w - 2; wx += 3) {
        if (random() < spec.lit) {
          const fill = spec.windows[Math.floor(random() * spec.windows.length)] ?? spec.edge;
          rects.push({ x: wx, y: wy, w: 1, h: 2, fill });
        }
      }
    }
    x += w + between(0, 2);
  }
  return rects;
}

const LAYERS: readonly (LayerSpec & { className: string })[] = [
  {
    className: 'far',
    seed: 11,
    minH: 50,
    maxH: 90,
    minW: 10,
    maxW: 22,
    body: '#16283f',
    edge: '#22395a',
    lit: 0.08,
    windows: ['#4f7a9e', '#78a3c2'],
  },
  {
    className: 'mid',
    seed: 23,
    minH: 30,
    maxH: 62,
    minW: 14,
    maxW: 30,
    body: '#0e1a2b',
    edge: '#345577',
    lit: 0.14,
    windows: ['#a6c9de', '#cfe4ef', '#f2b950'],
  },
  {
    className: 'near',
    seed: 37,
    minH: 14,
    maxH: 34,
    minW: 22,
    maxW: 44,
    body: '#0a1320',
    edge: '#22395a',
    lit: 0.12,
    windows: ['#e8913a', '#f2b950', '#a6c9de'],
  },
];

function Layer({ rects, className }: { rects: Rect[]; className: string }) {
  const draw = (offset: number): ReactElement[] =>
    rects.map((r, i) => <rect key={`${offset}-${i}`} x={r.x + offset} y={r.y} width={r.w} height={r.h} fill={r.fill} />);
  return (
    <svg
      className={`${styles.layer} ${styles[className] ?? ''}`}
      viewBox={`0 0 ${BASE_WIDTH * 2} ${BASE_HEIGHT}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {draw(0)}
      {draw(BASE_WIDTH)}
    </svg>
  );
}

/** Stars and snow as one-pixel box-shadows: x y in art pixels. */
function pixels(seed: number, count: number, height: number, colours: readonly string[]): string {
  const random = rng(seed);
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    const x = Math.floor(random() * BASE_WIDTH);
    const y = Math.floor(random() * height);
    const c = colours[i % colours.length] ?? '#fff';
    out.push(`calc(${x} * var(--px)) calc(${y} * var(--px)) ${c}`);
  }
  return out.join(', ');
}

/** Snow is drawn over two stacked screen heights, so a one-screen fall loops without a seam. */
const SNOW_COLOURS = ['#eaf5fa', '#cfe4ef', '#a6c9de'] as const;

function snow(seed: number, count: number): string {
  const random = rng(seed);
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    const x = Math.floor(random() * BASE_WIDTH);
    const y = Math.floor(random() * BASE_HEIGHT);
    const c = SNOW_COLOURS[i % SNOW_COLOURS.length] ?? '#fff';
    out.push(`calc(${x} * var(--px)) calc(${y} * var(--px)) ${c}`);
    out.push(`calc(${x} * var(--px)) calc(${y + BASE_HEIGHT} * var(--px)) ${c}`);
  }
  return out.join(', ');
}

const RECTS = LAYERS.map((layer) => ({ className: layer.className, rects: skyline(layer) }));
const STARS = pixels(5, 46, 100, ['#cfe4ef', '#78a3c2', '#a6c9de']);
const SNOW_NEAR = snow(71, 36);
const SNOW_FAR = snow(83, 52);

export function VitreaBackdrop() {
  const [far, mid, near] = RECTS;
  return (
    <div className={styles.backdrop} aria-hidden="true">
      <div className={styles.stars} style={{ boxShadow: STARS } as CSSProperties} />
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
      <div className={`${styles.snow} ${styles.snowFar}`} style={{ boxShadow: SNOW_FAR } as CSSProperties} />
      {near && <Layer {...near} />}
      <div className={`${styles.snow} ${styles.snowNear}`} style={{ boxShadow: SNOW_NEAR } as CSSProperties} />
    </div>
  );
}
