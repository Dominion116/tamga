import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import type { Deps } from '../app.js';
import { LIMITS } from '../app.js';
import { HttpError, parse } from '../http.js';
import type { Address } from '../store/types.js';

/*
 * POST /faucet/drip, "Top up your purse" (PRD §10.4): Sepolia ETH for gas, to an address the user
 * signed in with. At most once a day per user and per address, under a global daily cap. With a Wax
 * contract configured, it also mints the day's 5 sealed Wax (the contract keeps its own daily limit).
 */

export const DAY_MS = 24 * 3600_000;

const body = z.object({
  address: z
    .string()
    .regex(/^0x[0-9a-fA-F]{40}$/, 'must be a 0x-prefixed 20-byte address')
    .transform((a) => a.toLowerCase() as Address)
    .optional(),
});

/** Drips in flight in this process: two taps at once must not both pass the daily check. */
const inFlight = new Set<string>();

/** When each address last had coins, in this process: a few hours apart, so a tap cannot drain the faucet. */
const coinsAt = new Map<string, number>();
const COINS_EVERY_MS = 6 * 3600_000;

export const faucetRoutes =
  ({ store, chain, config, user, now }: Deps): FastifyPluginAsync =>
  async (app) => {
    // The games' coins (confidential cUSDT), on their own: a wallet that already has test ETH can still ask.
    app.post('/faucet/coins', { config: { rateLimit: LIMITS.faucet } }, async (request) => {
      const { userId } = await user(request);
      const faucet = chain.faucet;
      if (!faucet?.mintCoins) throw new HttpError(503, 'faucet_off', 'The faucet is resting. Try again later.');
      const profile = await store.userById(userId);
      if (!profile) throw new HttpError(401, 'unauthenticated', 'This account no longer exists.');
      const { address: asked } = parse(body, request.body ?? {});
      const to = asked ?? profile.addresses[0];
      if (!to || !profile.addresses.includes(to)) throw new HttpError(403, 'not_your_address', 'The faucet only pays an address you signed in with.');
      const last = coinsAt.get(to);
      if (last !== undefined && now().getTime() - last < COINS_EVERY_MS) {
        throw new HttpError(429, 'coins_cooldown', 'You were given coins a little while ago.', { retryAt: new Date(last + COINS_EVERY_MS).toISOString() });
      }
      coinsAt.set(to, now().getTime());
      try {
        return { address: to, coins: { minted: true, txHash: await faucet.mintCoins(to) } };
      } catch (error) {
        coinsAt.delete(to);
        request.log.error(error);
        throw new HttpError(502, 'coins_failed', 'The faucet could not send coins right now. Try again in a minute.');
      }
    });

    app.post('/faucet/drip', { config: { rateLimit: LIMITS.faucet } }, async (request) => {
      const { userId } = await user(request);
      const faucet = chain.faucet;
      if (!faucet) throw new HttpError(503, 'faucet_off', 'The faucet is resting. Try again later.');

      const profile = await store.userById(userId);
      if (!profile) throw new HttpError(401, 'unauthenticated', 'This account no longer exists.');
      const { address: asked } = parse(body, request.body ?? {});
      const to = asked ?? profile.addresses[0];
      if (!to || !profile.addresses.includes(to)) throw new HttpError(403, 'not_your_address', 'The faucet only pays an address you signed in with.');

      const keys = [`user:${userId}`, `address:${to}`];
      if (keys.some((k) => inFlight.has(k))) throw new HttpError(429, 'drip_pending', 'A top-up is already on its way.');
      keys.forEach((k) => inFlight.add(k));
      try {
        const at = now();
        const since = new Date(at.getTime() - DAY_MS);
        const recent = await store.dripsSince(since, userId, to);
        const last = [...recent.byUser, ...recent.byAddress].sort((a, b) => b.at.getTime() - a.at.getTime())[0];
        if (last) {
          const retryAt = new Date(last.at.getTime() + DAY_MS);
          throw new HttpError(429, 'drip_cooldown', 'Your purse was topped up in the last day.', { retryAt: retryAt.toISOString() });
        }
        const amount = config.FAUCET_DRIP_WEI;
        const spent = recent.all.reduce((sum, d) => sum + d.amountWei, 0n);
        if (spent + amount > config.FAUCET_DAILY_CAP_WEI) throw new HttpError(503, 'faucet_cap', 'The faucet has given all it can today. Try again tomorrow.');
        if ((await faucet.balance()) < amount) throw new HttpError(503, 'faucet_low', 'The faucet has run dry. We have been told.');

        // Claim first, so a crash mid-send still counts against the limits; drop the claim if the send fails.
        const claim = await store.claimDrip({ userId, address: to, amountWei: amount, at });
        let txHash: string;
        try {
          txHash = await faucet.send(to, amount);
        } catch (error) {
          await store.dropDrip(claim.id);
          request.log.error(error);
          throw new HttpError(502, 'faucet_send_failed', 'The faucet could not reach Sepolia. Try again in a minute.');
        }
        await store.settleDrip(claim.id, txHash);
        // The ETH has gone: a Wax mint that fails is reported, never undone or retried here.
        let wax: { minted: boolean; txHash?: string; note?: string } = { minted: false, note: 'Wax is not minted by this faucet.' };
        if (faucet.mintWax) {
          try {
            wax = { minted: true, txHash: await faucet.mintWax(to) };
          } catch (error) {
            request.log.error(error);
            wax = { minted: false, note: 'The Wax could not be minted this time.' };
          }
        }
        // The games' coins: confidential cUSDT wrapped for the player. Also reported, never undone.
        let coins: { minted: boolean; txHash?: string; note?: string } = { minted: false, note: 'Coins are not minted by this faucet.' };
        if (faucet.mintCoins) {
          try {
            coins = { minted: true, txHash: await faucet.mintCoins(to) };
          } catch (error) {
            request.log.error(error);
            coins = { minted: false, note: 'The coins could not be minted this time.' };
          }
        }
        return {
          address: to,
          amountWei: amount.toString(),
          txHash,
          nextAt: new Date(at.getTime() + DAY_MS).toISOString(),
          wax,
          coins,
        };
      } finally {
        keys.forEach((k) => inFlight.delete(k));
      }
    });
  };
