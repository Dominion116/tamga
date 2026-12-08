import type { WardId } from '@tamga/content';
import { between, rng } from '../art/rng';

/*
 * Placeholder sprites, tiles and backdrops for the gameplay viewport (PRD §5.6, §13), painted on
 * canvases from fixed seeds until the recoloured asset packs arrive. Every colour is from the
 * glass, candle and ink palettes (§5.1). Characters get a 1-px ink outline; things Wren can use
 * also get a candle-outline twin, shown when she is in range. Nothing here imports Phaser.
 */

export const INK = { 950: '#07060a', 800: '#1a1822', 700: '#2c2936', 500: '#5b5666', 200: '#d8ccb2' };
export const GLASS = { 950: '#0a1320', 900: '#0e1a2b', 800: '#16283f', 700: '#22395a', 600: '#345577', 500: '#4f7a9e', 400: '#78a3c2', 300: '#a6c9de', 200: '#cfe4ef', 100: '#eaf5fa' };
export const CANDLE = { 800: '#4a1712', 700: '#7a2418', 600: '#a8401f', 500: '#d0662a', 400: '#e8913a', 300: '#f2b950', 200: '#f8d98a', 100: '#fcefc4', 50: '#fff8e6' };

export type Ctx = CanvasRenderingContext2D;

export function canvas(w: number, h: number): { canvas: HTMLCanvasElement; ctx: Ctx } {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('2D canvas is not available');
  ctx.imageSmoothingEnabled = false;
  return { canvas: c, ctx };
}

export function rect(ctx: Ctx, x: number, y: number, w: number, h: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}

/**
 * Draws a 1-px ring of `color` around every opaque shape. With `only`, returns a canvas holding
 * just the ring (the candle highlight); otherwise the ring is added under the shape (the ink outline).
 */
function ring(source: HTMLCanvasElement, color: string, only: boolean): HTMLCanvasElement {
  const { width: w, height: h } = source;
  const src = source.getContext('2d')!.getImageData(0, 0, w, h).data;
  const { canvas: out, ctx } = canvas(w, h);
  if (!only) ctx.drawImage(source, 0, 0);
  ctx.fillStyle = color;
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && src[(y * w + x) * 4 + 3]! > 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (solid(x, y)) continue;
      if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) ctx.fillRect(x, y, 1, 1);
    }
  }
  return out;
}

/** A sheet of `frames` cells, `w`×`h` each, drawn by `draw(ctx, frame)` at the cell's origin. */
function sheet(w: number, h: number, frames: number, draw: (ctx: Ctx, frame: number) => void): HTMLCanvasElement {
  const { canvas: c, ctx } = canvas(w * frames, h);
  for (let f = 0; f < frames; f++) {
    ctx.save();
    ctx.translate(f * w, 0);
    draw(ctx, f);
    ctx.restore();
  }
  return ring(c, INK[950], false);
}

export interface SheetArt {
  canvas: HTMLCanvasElement;
  /** The candle outline alone, same layout, for "in range" (PRD §5.6). */
  highlight?: HTMLCanvasElement;
  frameWidth: number;
  frameHeight: number;
  frames: number;
}

function withHighlight(art: Omit<SheetArt, 'highlight'>): SheetArt {
  return { ...art, highlight: ring(art.canvas, CANDLE[300], true) };
}

// ── Wren (16×32): idle 4, walk 6, run 6, interact 3 ───────────────────────────

export const WREN_ANIMS = { idle: [0, 4], walk: [4, 6], run: [10, 6], interact: [16, 3] } as const;

interface Pose {
  bob: number;
  /** Foot offsets from the hip, back and front leg. */
  legs: [number, number];
  /** Upper body lean forward, px. */
  lean: number;
  /** Front arm swing, px; reach > 0 holds it out. */
  arm: number;
  reach: number;
}

function poseFor(frame: number): Pose {
  const walk = [-2, -1, 0, 1, 2, 1];
  const run = [-3, -2, 0, 2, 3, 1];
  if (frame < 4) return { bob: frame === 2 || frame === 3 ? 1 : 0, legs: [0, 0], lean: 0, arm: 0, reach: 0 };
  if (frame < 10) {
    const s = walk[frame - 4]!;
    return { bob: Math.abs(s) === 2 ? 0 : 1, legs: [-s, s], lean: 0, arm: -Math.sign(s), reach: 0 };
  }
  if (frame < 16) {
    const s = run[frame - 10]!;
    return { bob: Math.abs(s) >= 2 ? 0 : 1, legs: [-s, s], lean: 1, arm: -Math.sign(s) * 2, reach: 0 };
  }
  return { bob: 0, legs: [0, 1], lean: 0, arm: 0, reach: frame - 15 };
}

function leg(ctx: Ctx, hipX: number, dx: number, color: string) {
  for (let y = 24; y <= 29; y++) rect(ctx, hipX + Math.round((dx * (y - 24)) / 6), y, 2, 1, color);
  rect(ctx, hipX + dx - (dx < 0 ? 1 : 0), 30, 3, 2, INK[950]);
}

/** A standing figure: Wren with her hood and satchel, or (hood false) a townsperson. */
function figure(ctx: Ctx, pose: Pose, coat: string, dark: string, hood: boolean) {
  const b = pose.bob;
  const l = pose.lean;
  leg(ctx, 6, pose.legs[0], INK[800]);
  leg(ctx, 8, pose.legs[1], INK[700]);
  // Coat, flaring at the hem.
  rect(ctx, 5 + l, 11 + b, 7, 10, coat);
  rect(ctx, 4 + l, 20 + b, 9, 4 - b, coat);
  rect(ctx, 5 + l, 23, 7, 1, dark);
  // Head: a hood for Wren, hair for everyone else.
  rect(ctx, 6 + l, 3 + b, 6, 8, hood ? coat : INK[500]);
  rect(ctx, 5 + l, 4 + b, 1, 6, hood ? coat : INK[500]);
  rect(ctx, 8 + l, 5 + b, 4, 5, CANDLE[100]);
  rect(ctx, 10 + l, 7 + b, 1, 1, INK[950]);
  if (hood) rect(ctx, 6 + l, 3 + b, 5, 1, dark);
  // Satchel on the back, its strap across the chest.
  if (hood) {
    rect(ctx, 3 + l, 15 + b, 3, 5, CANDLE[600]);
    rect(ctx, 4 + l, 16 + b, 1, 1, CANDLE[300]);
    for (let i = 0; i < 5; i++) rect(ctx, 6 + l + i, 11 + b + i, 1, 1, dark);
  }
  // Front arm: swinging, or held out to reach.
  if (pose.reach > 0) {
    rect(ctx, 9 + l, 14 + b, 3 + pose.reach, 2, dark);
    rect(ctx, 12 + l + pose.reach, 14 + b, 1, 2, CANDLE[100]);
  } else {
    rect(ctx, 8 + l + pose.arm, 13 + b, 2, 7, dark);
    rect(ctx, 8 + l + pose.arm, 20 + b, 2, 1, CANDLE[100]);
  }
}

export function wrenArt(): SheetArt {
  const total = WREN_ANIMS.interact[0] + WREN_ANIMS.interact[1];
  const canvasArt = sheet(16, 32, total, (ctx, f) => figure(ctx, poseFor(f), CANDLE[700], CANDLE[800], true));
  return { canvas: canvasArt, frameWidth: 16, frameHeight: 32, frames: total };
}

/** A townsperson, 16×32, two idle frames. */
export function npcArt(coat: string): SheetArt {
  return withHighlight({
    canvas: sheet(16, 32, 2, (ctx, f) =>
      figure(ctx, { bob: f, legs: [0, 0], lean: 0, arm: 0, reach: 0 }, coat, INK[800], false),
    ),
    frameWidth: 16,
    frameHeight: 32,
    frames: 2,
  });
}

// ── Props ───────────────────────────────────────────────────────────────────

export function lanternArt(): SheetArt {
  return withHighlight({
    canvas: sheet(16, 32, 1, (ctx) => {
      rect(ctx, 7, 12, 2, 18, INK[700]);
      rect(ctx, 5, 30, 6, 2, INK[800]);
      rect(ctx, 4, 2, 8, 10, INK[800]);
      rect(ctx, 5, 3, 6, 8, GLASS[300]);
      rect(ctx, 6, 4, 1, 6, GLASS[100]);
      // The wick, cased in glass: unlit (story bible, Chapter I).
      rect(ctx, 8, 7, 1, 3, INK[500]);
      rect(ctx, 6, 0, 4, 2, INK[800]);
    }),
    frameWidth: 16,
    frameHeight: 32,
    frames: 1,
  });
}

export function benchArt(): SheetArt {
  return withHighlight({
    canvas: sheet(32, 16, 1, (ctx) => {
      rect(ctx, 2, 3, 28, 2, CANDLE[800]);
      rect(ctx, 1, 8, 30, 2, CANDLE[700]);
      rect(ctx, 3, 5, 1, 3, CANDLE[800]);
      rect(ctx, 28, 5, 1, 3, CANDLE[800]);
      rect(ctx, 3, 10, 2, 6, INK[700]);
      rect(ctx, 27, 10, 2, 6, INK[700]);
    }),
    frameWidth: 32,
    frameHeight: 16,
    frames: 1,
  });
}

export function tableArt(): SheetArt {
  return withHighlight({
    canvas: sheet(32, 24, 1, (ctx) => {
      // A brass-edged sealed table with the tamga burned into it, and two stools.
      rect(ctx, 3, 9, 26, 3, CANDLE[800]);
      rect(ctx, 3, 9, 26, 1, CANDLE[300]);
      rect(ctx, 14, 10, 4, 1, CANDLE[300]);
      rect(ctx, 5, 12, 2, 12, INK[700]);
      rect(ctx, 25, 12, 2, 12, INK[700]);
      rect(ctx, 0, 16, 4, 2, CANDLE[700]);
      rect(ctx, 1, 18, 1, 6, INK[700]);
      rect(ctx, 28, 16, 4, 2, CANDLE[700]);
      rect(ctx, 30, 18, 1, 6, INK[700]);
      // A candle on the table.
      rect(ctx, 15, 5, 2, 4, CANDLE[100]);
      rect(ctx, 15, 3, 2, 2, CANDLE[400]);
    }),
    frameWidth: 32,
    frameHeight: 24,
    frames: 1,
  });
}

/** A wick stub (Chapter I's collectible, and the placeholder for the others), 8×8, two glow frames. */
export function collectibleArt(): SheetArt {
  return {
    canvas: sheet(8, 8, 2, (ctx, f) => {
      if (f === 1) {
        rect(ctx, 1, 1, 6, 6, CANDLE[500]);
      }
      rect(ctx, 3, 3, 2, 4, CANDLE[100]);
      rect(ctx, 3, 2, 1, 1, INK[700]);
      rect(ctx, 4, 1, 1, 1, CANDLE[300]);
    }),
    frameWidth: 8,
    frameHeight: 8,
    frames: 2,
  };
}

/** The speech-bubble indicator over an NPC (PRD §5.6), 9×8. */
export function bubbleArt(): SheetArt {
  return {
    canvas: sheet(9, 8, 1, (ctx) => {
      rect(ctx, 1, 0, 7, 5, CANDLE[50]);
      rect(ctx, 0, 1, 9, 3, CANDLE[50]);
      rect(ctx, 2, 5, 2, 2, CANDLE[50]);
      [2, 4, 6].forEach((x) => rect(ctx, x, 2, 1, 1, INK[700]));
    }),
    frameWidth: 9,
    frameHeight: 8,
    frames: 1,
  };
}

// ── Tiles and backdrops, per ward ───────────────────────────────────────────

/** Tile indices in a ward's tileset. */
export const TILE = { groundTop: 0, ground: 1, walkTop: 2, walk: 3 } as const;

const GROUND: Record<WardId, { top: string; line: string; fill: string; snow: string }> = {
  lowerRing: { top: INK[500], line: INK[700], fill: INK[700], snow: GLASS[200] },
  city: { top: INK[500], line: CANDLE[700], fill: INK[700], snow: CANDLE[200] },
  brinehook: { top: CANDLE[700], line: CANDLE[800], fill: INK[800], snow: GLASS[200] },
  millreach: { top: GLASS[200], line: GLASS[400], fill: CANDLE[800], snow: GLASS[100] },
  spire: { top: GLASS[400], line: GLASS[600], fill: GLASS[700], snow: GLASS[100] },
};

/** A 64×16 tileset: ground top, ground, walkway top, walkway support. */
export function tilesetArt(ward: WardId): HTMLCanvasElement {
  const g = GROUND[ward];
  const { canvas: c, ctx } = canvas(64, 16);
  // Ground top: cobbles (or planks, snow, glass) with a line of snow.
  rect(ctx, 0, 0, 16, 16, g.top);
  for (let x = 0; x < 16; x += 5) rect(ctx, x, 3, 1, 6, g.line);
  rect(ctx, 0, 9, 16, 1, g.line);
  for (let x = 2; x < 16; x += 5) rect(ctx, x, 10, 1, 6, g.line);
  rect(ctx, 0, 0, 16, 2, g.snow);
  // Ground below.
  rect(ctx, 16, 0, 16, 16, g.fill);
  rect(ctx, 19, 5, 2, 1, g.line);
  rect(ctx, 26, 11, 2, 1, g.line);
  // Walkway top: planks with a rail.
  rect(ctx, 32, 0, 16, 16, CANDLE[800]);
  rect(ctx, 32, 0, 16, 3, CANDLE[700]);
  rect(ctx, 32, 0, 16, 1, g.snow);
  for (let x = 35; x < 48; x += 6) rect(ctx, x, 3, 1, 13, INK[800]);
  // Walkway support.
  rect(ctx, 48, 0, 16, 16, INK[800]);
  rect(ctx, 50, 0, 2, 16, CANDLE[800]);
  rect(ctx, 60, 0, 2, 16, CANDLE[800]);
  return c;
}

export const VIEW_W = 320;
export const VIEW_H = 180;

/** Three looping 320×180 parallax layers for a ward: sky and far skyline, mid town, near fronts. */
export function backdropArt(ward: WardId, seed: number): HTMLCanvasElement[] {
  const random = rng(seed);
  const warm = ward === 'city' ? 0.8 : 0.12;
  const lit = () => (random() < warm ? [CANDLE[300], CANDLE[200], CANDLE[400]][between(random, 0, 2)]! : GLASS[900]);

  // Far: banded night sky, stars, the moon, and the Spire on the skyline.
  const far = canvas(VIEW_W, VIEW_H);
  [GLASS[950], GLASS[900], GLASS[800]].forEach((fill, i) => rect(far.ctx, 0, i * 40, VIEW_W, VIEW_H, fill));
  for (let i = 0; i < 60; i++) rect(far.ctx, between(random, 0, VIEW_W - 1), between(random, 0, 90), 1, 1, GLASS[200]);
  rect(far.ctx, 250, 22, 10, 10, GLASS[100]);
  rect(far.ctx, 252, 20, 6, 14, GLASS[100]);
  const skyline = ward === 'millreach' ? 128 : 112;
  for (let x = 0; x < VIEW_W; ) {
    const w = between(random, 10, 26);
    const h = ward === 'millreach' ? between(random, 4, 14) : between(random, 12, 40);
    rect(far.ctx, x, skyline - h, w, VIEW_H, GLASS[900]);
    x += w;
  }
  rect(far.ctx, 156, 40, 8, VIEW_H, GLASS[700]);
  rect(far.ctx, 158, 20, 4, 20, GLASS[600]);
  rect(far.ctx, 159, 10, 2, 10, GLASS[400]);

  // Mid: the town, windows lit by how warm the city is.
  const mid = canvas(VIEW_W, VIEW_H);
  if (ward === 'brinehook') {
    rect(mid.ctx, 0, 120, VIEW_W, VIEW_H, GLASS[950]);
    for (let i = 0; i < 4; i++) {
      const x = between(random, 10, VIEW_W - 40);
      rect(mid.ctx, x, 112, 30, 6, INK[800]);
      rect(mid.ctx, x + 14, 70, 2, 42, INK[700]);
      rect(mid.ctx, x + 4, 80, 22, 1, INK[700]);
    }
  }
  for (let x = 0; x < VIEW_W; ) {
    const w = between(random, 18, 34);
    const h = ward === 'millreach' ? between(random, 16, 28) : between(random, 30, 64);
    const top = 150 - h;
    rect(mid.ctx, x, top, w - 2, VIEW_H, ward === 'spire' ? GLASS[700] : GLASS[800]);
    if (ward === 'millreach') {
      rect(mid.ctx, x - 1, top - 3, w, 3, GLASS[200]);
    } else {
      rect(mid.ctx, x, top, w - 2, 1, GLASS[600]);
    }
    for (let wy = top + 5; wy < 140; wy += 9) {
      for (let wx = x + 3; wx < x + w - 5; wx += 6) rect(mid.ctx, wx, wy, 2, 3, lit());
    }
    x += w;
  }

  // Near: shopfronts and lamps close to the street, sparse so the street reads.
  const near = canvas(VIEW_W, VIEW_H);
  for (let i = 0; i < 5; i++) {
    const x = i * 64 + between(random, 0, 24);
    const w = between(random, 24, 36);
    rect(near.ctx, x, 104, w, 56, ward === 'spire' ? GLASS[600] : GLASS[700]);
    rect(near.ctx, x - 2, 102, w + 4, 3, ward === 'millreach' ? GLASS[200] : INK[800]);
    rect(near.ctx, x + 4, 116, w - 8, 14, lit());
    rect(near.ctx, x + w / 2 - 2, 140, 5, 20, INK[800]);
  }
  for (let i = 0; i < 3; i++) {
    const x = 40 + i * 110;
    rect(near.ctx, x, 120, 1, 40, INK[700]);
    rect(near.ctx, x - 2, 116, 5, 5, ward === 'city' ? CANDLE[300] : GLASS[300]);
  }
  return [far.canvas, mid.canvas, near.canvas];
}
