import { randomBytes } from 'node:crypto';
import type { FastifyPluginAsync } from 'fastify';
import type { Hex } from 'viem';
import { z } from 'zod';
import type { Deps } from '../app.js';
import { LIMITS } from '../app.js';
import { HttpError, parse } from '../http.js';
import type { Address, User } from '../store/types.js';

/*
 * Guest sign-in (PRD §10.3, §11.2): the game makes a key on the device, asks for a nonce, signs
 * the message, and gets a 24-hour token. Nonces expire after five minutes and work once.
 */

export const NONCE_MINUTES = 5;

const address = z
  .string()
  .regex(/^0x[0-9a-fA-F]{40}$/, 'must be a 0x-prefixed 20-byte address')
  .transform((a) => a.toLowerCase() as Address);
const nonceBody = z.object({ address });
const verifyBody = z.object({ address, signature: z.string().regex(/^0x[0-9a-fA-F]+$/, 'must be a hex signature') });

/** What the player is asked to sign: plain words, and a promise that it costs nothing. */
export function nonceMessage(addr: Address, nonce: string, issuedAt: Date): string {
  return [
    'Tamga asks you to sign in as a guest.',
    '',
    `Address: ${addr}`,
    `Nonce: ${nonce}`,
    `Issued: ${issuedAt.toISOString()}`,
    '',
    'Signing costs nothing and sends no transaction.',
  ].join('\n');
}

/** A courier's name from the address, so nobody has to give theirs. */
export const courierName = (addr: Address): string => `Courier ${addr.slice(2, 6).toUpperCase()}`;

/** What the game is told about a user: no timestamps beyond creation, nothing it did not give. */
export const publicUser = (u: User) => ({ id: u.id, kind: u.kind, displayName: u.displayName, addresses: u.addresses, createdAt: u.createdAt.toISOString() });

export const authRoutes =
  ({ store, chain, tokens, now }: Deps): FastifyPluginAsync =>
  async (app) => {
    const limited = { config: { rateLimit: LIMITS.auth } };

    app.post('/auth/guest/nonce', limited, async (request) => {
      const { address: addr } = parse(nonceBody, request.body);
      const issuedAt = now();
      const nonce = randomBytes(16).toString('hex');
      const expiresAt = new Date(issuedAt.getTime() + NONCE_MINUTES * 60_000);
      const message = nonceMessage(addr, nonce, issuedAt);
      await store.putNonce({ address: addr, nonce, message, expiresAt });
      return { message, expiresAt: expiresAt.toISOString() };
    });

    app.post('/auth/guest/verify', limited, async (request) => {
      const { address: addr, signature } = parse(verifyBody, request.body);
      const nonce = await store.takeNonce(addr, now());
      if (!nonce) throw new HttpError(401, 'nonce_expired', 'That sign-in request has expired. Ask for a new one.');
      if (!(await chain.verifySignature(addr, nonce.message, signature as Hex))) {
        throw new HttpError(401, 'bad_signature', 'That signature does not match the address.');
      }
      const user = (await store.userByAddress(addr)) ?? (await store.createGuest(addr, courierName(addr), now()));
      const { token, expiresAt } = await tokens.issue({ userId: user.id, kind: user.kind }, now());
      return { token, expiresAt: expiresAt.toISOString(), user: publicUser(user) };
    });
  };
