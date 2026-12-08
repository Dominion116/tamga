import type { NpcId } from '@tamga/content';
import { COLLECTIBLES, GAME_NAMES, hubFor, locationFor, NPC_NAMES } from '@tamga/content';
import type { Progress } from '../state/progress';
import { npcsAt } from '../state/story';
import type { SceneData, SceneProp } from './bridge';

/*
 * Builds the scene for a location (one side-scrolling template, every place drawn from it; Hask &
 * Daughter and Market Row have their own backdrops). Everything comes from content and progress:
 * who stands here (story.ts npcsAt), what can be
 * inspected, the sealed table if this is where a sealed game is played, and the collectibles not
 * yet found. Phaser only draws what this describes.
 */

export const SCENE_WIDTH = 960;

/** The template's raised walkways (tile-aligned), and where collectibles may lie: up on a walkway or in the street. */
const WALKWAYS = [
  { from: 336, to: 448 },
  { from: 528, to: 608 },
] as const;
const SLOTS = [
  { x: 392, high: true },
  { x: 488, high: false },
  { x: 568, high: true },
  { x: 712, high: false },
  { x: 888, high: false },
] as const;

/** Where people stand, in order: near the entrance first, the far end of the street last. */
const STANDS = [232, 288, 760] as const;

const COATS: Partial<Record<NpcId, string>> = {
  tamsin: '#a8401f',
  ossery: '#5b5666',
  marrow: '#22395a',
  hesper: '#3f8f5a',
  ledger: '#78a3c2',
  orrin: '#f2b950',
  pell: '#345577',
  silas: '#d8ccb2',
  tuck: '#7a2418',
  nell: '#e8913a',
  grell: '#4f7a9e',
};

/** A small stable number from a string. */
export function hashOf(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** The zone id of someone standing in the street, and back. */
export const npcZone = (npc: NpcId): string => `npc-${npc}`;
export const npcOfZone = (id: string): NpcId | null =>
  id.startsWith('npc-') && id.slice(4) in NPC_NAMES ? (id.slice(4) as NpcId) : null;

export function sceneFor(progress: Progress, spawnX: number | null, reducedMotion: boolean): SceneData {
  const location = locationFor(progress.currentLocation) ?? hubFor(progress.currentChapter);
  const npcs = npcsAt(progress, location.id).slice(0, STANDS.length);

  const props: SceneProp[] = [
    { id: 'lantern', kind: 'inspect', name: 'Glass lantern', verb: 'Inspect', sprite: 'lantern', x: 136 },
    { id: 'bench', kind: 'rest', name: 'Bench', verb: 'Rest', sprite: 'bench', x: 664 },
    ...npcs.map((npc, i): SceneProp => ({
      id: npcZone(npc),
      kind: 'talk',
      name: NPC_NAMES[npc],
      verb: 'Talk',
      sprite: 'npc',
      x: STANDS[i]!,
      tint: COATS[npc],
    })),
  ];
  if (location.sealedGame) {
    props.push({
      id: 'table',
      kind: 'table',
      name: GAME_NAMES[location.sealedGame],
      verb: 'Sit at the table',
      sprite: 'table',
      x: 824,
    });
  }

  // Collectibles still to find here. Each keeps its slot, so the second is where it was after the first is found.
  const collectibles = location.collectibles.flatMap((id, i) => {
    const slot = SLOTS[i % SLOTS.length]!;
    const found = progress.collectedItems.includes(id) || !COLLECTIBLES.some((c) => c.id === id);
    return found ? [] : [{ id, x: slot.x, high: slot.high }];
  });

  return {
    location: location.id,
    ward: location.ward,
    width: SCENE_WIDTH,
    seed: hashOf(location.id),
    spawnX: Math.min(SCENE_WIDTH - 24, Math.max(24, spawnX ?? 48)),
    walkways: WALKWAYS,
    props,
    collectibles,
    reducedMotion,
  };
}
