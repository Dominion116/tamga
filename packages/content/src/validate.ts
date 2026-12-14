import { CHAPTERS } from './chapters';
import { CODEX } from './codex';
import { ITEMS } from './items';
import { COURIER_ROUTE, LOCATIONS } from './locations';
import { COLLECTIBLES, OBJECTIVES } from './objectives';
import { SCENES } from './scenes';
import { chapterSchema, codexPageSchema, collectibleSchema, itemSchema, locationSchema, objectiveSchema, sceneSchema } from './schemas';
import type { Condition, Effect, Scene } from './types';
import { CHAPTER_IDS } from './types';

/**
 * Validates every content record against its schema, then the rules no single schema can see:
 * unique ids, references that resolve, and the v1 shape (PRD §7.1, §7.4). Returns a list of
 * problems; an empty list means the content is sound.
 */
export function validateContent(): string[] {
  const problems: string[] = [];

  const check = <T>(label: string, items: readonly T[], schema: { safeParse: (v: unknown) => { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } } }) => {
    items.forEach((item, i) => {
      const result = schema.safeParse(item);
      if (!result.success) {
        result.error?.issues.forEach((issue) =>
          problems.push(`${label}[${i}].${issue.path.map(String).join('.')}: ${issue.message}`),
        );
      }
    });
  };
  check('chapters', CHAPTERS, chapterSchema);
  check('objectives', OBJECTIVES, objectiveSchema);
  check('collectibles', COLLECTIBLES, collectibleSchema);
  check('locations', LOCATIONS, locationSchema);
  check('items', ITEMS, itemSchema);
  check('codex', CODEX, codexPageSchema);
  check('scenes', SCENES, sceneSchema);

  const unique = (label: string, ids: readonly string[]) => {
    const seen = new Set<string>();
    ids.forEach((id) => {
      if (seen.has(id)) problems.push(`${label}: duplicate id "${id}"`);
      seen.add(id);
    });
  };
  unique('chapters', CHAPTERS.map((c) => c.id));
  unique('objectives', OBJECTIVES.map((o) => o.id));
  unique('collectibles', COLLECTIBLES.map((c) => c.id));
  unique('locations', CHAPTERS.flatMap((c) => c.locations));
  unique('location records', LOCATIONS.map((l) => l.id));
  unique('items', ITEMS.map((i) => i.id));
  unique('codex', CODEX.map((p) => p.id));
  unique('scenes', SCENES.map((s) => s.id));
  unique('chapter scenes', CHAPTERS.flatMap((c) => c.scenes));

  // Exactly the Prologue and three chapters, in order (PRD §7.1).
  if (CHAPTERS.map((c) => c.id).join() !== CHAPTER_IDS.join()) {
    problems.push(`chapters: expected ${CHAPTER_IDS.join(', ')} in that order`);
  }
  CHAPTERS.forEach((c, i) => {
    if (c.number !== i) problems.push(`${c.id}: number should be ${i}`);
  });

  const objectives = new Map(OBJECTIVES.map((o) => [o.id, o]));
  const collectibles = new Map(COLLECTIBLES.map((c) => [c.id, c]));
  const chapterIds = new Set<string>(CHAPTER_IDS);

  CHAPTERS.forEach((chapter) => {
    chapter.objectives.forEach((id) => {
      const objective = objectives.get(id);
      if (!objective) problems.push(`${chapter.id}: objective "${id}" does not exist`);
      else if (objective.chapter !== chapter.id) problems.push(`${chapter.id}: objective "${id}" belongs to ${objective.chapter}`);
    });
    chapter.collectibles.forEach((id) => {
      const collectible = collectibles.get(id);
      if (!collectible) problems.push(`${chapter.id}: collectible "${id}" does not exist`);
      else if (collectible.chapter !== chapter.id) problems.push(`${chapter.id}: collectible "${id}" belongs to ${collectible.chapter}`);
    });
    if (!chapter.objectives.some((id) => objectives.get(id)?.required)) {
      problems.push(`${chapter.id}: needs at least one required objective`);
    }
    if (chapter.unlockCondition.type === 'chapterComplete' && !chapterIds.has(chapter.unlockCondition.chapter)) {
      problems.push(`${chapter.id}: unlocks after an unknown chapter`);
    }
  });

  // Every objective and collectible is listed by its own chapter.
  OBJECTIVES.forEach((o) => {
    if (!CHAPTERS.find((c) => c.id === o.chapter)?.objectives.includes(o.id)) {
      problems.push(`objective "${o.id}" is not listed by ${o.chapter}`);
    }
  });
  COLLECTIBLES.forEach((c) => {
    if (!CHAPTERS.find((ch) => ch.id === c.chapter)?.collectibles.includes(c.id)) {
      problems.push(`collectible "${c.id}" is not listed by ${c.chapter}`);
    }
  });

  // Chapters I–III open seals 1–3, one each, in order; the Prologue opens none.
  CHAPTERS.forEach((c) => {
    const expected = c.number === 0 ? undefined : c.number;
    if (c.letterSeal?.index !== expected) problems.push(`${c.id}: letter seal should be ${expected ?? 'none'}`);
  });
  const last = CHAPTERS.find((c) => c.letterSeal?.index === 3);
  if (last?.letterSeal?.fragment !== null) problems.push('the last seal’s fragment must stay null: it is never shown');

  // Locations (PRD §7.3): every listed location exists in its own chapter, the hub is there from
  // the start, and every objective, collectible and sealed game sits at exactly one location.
  const locations = new Map(LOCATIONS.map((l) => [l.id, l]));
  CHAPTERS.forEach((chapter) => {
    chapter.locations.forEach((id) => {
      const location = locations.get(id);
      if (!location) problems.push(`${chapter.id}: location "${id}" does not exist`);
      else if (location.chapter !== chapter.id) problems.push(`${chapter.id}: location "${id}" belongs to ${location.chapter}`);
    });
    const hub = locations.get(chapter.locations[0] ?? '');
    if (!hub) problems.push(`${chapter.id}: needs a hub location`);
    else if (hub.discoveredBy.type !== 'chapterStarted') problems.push(`${chapter.id}: its hub must be known from the start`);

    const placed = (ids: readonly string[], kind: string) =>
      ids.forEach((id) => {
        const at = LOCATIONS.filter((l) => l.chapter === chapter.id && (kind === 'game' ? l.sealedGame === id : (kind === 'objective' ? l.objectives : l.collectibles).includes(id)));
        if (at.length !== 1) problems.push(`${chapter.id}: ${kind} "${id}" is at ${at.length} locations (needs exactly 1)`);
      });
    placed(chapter.objectives, 'objective');
    placed(chapter.collectibles, 'collectible');
    placed(chapter.sealedGames, 'game');
  });
  LOCATIONS.forEach((l) => {
    if (!CHAPTERS.find((c) => c.id === l.chapter)?.locations.includes(l.id)) problems.push(`location "${l.id}" is not listed by ${l.chapter}`);
    if (l.discoveredBy.type === 'objective' && objectives.get(l.discoveredBy.objective)?.chapter !== l.chapter) {
      problems.push(`location "${l.id}" is discovered by an objective outside its chapter`);
    }
  });
  COURIER_ROUTE.forEach((id) => {
    if (locations.get(id)?.chapter !== 'ch3') problems.push(`courier route: "${id}" is not a Chapter III location`);
  });

  problems.push(...validateScenes(SCENES));

  return problems;
}

/**
 * Dialogue graphs (PRD §5.7): every reference resolves, every node is reachable, and the story's
 * required objectives are each granted somewhere. Exported so tests can feed it broken scenes.
 */
export function validateScenes(scenes: readonly Scene[]): string[] {
  const problems: string[] = [];
  const items = new Set(ITEMS.map((i) => i.id));
  const pages = new Map(CODEX.map((p) => [p.id, p]));
  const objectives = new Map(OBJECTIVES.map((o) => [o.id, o]));
  const locations = new Map(LOCATIONS.map((l) => [l.id, l]));
  const byId = new Map(scenes.map((s) => [s.id, s]));
  const granted = new Set<string>();
  const started = new Set<string>();

  const condition = (where: string, c: Condition) => {
    if (c.type === 'item' && !items.has(c.item)) problems.push(`${where}: requires unknown item "${c.item}"`);
    if (c.type === 'objective' && !objectives.has(c.objective)) problems.push(`${where}: requires unknown objective "${c.objective}"`);
    if (c.type === 'scene' && !byId.has(c.scene)) problems.push(`${where}: requires unknown scene "${c.scene}"`);
  };
  const effect = (where: string, scene: Scene, e: Effect) => {
    if ((e.type === 'give' || e.type === 'take') && !items.has(e.item)) problems.push(`${where}: unknown item "${e.item}"`);
    if (e.type === 'codex' && !pages.has(e.page)) problems.push(`${where}: unknown codex page "${e.page}"`);
    if (e.type === 'objective') {
      const o = objectives.get(e.objective);
      if (!o) problems.push(`${where}: unknown objective "${e.objective}"`);
      else if (o.chapter !== scene.chapter) problems.push(`${where}: objective "${e.objective}" belongs to ${o.chapter}`);
      granted.add(e.objective);
    }
    if (e.type === 'startScene') {
      const target = byId.get(e.scene);
      if (!target) problems.push(`${where}: starts unknown scene "${e.scene}"`);
      else if (target.trigger.type !== 'follow') problems.push(`${where}: starts "${e.scene}", which is not a follow scene`);
      started.add(e.scene);
    }
    if (e.type === 'completeChapter' && e.chapter !== scene.chapter) problems.push(`${where}: completes another chapter`);
    if (e.type === 'startSealedGame') {
      if (locations.get(scene.location)?.sealedGame !== e.game) problems.push(`${where}: ${e.game} is not played at ${scene.location}`);
      if (e.then) {
        const after = byId.get(e.then);
        if (!after) problems.push(`${where}: plays unknown scene "${e.then}" after the game`);
        else if (after.trigger.type !== 'follow') problems.push(`${where}: "${e.then}" after the game is not a follow scene`);
        started.add(e.then);
      }
    }
  };

  scenes.forEach((scene) => {
    const at = `scene "${scene.id}"`;
    const chapter = CHAPTERS.find((c) => c.id === scene.chapter);
    if (!chapter?.scenes.includes(scene.id)) problems.push(`${at}: not listed by ${scene.chapter}`);
    if (locations.get(scene.location)?.chapter !== scene.chapter) problems.push(`${at}: location "${scene.location}" is not in ${scene.chapter}`);
    if (scene.trigger.type === 'talk' && !scene.participants.includes(scene.trigger.npc)) problems.push(`${at}: talks to someone who is not there`);
    scene.requires?.forEach((c) => condition(at, c));
    scene.leaves?.forEach((npc) => {
      if (!scene.participants.includes(npc)) problems.push(`${at}: ${npc} leaves but was never there`);
    });

    const nodes = scene.nodes;
    if (!nodes[scene.start]) problems.push(`${at}: start node "${scene.start}" does not exist`);
    Object.entries(nodes).forEach(([id, node]) => {
      const where = `${at} node "${id}"`;
      if (node.next && node.choices) problems.push(`${where}: has both next and choices`);
      if (node.next && !nodes[node.next]) problems.push(`${where}: next "${node.next}" does not exist`);
      if (node.speaker !== 'narrator' && node.speaker !== 'wren' && !scene.participants.includes(node.speaker)) {
        problems.push(`${where}: ${node.speaker} speaks but is not a participant`);
      }
      node.effects?.forEach((e) => effect(where, scene, e));
      node.choices?.forEach((choice, i) => {
        if (!nodes[choice.next]) problems.push(`${where} choice ${i}: next "${choice.next}" does not exist`);
        if (choice.requires) condition(`${where} choice ${i}`, choice.requires);
        choice.effects?.forEach((e) => effect(`${where} choice ${i}`, scene, e));
      });
      if (node.choices && !node.choices.some((c) => !c.requires)) problems.push(`${where}: every choice is gated, so the player can get stuck`);
    });

    // Every node is reachable from the start.
    const seen = new Set<string>();
    const queue = [scene.start];
    while (queue.length) {
      const id = queue.pop() as string;
      const node = nodes[id];
      if (seen.has(id) || !node) continue;
      seen.add(id);
      if (node.next) queue.push(node.next);
      node.choices?.forEach((c) => queue.push(c.next));
    }
    Object.keys(nodes).forEach((id) => {
      if (!seen.has(id)) problems.push(`${at}: node "${id}" is unreachable`);
    });
  });

  scenes.forEach((s) => {
    if (s.trigger.type === 'follow' && !started.has(s.id)) problems.push(`scene "${s.id}": follow scene that nothing starts`);
  });

  // In every chapter that has scenes, each required objective is granted by a scene or is the
  // objective of the chapter's sealed game (granted when the game is won).
  CHAPTERS.filter((c) => scenes.some((s) => s.chapter === c.id)).forEach((chapter) => {
    chapter.objectives.forEach((id) => {
      if (!objectives.get(id)?.required || granted.has(id)) return;
      const at = LOCATIONS.find((l) => l.objectives.includes(id));
      if (!at?.sealedGame) problems.push(`${chapter.id}: required objective "${id}" is never granted`);
    });
  });

  return problems;
}
