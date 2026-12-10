import type { Scene } from '../types';

/**
 * Chapter IV: The Glass Spire (story bible, Chapter 4). Nights four to two: in through the dry Moon
 * Well, across the Archive Floors under the wardens' lanterns, the prisoners freed, and the
 * Appraisal in the Clear Room, where Silas cannot see his own card and Ledger opens his archive.
 */
export const CH4_SCENES: readonly Scene[] = [
  {
    id: 'ch4-dry-well',
    chapter: 'ch4',
    location: 'spire-moon-well',
    trigger: { type: 'enter' },
    participants: ['ledger'],
    start: 'refuse',
    nodes: {
      refuse: {
        speaker: 'narrator',
        text: 'Four nights until Midwinter. Wren tears up Silas’s note. She won’t give him the machine. She’s going to free her friends instead.',
        next: 'well',
      },
      well: {
        speaker: 'narrator',
        text: 'Under the Glass Spire there is an old, dry well. A ladder leads up into the tower.',
        next: 'tamsin',
      },
      tamsin: { speaker: 'wren', text: 'So this is Tamsin’s secret way in. Why did she keep coming here?', next: 'count' },
      count: {
        speaker: 'ledger',
        text: 'To see the Governor. She climbed it thirty-one times in eleven years, but she never found the courage to knock on his door.',
        next: 'glow',
      },
      glow: {
        speaker: 'narrator',
        text: 'Wren climbs out into a tower made entirely of glass. The guards can see through every floor and every wall.',
        effects: [{ type: 'objective', objective: 'ch4-enter-spire' }],
        next: 'noted',
      },
      noted: { speaker: 'ledger', text: 'Our friends are in the prison on the ninth floor. First we go through the lobby. Then we must cross the Archive Floors without being caught.' },
    },
  },
  {
    id: 'ch4-lobby',
    chapter: 'ch4',
    location: 'lobby-of-clarity',
    trigger: { type: 'talk', npc: 'pell' },
    participants: ['pell', 'ledger'],
    start: 'posters',
    nodes: {
      posters: {
        speaker: 'narrator',
        text: 'The lobby walls are covered with posters of Wren. They say “WANTED” and “Last seen at”, and then there is an empty space. The ring is hiding where she is.',
        next: 'pell',
      },
      pell: {
        speaker: 'pell',
        portrait: 'worried',
        text: 'Stop! I mean, if you were the wanted courier, I would have to say stop.',
        next: 'wren',
      },
      wren: { speaker: 'wren', text: 'Are you going to arrest me?', next: 'pellsays' },
      pellsays: {
        speaker: 'pell',
        text: 'I should. But I’ve seen what you did for the market and the village. I’m not sure the law is right any more.',
        next: 'lantern',
      },
      lantern: {
        speaker: 'pell',
        portrait: 'stern',
        text: 'The guards upstairs carry lanterns like this one. A lantern turns warm when you’re close, but it can’t show them exactly where you are. Good luck.',
        effects: [{ type: 'give', item: 'bureau-lantern' }],
        next: 'noted',
      },
      noted: {
        speaker: 'ledger',
        text: 'He has put his spare lantern on the floor and turned his back. That is his way of helping. Take it.',
        effects: [{ type: 'codex', page: 'noted-sealed-position' }],
      },
    },
  },
  {
    id: 'ch4-archive',
    chapter: 'ch4',
    location: 'archive-floors',
    trigger: { type: 'enter' },
    requires: [{ type: 'objective', objective: 'ch4-enter-spire' }],
    participants: ['ledger'],
    start: 'floors',
    nodes: {
      floors: {
        speaker: 'narrator',
        text: 'The Archive Floors: three levels of glass shelves, with guards walking around them. They follow the same paths again and again.',
        next: 'see',
      },
      see: { speaker: 'wren', text: 'Everything here is glass. They’ll see me straight away.', next: 'except' },
      except: {
        speaker: 'ledger',
        text: 'Not if your position is sealed. You can see the guards, but they cannot see you. Watch their paths. If you end up right next to one, you will be caught.',
        next: 'go',
      },
      go: {
        speaker: 'ledger',
        text: 'Reach the stairs in the top right corner of each floor. There are three floors. If you are caught, you go back down one floor.',
        effects: [{ type: 'startSealedGame', game: 'lanternfall', then: 'ch4-pell-passes' }],
      },
    },
  },
  {
    id: 'ch4-pell-passes',
    chapter: 'ch4',
    location: 'archive-floors',
    trigger: { type: 'follow' },
    participants: ['pell', 'ledger'],
    start: 'top',
    nodes: {
      top: {
        speaker: 'narrator',
        text: 'At the top of the last stairs, Inspector Pell is standing guard alone. He looks straight at Wren.',
        next: 'pell',
      },
      pell: {
        speaker: 'pell',
        text: 'I didn’t see anyone. And nobody can prove that I did.',
        next: 'wren',
      },
      wren: { speaker: 'wren', portrait: 'smile', text: 'Thank you, Inspector.', next: 'keys' },
      keys: {
        speaker: 'narrator',
        text: 'Pell puts the prison keys on the desk, then looks up at the ceiling. Wren takes the keys.',
        effects: [{ type: 'give', item: 'cell-keys' }],
        next: 'noted',
      },
      noted: { speaker: 'ledger', text: 'The inspector has chosen a side, and it is ours. Now, to the prison.' },
    },
  },
  {
    id: 'ch4-prisoners',
    chapter: 'ch4',
    location: 'prison-gallery',
    trigger: { type: 'talk', npc: 'tamsin' },
    requires: [{ type: 'objective', objective: 'ch4-lanternfall' }],
    participants: ['tamsin', 'hesper', 'marrow', 'ledger'],
    start: 'cells',
    nodes: {
      cells: {
        speaker: 'narrator',
        text: 'The prison cells are made of glass. Tamsin, Hesper and Captain Marrow jump up when they see Wren.',
        next: 'open',
      },
      open: {
        speaker: 'narrator',
        text: 'Wren unlocks the doors, one after another. Everyone is free.',
        effects: [
          { type: 'take', item: 'cell-keys' },
          { type: 'objective', objective: 'ch4-free-prisoners' },
        ],
        next: 'tamsin',
      },
      tamsin: { speaker: 'tamsin', portrait: 'smile', text: 'Wren! You came all this way. I knew you could do it.', next: 'silence' },
      silence: { speaker: 'narrator', text: 'Wren doesn’t smile back. She is thinking about the third part of the letter.', next: 'wren' },
      wren: { speaker: 'wren', portrait: 'worried', text: 'You taught Silas to cheat. You knew him all along, and you never told me.', next: 'nodeny' },
      nodeny: {
        speaker: 'tamsin',
        portrait: 'stern',
        text: 'It’s true. I was young, and I thought it was just a game. He used what I taught him to steal from people. I’ve been sorry ever since.',
        next: 'evens',
      },
      evens: { speaker: 'tamsin', text: 'That’s why I made the seals. I taught one man to cheat everyone. I wanted to give everyone a way to stop being cheated.', next: 'marrow' },
      marrow: {
        speaker: 'marrow',
        text: 'You two can talk later. Guards are coming. Should we split up and hold the stairs, or go straight to the top?',
        choices: [
          {
            label: 'Split up and hold the stairs.',
            next: 'pact',
            effects: [{ type: 'objective', objective: 'ch4-prison-pacts' }],
          },
          { label: 'Go straight to the top.', next: 'up' },
        ],
      },
      pact: {
        speaker: 'narrator',
        text: 'Hesper and Marrow take the east stairs. Tamsin blocks the west stairs with her cane. The guards can’t get past.',
        next: 'up',
      },
      up: {
        speaker: 'hesper',
        text: 'My son Orrin is in the Clear Room, at the top of the tower. Silas will be with him. Go and show my son the truth.',
        next: 'noted',
      },
      noted: { speaker: 'ledger', text: 'The Clear Room is at the very top. This is our chance to expose Silas.' },
    },
  },
  {
    id: 'ch4-clear-room',
    chapter: 'ch4',
    location: 'clear-room',
    trigger: { type: 'enter' },
    requires: [{ type: 'objective', objective: 'ch4-free-prisoners' }],
    participants: ['orrin', 'silas', 'tamsin', 'ledger'],
    start: 'room',
    nodes: {
      room: {
        speaker: 'narrator',
        text: 'The Clear Room is full of mirrors, so that nothing can be hidden. Governor Orrin Vale stands in the middle. Silas Crane is already next to him.',
        next: 'silas',
      },
      silas: {
        speaker: 'silas',
        portrait: 'smile',
        text: 'Governor, here is the criminal courier, and your old friend Tamsin. Their seals are just a trick to hide lies.',
        next: 'orrin',
      },
      orrin: { speaker: 'orrin', text: 'Tamsin. It’s been eleven years.', next: 'tamsin' },
      tamsin: { speaker: 'tamsin', text: 'Hello, Orrin. Please, just watch what the seals can do.', next: 'test' },
      test: {
        speaker: 'silas',
        text: 'Then let’s test them. The girl and I will play a card game with sealed cards. If her seals are honest, let her beat me.',
        next: 'sure',
      },
      sure: {
        speaker: 'silas',
        portrait: 'smile',
        text: 'I know everything about everyone in this city. I won’t lose to a child.',
        next: 'wren',
      },
      wren: { speaker: 'wren', text: 'You only win because you see things first. This time, you can’t.', next: 'ledger' },
      ledger: {
        speaker: 'ledger',
        text: 'You see your opponent’s card, but not your own. There are three rounds. Each round you can trade cards, keep yours or draw a new one. The highest card wins.',
        effects: [
          { type: 'codex', page: 'noted-blind-card' },
          { type: 'startSealedGame', game: 'appraisal', then: 'ch4-archive-opens' },
        ],
      },
    },
  },
  {
    id: 'ch4-archive-opens',
    chapter: 'ch4',
    location: 'clear-room',
    trigger: { type: 'follow' },
    participants: ['orrin', 'silas', 'tamsin', 'ledger'],
    leaves: ['silas'],
    start: 'fourteen',
    nodes: {
      fourteen: {
        speaker: 'silas',
        portrait: 'worried',
        text: 'That’s impossible! I always know. But I couldn’t see my own card.',
        next: 'notyours',
      },
      notyours: { speaker: 'ledger', text: 'Nobody could show it to you, whatever you paid them. That is what a fair game looks like.', next: 'archive' },
      archive: {
        speaker: 'narrator',
        text: 'Ledger’s eye lights up, and his records appear on every mirror. They show every deal Silas made an hour early, and every fake coin he passed at the mint.',
        effects: [
          { type: 'camera', cue: 'flash' },
          { type: 'codex', page: 'noted-the-archive' },
        ],
        next: 'nature',
      },
      nature: { speaker: 'ledger', text: 'I have written everything down for twenty years. Today, finally, someone is reading it.', next: 'arrest' },
      arrest: {
        speaker: 'narrator',
        text: 'The Governor reads every line. Then he nods to the guards, and they arrest Silas Crane.',
        next: 'ring',
      },
      ring: {
        speaker: 'ledger',
        text: 'Wren, the letter. Tamsin left the fourth seal to me, because I am a witness.',
        next: 'opens',
      },
      opens: {
        speaker: 'narrator',
        text: 'Ledger opens the fourth seal. It says that when everything is public, whoever looks first has the power. A seal is fair, because nobody can look first.',
        effects: [{ type: 'give', item: 'witness-ring' }],
        next: 'orrin',
      },
      orrin: {
        speaker: 'orrin',
        portrait: 'stern',
        text: 'You’ve caught one criminal. That doesn’t make secrets safe. We caught him because everything is recorded.',
        next: 'made',
      },
      made: { speaker: 'wren', portrait: 'stern', text: 'He got rich because everything is visible! Your law gave him that power.', next: 'walks' },
      walks: { speaker: 'narrator', text: 'Orrin doesn’t answer. He walks away. The Glass Law is still in force.', next: 'two' },
      two: {
        speaker: 'tamsin',
        text: 'He listened, and that’s a start. Midwinter is two nights away. Let’s show him what a little privacy can give people.',
        effects: [{ type: 'completeChapter', chapter: 'ch4' }],
      },
    },
  },
];
