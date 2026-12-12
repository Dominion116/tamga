import type { Hex } from 'viem';
import type { Dir, TxRecord, Warden } from '../engine';
import { GRID } from '../engine';
import { FLOORS, SIGHTING_EVERY, START, STAIRS, wardensFor } from '../mock/lanternfall';
import type { ChainRules } from './ChainEngine';

/*
 * Lanternfall on Sepolia (Lanternfall.sol). Her place and every step are sealed; the contract
 * clamps the step under seal, walks the wardens' public routes, and unseals, in this order:
 * caught or not, at the stairs or not, warm or cold for each lit lantern, and every fifth turn
 * her quarter. The routes here are the contract's (the tests check them against wardenAt).
 */

const DIRS: Record<Dir, number> = { up: 0, down: 1, left: 2, right: 3 };
const PELL = 1;

interface FallLocal {
  proof: TxRecord | null;
}

export const lanternfallChain: ChainRules<'lanternfall', FallLocal> = {
  game: 'lanternfall',

  initial: ({ seats }, id) => ({
    id,
    stage: 'ready',
    seats,
    contract: 'Lanternfall',
    handles: 0,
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
  }),

  async create(table) {
    const { receipt } = await table.send('Wren slips onto the first floor', 'createTable', [], 2);
    table.tableIdFrom(receipt);
    return { proof: null };
  },

  async act(table, local, action) {
    const s = table.state;
    if (s.phase !== 'move') throw new Error('The floors are crossed');
    const turn = s.turn + 1;
    let tx: TxRecord | null = null;
    // A step already mined whose answer was not opened: open that one instead of sending another.
    if (!(await table.hasPendingReveal())) {
      const sealed = await table.seal([{ type: 'euint8', value: BigInt(DIRS[action.dir]) }]);
      tx = (await table.send(`Floor ${s.floor + 1}, turn ${turn}: a sealed step`, 'move', [table.tableId, sealed.handles[0], sealed.inputProof], 2)).tx;
    }
    const opened = await table.mustFinalize(`Floor ${s.floor + 1}, turn ${turn}: the lanterns answer`);
    local.proof = opened.tx;
    const [caughtBit, stairsBit, ...rest] = opened.values;
    const caught = caughtBit === 1n;
    const atStairs = stairsBit === 1n;

    // The wardens' public walk this turn, and the answers of the lit lanterns, in warden order.
    const lastFloor = s.floor === FLOORS - 1;
    let next = 0;
    let pellPassed = s.pellPassed;
    const wardens = s.wardens.map((w, i): Warden => {
      const step = (w.step + 1) % w.route.length;
      const at = w.route[step]!;
      const lit = (turn + i) % 2 === 0;
      if (!lit) return { ...w, step, at, lit: false, reading: null };
      const warm = rest[next++] === 1n;
      if (warm && lastFloor && i === PELL) {
        // He lowers his lantern. "I never saw you. That's allowed now, isn't it?"
        pellPassed = true;
        return { ...w, step, at, lit: false, reading: null };
      }
      return { ...w, step, at, lit: true, reading: warm ? 'warm' : 'cold' };
    });
    const sighting = turn % SIGHTING_EVERY === 0 ? { turn, quadrant: Number(rest[next] ?? 0n) } : s.sighting;

    if (caught) {
      const floor = Math.max(0, s.floor - 1);
      table.set({ wardens: wardensFor(floor), floor, turn: 0, sighting: null, caught: true, captures: s.captures + 1, pellPassed });
      return { tx, reveal: { label: `Floor ${s.floor + 1}: a guard found you`, value: 'CAUGHT', tx: opened.tx } };
    }
    if (atStairs) {
      const up = s.floor + 1;
      if (up === s.floors) table.set({ wardens, turn, caught: false, sighting, pellPassed, phase: 'done', result: 'won' });
      else table.set({ wardens: wardensFor(up), floor: up, turn: 0, caught: false, sighting: null, pellPassed });
      return { tx };
    }
    table.set({ wardens, turn, caught: false, sighting, pellPassed });
    return { tx };
  },

  /** Her own place, by her own lamp: both coordinates decrypted, as y × 12 + x. */
  async readOwn(table) {
    const [xHandle, yHandle] = await table.read<readonly [Hex, Hex]>('positionOf', [table.tableId]);
    const x = await table.own(xHandle);
    const y = await table.own(yHandle);
    return BigInt(Number(y ?? 0n) * GRID + Number(x ?? 0n));
  },

  async reveal(table, local) {
    const s = table.state;
    if (s.phase !== 'done' || !local.proof) throw new Error('The floors are not crossed');
    return { label: 'Lanternfall', value: `${s.floors} floors crossed. You were caught ${s.captures} ${s.captures === 1 ? 'time' : 'times'}`, tx: local.proof };
  },
};
