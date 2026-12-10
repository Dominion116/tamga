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
      snow: { speaker: 'narrator', text: 'This is Vitrea, a city made of glass. Eleven years ago, the Glass Law banned privacy. Every wall, every box and every letter must be see-through.', next: 'crier' },
      crier: {
        speaker: 'narrator',
        text: 'Every evening a crier calls out the law: “Nothing hidden. What everyone can see is safe.” The Bureau of Clarity arrests anyone who breaks it.',
        next: 'letter',
      },
      letter: {
        speaker: 'narrator',
        text: 'You are Wren, a 17-year-old courier. Your last delivery today is a love letter, written on clear glass like all the post. Three strangers finish reading it before the young man does.',
        next: 'sorry',
      },
      sorry: { speaker: 'wren', portrait: 'worried', text: 'I’m so sorry. It’s the law. Maybe ask her to write smaller next time?', next: 'home' },
      home: {
        speaker: 'narrator',
        text: 'Wren goes home to the post shop. Tamsin Hask, the old inventor who raised her, has closed the shutters. Something on her workbench is glowing.',
        effects: [
          { type: 'objective', objective: 'prologue-deliver-slate' },
          { type: 'give', item: 'glass-slates', qty: 2 },
        ],
        next: 'why',
      },
      why: { speaker: 'wren', text: 'Tamsin? Why are the shutters closed? It isn’t even dark yet.', next: 'hint' },
      hint: { speaker: 'narrator', text: 'Walk over to Tamsin at her workbench and talk to her.' },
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
      door: { speaker: 'tamsin', portrait: 'smile', text: 'There you are. Close the door, please, and lock it. I have something to show you.', next: 'what' },
      what: { speaker: 'wren', text: 'What is that? I can’t see inside it.', next: 'seal' },
      seal: {
        speaker: 'tamsin',
        text: 'Exactly. It’s a wax seal, stamped with a special mark called a tamga. Whatever you put under it stays hidden from everyone. It took me eleven years to make.',
        next: 'noted',
      },
      noted: { speaker: 'ledger', text: 'I am Ledger, the Bureau’s record-keeping owl. I write down everything I see. Noted.', next: 'watching' },
      watching: { speaker: 'wren', portrait: 'worried', text: 'Tamsin, the owl works for the Bureau! He’ll report us.', next: 'ring' },
      ring: {
        speaker: 'tamsin',
        text: 'He can only report what he sees, and he can’t see through a seal. Try it. Put on my ring, choose a number and seal it. Don’t tell me which one.',
        choices: [
          { label: 'Choose 2.', next: 'pressed', effects: [{ type: 'flag', flag: 'prologue-sealed-2', value: true }] },
          { label: 'Choose 4.', next: 'pressed', effects: [{ type: 'flag', flag: 'prologue-sealed-4', value: true }] },
          { label: 'Choose 5.', next: 'pressed', effects: [{ type: 'flag', flag: 'prologue-sealed-5', value: true }] },
        ],
      },
      pressed: {
        speaker: 'narrator',
        text: 'Wren presses the ring into the warm wax. The mark glows. The number is hidden now, but it is still there.',
        effects: [
          { type: 'objective', objective: 'prologue-first-seal' },
          { type: 'codex', page: 'noted-tamga-seal' },
        ],
        next: 'guess',
      },
      guess: { speaker: 'tamsin', text: 'Now I’ll try to guess. Is it three?', next: 'no' },
      no: { speaker: 'wren', portrait: 'smile', text: 'No.', next: 'one' },
      one: { speaker: 'tamsin', text: 'Then it must be one.', next: 'really' },
      really: { speaker: 'wren', text: 'No again. You really can’t tell?', next: 'add' },
      add: {
        speaker: 'tamsin',
        portrait: 'smile',
        text: 'I really can’t. Neither can the Bureau, and neither can the owl. Now watch this. I’m going to add three to your number without opening the seal.',
        next: 'warmer',
      },
      warmer: {
        speaker: 'narrator',
        text: 'Tamsin presses a second seal against the first. The wax glows brighter, but it stays closed.',
        effects: [
          { type: 'objective', objective: 'prologue-add-three' },
          { type: 'codex', page: 'noted-seal-craft' },
        ],
        next: 'bigger',
      },
      bigger: {
        speaker: 'tamsin',
        text: 'Your number is now three higher. I still don’t know what it is. But when the seal is opened, the answer will be correct, and anyone can check it.',
        next: 'again',
      },
      again: { speaker: 'ledger', text: 'A hidden number was changed correctly, and nobody looked at it. I will need a new page for this.', next: 'impossible' },
      impossible: { speaker: 'wren', text: 'So people could keep something private and still prove they’re being honest?', next: 'crime' },
      crime: {
        speaker: 'tamsin',
        portrait: 'worried',
        text: 'Yes. That’s why I made it. And that’s why the Bureau will arrest me if they find it.',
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
        text: 'The door crashes open. Bureau officers rush in.',
        effects: [{ type: 'camera', cue: 'shake' }],
        next: 'pell',
      },
      pell: {
        speaker: 'pell',
        portrait: 'worried',
        text: 'Bureau of Clarity! I’m Inspector Pell. Sorry about the door. Tamsin Hask, you are under arrest for owning something nobody can see into.',
        next: 'silas',
      },
      silas: {
        speaker: 'silas',
        portrait: 'smile',
        text: 'Good evening, Tamsin. I thought I would come myself. I like to be the first to know things.',
        next: 'course',
      },
      course: { speaker: 'tamsin', portrait: 'stern', text: 'Silas Crane, the Bureau’s Head of Records. Of course it’s you.', next: 'take' },
      take: {
        speaker: 'silas',
        portrait: 'smile',
        text: 'Hidden things are dangerous, Tamsin. Inspector, take the wax, and take her too.',
        next: 'coat',
      },
      coat: {
        speaker: 'narrator',
        text: 'While the officers pack up the wax, Tamsin secretly slips two things into Wren’s coat: her ring, and a thick letter closed with five wax seals.',
        effects: [
          { type: 'give', item: 'tamga-ring' },
          { type: 'give', item: 'tamsins-letter' },
        ],
        next: 'deliver',
      },
      deliver: {
        speaker: 'tamsin',
        portrait: 'worried',
        text: 'Take this letter to Orrin Vale, the Governor, on Midwinter’s Eve. Not before. My friends can open the first four seals for you. The fifth is only for him.',
        choices: [
          { label: 'Why him?', next: 'who' },
          { label: 'I’ll get you out of there.', next: 'out' },
        ],
      },
      who: { speaker: 'tamsin', text: 'He made the Glass Law, but he used to be my best friend. Find Mother Ossery at the Night Market. She’ll help you. Now go!', next: 'owl' },
      out: { speaker: 'tamsin', portrait: 'smile', text: 'I know you’ll try. Find Mother Ossery at the Night Market. She’s an old friend, and she’ll help you. Now go!', next: 'owl' },
      owl: { speaker: 'silas', text: 'Ledger, stay here and watch the shop. Report anything that moves.', next: 'noted' },
      noted: { speaker: 'ledger', text: 'Noted.', next: 'back' },
      back: {
        speaker: 'narrator',
        text: 'Wren slips out of the back door into the snow. Ledger sees her leave with the ring and the letter. He doesn’t tell anyone.',
        effects: [{ type: 'objective', objective: 'prologue-escape' }],
        next: 'privately',
      },
      privately: {
        speaker: 'ledger',
        text: 'The courier has left with the evidence. Noted. But I think I will keep this one private.',
        effects: [{ type: 'completeChapter', chapter: 'prologue' }],
      },
    },
  },
];
