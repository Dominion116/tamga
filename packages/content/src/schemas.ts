import { z } from 'zod';
import { MAP_HEIGHT, MAP_WIDTH } from './locations';
import type { Chapter, Collectible, Location, Objective } from './types';
import { CHAPTER_IDS, GAME_IDS, NPC_IDS, WARD_IDS } from './types';

/*
 * Zod schemas for the content (PRD §7.1). Used by validate.ts and the tests, never by the game,
 * so zod stays out of the game bundle.
 */

const kebabId = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'ids are kebab-case');
const text = z.string().trim().min(1);
const share = z.number().min(0).max(1);

export const chapterIdSchema = z.enum(CHAPTER_IDS);

export const chapterSchema = z.object({
  id: chapterIdSchema,
  number: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  title: text,
  description: text.max(90, 'a card description is one line'),
  summary: text,
  theme: text,
  ward: z.enum(WARD_IDS),
  nights: text,
  art: z.object({
    card: z.string().nullable(),
    complete: z.string().nullable(),
    palette: z
      .object({ glass: share, candle: share })
      .refine((p) => Math.abs(p.glass + p.candle - 1) < 1e-9, 'palette weights add up to 1'),
  }),
  locations: z.array(kebabId).readonly(),
  objectives: z.array(kebabId).readonly(),
  collectibles: z.array(kebabId).readonly(),
  scenes: z.array(kebabId).readonly(),
  sealedGames: z.array(z.enum(GAME_IDS)).readonly(),
  letterSeal: z
    .object({
      index: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
      grantedBy: z.enum(NPC_IDS),
      fragment: text.nullable(),
    })
    .optional(),
  unlockCondition: z.discriminatedUnion('type', [
    z.object({ type: z.literal('start') }),
    z.object({ type: z.literal('chapterComplete'), chapter: chapterIdSchema }),
  ]),
});

export const locationSchema = z.object({
  id: kebabId,
  chapter: chapterIdSchema,
  ward: z.enum(WARD_IDS),
  name: text,
  blurb: text,
  mapPos: z.object({
    x: z.number().int().min(8).max(MAP_WIDTH - 8),
    y: z.number().int().min(8).max(MAP_HEIGHT - 8),
  }),
  discoveredBy: z.discriminatedUnion('type', [
    z.object({ type: z.literal('chapterStarted') }),
    z.object({ type: z.literal('objective'), objective: kebabId }),
  ]),
  objectives: z.array(kebabId).readonly(),
  collectibles: z.array(kebabId).readonly(),
  sealedGame: z.enum(GAME_IDS).optional(),
});

export const objectiveSchema = z.object({
  id: kebabId,
  chapter: chapterIdSchema,
  title: text,
  required: z.boolean(),
});

export const collectibleSchema = z.object({
  id: kebabId,
  chapter: chapterIdSchema,
  name: text,
});

/*
 * Compile-time agreement between the handwritten types and the schemas: each must be assignable to
 * the other. If a field changes in one place only, the content package stops typechecking.
 */
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
export const schemasMatchTypes: [
  Same<z.infer<typeof chapterSchema>, Chapter>,
  Same<z.infer<typeof locationSchema>, Location>,
  Same<z.infer<typeof objectiveSchema>, Objective>,
  Same<z.infer<typeof collectibleSchema>, Collectible>,
] = [true, true, true, true];
