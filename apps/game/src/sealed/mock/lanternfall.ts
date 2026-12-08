import type { Dir, LanternfallState, Tile, Warden } from '../engine';
import { GRID } from '../engine';
import type { MockRules } from './core';

/*
 * Lanternfall on the MockEngine (PRD §8, story bible Chapter 4). Wren's place on a 12×12 floor is
 * sealed, and so is every step she takes: a sealed direction, clamped to the floor, so every move is
 * legal without anyone looking. The wardens walk public routes. A lit lantern answers one bit, warm
 * or cold (within two tiles). Every fifth turn the great lens unseals which quarter she is in. A
 * warden within one tile catches her, and she drops a floor. Three floors; on the third, Inspector
 * Pell lowers his lantern and lets her by.
 */

export const FLOORS = 3;
export const SIGHTING_EVERY = 5;
const WARM = 2;
const CATCH = 1;
export const START: Tile = { x: 0, y: GRID - 1 };
export const STAIRS: Tile = { x: GRID - 1, y: 0 };

/** A loop through waypoints, tile by tile (straight legs only). */
function loop(...points: Tile[]): Tile[] {
  const tiles: Tile[] = [];
  points.forEach((from, i) => {
    const to = points[(i + 1) % points.length]!;
    let { x, y } = from;
    while (x !== to.x || y !== to.y) {
      tiles.push({ x, y });
      x += Math.sign(to.x - x);
      y += Math.sign(to.y - y);
    }
  });
  return tiles;
}

const t = (x: number, y: number): Tile => ({ x, y });

/** Each floor's wardens: name, route, and whether it is Pell. */
const FLOOR_WARDENS: readonly (readonly { name: string; route: Tile[]; pell?: boolean }[])[] = [
  [
    { name: 'Warden Glass', route: loop(t(2, 2), t(9, 2), t(9, 5), t(2, 5)) },
    { name: 'Warden Lumen', route: loop(t(5, 7), t(5, 10), t(9, 10), t(9, 7)) },
  ],
  [
    { name: 'Warden Glass', route: loop(t(1, 1), t(8, 1), t(8, 4), t(1, 4)) },
    { name: 'Warden Lumen', route: loop(t(3, 6), t(8, 6), t(8, 9), t(3, 9)) },
    { name: 'Warden Pane', route: loop(t(10, 3), t(10, 10)) },
  ],
  [
    { name: 'Warden Glass', route: loop(t(2, 1), t(8, 1), t(8, 3), t(2, 3)) },
    { name: 'Inspector Pell', route: loop(t(5, 5), t(5, 10)), pell: true },
    { name: 'Warden Pane', route: loop(t(8, 6), t(10, 6), t(10, 9), t(8, 9)) },
  ],
];

export function wardensFor(floor: number): Warden[] {
  return (FLOOR_WARDENS[floor] ?? []).map((w, i) => ({
    name: w.name,
    route: w.route,
    step: (i * 3) % w.route.length,
    at: w.route[(i * 3) % w.route.length]!,
    lit: false,
    reading: null,
    pell: w.pell ?? false,
  }));
}

const reach = (a: Tile, b: Tile) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
export const quadrantOf = (p: Tile): number => (p.x >= GRID / 2 ? 1 : 0) + (p.y >= GRID / 2 ? 2 : 0);

const STEP: Record<Dir, Tile> = { up: t(0, -1), down: t(0, 1), left: t(-1, 0), right: t(1, 0) };
const clamp = (n: number) => Math.max(0, Math.min(GRID - 1, n));

interface FallSecret {
  at: Tile;
}

export const lanternfallRules: MockRules<'lanternfall', FallSecret> = {
  game: 'lanternfall',

  create({ seats }, id) {
    const state: LanternfallState = {
      id,
      stage: 'ready',
      seats,
      contract: 'Lanternfall',
      handles: 2,
      txs: [],
      floor: 0,
      floors: FLOORS,
      turn: 0,
      wardens: wardensFor(0),
      start: START,
      stairs: STAIRS,
      sighting: null,
      caught: false,
      captures: 0,
      pellPassed: false,
      phase: 'move',
      result: null,
    };
    return { state, secret: { at: { ...START } } };
  },

  async act(table, secret, action) {
    const s = table.state;
    if (s.phase !== 'move') throw new Error('The floors are crossed');
    await table.stage('sealing');
    await table.stage('sending');
    const tx = table.tx(`Floor ${s.floor + 1}, turn ${s.turn + 1}: a sealed step`, 'move(dir, inputProof)', 2);
    await table.stage('confirming');

    // Her step, under seal: clamped to the floor.
    const d = STEP[action.dir];
    secret.at = { x: clamp(secret.at.x + d.x), y: clamp(secret.at.y + d.y) };
    const turn = s.turn + 1;

    // The wardens walk their public routes; lit lanterns answer one bit each.
    let pellPassed = s.pellPassed;
    const wardens = s.wardens.map((w, i): Warden => {
      const step = (w.step + 1) % w.route.length;
      const at = w.route[step]!;
      const lit = (turn + i) % 2 === 0;
      let reading: Warden['reading'] = lit ? (reach(at, secret.at) <= WARM ? 'warm' : 'cold') : null;
      if (w.pell && reading === 'warm' && s.floor === FLOORS - 1) {
        // He lowers his lantern. "I never saw you. That's allowed now, isn't it?"
        pellPassed = true;
        reading = null;
      }
      return { ...w, step, at, lit: lit && reading !== null, reading };
    });

    await table.stage('unsealing');
    const caught = wardens.some((w) => !(w.pell && s.floor === FLOORS - 1) && reach(w.at, secret.at) <= CATCH);
    const atStairs = secret.at.x === s.stairs.x && secret.at.y === s.stairs.y;
    const sighting = turn % SIGHTING_EVERY === 0 ? { turn, quadrant: quadrantOf(secret.at) } : s.sighting;
    const finalize = table.tx(`Floor ${s.floor + 1}, turn ${turn}: ${caught ? 'caught' : 'lanterns answer'}`, 'finalize(revealId, cleartexts, proof)');

    if (caught) {
      const floor = Math.max(0, s.floor - 1);
      secret.at = { ...START };
      table.set({ wardens: wardensFor(floor), floor, turn: 0, sighting: null, caught: true, captures: s.captures + 1, pellPassed });
      return { tx, reveal: { label: `Floor ${s.floor + 1}: a lantern finds her`, value: 'CAUGHT', tx: finalize } };
    }
    if (atStairs) {
      const next = s.floor + 1;
      secret.at = { ...START };
      if (next === s.floors) {
        table.set({ wardens, turn, caught: false, sighting, pellPassed, phase: 'done', result: 'won' });
      } else {
        table.set({ wardens: wardensFor(next), floor: next, turn: 0, caught: false, sighting: null, pellPassed });
      }
      return { tx };
    }
    table.set({ wardens, turn, caught: false, sighting, pellPassed });
    return { tx };
  },

  /** Her own place on the floor, by her own lamp: y × 12 + x. */
  async readOwn(table, secret) {
    await table.stage('unsealing');
    return BigInt(secret.at.y * GRID + secret.at.x);
  },

  async reveal(table) {
    const s = table.state;
    if (s.phase !== 'done') throw new Error('The floors are not crossed');
    await table.stage('unsealing');
    const tx = table.tx('The Archive Floors are crossed', 'settle(revealId, cleartexts, proof)');
    return { label: 'Lanternfall', value: `${s.floors} floors crossed · caught ${s.captures} ${s.captures === 1 ? 'time' : 'times'}`, tx };
  },
};
