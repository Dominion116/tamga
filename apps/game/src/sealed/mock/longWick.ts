import type { LongWickState, WickBand } from '../engine';
import { WICK_BANDS } from '../engine';
import type { MockRules } from './core';

/*
 * The Long Wick on the MockEngine (PRD §8, story bible Chapter 1). The wick's length comes from
 * the Moon Well and every spark burns a sealed random length; after each spark only one bit is
 * unsealed: still burning, or burst. The burn log is unsealed once it has burst.
 *
 * Onchain (Phase 11): wick = randEuint16 bounded to 128–383, burn = randEuint8(64) + 1, burst =
 * ge(burned, wick), made publicly decryptable and finalized before the next spark is accepted.
 */

interface WickSecret {
  wick: number;
  remaining: number;
  burns: { seat: number; burn: number }[];
}

/** Which band a reading by your own lamp shows: more than half left, more than a fifth, or less. */
export function bandOf(remaining: number, wick: number): WickBand {
  const left = remaining / wick;
  return left > 0.5 ? 'long' : left > 0.2 ? 'low' : 'embers';
}

export const longWickRules: MockRules<'longWick', WickSecret> = {
  game: 'longWick',

  create({ seats }, id, random, block) {
    const wick = 128 + Math.floor(random() * 256);
    const state: LongWickState = {
      id,
      stage: 'ready',
      seats,
      contract: 'LongWick',
      handles: 1,
      txs: [],
      turn: 0,
      pot: 0,
      sparks: 0,
      burning: true,
      last: null,
      winner: null,
      drawBlock: block,
      log: null,
    };
    return { state, secret: { wick, remaining: wick, burns: [] } };
  },

  async act(table, secret, action) {
    const s = table.state;
    if (!s.burning || action.seat !== s.turn) throw new Error('Not this seat’s turn');
    const next = (s.turn + 1) % s.seats.length;
    if (action.type === 'hold') {
      table.set({ turn: next });
      return { tx: null };
    }

    const name = s.seats[action.seat]?.name ?? 'Someone';
    await table.stage('sending');
    const spark = table.tx(`${name} takes a turn`, 'spark()', 2);
    await table.stage('confirming');
    const burn = 1 + table.draw(64);
    secret.remaining -= burn;
    secret.burns.push({ seat: action.seat, burn });
    const burst = secret.remaining <= 0;
    await table.stage('unsealing');
    const finalize = table.tx(burst ? 'The wick burns out' : 'Still burning', 'finalize(revealId, cleartexts, proof)');
    table.set({
      sparks: s.sparks + 1,
      pot: s.pot + 1,
      last: { seat: action.seat, burst },
      burning: !burst,
      winner: burst ? action.seat : null,
      turn: burst ? s.turn : next,
    });
    return { tx: spark, reveal: { label: `${name}’s turn`, value: burst ? 'BURNED OUT' : 'Still burning', tx: finalize } };
  },

  async readOwn(table, secret) {
    await table.stage('unsealing');
    return BigInt(WICK_BANDS.indexOf(bandOf(secret.remaining, secret.wick)));
  },

  async reveal(table, secret) {
    if (table.state.burning) throw new Error('The wick is still burning');
    await table.stage('sending');
    await table.stage('confirming');
    await table.stage('unsealing');
    const tx = table.tx('Every turn is revealed', 'revealLog(revealId, cleartexts, proof)');
    table.set({ log: [...secret.burns] });
    return { label: 'The wick', value: `The wick was ${secret.wick} long and burned out in ${secret.burns.length} turns`, tx };
  },
};
