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
    title: 'Seals',
    body: 'A seal hides something so that nobody can see it: not the Bureau, not me, and not even the person who made the seal. The thing inside is still there, safe and unchanged. The mark on the wax is called a tamga.',
    footnote: 'In the real game, a sealed value is encrypted in your browser before it is sent to the blockchain. The contract stores only the encrypted value (a ciphertext handle such as euint or ebool), never the number itself.',
  },
  {
    id: 'noted-seal-craft',
    chapter: 'prologue',
    title: 'Using a hidden number',
    body: 'Tamsin added three to a number she could not see, and the answer was still right. You can add hidden numbers, or compare them, without ever opening the seals. This is what makes every game in this story possible.',
    footnote: 'This is fully homomorphic encryption (FHE). A contract can add, compare and choose between encrypted values, and the result is encrypted too. Nothing is decrypted along the way.',
  },

  // Chapter I
  {
    id: 'noted-moon-well',
    chapter: 'ch1',
    title: 'Moon Wells',
    body: 'A Moon Well gives you something random, such as a wick of unknown length. Nobody can choose it, predict it or see it. So when a game starts with a Moon Well, you know that nobody set it up in their favour.',
    footnote: 'A Moon Well is encrypted randomness made on the blockchain (FHE.randEuint). The random value stays encrypted, so no player, host or developer can see it or influence it.',
  },
  {
    id: 'noted-own-lamp',
    chapter: 'ch1',
    title: 'Looking privately',
    body: 'Sometimes a seal shows something to one person and nobody else. In the games, the lamp button does this. You see the answer, and the other players do not.',
    footnote: 'This is user decryption. The contract gives your address permission to read one value, and only your browser can decrypt it.',
  },
  {
    id: 'noted-unsealing',
    chapter: 'ch1',
    title: 'Revealing a result',
    body: 'At the end of a game, the result is revealed to everyone at the same moment. Then I check that nothing was changed on the way. When you see the word VERIFIED, the result has been proven.',
    footnote: 'This is public decryption. Zama’s network decrypts the result and signs it, and the contract checks those signatures (FHE.checkSignatures) before accepting it.',
  },

  // Chapter II
  {
    id: 'noted-the-window',
    chapter: 'ch2',
    title: 'How Silas gets rich',
    body: 'When every plan is public, the person who reads it first has an advantage. Silas reads each ship’s cargo list an hour early and makes his deals before anyone else can. He breaks no rules. The rules are the problem.',
    footnote: 'On public blockchains this is called front-running: someone sees your pending trade and gets in ahead of it. If the trade is encrypted, there is nothing to read.',
  },
  {
    id: 'noted-sealed-purse',
    chapter: 'ch2',
    title: 'Your purse',
    body: 'Your coins are private too. People can see that you paid, but not how much you have left. Only you can count your own money.',
    footnote: 'The game’s coins are a confidential token called Wax (ERC-7984). Balances and payments are encrypted, and only the owner can decrypt their own balance.',
  },
  {
    id: 'noted-honesty-bit',
    chapter: 'ch2',
    title: 'One honest answer',
    body: 'An inspector can ask a sealed crate whether its label is true. It answers yes or no, and nothing more. He learns whether you lied, but he never learns what is inside.',
    footnote: 'The contract compares encrypted values, and only the yes-or-no answer (one encrypted bit) is decrypted. The contents stay encrypted.',
  },
  // Chapter III
  {
    id: 'noted-sealed-commons',
    chapter: 'ch3',
    title: 'The hidden food store',
    body: 'When everyone could see the food running out, they panicked and took too much. When it was hidden, there was nothing to race against. The seals add up what everyone took, and tell us only whether there was enough.',
    footnote: 'Each household’s amount is encrypted. The contract adds them up (FHE.add) and compares the total with the encrypted stock (FHE.gt). Only the result of that comparison is decrypted.',
  },
  {
    id: 'noted-bands',
    chapter: 'ch3',
    title: 'Plenty, low, critical',
    body: 'The morning bell never gives the exact amount of food. It says plenty, low or critical. That is enough to help the village plan, and not enough for someone like Silas to make money from it.',
    footnote: 'The contract compares the encrypted stock with fixed limits (FHE.lt) and decrypts only the category, never the number.',
  },
  {
    id: 'noted-secret-ballot',
    chapter: 'ch3',
    title: 'The secret vote',
    body: 'Everyone sealed a yes or a no. The votes were added up while they were still sealed, and only the total was shown. Nobody can find out how anyone voted. That is why people could vote for what they really wanted.',
    footnote: 'Each vote is an encrypted yes or no (ebool). The contract adds them up while they are encrypted, and only the total is decrypted.',
  },

  // Chapter IV
  {
    id: 'noted-sealed-position',
    chapter: 'ch4',
    title: 'How Wren stays hidden',
    body: 'In the tower, Wren’s position is sealed. A guard’s lantern can only ask whether she is close, and it only answers warm or cold. The guards never see where she is.',
    footnote: 'Wren’s position is stored as encrypted coordinates (euint8). Moves are applied to the encrypted values, and a lantern’s warm or cold answer is an encrypted comparison.',
  },
  {
    id: 'noted-blind-card',
    chapter: 'ch4',
    title: 'A card you cannot see',
    body: 'In the game against Silas, each player sees the other’s card but not their own. Silas always wins by knowing more than everyone else. Here, for once, he does not.',
    footnote: 'The contract allows each card to be read only by the opponent (FHE.allow). That permission list is public, so anyone can check that no player could ever read their own card.',
  },
  {
    id: 'noted-the-archive',
    chapter: 'ch4',
    title: 'What a witness does',
    body: 'A witness does not need to know your secrets. I only need to check that the rules were followed, and write down when things happened. That was enough to catch Silas.',
    footnote: 'Anyone can check the proofs and signatures on the blockchain without seeing the encrypted values, and every transaction has a public time.',
  },

  // Chapter V
  {
    id: 'noted-the-ring',
    chapter: 'ch5',
    title: 'The gift exchange',
    body: 'The Moon Well put eight names in a secret order, like a circle. Each person gives to the next one. So everyone gives one present and receives one, and nobody gets themselves. You only know who you give to.',
    footnote: 'Each player gets an encrypted random number, and the contract sorts them while they are encrypted. Each player gives to the next in the order, and may decrypt only that one name.',
  },
  {
    id: 'noted-not-addressed',
    chapter: 'ch5',
    title: 'A letter for someone else',
    body: 'Some seals open for one person only. The fifth seal opens for Orrin. It does not open for you, for me, or for the Bureau. No amount of asking will change that, and that is why a seal can be trusted.',
    footnote: 'Only addresses that the contract has given permission to can decrypt a value. A request from anyone else is refused.',
  },
];
