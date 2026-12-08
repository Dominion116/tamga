import type { Hex } from 'viem';
import type { StockBand, TxRecord } from '../engine';
import { HOUSEHOLD_NEEDS, MAX_TAKE, NIGHTS } from '../mock/granary';
import { NEEDED } from '../mock/lanternVote';
import type { ChainRules } from './ChainEngine';

/*
 * Granary Nights and the Lantern Vote on Sepolia (Granary.sol, one contract, two modes). Every
 * take and ballot is sealed; the bell unseals only survived-or-not and a rough band each morning,
 * and the vote only its count. The player's own pantry is kept by the contract under seal; this
 * client keeps the same arithmetic for what it shows between readings.
 */

const BANDS: readonly StockBand[] = ['plenty', 'low', 'critical'];
/** Granary.sol's influence flags. */
const TALKED = { tollers: 1, ames: 2, fenn: 4 } as const;

interface NightsLocal {
  /** The pantry as the contract keeps it (the player knows their own takes). */
  pantry: number;
  proof: TxRecord | null;
}

export const granaryChain: ChainRules<'granary', NightsLocal> = {
  game: 'granary',

  initial: ({ seats }, id) => ({
    id,
    stage: 'ready',
    seats,
    contract: 'Granary',
    handles: 0,
    txs: [],
    night: 0,
    nights: NIGHTS,
    phase: 'take',
    sealedTonight: [],
    mornings: [],
    hungryNights: 0,
    result: null,
    drawBlock: 0,
  }),

  async create(table, { influence }) {
    const flags = (influence.tollers ? TALKED.tollers : 0) | (influence.ames ? TALKED.ames : 0) | (influence.fenn ? TALKED.fenn : 0);
    const { receipt, tx } = await table.send('The granary is opened for five nights', 'createGranary', [flags], 3);
    table.tableIdFrom(receipt);
    table.set({ drawBlock: tx.block });
    return { pantry: 0, proof: null };
  },

  async act(table, local, action) {
    const s = table.state;
    const night = `Night ${s.night + 1}`;
    const id = table.tableId;
    switch (action.type) {
      case 'take': {
        if (s.phase !== 'take' || s.sealedTonight.includes(0)) throw new Error('Not taking now');
        const sacks = Math.max(0, Math.min(MAX_TAKE, Math.round(action.sacks)));
        const sealed = await table.seal([{ type: 'euint8', value: BigInt(sacks) }]);
        const { tx } = await table.send(`${night}: Wren seals her take`, 'take', [id, sealed.handles[0], sealed.inputProof], 1);
        const store = local.pantry + sacks;
        const hungry = store < HOUSEHOLD_NEEDS;
        local.pantry = hungry ? 0 : store - HOUSEHOLD_NEEDS;
        table.set({ sealedTonight: [0], hungryNights: s.hungryNights + (hungry ? 1 : 0) });
        return { tx };
      }
      case 'households': {
        if (s.phase !== 'take' || !s.sealedTonight.includes(0)) throw new Error('Wren takes first');
        const { tx } = await table.send(`${night}: the households seal their takes`, 'npcTakes', [id], s.seats.length - 1);
        table.set({ sealedTonight: s.seats.map((_, i) => i), phase: 'night' });
        return { tx };
      }
      case 'morning': {
        if (s.phase !== 'night') throw new Error('Not dawn yet');
        const { tx } = await table.send(`${night}: the stock is counted and regrows`, 'dawn', [id], 3);
        const opened = await table.mustFinalize(`${night}: the morning bell`);
        local.proof = opened.tx;
        const survived = opened.values[0] === 1n;
        const band = BANDS[Number(opened.values[1] ?? 2n)] ?? 'critical';
        const mornings = [...s.mornings, { survived, band }];
        const last = mornings.length === s.nights;
        const hungryNights = last && survived ? Number(opened.values[2] ?? 0n) : s.hungryNights;
        const result = !survived ? 'starved' : last ? (hungryNights > 0 ? 'hungry' : 'won') : null;
        table.set({ mornings, hungryNights, phase: result ? 'done' : 'take', night: result ? s.night : s.night + 1, sealedTonight: [], result });
        return { tx, reveal: { label: `${night}: the morning bell`, value: survived ? `SURVIVED · ${band.toUpperCase()}` : 'STARVED', tx: opened.tx } };
      }
    }
  },

  async readOwn(table) {
    const handle = await table.read<Hex>('pantryOf', [table.tableId]);
    const pantry = await table.own(handle);
    return typeof pantry === 'bigint' ? pantry : 0n;
  },

  async reveal(table, local) {
    const s = table.state;
    if (s.phase !== 'done' || !local.proof) throw new Error('The nights are not over');
    const value =
      s.result === 'won'
        ? `${s.nights} nights survived · every household fed`
        : s.result === 'hungry'
          ? `${s.nights} nights survived · your household went hungry ${s.hungryNights === 1 ? 'one night' : `${s.hungryNights} nights`}`
          : `Starved on night ${s.mornings.length}`;
    return { label: 'Granary Nights', value, tx: local.proof };
  },
};

interface VoteLocal {
  proof: TxRecord | null;
}

export const lanternVoteChain: ChainRules<'lanternVote', VoteLocal> = {
  game: 'lanternVote',

  initial: ({ seats }, id) => ({
    id,
    stage: 'ready',
    seats,
    contract: 'Granary',
    handles: 0,
    txs: [],
    phase: 'ballot',
    cast: [],
    yes: null,
    needed: NEEDED,
    result: null,
  }),

  async create(table, { trust }) {
    const { receipt } = await table.send('The barn door is chalked for a vote', 'createVote', [Math.max(0, Math.min(16, Math.round(trust)))], 1);
    table.tableIdFrom(receipt);
    return { proof: null };
  },

  async act(table, local, action) {
    const s = table.state;
    const id = table.tableId;
    switch (action.type) {
      case 'ballot': {
        if (s.phase !== 'ballot') throw new Error('Wren has voted');
        const sealed = await table.seal([{ type: 'ebool', value: action.yes }]);
        const { tx } = await table.send('Wren casts a sealed ballot', 'castBallot', [id, sealed.handles[0], sealed.inputProof], 1);
        table.set({ cast: [0], phase: 'casting' });
        return { tx };
      }
      case 'villager': {
        if (s.phase !== 'casting' || s.cast.includes(action.seat)) throw new Error('Not their turn');
        const { tx } = await table.send(`${s.seats[action.seat]?.name ?? 'A villager'} casts a sealed ballot`, 'npcBallot', [id, action.seat], 1);
        const cast = [...s.cast, action.seat];
        table.set({ cast, phase: cast.length === s.seats.length ? 'counting' : 'casting' });
        return { tx };
      }
      case 'count': {
        if (s.phase !== 'counting') throw new Error('Not every ballot is in');
        const { tx } = await table.send('The ballots are added under seal', 'tally', [id]);
        const opened = await table.mustFinalize('The count is unsealed');
        local.proof = opened.tx;
        const yes = Number(opened.values[0] ?? 0n);
        table.set({ yes, phase: 'done', result: yes >= s.needed ? 'passed' : 'failed' });
        return { tx, reveal: { label: 'The Lantern Vote: how many said yes?', value: `${yes} OF ${s.seats.length}`, tx: opened.tx } };
      }
    }
  },

  async readOwn(table) {
    const handle = await table.read<Hex>('ballotOf', [table.tableId]);
    return (await table.own(handle)) === true;
  },

  async reveal(table, local) {
    const s = table.state;
    if (s.phase !== 'done' || s.yes === null || !local.proof) throw new Error('The count is not in');
    return { label: 'The Lantern Vote', value: `${s.yes} of ${s.seats.length} said yes · the petition ${s.result}`, tx: local.proof };
  },
};
