import { glyphRows } from '../../components/ui';
import type { SealedResult } from '../../state/progress';

/**
 * Draws the shareable Proof Card image (PRD §5.13): 1200×630, the size X uses for link cards.
 * Everything is drawn with whole-pixel rectangles and the game's own fonts, in its palette.
 */
export const PROOF_W = 1200;
export const PROOF_H = 630;

export interface ProofImageInput {
  /** e.g. "Chapter I — Complete". */
  heading: string;
  title: string;
  results: readonly SealedResult[];
  sealsOpened: readonly number[];
  site: string;
}

const C = {
  night: '#0a1320',
  glass: '#0e1a2b',
  glassLine: '#345577',
  glassText: '#cfe4ef',
  glassDim: '#78a3c2',
  brass: '#f2b950',
  brassLight: '#f8d98a',
  wax: '#4a1712',
  waxEdge: '#7a2418',
  inkWax: '#2c2936',
};

export function shortHash(hash: string): string {
  return `${hash.slice(0, 6)}…${hash.slice(-4)}`;
}

/** An octagon of size s at (x, y), built from rectangles so its edges stay hard. */
function octagon(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, fill: string) {
  const cut = Math.round(s * 0.3);
  ctx.fillStyle = fill;
  ctx.fillRect(x + cut, y, s - 2 * cut, s);
  ctx.fillRect(x, y + cut, s, s - 2 * cut);
  for (let i = 0; i < cut; i++) {
    const inset = cut - i;
    ctx.fillRect(x + inset, y + i, s - 2 * inset, 1);
    ctx.fillRect(x + inset, y + s - 1 - i, s - 2 * inset, 1);
  }
}

function glyph(ctx: CanvasRenderingContext2D, rows: readonly string[], x: number, y: number, cell: number, fill: string) {
  ctx.fillStyle = fill;
  rows.forEach((row, ry) => {
    [...row].forEach((ch, rx) => {
      if (ch === '#') ctx.fillRect(x + rx * cell, y + ry * cell, cell, cell);
    });
  });
}

async function fontsReady(): Promise<void> {
  try {
    await Promise.all([document.fonts.load("600 64px 'Pixelify Sans'"), document.fonts.load("24px 'Silkscreen'")]);
  } catch {
    // Fall back to the system fonts; the card is still readable.
  }
}

export async function renderProofImage(input: ProofImageInput): Promise<Blob> {
  await fontsReady();
  const canvas = document.createElement('canvas');
  canvas.width = PROOF_W;
  canvas.height = PROOF_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available');
  ctx.imageSmoothingEnabled = false;
  ctx.textBaseline = 'alphabetic';

  // Night background, a cold band, and a brass frame with a hard shadow.
  ctx.fillStyle = C.glass;
  ctx.fillRect(0, 0, PROOF_W, PROOF_H);
  ctx.fillStyle = C.night;
  ctx.fillRect(0, 0, PROOF_W, 250);
  ctx.fillStyle = C.brass;
  ctx.fillRect(24, 24, PROOF_W - 48, 8);
  ctx.fillRect(24, PROOF_H - 32, PROOF_W - 48, 8);
  ctx.fillRect(24, 24, 8, PROOF_H - 48);
  ctx.fillRect(PROOF_W - 32, 24, 8, PROOF_H - 48);

  // Logotype with the tamga mark.
  glyph(ctx, glyphRows('tamga'), 64, 64, 6, C.brass);
  ctx.fillStyle = C.brass;
  ctx.font = "600 72px 'Pixelify Sans', monospace";
  ctx.fillText('TAMGA', 160, 132);

  ctx.font = "24px 'Silkscreen', monospace";
  ctx.fillStyle = C.glassDim;
  ctx.fillText(input.heading.toUpperCase(), 64, 190);
  ctx.font = "600 44px 'Pixelify Sans', monospace";
  ctx.fillStyle = C.glassText;
  ctx.fillText(input.title, 64, 236);

  // The five seals on Tamsin's letter, top right.
  for (let i = 0; i < 5; i++) {
    const x = 760 + i * 76;
    const granted = input.sealsOpened.includes(i + 1);
    octagon(ctx, x, 72, 60, granted ? C.wax : C.inkWax);
    if (granted) glyph(ctx, glyphRows('tamga'), x + 4, 76, 4, C.brass);
  }

  // The Proof Card: every sealed reveal in the chapter.
  ctx.font = "24px 'Silkscreen', monospace";
  ctx.fillStyle = C.brass;
  ctx.fillText('PROOF CARD', 64, 310);
  ctx.fillStyle = C.glassLine;
  ctx.fillRect(64, 322, PROOF_W - 128, 4);

  const reveals = input.results.flatMap((r) => r.reveals.map((rev) => ({ ...rev, mock: r.mock === true })));
  if (reveals.length === 0) {
    ctx.font = "32px 'Pixelify Sans', monospace";
    ctx.fillStyle = C.glassDim;
    ctx.fillText('No sealed reveals in this chapter.', 64, 380);
  }
  reveals.slice(0, 5).forEach((rev, i) => {
    const y = 372 + i * 44;
    ctx.font = "30px 'Pixelify Sans', monospace";
    ctx.fillStyle = C.glassText;
    ctx.fillText(rev.label, 64, y);
    ctx.font = "20px 'Silkscreen', monospace";
    ctx.fillStyle = C.glassDim;
    const hash = `${shortHash(rev.txHash)}${rev.mock ? ' · MOCK' : ''}`;
    ctx.fillText(hash, PROOF_W - 64 - ctx.measureText(hash).width, y);
  });
  if (reveals.length > 5) {
    ctx.font = "20px 'Silkscreen', monospace";
    ctx.fillStyle = C.glassDim;
    ctx.fillText(`+ ${reveals.length - 5} MORE`, 64, 372 + 5 * 44);
  }

  // Motto and address.
  ctx.font = "30px 'Pixelify Sans', monospace";
  ctx.fillStyle = C.brassLight;
  ctx.fillText('Nothing peeked, everything proven.', 64, PROOF_H - 64);
  ctx.font = "20px 'Silkscreen', monospace";
  ctx.fillStyle = C.glassDim;
  const site = input.site.toUpperCase();
  ctx.fillText(site, PROOF_W - 64 - ctx.measureText(site).width, PROOF_H - 64);

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not encode the image'))), 'image/png'),
  );
}

/** Saves a blob as a file through a temporary download link. */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
