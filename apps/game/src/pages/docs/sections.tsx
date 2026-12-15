import type { ReactNode } from 'react';
import { CHAPTERS, chapterNumeral, GAME_NAMES } from '@tamga/content';
import type { GameId } from '@tamga/content';
import { CONTRACT_NAMES, contractAddress } from '@tamga/shared';
import { BINDINGS } from '../../app/controls';
import { followLink } from '../../app/route';
import { GAME_RULES, MORNING_RULES } from '../../sealed/rules';
import { ZAMA_SECTION } from './zama';
import styles from '../Pages.module.css';

/*
 * The docs, as data: each section has an id (its #address), a group for the left column, and parts
 * for the right column. Rules, chapters, controls and contract addresses are read from the game
 * itself, so the docs cannot drift from it.
 */

export interface Part {
  id: string;
  title: string;
  body: ReactNode;
}

export const GROUPS = ['Start here', 'Playing', 'The games', 'Under the hood', 'Help'] as const;

export interface Section {
  id: string;
  title: string;
  group: (typeof GROUPS)[number];
  intro: ReactNode;
  parts: Part[];
}

const ETHERSCAN = 'https://sepolia.etherscan.io/address/';

/** Which contract each game runs on. The Lantern Vote is a mode of the Granary. */
const CONTRACT_OF: Record<GameId, (typeof CONTRACT_NAMES)[number]> = {
  longWick: 'LongWick',
  tidegate: 'Tidegate',
  granary: 'Granary',
  lanternVote: 'Granary',
  lanternfall: 'Lanternfall',
  appraisal: 'Appraisal',
  giftRing: 'GiftRing',
};

/** Why each game's secret has to stay secret, beyond its rules. */
const WHY: Record<GameId, string> = {
  longWick: 'If people could see the wick, they would wait until it was nearly gone and take the pot on the last turn.',
  tidegate: 'A bluff only works if the inspector cannot look inside. He learns one thing: whether the label is true.',
  granary: 'When people can see food running out, they panic and take too much, and everyone goes hungry.',
  lanternVote: 'If votes were visible, people could be punished for them. Only the total is ever revealed.',
  lanternfall: 'The guards are hunting Wren. If her position were public, the game would be over at once.',
  appraisal: 'The whole game is not knowing your own card. Each player can see only the other’s.',
  giftRing: 'A secret gift exchange only works if nobody knows who gives to whom.',
};

function Doc({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} onClick={followLink}>
      {children}
    </a>
  );
}

function Out({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

function short(address: string): string {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

const KEY_NAMES: Record<string, string> = { ' ': 'Space', ArrowLeft: '←', ArrowUp: '↑', ArrowDown: '↓', ArrowRight: '→', Escape: 'Esc' };

function Steps({ steps }: { steps: readonly string[] }) {
  return (
    <ol>
      {steps.map((step) => (
        <li key={step}>{step}</li>
      ))}
    </ol>
  );
}

const gameParts: Part[] = CHAPTERS.flatMap((chapter) =>
  chapter.sealedGames.map((game): Part => {
    const rules = GAME_RULES[game];
    const address = contractAddress(CONTRACT_OF[game]);
    return {
      id: `game-${game}`,
      title: GAME_NAMES[game],
      body: (
        <>
          <p className={styles.meta}>
            Chapter {chapterNumeral(chapter)} · {chapter.title} · contract{' '}
            {address ? <Out href={`${ETHERSCAN}${address}#code`}>{CONTRACT_OF[game]}</Out> : CONTRACT_OF[game]}
          </p>
          <p>
            <strong>How to win:</strong> {rules.goal}
          </p>
          <Steps steps={rules.steps} />
          <p>
            <strong>What stays hidden:</strong> {rules.hidden}
          </p>
          <p>
            <strong>Why it has to:</strong> {WHY[game]}
          </p>
          <p>
            <strong>What is random:</strong> {rules.random}
          </p>
          <p>
            <strong>How long it takes:</strong> {rules.time}
          </p>
          {game === 'giftRing' && (
            <>
              <p>
                <strong>The next morning:</strong> {MORNING_RULES.goal}
              </p>
              <Steps steps={MORNING_RULES.steps} />
            </>
          )}
        </>
      ),
    };
  }),
);

export const SECTIONS: Section[] = [
  {
    id: 'introduction',
    title: 'Introduction',
    group: 'Start here',
    intro: (
      <>
        <p>
          Tamga is a pixel-art story game about privacy. In Vitrea, a city made of glass, the law says nobody may keep anything private. You are
          Wren, a young courier. Tamsin, the inventor who raised you, is arrested for making a wax seal that hides a value from everyone and still
          proves it is honest. You carry her letter across the city to the Governor, and change his mind on the way.
        </p>
        <p>Along the way you play three short games. In each one, something stays hidden from everyone, and that is what makes it fair.</p>
      </>
    ),
    parts: [
      {
        id: 'what-is-real',
        title: 'What is real here',
        body: (
          <p>
            The city stands for a public blockchain, where everyone can see everything. The seal stands for fully homomorphic encryption (FHE),
            which lets a computer work with numbers it cannot read. Tamga is built on <Doc href="/docs#zama">Zama’s FHEVM</Doc>, which brings
            FHE to Ethereum smart contracts. Each game runs on <strong>Zama’s FHEVM on Sepolia</strong>: its hidden
            values are encrypted on the blockchain, its chance is drawn there, and its results are checked there. The game’s motto says it:{' '}
            <em>Nothing peeked, everything proven.</em>
          </p>
        ),
      },
      {
        id: 'at-a-glance',
        title: 'At a glance',
        body: (
          <ul>
            <li>A prologue and three chapters, about 30 to 50 minutes from start to finish.</li>
            <li>Three games, each on its own contract, played for cUSDT (Zama’s confidential USDT, an ERC-7984 token whose balances are encrypted).</li>
            <li>Plays in any modern browser on a computer, tablet or phone. No extension and no download.</li>
            <li>Free. It uses test funds on Sepolia only, never real money.</li>
          </ul>
        ),
      },
    ],
  },
  {
    id: 'getting-started',
    title: 'Getting started',
    group: 'Start here',
    intro: <p>You can be playing in under a minute.</p>,
    parts: [
      {
        id: 'first-visit',
        title: 'Your first visit',
        body: (
          <ol>
            <li>
              Open <Doc href="/">the game</Doc> and press <strong>Start the game</strong>.
            </li>
            <li>
              Choose <strong>Play as guest</strong> to start at once, or <strong>Sign in</strong> to play on more than one device.
            </li>
            <li>
              Press <strong>New game</strong>. The prologue begins in Tamsin’s shop.
            </li>
          </ol>
        ),
      },
      {
        id: 'guest-or-account',
        title: 'Guest or account',
        body: (
          <>
            <p>
              <strong>As a guest</strong>, the game makes a wallet for you and keeps its key in your browser. There is nothing to sign up for.
              Your progress stays in that browser, and is copied to our server so it is not lost if the page is closed.
            </p>
            <p>
              <strong>With an account</strong>, you sign in with your email or a wallet through Privy, and your progress follows you to any
              device. A guest can become an account later in Settings, and keeps everything.
            </p>
          </>
        ),
      },
      {
        id: 'judges-path',
        title: 'The Judge’s Path',
        body: (
          <p>
            To see a sealed game straight away, press <strong>Judge’s Path</strong> on the main menu, or add <code>?judge=1</code> to the end of
            the game’s address. It makes a guest wallet, tops it up and sits you at the first game, with its rules.
          </p>
        ),
      },
      {
        id: 'devices',
        title: 'Phones and tablets',
        body: (
          <p>
            The game is played sideways. On Android, starting the game goes fullscreen and turns the screen for you. iPhones don’t let websites do
            that, so the game turns itself: hold your phone sideways. On touch screens, a round joystick moves Wren and a hand button talks or uses
            things.
          </p>
        ),
      },
    ],
  },
  {
    id: 'how-to-play',
    title: 'How to play',
    group: 'Playing',
    intro: (
      <p>Walk around the city, talk to people and play the games. Your goal and your next step are always in the top right corner of the screen.</p>
    ),
    parts: [
      {
        id: 'controls',
        title: 'Controls',
        body: (
          <div className={styles.tableWrap}>
            <table>
              <thead>
                <tr>
                  <th scope="col">Action</th>
                  <th scope="col">Keyboard</th>
                  <th scope="col">Controller</th>
                  <th scope="col">Touch</th>
                </tr>
              </thead>
              <tbody>
                {BINDINGS.map((b) => (
                  <tr key={b.action}>
                    <th scope="row">{b.action}</th>
                    <td>
                      {b.keys.map((k) => KEY_NAMES[k] ?? k.toUpperCase()).join(' ')}
                      {b.keyNote ? ` ${b.keyNote}` : ''}
                    </td>
                    <td>{b.gamepad}</td>
                    <td>{b.touch}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ),
      },
      {
        id: 'lives-and-oil',
        title: 'Lives and lamp oil',
        body: (
          <p>
            The flames at the top left are Wren’s lives. Some games cost a life when you lose, and resting on a bench brings them back. The bar
            under them is lamp oil: running uses it, and it fills up again while you walk or when you rest on a bench. Save some for the Long Wick,
            where a private hint costs 30 oil.
          </p>
        ),
      },
      {
        id: 'map-bag-notes',
        title: 'The map, your bag and Ledger’s notes',
        body: (
          <ul>
            <li>
              <strong>The map</strong> shows every place you know. Choose one to see what is there, then travel.
            </li>
            <li>
              <strong>Your bag</strong> holds what you carry, including Tamsin’s letter. Each chapter opens one of its seals.
            </li>
            <li>
              <strong>Ledger’s notes</strong> explain each idea in the story, and how it really works on the blockchain.
            </li>
          </ul>
        ),
      },
      {
        id: 'saving',
        title: 'Saving',
        body: (
          <p>
            The game saves by itself as you play. Pause the game to save to one of three slots, or to load one. With a session, saves are copied to
            our server a few seconds after each change. If the server has a newer save than your browser, the game asks which one to keep.
          </p>
        ),
      },
    ],
  },
  {
    id: 'the-story',
    title: 'The story',
    group: 'Playing',
    intro: <p>Six parts, each set in a different part of Vitrea, and each built around one idea about privacy.</p>,
    parts: CHAPTERS.map((chapter): Part => {
      const numeral = chapterNumeral(chapter);
      return {
        id: `chapter-${chapter.id}`,
        title: numeral ? `Chapter ${numeral}: ${chapter.title}` : `Prologue: ${chapter.title}`,
        body: (
          <>
            <p>{chapter.description}</p>
            <p className={styles.meta}>
              The idea: {chapter.theme}
              {chapter.sealedGames.length > 0 && ` · ${chapter.sealedGames.map((g) => GAME_NAMES[g]).join(' and ')}`}
            </p>
          </>
        ),
      };
    }),
  },
  {
    id: 'the-games',
    title: 'The three games',
    group: 'The games',
    intro: (
      <p>
        Each game shows its rules before it starts, and again from its <strong>How to play</strong> button. Here they are all in one place, with
        what each one keeps hidden and why.
      </p>
    ),
    parts: gameParts,
  },
  {
    id: 'practice-and-sepolia',
    title: 'Practice mode and Sepolia',
    group: 'The games',
    intro: <p>Every game can be played in two ways, with exactly the same rules.</p>,
    parts: [
      {
        id: 'on-sepolia',
        title: 'On Sepolia',
        body: (
          <p>
            Your moves are sent to the game’s contract on the Sepolia test network, encrypted where the rules say so. The line under the board
            says <strong>Live on the Sepolia test network</strong>, and every reveal ends with a VERIFIED stamp and a transaction link.
          </p>
        ),
      },
      {
        id: 'practice-mode',
        title: 'In practice mode',
        body: (
          <p>
            The game plays in your browser, with the same rules and the same hidden values, but nothing is sent to the blockchain. It is used when
            the network or our server cannot be reached, or when your wallet cannot pay for the moves. The line under the board says{' '}
            <strong>Practice mode</strong>, and practice results are marked as such.
          </p>
        ),
      },
      {
        id: 'test-funds',
        title: 'Test funds',
        body: (
          <p>
            Each move on Sepolia costs a little test ETH. A new wallet is topped up once by the faucet, and you can ask for more once a day in
            Settings → Account. Test funds have no value: they cannot be bought, sold or exchanged.
          </p>
        ),
      },
    ],
  },
  ZAMA_SECTION,
  {
    id: 'sealing',
    title: 'How sealing works',
    group: 'Under the hood',
    intro: (
      <p>
        In the story, values are sealed, looked at privately, and revealed. Under the hood, those are three things FHEVM does: encrypt, decrypt
        for one person, and decrypt in public with a proof.
      </p>
    ),
    parts: [
      {
        id: 'seal',
        title: 'Sealing a value',
        body: (
          <p>
            Your browser encrypts the value with Zama’s SDK before it leaves your device, and sends it with a proof that it was made correctly. The
            contract stores only a handle to the encrypted value, and can still add, compare and choose with it without ever seeing the number.
            Random draws, the Moon Well in the story, are made inside the contract with <code>FHE.randEuint8</code> or{' '}
            <code>FHE.randEuint16</code>, so nobody knows them, including us.
          </p>
        ),
      },
      {
        id: 'look-privately',
        title: 'Looking privately',
        body: (
          <p>
            The contract grants each encrypted value only to whoever the rules allow, using FHEVM’s access control list. To read your own value,
            your wallet signs a request. Zama’s relayer returns the value encrypted for your key, and only your browser can open it. In the story,
            this is reading by your own lamp.
          </p>
        ),
      },
      {
        id: 'reveal',
        title: 'Revealing in public',
        body: (
          <p>
            When the rules say a value becomes public, the contract marks its handle as publicly decryptable and emits{' '}
            <code>RevealRequested</code>. Anyone can then fetch the value and a proof from Zama’s key management service, and call{' '}
            <code>finalize</code>. The contract checks the proof with <code>FHE.checkSignatures</code>, so a wrong value is never accepted.
          </p>
        ),
      },
      {
        id: 'never-granted',
        title: 'A seal that never opens',
        body: (
          <p>
            The last seal on Tamsin’s letter is addressed to the Governor alone. Pressing <strong>Open the last seal</strong> sends a real request
            to read a value that was never granted to you, and the network refuses it: <em>This seal is not addressed to you.</em>
          </p>
        ),
      },
    ],
  },
  {
    id: 'verify',
    title: 'Verifying a reveal',
    group: 'Under the hood',
    intro: <p>Every reveal in the game ends with a VERIFIED stamp and a link. You don’t have to take our word for it.</p>,
    parts: [
      {
        id: 'open-the-link',
        title: 'Open the link',
        body: (
          <p>
            The link is a <code>finalize(revealId, cleartexts, proof)</code> transaction on the game’s contract, which emits{' '}
            <code>Revealed(revealId, tableId, kind)</code>.
          </p>
        ),
      },
      {
        id: 'trust-the-check',
        title: 'Trust the check, not the game',
        body: (
          <p>
            <code>finalize</code> runs <code>FHE.checkSignatures</code>: the signatures must cover exactly those handles and values, or the
            transaction fails. A <code>finalize</code> that went through proves the values shown are the values that were sealed.
          </p>
        ),
      },
      {
        id: 'check-it-yourself',
        title: 'Or check it yourself',
        body: (
          <p>
            Read <code>revealHandles(revealId)</code> on the contract: they are the same handles as in the earlier <code>RevealRequested</code>{' '}
            event. Decrypt them publicly with Zama’s relayer SDK, and compare the results with the <code>cleartexts</code> in the transaction’s
            input.
          </p>
        ),
      },
    ],
  },
  {
    id: 'contracts',
    title: 'Contracts',
    group: 'Under the hood',
    intro: (
      <p>
        Seven contracts on Sepolia, all verified on Etherscan, so anyone can read their source code. The story plays three of them (Long Wick, Tidegate and the Gift Ring);
        the other games’ contracts stay deployed. The games share one base contract, <code>SealedTable</code>.
      </p>
    ),
    parts: [
      {
        id: 'addresses',
        title: 'Addresses',
        body: (
          <div className={styles.tableWrap}>
            <table>
              <thead>
                <tr>
                  <th scope="col">Contract</th>
                  <th scope="col">What it runs</th>
                  <th scope="col">Address</th>
                </tr>
              </thead>
              <tbody>
                {CONTRACT_NAMES.map((name) => {
                  const address = contractAddress(name);
                  const games = (Object.keys(CONTRACT_OF) as GameId[]).filter((g) => CONTRACT_OF[g] === name).map((g) => GAME_NAMES[g]);
                  return (
                    <tr key={name}>
                      <th scope="row">{name}</th>
                      <td>{name === 'Wax' ? 'A token whose balances are encrypted (ERC-7984)' : games.join(' and ')}</td>
                      <td>{address ? <Out href={`${ETHERSCAN}${address}#code`}>{short(address)}</Out> : 'Not deployed yet'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ),
      },
      {
        id: 'sealed-table',
        title: 'The shared base',
        body: (
          <ul>
            <li>Tables and seats, and a lock that stops moves while a reveal is waiting.</li>
            <li>Helpers that grant each encrypted value only to the seats allowed to read it.</li>
            <li>
              The reveal pipeline: an action marks handles as public and emits <code>RevealRequested</code>, and <code>finalize</code> checks and
              records the values.
            </li>
          </ul>
        ),
      },
      {
        id: 'built-with',
        title: 'Built with',
        body: (
          <p>
            Solidity 0.8.27 with <code>@fhevm/solidity</code> 0.11.1, OpenZeppelin Confidential Contracts 0.5.3 for Wax, and Hardhat. The
            contracts have 32 tests on the FHEVM mock, and a test that keeps every action under 80% of FHEVM’s compute limits.
          </p>
        ),
      },
    ],
  },
  {
    id: 'architecture',
    title: 'Architecture',
    group: 'Under the hood',
    intro: <p>Three parts: the game in your browser, a small server, and the contracts on Sepolia.</p>,
    parts: [
      {
        id: 'the-client',
        title: 'The game',
        body: (
          <p>
            React draws the screens and menus, Phaser draws the city, viem talks to Ethereum and Zama’s SDK does the encryption. Every game board
            talks to one interface with two engines behind it, one for Sepolia and one for practice mode, chosen for each table.
          </p>
        ),
      },
      {
        id: 'the-server',
        title: 'The server',
        body: (
          <p>
            A Fastify server on Render, with MongoDB Atlas. It signs players in (guests with a wallet signature, accounts through Privy), keeps
            cloud saves, runs the faucet and makes friend invites. It never decrypts anything.
          </p>
        ),
      },
      {
        id: 'a-move',
        title: 'What happens on a move',
        body: (
          <ol>
            <li>The browser encrypts the move and sends it to the contract with its proof.</li>
            <li>The contract works on the encrypted values, and grants each result to whoever may read it.</li>
            <li>If the rules call for a reveal, anyone fetches the values and their proof, and sends them back to be checked.</li>
          </ol>
        ),
      },
    ],
  },
  {
    id: 'settings',
    title: 'Settings and accessibility',
    group: 'Help',
    intro: <p>Open Settings from the main menu or the pause menu. Every change applies at once and is saved in your browser.</p>,
    parts: [
      {
        id: 'reading',
        title: 'Reading',
        body: <p>Text can be made 1.25 or 1.5 times larger, and typed out slowly, normally or all at once.</p>,
      },
      {
        id: 'motion',
        title: 'Motion',
        body: (
          <p>
            Reduced motion stops the snow, the drifting city and other movement, and turns screen wipes into cuts. The pause button on the landing
            page, the main menu and the ending does the same. By default the game follows your device’s setting.
          </p>
        ),
      },
      {
        id: 'display',
        title: 'Display',
        body: (
          <p>
            The game fills your screen by default. A fixed pixel size keeps every pixel sharp, but can leave a border. Screen shake can be turned
            off.
          </p>
        ),
      },
      {
        id: 'access',
        title: 'Keyboard, controller and touch',
        body: (
          <p>
            Everything can be reached by keyboard, controller or touch, focus is always visible, and colour is never the only sign of anything.
            Touch controls are at least 44 pixels across.
          </p>
        ),
      },
    ],
  },
  {
    id: 'faq',
    title: 'Questions',
    group: 'Help',
    intro: <p>Answers to the questions people ask most.</p>,
    parts: [
      {
        id: 'faq-money',
        title: 'Does it cost anything?',
        body: <p>No. The game is free, and it uses test funds that have no value.</p>,
      },
      {
        id: 'faq-practice',
        title: 'Why does a game say practice mode?',
        body: (
          <p>
            The network or our server could not be reached, or your wallet could not pay for the moves. The game plays the same way in your
            browser. Try topping up in Settings → Account, then sit at the table again.
          </p>
        ),
      },
      {
        id: 'faq-lost',
        title: 'I lost my progress.',
        body: (
          <p>
            As a guest, your progress lives in one browser, and clearing its data removes it. Sign in, or turn your guest into an account in
            Settings, to keep it on our server.
          </p>
        ),
      },
      {
        id: 'faq-stuck',
        title: 'I don’t know where to go.',
        body: <p>Look at the top right corner: it always shows your goal and the next step. The map shows them too.</p>,
      },
      {
        id: 'faq-peek',
        title: 'Can the developers see the hidden values?',
        body: (
          <p>
            No. The values are encrypted on the blockchain and granted only to the players the rules allow. Our server never holds them, and the
            random draws are made inside the contracts.
          </p>
        ),
      },
      {
        id: 'faq-data',
        title: 'What do you keep about me?',
        body: (
          <p>
            Very little. The <Doc href="/privacy">privacy policy</Doc> lists all of it, and the <Doc href="/terms">terms of service</Doc> explain
            the rules for playing.
          </p>
        ),
      },
    ],
  },
];
