import { between, rng } from '../../art/rng';
import type { Ctx } from '../../phaser/art';
import { CANDLE, canvas, GLASS, INK, npcArt, rect, wrenArt } from '../../phaser/art';

/*
 * The landing page's scenery, painted once from fixed seeds in the glass, candle and ink palettes
 * (PRD §5.1). Each piece is a tile that repeats sideways, so the page fills any window width.
 * Sizes here are in art pixels and match the background sizes in Landing.module.css.
 */

function tile(w: number, h: number, paint: (ctx: Ctx) => void): string {
  const { canvas: c, ctx } = canvas(w, h);
  paint(ctx);
  return `url(${c.toDataURL()})`;
}

interface RowSpec {
  seed: number;
  minH: number;
  maxH: number;
  body: string;
  edge: string;
  lit: number;
  windows: readonly string[];
}

function houses(ctx: Ctx, w: number, h: number, spec: RowSpec) {
  const random = rng(spec.seed);
  let x = 0;
  while (x < w) {
    const bw = Math.min(between(random, 14, 30), w - x);
    const top = h - between(random, spec.minH, spec.maxH);
    rect(ctx, x, top, bw, h - top, spec.body);
    rect(ctx, x, top, bw, 1, spec.edge);
    // Some roofs step up to a chimney, so the line of the city is not all flat tops.
    if (bw > 18 && random() < 0.5) {
      rect(ctx, x + 4, top - 3, bw - 8, 3, spec.body);
      rect(ctx, x + 4, top - 3, bw - 8, 1, spec.edge);
      rect(ctx, x + bw - 9, top - 7, 3, 4, spec.body);
    }
    for (let wy = top + 4; wy < h - 3; wy += 6) {
      for (let wx = x + 3; wx < x + bw - 3; wx += 5) {
        if (random() < spec.lit) rect(ctx, wx, wy, 2, 3, spec.windows[Math.floor(random() * spec.windows.length)] ?? spec.edge);
      }
    }
    x += bw;
  }
}

/** 640×112. The Spire stands between the two rows of houses, 52 px right of the middle. */
const SPIRE = 372;

function city(ctx: Ctx, rows: readonly [RowSpec, RowSpec]) {
  houses(ctx, 640, 112, rows[0]);
  rect(ctx, SPIRE - 1, 0, 2, 16, GLASS[300]);
  rect(ctx, SPIRE - 2, 16, 4, 22, GLASS[400]);
  rect(ctx, SPIRE - 4, 38, 8, 30, GLASS[500]);
  rect(ctx, SPIRE - 6, 68, 12, 44, GLASS[600]);
  rect(ctx, SPIRE - 1, 16, 1, 96, GLASS[200]);
  houses(ctx, 640, 112, rows[1]);
}

const BRICK_W = 16;
const BRICK_H = 8;

function brick(ctx: Ctx, x: number, y: number, w: number, face: string, light: string, joint: string) {
  rect(ctx, x, y, w, BRICK_H, joint);
  rect(ctx, x, y, w - 1, BRICK_H - 1, face);
  rect(ctx, x, y, w - 1, 1, light);
}

function snowTop(ctx: Ctx, w: number, seed: number) {
  const random = rng(seed);
  rect(ctx, 0, 0, w, 2, GLASS[100]);
  for (let x = 0; x < w; x += 4) rect(ctx, x, 2, 4, between(random, 0, 2), GLASS[200]);
}

/** 320×40: the wall the hero stands on. Its lower rows have lost half their bricks. */
function ledge(ctx: Ctx) {
  const random = rng(19);
  for (let row = 0; row < 5; row++) {
    const keep = [1, 1, 0.7, 0.65, 0.6][row] ?? 0;
    for (let x = 0; x < 320; x += BRICK_W / 2) {
      // Below the second row the wall breaks up in half bricks, each hanging from one above it.
      if (row >= 2) {
        const above = ctx.getImageData(x + 2, row * BRICK_H - 4, 1, 1).data[3] ?? 0;
        if (above === 0 || random() > keep) continue;
        brick(ctx, x, row * BRICK_H, BRICK_W / 2, GLASS[700], GLASS[600], GLASS[950]);
      } else if ((x / 8 + row) % 2 === 0) {
        const face = random() < 0.25 ? GLASS[500] : GLASS[600];
        brick(ctx, x, row * BRICK_H, BRICK_W, face, GLASS[400], GLASS[950]);
        if (x + BRICK_W > 320) brick(ctx, x - 320, row * BRICK_H, BRICK_W, face, GLASS[400], GLASS[950]);
      }
    }
  }
  snowTop(ctx, 320, 29);
}

/** 320×32: the street at the foot of the page, in warm brick over dark stone. */
function street(ctx: Ctx) {
  const random = rng(43);
  for (let row = 0; row < 4; row++) {
    for (let x = row % 2 ? -8 : 0; x < 320; x += BRICK_W) {
      const warm = row < 2;
      const face = warm ? (random() < 0.3 ? CANDLE[500] : CANDLE[600]) : GLASS[800];
      brick(ctx, x, row * BRICK_H, BRICK_W, face, warm ? CANDLE[400] : GLASS[700], warm ? CANDLE[800] : GLASS[950]);
    }
  }
  snowTop(ctx, 320, 53);
}

/** 160×96: a lamp post, and a string of lanterns hanging to the next one. */
function lanterns(ctx: Ctx) {
  for (let x = 0; x < 160; x++) {
    const t = (x - 80) / 80;
    const y = 10 + Math.round(26 * (1 - t * t));
    rect(ctx, x, y, 1, 1, INK[950]);
    if (x % 20 === 10) {
      rect(ctx, x - 1, y + 1, 3, 1, INK[950]);
      rect(ctx, x - 2, y + 2, 5, 5, CANDLE[300]);
      rect(ctx, x - 1, y + 3, 3, 3, CANDLE[50]);
      rect(ctx, x - 1, y + 7, 3, 1, CANDLE[700]);
    }
  }
  // The post sits across the tile's edge, half on each side, so the string meets it at both ends.
  for (const x of [0, 160]) {
    rect(ctx, x - 2, 8, 4, 88, INK[950]);
    rect(ctx, x - 1, 10, 1, 86, INK[500]);
    rect(ctx, x - 4, 90, 8, 6, INK[950]);
    rect(ctx, x - 5, 8, 10, 2, INK[950]);
    rect(ctx, x - 4, 1, 8, 7, INK[950]);
    rect(ctx, x - 3, 2, 6, 5, CANDLE[200]);
    rect(ctx, x - 2, 0, 4, 1, INK[950]);
  }
}

function specks(ctx: Ctx, w: number, h: number, seed: number, count: number, colours: readonly string[]) {
  const random = rng(seed);
  for (let i = 0; i < count; i++) rect(ctx, between(random, 0, w - 1), between(random, 0, h - 1), 1, 1, colours[i % colours.length] ?? GLASS[100]);
}

/** 8×16: `from` thinning out over whatever is behind it, in an ordered 4×4 pattern. Never a gradient. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export function ditherTile(from: string): string {
  return tile(8, 16, (ctx) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 8; x++) if ((BAYER[(y % 4) * 4 + (x % 4)] ?? 0) >= y) rect(ctx, x, y, 1, 1, from);
    }
  });
}

function paintAll() {
  const cold = [GLASS[300], GLASS[200], CANDLE[300]];
  const warm = [CANDLE[300], CANDLE[200], CANDLE[400]];
  return {
    nightCity: tile(640, 112, (ctx) =>
      city(ctx, [
        { seed: 11, minH: 36, maxH: 74, body: GLASS[700], edge: GLASS[500], lit: 0.16, windows: [GLASS[400], GLASS[300]] },
        { seed: 23, minH: 16, maxH: 42, body: GLASS[900], edge: GLASS[600], lit: 0.28, windows: cold },
      ]),
    ),
    warmCity: tile(640, 112, (ctx) =>
      city(ctx, [
        { seed: 31, minH: 36, maxH: 74, body: CANDLE[700], edge: CANDLE[400], lit: 0.4, windows: warm },
        { seed: 47, minH: 16, maxH: 42, body: CANDLE[800], edge: CANDLE[500], lit: 0.65, windows: warm },
      ]),
    ),
    ledge: tile(320, 40, ledge),
    street: tile(320, 32, street),
    lanterns: tile(160, 96, lanterns),
    stars: tile(320, 120, (ctx) => specks(ctx, 320, 120, 5, 46, [GLASS[200], GLASS[400], GLASS[300]])),
    snow: tile(160, 160, (ctx) => specks(ctx, 160, 160, 71, 34, [GLASS[100], GLASS[200], GLASS[300]])),
    // The people are the game's own sprites, so the page shows what you will play.
    wren: `url(${wrenArt().canvas.toDataURL()})`,
    tamsin: `url(${npcArt(CANDLE[600]).canvas.toDataURL()})`,
  };
}

let painted: ReturnType<typeof paintAll> | null = null;

/** Painted on first use, then kept. */
export function landingArt(): ReturnType<typeof paintAll> {
  painted ??= paintAll();
  return painted;
}
