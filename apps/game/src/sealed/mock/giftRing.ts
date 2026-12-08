import type { GiftRingState } from '../engine';
import type { MockRules } from './core';

/*
 * The Gift Ring on the MockEngine (PRD §8, story bible Chapter 5). Every seat's name goes into the
 * Moon Well with a sealed random key; the keys are sorted under seal over a few transactions, and
 * the seat at position k gives to the seat at k+1, so the ring is a single cycle and nobody draws
 * themselves. Each giver is granted only their own receiver. Gifts are sealed Wax amounts. In the
 * morning everyone seals a guess of their giver, and the ring is unsealed link by link: a right
 * guess scores, and so does a giver nobody guessed.
 */

export const BATCHES = 4;
export const MAX_GIFT = 5;

interface RingSecret {
  /** Seats in ring order: order[k] gives to order[k + 1]. */
  order: number[];
  gifts: number[];
  guesses: number[];
}

const receiverOf = (order: readonly number[], giver: number): number => order[(order.indexOf(giver) + 1) % order.length]!;
const giverOf = (order: readonly number[], receiver: number): number => order[(order.indexOf(receiver) - 1 + order.length) % order.length]!;

export const giftRingRules: MockRules<'giftRing', RingSecret> = {
  game: 'giftRing',

  create({ seats }, id) {
    const state: GiftRingState = {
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
    };
    return { state, secret: { order: [], gifts: [], guesses: [] } };
  },

  async act(table, secret, action) {
    const s = table.state;
    const n = s.seats.length;
    switch (action.type) {
      case 'form': {
        if (s.phase !== 'forming') throw new Error('The ring is formed');
        await table.stage('sending');
        const batch = s.batches + 1;
        const tx = table.tx(`The Well turns: batch ${batch} of ${s.batchesNeeded}`, batch === 1 ? 'joinAndDraw()' : 'sortBatch(k)', batch === 1 ? n : 4);
        await table.stage('confirming');
        if (batch === s.batchesNeeded) {
          // The sealed keys, sorted: a single cycle by construction.
          const keys = s.seats.map((_, i) => ({ i, key: table.draw(65536) * n + i }));
          secret.order = keys.sort((a, b) => a.key - b.key).map((k) => k.i);
        }
        table.set({ batches: batch, phase: batch === s.batchesNeeded ? 'gifts' : 'forming' });
        return { tx };
      }
      case 'gift': {
        if (s.phase !== 'gifts' || s.gifted.includes(0)) throw new Error('Not giving now');
        await table.stage('sealing');
        await table.stage('sending');
        const tx = table.tx('Wren seals a gift of Wax', 'confidentialTransfer(to, amount, inputProof)', 1);
        await table.stage('confirming');
        secret.gifts[0] = Math.max(1, Math.min(MAX_GIFT, Math.round(action.amount)));
        table.set({ gifted: [0] });
        return { tx };
      }
      case 'others': {
        if (s.phase !== 'gifts' || !s.gifted.includes(0)) throw new Error('Wren gives first');
        await table.stage('sending');
        for (let i = 1; i < n; i += 1) secret.gifts[i] = 1 + table.draw(MAX_GIFT);
        const tx = table.tx('The other seats seal their gifts', 'npcGifts()', n - 1);
        await table.stage('confirming');
        table.set({ gifted: s.seats.map((_, i) => i), phase: 'night' });
        return { tx };
      }
      case 'morning':
        if (s.phase !== 'night') throw new Error('Not morning yet');
        table.set({ phase: 'guess' });
        return { tx: null };
      case 'guess': {
        if (s.phase !== 'guess' || action.seat === 0 || action.seat >= n) throw new Error('Not a guess');
        await table.stage('sealing');
        await table.stage('sending');
        const tx = table.tx('Wren seals her guess', 'guess(seat, inputProof)', 1);
        secret.guesses[0] = action.seat;
        for (let i = 1; i < n; i += 1) {
          const right = giverOf(secret.order, i);
          let guess = right;
          if (!table.chance(0.3)) {
            const others = s.seats.map((_, j) => j).filter((j) => j !== i);
            guess = others[table.draw(others.length)]!;
          }
          secret.guesses[i] = guess;
        }
        table.tx('The other seats seal their guesses', 'npcGuesses()', n - 1);
        await table.stage('confirming');
        table.set({ guessed: s.seats.map((_, i) => i), phase: 'unsealing' });
        return { tx };
      }
      case 'unsealLink': {
        if (s.phase !== 'unsealing' || s.links.length >= n) throw new Error('No link to unseal');
        await table.stage('sending');
        await table.stage('unsealing');
        const giver = secret.order[s.links.length]!;
        const receiver = receiverOf(secret.order, giver);
        const label = `${s.seats[giver]?.name ?? '?'} gives to ${s.seats[receiver]?.name ?? '?'}`;
        const tx = table.tx(label, 'finalize(revealId, cleartexts, proof)');
        table.set({ links: [...s.links, { giver, receiver }] });
        return { tx, reveal: { label: 'Around the tree, one link', value: label.toUpperCase(), tx } };
      }
      case 'score': {
        if (s.phase !== 'unsealing' || s.links.length < n) throw new Error('The ring is not unsealed');
        await table.stage('sending');
        await table.stage('unsealing');
        const scores = s.seats.map(() => 0);
        s.seats.forEach((_, i) => {
          const giver = giverOf(secret.order, i);
          if (secret.guesses[i] === giver) scores[i]! += 1;
          else scores[giver]! += 1;
        });
        const tx = table.tx('The guesses are unsealed and scored', 'score(revealId, cleartexts, proof)');
        table.set({ guesses: s.seats.map((_, i) => secret.guesses[i] ?? null), scores, phase: 'done' });
        return { tx };
      }
    }
  },

  /** Wren's receiver (a seat), or the Wax her giver sent her, by her own lamp. */
  async readOwn(table, secret, what) {
    await table.stage('unsealing');
    if (secret.order.length === 0) throw new Error('The ring is not formed');
    if (what === 'receiver') return BigInt(receiverOf(secret.order, 0));
    return BigInt(secret.gifts[giverOf(secret.order, 0)] ?? 0);
  },

  async reveal(table) {
    const s = table.state;
    if (!s.scores) throw new Error('Not scored yet');
    await table.stage('unsealing');
    const tx = table.tx('The Gift Ring is proven', 'checkSignatures(revealId, proof)');
    return { label: 'The Gift Ring', value: `${s.links.length} links unsealed · Wren scored ${s.scores[0] ?? 0}`, tx };
  },
};
