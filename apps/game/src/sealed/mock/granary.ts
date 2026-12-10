import type { GranaryInfluence, GranaryState, StockBand } from '../engine';
import type { MockRules, MockTable } from './core';

/*
 * Granary Nights on the MockEngine (PRD §8, story bible Chapter 3). Six households share one
 * granary for five nights. Each night every household seals how much it takes. If the takes add up
 * to more than the stock, the village starves. Then the stock regrows by a sealed amount from the
 * Moon Well, and the morning bell says only two things: survived or not, and a rough band.
 *
 * The NPC households take a public personality base plus a sealed draw, lowered by what Wren said
 * to them (public flags from dialogue) and by a critical bell: with nothing to race, they cut back.
 */

export const NIGHTS = 5;
export const MAX_TAKE = 10;
/** What Wren's own household eats in a night. */
export const HOUSEHOLD_NEEDS = 2;
const START_STOCK = 90;

/** Each household's habit (seat order after Wren), and the flag that softens it. */
export const HOUSEHOLDS = [
  { name: 'The Tollers', base: 6, talked: 'tollers', by: 2 },
  { name: 'Widow Ames', base: 3, talked: 'ames', by: 1 },
  { name: 'The Fenns', base: 5, talked: 'fenn', by: 1 },
  { name: 'The Corrins', base: 4, talked: null, by: 0 },
  { name: 'Old Haddow', base: 2, talked: null, by: 0 },
] as const satisfies readonly { name: string; base: number; talked: keyof GranaryInfluence | null; by: number }[];

export const bandOf = (stock: number): StockBand => (stock >= 50 ? 'plenty' : stock >= 25 ? 'low' : 'critical');

interface GranarySecret {
  stock: number;
  influence: GranaryInfluence;
  /** Tonight's sealed takes, by seat. */
  takes: number[];
  /** Wren's own sacks over the nights, read by her own lamp. */
  pantry: number;
}

function npcTake(table: MockTable<GranaryState>, secret: GranarySecret, i: number): number {
  const h = HOUSEHOLDS[i]!;
  const soft = h.talked && secret.influence[h.talked] ? h.by : 0;
  const lastBell = table.state.mornings.at(-1)?.band;
  const careful = lastBell === 'critical' ? 1 : 0;
  return Math.max(1, Math.min(MAX_TAKE, h.base - soft - careful + table.draw(4)));
}

export const granaryRules: MockRules<'granary', GranarySecret> = {
  game: 'granary',

  create({ seats, influence }, id, _random, block) {
    const state: GranaryState = {
      id,
      stage: 'ready',
      seats,
      contract: 'Granary',
      handles: 1,
      txs: [],
      night: 0,
      nights: NIGHTS,
      phase: 'take',
      sealedTonight: [],
      mornings: [],
      hungryNights: 0,
      result: null,
      drawBlock: block,
    };
    return { state, secret: { stock: START_STOCK, influence, takes: [], pantry: 0 } };
  },

  async act(table, secret, action) {
    const s = table.state;
    const night = `Night ${s.night + 1}`;
    switch (action.type) {
      case 'take': {
        if (s.phase !== 'take' || s.sealedTonight.includes(0)) throw new Error('Not taking now');
        const sacks = Math.max(0, Math.min(MAX_TAKE, Math.round(action.sacks)));
        await table.stage('sealing');
        await table.stage('sending');
        const tx = table.tx(`${night}: Wren takes food`, 'take(sacks, inputProof)', 1);
        await table.stage('confirming');
        secret.takes[0] = sacks;
        secret.pantry += sacks - HOUSEHOLD_NEEDS;
        const hungry = secret.pantry < 0;
        if (hungry) secret.pantry = 0;
        table.set({ sealedTonight: [0], hungryNights: s.hungryNights + (hungry ? 1 : 0) });
        return { tx };
      }
      case 'households': {
        if (s.phase !== 'take' || !s.sealedTonight.includes(0)) throw new Error('Wren takes first');
        await table.stage('sending');
        HOUSEHOLDS.forEach((_, i) => {
          secret.takes[i + 1] = npcTake(table, secret, i);
        });
        const tx = table.tx(`${night}: the other families take food`, 'npcTakes()', HOUSEHOLDS.length);
        await table.stage('confirming');
        table.set({ sealedTonight: s.seats.map((_, i) => i), phase: 'night' });
        return { tx };
      }
      case 'morning': {
        if (s.phase !== 'night') throw new Error('Not dawn yet');
        await table.stage('sending');
        const tx = table.tx(`${night}: the stock is counted and regrows`, 'dawn()', 3);
        await table.stage('confirming');
        await table.stage('unsealing');
        const total = secret.takes.reduce((a, b) => a + b, 0);
        const survived = total <= secret.stock;
        // The stock never wraps below zero (PRD §9 test).
        secret.stock = survived ? secret.stock - total + 4 + table.draw(24) : 0;
        const band = bandOf(secret.stock);
        const finalize = table.tx(`${night}: ${survived ? 'survived' : 'starved'} · ${band}`, 'finalize(revealId, cleartexts, proof)');
        const mornings = [...s.mornings, { survived, band }];
        const last = mornings.length === s.nights;
        const result = !survived ? 'starved' : last ? (s.hungryNights > 0 ? 'hungry' : 'won') : null;
        table.set({ mornings, phase: result ? 'done' : 'take', night: result ? s.night : s.night + 1, sealedTonight: [], result });
        secret.takes = [];
        return { tx, reveal: { label: `${night}: the morning bell`, value: survived ? `ENOUGH FOOD · ${band.toUpperCase()} LEFT` : 'THE FOOD RAN OUT', tx: finalize } };
      }
    }
  },

  async readOwn(table, secret) {
    await table.stage('unsealing');
    return BigInt(secret.pantry);
  },

  async reveal(table) {
    const s = table.state;
    if (s.phase !== 'done') throw new Error('The nights are not over');
    await table.stage('sending');
    await table.stage('confirming');
    await table.stage('unsealing');
    const tx = table.tx('The granary nights are settled', 'settle(revealId, cleartexts, proof)');
    const value =
      s.result === 'won'
        ? `${s.nights} nights survived, and every family was fed`
        : s.result === 'hungry'
          ? `${s.nights} nights survived, but your home went hungry ${s.hungryNights === 1 ? 'one night' : `${s.hungryNights} nights`}`
          : `The food ran out on night ${s.mornings.length}`;
    return { label: 'Granary Nights', value, tx };
  },
};
