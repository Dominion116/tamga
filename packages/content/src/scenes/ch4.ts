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
        text: 'Night four. Wren tears Silas’s note in half and leaves it on the barn door, where he will be sure to read it first.',
        next: 'well',
      },
      well: {
        speaker: 'narrator',
        text: 'Under the Spire’s foundations, a Moon Well that ran dry long ago. Old rungs lead up through the dark, worn smooth by one pair of hands.',
        next: 'tamsin',
      },
      tamsin: { speaker: 'wren', text: 'Tamsin climbed this. How many times?', next: 'count' },
      count: {
        speaker: 'ledger',
        text: 'Thirty-one, over eleven years. I counted from her boots. She was building something, and she wanted to see where it would have to stand.',
        next: 'glow',
      },
      glow: {
        speaker: 'narrator',
        text: 'At the top, a grate, and above it a world of glass: floors stacked into the clouds, the coldest and brightest place in Vitrea. In it, the Ring on Wren’s finger glows like a coal.',
        effects: [{ type: 'objective', objective: 'ch4-enter-spire' }],
        next: 'noted',
      },
      noted: { speaker: 'ledger', text: 'The Lobby of Clarity, then the Archive Floors, then the prison on the ninth. Noted. Quietly.' },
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
        text: 'The Lobby of Clarity. On every wall, a wanted poster for a sealed courier: a portrait, a name, and where her location should be, a blank.',
        next: 'pell',
      },
      pell: {
        speaker: 'pell',
        portrait: 'worried',
        text: 'Halt! Or, rather, if you are the sealed courier, halt. I have been told to look for you. I have been looking very hard. With the glass.',
        next: 'wren',
      },
      wren: { speaker: 'wren', text: 'And?', next: 'pellsays' },
      pellsays: {
        speaker: 'pell',
        text: 'And I cannot see you anywhere on the floor plan. Which is very irregular. The posters say you should be right… there. It’s blank.',
        next: 'lantern',
      },
      lantern: {
        speaker: 'pell',
        portrait: 'stern',
        text: 'Every warden upstairs carries one of these. It tells him warm or cold, near or not. It does not tell him where. I want that understood. By someone.',
        effects: [{ type: 'give', item: 'bureau-lantern' }],
        next: 'noted',
      },
      noted: {
        speaker: 'ledger',
        text: 'Inspector Pell has dropped his spare lantern. Inspector Pell has failed to notice. Noted.',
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
        text: 'The Archive Floors. Three glass storeys of shelves, every ledger in Vitrea on show, and wardens walking routes so regular you could set a clock by them.',
        next: 'see',
      },
      see: { speaker: 'wren', text: 'In here, they can see everything.', next: 'except' },
      except: {
        speaker: 'ledger',
        text: 'Except a sealed courier. Seal where you stand, and seal each step. A lantern within two tiles will read warm. Within one, you are caught. Every fifth turn the great lens finds which quarter you are in.',
        next: 'go',
      },
      go: {
        speaker: 'ledger',
        text: 'Stairs in the far corner. Three floors. Do not be seen. I shall be very quiet on your shoulder, which I have never been before.',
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
        text: 'At the top of the third flight, a lantern. Inspector Pell stands under it, alone, looking hard at nothing.',
        next: 'pell',
      },
      pell: {
        speaker: 'pell',
        text: 'I never saw you. That’s allowed now, isn’t it?',
        next: 'wren',
      },
      wren: { speaker: 'wren', portrait: 'smile', text: 'It is now.', next: 'keys' },
      keys: {
        speaker: 'narrator',
        text: 'On the desk beside him, a ring of glass keys, facing the wall. Pell examines the ceiling with great interest.',
        effects: [{ type: 'give', item: 'cell-keys' }],
        next: 'noted',
      },
      noted: { speaker: 'ledger', text: 'Inspector Pell: less sure of the Decree than at any time on record. Noted, with approval.' },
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
        text: 'The Prison Gallery on the ninth floor: glass cells, so the prisoners can see the city they are kept from. Three of them stand up at once.',
        next: 'open',
      },
      open: {
        speaker: 'narrator',
        text: 'Wren turns the glass keys. Hesper first, then Captain Marrow, then the old woman with a cane and ink on her fingers.',
        effects: [
          { type: 'take', item: 'cell-keys' },
          { type: 'objective', objective: 'ch4-free-prisoners' },
        ],
        next: 'tamsin',
      },
      tamsin: { speaker: 'tamsin', portrait: 'smile', text: 'You carried it. All of it. I knew you would.', next: 'silence' },
      silence: { speaker: 'narrator', text: 'They have not spoken since the arrest. The third fragment sits between them like a fourth prisoner.', next: 'wren' },
      wren: { speaker: 'wren', portrait: 'worried', text: 'You taught him. Silas. The palm, the switch, the false count.', next: 'nodeny' },
      nodeny: {
        speaker: 'tamsin',
        portrait: 'stern',
        text: 'I did. I won’t dress it up. I was young and clever and bored, and he was quick and hungry, and I thought it was a game.',
        next: 'evens',
      },
      evens: { speaker: 'tamsin', text: 'I gave him the hands. You give the city the seals. Maybe that evens it.', next: 'marrow' },
      marrow: {
        speaker: 'marrow',
        text: 'Touching. Now. There are wardens on every stair, and four of us. We hold the doors together, or not at all.',
        choices: [
          {
            label: 'Seal a pact: each holds a door, and only a mutual pact is shown.',
            next: 'pact',
            effects: [{ type: 'objective', objective: 'ch4-prison-pacts' }],
          },
          { label: 'No time. Up to the Clear Room.', next: 'up' },
        ],
      },
      pact: {
        speaker: 'narrator',
        text: 'Four sealed promises, opened only where two of them match. Hesper and Marrow hold the east stair; Tamsin, with her cane, holds the west.',
        next: 'up',
      },
      up: {
        speaker: 'hesper',
        text: 'My son is upstairs. In the Clear Room. If you mean to put the truth in front of him, courier, put it there.',
        next: 'noted',
      },
      noted: { speaker: 'ledger', text: 'The Clear Room. The top of the Spire. Noted.' },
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
        text: 'The Clear Room: a hall of mirrors at the top of the Spire, where nothing can hide. Orrin Vale, the Glazier, stands at its centre. Silas Crane is already beside him. Early, as ever.',
        next: 'silas',
      },
      silas: {
        speaker: 'silas',
        portrait: 'smile',
        text: 'Glazier, here is your sealed courier, and your old partner, and their little trick. Seals. A con artist’s cup over a pea. The petition is a forgery, naturally.',
        next: 'orrin',
      },
      orrin: { speaker: 'orrin', text: 'Tamsin.', next: 'tamsin' },
      tamsin: { speaker: 'tamsin', text: 'Orrin.', next: 'test' },
      test: {
        speaker: 'silas',
        text: 'Let us settle it in your own court. If her seals are so honest, let her play me, under seal, and let the Glazier watch. Each of us holds a card the other can read, and we cannot.',
        next: 'sure',
      },
      sure: {
        speaker: 'silas',
        portrait: 'smile',
        text: 'I have read every ledger in this city before its owner did. I can certainly read a card.',
        next: 'wren',
      },
      wren: { speaker: 'wren', text: 'Read mine, then. It’s right there.', next: 'ledger' },
      ledger: {
        speaker: 'ledger',
        text: 'The Appraisal. Three rounds: offer a trade, refuse, or swap blind. Then both cards unseal together, and the higher wins. Each card is shown to the other player, and only to them.',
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
        text: 'I read her card the moment it was dealt. And mine was… mine was…',
        next: 'notyours',
      },
      notyours: { speaker: 'ledger', text: 'Not yours to see. Verified.', next: 'archive' },
      archive: {
        speaker: 'narrator',
        text: 'Ledger’s lens turns gold. Every purchase made an hour before a manifest was posted, every tally traded early, every fake coin’s road out of the old mint: noted, timestamped, and shown on every mirror in the room.',
        effects: [
          { type: 'camera', cue: 'flash' },
          { type: 'codex', page: 'noted-the-archive' },
        ],
        next: 'nature',
      },
      nature: { speaker: 'ledger', text: 'I record everything. It is my nature. Today, it is useful.', next: 'arrest' },
      arrest: {
        speaker: 'narrator',
        text: 'Orrin reads every line. Then he nods once to the wardens, and Silas Crane is taken out by the officers of his own Bureau, smiling at nobody.',
        next: 'ring',
      },
      ring: {
        speaker: 'ledger',
        text: 'Courier. The letter. The fourth seal was left to a witness, and I have been one for twenty years.',
        next: 'opens',
      },
      opens: {
        speaker: 'narrator',
        text: 'Ledger presses the Bureau’s witness ring to the fourth seal. It opens: someone always sees first. A seal is the other answer.',
        effects: [{ type: 'give', item: 'witness-ring' }],
        next: 'orrin',
      },
      orrin: {
        speaker: 'orrin',
        portrait: 'stern',
        text: 'One liar caught doesn’t make secrets safe. Glass caught him.',
        next: 'made',
      },
      made: { speaker: 'wren', portrait: 'stern', text: 'Glass made him.', next: 'walks' },
      walks: { speaker: 'narrator', text: 'Orrin does not answer. He walks out of the Clear Room, and the Decree stands.', next: 'two' },
      two: {
        speaker: 'tamsin',
        text: 'Then we show him. It’s two nights to Midwinter.',
        effects: [{ type: 'completeChapter', chapter: 'ch4' }],
      },
    },
  },
];
