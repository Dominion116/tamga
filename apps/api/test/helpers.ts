import type { FastifyInstance } from 'fastify';
import type { Hex } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { buildApp } from '../src/app.js';
import type { Chain } from '../src/chain.js';
import { verifySignature } from '../src/chain.js';
import type { Config } from '../src/config.js';
import { loadConfig } from '../src/config.js';
import type { Privy } from '../src/privy.js';
import { MemoryStore } from '../src/store/memory.js';
import type { Address } from '../src/store/types.js';

/*
 * A test API: the in-memory store, real signature checks, a fake faucet that records what it
 * sends, a fake Privy (a token `privy:<did>` is valid for that DID), and a clock the test can move.
 */

export const KEYS = {
  alice: '0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d',
  bob: '0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a',
  /** Stands for a Privy embedded wallet. */
  carol: '0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6',
} as const satisfies Record<string, Hex>;

export interface TestApi {
  app: FastifyInstance;
  store: MemoryStore;
  sent: { to: Address; amountWei: bigint }[];
  clock: { now: Date; advance(ms: number): void };
  faucet: { balance: bigint; failNext: boolean; failWax: boolean };
  /** Addresses the fake Wax contract minted to (only with `options.wax`). */
  waxMinted: Address[];
  config: Config;
}

export const fakePrivy: Privy = {
  verify: async (accessToken) => (accessToken.startsWith('privy:') ? accessToken.slice('privy:'.length) : null),
};

export async function testApi(env: Record<string, string> = {}, options: { faucet?: boolean; privy?: boolean; wax?: boolean } = {}): Promise<TestApi> {
  const config = loadConfig({
    NODE_ENV: 'test',
    MONGODB_URI: 'mongodb://localhost:27017',
    JWT_SECRET: 'test-secret-test-secret-test-secret-0123',
    CORS_ORIGINS: 'https://tamgagame.vercel.app',
    ...env,
  });
  const store = new MemoryStore();
  const sent: TestApi['sent'] = [];
  const faucetState = { balance: 10n ** 18n, failNext: false, failWax: false };
  const waxMinted: Address[] = [];
  const chain: Chain = {
    verifySignature,
    faucet:
      options.faucet === false
        ? null
        : {
            address: '0x000000000000000000000000000000000000fa17',
            balance: async () => faucetState.balance,
            send: async (to, amountWei) => {
              if (faucetState.failNext) {
                faucetState.failNext = false;
                throw new Error('RPC down');
              }
              faucetState.balance -= amountWei;
              sent.push({ to, amountWei });
              return `0x${sent.length.toString(16).padStart(64, '0')}`;
            },
            ...(options.wax
              ? {
                  mintWax: async (to: Address) => {
                    if (faucetState.failWax) throw new Error('Wax reverted');
                    waxMinted.push(to);
                    return `0x${'a'.repeat(64)}` as const;
                  },
                }
              : {}),
          },
  };
  const clock = {
    now: new Date('2026-12-08T12:00:00.000Z'),
    advance(ms: number) {
      clock.now = new Date(clock.now.getTime() + ms);
    },
  };
  const privy = options.privy === false ? null : fakePrivy;
  const app = await buildApp({ config, store, chain, privy, now: () => clock.now });
  await app.ready();
  return { app, store, sent, clock, faucet: faucetState, config, waxMinted };
}

/** Signs in a guest with a test key the way the game will: nonce, sign, verify. */
export async function signIn(api: TestApi, key: Hex): Promise<{ token: string; address: Address; userId: string }> {
  const account = privateKeyToAccount(key);
  const nonce = await api.app.inject({ method: 'POST', url: '/auth/guest/nonce', payload: { address: account.address } });
  const { message } = nonce.json() as { message: string };
  const signature = await account.signMessage({ message });
  const verify = await api.app.inject({ method: 'POST', url: '/auth/guest/verify', payload: { address: account.address, signature } });
  const body = verify.json() as { token: string; user: { id: string } };
  return { token: body.token, address: account.address.toLowerCase() as Address, userId: body.user.id };
}

/** A nonce for the key's address, signed: what /auth/privy and /auth/upgrade take with the token. */
export async function signedNonce(api: TestApi, key: Hex): Promise<{ address: Address; signature: Hex }> {
  const account = privateKeyToAccount(key);
  const nonce = await api.app.inject({ method: 'POST', url: '/auth/nonce', payload: { address: account.address } });
  const { message } = nonce.json() as { message: string };
  return { address: account.address, signature: await account.signMessage({ message }) };
}

export const bearer = (token: string) => ({ authorization: `Bearer ${token}` });
