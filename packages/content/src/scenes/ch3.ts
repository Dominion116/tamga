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
        text: 'Six nights until Midwinter. The Millreach is a small farming village, deep in snow. The harvest failed this year, and people are hungry.',
        next: 'granary',
      },
      granary: {
        speaker: 'narrator',
        text: 'The whole village shares one food store. Its walls are glass, so everyone can see that it is almost empty.',
        next: 'board',
      },
      board: {
        speaker: 'narrator',
        text: 'Every night, Bureau clerks write the exact amount of food left on a big board outside.',
        next: 'marrow',
      },
      marrow: { speaker: 'wren', text: 'Captain Marrow said Hesper Vale will hide the machine. Where does she live?', next: 'house' },
      house: {
        speaker: 'ledger',
        text: 'In the farmhouse at the end of the lane. She is the Governor’s mother, but she does not agree with his law.',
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
      door: { speaker: 'hesper', portrait: 'stern', text: 'A courier, in this weather, with a crate that big? You must be Tamsin’s girl. Come in.', next: 'tamsin' },
      tamsin: { speaker: 'wren', text: 'They arrested her. Captain Marrow said you could hide this.', next: 'cellar' },
      cellar: {
        speaker: 'hesper',
        text: 'Put it in the cellar, under the turnips. The clerks count my turnips every week, but they never move one.',
        effects: [
          { type: 'take', item: 'press-crate' },
          { type: 'objective', objective: 'ch3-hide-press' },
        ],
        next: 'tired',
      },
      tired: { speaker: 'narrator', text: 'Hesper is kind, but she looks tired. She has been giving half of her food to her neighbours.', next: 'harvest' },
      harvest: {
        speaker: 'hesper',
        portrait: 'worried',
        text: 'We have to share one food store until spring. Every night each family takes some, and every night they take more.',
        next: 'why',
      },
      why: { speaker: 'wren', text: 'Why would they take more when there’s less left?', next: 'race' },
      race: {
        speaker: 'hesper',
        text: 'Because they can all see the board. When the number drops, people panic and grab food before their neighbours do. So it drops even faster.',
        next: 'son',
      },
      son: {
        speaker: 'hesper',
        portrait: 'stern',
        text: 'Silas Crane watches the board too. When we panic, he buys next year’s harvest for almost nothing. My son’s law was meant to protect us. Now we’re starving.',
        next: 'cards',
      },
      cards: {
        speaker: 'hesper',
        portrait: 'smile',
        text: 'Here, take my winter recipes. There’s enough food for everyone, if people stop panicking.',
        effects: [{ type: 'give', item: 'recipe-cards' }],
        next: 'noted',
      },
      noted: { speaker: 'ledger', text: 'Then we must stop the panic. Meet Hesper at the Glass Granary. That is the food store.' },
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
        text: 'It’s evening. Families queue with empty sacks, and they all stare at the number on the board.',
        next: 'idea',
      },
      idea: { speaker: 'wren', text: 'What if nobody could see the number? Each family takes food privately, and in the morning we only hear whether there was enough.', next: 'hesper' },
      hesper: {
        speaker: 'hesper',
        portrait: 'worried',
        text: 'Then nobody would know when to panic. But we’d have to trust each other. That isn’t easy when you’re hungry.',
        next: 'seal',
      },
      seal: {
        speaker: 'ledger',
        text: 'It can work. We seal the food store, and what each family takes. Each morning a bell tells us if there was enough, and if the store is at plenty, low or critical.',
        effects: [{ type: 'codex', page: 'noted-sealed-commons' }],
        next: 'talk',
      },
      talk: {
        speaker: 'hesper',
        text: 'Talk to some of the families before we start. If they trust you, they’ll take less, and the food will last longer.',
        next: 'who',
      },
      who: {
        speaker: 'narrator',
        text: 'Who will you talk to? You can talk to all three families before you begin.',
        choices: [
          {
            label: 'The Tollers, who take too much',
            next: 'tollers',
            requires: { type: 'flag', flag: 'granary-tollers', value: false },
            effects: [{ type: 'flag', flag: 'granary-tollers', value: true }],
          },
          {
            label: 'The Fenns, who have eleven children',
            next: 'fenn',
            requires: { type: 'flag', flag: 'granary-fenn', value: false },
            effects: [{ type: 'flag', flag: 'granary-fenn', value: true }],
          },
          {
            label: 'Widow Ames, who trusts nobody',
            next: 'ames',
            requires: { type: 'flag', flag: 'granary-ames', value: false },
            effects: [{ type: 'flag', flag: 'granary-ames', value: true }],
          },
          { label: 'I’m ready. Start the first night.', next: 'begin' },
        ],
      },
      tollers: {
        speaker: 'narrator',
        text: 'Old Toller always takes too much, because he thinks everyone else does. Wren explains that nobody is competing any more. He agrees to take less.',
        next: 'who',
      },
      fenn: {
        speaker: 'narrator',
        text: 'Bet Fenn has eleven children, and she grabs food early because she’s scared. Wren promises that nobody is racing her now. She agrees to take only what they need.',
        next: 'who',
      },
      ames: {
        speaker: 'narrator',
        text: 'Widow Ames watches her neighbours all day. Wren asks her to trust them for five nights instead. She laughs, but she agrees to try.',
        next: 'who',
      },
      begin: {
        speaker: 'hesper',
        text: 'The food must last five nights. Your own home needs two sacks a night. Take enough to eat, and leave enough for everyone else.',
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
      bell: { speaker: 'narrator', text: 'The bell rings on the fifth morning. Everyone survived.', next: 'agents' },
      agents: {
        speaker: 'narrator',
        text: 'Silas’s buyers leave the village with nothing. Nobody panicked, so nobody sold their harvest cheaply.',
        effects: [{ type: 'codex', page: 'noted-bands' }],
        next: 'hesper',
      },
      hesper: {
        speaker: 'hesper',
        portrait: 'smile',
        text: 'Nobody could see what the others took, so nobody was afraid. And everybody took a little less. I’m amazed.',
        next: 'petition',
      },
      petition: {
        speaker: 'hesper',
        text: 'Now we can do something bigger. This is a petition, a request to end the Glass Law. If the village votes for it, it goes to my son.',
        effects: [{ type: 'give', item: 'petition' }],
        next: 'noted',
      },
      noted: { speaker: 'ledger', text: 'Then we need a vote. First, find out what the villagers think. Start on Mill Green.' },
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
        text: 'Wren takes the petition to every house. Most people like it, but they all ask the same worried question: “Who will see how I vote?”',
        next: 'pell',
      },
      pell: {
        speaker: 'pell',
        portrait: 'worried',
        text: 'Hello again, Wren. I have to remind you of the rules. People must vote by raising their hands, and the clerks write down every name.',
        next: 'wren',
      },
      wren: { speaker: 'wren', text: 'And then Silas Crane reads the list. Who would dare to vote against the law?', next: 'pellsays' },
      pellsays: {
        speaker: 'pell',
        text: 'Nobody, I suppose. Hm. Then it isn’t really a free vote, is it?',
        next: 'lanterns',
      },
      lanterns: {
        speaker: 'wren',
        text: 'So we’ll vote in secret. Everyone gets a small lantern: lit means yes, unlit means no. We seal them all, and we only reveal the total.',
        effects: [
          { type: 'give', item: 'ballot-lantern' },
          { type: 'objective', objective: 'ch3-petition' },
        ],
        next: 'rules',
      },
      rules: {
        speaker: 'pell',
        text: 'Let me check. The law says the result must be public. It doesn’t say each person’s vote must be. So yes, that’s allowed!',
        next: 'noted',
      },
      noted: { speaker: 'ledger', text: 'Inspector Pell is starting to think for himself. Noted. Hesper is waiting for us at the Meeting Barn.' },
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
        text: 'The whole village is at the Meeting Barn. Captain Marrow has come from the docks to vote too. Two Bureau clerks stand at the door, ready to write down names.',
        next: 'marrow',
      },
      marrow: { speaker: 'marrow', portrait: 'smile', text: 'I wouldn’t miss this. If the law ends, my ship can trade again.', next: 'hesper' },
      hesper: {
        speaker: 'hesper',
        text: 'There are eight voters, and you’re one of them. Each person votes in private and seals it. Then we add up the votes without opening any of them.',
        next: 'ledger',
      },
      ledger: {
        speaker: 'ledger',
        text: 'The petition needs five yes votes. I will check that the total is correct, but even I will never see how anyone voted.',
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
        text: 'The result goes up on the barn door: the petition has passed! Everyone cheers. The clerks have no names to write down.',
        effects: [{ type: 'codex', page: 'noted-secret-ballot' }],
        next: 'ask',
      },
      ask: { speaker: 'wren', text: 'Hesper, how did you vote?', next: 'lovely' },
      lovely: { speaker: 'hesper', portrait: 'smile', text: 'I’m not telling you. Isn’t it wonderful that I don’t have to?', next: 'dontask' },
      dontask: { speaker: 'narrator', text: 'Wren laughs. She grew up in a city without secrets. This one feels good.', next: 'seal' },
      seal: {
        speaker: 'hesper',
        text: 'Now give me Tamsin’s letter. She and I grew up together, and she trusted me with the third seal.',
        next: 'opens',
      },
      opens: { speaker: 'narrator', text: 'Hesper opens the third seal. Wren reads it, and her smile fades.', next: 'reads' },
      reads: {
        speaker: 'wren',
        portrait: 'worried',
        text: 'The man who passed the fake coins was Silas Crane. And it was Tamsin who taught him how to cheat.',
        next: 'shaken',
      },
      shaken: { speaker: 'ledger', text: 'You are upset.', next: 'wrong' },
      wrong: { speaker: 'ledger', text: 'I have kept records for twenty years, so I know this: good people make mistakes. What matters is what they do next.', next: 'night' },
      night: {
        speaker: 'narrator',
        text: 'That night, the Bureau strikes back. Officers arrest Hesper and Captain Marrow, and they take the petition.',
        effects: [
          { type: 'take', item: 'petition' },
          { type: 'camera', cue: 'shake' },
        ],
        next: 'message',
      },
      message: {
        speaker: 'narrator',
        text: 'In the morning, there is a note from Silas on the barn door: “Bring me the seal machine, or your friends stay in prison.”',
        next: 'end',
      },
      end: {
        speaker: 'ledger',
        text: 'They are in the Glass Spire, the Bureau’s tower, and so is Tamsin. She once found a secret way in, through a dry well. We are going to rescue them.',
        effects: [{ type: 'completeChapter', chapter: 'ch3' }],
      },
    },
  },
];
