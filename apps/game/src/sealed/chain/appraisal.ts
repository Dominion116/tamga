import type { Hex } from 'viem';
import type { AppraisalMove, SilasMove, TxRecord } from '../engine';
import { NotGranted } from '../engine';
import { ROUNDS } from '../mock/appraisal';
import { getSigner } from '../../wallet/signer';
import type { ChainRules } from './ChainEngine';

/*
 * The Appraisal on Sepolia (Appraisal.sol). Each card is granted to the opponent and never to its
 * holder, so asking for her own card is a real user-decryption request that the relayer refuses.
 * Silas's sealed policy unseals one action a round; both cards unseal together at the end.
 */

const SILAS: readonly SilasMove[] = ['hold', 'offer', 'blind'];
const SILAS_WORDS: Record<SilasMove, string> = { offer: 'OFFERS A TRADE', hold: 'HOLDS', blind: 'SWAPS BLIND' };
const WREN: Record<AppraisalMove, number> = { refuse: 0, trade: 1, blind: 2 };

interface HandLocal {
  proof: TxRecord | null;
}

export const appraisalChain: ChainRules<'appraisal', HandLocal> = {
  game: 'appraisal',

  initial: ({ seats }, id) => ({
    id,
    stage: 'ready',
    seats,
    contract: 'Appraisal',
    handles: 0,
    txs: [],
    round: 0,
    rounds: ROUNDS,
    phase: 'silas',
    silas: [],
    wren: [],
    swapped: [],
    cards: null,
    result: null,
    drawBlock: 0,
  }),

  async create(table) {
    const { receipt, tx } = await table.send('The Moon Well deals two cards', 'createTable', [], 2);
    table.tableIdFrom(receipt);
    table.set({ drawBlock: tx.block });
    return { proof: null };
  },

  async act(table, local, action) {
    const s = table.state;
    const round = `Round ${s.round + 1}`;
    const id = table.tableId;
    switch (action.type) {
      case 'silas': {
        if (s.phase !== 'silas') throw new Error('Not Silas’s turn');
        const { tx } = await table.send(`${round}: Silas chooses his move`, 'silasMove', [id], 1);
        const opened = await table.mustFinalize(`${round}: Silas’s move is shown`);
        const move = SILAS[Number(opened.values[0] ?? 0n)] ?? 'hold';
        table.set({ silas: [...s.silas, move], phase: 'wren' });
        return { tx, reveal: { label: `${round}: Silas…`, value: SILAS_WORDS[move], tx: opened.tx } };
      }
      case 'wren': {
        if (s.phase !== 'wren') throw new Error('Not Wren’s turn');
        const move = action.move;
        const words = move === 'trade' ? 'offers a trade' : move === 'blind' ? 'swaps blind' : 'refuses';
        const { tx } = await table.send(`${round}: Wren ${words}`, 'wrenMove', [id, WREN[move]], move === 'refuse' ? 0 : 2);
        const swapped = move === 'trade' && s.silas[s.round] === 'offer';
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
        await table.send('Both cards are turned over', 'unseal', [id]);
        const opened = await table.mustFinalize('Both cards are revealed');
        local.proof = opened.tx;
        const wren = Number(opened.values[0] ?? 0n);
        const silas = Number(opened.values[1] ?? 0n);
        table.set({ cards: { wren, silas }, phase: 'done', result: wren > silas ? 'won' : wren < silas ? 'lost' : 'tied' });
        return { tx: opened.tx, reveal: { label: 'Both cards', value: `WREN ${wren} · SILAS ${silas}`, tx: opened.tx } };
      }
    }
  },

  /** Silas's card is granted to her. Her own never is: the relayer's refusal comes out as NotGranted. */
  async readOwn(table, _local, what) {
    const [wren, silas] = await table.read<readonly [Hex, Hex]>('cardsOf', [table.tableId]);
    const card = await table.own(what === 'ownCard' ? wren : silas);
    if (what === 'ownCard') throw new NotGranted();
    return typeof card === 'bigint' ? card : 0n;
  },

  async reveal(table, local) {
    const s = table.state;
    if (!s.cards || !local.proof) throw new Error('The cards are sealed');
    const signer = getSigner();
    // The invariant, read from the contract's own ACL: was she ever granted her own card?
    const granted = signer ? await table.read<boolean>('wrenCardGrantedTo', [table.tableId, signer.address]) : false;
    return {
      label: 'The Appraisal',
      value: `You had ${s.cards.wren}, and Silas had ${s.cards.silas}${granted ? '' : '. The contract confirms that you were never able to see your own card'}`,
      tx: local.proof,
    };
  },
};
