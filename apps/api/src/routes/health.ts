import type { FastifyPluginAsync } from 'fastify';
import type { Deps } from '../app.js';

/**
 * GET /health (PRD §10.3, §10.4): liveness, an Atlas ping, and the faucet's state. Render checks
 * it; a 503 means the database is unreachable.
 */
export const healthRoutes =
  ({ store, chain, config }: Deps): FastifyPluginAsync =>
  async (app) => {
    app.get('/health', async (_request, reply) => {
      const db = await store.ping();
      let faucet: { enabled: boolean; low: boolean; balanceWei?: string };
      if (!chain.faucet) {
        faucet = { enabled: false, low: false };
      } else {
        try {
          const balance = await chain.faucet.balance();
          faucet = { enabled: true, low: balance < config.FAUCET_LOW_WEI, balanceWei: balance.toString() };
        } catch {
          // The RPC being down is not the API being down.
          faucet = { enabled: true, low: true };
        }
      }
      return reply.code(db ? 200 : 503).send({ ok: db, db: db ? 'up' : 'down', faucet: { ...faucet, ...(faucet.low ? { warning: 'faucet low' } : {}) } });
    });
  };
