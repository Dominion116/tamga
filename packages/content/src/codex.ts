import type { CodexPage } from './types';

/**
 * Ledger's Noted pages (PRD §5.12, story bible §11.4): each explains a piece of the city's
 * vocabulary in Ledger's dry voice, then names the real idea in a footnote. The footnotes are the
 * only place the cryptography is named (PRD §5.14).
 */
export const CODEX: readonly CodexPage[] = [
  // Prologue
  {
    id: 'noted-tamga-seal',
    chapter: 'prologue',
    title: 'On seals',
    body: 'A seal is a closure of wax. A tamga is the brass mark pressed into it. Together they make a thing nobody can see into, not the clerk, not the Bureau, not the owl in the corner. I have tried. The number is in there. I cannot say which.',
    footnote: 'A tamga seal is an encrypted value: a ciphertext handle (euint, ebool) on the chain. Pressing the Ring is encrypting a value in your browser with a proof that it is well formed (FHE.fromExternal).',
  },
  {
    id: 'noted-seal-craft',
    chapter: 'prologue',
    title: 'On seal-craft',
    body: 'Tamsin added three to a number she could not see, and the seal glowed warmer, still shut. One may add to a seal, compare two seals, or choose between them, all without opening anything. Most irregular. Entirely correct.',
    footnote: 'Seal-craft is fully homomorphic encryption: add, compare (gt, eq) and select run on ciphertexts, and the result is another ciphertext. Nobody decrypts along the way.',
  },

  // Chapter I
  {
    id: 'noted-moon-well',
    chapter: 'ch1',
    title: 'On the Moon Wells',
    body: 'Every ward has a well that gives sealed chance. Draw from it and you get a number in wax that nobody chose and nobody has seen. Each draw is written down with the moment it was drawn. Fairness, it turns out, is a place you can visit.',
    footnote: 'A Moon Well is onchain encrypted randomness (FHE.randEuint*): a random value generated and kept encrypted by the protocol, so no player, dealer or developer can see or steer it.',
  },
  {
    id: 'noted-own-lamp',
    chapter: 'ch1',
    title: 'On reading by your own lamp',
    body: 'A sealed thing may be shown to one person and no one else, like a letter read by your own lamp. It glows for you. It does not glow for me. I find this deeply rude and completely sound.',
    footnote: 'Reading by your own lamp is user decryption: the holder of an access grant asks the network to re-encrypt a value to their own key, and only their browser can read it.',
  },
  {
    id: 'noted-unsealing',
    chapter: 'ch1',
    title: 'On unsealing in the Square',
    body: 'When a seal must be opened for everyone, a bell rings and the wax breaks in public, and a witness checks that what came out is what went in. I am that witness. Verified. Noted. And verified.',
    footnote: 'Unsealing in the Square is public decryption: the result is decrypted by the network’s key holders together, and the contract checks their signatures (FHE.checkSignatures) before it accepts the plaintext.',
  },

  // Chapter II
  {
    id: 'noted-the-window',
    chapter: 'ch2',
    title: 'On the window',
    body: 'A manifest posted on glass at dawn is read first by whoever stands nearest the glass. By the time the captain docks, his buyers have been bought. I have the times of every purchase. They are always an hour early. Always the same hand.',
    footnote: 'The window is front-running: when pending orders are public (an open mempool, a public order book), whoever sees them first can trade ahead of them. Encrypted inputs leave nothing to read.',
  },
  {
    id: 'noted-sealed-purse',
    chapter: 'ch2',
    title: 'On a sealed purse',
    body: 'Your Wax is sealed too. The market can see that you paid; it cannot see how much you hold. You can count it by your own lamp. Nobody else can count it at all, which is more than can be said for the coin in your other pocket.',
    footnote: 'Wax is a confidential token (ERC-7984 style): balances and transfer amounts are encrypted handles, and only the holder can decrypt their own balance.',
  },
  {
    id: 'noted-honesty-bit',
    chapter: 'ch2',
    title: 'On one honest bit',
    body: 'An inspector may ask a sealed crate one question: does it match what was declared? The seal answers yes or no, and nothing else. He learns whether you lied. He never learns what is inside. Grell has been told this four times. He keeps checking.',
    footnote: 'The honesty bit is a comparison on ciphertexts (FHE.eq on goods and count, combined with FHE.and), and only that single boolean is publicly decrypted, on inspection.',
  },
];
