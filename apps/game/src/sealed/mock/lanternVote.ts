import type { LanternVoteState } from '../engine';
import type { MockRules } from './core';

/*
 * The Lantern Vote on the MockEngine (PRD §8, story bible Chapter 3). Seven villagers and Wren each
 * seal a yes or a no. The ballots are added up under seal, and only the count is unsealed, as tally
 * marks on the barn door. No ballot is ever shown, not even to the one who cast it, once it is in.
 *
 * Each villager's ballot is a sealed draw against the trust Wren earned in the chapter, a public
 * score: yes when randEuint8(16) < trust.
 */

/** More than half of eight. */
export const NEEDED = 5;

interface VoteSecret {
  trust: number;
  ballots: boolean[];
}

export const lanternVoteRules: MockRules<'lanternVote', VoteSecret> = {
  game: 'lanternVote',

  create({ seats, trust }, id) {
    const state: LanternVoteState = {
      id,
      stage: 'ready',
      seats,
      contract: 'Granary',
      handles: 1,
      txs: [],
      phase: 'ballot',
      cast: [],
      yes: null,
      needed: NEEDED,
      result: null,
    };
    return { state, secret: { trust: Math.max(0, Math.min(16, Math.round(trust))), ballots: [] } };
  },

  async act(table, secret, action) {
    const s = table.state;
    switch (action.type) {
      case 'ballot': {
        if (s.phase !== 'ballot') throw new Error('Wren has voted');
        await table.stage('sealing');
        await table.stage('sending');
        const tx = table.tx('Wren casts a sealed ballot', 'castBallot(vote, inputProof)', 1);
        await table.stage('confirming');
        secret.ballots[0] = action.yes;
        table.set({ cast: [0], phase: 'casting' });
        return { tx };
      }
      case 'villager': {
        if (s.phase !== 'casting' || s.cast.includes(action.seat)) throw new Error('Not their turn');
        await table.stage('sending');
        const tx = table.tx(`${s.seats[action.seat]?.name ?? 'A villager'} casts a sealed ballot`, 'npcBallot(seat)', 1);
        await table.stage('confirming');
        secret.ballots[action.seat] = table.draw(16) < secret.trust;
        const cast = [...s.cast, action.seat];
        table.set({ cast, phase: cast.length === s.seats.length ? 'counting' : 'casting' });
        return { tx };
      }
      case 'count': {
        if (s.phase !== 'counting') throw new Error('Not every ballot is in');
        await table.stage('sending');
        const tx = table.tx('The ballots are added under seal', 'tally()', 1);
        await table.stage('confirming');
        await table.stage('unsealing');
        const yes = secret.ballots.filter(Boolean).length;
        const finalize = table.tx(`The count: ${yes} of ${s.seats.length}`, 'finalize(revealId, cleartexts, proof)');
        const result = yes >= s.needed ? 'passed' : 'failed';
        table.set({ yes, phase: 'done', result });
        return { tx, reveal: { label: 'The Lantern Vote: how many said yes?', value: `${yes} OF ${s.seats.length}`, tx: finalize } };
      }
    }
  },

  /** Wren's own ballot, by her own lamp: the only one she may read. */
  async readOwn(table, secret) {
    await table.stage('unsealing');
    return secret.ballots[0] ?? false;
  },

  async reveal(table) {
    const s = table.state;
    if (s.phase !== 'done' || s.yes === null) throw new Error('The count is not in');
    await table.stage('unsealing');
    const tx = table.tx('The count is proven', 'checkSignatures(revealId, proof)');
    return { label: 'The Lantern Vote', value: `${s.yes} of ${s.seats.length} said yes · the petition ${s.result}`, tx };
  },
};
