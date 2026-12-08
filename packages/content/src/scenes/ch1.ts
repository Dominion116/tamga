import type { Scene } from '../types';

/**
 * Chapter I: The Lamplit Market (story bible, Chapter 1). Nights ten to nine in the Lower Ring:
 * why Lantern Night died, Mother Ossery's price, a wick from the Moon Well, Pell's challenge, and
 * the first seal on the letter.
 */
export const CH1_SCENES: readonly Scene[] = [
  {
    id: 'ch1-arrival',
    chapter: 'ch1',
    location: 'market-row',
    trigger: { type: 'enter' },
    participants: ['ledger'],
    start: 'market',
    nodes: {
      market: {
        speaker: 'narrator',
        text: 'Night ten. The Night Market of the Lower Ring: rows of boarded stalls, glass lanterns burning cold, a carousel with no horses. Steam rises from a single noodle cart.',
        next: 'gold',
      },
      gold: { speaker: 'narrator', text: 'At the far end of the row, one stall glows gold.', next: 'owl' },
      owl: {
        speaker: 'narrator',
        text: 'A clank of brass on the satchel strap. An owl with one lens eye has landed on Wren’s shoulder.',
        next: 'shop',
      },
      shop: { speaker: 'wren', portrait: 'worried', text: 'Ledger! You’re supposed to be watching the shop.', next: 'contents' },
      contents: {
        speaker: 'ledger',
        text: 'I am watching the shop’s most valuable contents. They are in your coat. Noted.',
        next: 'coming',
      },
      coming: { speaker: 'wren', portrait: 'smile', text: 'So you’re coming with me.', next: 'observing' },
      observing: { speaker: 'ledger', text: 'I am observing you. At close range. It is different.', next: 'ossery' },
      ossery: {
        speaker: 'wren',
        text: 'Tamsin said Mother Ossery knew her, back in the market days. That must be her stall, the gold one.',
        next: 'post',
      },
      post: {
        speaker: 'ledger',
        text: 'Noted. Also noted: you are carrying Bureau post. Nobody in this ward talks to a Bureau courier. The noodle seller may be the exception. He talks to snow.',
      },
    },
  },
  {
    id: 'ch1-lantern-night',
    chapter: 'ch1',
    location: 'market-row',
    trigger: { type: 'talk', npc: 'tuck' },
    participants: ['tuck', 'ledger'],
    start: 'noodles',
    nodes: {
      noodles: {
        speaker: 'tuck',
        portrait: 'smile',
        text: 'Noodles? Hot ones? You’re the first face I’ve had all week that wasn’t a snowflake.',
        next: 'what',
      },
      what: { speaker: 'wren', text: 'What happened to the market?', next: 'lantern' },
      lantern: {
        speaker: 'tuck',
        text: 'Lantern Night happened. Or stopped happening. See the big iron lantern in the Square? Oldest game in the Lower Ring.',
        next: 'rules',
      },
      rules: {
        speaker: 'tuck',
        text: 'Nobody knew how long the wick was. You bought a spark for a chip, your spark burned a bit of wick, and the chip went in the pot. Whoever’s spark burned it out won the lot.',
        next: 'fun',
      },
      fun: { speaker: 'wren', portrait: 'smile', text: 'That sounds wonderful.', next: 'decree' },
      decree: {
        speaker: 'tuck',
        portrait: 'worried',
        text: 'It was. Then came the Decree. The wick had to be cased in glass, see. All above board. Anyone could measure it.',
        next: 'runners',
      },
      runners: {
        speaker: 'tuck',
        text: 'So the Bureau’s queue-runners measured it. Waited till it was nearly gone and bought the last spark. Every time.',
        next: 'records',
      },
      records: { speaker: 'ledger', text: 'I have the records. Four hundred and twelve wins in a row. Noted.', next: 'nobody' },
      nobody: { speaker: 'tuck', text: 'Nobody plays a game they can’t win. So nobody plays.', next: 'idea' },
      idea: { speaker: 'wren', text: 'What if nobody could measure it? Not even the Bureau?', next: 'chips' },
      chips: {
        speaker: 'tuck',
        portrait: 'smile',
        text: 'Then I’d sell a lot of noodles. Here, take these. Old market chips. Nobody’s using them.',
        effects: [
          { type: 'objective', objective: 'ch1-lantern-night' },
          { type: 'give', item: 'market-chips', qty: 3 },
        ],
        next: 'well',
      },
      well: {
        speaker: 'ledger',
        text: 'There is a Moon Well at the bottom of the ward. It gives chance that nobody can see. I mention this purely for the record.',
      },
    },
  },
  {
    id: 'ch1-ossery',
    chapter: 'ch1',
    location: 'ossery-dice-stall',
    trigger: { type: 'talk', npc: 'ossery' },
    participants: ['ossery'],
    start: 'dark',
    nodes: {
      dark: {
        speaker: 'narrator',
        text: 'The stall is dark but for one candle. Behind it an old woman is carving a die from bone. She does not look up.',
        next: 'smell',
      },
      smell: { speaker: 'ossery', portrait: 'stern', text: 'Bureau post. I can smell the glass on you.', next: 'taken' },
      taken: {
        speaker: 'wren',
        portrait: 'worried',
        text: 'I’m not from the Bureau. I’m from Hask & Daughter. They took Tamsin last night.',
        next: 'did',
      },
      did: { speaker: 'ossery', text: '…Did they.', next: 'why' },
      why: {
        speaker: 'ossery',
        portrait: 'stern',
        text: 'Every courier in this ward carries Bureau slates and a Bureau smile. Why should I believe you?',
        choices: [
          { label: 'Show her the Ring.', next: 'ring', requires: { type: 'item', item: 'tamga-ring' } },
          { label: 'Because Tamsin trusted me.', next: 'trusted' },
        ],
      },
      ring: { speaker: 'narrator', text: 'Ossery looks at the brass Ring for a long time. Her knife stops.', next: 'price' },
      trusted: { speaker: 'ossery', text: 'Tamsin trusted a great many people. Not all of them deserved it.', next: 'price' },
      price: {
        speaker: 'ossery',
        text: 'Here’s my price, little courier. Bring the market back. Make Lantern Night worth playing again.',
        next: 'promise',
      },
      promise: {
        speaker: 'ossery',
        text: 'Do that, and I’ll open a seal on that letter for you, and tell you where Tamsin kept her real workshop.',
        next: 'cant',
      },
      cant: { speaker: 'wren', text: 'And if I can’t?', next: 'off' },
      off: {
        speaker: 'ossery',
        portrait: 'smile',
        text: 'Then you’ll have learned what the rest of us learned. Off you go. The Square’s that way.',
        effects: [{ type: 'objective', objective: 'ch1-meet-ossery' }],
      },
    },
  },
  {
    id: 'ch1-moon-well',
    chapter: 'ch1',
    location: 'lower-ring-moon-well',
    trigger: { type: 'enter' },
    participants: ['ledger'],
    start: 'steps',
    nodes: {
      steps: {
        speaker: 'narrator',
        text: 'Steps lead down to an old stone well with frost on its rim. The water is black and perfectly still.',
        next: 'draws',
      },
      draws: {
        speaker: 'ledger',
        text: 'The Lower Ring Moon Well. Every draw is written down with the moment it was drawn. I have read them all. They tell me nothing. That is the point.',
        next: 'so',
      },
      so: { speaker: 'wren', text: 'So if I draw a wick from it…', next: 'nobody' },
      nobody: { speaker: 'ledger', text: '…nobody chose its length, and nobody has seen it. Seal it with the Ring and it stays that way.', next: 'bucket' },
      bucket: {
        speaker: 'narrator',
        text: 'Wren lowers the bucket. It comes up with a coil of wick and a lump of warm wax. She presses the Ring in, and the whole coil goes dark and golden at once.',
        effects: [
          { type: 'give', item: 'sealed-wick' },
          { type: 'objective', objective: 'ch1-seal-wick' },
          { type: 'codex', page: 'noted-moon-well' },
        ],
        next: 'long',
      },
      long: { speaker: 'wren', text: 'How long is it?', next: 'forgotten' },
      forgotten: { speaker: 'ledger', text: 'I do not know. You do not know. The Well has already forgotten. Noted.', next: 'lamp' },
      lamp: {
        speaker: 'ledger',
        text: 'You may read it by your own lamp, if you spend the oil. It will tell you a rough band: long, burning low, or embers. Only you.',
        effects: [{ type: 'codex', page: 'noted-own-lamp' }],
        next: 'square',
      },
      square: { speaker: 'wren', portrait: 'smile', text: 'Then let’s take it to the Square.' },
    },
  },
  {
    id: 'ch1-challenge',
    chapter: 'ch1',
    location: 'lantern-square',
    trigger: { type: 'talk', npc: 'pell' },
    requires: [{ type: 'objective', objective: 'ch1-seal-wick' }],
    participants: ['pell', 'ledger', 'nell'],
    start: 'crowd',
    nodes: {
      crowd: {
        speaker: 'narrator',
        text: 'Word travels fast. By the time Wren fits the sealed wick into the great iron lantern, the stall-keepers have drifted back, arms folded.',
        next: 'opaque',
      },
      opaque: { speaker: 'pell', portrait: 'stern', text: 'An opaque wick! In my ward! What’s in it?', next: 'point' },
      point: { speaker: 'wren', text: 'Nobody knows. That’s the point.', next: 'fair' },
      fair: { speaker: 'pell', text: 'Then how do I know it’s fair?', next: 'ask' },
      ask: { speaker: 'ledger', text: 'You ask me. Verified.', next: 'owl' },
      owl: { speaker: 'pell', portrait: 'worried', text: '…You’re the Bureau’s owl.', next: 'witness' },
      witness: { speaker: 'ledger', text: 'I am the Bureau’s witness. I witness. Noted.', next: 'twice' },
      twice: {
        speaker: 'pell',
        text: 'Fine. Prove it. Run it twice: once under glass, the proper way, and once your way. Let the Square decide.',
        next: 'nell',
      },
      nell: { speaker: 'nell', portrait: 'smile', text: 'Can I play? I’ve got one chip.', next: 'everyone' },
      everyone: {
        speaker: 'wren',
        portrait: 'smile',
        text: 'Everyone can play. That’s also the point.',
        effects: [{ type: 'startSealedGame', game: 'longWick' }],
      },
    },
  },
  {
    id: 'ch1-first-seal',
    chapter: 'ch1',
    location: 'ossery-dice-stall',
    trigger: { type: 'talk', npc: 'ossery' },
    requires: [{ type: 'objective', objective: 'ch1-long-wick' }],
    participants: ['ossery', 'ledger'],
    start: 'loud',
    nodes: {
      loud: {
        speaker: 'narrator',
        text: 'Lantern Night is over, and the Lower Ring is loud again. The stalls are lit, and Nell is selling chestnuts faster than she can roast them. She presses a bag into Wren’s hands.',
        effects: [{ type: 'give', item: 'chestnuts', qty: 3 }],
        next: 'watched',
      },
      watched: {
        speaker: 'ossery',
        portrait: 'smile',
        text: 'I watched the seal break in the Square. Your owl said it was fair, and for once I believed a Bureau voice.',
        next: 'verified',
      },
      verified: {
        speaker: 'ledger',
        text: 'Verified. Noted. And verified.',
        effects: [{ type: 'codex', page: 'noted-unsealing' }],
        next: 'bargain',
      },
      bargain: { speaker: 'ossery', text: 'A bargain’s a bargain. Give me the letter.', next: 'opens' },
      opens: {
        speaker: 'narrator',
        text: 'Ossery holds her old dice-carver’s ring against the first seal. The wax softens, and opens for Wren alone.',
        next: 'passage',
      },
      passage: { speaker: 'ossery', text: 'That’s my letter of passage. The seal is yours to read, and only yours.', next: 'o' },
      o: { speaker: 'wren', text: 'She wrote about the market. About you. And… someone she calls O.', next: 'fool' },
      fool: {
        speaker: 'ossery',
        portrait: 'worried',
        text: 'Then she’s the same fool she always was. Listen. Tamsin’s real workshop isn’t the shop. It’s a press, sealed in a crate, hidden at Brinehook Docks.',
        next: 'need',
      },
      need: { speaker: 'ossery', text: 'If you mean to free her, you’ll need it.', next: 'walk' },
      walk: {
        speaker: 'ledger',
        text: 'Brinehook. Two nights’ walk at courier speed. Noted.',
        effects: [{ type: 'completeChapter', chapter: 'ch1' }],
      },
    },
  },
];
