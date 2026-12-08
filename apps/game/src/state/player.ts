/*
 * The player slice (PRD §6.2, §5.6): Nerve (health, 5 pips) and Lamp oil (stamina, 0–100). They
 * live in the session and in manual saves, not in the autosave: a reload starts Wren rested.
 */

export const MAX_NERVE = 5;
export const MAX_OIL = 100;

export interface PlayerState {
  nerve: number;
  oil: number;
}

export const RESTED: PlayerState = { nerve: MAX_NERVE, oil: MAX_OIL };

export function sanitizePlayer(raw: unknown): PlayerState {
  const r = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const clamp = (v: unknown, max: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, Math.round(v))) : max;
  return { nerve: clamp(r.nerve, MAX_NERVE), oil: clamp(r.oil, MAX_OIL) };
}
