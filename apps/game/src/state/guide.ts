import type { Effect, GameId, LocationId, NpcId, Scene } from '@tamga/content';
import { chapterFor, GAME_NAMES, locationFor, NPC_NAMES, objectiveFor, sceneFor } from '@tamga/content';
import type { Progress } from './progress';
import { conditionMet } from './story';

/*
 * The player's next step, worked out from the story itself: the first scene of the chapter, in
 * order, that is ready to play, or a game that was started and not finished. The HUD and the map
 * both show it, so there is always somewhere to go.
 */

export interface NextStep {
  location: LocationId;
  /** The instruction, from where Wren stands now: "Go to Market Row and talk to Tuck." */
  text: string;
  /** Who or what to walk up to when Wren is already at that place; null when there is nothing in particular. */
  target: { kind: 'npc'; npc: NpcId } | { kind: 'table' } | null;
}

const effectsOf = (scene: Scene): Effect[] =>
  Object.values(scene.nodes).flatMap((node) => [...(node.effects ?? []), ...(node.choices ?? []).flatMap((c) => c.effects ?? [])]);

/** Effects that move the story on. A scene with none of them can be skipped. */
const MOVES_ON: readonly Effect['type'][] = ['objective', 'flag', 'startSealedGame', 'startScene', 'completeChapter'];

function gameOf(scene: Scene): GameId | null {
  for (const e of effectsOf(scene)) if (e.type === 'startSealedGame') return e.game;
  return null;
}

export function nextStep(progress: Progress): NextStep | null {
  const scenes = chapterFor(progress.currentChapter).scenes.flatMap((id) => sceneFor(id) ?? []);
  const seen = (scene: Scene) => progress.seenScenes.includes(scene.id);
  /** How many games have been started at each place: the Gift Ring's table is played twice. */
  const sittings = new Map<LocationId, number>();

  const step = (location: LocationId, action: string | null, target: NextStep['target'] = null): NextStep => {
    if (location === progress.currentLocation) {
      const words = action ?? 'look around';
      return { location, text: `${words.charAt(0).toUpperCase()}${words.slice(1)}.`, target };
    }
    const name = (locationFor(location)?.name ?? '').replace(/^The /, 'the ');
    return { location, text: action ? `Go to ${name} and ${action}.` : `Go to ${name}.`, target };
  };

  for (const [i, scene] of scenes.entries()) {
    const game = gameOf(scene);
    if (seen(scene)) {
      if (!game) continue;
      // A game that was left or lost: its table is still there to play.
      const sitting = sittings.get(scene.location) ?? 0;
      sittings.set(scene.location, sitting + 1);
      const required = (locationFor(scene.location)?.objectives ?? []).filter((id) => objectiveFor(id)?.required);
      const objective = required[sitting];
      if (objective && !progress.completedObjectives.includes(objective)) return step(scene.location, `sit at the table to play ${GAME_NAMES[game]}`, { kind: 'table' });
      continue;
    }
    if (scene.trigger.type === 'follow') continue;
    if (!(scene.requires ?? []).every((c) => conditionMet(progress, c))) continue;
    // A scene that can be skipped is only suggested until the story has gone past it.
    const optional = !effectsOf(scene).some((e) => MOVES_ON.includes(e.type));
    if (optional && scenes.slice(i + 1).some(seen)) continue;
    return scene.trigger.type === 'talk'
      ? step(scene.location, `talk to ${NPC_NAMES[scene.trigger.npc]}`, { kind: 'npc', npc: scene.trigger.npc })
      : step(scene.location, null);
  }
  return null;
}
