import { z } from 'zod';
import { MAP_HEIGHT, MAP_WIDTH } from './locations';
import type { Chapter, CodexPage, Collectible, Item, Location, Objective, Scene } from './types';
import { CHAPTER_IDS, EXPRESSIONS, GAME_IDS, ITEM_CATEGORIES, ITEM_ICONS, NPC_IDS, WARD_IDS } from './types';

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

export const itemSchema = z.object({
  id: kebabId,
  chapter: chapterIdSchema,
  name: text,
  description: text,
  note: text,
  icon: z.enum(ITEM_ICONS),
  category: z.enum(ITEM_CATEGORIES),
  stackable: z.boolean(),
  equip: z.enum(['ring', 'lantern']).optional(),
});

export const codexPageSchema = z.object({
  id: kebabId,
  chapter: chapterIdSchema,
  title: text,
  body: text,
  footnote: text,
});

const conditionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('item'), item: kebabId }),
  z.object({ type: z.literal('flag'), flag: kebabId, value: z.boolean() }),
  z.object({ type: z.literal('objective'), objective: kebabId }),
  z.object({ type: z.literal('scene'), scene: kebabId }),
]);

const effectSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('give'), item: kebabId, qty: z.number().int().positive().optional() }),
  z.object({ type: z.literal('take'), item: kebabId, qty: z.number().int().positive().optional() }),
  z.object({ type: z.literal('flag'), flag: kebabId, value: z.boolean() }),
  z.object({ type: z.literal('objective'), objective: kebabId }),
  z.object({ type: z.literal('codex'), page: kebabId }),
  z.object({ type: z.literal('startSealedGame'), game: z.enum(GAME_IDS), then: kebabId.optional() }),
  z.object({ type: z.literal('wax'), amount: z.number().int().positive() }),
  z.object({ type: z.literal('camera'), cue: z.enum(['shake', 'flash']) }),
  z.object({ type: z.literal('startScene'), scene: kebabId }),
  z.object({ type: z.literal('completeChapter'), chapter: chapterIdSchema }),
]);

const nodeSchema = z.object({
  speaker: z.union([z.enum(NPC_IDS), z.literal('narrator')]),
  text: text.max(320, 'a line fits in three pages of the dialogue box'),
  portrait: z.enum(EXPRESSIONS).optional(),
  next: z.string().min(1).optional(),
  choices: z
    .array(
      z.object({
        label: text.max(48, 'a choice fits on one line'),
        next: z.string().min(1),
        requires: conditionSchema.optional(),
        effects: z.array(effectSchema).readonly().optional(),
      }),
    )
    .min(2)
    .max(4)
    .readonly()
    .optional(),
  effects: z.array(effectSchema).readonly().optional(),
});

export const sceneSchema = z.object({
  id: kebabId,
  chapter: chapterIdSchema,
  location: kebabId,
  trigger: z.discriminatedUnion('type', [
    z.object({ type: z.literal('enter') }),
    z.object({ type: z.literal('talk'), npc: z.enum(NPC_IDS) }),
    z.object({ type: z.literal('follow') }),
  ]),
  requires: z.array(conditionSchema).readonly().optional(),
  participants: z.array(z.enum(NPC_IDS)).readonly(),
  leaves: z.array(z.enum(NPC_IDS)).readonly().optional(),
  start: z.string().min(1),
  nodes: z.record(z.string(), nodeSchema).readonly(),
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
  Same<z.infer<typeof itemSchema>, Item>,
  Same<z.infer<typeof codexPageSchema>, CodexPage>,
  Same<z.infer<typeof sceneSchema>, Scene>,
] = [true, true, true, true, true, true, true];
