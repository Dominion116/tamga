import { randomInt } from 'node:crypto';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import type { Deps } from '../app.js';
import { HttpError, parse } from '../http.js';
import type { Address, Table } from '../store/types.js';

/*
 * Friend-seat invites for the Tidegate (PRD §10.3, §5.11 Board 2): the host gets a six-letter code
 * and a link; a friend opens it, signs in as a guest, and takes the inspector's seat. Invites last
 * 24 hours.
 */

export const TABLE_HOURS = 24;
/** No 0/O, 1/I/L: codes are read aloud and typed. */
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 6;

const createBody = z.object({
  game: z.literal('tidegate'),
  contract: z
    .string()
    .regex(/^0x[0-9a-fA-F]{40}$/, 'must be a contract address')
    .transform((a) => a.toLowerCase() as Address),
  tableId: z.string().regex(/^\d{1,78}$/, 'must be a table number'),
});
const codeParams = z.object({
  code: z
    .string()
    .transform((c) => c.toUpperCase())
    .pipe(z.string().regex(new RegExp(`^[${ALPHABET}]{${CODE_LENGTH}}$`), 'not a table code')),
});

export function newCode(): string {
  return Array.from({ length: CODE_LENGTH }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
}

export const tableRoutes =
  ({ store, user, config, now }: Deps): FastifyPluginAsync =>
  async (app) => {
    const link = (code: string) => `${config.GAME_URL.replace(/\/$/, '')}/#table=${code}`;
    /** What anyone with the code may see: the table, and whether the seat is taken. No user ids. */
    const view = async (t: Table, viewer?: string) => {
      const host = await store.userById(t.hostUserId);
      return {
        code: t.code,
        link: link(t.code),
        game: t.game,
        contract: t.contract,
        tableId: t.tableId,
        host: host?.displayName ?? 'A courier',
        seat: t.friendUserId === null ? 'open' : t.friendUserId === viewer ? 'yours' : 'taken',
        youHost: viewer !== undefined && viewer === t.hostUserId,
        expiresAt: t.expiresAt.toISOString(),
      };
    };

    app.post('/tables', async (request, reply) => {
      const { userId } = await user(request);
      const { game, contract, tableId } = parse(createBody, request.body);
      const expiresAt = new Date(now().getTime() + TABLE_HOURS * 3600_000);
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const table: Table = { code: newCode(), game, contract, tableId, hostUserId: userId, friendUserId: null, expiresAt };
        if (await store.createTable(table)) return reply.code(201).send(await view(table, userId));
      }
      throw new HttpError(503, 'no_code', 'Could not find a free table code. Try again.');
    });

    app.get('/tables/:code', async (request) => {
      const { code } = parse(codeParams, request.params);
      const table = await store.tableByCode(code, now());
      if (!table) throw new HttpError(404, 'no_table', 'That table has closed, or never opened.');
      return view(table);
    });

    app.post('/tables/:code/join', async (request) => {
      const { userId } = await user(request);
      const { code } = parse(codeParams, request.params);
      const table = await store.joinTable(code, userId, now());
      if (!table) throw new HttpError(404, 'no_table', 'That table has closed, or never opened.');
      if (table.hostUserId === userId) throw new HttpError(409, 'own_table', 'You are already at this table, as the host.');
      if (table.friendUserId !== userId) throw new HttpError(409, 'seat_taken', 'Someone else has already taken the seat.');
      return view(table, userId);
    });
  };
