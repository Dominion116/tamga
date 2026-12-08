import { useEffect, useRef } from 'react';
import type { Expression, NpcId } from '@tamga/content';
import { NPC_NAMES } from '@tamga/content';
import { CANDLE, GLASS, INK } from '../../phaser/art';
import styles from './CharacterPortrait.module.css';

/*
 * The dialogue portraits (PRD §5.7): 48×48, painted on a canvas from a short description of each
 * person, with four expressions. Original pixel art in the palette (§5.1); replaced by the drawn
 * portraits when the art pass lands, without changing this component's props.
 */

type Headwear = 'hood' | 'bun' | 'cap' | 'slick' | 'shawl' | 'band' | 'short' | 'curls';

interface Look {
  bg: string;
  skin: string;
  hair: string;
  coat: string;
  trim: string;
  head: Headwear;
  glasses?: boolean;
  beard?: boolean;
  child?: boolean;
}

const LOOKS: Record<Exclude<NpcId, 'ledger'>, Look> = {
  wren: { bg: GLASS[800], skin: CANDLE[400], hair: INK[800], coat: CANDLE[600], trim: CANDLE[300], head: 'hood' },
  tamsin: { bg: CANDLE[800], skin: INK[200], hair: GLASS[200], coat: CANDLE[700], trim: CANDLE[300], head: 'bun', glasses: true },
  orrin: { bg: CANDLE[700], skin: CANDLE[400], hair: GLASS[200], coat: CANDLE[300], trim: CANDLE[100], head: 'short', beard: true },
  silas: { bg: GLASS[700], skin: INK[200], hair: INK[800], coat: INK[200], trim: GLASS[400], head: 'slick' },
  ossery: { bg: CANDLE[800], skin: CANDLE[500], hair: GLASS[200], coat: INK[500], trim: CANDLE[300], head: 'shawl' },
  marrow: { bg: GLASS[800], skin: CANDLE[500], hair: INK[700], coat: GLASS[700], trim: CANDLE[300], head: 'short', beard: true },
  grell: { bg: GLASS[700], skin: CANDLE[200], hair: INK[500], coat: GLASS[500], trim: GLASS[200], head: 'cap' },
  hesper: { bg: CANDLE[800], skin: INK[200], hair: CANDLE[600], coat: '#3f8f5a', trim: CANDLE[200], head: 'curls' },
  pell: { bg: GLASS[800], skin: CANDLE[200], hair: INK[700], coat: GLASS[600], trim: CANDLE[300], head: 'cap' },
  tuck: { bg: CANDLE[800], skin: CANDLE[400], hair: INK[700], coat: CANDLE[700], trim: CANDLE[200], head: 'band' },
  nell: { bg: CANDLE[700], skin: CANDLE[200], hair: CANDLE[600], coat: GLASS[600], trim: CANDLE[400], head: 'curls', child: true },
};

type Ctx = CanvasRenderingContext2D;

function px(ctx: Ctx, x: number, y: number, w: number, h: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}

/** Eyes, brows and mouth, centred on the face at (cx, eyeY). */
function face(ctx: Ctx, cx: number, eyeY: number, expression: Expression, ink: string) {
  const lx = cx - 5;
  const rx = cx + 3;
  if (expression === 'smile') {
    px(ctx, lx, eyeY + 1, 2, 1, ink);
    px(ctx, rx, eyeY + 1, 2, 1, ink);
    px(ctx, lx - 1, eyeY, 1, 1, ink);
    px(ctx, rx + 2, eyeY, 1, 1, ink);
  } else {
    px(ctx, lx, eyeY, 2, 2, ink);
    px(ctx, rx, eyeY, 2, 2, ink);
  }
  if (expression === 'worried') {
    px(ctx, lx - 1, eyeY - 2, 2, 1, ink);
    px(ctx, lx + 1, eyeY - 3, 2, 1, ink);
    px(ctx, rx, eyeY - 3, 2, 1, ink);
    px(ctx, rx + 2, eyeY - 2, 2, 1, ink);
  } else if (expression === 'stern') {
    px(ctx, lx - 1, eyeY - 3, 2, 1, ink);
    px(ctx, lx + 1, eyeY - 2, 2, 1, ink);
    px(ctx, rx, eyeY - 2, 2, 1, ink);
    px(ctx, rx + 2, eyeY - 3, 2, 1, ink);
  }
  const my = eyeY + 7;
  if (expression === 'smile') {
    px(ctx, cx - 3, my - 1, 1, 1, ink);
    px(ctx, cx - 2, my, 5, 1, ink);
    px(ctx, cx + 3, my - 1, 1, 1, ink);
  } else if (expression === 'worried') {
    px(ctx, cx - 2, my, 1, 1, ink);
    px(ctx, cx - 1, my - 1, 3, 1, ink);
    px(ctx, cx + 2, my, 1, 1, ink);
  } else if (expression === 'stern') {
    px(ctx, cx - 3, my, 7, 1, ink);
  } else {
    px(ctx, cx - 2, my, 5, 1, ink);
  }
}

function paintPerson(ctx: Ctx, look: Look, expression: Expression) {
  const ink = INK[950];
  const s = look.child ? 4 : 0;
  px(ctx, 0, 0, 48, 48, look.bg);
  // Shoulders and coat.
  px(ctx, 7, 38 + s / 2, 34, 12, INK[950]);
  px(ctx, 8, 39 + s / 2, 32, 10, look.coat);
  px(ctx, 22, 39 + s / 2, 4, 10, look.trim);
  // Hood or shawl behind the head.
  if (look.head === 'hood' || look.head === 'shawl') {
    px(ctx, 11, 7 + s, 26, 33 - s, INK[950]);
    px(ctx, 12, 8 + s, 24, 31 - s, look.coat);
  }
  // Neck and head.
  px(ctx, 21, 32 + s, 6, 7, look.skin);
  px(ctx, 14, 11 + s, 20, 23 - s, INK[950]);
  px(ctx, 15, 12 + s, 18, 21 - s, look.skin);
  // Hair and headwear.
  switch (look.head) {
    case 'hood':
      px(ctx, 14, 9 + s, 20, 5, look.coat);
      px(ctx, 15, 14 + s, 18, 2, look.hair);
      px(ctx, 12, 8 + s, 24, 1, look.trim);
      break;
    case 'shawl':
      px(ctx, 14, 9 + s, 20, 5, look.coat);
      px(ctx, 16, 14 + s, 16, 2, look.hair);
      break;
    case 'bun':
      px(ctx, 14, 10 + s, 20, 6, look.hair);
      px(ctx, 19, 5 + s, 10, 6, INK[950]);
      px(ctx, 20, 6 + s, 8, 5, look.hair);
      px(ctx, 14, 16 + s, 2, 8, look.hair);
      px(ctx, 32, 16 + s, 2, 8, look.hair);
      break;
    case 'cap':
      px(ctx, 13, 8 + s, 22, 7, INK[950]);
      px(ctx, 14, 9 + s, 20, 5, look.coat);
      px(ctx, 12, 14 + s, 24, 2, INK[800]);
      px(ctx, 23, 10 + s, 3, 3, look.trim);
      break;
    case 'slick':
      px(ctx, 14, 10 + s, 20, 6, look.hair);
      px(ctx, 14, 16 + s, 2, 6, look.hair);
      px(ctx, 26, 12 + s, 6, 1, GLASS[400]);
      break;
    case 'band':
      px(ctx, 14, 10 + s, 20, 5, look.hair);
      px(ctx, 14, 15 + s, 20, 2, look.trim);
      break;
    case 'curls':
      for (let x = 13; x < 35; x += 3) px(ctx, x, 9 + s + ((x / 3) % 2), 3, 5, look.hair);
      px(ctx, 13, 14 + s, 3, 10, look.hair);
      px(ctx, 32, 14 + s, 3, 10, look.hair);
      break;
    case 'short':
      px(ctx, 14, 10 + s, 20, 5, look.hair);
      break;
  }
  if (look.beard) {
    px(ctx, 15, 27 + s, 18, 7, look.hair);
    px(ctx, 21, 28 + s, 6, 1, look.skin);
  }
  const eyeY = 21 + s;
  face(ctx, 24, eyeY, expression, ink);
  if (look.beard) px(ctx, 21, eyeY + 7, 7, 1, ink);
  if (look.glasses) {
    ctx.strokeStyle = CANDLE[300];
    ctx.lineWidth = 1;
    ctx.strokeRect(17.5, eyeY - 1.5, 5, 5);
    ctx.strokeRect(25.5, eyeY - 1.5, 5, 5);
    px(ctx, 23, eyeY, 2, 1, CANDLE[300]);
  }
}

/** Ledger: a brass-and-glass owl with one lens for an eye. */
function paintOwl(ctx: Ctx, expression: Expression) {
  px(ctx, 0, 0, 48, 48, GLASS[900]);
  px(ctx, 11, 9, 26, 39, INK[950]);
  px(ctx, 12, 10, 24, 38, GLASS[500]);
  px(ctx, 16, 30, 16, 18, GLASS[300]);
  for (let y = 32; y < 46; y += 4) for (let x = 18; x < 30; x += 4) px(ctx, x, y, 2, 1, GLASS[500]);
  // Ear tufts.
  px(ctx, 11, 5, 4, 6, INK[950]);
  px(ctx, 33, 5, 4, 6, INK[950]);
  px(ctx, 12, 6, 2, 5, GLASS[500]);
  px(ctx, 34, 6, 2, 5, GLASS[500]);
  // The plain eye, and the lens: brass ring, glass, a glint.
  px(ctx, 14, 15, 9, 9, GLASS[200]);
  const lid = expression === 'stern' ? 3 : expression === 'smile' ? 1 : 0;
  px(ctx, 17, 18 + lid, 3, 3 - lid, INK[950]);
  if (lid) px(ctx, 14, 15, 9, lid + 2, GLASS[500]);
  px(ctx, 24, 13, 12, 12, CANDLE[300]);
  px(ctx, 26, 15, 8, 8, GLASS[100]);
  px(ctx, 28, 17, 4, 4, GLASS[400]);
  px(ctx, 27, 16, 2, 1, '#ffffff');
  if (expression === 'worried') px(ctx, 24, 12, 12, 1, INK[950]);
  // Beak.
  px(ctx, 22, 24, 4, 3, CANDLE[400]);
  px(ctx, 23, 27, 2, 2, CANDLE[600]);
}

/** `size` is in art pixels; the painting is always 48×48 and scales by whole steps where it can. */
export function CharacterPortrait({ npc, expression = 'neutral', size = 48 }: { npc: NpcId; expression?: Expression; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 48, 48);
    if (npc === 'ledger') paintOwl(ctx, expression);
    else paintPerson(ctx, LOOKS[npc], expression);
  }, [npc, expression]);
  return (
    <canvas
      ref={ref}
      width={48}
      height={48}
      className={styles.portrait}
      style={size === 48 ? undefined : { width: `calc(${size} * var(--px))`, height: `calc(${size} * var(--px))` }}
      role="img"
      aria-label={`${NPC_NAMES[npc]}, ${expression === 'neutral' ? 'calm' : expression}`}
    />
  );
}
