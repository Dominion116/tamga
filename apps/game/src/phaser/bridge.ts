import type { CollectibleId, LocationId, WardId } from '@tamga/content';

/*
 * The engine boundary (PRD §5.6): React and Phaser talk only through these two typed channels.
 * Phaser never reads or writes game state; React describes each scene in a SceneData and reacts
 * to what Phaser reports. Nothing here imports Phaser, so the HUD never pulls it into a chunk.
 */

/** What Wren can do in a zone, and the verb her prompt shows ("E Talk"). */
export type ZoneKind = 'talk' | 'inspect' | 'table' | 'rest';

export interface Zone {
  id: string;
  kind: ZoneKind;
  /** Who or what is there: "Mother Ossery", "Glass lantern". */
  name: string;
  /** The prompt's verb: "Talk", "Inspect", "Sit at the table", "Rest". */
  verb: string;
}

export type PropSprite = 'npc' | 'lantern' | 'table' | 'bench';

export interface SceneProp extends Zone {
  sprite: PropSprite;
  /** World x of the prop's centre; it stands on the ground. */
  x: number;
  /** NPC coat colour, so placeholder characters tell apart. */
  tint?: string;
}

/** A whole location, described by React from content and progress (PRD §5.6 `scene:load`). */
export interface SceneData {
  location: LocationId;
  ward: WardId;
  /** World width in px; the height is always the 180-px view. */
  width: number;
  /** A per-location number, so platforms and backdrops differ between places. */
  seed: number;
  /** Where Wren appears. */
  spawnX: number;
  /** Raised walkways, in px on the 16-px tile grid; a one-tile step leads up at each end. */
  walkways: readonly { from: number; to: number }[];
  props: readonly SceneProp[];
  /** Collectibles still to find here; picked up by walking over them. */
  collectibles: readonly { id: CollectibleId; x: number; high: boolean }[];
  /** Reduced motion: no bobbing or idle loops. */
  reducedMotion: boolean;
}

export type InputDevice = 'keyboard' | 'gamepad' | 'touch';

/** React → Phaser. */
export interface ToPhaser {
  'scene:load': SceneData;
  /** Where Wren should head next, as a world x, or null when there is nowhere in particular. */
  'guide:goal': { x: number | null };
  'player:freeze': undefined;
  'player:unfreeze': undefined;
  'npc:emote': { id: string; emote: 'talk' | 'alert' };
  /** Lamp oil ran dry (false) or has recovered (true). */
  'player:stamina': { canRun: boolean };
  /** The touch stick: dx from -1 (left) to 1 (right). */
  'input:virtual': { dx: number; run: boolean };
  /** The touch A button. */
  'input:interact': undefined;
  /** A story beat (PRD §5.7 camera effects). shake is false when Settings turn screen shake off. */
  'camera:cue': { cue: 'shake' | 'flash'; shake: boolean };
}

/** Phaser → React. */
export interface FromPhaser {
  'scene:ready': { location: LocationId };
  interact: Zone;
  'zone:enter': Zone;
  'zone:exit': { id: string };
  'collectible:pickup': { id: CollectibleId };
  'player:running': { running: boolean };
  /** Wren's x, sent as she moves (a few times a second at most), for saves. */
  'player:moved': { x: number };
  /** A gamepad was used: the HUD switches its glyphs. */
  'input:device': { device: InputDevice };
  /** Gamepad buttons for things the DOM owns: Menu, X, Y, View. */
  command: { name: 'pause' | 'inventory' | 'map' | 'codex' };
}

type Args<T> = T extends undefined ? [] : [payload: T];

/** A tiny typed event channel. */
export class Channel<Events> {
  private handlers = new Map<keyof Events, Set<(payload: never) => void>>();

  on<K extends keyof Events>(type: K, handler: (payload: Events[K]) => void): () => void {
    let set = this.handlers.get(type);
    if (!set) {
      set = new Set();
      this.handlers.set(type, set);
    }
    const stored = handler as (payload: never) => void;
    set.add(stored);
    return () => {
      set.delete(stored);
    };
  }

  emit<K extends keyof Events>(type: K, ...args: Args<Events[K]>): void {
    this.handlers.get(type)?.forEach((handler) => (handler as (payload: unknown) => void)(args[0]));
  }
}

export const toPhaser = new Channel<ToPhaser>();
export const fromPhaser = new Channel<FromPhaser>();
