import type { Scene } from '../types';

/**
 * Chapter V: The Longest Night (story bible, Chapter 5). Night one, then Midwinter morning: the
 * Gift Ring formed round the tree, the courier's route through every ward's festival, the last
 * seal at the Spire door, and the ring unsealed in the Square.
 */
export const CH5_SCENES: readonly Scene[] = [
  {
    id: 'ch5-longest-night',
    chapter: 'ch5',
    location: 'spire-lobby',
    trigger: { type: 'enter' },
    participants: ['tamsin', 'ledger'],
    start: 'lobby',
    nodes: {
      lobby: {
        speaker: 'narrator',
        text: 'Night one. The Longest Night. The Spire’s lobby is full of townsfolk stamping snow off their boots: market people, sailors, farmers, all come because a courier asked them to.',
        next: 'banned',
      },
      banned: {
        speaker: 'tamsin',
        text: 'Midwinter has been banned for eleven years. A gift you can see through is no gift, so Orrin did away with gifts.',
        next: 'plan',
      },
      plan: {
        speaker: 'tamsin',
        portrait: 'smile',
        text: 'So we hold it anyway. Sealed gifts, for the whole city, and the Glazier on the list like everybody else. His name is already in the Well. I put it there myself.',
        next: 'ring',
      },
      ring: {
        speaker: 'tamsin',
        text: 'Every name goes into the Moon Well at the Midwinter tree, in the Square. The Well draws a ring. Each of us learns who we give to, and nothing else. Not even me, and I built it.',
        next: 'box',
      },
      box: {
        speaker: 'tamsin',
        portrait: 'worried',
        text: 'And this. It has always sat under the last seal of that letter. It goes to him with the letter, and not a moment before.',
        effects: [{ type: 'give', item: 'sealed-die' }],
        next: 'noted',
      },
      noted: { speaker: 'ledger', text: 'Midwinter Square. The tree. Then the whole city, on foot, in one night. Noted, with enthusiasm.' },
    },
  },
  {
    id: 'ch5-the-ring',
    chapter: 'ch5',
    location: 'midwinter-square',
    trigger: { type: 'enter' },
    requires: [{ type: 'scene', scene: 'ch5-longest-night' }],
    participants: ['tamsin', 'ledger'],
    start: 'tree',
    nodes: {
      tree: {
        speaker: 'narrator',
        text: 'Midwinter Square. A tree the height of three houses, hung with wax tamgas. Eight seats in the snow around it, and a Moon Well at its roots.',
        next: 'seats',
      },
      seats: {
        speaker: 'tamsin',
        text: 'Eight for the Ring tonight: you and me, Hesper, Marrow, Grell, Ossery, Inspector Pell, and one empty chair for Orrin. Everyone else gives through their ward’s festival.',
        next: 'gifts',
      },
      gifts: {
        speaker: 'tamsin',
        portrait: 'smile',
        text: 'And the festivals’ gifts need carrying. Market, harbour, Millreach, then the Spire door. Who else would carry them but a courier?',
        effects: [
          { type: 'give', item: 'sealed-gifts', qty: 3 },
          { type: 'codex', page: 'noted-the-ring' },
        ],
        next: 'well',
      },
      well: {
        speaker: 'ledger',
        text: 'Names into the Well. The Well turns them, in order, under seal, and each of you gives to the next. Nobody can draw themselves. I have checked the arithmetic. It is lovely.',
        effects: [{ type: 'startSealedGame', game: 'giftRing' }],
      },
    },
  },
  {
    id: 'ch5-market',
    chapter: 'ch5',
    location: 'lit-market',
    trigger: { type: 'enter' },
    requires: [{ type: 'objective', objective: 'ch5-gift-ring' }],
    participants: ['nell', 'tuck', 'ledger'],
    start: 'lit',
    nodes: {
      lit: {
        speaker: 'narrator',
        text: 'The Night Market, lit end to end. Every stall open, the carousel turning with horses on it again, and the great iron lantern burning gold over Lantern Square.',
        next: 'parcel',
      },
      parcel: {
        speaker: 'narrator',
        text: 'The children play Pass the Parcel round Nell’s brazier. The music stops at a sealed count nobody knows, not even the fiddler.',
        next: 'nell',
      },
      nell: { speaker: 'nell', portrait: 'smile', text: 'Chestnuts for the courier! On the house. The house is very happy tonight.', next: 'deliver' },
      deliver: {
        speaker: 'narrator',
        text: 'Wren sets a sealed gift on the stall for whoever it is for. She doesn’t know who. She doesn’t know what. It arrives anyway.',
        effects: [
          { type: 'take', item: 'sealed-gifts' },
          { type: 'flag', flag: 'delivered-market', value: true },
        ],
        next: 'tuck',
      },
      tuck: { speaker: 'tuck', text: 'Noodles, hot! Forty customers tonight, and the snow is the only one who hasn’t paid.', next: 'noted' },
      noted: { speaker: 'ledger', text: 'The Market: delivered. Next, the harbour. Noted.' },
    },
  },
  {
    id: 'ch5-harbour',
    chapter: 'ch5',
    location: 'busy-harbour',
    trigger: { type: 'enter' },
    requires: [{ type: 'flag', flag: 'delivered-market', value: true }],
    participants: ['grell', 'ledger'],
    start: 'busy',
    nodes: {
      busy: {
        speaker: 'narrator',
        text: 'Brinehook Docks, busy for the first time in a year: holds open, crates going ashore, and sailors on the quay playing Wrapped, swapping gifts that only the holder may open.',
        next: 'bluff',
      },
      bluff: {
        speaker: 'narrator',
        text: 'Every “oh, how lovely” is a bluff, because nobody else can see what you got. Customs Master Grell is terrible at it.',
        next: 'grell',
      },
      grell: {
        speaker: 'grell',
        portrait: 'worried',
        text: 'Oh. How. Lovely. …It’s a scarf. Don’t look at me like that, I didn’t say it was a scarf.',
        next: 'deliver',
      },
      deliver: {
        speaker: 'narrator',
        text: 'Wren leaves a sealed gift on the Customs House steps. Grell does not ask it a single question.',
        effects: [
          { type: 'take', item: 'sealed-gifts' },
          { type: 'flag', flag: 'delivered-harbour', value: true },
        ],
        next: 'noted',
      },
      noted: { speaker: 'ledger', text: 'The harbour: delivered. Upriver to the Millreach. Noted.' },
    },
  },
  {
    id: 'ch5-bonfire',
    chapter: 'ch5',
    location: 'millreach-bonfire',
    trigger: { type: 'enter' },
    requires: [{ type: 'flag', flag: 'delivered-harbour', value: true }],
    participants: ['hesper', 'ledger'],
    start: 'fire',
    nodes: {
      fire: {
        speaker: 'narrator',
        text: 'A bonfire on Mill Green, and the whole village round it playing Bonfire Confessions: sealed yes or no to questions nobody would answer out loud, and only the count read out.',
        next: 'hesper',
      },
      hesper: {
        speaker: 'hesper',
        portrait: 'smile',
        text: '“Who here has ever voted for something they didn’t tell their family about?” Six. Isn’t that wonderful?',
        next: 'deliver',
      },
      deliver: {
        speaker: 'narrator',
        text: 'The last festival gift goes into the pile by the fire. The satchel is empty except for a letter and a small sealed box.',
        effects: [
          { type: 'take', item: 'sealed-gifts' },
          { type: 'objective', objective: 'ch5-deliveries' },
          { type: 'objective', objective: 'ch5-festivals' },
        ],
        next: 'door',
      },
      door: { speaker: 'hesper', text: 'Go on, then. He’ll be at the Spire door. He always waits up on the Longest Night, though he’d never say so.', next: 'noted' },
      noted: { speaker: 'ledger', text: 'Every ward: delivered. One letter left. Noted.' },
    },
  },
  {
    id: 'ch5-last-seal',
    chapter: 'ch5',
    location: 'spire-door',
    trigger: { type: 'enter' },
    requires: [{ type: 'objective', objective: 'ch5-deliveries' }],
    participants: ['orrin', 'tamsin', 'ledger'],
    start: 'alone',
    nodes: {
      alone: {
        speaker: 'narrator',
        text: 'The Spire door, alone, near midnight. Tamsin’s letter in Wren’s hands: four seals open, and the fifth, addressed to Orrin Vale.',
        choices: [
          { label: 'Open the last seal yourself.', next: 'press', effects: [{ type: 'flag', flag: 'peeked', value: true }] },
          { label: 'Knock.', next: 'knock' },
        ],
      },
      press: { speaker: 'narrator', text: 'Wren presses the Ring to the fifth seal. Nothing happens. The Ring shows the only message it can.', next: 'refused' },
      refused: { speaker: 'narrator', text: 'This seal is not addressed to you.', next: 'knew' },
      knew: {
        speaker: 'ledger',
        text: 'It never was. You knew that.',
        effects: [{ type: 'codex', page: 'noted-not-addressed' }],
        next: 'knock',
      },
      knock: { speaker: 'narrator', text: 'Wren knocks. The door opens at once, as if someone had been standing behind it for a long time.', next: 'orrin' },
      orrin: { speaker: 'orrin', text: 'Eleven years I made sure nothing in this city could surprise anyone.', next: 'merry' },
      merry: { speaker: 'wren', portrait: 'smile', text: 'Merry Midwinter, Glazier. This is for you.', next: 'gives' },
      gives: {
        speaker: 'narrator',
        text: 'She hands him the letter, and the small sealed box that sat beneath the fifth seal.',
        effects: [
          { type: 'take', item: 'sealed-die' },
          { type: 'codex', page: 'noted-not-addressed' },
        ],
        next: 'reads',
      },
      reads: {
        speaker: 'narrator',
        text: 'Orrin opens the last seal. He reads it by his own lamp, and the light on his face is the only part of it anyone else will ever see.',
        next: 'dice',
      },
      dice: {
        speaker: 'orrin',
        portrait: 'worried',
        text: '…She kept the dice.',
        effects: [{ type: 'objective', objective: 'ch5-last-seal' }],
        next: 'box',
      },
      box: { speaker: 'orrin', text: '…I don’t know what’s inside.', next: 'present' },
      present: { speaker: 'tamsin', portrait: 'smile', text: 'That’s what makes it a present, Orrin.', next: 'noted' },
      noted: {
        speaker: 'ledger',
        text: 'Tamsin Hask, in the snow, at the Spire door, for the first time in eleven years. Midwinter Square at dawn. Noted.',
      },
    },
  },
  {
    id: 'ch5-morning',
    chapter: 'ch5',
    location: 'midwinter-square',
    trigger: { type: 'enter' },
    requires: [{ type: 'objective', objective: 'ch5-last-seal' }],
    participants: ['orrin', 'tamsin', 'ledger'],
    start: 'dawn',
    nodes: {
      dawn: {
        speaker: 'narrator',
        text: 'Midwinter morning. The Square is full from wall to wall, and in the seat that was empty last night sits Orrin Vale, in a coat with no pockets, holding a sealed box.',
        next: 'guess',
      },
      guess: {
        speaker: 'tamsin',
        text: 'Before we open anything: everybody seals a guess of who gave to them. Right guesses score. So does a giver nobody guessed.',
        next: 'ledger',
      },
      ledger: {
        speaker: 'ledger',
        text: 'Then the ring unseals, one link at a time, around the tree. I will check each one. I have been looking forward to this for a year, and I only met you all a fortnight ago.',
        effects: [{ type: 'startSealedGame', game: 'giftRing', then: 'ch5-curtains' }],
      },
    },
  },
  {
    id: 'ch5-curtains',
    chapter: 'ch5',
    location: 'midwinter-square',
    trigger: { type: 'follow' },
    participants: ['orrin', 'tamsin', 'hesper', 'pell', 'ledger'],
    start: 'die',
    nodes: {
      die: {
        speaker: 'narrator',
        text: 'Orrin sets the old die, still in its sealed box, on the Well’s rim. He shakes it once, the first private roll in Vitrea in eleven years.',
        next: 'fair',
      },
      fair: {
        speaker: 'ledger',
        text: 'Rolled. Number: sealed. Fair: verified. That is all the Square needs to know, and all it is going to.',
        next: 'curtains',
      },
      curtains: {
        speaker: 'narrator',
        text: 'Orrin does not smash the glass. He does something smaller, and better: he climbs to the Spire’s window and hangs a curtain in it.',
        next: 'city',
      },
      city: {
        speaker: 'narrator',
        text: 'All over the city, curtains go up, with candles behind them. One window, then a street, then the whole of Vitrea glowing gold through cloth.',
        next: 'motto',
      },
      motto: {
        speaker: 'orrin',
        text: 'Carve it over the door. Instead of the Decree. Nothing peeked, everything proven.',
        next: 'pell',
      },
      pell: { speaker: 'pell', portrait: 'smile', text: 'I shall need a new job. I don’t suppose anyone needs a man with a magnifying glass who has stopped looking?', next: 'verifier' },
      verifier: {
        speaker: 'orrin',
        text: 'And the owl. The city will need someone to check what nobody can see. Ledger: Verifier of Vitrea, if he’ll have it.',
        next: 'last',
      },
      last: {
        speaker: 'ledger',
        text: 'Not noted.',
        effects: [{ type: 'completeChapter', chapter: 'ch5' }],
      },
    },
  },
];
