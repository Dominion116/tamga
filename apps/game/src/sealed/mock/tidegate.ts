import type { GateCall, GateOutcome, Goods, TidegateState } from '../engine';
import type { MockRules, MockTable } from './core';

/*
 * The Tidegate on the MockEngine (PRD §8, story bible Chapter 2). Two gates. At each, Wren packs
 * a crate in secret and declares it on a public slate; the inspector waves it on, asks a toll, or
 * inspects. An inspection unseals one bit: whether the crate matches its declaration. A caught
 * liar loses the crate and pays a fine; an honest crate inspected is paid compensation.
 *
 * Grell is an NPC whose call is drawn sealed before Wren packs (randEuint8 against a public
 * threshold that rises as pieces get through), so nobody, the developer included, can see it.
 * His ear twitch is a public tell, right three times in four.
 */

export const GATES = 2;
export const PIECES_NEEDED = 1;
export const FINE = 3;
export const COMPENSATION = 2;
export const TOLL = 2;

interface Crate {
  goods: Goods;
  count: number;
  piece: boolean;
}

interface GateSecret {
  crates: Crate[];
  /** Grell's sealed call at the current gate. */
  call: GateCall;
}

/** Draws the inspector's call for a gate, and his tell. */
function drawCall(table: MockTable<TidegateState>, piecesThrough: number): { call: GateCall; twitch: boolean } {
  const r = table.draw(256);
  const inspectBelow = 90 + 35 * piecesThrough;
  const call: GateCall = r < inspectBelow ? 'inspect' : r < inspectBelow + 70 ? 'toll' : 'wave';
  const twitch = call === 'inspect' ? table.chance(0.75) : table.chance(0.25);
  return { call, twitch };
}

const CALL_WORDS: Record<GateCall, string> = { wave: 'LETS YOU PASS', toll: 'ASKS FOR A FEE', inspect: 'CHECKS YOUR CRATE' };

/** Settles the current gate and opens the next, or ends the run. */
function settle(table: MockTable<TidegateState>, secret: GateSecret, outcome: GateOutcome): void {
  const s = table.state;
  const crate = secret.crates[s.gate];
  const piecesThrough = s.piecesThrough + (outcome !== 'lied' && crate?.piece ? 1 : 0);
  const outcomes = [...s.outcomes, outcome];
  const base = {
    outcomes,
    piecesThrough,
    fines: s.fines + (outcome === 'lied' ? FINE : 0),
    compensation: s.compensation + (outcome === 'honest' ? COMPENSATION : 0),
    tolls: s.tolls + (outcome === 'tolled' ? TOLL : 0),
  };
  const gatesLeft = GATES - outcomes.length;
  const done = outcome === 'lied' || gatesLeft === 0 || piecesThrough + gatesLeft < s.piecesNeeded;
  if (done) {
    table.set({ ...base, phase: 'done', result: outcome !== 'lied' && piecesThrough >= s.piecesNeeded ? 'won' : 'lost' });
    return;
  }
  // The next gate: Grell's call is drawn, sealed, before Wren packs.
  const next = drawCall(table, piecesThrough);
  secret.call = next.call;
  table.set({ ...base, gate: s.gate + 1, phase: 'pack', call: null, twitch: next.twitch });
}

export const tidegateRules: MockRules<'tidegate', GateSecret> = {
  game: 'tidegate',

  create({ seats }, id, random) {
    const r = Math.floor(random() * 256);
    const call: GateCall = r < 90 ? 'inspect' : r < 160 ? 'toll' : 'wave';
    const state: TidegateState = {
      id,
      stage: 'ready',
      seats,
      contract: 'Tidegate',
      handles: 1,
      txs: [],
      gate: 0,
      phase: 'pack',
      twitch: call === 'inspect' ? random() < 0.75 : random() < 0.25,
      declarations: [],
      call: null,
      outcomes: [],
      fines: 0,
      compensation: 0,
      tolls: 0,
      piecesThrough: 0,
      piecesNeeded: PIECES_NEEDED,
      result: null,
    };
    return { state, secret: { crates: [], call } };
  },

  async act(table, secret, action) {
    const s = table.state;
    const gate = `Gate ${s.gate + 1}`;
    switch (action.type) {
      case 'pack': {
        if (s.phase !== 'pack') throw new Error('Not packing now');
        await table.stage('sealing');
        await table.stage('sending');
        const tx = table.tx(`${gate}: crate sealed, labelled ${action.count} ${action.goods}`, 'packCrate(goods, count, piece, inputProof)', 3);
        await table.stage('confirming');
        secret.crates[s.gate] = { goods: action.goods, count: action.count, piece: action.piece };
        table.set({ declarations: [...s.declarations, { goods: action.goods, count: action.count }], phase: 'inspector' });
        return { tx };
      }
      case 'inspector': {
        if (s.phase !== 'inspector') throw new Error('Not the inspector’s turn');
        await table.stage('sending');
        const tx = table.tx(`${gate}: the inspector decides`, 'inspectorMove()', 1);
        await table.stage('confirming');
        await table.stage('unsealing');
        const finalize = table.tx(`${gate}: the decision is revealed`, 'finalize(revealId, cleartexts, proof)');
        const call = secret.call;
        table.set({ call, phase: call === 'toll' ? 'toll' : call === 'inspect' ? 'inspect' : s.phase });
        if (call === 'wave') settle(table, secret, 'waved');
        return { tx, reveal: { label: `${s.seats[1]?.name ?? 'The inspector'}`, value: CALL_WORDS[call], tx: finalize } };
      }
      case 'pay': {
        if (s.phase !== 'toll') throw new Error('No toll asked');
        await table.stage('sending');
        const tx = table.tx(`${gate}: fee paid`, 'payToll()');
        await table.stage('confirming');
        settle(table, secret, 'tolled');
        return { tx };
      }
      case 'refuse':
        if (s.phase !== 'toll') throw new Error('No toll asked');
        table.set({ phase: 'inspect' });
        return { tx: null };
      case 'ask': {
        if (s.phase !== 'inspect') throw new Error('No inspection now');
        await table.stage('sending');
        const tx = table.tx(`${gate}: the crate is checked`, 'inspect()', 1);
        await table.stage('confirming');
        await table.stage('unsealing');
        const honest = !secret.crates[s.gate]?.piece;
        const finalize = table.tx(`${gate}: ${honest ? 'honest' : 'lied'}`, 'finalize(revealId, cleartexts, proof)');
        settle(table, secret, honest ? 'honest' : 'lied');
        return { tx, reveal: { label: `${gate}: is the label true?`, value: honest ? 'YES, IT IS TRUE' : 'NO, IT IS FALSE', tx: finalize } };
      }
    }
  },

  async readOwn(table, secret) {
    await table.stage('unsealing');
    return secret.crates[table.state.gate]?.piece ?? false;
  },

  async reveal(table) {
    const s = table.state;
    if (s.phase !== 'done') throw new Error('The gates are not finished');
    await table.stage('sending');
    await table.stage('confirming');
    await table.stage('unsealing');
    const tx = table.tx('The gates are settled and checked', 'settle(revealId, cleartexts, proof)');
    return {
      label: 'The Tidegates',
      value: `${Math.min(s.piecesThrough, s.piecesNeeded)} of ${s.piecesNeeded} machine ${s.piecesNeeded === 1 ? 'part' : 'parts'} got through. You paid ${s.fines} coins in fines and received ${s.compensation}`,
      tx,
    };
  },
};
