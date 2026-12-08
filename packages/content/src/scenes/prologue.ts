import type { Scene } from '../types';

/**
 * Prologue: "Opaque Object" (story bible §7). Night eleven. Wren's last delivery, Tamsin's first
 * lesson in seal-craft, and the arrest. Ends with the Ring and the Letter in Wren's coat.
 */
export const PROLOGUE_SCENES: readonly Scene[] = [
  {
    id: 'prologue-last-slate',
    chapter: 'prologue',
    location: 'hask-and-daughter',
    trigger: { type: 'enter' },
    participants: [],
    start: 'snow',
    nodes: {
      snow: { speaker: 'narrator', text: 'Night eleven before Midwinter. Snow falls on the glass roofs of the Lower Ring.', next: 'crier' },
      crier: {
        speaker: 'narrator',
        text: 'On the corner a Bureau crier reads the Decree, as he does every dusk: “Nothing hidden, nothing held. What is seen is safe.”',
        next: 'letter',
      },
      letter: {
        speaker: 'narrator',
        text: 'Wren delivers the last glass slate of the day: a love letter, written on clear glass like all the post in Vitrea. The young man who takes it goes red to the ears. Three passers-by finish reading it before he does.',
        next: 'sorry',
      },
      sorry: { speaker: 'wren', portrait: 'worried', text: 'Sorry. Sorry! It’s the Decree. You could always… write smaller?', next: 'home' },
      home: {
        speaker: 'narrator',
        text: 'Back at Hask & Daughter, Post & Pastimes, the shutters are down early. On Tamsin’s bench, something glows gold.',
        effects: [
          { type: 'objective', objective: 'prologue-deliver-slate' },
          { type: 'give', item: 'glass-slates', qty: 2 },
        ],
        next: 'why',
      },
      why: { speaker: 'wren', text: 'Tamsin? Why are the shutters down? It isn’t even dark.', next: 'hint' },
      hint: { speaker: 'narrator', text: 'Walk over to Tamsin at her bench and talk to her.' },
    },
  },
  {
    id: 'prologue-sealing',
    chapter: 'prologue',
    location: 'hask-and-daughter',
    trigger: { type: 'talk', npc: 'tamsin' },
    participants: ['tamsin', 'ledger'],
    start: 'door',
    nodes: {
      door: { speaker: 'tamsin', portrait: 'smile', text: 'There you are. Shut the door, love. Properly. Bolt it.', next: 'what' },
      what: { speaker: 'wren', text: 'What is that? It’s… I can’t see into it.', next: 'seal' },
      seal: {
        speaker: 'tamsin',
        text: 'No. You can’t. That’s a seal: wax, with a tamga pressed into it. Eleven years I’ve worked on that little mark.',
        next: 'noted',
      },
      noted: { speaker: 'ledger', text: 'Noted.', next: 'watching' },
      watching: { speaker: 'wren', portrait: 'worried', text: 'Ledger’s watching. He watches everything. He’ll report it.', next: 'ring' },
      ring: {
        speaker: 'tamsin',
        text: 'He’ll report what he sees, and he’ll see nothing. Here, put the Ring on. Think of a number, one to five, and press it into the wax. Don’t tell me.',
        choices: [
          { label: 'Seal a 2.', next: 'pressed', effects: [{ type: 'flag', flag: 'prologue-sealed-2', value: true }] },
          { label: 'Seal a 4.', next: 'pressed', effects: [{ type: 'flag', flag: 'prologue-sealed-4', value: true }] },
          { label: 'Seal a 5.', next: 'pressed', effects: [{ type: 'flag', flag: 'prologue-sealed-5', value: true }] },
        ],
      },
      pressed: {
        speaker: 'narrator',
        text: 'Wren presses the Ring into the warm wax. The brass mark sinks in and glows. The number is gone from sight. It is still there.',
        effects: [
          { type: 'objective', objective: 'prologue-first-seal' },
          { type: 'codex', page: 'noted-tamga-seal' },
        ],
        next: 'guess',
      },
      guess: { speaker: 'tamsin', text: 'Now I’ll guess. Three?', next: 'no' },
      no: { speaker: 'wren', portrait: 'smile', text: 'No.', next: 'one' },
      one: { speaker: 'tamsin', text: 'One, then.', next: 'really' },
      really: { speaker: 'wren', text: 'Also no. You really can’t tell?', next: 'add' },
      add: {
        speaker: 'tamsin',
        portrait: 'smile',
        text: 'Not a hope. Nor can the Bureau, nor the owl. Now watch. I’m going to add three to your number without opening it.',
        next: 'warmer',
      },
      warmer: {
        speaker: 'narrator',
        text: 'Tamsin presses a second seal against the first. The wax glows warmer, still unbroken.',
        effects: [
          { type: 'objective', objective: 'prologue-add-three' },
          { type: 'codex', page: 'noted-seal-craft' },
        ],
        next: 'bigger',
      },
      bigger: {
        speaker: 'tamsin',
        text: 'Whatever you sealed, it’s three bigger now. I don’t know what it is. Neither does the wax. But when it’s opened, it will be right.',
        next: 'again',
      },
      again: { speaker: 'ledger', text: 'Noted. …Noted again.', next: 'impossible' },
      impossible: { speaker: 'wren', text: 'That’s impossible.', next: 'crime' },
      crime: {
        speaker: 'tamsin',
        portrait: 'worried',
        text: 'That’s a tamga. And in this city, it’s a crime.',
        effects: [{ type: 'startScene', scene: 'prologue-arrest' }],
      },
    },
  },
  {
    id: 'prologue-arrest',
    chapter: 'prologue',
    location: 'hask-and-daughter',
    trigger: { type: 'follow' },
    participants: ['tamsin', 'pell', 'silas', 'ledger'],
    leaves: ['tamsin'],
    start: 'door',
    nodes: {
      door: {
        speaker: 'narrator',
        text: 'The door bursts inward, bolt and all.',
        effects: [{ type: 'camera', cue: 'shake' }],
        next: 'pell',
      },
      pell: {
        speaker: 'pell',
        portrait: 'worried',
        text: 'Bureau of Clarity! Sorry. Sorry about the door. Tamsin Hask, you are under arrest for possession of an opaque object.',
        next: 'silas',
      },
      silas: {
        speaker: 'silas',
        portrait: 'smile',
        text: 'Good evening, Tamsin. Early, as ever. I do so hate to miss anything.',
        next: 'course',
      },
      course: { speaker: 'tamsin', portrait: 'stern', text: 'Silas Crane. Of course it’s you.', next: 'take' },
      take: {
        speaker: 'silas',
        portrait: 'smile',
        text: 'A seal. How quaint. Inspector, take the wax, and take the old woman. Leave the furniture. It’s honest.',
        next: 'coat',
      },
      coat: {
        speaker: 'narrator',
        text: 'While the wardens bag the wax, Tamsin catches Wren’s coat. Something heavy slips into the inside pocket: the Ring. Then a letter, thick, closed with five seals of oxblood wax.',
        effects: [
          { type: 'give', item: 'tamga-ring' },
          { type: 'give', item: 'tamsins-letter' },
        ],
        next: 'deliver',
      },
      deliver: {
        speaker: 'tamsin',
        portrait: 'worried',
        text: 'Deliver it on the Longest Night. Not before. And don’t read what isn’t yours.',
        choices: [
          { label: 'Who is it for?', next: 'who' },
          { label: 'I’ll get you out.', next: 'out' },
        ],
      },
      who: { speaker: 'tamsin', text: 'You’ll know when you need to. Go.', next: 'owl' },
      out: { speaker: 'tamsin', portrait: 'smile', text: 'I know you will. Now go.', next: 'owl' },
      owl: { speaker: 'silas', text: 'The owl stays. Ledger, watch the shop. Report anything that moves.', next: 'noted' },
      noted: { speaker: 'ledger', text: 'Noted.', next: 'back' },
      back: {
        speaker: 'narrator',
        text: 'Wren slips out through the back, into the snow. Ledger’s lens follows her all the way to the gate. He does not move. He does not report it.',
        effects: [{ type: 'objective', objective: 'prologue-escape' }],
        next: 'privately',
      },
      privately: {
        speaker: 'ledger',
        text: '…Noted. Privately.',
        effects: [{ type: 'completeChapter', chapter: 'prologue' }],
      },
    },
  },
];
