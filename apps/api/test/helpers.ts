import type { FastifyInstance } from 'fastify';
import type { Hex } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { buildApp } from '../src/app.js';
import type { Chain } from '../src/chain.js';
import { verifySignature } from '../src/chain.js';
import type { Config } from '../src/config.js';
import { loadConfig } from '../src/config.js';
import { MemoryStore } from '../src/store/memory.js';
import type { Address } from '../src/store/types.js';

/*
 * A test API: the in-memory store, real signature checks, a fake faucet that records what it
 * sends, and a clock the test can move.
 */

export const KEYS = {
  alice: '0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d',
  bob: '0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a',
} as const satisfies Record<string, Hex>;

export interface TestApi {
  app: FastifyInstance;
  store: MemoryStore;
  sent: { to: Address; amountWei: bigint }[];
  clock: { now: Date; advance(ms: number): void };
  faucet: { balance: bigint; failNext: boolean };
  config: Config;
}

export async function testApi(env: Record<string, string> = {}, options: { faucet?: boolean } = {}): Promise<TestApi> {
  const config = loadConfig({
    NODE_ENV: 'test',
    MONGODB_URI: 'mongodb://localhost:27017',
    JWT_SECRET: 'test-secret-test-secret-test-secret-0123',
    CORS_ORIGINS: 'https://tamgagame.vercel.app',
    ...env,
  });
  const store = new MemoryStore();
  const sent: TestApi['sent'] = [];
  const faucetState = { balance: 10n ** 18n, failNext: false };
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
          },
  };
  const clock = {
    now: new Date('2026-12-08T12:00:00.000Z'),
    advance(ms: number) {
      clock.now = new Date(clock.now.getTime() + ms);
    },
  };
  const app = await buildApp({ config, store, chain, now: () => clock.now });
  await app.ready();
  return { app, store, sent, clock, faucet: faucetState, config };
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

export const bearer = (token: string) => ({ authorization: `Bearer ${token}` });
