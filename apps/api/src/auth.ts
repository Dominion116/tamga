import { jwtVerify, SignJWT } from 'jose';
import { HttpError } from './http.js';
import type { UserKind } from './store/types.js';

/*
 * Session tokens (PRD §10.5): HS256 JWTs that live 24 hours. The game keeps them in memory and
 * sessionStorage, never localStorage.
 */

const ISSUER = 'tamga-api';
const AUDIENCE = 'tamga-game';
export const TOKEN_HOURS = 24;

export interface Claims {
  userId: string;
  kind: UserKind;
}

export class Tokens {
  private readonly key: Uint8Array;

  constructor(secret: string) {
    this.key = new TextEncoder().encode(secret);
  }

  async issue(claims: Claims, now = new Date()): Promise<{ token: string; expiresAt: Date }> {
    const iat = Math.floor(now.getTime() / 1000);
    const exp = iat + TOKEN_HOURS * 3600;
    const token = await new SignJWT({ kind: claims.kind })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(claims.userId)
      .setIssuer(ISSUER)
      .setAudience(AUDIENCE)
      .setIssuedAt(iat)
      .setExpirationTime(exp)
      .sign(this.key);
    return { token, expiresAt: new Date(exp * 1000) };
  }

  /** Reads `Authorization: Bearer <token>`; anything missing, expired or forged is a 401. */
  async read(header: string | undefined, now = new Date()): Promise<Claims> {
    const token = header?.match(/^Bearer (\S+)$/)?.[1];
    if (!token) throw new HttpError(401, 'unauthenticated', 'Sign in first.');
    try {
      const { payload } = await jwtVerify(token, this.key, { issuer: ISSUER, audience: AUDIENCE, algorithms: ['HS256'], currentDate: now });
      const kind = payload['kind'];
      if (!payload.sub || (kind !== 'guest' && kind !== 'account')) throw new Error('bad claims');
      return { userId: payload.sub, kind };
    } catch {
      throw new HttpError(401, 'unauthenticated', 'Your session has ended. Sign in again.');
    }
  }
}
