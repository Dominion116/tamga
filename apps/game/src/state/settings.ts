/** The settings slice (PRD §5.10): its shape, defaults and validation of stored values. */

export const SCALE_OPTIONS = ['auto', 2, 3, 4, 5, 6] as const;
export const TEXT_SIZES = [1, 1.25, 1.5] as const;
export const TEXT_SPEEDS = ['slow', 'normal', 'instant'] as const;
/** system follows the OS setting; reduced and full override it. */
export const MOTION_MODES = ['system', 'reduced', 'full'] as const;

export type ScaleSetting = (typeof SCALE_OPTIONS)[number];
export type TextSize = (typeof TEXT_SIZES)[number];
export type TextSpeed = (typeof TEXT_SPEEDS)[number];
export type MotionMode = (typeof MOTION_MODES)[number];

export interface Settings {
  audio: { master: number; music: number; effects: number };
  display: { scale: ScaleSetting; screenShake: boolean };
  text: { size: TextSize; speed: TextSpeed };
  motion: { mode: MotionMode };
  /** Under the hood: small transaction links and contract names on sealed boards. */
  advanced: { underTheHood: boolean };
}

export const DEFAULT_SETTINGS: Settings = {
  audio: { master: 80, music: 70, effects: 80 },
  display: { scale: 'auto', screenShake: true },
  text: { size: 1, speed: 'normal' },
  motion: { mode: 'system' },
  advanced: { underTheHood: false },
};

function record(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
}

function oneOf<T>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

function bool(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

/** Volumes run 0–100 in steps of 10. */
function volume(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(100, Math.max(0, Math.round(value / 10) * 10));
}

/** Turns whatever was stored (possibly from an older version, possibly corrupt) into valid settings. */
export function sanitizeSettings(raw: unknown): Settings {
  const d = DEFAULT_SETTINGS;
  const r = record(raw);
  const audio = record(r.audio);
  const display = record(r.display);
  const text = record(r.text);
  const motion = record(r.motion);
  const advanced = record(r.advanced);
  return {
    audio: {
      master: volume(audio.master, d.audio.master),
      music: volume(audio.music, d.audio.music),
      effects: volume(audio.effects, d.audio.effects),
    },
    display: {
      scale: oneOf(display.scale, SCALE_OPTIONS, d.display.scale),
      screenShake: bool(display.screenShake, d.display.screenShake),
    },
    text: {
      size: oneOf(text.size, TEXT_SIZES, d.text.size),
      speed: oneOf(text.speed, TEXT_SPEEDS, d.text.speed),
    },
    motion: { mode: oneOf(motion.mode, MOTION_MODES, d.motion.mode) },
    advanced: { underTheHood: bool(advanced.underTheHood, d.advanced.underTheHood) },
  };
}
