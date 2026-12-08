import { randomBytes } from 'node:crypto';
import type { FastifyPluginAsync } from 'fastify';
import type { Hex } from 'viem';
import { z } from 'zod';
import type { Deps } from '../app.js';
import { LIMITS } from '../app.js';
import { HttpError, parse } from '../http.js';
import type { Address, User } from '../store/types.js';

/*
 * Sign-in (PRD §10.3, §11). A guest: the game makes a key on the device, asks for a nonce, signs
 * the message, and gets a 24-hour token. An account: the same signed nonce from the Privy wallet,
 * plus Privy's access token, which says who the player is. Nonces expire after five minutes and
 * work once. Upgrade turns a guest into an account and keeps its saves and addresses.
 */

export const NONCE_MINUTES = 5;

const address = z
  .string()
  .regex(/^0x[0-9a-fA-F]{40}$/, 'must be a 0x-prefixed 20-byte address')
  .transform((a) => a.toLowerCase() as Address);
const nonceBody = z.object({ address });
const signature = z.string().regex(/^0x[0-9a-fA-F]+$/, 'must be a hex signature');
const verifyBody = z.object({ address, signature });
const privyBody = z.object({ accessToken: z.string().min(1).max(4096), address, signature });

/** What the player is asked to sign: plain words, and a promise that it costs nothing. */
export function nonceMessage(addr: Address, nonce: string, issuedAt: Date): string {
  return [
    'Tamga asks you to sign in.',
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
  ({ store, chain, tokens, privy, user: signedIn, now }: Deps): FastifyPluginAsync =>
  async (app) => {
    const limited = { config: { rateLimit: LIMITS.auth } };

    /** Checks the signed nonce: the caller holds the address's key. Uses the nonce up. */
    const proveAddress = async (addr: Address, sig: string): Promise<void> => {
      const nonce = await store.takeNonce(addr, now());
      if (!nonce) throw new HttpError(401, 'nonce_expired', 'That sign-in request has expired. Ask for a new one.');
      if (!(await chain.verifySignature(addr, nonce.message, sig as Hex))) {
        throw new HttpError(401, 'bad_signature', 'That signature does not match the address.');
      }
    };

    /** The player's Privy DID from their access token. */
    const privyDid = async (accessToken: string): Promise<string> => {
      if (!privy) throw new HttpError(503, 'accounts_off', 'Accounts are not open yet. Play as a guest for now.');
      const did = await privy.verify(accessToken);
      if (!did) throw new HttpError(401, 'bad_privy_token', 'Your sign-in has expired. Sign in again.');
      return did;
    };

    const session = async (u: User) => {
      const { token, expiresAt } = await tokens.issue({ userId: u.id, kind: u.kind }, now());
      return { token, expiresAt: expiresAt.toISOString(), user: publicUser(u) };
    };

    const issueNonce = async (request: { body: unknown }) => {
      const { address: addr } = parse(nonceBody, request.body);
      const issuedAt = now();
      const nonce = randomBytes(16).toString('hex');
      const expiresAt = new Date(issuedAt.getTime() + NONCE_MINUTES * 60_000);
      const message = nonceMessage(addr, nonce, issuedAt);
      await store.putNonce({ address: addr, nonce, message, expiresAt });
      return { message, expiresAt: expiresAt.toISOString() };
    };
    // One nonce route for guests and accounts; the guest path stays for the clients that use it.
    app.post('/auth/nonce', limited, issueNonce);
    app.post('/auth/guest/nonce', limited, issueNonce);

    app.post('/auth/guest/verify', limited, async (request) => {
      const { address: addr, signature: sig } = parse(verifyBody, request.body);
      await proveAddress(addr, sig);
      const user = (await store.userByAddress(addr)) ?? (await store.createGuest(addr, courierName(addr), now()));
      return session(user);
    });

    // An account: Privy says who, the signed nonce says which wallet (PRD §11.1).
    app.post('/auth/privy', limited, async (request) => {
      const { accessToken, address: addr, signature: sig } = parse(privyBody, request.body);
      const did = await privyDid(accessToken);
      await proveAddress(addr, sig);
      const existing = await store.userByPrivyDid(did);
      if (existing) {
        // A wallet another courier holds stays theirs; the account still signs in.
        await store.addAddress(existing.id, addr);
        return session((await store.userById(existing.id)) ?? existing);
      }
      const created = await store.createAccount(did, addr, courierName(addr), now());
      if (!created) {
        throw new HttpError(409, 'address_taken', 'That wallet already belongs to a guest courier. Sign in as that guest, then upgrade.');
      }
      return session(created);
    });

    // A guest becomes an account (PRD §11.2): its saves and addresses come along.
    app.post('/auth/upgrade', limited, async (request) => {
      const claims = await signedIn(request);
      const { accessToken, address: addr, signature: sig } = parse(privyBody, request.body);
      const guest = await store.userById(claims.userId);
      if (!guest) throw new HttpError(401, 'unauthenticated', 'This guest no longer exists.');
      if (guest.kind !== 'guest') throw new HttpError(409, 'not_guest', 'This courier already has an account.');
      const did = await privyDid(accessToken);
      await proveAddress(addr, sig);

      let account = await store.userByPrivyDid(did);
      let merged = false;
      if (!account) account = await store.upgradeGuest(guest.id, did);
      else merged = true;
      if (!account) {
        // The account was made meanwhile (another device): merge into it instead.
        const made = await store.userByPrivyDid(did);
        if (!made) throw new HttpError(409, 'upgrade_failed', 'The upgrade could not finish. Try again.');
        account = made;
        merged = true;
      }
      if (merged) {
        const result = await store.mergeGuest(guest.id, account.id);
        if (!result) throw new HttpError(409, 'upgrade_failed', 'The upgrade could not finish. Try again.');
        account = result;
      }
      await store.addAddress(account.id, addr);
      return { ...(await session((await store.userById(account.id)) ?? account)), merged };
    });
  };
