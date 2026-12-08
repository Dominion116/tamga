import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import type { Deps } from '../app.js';
import { HttpError, parse } from '../http.js';
import type { Save, SaveSlot } from '../store/types.js';

/*
 * Cloud saves (PRD §6.3): the autosave and three slots. Last writer wins on updatedAt, the moment
 * the player made the change: a PUT older than what is stored gets a 409 with the stored save, so
 * the game can ask which one to keep.
 */

const params = z.object({
  slot: z.enum(['auto', '1', '2', '3']).transform((s): SaveSlot => (s === 'auto' ? 'auto' : (Number(s) as 1 | 2 | 3))),
});
const object = z.record(z.string(), z.unknown());
const putBody = z.object({
  progress: object,
  gameState: object.nullable().default(null),
  settings: object.nullable().default(null),
  version: z.number().int().min(1),
  updatedAt: z.iso.datetime({ offset: true }).transform((t) => new Date(t)),
});

/** A save may not claim to be from the future (a skewed clock would win every conflict). */
const SKEW_MS = 5 * 60_000;

const view = (s: Save) => ({
  slot: s.slot,
  progress: s.progress,
  gameState: s.gameState,
  settings: s.settings,
  version: s.version,
  updatedAt: s.updatedAt.toISOString(),
});

export const saveRoutes =
  ({ store, user, now }: Deps): FastifyPluginAsync =>
  async (app) => {
    app.get('/saves/:slot', async (request) => {
      const { userId } = await user(request);
      const { slot } = parse(params, request.params);
      const save = await store.getSave(userId, slot);
      if (!save) throw new HttpError(404, 'no_save', 'There is no save in that slot.');
      return view(save);
    });

    app.put('/saves/:slot', async (request, reply) => {
      const { userId } = await user(request);
      const { slot } = parse(params, request.params);
      const body = parse(putBody, request.body);
      if (body.updatedAt.getTime() > now().getTime() + SKEW_MS) {
        throw new HttpError(400, 'invalid', 'The save is dated in the future. Check the device clock.');
      }
      const result = await store.putSave({ userId, slot, ...body });
      if (!result.ok) {
        return reply.code(409).send({ error: 'newer_save', message: 'A newer save is already stored.', current: view(result.current) });
      }
      return view(result.save);
    });
  };
