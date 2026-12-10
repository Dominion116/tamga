import type { AppraisalMove, AppraisalState, SilasMove } from '../engine';
import { NotGranted } from '../engine';
import type { MockRules, MockTable } from './core';

/*
 * The Appraisal on the MockEngine (PRD §8, story bible Chapter 4). Each player holds a card drawn
 * from the Moon Well (0–15). Each card is granted to the opponent and never to its holder: Wren
 * can read Silas's card by her own lamp, and asking for her own is refused. Three rounds: Silas's
 * sealed policy, computed from the card he can see (Wren's), unseals one action; then Wren offers a
 * trade, refuses, or swaps blind. At the end both cards unseal together, and the higher wins.
 */

export const ROUNDS = 3;
/** Silas wants the card he can see once it is at least this high. */
const WANTS = 9;

interface Cards {
  wren: number;
  silas: number;
}

function silasPolicy(table: MockTable<AppraisalState>, cards: Cards): SilasMove {
  const round = table.state.round;
  if (cards.wren >= WANTS) return 'offer';
  // Last round, a middling card in Wren's hand and no deal: he gambles on his own, blind.
  if (round === ROUNDS - 1 && cards.wren >= 7) return 'blind';
  return 'hold';
}

const SILAS_WORDS: Record<SilasMove, string> = { offer: 'OFFERS A TRADE', hold: 'KEEPS HIS CARD', blind: 'DRAWS A NEW CARD' };

export const appraisalRules: MockRules<'appraisal', Cards> = {
  game: 'appraisal',

  create({ seats }, id, random, block) {
    const state: AppraisalState = {
      id,
      stage: 'ready',
      seats,
      contract: 'Appraisal',
      handles: 2,
      txs: [],
      round: 0,
      rounds: ROUNDS,
      phase: 'silas',
      silas: [],
      wren: [],
      swapped: [],
      cards: null,
      result: null,
      drawBlock: block,
    };
    return { state, secret: { wren: Math.floor(random() * 16), silas: Math.floor(random() * 16) } };
  },

  async act(table, cards, action) {
    const s = table.state;
    const round = `Round ${s.round + 1}`;
    switch (action.type) {
      case 'silas': {
        if (s.phase !== 'silas') throw new Error('Not Silas’s turn');
        await table.stage('sending');
        const tx = table.tx(`${round}: Silas chooses his move`, 'silasMove()', 1);
        await table.stage('confirming');
        await table.stage('unsealing');
        const move = silasPolicy(table, cards);
        if (move === 'blind') cards.silas = table.draw(16);
        const finalize = table.tx(`${round}: Silas ${SILAS_WORDS[move].toLowerCase()}`, 'finalize(revealId, cleartexts, proof)');
        table.set({ silas: [...s.silas, move], phase: 'wren' });
        return { tx, reveal: { label: `${round}: Silas…`, value: SILAS_WORDS[move], tx: finalize } };
      }
      case 'wren': {
        if (s.phase !== 'wren') throw new Error('Not Wren’s turn');
        await table.stage('sealing');
        await table.stage('sending');
        const move: AppraisalMove = action.move;
        const tx = table.tx(`${round}: Wren ${move === 'trade' ? 'asks to trade' : move === 'blind' ? 'draws a new card' : 'keeps her card'}`, `${move}()`, move === 'refuse' ? 0 : 2);
        await table.stage('confirming');
        let swapped = false;
        if (move === 'trade' && s.silas[s.round] === 'offer') {
          [cards.wren, cards.silas] = [cards.silas, cards.wren];
          swapped = true;
        } else if (move === 'blind') {
          cards.wren = table.draw(16);
        }
        const next = s.round + 1;
        table.set({
          wren: [...s.wren, move],
          swapped: [...s.swapped, swapped],
          round: next < s.rounds ? next : s.round,
          phase: next < s.rounds ? 'silas' : 'reveal',
        });
        return { tx };
      }
      case 'unseal': {
        if (s.phase !== 'reveal') throw new Error('The rounds are not over');
        await table.stage('sending');
        await table.stage('confirming');
        await table.stage('unsealing');
        const finalize = table.tx(`Both cards are revealed: Wren ${cards.wren}, Silas ${cards.silas}`, 'finalize(revealId, cleartexts, proof)');
        const result = cards.wren > cards.silas ? 'won' : cards.wren < cards.silas ? 'lost' : 'tied';
        table.set({ cards: { ...cards }, phase: 'done', result });
        return { tx: finalize, reveal: { label: 'Both cards', value: `WREN ${cards.wren} · SILAS ${cards.silas}`, tx: finalize } };
      }
    }
  },

  /** Silas's card is granted to Wren. Her own never is: the relayer refuses. */
  async readOwn(table, cards, what) {
    await table.stage('unsealing');
    if (what === 'ownCard') throw new NotGranted();
    return BigInt(cards.silas);
  },

  async reveal(table) {
    const s = table.state;
    if (!s.cards) throw new Error('The cards are sealed');
    await table.stage('unsealing');
    const tx = table.tx('Neither player could see their own card', 'checkSignatures(revealId, proof)');
    return { label: 'The Appraisal', value: `You had ${s.cards.wren}, and Silas had ${s.cards.silas}`, tx };
  },
};
