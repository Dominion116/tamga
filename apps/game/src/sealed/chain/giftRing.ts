import type { Hex } from 'viem';
import type { TxRecord } from '../engine';
import { BATCHES, MAX_GIFT } from '../mock/giftRing';
import type { ChainRules } from './ChainEngine';

/*
 * The Gift Ring on Sepolia (GiftRing.sol). The ring is drawn and sorted under seal over four
 * transactions; the player is granted only their own receiver, and in the morning what their
 * giver sent. The ring and every guess unseal together in one reveal; the board then shows it
 * link by link, each link standing on that one finalize.
 */

interface RingLocal {
  /** Unsealed in the morning: seats in ring order, and each seat's guess. */
  order: number[];
  guesses: number[];
  proof: TxRecord | null;
}

const giverOf = (order: readonly number[], receiver: number): number => order[(order.indexOf(receiver) - 1 + order.length) % order.length]!;

export const giftRingChain: ChainRules<'giftRing', RingLocal> = {
  game: 'giftRing',

  initial: ({ seats }, id) => ({
    id,
    stage: 'ready',
    seats,
    contract: 'GiftRing',
    handles: 0,
    txs: [],
    phase: 'forming',
    batches: 0,
    batchesNeeded: BATCHES,
    gifted: [],
    guessed: [],
    links: [],
    guesses: [],
    scores: null,
  }),

  async create(table) {
    await table.allowCoins();
    const { receipt } = await table.send('Eight names go into the Moon Well', 'createTable', []);
    table.tableIdFrom(receipt);
    return { order: [], guesses: [], proof: null };
  },

  async act(table, local, action) {
    const s = table.state;
    const n = s.seats.length;
    const id = table.tableId;
    switch (action.type) {
      case 'form': {
        if (s.phase !== 'forming') throw new Error('The ring is formed');
        const batch = s.batches + 1;
        const { tx } = await table.send(`The Moon Well matches names: batch ${batch} of ${s.batchesNeeded}`, 'form', [id], batch === 1 ? 2 * n : 0);
        table.set({ batches: batch, phase: batch === s.batchesNeeded ? 'gifts' : 'forming' });
        return { tx };
      }
      case 'gift': {
        if (s.phase !== 'gifts' || s.gifted.includes(0)) throw new Error('Not giving now');
        const amount = Math.max(1, Math.min(MAX_GIFT, Math.round(action.amount)));
        const sealed = await table.seal([{ type: 'euint8', value: BigInt(amount) }]);
        const { tx } = await table.send('Wren seals a gift', 'gift', [id, sealed.handles[0], sealed.inputProof], 1);
        table.set({ gifted: [0] });
        return { tx };
      }
      case 'others': {
        if (s.phase !== 'gifts' || !s.gifted.includes(0)) throw new Error('Wren gives first');
        const { tx } = await table.send('The others seal their gifts', 'npcGifts', [id], n - 1);
        table.set({ gifted: s.seats.map((_, i) => i), phase: 'night' });
        return { tx };
      }
      case 'morning': {
        if (s.phase !== 'night') throw new Error('Not morning yet');
        const { tx } = await table.send('Morning: the gifts are found', 'morning', [id], 1);
        table.set({ phase: 'guess' });
        return { tx };
      }
      case 'guess': {
        if (s.phase !== 'guess' || action.seat === 0 || action.seat >= n) throw new Error('Not a guess');
        const sealed = await table.seal([{ type: 'euint8', value: BigInt(action.seat) }]);
        const { tx } = await table.send('Wren seals her guess', 'guess', [id, sealed.handles[0], sealed.inputProof], 1);
        await table.send('The others seal their guesses', 'npcGuesses', [id], n - 1);
        table.set({ guessed: s.seats.map((_, i) => i), phase: 'unsealing' });
        return { tx };
      }
      case 'unsealLink': {
        if (s.phase !== 'unsealing' || s.links.length >= n) throw new Error('No link to unseal');
        if (!local.proof) {
          const { opened } = await table.sendThenOpen('Asking for the matches and the guesses', 'unsealRing', [id], 0, 'The matches and the guesses are proven');
          local.order = opened.values.slice(0, n).map(Number);
          local.guesses = opened.values.slice(n, 2 * n).map(Number);
          local.proof = opened.tx;
        }
        const giver = local.order[s.links.length]!;
        const receiver = local.order[(s.links.length + 1) % n]!;
        const label = `${s.seats[giver]?.name ?? '?'} gives to ${s.seats[receiver]?.name ?? '?'}`;
        table.set({ links: [...s.links, { giver, receiver }] });
        return { tx: null, reveal: { label: 'Who gave to whom', value: label.toUpperCase(), tx: local.proof } };
      }
      case 'score': {
        if (s.phase !== 'unsealing' || s.links.length < n) throw new Error('The ring is not unsealed');
        // The contract scored the same way in finalize (RingShown); read its scores back.
        const [, , scores] = await table.read<readonly [number, readonly number[], readonly number[]]>('ringState', [id]);
        table.set({
          guesses: s.seats.map((_, i) => local.guesses[i] ?? null),
          scores: scores.map(Number),
          phase: 'done',
        });
        return { tx: null };
      }
    }
  },

  /** Her receiver (granted at forming), or what her giver sent her (granted in the morning). */
  async readOwn(table, _local, what) {
    const [receiver, received] = await table.read<readonly [Hex, Hex]>('hostLinksOf', [table.tableId]);
    const value = await table.own(what === 'receiver' ? receiver : received);
    return typeof value === 'bigint' ? value : 0n;
  },

  async reveal(table, local) {
    const s = table.state;
    if (!s.scores || !local.proof) throw new Error('Not scored yet');
    const right = local.guesses[0] === giverOf(local.order, 0);
    return {
      label: 'The Gift Ring',
      value: `${s.links.length} presents revealed. You scored ${s.scores[0] ?? 0}${right ? ', and your guess was right' : ''}`,
      tx: local.proof,
    };
  },
};
