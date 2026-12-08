import type { UserKind } from './api';

/*
 * The API session token (PRD §10.5): kept in memory and in sessionStorage, never localStorage, so
 * it survives a refresh but not closing the tab. It lives 24 hours; a stale one is dropped.
 */

export interface ApiSession {
  token: string;
  expiresAt: string;
  userId: string;
  kind: UserKind;
  /** The address it was signed in with (lower case). */
  address: string;
}

const KEY = 'tamga:v1:session';
/** Treat a token as gone a minute early, so a request never carries one that expires in flight. */
const MARGIN_MS = 60_000;

let current: ApiSession | null = read();

function read(): ApiSession | null {
  try {
    const raw = window.sessionStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Partial<ApiSession>;
    if (typeof s.token !== 'string' || typeof s.expiresAt !== 'string' || typeof s.userId !== 'string' || typeof s.address !== 'string') return null;
    if (s.kind !== 'guest' && s.kind !== 'account') return null;
    return { token: s.token, expiresAt: s.expiresAt, userId: s.userId, kind: s.kind, address: s.address };
  } catch {
    return null;
  }
}

const fresh = (s: ApiSession | null, now = Date.now()): s is ApiSession => s !== null && Date.parse(s.expiresAt) - MARGIN_MS > now;

/** The session, if it is still good for the given address and kind (when given). */
export function getSession(match: { address?: string; kind?: UserKind } = {}): ApiSession | null {
  if (!fresh(current)) return null;
  if (match.address && current.address !== match.address.toLowerCase()) return null;
  if (match.kind && current.kind !== match.kind) return null;
  return current;
}

export function setSession(session: ApiSession | null): void {
  current = session;
  try {
    if (session) window.sessionStorage.setItem(KEY, JSON.stringify(session));
    else window.sessionStorage.removeItem(KEY);
  } catch {
    // sessionStorage blocked: the token still works for this page.
  }
}
