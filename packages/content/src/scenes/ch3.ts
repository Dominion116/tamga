import type { Scene } from '../types';

/**
 * Chapter III: The Millreach (story bible, Chapter 3). Nights six to five: Hesper's root cellar,
 * a glass granary emptied by a race nobody can win, the sealed nights, the petition, the Lantern
 * Vote, the third seal, and the Tallymen at the door.
 */
export const CH3_SCENES: readonly Scene[] = [
  {
    id: 'ch3-arrival',
    chapter: 'ch3',
    location: 'mill-green',
    trigger: { type: 'enter' },
    participants: ['ledger'],
    start: 'fields',
    nodes: {
      fields: {
        speaker: 'narrator',
        text: 'Night six. The Millreach: snowbound fields, windmills turning slowly, and a village green gone quiet under the cold.',
        next: 'granary',
      },
      granary: {
        speaker: 'narrator',
        text: 'Above the green stands the glass granary. It glitters in the moonlight, and it is nearly empty.',
        next: 'board',
      },
      board: {
        speaker: 'narrator',
        text: 'Beside it, a board: the remaining stock in chalk, rewritten every night by men in grey coats. The Tallymen.',
        next: 'marrow',
      },
      marrow: { speaker: 'wren', text: 'Marrow said Hesper Vale would hide the press. Where do we find her?', next: 'house' },
      house: {
        speaker: 'ledger',
        text: 'The farmhouse at the end of the lane. The Glazier’s mother. She has paid every tax on time for eleven years, and never once smiled at a Tallyman. Noted.',
      },
    },
  },
  {
    id: 'ch3-hesper',
    chapter: 'ch3',
    location: 'hesper-farmhouse',
    trigger: { type: 'talk', npc: 'hesper' },
    participants: ['hesper', 'ledger'],
    start: 'door',
    nodes: {
      door: { speaker: 'hesper', portrait: 'stern', text: 'Courier. At this hour, in this snow, with a crate that size. You must be Tamsin’s.', next: 'tamsin' },
      tamsin: { speaker: 'wren', text: 'She was taken on the eleventh night. Captain Marrow said you’d hide this.', next: 'cellar' },
      cellar: {
        speaker: 'hesper',
        text: 'Root cellar. Under the turnips. The Tallymen count my turnips every week, and they have never once moved one.',
        effects: [
          { type: 'take', item: 'press-crate' },
          { type: 'objective', objective: 'ch3-hide-press' },
        ],
        next: 'tired',
      },
      tired: { speaker: 'narrator', text: 'Hesper is kind, and sharp, and very tired. Her kitchen smells of oat cakes made with half the oats.', next: 'harvest' },
      harvest: {
        speaker: 'hesper',
        portrait: 'worried',
        text: 'The harvest failed. The whole village has to reach spring on that one granary. Every night each house takes its share, in full view, and every night the share gets bigger.',
        next: 'why',
      },
      why: { speaker: 'wren', text: 'Why bigger, if there’s less?', next: 'race' },
      race: {
        speaker: 'hesper',
        text: 'Because everyone can see the board. When it drops, they grab before the others do, and it drops faster. And the Assessor’s men buy next year’s harvest cheap, because the board tells them exactly when we’ll panic.',
        next: 'son',
      },
      son: {
        speaker: 'hesper',
        portrait: 'stern',
        text: 'My son made every window in this valley glass so no one could ever be cheated again. And here we are, cheated, in full view.',
        next: 'cards',
      },
      cards: {
        speaker: 'hesper',
        portrait: 'smile',
        text: 'Here. My winter recipes. One sack can be made to last three nights, if nobody is racing you for the second.',
        effects: [{ type: 'give', item: 'recipe-cards' }],
        next: 'noted',
      },
      noted: { speaker: 'ledger', text: 'The granary. The Moon Well under the old mill wheel. Both on the map now. Noted.' },
    },
  },
  {
    id: 'ch3-granary',
    chapter: 'ch3',
    location: 'glass-granary',
    trigger: { type: 'talk', npc: 'hesper' },
    requires: [{ type: 'objective', objective: 'ch3-hide-press' }],
    participants: ['hesper', 'ledger'],
    start: 'crowd',
    nodes: {
      crowd: {
        speaker: 'narrator',
        text: 'Dusk at the granary. The households queue with sacks, every eye on the Tallymen’s board. A boy runs to fetch his father before the number drops again.',
        next: 'idea',
      },
      idea: { speaker: 'wren', text: 'What if nobody could see the board? What if every house sealed its take, and the granary only said whether there was enough?', next: 'hesper' },
      hesper: {
        speaker: 'hesper',
        portrait: 'worried',
        text: 'Then there’d be nothing to race. Only each other to trust. That’s a harder thing to ask of hungry people.',
        next: 'seal',
      },
      seal: {
        speaker: 'ledger',
        text: 'Seal the stock, seal the takes. The Moon Well regrows it by a sealed amount each night. Each morning the bell says only survived, and a rough band: plenty, low or critical.',
        effects: [{ type: 'codex', page: 'noted-sealed-commons' }],
        next: 'talk',
      },
      talk: {
        speaker: 'hesper',
        text: 'Then talk to them first. They’ll take what they take, sealed or not, but they listen to a courier. Everyone does.',
        next: 'who',
      },
      who: {
        speaker: 'narrator',
        text: 'Who will Wren talk round before the first night?',
        choices: [
          {
            label: 'The Tollers, who hoard',
            next: 'tollers',
            requires: { type: 'flag', flag: 'granary-tollers', value: false },
            effects: [{ type: 'flag', flag: 'granary-tollers', value: true }],
          },
          {
            label: 'The Fenns, eleven mouths',
            next: 'fenn',
            requires: { type: 'flag', flag: 'granary-fenn', value: false },
            effects: [{ type: 'flag', flag: 'granary-fenn', value: true }],
          },
          {
            label: 'Widow Ames, who watches everyone',
            next: 'ames',
            requires: { type: 'flag', flag: 'granary-ames', value: false },
            effects: [{ type: 'flag', flag: 'granary-ames', value: true }],
          },
          { label: 'Enough talk. Seal the granary.', next: 'begin' },
        ],
      },
      tollers: {
        speaker: 'narrator',
        text: 'Old Toller keeps a cellar of his own. “If nobody can see what I take, nobody can see what I don’t,” Wren tells him. He grunts, and does not say no.',
        next: 'who',
      },
      fenn: {
        speaker: 'narrator',
        text: 'Bet Fenn has eleven children and a very good memory. Wren promises her nobody will race her to the bottom of the sack. She promises to take only what the children need.',
        next: 'who',
      },
      ames: {
        speaker: 'narrator',
        text: 'Widow Ames has watched the board every night for a month. Wren asks her to watch her neighbours instead, and tell them she trusts them. She laughs, and agrees to try.',
        next: 'who',
      },
      begin: {
        speaker: 'hesper',
        text: 'Five nights to the thaw. Take what your house needs, courier, and not a sack more.',
        effects: [{ type: 'startSealedGame', game: 'granary', then: 'ch3-granary-dawn' }],
      },
    },
  },
  {
    id: 'ch3-granary-dawn',
    chapter: 'ch3',
    location: 'glass-granary',
    trigger: { type: 'follow' },
    participants: ['hesper', 'ledger'],
    start: 'bell',
    nodes: {
      bell: { speaker: 'narrator', text: 'The fifth morning bell rings over the Millreach: survived. Somewhere a Tallyman throws down his chalk.', next: 'agents' },
      agents: {
        speaker: 'narrator',
        text: 'The Assessor’s agents leave the green with their purses full and their contracts unsigned. There was no panic to buy.',
        effects: [{ type: 'codex', page: 'noted-bands' }],
        next: 'hesper',
      },
      hesper: {
        speaker: 'hesper',
        portrait: 'smile',
        text: 'Nobody knew what anybody took. So everybody took a little less. I’d not have believed it.',
        next: 'petition',
      },
      petition: {
        speaker: 'hesper',
        text: 'Now. Tamsin left a petition with that press: repeal the Decree. It goes to the Spire only if the Millreach votes for it. Carry it round the houses, courier.',
        effects: [{ type: 'give', item: 'petition' }],
        next: 'noted',
      },
      noted: { speaker: 'ledger', text: 'The Meeting Barn, then. Every household. Noted.' },
    },
  },
  {
    id: 'ch3-petition',
    chapter: 'ch3',
    location: 'mill-green',
    trigger: { type: 'talk', npc: 'pell' },
    requires: [{ type: 'objective', objective: 'ch3-granary-nights' }],
    participants: ['pell', 'ledger'],
    start: 'rounds',
    nodes: {
      rounds: {
        speaker: 'narrator',
        text: 'Door to door through the snow, the petition under Wren’s coat. Every household reads it. Every household asks the same question: who else is signing?',
        next: 'pell',
      },
      pell: {
        speaker: 'pell',
        portrait: 'worried',
        text: 'Ah. Courier. The Tallymen asked me to remind you: any vote in the Millreach is taken at the barn door, by show of hands, with names written down. For clarity.',
        next: 'wren',
      },
      wren: { speaker: 'wren', text: 'With the Assessor’s men writing down every name. Who’d vote against the Decree with Silas Crane reading the list?', next: 'pellsays' },
      pellsays: {
        speaker: 'pell',
        text: 'Well. Nobody, I suppose. That’s rather the… hm. That’s rather the trouble with it, isn’t it?',
        next: 'lanterns',
      },
      lanterns: {
        speaker: 'wren',
        text: 'Then everyone gets a lantern. Lit for yes, shut for no, sealed so nobody can see which. And only the count is opened.',
        effects: [
          { type: 'give', item: 'ballot-lantern' },
          { type: 'objective', objective: 'ch3-petition' },
        ],
        next: 'rules',
      },
      rules: {
        speaker: 'pell',
        text: 'The Decree says every count must be visible. It says nothing about every ballot. I checked. Twice. With the glass.',
        next: 'noted',
      },
      noted: { speaker: 'ledger', text: 'Inspector Pell, reading the rules more closely than their author. Noted, warmly.' },
    },
  },
  {
    id: 'ch3-vote',
    chapter: 'ch3',
    location: 'meeting-barn',
    trigger: { type: 'talk', npc: 'hesper' },
    requires: [{ type: 'objective', objective: 'ch3-petition' }],
    participants: ['hesper', 'marrow', 'ledger'],
    start: 'barn',
    nodes: {
      barn: {
        speaker: 'narrator',
        text: 'The Meeting Barn, packed to the rafters. Captain Marrow has come upriver to stand at the back. Two Tallymen wait at the door with a slate, and nothing to write on it.',
        next: 'marrow',
      },
      marrow: { speaker: 'marrow', portrait: 'smile', text: 'I wasn’t going to miss this. Half the harbour’s money is in Millreach grain.', next: 'hesper' },
      hesper: {
        speaker: 'hesper',
        text: 'Seven of us and the courier. Each takes a lantern behind the screen, lights it or doesn’t, and seals it. Then the box adds them up, and the bell says how many.',
        next: 'ledger',
      },
      ledger: {
        speaker: 'ledger',
        text: 'Five yes lanterns carry it. I will check the count. I will not see a single ballot. I have never looked forward to anything so much.',
        effects: [{ type: 'startSealedGame', game: 'lanternVote', then: 'ch3-count' }],
      },
    },
  },
  {
    id: 'ch3-count',
    chapter: 'ch3',
    location: 'meeting-barn',
    trigger: { type: 'follow' },
    participants: ['hesper', 'marrow', 'ledger'],
    leaves: ['hesper', 'marrow'],
    start: 'count',
    nodes: {
      count: {
        speaker: 'narrator',
        text: 'The count is chalked on the barn door. The petition passes. The barn goes up in a roar, and the Tallymen look at their empty slate.',
        effects: [{ type: 'codex', page: 'noted-secret-ballot' }],
        next: 'ask',
      },
      ask: { speaker: 'wren', text: 'Hesper. How did you vote?', next: 'lovely' },
      lovely: { speaker: 'hesper', portrait: 'smile', text: 'Isn’t it lovely that you’ll never know?', next: 'dontask' },
      dontask: { speaker: 'narrator', text: 'For the first time in her life, Wren doesn’t ask again.', next: 'seal' },
      seal: {
        speaker: 'hesper',
        text: 'Your letter. Give it here. Tamsin and I were girls together, before she was clever and I was a farmer.',
        next: 'opens',
      },
      opens: { speaker: 'narrator', text: 'Hesper presses her thumb to the third seal. It softens, and opens for Wren alone.', next: 'reads' },
      reads: {
        speaker: 'wren',
        portrait: 'worried',
        text: 'She taught him. The palm, the switch, the false count. Tamsin taught Silas Crane to cheat, because it amused her.',
        next: 'shaken',
      },
      shaken: { speaker: 'ledger', text: 'Noted.', next: 'wrong' },
      wrong: { speaker: 'ledger', text: '…Also: people are allowed to have been wrong.', next: 'night' },
      night: {
        speaker: 'narrator',
        text: 'That night the Tallymen come back with wardens. They take Hesper Vale and Captain Marrow for obstructing clarity, and the petition from Wren’s coat.',
        effects: [
          { type: 'take', item: 'petition' },
          { type: 'camera', cue: 'shake' },
        ],
        next: 'message',
      },
      message: {
        speaker: 'narrator',
        text: 'In the morning, a note, in a beautiful hand, pinned to the barn door over the count: “Bring the press to the Spire, courier, or they stay.”',
        next: 'end',
      },
      end: {
        speaker: 'ledger',
        text: 'The Spire, then. Through the dry Moon Well under its foundations. Tamsin found it years ago. Noted. Underlined twice.',
        effects: [{ type: 'completeChapter', chapter: 'ch3' }],
      },
    },
  },
];
