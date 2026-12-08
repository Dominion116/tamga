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
  // Chapter III
  {
    id: 'noted-sealed-commons',
    chapter: 'ch3',
    title: 'On a sealed granary',
    body: 'Post the stock on a board and every household races the board. Seal every take, and the only thing left to watch is your neighbours, who are also watching you, which turns out to be called trust. The granary adds the takes up in the dark and says only whether there was enough.',
    footnote: 'Each take is an encrypted input; the contract adds them (FHE.add) and compares the total with the encrypted stock (FHE.gt). Only that one starve-or-survive bit is publicly decrypted.',
  },
  {
    id: 'noted-bands',
    chapter: 'ch3',
    title: 'On plenty, low and critical',
    body: 'The bell does not say how much grain is left. It says plenty, low or critical, and the Tallymen cannot trade on a word like that. I find a rough answer is often the honest one.',
    footnote: 'The band is computed from encrypted comparisons against public thresholds (FHE.lt), so only a coarse category is decrypted, never the stock itself.',
  },
  {
    id: 'noted-secret-ballot',
    chapter: 'ch3',
    title: 'On a ballot nobody reads',
    body: 'Every villager sealed a yes or a no. The seals were added without opening, and only the sum was shown on the barn door. Hesper Vale has declined to tell me how she voted. I have declined to ask. We are both very pleased with ourselves.',
    footnote: 'A sealed tally: each ballot is an encrypted boolean, summed with FHE.add(FHE.select(vote, 1, 0)), and only the total is publicly decrypted.',
  },

  // Chapter IV
  {
    id: 'noted-sealed-position',
    chapter: 'ch4',
    title: 'On a courier nobody can see',
    body: 'In a glass tower every warden sees everything, except a sealed courier. Her place is wax; her steps are wax; a lantern may ask whether she is near and hear only warm or cold. Every step is legal, because the floor itself keeps her inside its walls.',
    footnote: 'Wren’s x and y are encrypted (euint8). A move is selected from an encrypted direction and clamped with FHE.min and FHE.max; a lantern’s bit is FHE.and(FHE.le(dx, 2), FHE.le(dy, 2)).',
  },
  {
    id: 'noted-blind-card',
    chapter: 'ch4',
    title: 'On a card you cannot see',
    body: 'Each card was shown to the opponent and never to its holder. Anyone may check the register of who was allowed to read what, and find the Assessor’s name next to every card in Vitrea except his own.',
    footnote: 'Access control lists: each card is granted with FHE.allow to the opponent only. The ACL is public, so anyone can verify that no player was ever granted their own card.',
  },
  {
    id: 'noted-the-archive',
    chapter: 'ch4',
    title: 'On being a witness',
    body: 'I record everything. It is my nature. A witness does not need to see inside a seal to say that it was opened fairly; he needs only to check the wax, and write down the time. Today that was enough to end a twenty-five-year swindle.',
    footnote: 'A verifier checks proofs and signatures (for example FHE.checkSignatures on a public decryption) without ever seeing the encrypted inputs, and every transaction carries a public, timestamped record.',
  },

  // Chapter V
  {
    id: 'noted-the-ring',
    chapter: 'ch5',
    title: 'On the Gift Ring',
    body: 'Every name went into the Well with a sealed number, and the numbers were put in order without anyone opening them. Each person gives to the next. Nobody can draw themselves, everyone gives and receives exactly once, and each giver knows one link, their own.',
    footnote: 'Random keys (FHE.randEuint16) are sorted by a compare-swap network over a few transactions; position k gives to k+1, which guarantees a single cycle. Each receiver is computed with FHE.select and FHE.eq and granted only to its giver.',
  },
  {
    id: 'noted-not-addressed',
    chapter: 'ch5',
    title: 'On a seal addressed to someone else',
    body: 'Some seals open for one person and no other: not the courier who carried them, not the owl who watched them, not even the woman who pressed them. Ask, and the answer is a polite and permanent no. That is the whole point. It always was.',
    footnote: 'User decryption works only for addresses the contract granted. A request from anyone else is refused by the relayer, because the ACL never allowed it.',
  },
];
