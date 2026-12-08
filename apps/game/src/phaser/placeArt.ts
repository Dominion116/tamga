import type { LocationId } from '@tamga/content';
import { between, rng } from '../art/rng';
import type { Ctx } from './art';
import { canvas, CANDLE, GLASS, INK, rect, VIEW_H, VIEW_W } from './art';

/*
 * Hand-placed backdrops for the places the story opens in (PRD Phase 6): Hask & Daughter, Post &
 * Pastimes (Tamsin's shop, seen from inside) and Market Row in the Night Market. Each is three
 * looping 320×180 parallax layers, like the ward backdrops in art.ts, drawn shape by shape rather
 * than generated. Original art, palette colours only (PRD §5.1). Every other place keeps its
 * ward's backdrop until its chapter's art pass.
 */

/** The street's ground starts here; anything lower is hidden behind the floor tiles. */
const FLOOR = 160;

type Layers = [HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement];

/** Places with their own art, and whether they are indoors (floorboards instead of cobbles). */
export const PLACE_ART: Partial<Record<LocationId, { interior: boolean; paint: () => Layers }>> = {
  'hask-and-daughter': { interior: true, paint: haskAndDaughter },
  'market-row': { interior: false, paint: marketRow },
};

function line(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, fill: string) {
  // A 1-px pixel line (Bresenham), for strings and ropes.
  let x = x0;
  let y = y0;
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    rect(ctx, x, y, 1, 1, fill);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}

/** A soft glow: stacked squares fading out, in the palette's steps rather than a gradient. */
function glow(ctx: Ctx, cx: number, cy: number, r: number, color: string) {
  ctx.globalAlpha = 0.12;
  for (let i = r; i > 0; i -= Math.max(2, Math.floor(r / 4))) rect(ctx, cx - i, cy - i, i * 2, i * 2, color);
  ctx.globalAlpha = 1;
}

// ── Hask & Daughter, Post & Pastimes ─────────────────────────────────────────

function haskAndDaughter(): Layers {
  const random = rng(11);

  // Far: the back wall. Dark panelling, a wainscot, and the shop window on the snowy street.
  const far = canvas(VIEW_W, VIEW_H);
  rect(far.ctx, 0, 0, VIEW_W, VIEW_H, CANDLE[800]);
  for (let x = 0; x < VIEW_W; x += 12) rect(far.ctx, x, 0, 1, FLOOR, INK[800]);
  rect(far.ctx, 0, 118, VIEW_W, 2, CANDLE[700]);
  rect(far.ctx, 0, 120, VIEW_W, 40, INK[700]);
  for (let x = 6; x < VIEW_W; x += 24) rect(far.ctx, x, 126, 16, 28, INK[800]);
  // The window: night outside, snow falling, the lamp across the street.
  const wx = 196;
  rect(far.ctx, wx - 4, 30, 88, 84, CANDLE[700]);
  rect(far.ctx, wx, 34, 80, 76, GLASS[900]);
  rect(far.ctx, wx, 92, 80, 18, GLASS[800]);
  rect(far.ctx, wx, 90, 80, 2, GLASS[200]);
  glow(far.ctx, wx + 58, 58, 14, CANDLE[300]);
  rect(far.ctx, wx + 57, 56, 3, 4, CANDLE[200]);
  rect(far.ctx, wx + 58, 60, 1, 30, INK[700]);
  for (let i = 0; i < 26; i++) rect(far.ctx, wx + between(random, 1, 78), 35 + between(random, 0, 72), 1, 1, GLASS[200]);
  rect(far.ctx, wx + 39, 34, 2, 76, CANDLE[700]);
  rect(far.ctx, wx, 70, 80, 2, CANDLE[700]);
  rect(far.ctx, wx - 6, 112, 92, 3, CANDLE[600]);
  // The sign board over the window, in the shop's colours.
  rect(far.ctx, wx + 4, 14, 72, 12, CANDLE[600]);
  rect(far.ctx, wx + 6, 16, 68, 8, CANDLE[700]);
  for (let x = wx + 10; x < wx + 70; x += 5) rect(far.ctx, x, 19, 3, 2, CANDLE[300]);
  // A framed print of the Moon Well, and the shop clock.
  rect(far.ctx, 44, 40, 34, 26, CANDLE[600]);
  rect(far.ctx, 46, 42, 30, 22, GLASS[800]);
  rect(far.ctx, 55, 52, 12, 8, INK[500]);
  rect(far.ctx, 57, 50, 8, 2, GLASS[300]);
  rect(far.ctx, 128, 46, 14, 14, CANDLE[700]);
  rect(far.ctx, 130, 48, 10, 10, CANDLE[100]);
  rect(far.ctx, 134, 49, 1, 5, INK[800]);
  rect(far.ctx, 135, 53, 3, 1, INK[800]);

  // Mid: the post shelves. Pigeonholes of glass slates, parcels on string, and the pastimes:
  // dice cups, boxed boards, a stack of game tins.
  const mid = canvas(VIEW_W, VIEW_H);
  const shelf = (x: number, w: number) => {
    rect(mid.ctx, x, 52, w, FLOOR - 52, CANDLE[700]);
    rect(mid.ctx, x + 2, 54, w - 4, FLOOR - 56, INK[800]);
    for (let y = 54; y < FLOOR - 4; y += 22) {
      rect(mid.ctx, x + 2, y + 20, w - 4, 2, CANDLE[600]);
      for (let px = x + 4; px < x + w - 6; px += 7) {
        const pick = random();
        if (pick < 0.45) {
          // A glass slate standing in its pigeonhole.
          rect(mid.ctx, px, y + 8, 5, 12, GLASS[400]);
          rect(mid.ctx, px + 1, y + 9, 1, 10, GLASS[100]);
        } else if (pick < 0.7) {
          // A parcel in brown paper and string.
          rect(mid.ctx, px, y + 12, 6, 8, CANDLE[500]);
          rect(mid.ctx, px + 2, y + 12, 1, 8, CANDLE[100]);
          rect(mid.ctx, px, y + 15, 6, 1, CANDLE[100]);
        } else if (pick < 0.85) {
          // A boxed game.
          rect(mid.ctx, px, y + 14, 6, 6, GLASS[600]);
          rect(mid.ctx, px + 1, y + 15, 4, 1, CANDLE[300]);
        }
      }
    }
    rect(mid.ctx, x - 2, 50, w + 4, 3, CANDLE[600]);
  };
  shelf(8, 56);
  shelf(104, 48);
  // A dice cup and loose dice on the low cabinet between the shelves.
  rect(mid.ctx, 70, 128, 28, FLOOR - 128, CANDLE[700]);
  rect(mid.ctx, 70, 128, 28, 2, CANDLE[600]);
  rect(mid.ctx, 76, 118, 7, 10, CANDLE[800]);
  rect(mid.ctx, 77, 117, 5, 1, CANDLE[600]);
  rect(mid.ctx, 87, 124, 4, 4, CANDLE[100]);
  rect(mid.ctx, 88, 125, 1, 1, INK[800]);
  rect(mid.ctx, 92, 125, 3, 3, CANDLE[100]);

  // Near: the ceiling beam and the shop lamps hanging from it, warm against the cold window.
  const near = canvas(VIEW_W, VIEW_H);
  rect(near.ctx, 0, 0, VIEW_W, 9, INK[800]);
  rect(near.ctx, 0, 9, VIEW_W, 2, CANDLE[800]);
  for (const x of [36, 156, 292]) {
    rect(near.ctx, x, 11, 1, 18, INK[700]);
    glow(near.ctx, x, 34, 18, CANDLE[300]);
    rect(near.ctx, x - 4, 28, 9, 2, INK[800]);
    rect(near.ctx, x - 3, 30, 7, 7, CANDLE[300]);
    rect(near.ctx, x - 1, 31, 3, 4, CANDLE[100]);
    rect(near.ctx, x - 4, 37, 9, 2, INK[800]);
  }
  // Tamsin's coat on its peg, and a string of tags.
  rect(near.ctx, 250, 70, 10, 2, INK[800]);
  rect(near.ctx, 249, 72, 12, 26, CANDLE[600]);
  rect(near.ctx, 253, 72, 4, 4, CANDLE[700]);
  line(near.ctx, 60, 14, 120, 22, INK[500]);
  for (let x = 66; x < 118; x += 10) rect(near.ctx, x, 16 + Math.round((x - 60) / 7.5), 3, 4, CANDLE[100]);
  return [far.canvas, mid.canvas, near.canvas];
}

// ── Market Row, the Night Market ─────────────────────────────────────────────

function marketRow(): Layers {
  const random = rng(29);

  // Far: the night over the Lower Ring, the Spire, and the carousel with no horses.
  const far = canvas(VIEW_W, VIEW_H);
  [GLASS[950], GLASS[900], GLASS[800]].forEach((fill, i) => rect(far.ctx, 0, i * 44, VIEW_W, VIEW_H, fill));
  for (let i = 0; i < 50; i++) rect(far.ctx, between(random, 0, VIEW_W - 1), between(random, 0, 80), 1, 1, GLASS[200]);
  rect(far.ctx, 268, 20, 9, 9, GLASS[100]);
  rect(far.ctx, 270, 18, 5, 13, GLASS[100]);
  for (let x = 0; x < VIEW_W; x += 18) rect(far.ctx, x, 108 - between(random, 4, 18), 18, VIEW_H, GLASS[900]);
  rect(far.ctx, 196, 30, 8, VIEW_H, GLASS[700]);
  rect(far.ctx, 198, 12, 4, 18, GLASS[600]);
  rect(far.ctx, 199, 4, 2, 8, GLASS[400]);
  // The carousel: a striped canopy, bare poles, no horses.
  const cx = 70;
  rect(far.ctx, cx - 30, 72, 60, 4, GLASS[600]);
  for (let i = 0; i < 6; i++) rect(far.ctx, cx - 26 + i * 9, 64 + Math.abs(i - 2.5) * 2, 9, 8, i % 2 ? GLASS[500] : GLASS[300]);
  rect(far.ctx, cx - 1, 54, 2, 10, GLASS[500]);
  for (let x = cx - 24; x <= cx + 24; x += 8) rect(far.ctx, x, 76, 1, 32, GLASS[500]);
  rect(far.ctx, cx - 30, 108, 60, 3, GLASS[600]);

  // Mid: the row of stalls, boarded up and cold, but one at the end glowing gold.
  const mid = canvas(VIEW_W, VIEW_H);
  const stall = (x: number, gold: boolean) => {
    const w = 52;
    const top = 92;
    const [a, b] = gold ? [CANDLE[600], CANDLE[300]] : [GLASS[700], GLASS[500]];
    if (gold) glow(mid.ctx, x + w / 2, 126, 34, CANDLE[300]);
    rect(mid.ctx, x, top, 3, FLOOR - top, INK[700]);
    rect(mid.ctx, x + w - 3, top, 3, FLOOR - top, INK[700]);
    // The awning: stripes, scalloped hem.
    for (let i = 0; i < w; i += 6) rect(mid.ctx, x + i, top - 10, 6, 10, (i / 6) % 2 ? a : b);
    for (let i = 0; i < w; i += 6) rect(mid.ctx, x + i + 1, top, 4, 2, (i / 6) % 2 ? a : b);
    rect(mid.ctx, x - 2, top - 12, w + 4, 2, INK[800]);
    if (gold) {
      // Open: the counter lit, a candle, dice in a row.
      rect(mid.ctx, x + 3, top + 2, w - 6, 26, CANDLE[800]);
      rect(mid.ctx, x + 3, top + 28, w - 6, 4, CANDLE[600]);
      rect(mid.ctx, x + 3, top + 32, w - 6, FLOOR - top - 32, CANDLE[700]);
      rect(mid.ctx, x + 24, top + 18, 2, 10, CANDLE[100]);
      rect(mid.ctx, x + 24, top + 15, 2, 3, CANDLE[300]);
      for (let i = 0; i < 4; i++) rect(mid.ctx, x + 8 + i * 4, top + 25, 3, 3, CANDLE[100]);
    } else {
      // Shut: boards across, and a cross-plank.
      rect(mid.ctx, x + 3, top + 2, w - 6, FLOOR - top - 2, INK[800]);
      for (let y = top + 4; y < FLOOR - 2; y += 7) rect(mid.ctx, x + 3, y, w - 6, 5, INK[700]);
      line(mid.ctx, x + 5, top + 6, x + w - 6, FLOOR - 10, INK[500]);
    }
  };
  stall(4, false);
  stall(66, false);
  stall(128, false);
  stall(190, false);
  stall(256, true);

  // Near: strings of glass lanterns burning cold, and Tuck's noodle cart with its steam.
  const near = canvas(VIEW_W, VIEW_H);
  for (const [x0, x1] of [
    [0, 110],
    [110, 220],
    [220, 320],
  ] as const) {
    const sag = 12;
    for (let x = x0; x < x1; x += 1) {
      const t = (x - x0) / (x1 - x0);
      rect(near.ctx, x, 18 + Math.round(4 * sag * t * (1 - t)), 1, 1, INK[500]);
    }
    for (let x = x0 + 12; x < x1 - 6; x += 18) {
      const t = (x - x0) / (x1 - x0);
      const y = 19 + Math.round(4 * sag * t * (1 - t));
      rect(near.ctx, x, y, 1, 3, INK[500]);
      rect(near.ctx, x - 2, y + 3, 5, 6, GLASS[300]);
      rect(near.ctx, x - 1, y + 4, 1, 4, GLASS[100]);
    }
  }
  const cart = 150;
  rect(near.ctx, cart, 132, 40, 20, CANDLE[700]);
  rect(near.ctx, cart, 130, 40, 3, CANDLE[600]);
  rect(near.ctx, cart + 2, 112, 2, 20, INK[700]);
  rect(near.ctx, cart + 36, 112, 2, 20, INK[700]);
  rect(near.ctx, cart - 2, 108, 44, 5, CANDLE[600]);
  rect(near.ctx, cart + 6, 152, 8, 8, INK[800]);
  rect(near.ctx, cart + 26, 152, 8, 8, INK[800]);
  glow(near.ctx, cart + 20, 128, 16, CANDLE[300]);
  rect(near.ctx, cart + 14, 124, 12, 6, INK[700]);
  for (let i = 0; i < 9; i++) rect(near.ctx, cart + 15 + between(random, 0, 10), 104 - i * 4, 2, 2, GLASS[200]);
  return [far.canvas, mid.canvas, near.canvas];
}

/** Floorboards and loft planks for interiors, in the same 64×16 layout as tilesetArt. */
export function interiorTilesetArt(): HTMLCanvasElement {
  const { canvas: c, ctx } = canvas(64, 16);
  rect(ctx, 0, 0, 16, 16, CANDLE[700]);
  rect(ctx, 0, 0, 16, 1, CANDLE[500]);
  for (const y of [5, 10]) rect(ctx, 0, y, 16, 1, CANDLE[800]);
  rect(ctx, 6, 1, 1, 4, CANDLE[800]);
  rect(ctx, 12, 6, 1, 4, CANDLE[800]);
  rect(ctx, 3, 11, 1, 5, CANDLE[800]);
  rect(ctx, 16, 0, 16, 16, CANDLE[800]);
  rect(ctx, 20, 6, 3, 1, INK[700]);
  rect(ctx, 32, 0, 16, 16, CANDLE[600]);
  rect(ctx, 32, 0, 16, 2, CANDLE[400]);
  for (let x = 37; x < 48; x += 6) rect(ctx, x, 2, 1, 14, CANDLE[800]);
  rect(ctx, 48, 0, 16, 16, INK[800]);
  rect(ctx, 50, 0, 2, 16, CANDLE[700]);
  rect(ctx, 60, 0, 2, 16, CANDLE[700]);
  return c;
}
