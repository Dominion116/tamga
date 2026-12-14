import type { Scene } from '../types';

/**
 * Chapter III: The Longest Night (story bible, Chapter 5). Night one, then Midwinter morning: the
 * Gift Ring formed round the tree, the courier's route through every ward's festival, the last
 * seal at the Spire door, and the ring unsealed in the Square.
 */
export const CH3_SCENES: readonly Scene[] = [
  {
    id: 'ch3-longest-night',
    chapter: 'ch3',
    location: 'spire-lobby',
    trigger: { type: 'enter' },
    participants: ['tamsin', 'ledger'],
    start: 'lobby',
    nodes: {
      lobby: {
        speaker: 'narrator',
        text: 'It’s Midwinter’s Eve. Captain Marrow’s sailors got Tamsin out of the Bureau’s cells, and the market, the docks and the village have all come to the Glass Spire because Wren asked them to.',
        next: 'banned',
      },
      banned: {
        speaker: 'tamsin',
        text: 'We used to give each other presents at Midwinter. But a present in a glass box is no surprise, so Orrin ended the holiday eleven years ago.',
        next: 'plan',
      },
      plan: {
        speaker: 'tamsin',
        portrait: 'smile',
        text: 'Tonight we’re bringing it back, with a secret gift exchange. I’ve added Orrin’s name too.',
        next: 'ring',
      },
      ring: {
        speaker: 'tamsin',
        text: 'We’ll put every name into the Moon Well. It tells each person who to give a present to, and nobody else knows. Not even me.',
        next: 'box',
      },
      box: {
        speaker: 'tamsin',
        portrait: 'worried',
        text: 'One more thing. This little box goes to Orrin with the last part of the letter. Please don’t open it.',
        effects: [{ type: 'give', item: 'sealed-die' }],
        next: 'noted',
      },
      noted: { speaker: 'ledger', text: 'First, the gift exchange at the tree in Midwinter Square. Then we deliver presents across the city. I am looking forward to this.' },
    },
  },
  {
    id: 'ch3-the-ring',
    chapter: 'ch3',
    location: 'midwinter-square',
    trigger: { type: 'enter' },
    requires: [{ type: 'scene', scene: 'ch3-longest-night' }],
    participants: ['tamsin', 'ledger'],
    start: 'tree',
    nodes: {
      tree: {
        speaker: 'narrator',
        text: 'A huge tree stands in Midwinter Square, covered in wax seals. There are eight chairs around it.',
        next: 'seats',
      },
      seats: {
        speaker: 'tamsin',
        text: 'Eight of us are taking part: you, me, Hesper (Orrin’s mother, who grows food in the Millreach), Marrow, Grell, Ossery and Pell. The empty chair is for Orrin.',
        next: 'gifts',
      },
      gifts: {
        speaker: 'tamsin',
        portrait: 'smile',
        text: 'After this, would you deliver three more presents? One to the market, one to the docks and one to the village. Then take Orrin his letter.',
        effects: [
          { type: 'give', item: 'sealed-gifts', qty: 3 },
          { type: 'codex', page: 'noted-the-ring' },
        ],
        next: 'well',
      },
      well: {
        speaker: 'ledger',
        text: 'The Moon Well will secretly give each of you one person. Nobody gets their own name, and everybody receives one present. You will only see who you give to.',
        effects: [{ type: 'startSealedGame', game: 'giftRing' }],
      },
    },
  },
  {
    id: 'ch3-market',
    chapter: 'ch3',
    location: 'lit-market',
    trigger: { type: 'enter' },
    requires: [{ type: 'objective', objective: 'ch3-gift-ring' }],
    participants: ['nell', 'tuck', 'ledger'],
    start: 'lit',
    nodes: {
      lit: {
        speaker: 'narrator',
        text: 'The Night Market is full of light and music. Every stall is open.',
        next: 'parcel',
      },
      parcel: {
        speaker: 'narrator',
        text: 'Children are playing pass the parcel. The music stops at a secret moment, so nobody can cheat.',
        next: 'nell',
      },
      nell: { speaker: 'nell', portrait: 'smile', text: 'Wren! Free chestnuts for you. This is the best night we’ve ever had!', next: 'deliver' },
      deliver: {
        speaker: 'narrator',
        text: 'Wren leaves the first present at the stall. She doesn’t know what’s inside or who sent it, and that’s the fun of it.',
        effects: [
          { type: 'take', item: 'sealed-gifts' },
          { type: 'flag', flag: 'delivered-market', value: true },
        ],
        next: 'tuck',
      },
      tuck: { speaker: 'tuck', text: 'Forty customers tonight! Forty! You did this, Wren.', next: 'noted' },
      noted: { speaker: 'ledger', text: 'One present delivered. The next one goes to the docks.' },
    },
  },
  {
    id: 'ch3-harbour',
    chapter: 'ch3',
    location: 'busy-harbour',
    trigger: { type: 'enter' },
    requires: [{ type: 'flag', flag: 'delivered-market', value: true }],
    participants: ['grell', 'ledger'],
    start: 'busy',
    nodes: {
      busy: {
        speaker: 'narrator',
        text: 'The docks are busy again. Ships are unloading, and sailors are swapping wrapped presents.',
        next: 'bluff',
      },
      bluff: {
        speaker: 'narrator',
        text: 'In their game, you open your present in private, and then you say you love it. Everyone has to guess if you mean it.',
        next: 'grell',
      },
      grell: {
        speaker: 'grell',
        portrait: 'worried',
        text: 'Oh. How… lovely. It’s a scarf. Wait, I wasn’t supposed to say that, was I?',
        next: 'deliver',
      },
      deliver: {
        speaker: 'narrator',
        text: 'Wren leaves the second present at the Customs House. Grell doesn’t try to inspect it.',
        effects: [
          { type: 'take', item: 'sealed-gifts' },
          { type: 'flag', flag: 'delivered-harbour', value: true },
        ],
        next: 'noted',
      },
      noted: { speaker: 'ledger', text: 'Two presents delivered. The last one goes to the bonfire in the Millreach.' },
    },
  },
  {
    id: 'ch3-bonfire',
    chapter: 'ch3',
    location: 'millreach-bonfire',
    trigger: { type: 'enter' },
    requires: [{ type: 'flag', flag: 'delivered-harbour', value: true }],
    participants: ['hesper', 'ledger'],
    start: 'fire',
    nodes: {
      fire: {
        speaker: 'narrator',
        text: 'The whole village is around a big bonfire, playing a game. Everyone answers a question with a secret yes or no, and only the total is read out.',
        next: 'hesper',
      },
      hesper: {
        speaker: 'hesper',
        portrait: 'smile',
        text: 'The question was “Have you ever burned dinner and blamed the oven?” Seven people said yes, and we’ll never know who!',
        next: 'deliver',
      },
      deliver: {
        speaker: 'narrator',
        text: 'Wren adds the last present to the pile. Now her bag holds only the letter and the little box.',
        effects: [
          { type: 'take', item: 'sealed-gifts' },
          { type: 'objective', objective: 'ch3-deliveries' },
          { type: 'objective', objective: 'ch3-festivals' },
        ],
        next: 'door',
      },
      door: { speaker: 'hesper', text: 'It’s time to see my son. He’ll be at the Spire door. He always stays awake on Midwinter’s Eve, though he’d never say why.', next: 'noted' },
      noted: { speaker: 'ledger', text: 'All the presents are delivered. Only the letter is left. This is what Tamsin asked you to do.' },
    },
  },
  {
    id: 'ch3-last-seal',
    chapter: 'ch3',
    location: 'spire-door',
    trigger: { type: 'enter' },
    requires: [{ type: 'objective', objective: 'ch3-deliveries' }],
    participants: ['orrin', 'tamsin', 'ledger'],
    start: 'alone',
    nodes: {
      alone: {
        speaker: 'narrator',
        text: 'It’s almost midnight. Wren stands at the Spire door with Tamsin’s letter. Two seals are open. The last is for Orrin alone.',
        choices: [
          { label: 'Try to open the last seal yourself.', next: 'press', effects: [{ type: 'flag', flag: 'peeked', value: true }] },
          { label: 'Knock on the door.', next: 'knock' },
        ],
      },
      press: { speaker: 'narrator', text: 'Wren presses the ring to the last seal. Nothing happens.', next: 'refused' },
      refused: { speaker: 'narrator', text: 'This seal is not addressed to you.', next: 'knew' },
      knew: {
        speaker: 'ledger',
        text: 'It only opens for Orrin. Not for you, not for me, and not for the Bureau. That is why people can trust it.',
        effects: [{ type: 'codex', page: 'noted-not-addressed' }],
        next: 'knock',
      },
      knock: { speaker: 'narrator', text: 'Wren knocks. The door opens at once. Orrin was standing right behind it.', next: 'orrin' },
      orrin: { speaker: 'orrin', text: 'It’s you. Nobody has knocked on this door at Midwinter for eleven years.', next: 'merry' },
      merry: { speaker: 'wren', portrait: 'smile', text: 'Happy Midwinter, Governor. This is for you. It’s from Tamsin.', next: 'gives' },
      gives: {
        speaker: 'narrator',
        text: 'She gives him the letter and the little box.',
        effects: [
          { type: 'take', item: 'sealed-die' },
          { type: 'codex', page: 'noted-not-addressed' },
        ],
        next: 'reads',
      },
      reads: {
        speaker: 'narrator',
        text: 'Orrin opens the last seal and reads it alone. Nobody else will ever know what it says. His eyes fill with tears.',
        next: 'dice',
      },
      dice: {
        speaker: 'orrin',
        portrait: 'worried',
        text: 'She kept the dice. We carved them together when we were nineteen.',
        effects: [{ type: 'objective', objective: 'ch3-last-seal' }],
        next: 'box',
      },
      box: { speaker: 'orrin', text: 'And what’s in this box? I don’t know. I’d forgotten how that feels.', next: 'present' },
      present: { speaker: 'tamsin', portrait: 'smile', text: 'That’s what makes it a present, Orrin.', next: 'noted' },
      noted: {
        speaker: 'ledger',
        text: 'After eleven years, Tamsin has finally come to his door. Let us give them some time. We will meet in Midwinter Square in the morning.',
      },
    },
  },
  {
    id: 'ch3-morning',
    chapter: 'ch3',
    location: 'midwinter-square',
    trigger: { type: 'enter' },
    requires: [{ type: 'objective', objective: 'ch3-last-seal' }],
    participants: ['orrin', 'tamsin', 'ledger'],
    start: 'dawn',
    nodes: {
      dawn: {
        speaker: 'narrator',
        text: 'It’s Midwinter morning. The square is full of people. Orrin is sitting in the chair that was empty last night.',
        next: 'guess',
      },
      guess: {
        speaker: 'tamsin',
        text: 'Before we reveal anything, everyone guesses who gave them their present. If you’re right, you get a point. If you’re wrong, the giver gets the point.',
        next: 'ledger',
      },
      ledger: {
        speaker: 'ledger',
        text: 'Then we reveal the whole circle, one person at a time. I will check that it was fair.',
        effects: [{ type: 'startSealedGame', game: 'giftRing', then: 'ch3-curtains' }],
      },
    },
  },
  {
    id: 'ch3-curtains',
    chapter: 'ch3',
    location: 'midwinter-square',
    trigger: { type: 'follow' },
    participants: ['orrin', 'tamsin', 'hesper', 'pell', 'ledger'],
    start: 'die',
    nodes: {
      die: {
        speaker: 'narrator',
        text: 'Orrin opens his little box. Inside is one of the old dice. He closes the lid, shakes the box and looks. It is the first private dice roll in Vitrea for eleven years.',
        next: 'fair',
      },
      fair: {
        speaker: 'ledger',
        text: 'The roll was fair, and I can prove it. The number is nobody’s business but his.',
        next: 'curtains',
      },
      curtains: {
        speaker: 'narrator',
        text: 'Orrin stands up without a word. He climbs the tower and hangs a curtain in his own window.',
        next: 'city',
      },
      city: {
        speaker: 'narrator',
        text: 'Across the city, people do the same. One window, then a street, then all of Vitrea, glowing with candlelight behind its curtains.',
        next: 'motto',
      },
      motto: {
        speaker: 'orrin',
        text: 'The Glass Law is over. People can be honest and still have privacy. From today, our rule is this: “Nothing peeked, everything proven.”',
        next: 'pell',
      },
      pell: { speaker: 'pell', portrait: 'smile', text: 'So I’m an inspector with nothing to inspect! Does anyone need a man who’s very good at looking the other way?', next: 'verifier' },
      verifier: {
        speaker: 'orrin',
        text: 'Ledger, the city needs someone who can check that things are fair without looking at people’s secrets. Will you do it?',
        next: 'last',
      },
      last: {
        speaker: 'ledger',
        text: 'Yes. And I will not write this moment down. It belongs to all of you. Not noted.',
        effects: [{ type: 'completeChapter', chapter: 'ch3' }],
      },
    },
  },
];
