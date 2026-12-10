import type { ChapterId, CodexId, CollectibleId, GameId, ItemId, LocationId, ObjectiveId, SceneId } from '@tamga/content';
import {
  CHAPTER_IDS,
  CHAPTERS,
  chapterFor,
  CODEX,
  COLLECTIBLES,
  hubFor,
  itemFor,
  ITEMS,
  locationFor,
  nextChapter,
  objectivesFor,
  OBJECTIVES,
  requiredObjectives,
  SCENES,
} from '@tamga/content';

/*
 * The player's progress (PRD §7.2 PlayerProgress) and the progression rules (§7.4), as pure
 * functions: each takes a Progress and returns a new one, never mutating. The store calls these.
 */

export type ChapterStatus = 'locked' | 'available' | 'inProgress' | 'completed';

/** One sealed game's result, for the chapter's Proof Card (PRD §5.13, §7.2). */
export interface SealedResult {
  game: GameId;
  chapter: ChapterId;
  table: string;
  outcome: string;
  reveals: readonly { txHash: `0x${string}`; label: string }[];
  /** ISO time. */
  at: string;
  /** Made up by the dev menu; real results come from the chain in Phase 12. */
  mock?: boolean;
}

export interface Progress {
  /** The chapter Continue resumes. */
  currentChapter: ChapterId;
  /** Where Wren is on the World Map: always a location of currentChapter (PRD §5.5). */
  currentLocation: LocationId;
  unlockedChapters: readonly ChapterId[];
  startedChapters: readonly ChapterId[];
  completedChapters: readonly ChapterId[];
  completedObjectives: readonly ObjectiveId[];
  collectedItems: readonly CollectibleId[];
  /** Seals on Tamsin's letter opened so far, 1–5. */
  letterSealsOpened: readonly number[];
  sealedResults: readonly SealedResult[];
  playTimeMs: Readonly<Partial<Record<ChapterId, number>>>;
  /** What is in Wren's satchel, and how many (PRD §5.8). Items without a count are not held. */
  inventory: Readonly<Record<ItemId, number>>;
  /** Story switches set by dialogue (PRD §5.7). */
  flags: Readonly<Record<string, boolean>>;
  /** Sealed Wax in Wren's purse (PRD §5.8): a local balance until the chain holds it (Phase 12). */
  wax: number;
  /** Ledger's Noted pages found so far, in the order they were noted. */
  codexPages: readonly CodexId[];
  /** Dialogue scenes that have played to the end; each plays once. */
  seenScenes: readonly SceneId[];
  /** Achievements earned (PRD §7.2), hidden ones included. */
  achievements: readonly AchievementId[];
  /** ISO time of the last change. */
  lastPlayed: string;
}

/** A courier's wage: enough for a few sparks before anyone gives her more. */
export const STARTING_WAX = 3;

const add = <T>(list: readonly T[], item: T): readonly T[] => (list.includes(item) ? list : [...list, item]);

function touched(progress: Progress): Progress {
  return { ...progress, lastPlayed: new Date().toISOString() };
}

/** A new game unlocks the Prologue and Chapter I: every chapter whose condition is 'start'. */
export function newProgress(): Progress {
  return touched({
    currentChapter: 'prologue',
    currentLocation: hubFor('prologue').id,
    unlockedChapters: CHAPTERS.filter((c) => c.unlockCondition.type === 'start').map((c) => c.id),
    startedChapters: [],
    completedChapters: [],
    completedObjectives: [],
    collectedItems: [],
    letterSealsOpened: [],
    sealedResults: [],
    playTimeMs: {},
    inventory: {},
    wax: STARTING_WAX,
    flags: {},
    codexPages: [],
    seenScenes: [],
    achievements: [],
    lastPlayed: '',
  });
}

export function chapterStatus(progress: Progress, id: ChapterId): ChapterStatus {
  if (progress.completedChapters.includes(id)) return 'completed';
  if (!progress.unlockedChapters.includes(id)) return 'locked';
  const begun =
    progress.startedChapters.includes(id) || objectivesFor(id).some((o) => progress.completedObjectives.includes(o.id));
  return begun ? 'inProgress' : 'available';
}

export interface Count {
  done: number;
  total: number;
}

/** Required objectives done in a chapter: the card's progress bar. */
export function requiredCount(progress: Progress, id: ChapterId): Count {
  const required = requiredObjectives(id);
  return { done: required.filter((o) => progress.completedObjectives.includes(o.id)).length, total: required.length };
}

/** All objectives done in a chapter, optional ones included: the Chapter Complete tally. */
export function objectiveCount(progress: Progress, id: ChapterId): Count {
  const all = objectivesFor(id);
  return { done: all.filter((o) => progress.completedObjectives.includes(o.id)).length, total: all.length };
}

export function collectibleCount(progress: Progress, id: ChapterId): Count {
  const all = chapterFor(id).collectibles;
  return { done: all.filter((c) => progress.collectedItems.includes(c)).length, total: all.length };
}

/**
 * Begins (or resumes, or replays) a chapter. Locked chapters cannot be started. Wren stays where
 * she is if that place belongs to the chapter, and otherwise arrives at its hub.
 */
export function startChapter(progress: Progress, id: ChapterId): Progress {
  if (!progress.unlockedChapters.includes(id)) return progress;
  const stay = locationFor(progress.currentLocation)?.chapter === id;
  return touched({
    ...progress,
    currentChapter: id,
    currentLocation: stay ? progress.currentLocation : hubFor(id).id,
    startedChapters: add(progress.startedChapters, id),
  });
}

/** Moves Wren to a location of the current chapter. The map decides whether she may go (map.ts). */
export function moveTo(progress: Progress, id: LocationId): Progress {
  if (locationFor(id)?.chapter !== progress.currentChapter || progress.currentLocation === id) return progress;
  return touched({ ...progress, currentLocation: id });
}

export function completeObjective(progress: Progress, id: ObjectiveId): Progress {
  if (!OBJECTIVES.some((o) => o.id === id)) return progress;
  return touched({ ...progress, completedObjectives: add(progress.completedObjectives, id) });
}

export function collect(progress: Progress, id: CollectibleId): Progress {
  if (!COLLECTIBLES.some((c) => c.id === id)) return progress;
  return touched({ ...progress, collectedItems: add(progress.collectedItems, id) });
}

/** Adds an item. Stackable items count up; anything else is held once. */
export function giveItem(progress: Progress, id: ItemId, qty = 1): Progress {
  const item = itemFor(id);
  if (!item || qty <= 0) return progress;
  const held = progress.inventory[id] ?? 0;
  const count = item.stackable ? held + qty : 1;
  if (count === held) return progress;
  return touched({ ...progress, inventory: { ...progress.inventory, [id]: count } });
}

/** Removes some of an item (all of it by default). */
export function takeItem(progress: Progress, id: ItemId, qty = Infinity): Progress {
  const held = progress.inventory[id] ?? 0;
  if (held === 0) return progress;
  const inventory = { ...progress.inventory };
  const left = held - Math.min(held, qty);
  if (left > 0) inventory[id] = left;
  else delete inventory[id];
  return touched({ ...progress, inventory });
}

/** Adds Wax (or takes it, with a negative amount); the purse never goes below zero. */
export function addWax(progress: Progress, amount: number): Progress {
  const wax = Math.max(0, progress.wax + Math.round(amount));
  return wax === progress.wax ? progress : touched({ ...progress, wax });
}

export function setFlag(progress: Progress, flag: string, value: boolean): Progress {
  if ((progress.flags[flag] ?? false) === value) return progress;
  return touched({ ...progress, flags: { ...progress.flags, [flag]: value } });
}

export function notePage(progress: Progress, id: CodexId): Progress {
  if (!CODEX.some((p) => p.id === id) || progress.codexPages.includes(id)) return progress;
  return touched({ ...progress, codexPages: [...progress.codexPages, id] });
}

/** The achievements there are. Never Peeked is hidden until earned (PRD §5.11, Board 5). */
export const ACHIEVEMENTS = {
  'never-peeked': { title: 'Never Peeked', body: 'You delivered the letter without ever trying to open the last seal.', hidden: true },
  'curtains-up': { title: 'Curtains Up', body: 'You brought Midwinter back to Vitrea.', hidden: false },
} as const;
export type AchievementId = keyof typeof ACHIEVEMENTS;
const isAchievement = (v: unknown): v is AchievementId => typeof v === 'string' && v in ACHIEVEMENTS;

export function grantAchievement(progress: Progress, id: AchievementId): Progress {
  if (progress.achievements.includes(id)) return progress;
  return touched({ ...progress, achievements: [...progress.achievements, id] });
}

export function markSeen(progress: Progress, id: SceneId): Progress {
  if (progress.seenScenes.includes(id)) return progress;
  return touched({ ...progress, seenScenes: [...progress.seenScenes, id] });
}

export function addPlayTime(progress: Progress, id: ChapterId, ms: number): Progress {
  if (ms <= 0) return progress;
  return { ...progress, playTimeMs: { ...progress.playTimeMs, [id]: (progress.playTimeMs[id] ?? 0) + ms } };
}

/**
 * Whether a chapter can be completed now (PRD §7.4): it is unlocked, all its required objectives
 * are done (the sealed game always among them), and Chapter I also needs the Prologue.
 */
export function canComplete(progress: Progress, id: ChapterId): { ok: true } | { ok: false; reason: string } {
  if (!progress.unlockedChapters.includes(id)) return { ok: false, reason: 'This chapter is still locked.' };
  if (id === 'ch1' && !progress.completedChapters.includes('prologue')) {
    return { ok: false, reason: 'Finish the Prologue before Chapter I can end.' };
  }
  const missing = requiredObjectives(id).filter((o) => !progress.completedObjectives.includes(o.id));
  if (missing.length > 0) return { ok: false, reason: `Still to do: ${missing.map((o) => o.title).join('; ')}.` };
  return { ok: true };
}

/**
 * Completes a chapter (PRD §7.4): it becomes completed, the next chapter unlocks, its letter seal
 * opens, and its sealed results join the Proof Card. Replaying adds results and never relocks.
 * Returns the input unchanged if canComplete says no.
 */
export function completeChapter(progress: Progress, id: ChapterId, results: readonly SealedResult[] = []): Progress {
  if (!canComplete(progress, id).ok) return progress;
  const chapter = chapterFor(id);
  const next = nextChapter(id);
  return touched({
    ...progress,
    completedChapters: add(progress.completedChapters, id),
    unlockedChapters: next ? add(progress.unlockedChapters, next.id) : progress.unlockedChapters,
    letterSealsOpened: chapter.letterSeal
      ? add(progress.letterSealsOpened, chapter.letterSeal.index)
      : progress.letterSealsOpened,
    sealedResults: [...progress.sealedResults, ...results],
  });
}

/** Records a sealed game's result for the chapter's Proof Card. Replays add more. */
export function recordResult(progress: Progress, result: SealedResult): Progress {
  return touched({ ...progress, sealedResults: [...progress.sealedResults, result] });
}

export function resultsFor(progress: Progress, id: ChapterId): SealedResult[] {
  return progress.sealedResults.filter((r) => r.chapter === id);
}

// ── Loading a stored save ──────────────────────────────────────────────────

const CHAPTER_SET = new Set<string>(CHAPTER_IDS);
const OBJECTIVE_SET = new Set(OBJECTIVES.map((o) => o.id));
const COLLECTIBLE_SET = new Set(COLLECTIBLES.map((c) => c.id));
const CODEX_SET = new Set(CODEX.map((p) => p.id));
const SCENE_SET = new Set(SCENES.map((s) => s.id));
const ITEM_MAP = new Map(ITEMS.map((i) => [i.id, i]));

const record = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

const isChapter = (v: unknown): v is ChapterId => typeof v === 'string' && CHAPTER_SET.has(v);

function ids<T extends string | number>(value: unknown, valid: (v: unknown) => v is T): T[] {
  return Array.isArray(value) ? [...new Set(value.filter(valid))] : [];
}

function parseResult(raw: unknown): SealedResult | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (!isChapter(r.chapter) || typeof r.game !== 'string' || !Array.isArray(r.reveals)) return null;
  const reveals = r.reveals.flatMap((x: unknown) => {
    if (typeof x !== 'object' || x === null) return [];
    const { txHash, label } = x as Record<string, unknown>;
    return typeof txHash === 'string' && /^0x[0-9a-fA-F]{64}$/.test(txHash) && typeof label === 'string'
      ? [{ txHash: txHash as `0x${string}`, label }]
      : [];
  });
  return {
    game: r.game as GameId,
    chapter: r.chapter,
    table: typeof r.table === 'string' ? r.table : '',
    outcome: typeof r.outcome === 'string' ? r.outcome : '',
    reveals,
    at: typeof r.at === 'string' ? r.at : '',
    mock: r.mock === true ? true : undefined,
  };
}

/**
 * Turns a stored save back into a valid Progress, dropping anything unknown (ids from an older
 * content version, corrupt entries). The start chapters are always unlocked.
 */
export function sanitizeProgress(raw: unknown): Progress | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  const base = newProgress();
  const unlocked = ids(r.unlockedChapters, isChapter);
  const playTime: Partial<Record<ChapterId, number>> = {};
  if (typeof r.playTimeMs === 'object' && r.playTimeMs !== null) {
    Object.entries(r.playTimeMs as Record<string, unknown>).forEach(([k, v]) => {
      if (isChapter(k) && typeof v === 'number' && Number.isFinite(v) && v > 0) playTime[k] = v;
    });
  }
  const currentChapter = isChapter(r.currentChapter) ? r.currentChapter : base.currentChapter;
  const savedLocation = typeof r.currentLocation === 'string' ? locationFor(r.currentLocation) : undefined;
  return {
    currentChapter,
    // Saves from before the map (Phase 3) have no location: Wren starts at the chapter's hub.
    currentLocation: savedLocation?.chapter === currentChapter ? savedLocation.id : hubFor(currentChapter).id,
    unlockedChapters: [...new Set([...base.unlockedChapters, ...unlocked])],
    startedChapters: ids(r.startedChapters, isChapter),
    completedChapters: ids(r.completedChapters, isChapter),
    completedObjectives: ids(r.completedObjectives, (v): v is string => typeof v === 'string' && OBJECTIVE_SET.has(v)),
    collectedItems: ids(r.collectedItems, (v): v is string => typeof v === 'string' && COLLECTIBLE_SET.has(v)),
    letterSealsOpened: ids(r.letterSealsOpened, (v): v is number => typeof v === 'number' && [1, 2, 3, 4, 5].includes(v)),
    sealedResults: Array.isArray(r.sealedResults)
      ? r.sealedResults.map(parseResult).filter((x): x is SealedResult => x !== null)
      : [],
    playTimeMs: playTime,
    // Saves from before Phase 6 have none of these, and start with an empty satchel.
    inventory: Object.fromEntries(
      Object.entries(record(r.inventory)).flatMap(([id, n]) => {
        const item = ITEM_MAP.get(id);
        if (!item || typeof n !== 'number' || !Number.isFinite(n) || n < 1) return [];
        return [[id, item.stackable ? Math.min(999, Math.floor(n)) : 1]];
      }),
    ),
    wax: typeof r.wax === 'number' && Number.isFinite(r.wax) && r.wax >= 0 ? Math.min(99_999, Math.floor(r.wax)) : STARTING_WAX,
    flags: Object.fromEntries(Object.entries(record(r.flags)).filter((e): e is [string, boolean] => typeof e[1] === 'boolean')),
    codexPages: ids(r.codexPages, (v): v is string => typeof v === 'string' && CODEX_SET.has(v)),
    seenScenes: ids(r.seenScenes, (v): v is string => typeof v === 'string' && SCENE_SET.has(v)),
    achievements: ids(r.achievements, isAchievement),
    lastPlayed: typeof r.lastPlayed === 'string' ? r.lastPlayed : base.lastPlayed,
  };
}
