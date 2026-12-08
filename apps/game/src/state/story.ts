import type { Condition, DialogueChoice, DialogueNode, Effect, GameId, LocationId, NpcId, Scene, SceneId } from '@tamga/content';
import { chapterFor, itemFor, locationFor, objectiveFor, SCENES, scenesAt } from '@tamga/content';
import type { Progress } from './progress';
import * as rules from './progress';

/*
 * The story rules (PRD §5.7), as pure functions over Progress: whether a condition holds, which
 * scene a place or a person starts, who stands where, and what each effect changes. The dialogue
 * runner in actions.ts walks the graphs; everything it decides comes from here.
 */

/** Wren and Ledger travel together: Ledger rides on her shoulder and never stands in a street. */
const NEVER_STANDING: readonly NpcId[] = ['wren', 'ledger'];

export function conditionMet(progress: Progress, condition: Condition): boolean {
  switch (condition.type) {
    case 'item':
      return (progress.inventory[condition.item] ?? 0) > 0;
    case 'flag':
      return (progress.flags[condition.flag] ?? false) === condition.value;
    case 'objective':
      return progress.completedObjectives.includes(condition.objective);
    case 'scene':
      return progress.seenScenes.includes(condition.scene);
  }
}

/** How an unmet condition reads under a greyed-out choice. */
export function conditionHint(condition: Condition): string {
  switch (condition.type) {
    case 'item':
      return 'Needs something you do not have';
    case 'objective':
      return `Needs: ${objectiveFor(condition.objective)?.title ?? 'more to happen first'}`;
    default:
      return 'Not yet';
  }
}

const ready = (progress: Progress, scene: Scene) =>
  !progress.seenScenes.includes(scene.id) && (scene.requires ?? []).every((c) => conditionMet(progress, c));

/** The scene arriving at a location starts, if one is waiting. */
export function enterScene(progress: Progress, location: LocationId): Scene | undefined {
  return scenesAt(location).find((s) => s.trigger.type === 'enter' && ready(progress, s));
}

/** The scene talking to someone starts, if one is waiting; otherwise they say their idle line. */
export function talkScene(progress: Progress, location: LocationId, npc: NpcId): Scene | undefined {
  return scenesAt(location).find((s) => s.trigger.type === 'talk' && s.trigger.npc === npc && ready(progress, s));
}

/**
 * Who stands at a location: everyone in its scenes (other than follow-on scenes, whose people
 * burst in), minus whoever has left.
 */
export function npcsAt(progress: Progress, location: LocationId): NpcId[] {
  const scenes = scenesAt(location);
  if (scenes.length === 0) {
    // A chapter whose story is written keeps its people where its scenes put them; one not yet
    // written has its seal-giver waiting at every place.
    const place = locationFor(location);
    if (!place || SCENES.some((s) => s.chapter === place.chapter)) return [];
    return [chapterFor(place.chapter).letterSeal?.grantedBy ?? 'tamsin'];
  }
  const gone = new Set(scenes.filter((s) => progress.seenScenes.includes(s.id)).flatMap((s) => s.leaves ?? []));
  const here = scenes
    .filter((s) => s.trigger.type !== 'follow')
    .flatMap((s) => [...(s.trigger.type === 'talk' ? [s.trigger.npc] : []), ...s.participants]);
  return [...new Set(here)].filter((npc) => !NEVER_STANDING.includes(npc) && !gone.has(npc));
}

/** Whether someone has a scene waiting: their marker shows it. */
export function hasNews(progress: Progress, location: LocationId, npc: NpcId): boolean {
  return talkScene(progress, location, npc) !== undefined;
}

export function choiceOpen(progress: Progress, choice: DialogueChoice): boolean {
  return !choice.requires || conditionMet(progress, choice.requires);
}

/** Effects that change the world rather than progress; the runner does these when the scene ends. */
export type WorldEffect = Extract<Effect, { type: 'startSealedGame' | 'startScene' | 'completeChapter' }>;
/** Effects shown at once but stored nowhere. */
export type CueEffect = Extract<Effect, { type: 'camera' }>;

export interface Applied {
  progress: Progress;
  /** For the toasts: what changed, in plain words. */
  notices: { title: string; body: string }[];
  world: WorldEffect[];
  cues: CueEffect[];
}

/** Applies a node's or a choice's effects in order. */
export function applyEffects(progress: Progress, effects: readonly Effect[] = []): Applied {
  const out: Applied = { progress, notices: [], world: [], cues: [] };
  for (const effect of effects) {
    const before = out.progress;
    switch (effect.type) {
      case 'give':
        out.progress = rules.giveItem(out.progress, effect.item, effect.qty);
        if (out.progress !== before) {
          const qty = effect.qty ?? 1;
          out.notices.push({ title: 'Into the satchel', body: `${itemFor(effect.item)?.name ?? 'Something'}${qty > 1 ? ` ×${qty}` : ''} (I)` });
        }
        break;
      case 'take':
        out.progress = rules.takeItem(out.progress, effect.item, effect.qty);
        break;
      case 'flag':
        out.progress = rules.setFlag(out.progress, effect.flag, effect.value);
        break;
      case 'objective':
        out.progress = rules.completeObjective(out.progress, effect.objective);
        if (out.progress !== before) {
          out.notices.push({ title: 'Objective complete', body: objectiveFor(effect.objective)?.title ?? '' });
        }
        break;
      case 'codex':
        out.progress = rules.notePage(out.progress, effect.page);
        if (out.progress !== before) out.notices.push({ title: 'Noted', body: 'Ledger added a page to the Codex (C).' });
        break;
      case 'camera':
        out.cues.push(effect);
        break;
      case 'wax':
        out.progress = rules.addWax(out.progress, effect.amount);
        out.notices.push({ title: 'Into the purse', body: `${effect.amount} sealed Wax` });
        break;
      default:
        out.world.push(effect);
    }
  }
  return out;
}

/** Splits a line into pages that fit the dialogue box, breaking between words. */
export function paginate(text: string, perPage = 120): string[] {
  const pages: string[] = [];
  let page = '';
  for (const word of text.split(/\s+/)) {
    if (page && page.length + 1 + word.length > perPage) {
      pages.push(page);
      page = word;
    } else {
      page = page ? `${page} ${word}` : word;
    }
  }
  if (page) pages.push(page);
  return pages;
}

/**
 * A sealed table can be sat at once the scene that sets it up has played, and then again for a
 * replay. Returns the game and the scene to play after a first win, if any.
 */
export function tableAt(progress: Progress, location: LocationId): { game: GameId; then: SceneId | null } | null {
  const game = locationFor(location)?.sealedGame;
  if (!game) return null;
  // The latest scene that sat Wren down here; a follow scene not yet played wins (the Gift Ring's
  // morning sitting comes after its evening one).
  let found: { game: GameId; then: SceneId | null } | null = null;
  for (const scene of SCENES) {
    if (!progress.seenScenes.includes(scene.id)) continue;
    for (const node of Object.values(scene.nodes)) {
      const start = node.effects?.find((e) => e.type === 'startSealedGame' && e.game === game);
      if (start?.type !== 'startSealedGame') continue;
      const then = start.then ?? null;
      if (!found || !found.then || progress.seenScenes.includes(found.then) || (then && !progress.seenScenes.includes(then))) found = { game, then };
    }
  }
  return found;
}

/** A node ends its scene when it leads nowhere. */
export const endsScene = (node: DialogueNode): boolean => !node.next && !node.choices?.length;
