import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import type { Deps } from '../app.js';
import { HttpError, parse } from '../http.js';
import { publicUser } from './auth.js';

/** GET and PATCH /me (PRD §10.3): the profile, and the one thing in it a player can change. */

const patchBody = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, 'cannot be empty')
    .max(24, 'at most 24 characters')
    .regex(/^[\p{L}\p{N} '’.-]+$/u, 'letters, numbers, spaces and . - ’ only'),
});

export const meRoutes =
  ({ store, user }: Deps): FastifyPluginAsync =>
  async (app) => {
    app.get('/me', async (request) => {
      const { userId } = await user(request);
      const found = await store.userById(userId);
      if (!found) throw new HttpError(401, 'unauthenticated', 'This account no longer exists.');
      return publicUser(found);
    });

    app.patch('/me', async (request) => {
      const { userId } = await user(request);
      const { displayName } = parse(patchBody, request.body);
      const updated = await store.setDisplayName(userId, displayName);
      if (!updated) throw new HttpError(401, 'unauthenticated', 'This account no longer exists.');
      return publicUser(updated);
    });
  };
