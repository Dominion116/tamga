import type { ReactElement } from 'react';
import { useId, useMemo } from 'react';
import type { Chapter, WardId } from '@tamga/content';
import { between, rng } from './rng';

/*
 * Placeholder card art for a chapter (PRD §5.4: a 96×54 crop of the chapter's key background),
 * drawn from the chapter's ward and palette weighting until the recoloured backgrounds exist.
 * The more candle in the palette, the warmer the sky and the more windows are lit.
 */

export const ART_W = 96;
export const ART_H = 54;

const GLASS = { sky: '#0e1a2b', band: '#16283f', body: '#22395a', edge: '#4f7a9e', window: '#a6c9de' };
const CANDLE = { sky: '#2a0f0c', band: '#4a1712', body: '#16283f', edge: '#a8401f', window: '#f2b950' };

interface Shape {
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
}

function draw(ward: WardId, seed: number, warm: number): Shape[] {
  const random = rng(seed);
  const warmSky = warm >= 0.5;
  const c = warmSky ? CANDLE : GLASS;
  const shapes: Shape[] = [
    { x: 0, y: 0, w: ART_W, h: ART_H, fill: c.sky },
    { x: 0, y: 18, w: ART_W, h: ART_H - 18, fill: c.band },
  ];

  // Ward landmarks, behind the rooftops.
  if (ward === 'spire') {
    shapes.push({ x: 44, y: 2, w: 2, h: 52, fill: '#78a3c2' }, { x: 41, y: 16, w: 8, h: 38, fill: '#4f7a9e' }, { x: 44, y: 4, w: 1, h: 50, fill: '#cfe4ef' });
  }
  if (ward === 'millreach') {
    shapes.push({ x: 66, y: 22, w: 6, h: 20, fill: c.body }, { x: 60, y: 24, w: 18, h: 1, fill: c.edge }, { x: 68, y: 18, w: 1, h: 13, fill: c.edge });
  }

  const roofs = ward === 'millreach' ? [6, 14] : ward === 'brinehook' ? [10, 22] : ward === 'spire' ? [8, 18] : [12, 30];
  const [minH, maxH] = roofs as [number, number];
  let x = 0;
  while (x < ART_W) {
    const w = Math.min(between(random, 7, 15), ART_W - x);
    const h = between(random, minH, maxH);
    const top = ART_H - h - (ward === 'brinehook' ? 8 : 0);
    shapes.push({ x, y: top, w, h, fill: c.body }, { x, y: top, w, h: 1, fill: c.edge });
    for (let wy = top + 3; wy < ART_H - 4; wy += 4) {
      for (let wx = x + 2; wx < x + w - 2; wx += 3) {
        if (random() < 0.12 + warm * 0.5) shapes.push({ x: wx, y: wy, w: 1, h: 2, fill: random() < warm ? CANDLE.window : GLASS.window });
      }
    }
    x += w + between(random, 0, 1);
  }

  if (ward === 'brinehook') {
    shapes.push({ x: 0, y: ART_H - 8, w: ART_W, h: 8, fill: '#0a1320' });
    for (let i = 0; i < 6; i++) shapes.push({ x: between(random, 0, ART_W - 6), y: ART_H - 7 + (i % 3) * 2, w: between(random, 2, 6), h: 1, fill: '#345577' });
    shapes.push({ x: 18, y: 20, w: 1, h: 26, fill: '#78a3c2' }, { x: 74, y: 24, w: 1, h: 22, fill: '#78a3c2' });
  }
  if (ward === 'millreach') {
    shapes.push({ x: 0, y: ART_H - 4, w: ART_W, h: 4, fill: '#cfe4ef' });
  }
  return shapes;
}

interface ChapterArtProps {
  chapter: Chapter;
  /** Draw another ward or variation, e.g. a location's thumbnail (PRD §5.5). */
  ward?: WardId;
  seed?: number;
  /** Locked chapters are seen through frosted glass: a dither, never a blur (PRD §5.1). */
  frosted?: boolean;
  className?: string;
}

export function ChapterArt({ chapter, ward = chapter.ward, seed = 101 + chapter.number * 17, frosted = false, className }: ChapterArtProps) {
  // useId() can contain ':' or '«»', which some browsers reject inside url(#…).
  const patternId = `frost${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const shapes = useMemo(
    () => draw(ward, seed, chapter.art.palette.candle),
    [ward, seed, chapter.art.palette.candle],
  );
  return (
    <svg
      className={className}
      viewBox={`0 0 ${ART_W} ${ART_H}`}
      shapeRendering="crispEdges"
      style={{ width: `calc(${ART_W} * var(--px))`, height: `calc(${ART_H} * var(--px))`, display: 'block' }}
      aria-hidden="true"
    >
      {shapes.map(
        (s, i): ReactElement => (
          <rect key={i} x={s.x} y={s.y} width={s.w} height={s.h} fill={s.fill} />
        ),
      )}
      {frosted && (
        <>
          <defs>
            <pattern id={patternId} width={2} height={2} patternUnits="userSpaceOnUse">
              <rect x={0} y={0} width={1} height={1} fill="#cfe4ef" />
              <rect x={1} y={1} width={1} height={1} fill="#cfe4ef" />
            </pattern>
          </defs>
          <rect x={0} y={0} width={ART_W} height={ART_H} fill="#a6c9de" opacity={0.35} />
          <rect x={0} y={0} width={ART_W} height={ART_H} fill={`url(#${patternId})`} opacity={0.45} />
        </>
      )}
    </svg>
  );
}
