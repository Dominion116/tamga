import { API_URL, apiEnabled } from './config';

/*
 * The Tamga API (apps/api, PRD §10.3), as the game calls it. Every call returns the parsed JSON or
 * throws an ApiError with the API's error code, so callers can tell "your token expired" from "the
 * faucet is resting" from "the road is down".
 */

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly body: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** A request that never reached the API (offline, DNS, CORS, a cold start that timed out). */
export const isOffline = (error: unknown): boolean => error instanceof ApiError && error.status === 0;

/** Render's free plan sleeps after 15 idle minutes and takes up to a minute to wake. */
const TIMEOUT_MS = 75_000;

async function call<T>(method: 'GET' | 'POST' | 'PUT' | 'PATCH', path: string, options: { token?: string | null; body?: unknown } = {}): Promise<T> {
  if (!apiEnabled) throw new ApiError(0, 'no_api', 'This build has no API: saves stay on this device.');
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    throw new ApiError(0, 'offline', error instanceof Error ? error.message : 'The API could not be reached.');
  }
  const text = await response.text();
  let json: Record<string, unknown> = {};
  try {
    json = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    // Not JSON (a proxy's error page): reported by status below.
  }
  if (!response.ok) {
    const code = typeof json.error === 'string' ? json.error : `http_${response.status}`;
    const message = typeof json.message === 'string' ? json.message : `The API answered ${response.status}.`;
    throw new ApiError(response.status, code, message, json);
  }
  return json as T;
}

export type UserKind = 'guest' | 'account';

export interface ApiUser {
  id: string;
  kind: UserKind;
  displayName: string;
  addresses: string[];
  createdAt: string;
}

export interface SessionReply {
  token: string;
  expiresAt: string;
  user: ApiUser;
}

export type CloudSlot = 'auto' | 1 | 2 | 3;

export interface CloudSave {
  slot: CloudSlot;
  progress: Record<string, unknown>;
  gameState: Record<string, unknown> | null;
  settings: Record<string, unknown> | null;
  version: number;
  updatedAt: string;
}

export interface PutSave {
  progress: unknown;
  gameState: unknown;
  settings: unknown;
  version: number;
  updatedAt: string;
}

export interface DripReply {
  address: string;
  amountWei: string;
  txHash: string;
  nextAt: string;
}

export interface Health {
  ok: boolean;
  accounts?: 'on' | 'off';
  faucet: { enabled: boolean; low: boolean };
}

/** A Tidegate friend-seat invite (PRD §10.3): what anyone with the code may see. */
export interface TableInvite {
  code: string;
  link: string;
  game: 'tidegate';
  contract: string;
  tableId: string;
  host: string;
  seat: 'open' | 'taken' | 'yours';
  youHost: boolean;
  expiresAt: string;
}

export const api = {
  health: () => call<Health>('GET', '/health'),
  nonce: (address: string) => call<{ message: string; expiresAt: string }>('POST', '/auth/nonce', { body: { address } }),
  guestVerify: (address: string, signature: string) => call<SessionReply>('POST', '/auth/guest/verify', { body: { address, signature } }),
  privy: (accessToken: string, address: string, signature: string) =>
    call<SessionReply>('POST', '/auth/privy', { body: { accessToken, address, signature } }),
  upgrade: (guestToken: string, accessToken: string, address: string, signature: string) =>
    call<SessionReply & { merged: boolean }>('POST', '/auth/upgrade', { token: guestToken, body: { accessToken, address, signature } }),
  me: (token: string) => call<ApiUser>('GET', '/me', { token }),
  getSave: (token: string, slot: CloudSlot) => call<CloudSave>('GET', `/saves/${slot}`, { token }),
  putSave: (token: string, slot: CloudSlot, save: PutSave) => call<CloudSave>('PUT', `/saves/${slot}`, { token, body: save }),
  drip: (token: string, address?: string) => call<DripReply>('POST', '/faucet/drip', { token, body: address ? { address } : {} }),
  /** The games' coins: a drip of confidential cUSDT. */
  coins: (token: string, address?: string) => call<{ address: string; coins: { minted: boolean; txHash?: string } }>('POST', '/faucet/coins', { token, body: address ? { address } : {} }),
  createInvite: (token: string, contract: string, tableId: bigint) =>
    call<TableInvite>('POST', '/tables', { token, body: { game: 'tidegate', contract, tableId: tableId.toString() } }),
  getInvite: (code: string) => call<TableInvite>('GET', `/tables/${encodeURIComponent(code)}`),
  joinInvite: (token: string, code: string) => call<TableInvite>('POST', `/tables/${encodeURIComponent(code)}/join`, { token }),
};
