import type { Hex } from 'viem';
import type { ActResult, LongWickState } from '../engine';
import type { ChainRules } from './ChainEngine';

/*
 * The Long Wick on Sepolia (LongWick.sol). The wick's length and every burn stay sealed; each
 * spark unseals one bit (burst or not), finalized on-chain before the next spark is taken.
 * Seats after the first are the crowd: the player's client sends their sparks, which are drawn
 * on-chain, so sending them reveals nothing.
 */

type Tx = LongWickState['txs'][number];
type Table = Parameters<ChainRules<'longWick', WickLocal>['act']>[0];

interface WickLocal {
  /** Who sparked, in order: the log's burns are matched to them. */
  sparkSeats: number[];
  /**
   * A spark that is mined but whose reveal has not been opened yet. The contract refuses every new
   * move until it is, so a retry opens it (settleSpark) instead of sending the same spark again.
   */
  awaiting: { seat: number; tx: Tx } | null;
  /** The burn log's finalize, and the wick's length it unsealed. */
  proof: LongWickState['txs'][number] | null;
  length: number;
}

/** Opens a spark's reveal and applies it to the table: did the wick burn out, and whose turn is next. */
async function settleSpark(table: Table, local: WickLocal, seat: number, tx: Tx): Promise<ActResult> {
  const s = table.state;
  const name = s.seats[seat]?.name ?? 'Someone';
  const opened = await table.mustFinalize(`${name}’s turn is revealed`);
  local.awaiting = null;
  const burst = opened.values[0] === 1n;
  table.set({
    sparks: s.sparks + 1,
    pot: s.pot + 1,
    last: { seat, burst },
    burning: !burst,
    winner: burst ? seat : null,
    turn: burst ? s.turn : (seat + 1) % s.seats.length,
  });
  return { tx, reveal: { label: `${name}’s turn`, value: burst ? 'BURNED OUT' : 'Still burning', tx: opened.tx } };
}

export const longWickChain: ChainRules<'longWick', WickLocal> = {
  game: 'longWick',

  initial: ({ seats }, id) => ({
    id,
    stage: 'ready',
    seats,
    contract: 'LongWick',
    handles: 0,
    txs: [],
    turn: 0,
    pot: 0,
    sparks: 0,
    burning: true,
    last: null,
    winner: null,
    drawBlock: 0,
    log: null,
  }),

  async create(table, { seats }) {
    await table.allowCoins();
    const { receipt, tx } = await table.send('The Moon Well draws the wick', 'createTable', [seats.length], 3);
    table.tableIdFrom(receipt);
    table.set({ drawBlock: tx.block });
    return { sparkSeats: [], awaiting: null, proof: null, length: 0 };
  },

  async act(table, local, action) {
    // A spark whose reveal never finished: open it now. This is how a table recovers when Zama's
    // relayer let go for a while, instead of trying the same spark again and being refused.
    if (local.awaiting) return settleSpark(table, local, local.awaiting.seat, local.awaiting.tx);
    const s = table.state;
    if (!s.burning || action.seat !== s.turn) throw new Error('Not this seat’s turn');
    const next = (s.turn + 1) % s.seats.length;
    const name = s.seats[action.seat]?.name ?? 'Someone';
    if (action.type === 'hold') {
      const { tx } = await table.send(`${name} skips a turn`, 'hold', [table.tableId, action.seat]);
      table.set({ turn: next });
      return { tx };
    }

    const { tx } = await table.send(`${name} takes a turn`, 'spark', [table.tableId, action.seat], 2);
    local.sparkSeats.push(action.seat);
    local.awaiting = { seat: action.seat, tx };
    return settleSpark(table, local, action.seat, tx);
  },

  async readOwn(table) {
    const handle = await table.read<Hex>('bandOf', [table.tableId]);
    const band = await table.own(handle);
    return typeof band === 'bigint' ? band : 0n;
  },

  async reveal(table, local) {
    if (table.state.burning) throw new Error('The wick is still burning');
    if (!local.proof) {
      await table.send('Asking for every turn', 'revealLog', [table.tableId]);
      const opened = await table.mustFinalize('Every turn is revealed');
      const [length = 0n, ...burns] = opened.values;
      local.proof = opened.tx;
      local.length = Number(length);
      table.set({ log: burns.map((burn, i) => ({ seat: local.sparkSeats[i] ?? 0, burn: Number(burn) })) });
    }
    return { label: 'The wick', value: `The wick was ${local.length} long and burned out in ${table.state.log?.length ?? 0} turns`, tx: local.proof };
  },
};
