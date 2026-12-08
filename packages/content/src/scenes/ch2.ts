import type { Scene } from '../types';

/**
 * Chapter II: Brinehook Docks (story bible, Chapter 2). Nights eight to seven: Tamsin's press in
 * Captain Marrow's hold, the window Silas reads through, a coin that rings wrong, the three
 * Tidegates, Grell's refusal, and the second seal.
 */
export const CH2_SCENES: readonly Scene[] = [
  {
    id: 'ch2-arrival',
    chapter: 'ch2',
    location: 'quayside',
    trigger: { type: 'enter' },
    participants: ['ledger'],
    start: 'fog',
    nodes: {
      fog: {
        speaker: 'narrator',
        text: 'Night eight. Brinehook Docks: fog, rope, gulls, and ships sitting idle with their holds full of glass crates nobody will buy.',
        next: 'wall',
      },
      wall: {
        speaker: 'narrator',
        text: 'Along the Customs House runs a wall of glass, and on it every manifest in the harbour, posted for anyone to read.',
        next: 'where',
      },
      where: { speaker: 'wren', text: 'Ossery said the press is in a crate. Which crate, in all this?', next: 'marrow' },
      marrow: {
        speaker: 'ledger',
        text: 'One ship has not unloaded in a year. The Marrow. Her captain’s crew has not been paid in as long. Noted, and noted.',
      },
    },
  },
  {
    id: 'ch2-the-window',
    chapter: 'ch2',
    location: 'the-marrow',
    trigger: { type: 'talk', npc: 'marrow' },
    participants: ['marrow', 'ledger'],
    start: 'who',
    nodes: {
      who: { speaker: 'marrow', portrait: 'stern', text: 'If you’re buying, you’re late. If you’re the Bureau, you’re early.', next: 'tamsin' },
      tamsin: { speaker: 'wren', text: 'I’m from Hask & Daughter. Tamsin sent something here, a long time ago.', next: 'hold' },
      hold: {
        speaker: 'marrow',
        portrait: 'worried',
        text: '…Down in the hold. Third crate from the bow. I’ve slept on top of it for a year so nobody would ask.',
        next: 'press',
      },
      press: {
        speaker: 'narrator',
        text: 'Under sacking and salt: Tamsin’s tamga press, taken apart into pieces small enough to hide in a crate of anything.',
        effects: [
          { type: 'give', item: 'press-crate' },
          { type: 'objective', objective: 'ch2-find-press' },
        ],
        next: 'dying',
      },
      dying: { speaker: 'wren', text: 'Why is nobody buying? The docks were the busiest place in the city.', next: 'window' },
      window: {
        speaker: 'marrow',
        text: 'We post our manifest at dawn, as the Decree says. By the time we dock, somebody has already bought every buyer in the city, cheap, because he read our manifest an hour before anyone else.',
        next: 'who-reads',
      },
      'who-reads': {
        speaker: 'marrow',
        portrait: 'stern',
        text: 'The Assessor’s office reads them first. Charming man. Always so helpful. Offers to buy a captain’s troubles at a tenth of what they’re worth.',
        next: 'times',
      },
      times: {
        speaker: 'ledger',
        text: 'I have the time of every one of his purchases. They are always an hour early. Noted.',
        effects: [{ type: 'codex', page: 'noted-the-window' }],
        next: 'out',
      },
      out: {
        speaker: 'marrow',
        text: 'If you mean to take that press out of my harbour, you go through the Customs House. Ask on the quay how the gates work. Quietly.',
      },
    },
  },
  {
    id: 'ch2-silas-offer',
    chapter: 'ch2',
    location: 'quayside',
    trigger: { type: 'talk', npc: 'silas' },
    requires: [{ type: 'objective', objective: 'ch2-find-press' }],
    participants: ['silas', 'ledger'],
    leaves: ['silas'],
    start: 'hello',
    nodes: {
      hello: {
        speaker: 'silas',
        portrait: 'smile',
        text: 'The little courier! Far from home, and carrying something heavy. Let me guess: the Marrow’s troubles.',
        next: 'gates',
      },
      gates: {
        speaker: 'silas',
        text: 'Three Tidegates between you and the river. At each one, Customs Master Grell opens the crate, or waves it on, or takes a little something for his trouble. Every crate. Every time.',
        next: 'offer',
      },
      offer: {
        speaker: 'silas',
        portrait: 'smile',
        text: 'Or you could sell me the crate, unopened. A fair price. A tenth of a fair price, but still a price.',
        choices: [
          { label: 'It’s not for sale.', next: 'no' },
          { label: 'How did you know what I carry?', next: 'know' },
        ],
      },
      no: { speaker: 'silas', text: 'Everything is for sale, eventually. I simply like to be early.', next: 'noted' },
      know: { speaker: 'silas', portrait: 'smile', text: 'I read, my dear. Everything posted in this city, I read first. It is my job.', next: 'noted' },
      noted: {
        speaker: 'ledger',
        text: 'Assessor Crane. Present at the quay, one hour before the courier. As usual. Noted.',
        effects: [{ type: 'objective', objective: 'ch2-tidegate-rules' }],
      },
    },
  },
  {
    id: 'ch2-wrong-coin',
    chapter: 'ch2',
    location: 'fish-market',
    trigger: { type: 'enter' },
    participants: ['ledger'],
    start: 'stalls',
    nodes: {
      stalls: {
        speaker: 'narrator',
        text: 'The Fish Market is half shut. A fishwife pays Wren for carrying a basket, and drops a coin into her palm.',
        next: 'ring',
      },
      ring: { speaker: 'narrator', text: 'Wren taps it on the rail out of habit. It rings like a spoon.', effects: [{ type: 'give', item: 'wrong-coin' }], next: 'fake' },
      fake: { speaker: 'wren', portrait: 'worried', text: 'This is a fake. Somebody is still passing fakes, after all these years?', next: 'old' },
      old: {
        speaker: 'ledger',
        text: 'Struck twenty-five winters ago, by a very good hand. Keep it. Unlike your Wax, it can be counted by anyone, and it does not add up.',
        effects: [{ type: 'codex', page: 'noted-sealed-purse' }],
      },
    },
  },
  {
    id: 'ch2-gates',
    chapter: 'ch2',
    location: 'customs-house',
    trigger: { type: 'talk', npc: 'grell' },
    requires: [{ type: 'objective', objective: 'ch2-find-press' }],
    participants: ['grell', 'ledger'],
    start: 'declare',
    nodes: {
      declare: { speaker: 'grell', portrait: 'stern', text: 'Declare it, or don’t bring it. What’ve you got?', next: 'crates' },
      crates: { speaker: 'wren', text: 'Three crates. Sealed.', next: 'sealed' },
      sealed: {
        speaker: 'grell',
        portrait: 'worried',
        text: 'Sealed. Hah. I open crates, girl. Eleven years. Nothing gets past my gates I haven’t looked at.',
        next: 'ledger',
      },
      ledger: {
        speaker: 'ledger',
        text: 'Customs Master, a sealed crate can be asked one question: does it match its declaration? It will answer honestly. That is all it will answer.',
        effects: [{ type: 'codex', page: 'noted-honesty-bit' }],
        next: 'rules',
      },
      rules: {
        speaker: 'grell',
        text: 'One question. Fine. At each gate I wave you on, take a toll, or ask it. Catch a liar and the crate is mine, with a fine. Ask an honest crate and I pay for wasting your time.',
        next: 'ears',
      },
      ears: { speaker: 'ledger', text: 'He twitches his ear when he means to inspect. Mostly. I have watched him for eleven years.', next: 'go' },
      go: {
        speaker: 'grell',
        portrait: 'stern',
        text: 'First gate. Pack it, write it on the slate, and we’ll see.',
        effects: [{ type: 'startSealedGame', game: 'tidegate', then: 'ch2-final-gate' }],
      },
    },
  },
  {
    id: 'ch2-final-gate',
    chapter: 'ch2',
    location: 'customs-house',
    trigger: { type: 'follow' },
    participants: ['grell', 'silas', 'ledger'],
    start: 'through',
    nodes: {
      through: {
        speaker: 'narrator',
        text: 'The last crate is through the third gate when a carriage stops on the bridge. Silas Crane steps down, and smiles at the crates.',
        next: 'smash',
      },
      smash: { speaker: 'silas', portrait: 'smile', text: 'Customs Master. Be a dear and smash those open. I should like to see inside.', next: 'grell' },
      grell: {
        speaker: 'grell',
        portrait: 'stern',
        text: 'No. I asked my questions and the seals answered them, fair to both sides, first time in eleven years. My gate. My call.',
        next: 'remember',
      },
      remember: { speaker: 'silas', text: 'Of course. Your gate. I shall remember that.', effects: [{ type: 'objective', objective: 'ch2-grell' }], next: 'leaves' },
      leaves: {
        speaker: 'narrator',
        text: 'The carriage turns and goes back up the hill. Grell watches it out of sight, and for once his ear does not twitch at all.',
        next: 'noted',
      },
      noted: { speaker: 'ledger', text: 'Assessor Crane: refused. First time on record. Noted. Underlined.' },
    },
  },
  {
    id: 'ch2-second-seal',
    chapter: 'ch2',
    location: 'the-marrow',
    trigger: { type: 'talk', npc: 'marrow' },
    requires: [{ type: 'objective', objective: 'ch2-grell' }],
    participants: ['marrow', 'ledger'],
    start: 'done',
    nodes: {
      done: { speaker: 'marrow', portrait: 'smile', text: 'Through three gates, and Grell standing up to the Assessor. I’d not have paid to see it, and I’d have been wrong.', next: 'letter' },
      letter: { speaker: 'marrow', text: 'Tamsin’s letter. Give it here. She sealed one of those for me, a long time ago.', next: 'opens' },
      opens: {
        speaker: 'narrator',
        text: 'Marrow presses an old ship’s seal against the second wax. It softens, and opens for Wren alone.',
        next: 'coins',
      },
      coins: {
        speaker: 'wren',
        portrait: 'worried',
        text: 'She says the coins were fake before they ever reached the bank. Someone in the mint could see which were good, and chose who was left holding which.',
        next: 'river',
      },
      river: {
        speaker: 'marrow',
        text: 'Then you know more than the whole harbour. The press can’t stay here. Take it upriver to the Millreach. Hesper Vale will hide it, and they need votes there besides.',
        next: 'walk',
      },
      walk: {
        speaker: 'ledger',
        text: 'The Millreach. One night by barge. Noted.',
        effects: [{ type: 'completeChapter', chapter: 'ch2' }],
      },
    },
  },
];
