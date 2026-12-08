import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import Fastify from 'fastify';
import { Tokens } from './auth.js';
import type { Claims } from './auth.js';
import type { Chain } from './chain.js';
import type { Config } from './config.js';
import { HttpError } from './http.js';
import type { Privy } from './privy.js';
import { authRoutes } from './routes/auth.js';
import { faucetRoutes } from './routes/faucet.js';
import { healthRoutes } from './routes/health.js';
import { meRoutes } from './routes/me.js';
import { saveRoutes } from './routes/saves.js';
import { tableRoutes } from './routes/tables.js';
import type { Store } from './store/types.js';

/** What every route gets: the store, the chain, the config, tokens, a clock, and the signed-in user. */
export interface Deps {
  config: Config;
  store: Store;
  chain: Chain;
  tokens: Tokens;
  /** Privy token checks, or null when accounts are off. */
  privy: Privy | null;
  now: () => Date;
  /** The signed-in user, or a 401. Also marks them as seen. */
  user(request: FastifyRequest): Promise<Claims>;
}

/** Rate limits (PRD §10.5): every route, and tighter on sign-in and the faucet. */
export const LIMITS = {
  global: { max: 120, timeWindow: '1 minute' },
  auth: { max: 10, timeWindow: '1 minute' },
  faucet: { max: 3, timeWindow: '1 minute' },
} as const;

/** Saves are a few kilobytes; this leaves room and still stops abuse. */
const BODY_LIMIT = 256 * 1024;

export async function buildApp(options: {
  config: Config;
  store: Store;
  chain: Chain;
  privy?: Privy | null;
  now?: () => Date;
  logger?: boolean;
}): Promise<FastifyInstance> {
  const { config, store, chain } = options;
  const now = options.now ?? (() => new Date());
  // No request logging of IPs or bodies: only method, path and status (data minimisation, §10.2).
  const app = Fastify({
    logger: options.logger
      ? {
          serializers: {
            req: (req: { method: string; url: string }) => ({ method: req.method, url: req.url.split('?')[0] }),
            res: (res: { statusCode: number }) => ({ statusCode: res.statusCode }),
          },
        }
      : false,
    bodyLimit: BODY_LIMIT,
    trustProxy: true,
  });

  const allowed = new Set(config.CORS_ORIGINS);
  await app.register(cors, {
    origin: (origin: string | undefined, done: (error: Error | null, allow: boolean) => void) => {
      // No Origin: not a browser (health checks, curl). Local dev servers are allowed outside production.
      if (!origin || allowed.has(origin) || (config.NODE_ENV !== 'production' && /^http:\/\/localhost:\d+$/.test(origin))) done(null, true);
      else done(null, false);
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH'],
    allowedHeaders: ['Authorization', 'Content-Type'],
    maxAge: 600,
  });
  await app.register(rateLimit, { ...LIMITS.global });

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof HttpError) {
      void reply.code(error.status).send({ error: error.code, message: error.message, ...error.extra });
      return;
    }
    const status = (error as { statusCode?: number }).statusCode;
    if (status && status >= 400 && status < 500) {
      // Fastify's own (bad JSON, body too large) and the rate limiter's.
      void reply.code(status).send({ error: status === 429 ? 'rate_limited' : 'invalid', message: (error as Error).message });
      return;
    }
    request.log.error(error);
    void reply.code(500).send({ error: 'server', message: 'Something went wrong on our side.' });
  });

  const tokens = new Tokens(config.JWT_SECRET);
  const deps: Deps = {
    config,
    store,
    chain,
    tokens,
    privy: options.privy ?? null,
    now,
    async user(request) {
      const claims = await tokens.read(request.headers.authorization, now());
      void store.touchUser(claims.userId, now());
      return claims;
    },
  };

  await app.register(healthRoutes(deps));
  await app.register(authRoutes(deps));
  await app.register(meRoutes(deps));
  await app.register(saveRoutes(deps));
  await app.register(faucetRoutes(deps));
  await app.register(tableRoutes(deps));
  return app;
}
