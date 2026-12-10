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
        text: 'Eight nights until Midwinter. Brinehook Docks is full of ships, but nobody is buying anything.',
        next: 'wall',
      },
      wall: {
        speaker: 'narrator',
        text: 'By law, every ship must post its cargo list on a glass wall, so everyone can read what it carries.',
        next: 'where',
      },
      where: { speaker: 'wren', text: 'Ossery said Tamsin’s seal machine is on Captain Marrow’s ship. Let’s find it.', next: 'marrow' },
      marrow: {
        speaker: 'ledger',
        text: 'Her ship has the same name as she does: the Marrow. Her crew has not been paid for a year.',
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
      who: { speaker: 'marrow', portrait: 'stern', text: 'If you’re here to buy my cargo, you’re too late. If you’re from the Bureau, go away.', next: 'tamsin' },
      tamsin: { speaker: 'wren', text: 'I’m Wren. Tamsin Hask raised me. Mother Ossery said you’re keeping something for her.', next: 'hold' },
      hold: {
        speaker: 'marrow',
        portrait: 'worried',
        text: 'Tamsin’s girl? Come below deck. I’ve kept it safe for a year. I sleep on top of the crate so that nobody asks about it.',
        next: 'press',
      },
      press: {
        speaker: 'narrator',
        text: 'Under some sacks is Tamsin’s seal machine. It has been taken apart, so the pieces are small enough to hide inside other crates.',
        effects: [
          { type: 'give', item: 'press-crate' },
          { type: 'objective', objective: 'ch2-find-press' },
        ],
        next: 'dying',
      },
      dying: { speaker: 'wren', text: 'Thank you. But why is nobody buying here? This used to be the busiest place in the city.', next: 'window' },
      window: {
        speaker: 'marrow',
        text: 'Because of the cargo lists. One man reads them an hour before everyone else. He makes deals with all my buyers, so I have nobody left to sell to.',
        next: 'who-reads',
      },
      'who-reads': {
        speaker: 'marrow',
        portrait: 'stern',
        text: 'It’s Silas Crane, from the Bureau. Then he offers to buy my cargo for a tenth of its price. I can’t prove it, so I can’t stop him.',
        next: 'times',
      },
      times: {
        speaker: 'ledger',
        text: 'I have the time of every purchase he made. He is always exactly one hour early. Noted.',
        effects: [{ type: 'codex', page: 'noted-the-window' }],
        next: 'out',
      },
      out: {
        speaker: 'marrow',
        text: 'To leave the docks, you must pass the Customs House, and they search for hidden goods. Go back to the quayside first, and find out how the checks work.',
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
        text: 'Tamsin’s little courier! You’re a long way from home, and you seem to be carrying something heavy.',
        next: 'gates',
      },
      gates: {
        speaker: 'silas',
        text: 'You have a problem. There are three gates between you and the river. At each one, Customs Master Grell can let you pass, ask for a fee or inspect your crate.',
        next: 'offer',
      },
      offer: {
        speaker: 'silas',
        portrait: 'smile',
        text: 'Let me make it easy. Sell me the crate. I won’t even ask what’s inside.',
        choices: [
          { label: 'It’s not for sale.', next: 'no' },
          { label: 'How did you know I was here?', next: 'know' },
        ],
      },
      no: { speaker: 'silas', text: 'Everything is for sale in the end. I can wait.', next: 'noted' },
      know: { speaker: 'silas', portrait: 'smile', text: 'I read every public record before anyone else does. That’s my job. If you know first, my dear, you win.', next: 'noted' },
      noted: {
        speaker: 'ledger',
        text: 'He does not know what is in the crate, and it bothers him. Good. The Customs House is next. We must pass all three gates.',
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
        text: 'The Fish Market is half empty. A woman pays Wren a coin for carrying her basket.',
        next: 'ring',
      },
      ring: { speaker: 'narrator', text: 'Wren taps the coin on a rail. It makes a dull sound. Real coins ring clearly.', effects: [{ type: 'give', item: 'wrong-coin' }], next: 'fake' },
      fake: { speaker: 'wren', portrait: 'worried', text: 'This is fake! I thought the fake coins were all gone. They ruined so many families when Tamsin was young.', next: 'old' },
      old: {
        speaker: 'ledger',
        text: 'The Governor’s family owned the bank that was blamed for them, and they lost everything. That is why he hates secrets. Keep the coin. It is evidence.',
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
      declare: { speaker: 'grell', portrait: 'stern', text: 'I’m Grell. I run these gates. Tell me what’s in your crates, or turn around.', next: 'crates' },
      crates: { speaker: 'wren', text: 'Three crates. They’re sealed.', next: 'sealed' },
      sealed: {
        speaker: 'grell',
        portrait: 'worried',
        text: 'Sealed? I’ve looked inside every crate for eleven years. How am I supposed to check one I can’t see into?',
        next: 'ledger',
      },
      ledger: {
        speaker: 'ledger',
        text: 'You can ask a sealed crate one question: “Does the label tell the truth?” It answers yes or no, and it cannot lie. It shows you nothing else.',
        effects: [{ type: 'codex', page: 'noted-honesty-bit' }],
        next: 'rules',
      },
      rules: {
        speaker: 'grell',
        text: 'One question. Fair enough. If the label is false, I take the crate and you pay a fine. If it’s true, I pay you for wasting your time.',
        next: 'ears',
      },
      ears: { speaker: 'ledger', text: 'Wren, a quiet word. We must get two machine parts through three gates. Hide one when he is not likely to inspect. His ear usually twitches when he is.', next: 'go' },
      go: {
        speaker: 'grell',
        portrait: 'stern',
        text: 'What are you two whispering about? First gate. Pack your crate and write the label.',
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
        text: 'The machine is through the last gate. Then a carriage stops on the bridge, and Silas Crane steps out.',
        next: 'smash',
      },
      smash: { speaker: 'silas', portrait: 'smile', text: 'Customs Master, break those crates open. I want to see what’s inside.', next: 'grell' },
      grell: {
        speaker: 'grell',
        portrait: 'stern',
        text: 'No. I made my checks, and they were fair to both of us. These are my gates, and I say she can go.',
        next: 'remember',
      },
      remember: { speaker: 'silas', text: 'I see. I won’t forget this, Grell.', effects: [{ type: 'objective', objective: 'ch2-grell' }], next: 'leaves' },
      leaves: {
        speaker: 'narrator',
        text: 'The carriage drives away. Grell lets out a long breath. He has wanted to say that for eleven years.',
        next: 'noted',
      },
      noted: { speaker: 'ledger', text: 'Someone said no to Silas Crane. That is the first time on record. Now, back to Captain Marrow. She can open the next seal.' },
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
      done: { speaker: 'marrow', portrait: 'smile', text: 'You got through all three gates, and Grell stood up to Silas! I wish I’d seen it.', next: 'letter' },
      letter: { speaker: 'marrow', text: 'Give me Tamsin’s letter. She trusted me with the second seal.', next: 'opens' },
      opens: {
        speaker: 'narrator',
        text: 'Marrow presses an old ship’s stamp to the wax. The second seal opens for Wren.',
        next: 'coins',
      },
      coins: {
        speaker: 'wren',
        portrait: 'worried',
        text: 'She says the fake coins came from inside the mint, where money is made. Someone there knew which coins were fake, and chose who would be stuck with them.',
        next: 'river',
      },
      river: {
        speaker: 'marrow',
        text: 'So secrets didn’t ruin those families. One man who could see what nobody else could did. Now take the machine upriver to Hesper Vale. She’ll hide it.',
        next: 'walk',
      },
      walk: {
        speaker: 'ledger',
        text: 'Hesper Vale is the Governor’s mother. She lives in the Millreach, a farming village. We can be there tomorrow.',
        effects: [{ type: 'completeChapter', chapter: 'ch2' }],
      },
    },
  },
];
