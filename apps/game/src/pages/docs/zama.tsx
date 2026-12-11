import type { ReactNode } from 'react';
import type { Section } from './sections';
import styles from '../Pages.module.css';

/*
 * "Built on Zama": exactly which Zama packages Tamga uses, where, and for what. The versions and
 * calls are the ones in package.json, src/fhe and packages/contracts; keep them in step.
 */

function Out({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

const PACKAGES: readonly { name: string; version: string; where: string; what: ReactNode }[] = [
  {
    name: '@fhevm/solidity',
    version: '0.11.1',
    where: 'The seven contracts',
    what: (
      <>
        The <code>FHE</code> library and the encrypted types (<code>euint8</code>, <code>euint16</code>, <code>euint64</code>,{' '}
        <code>ebool</code>). Every contract inherits <code>ZamaEthereumConfig</code>, which points it at Zama’s contracts on Sepolia.
      </>
    ),
  },
  {
    name: '@zama-fhe/sdk',
    version: '3.9',
    where: 'The game in your browser',
    what: 'Encrypts your moves with their proofs, reads the values sealed to you, and fetches revealed values with the proof the contracts check.',
  },
  {
    name: '@openzeppelin/confidential-contracts',
    version: '0.5.3',
    where: 'The Wax token',
    what: (
      <>
        <code>ERC7984</code>, the confidential token standard built on Zama’s FHEVM. Every Wax balance is an encrypted <code>euint64</code>.
      </>
    ),
  },
  {
    name: '@fhevm/hardhat-plugin',
    version: '0.4',
    where: 'Contract tests',
    what: 'Runs FHEVM locally with a mock, so all 32 contract tests can encrypt, decrypt and measure each action’s compute cost.',
  },
  {
    name: '@zama-fhe/relayer-sdk',
    version: '0.4.1',
    where: 'Scripted rounds',
    what: 'Plays one round of every game against the real contracts on Sepolia, and records each transaction.',
  },
];

const PER_GAME: readonly { contract: string; games: string; types: string; ops: string }[] = [
  {
    contract: 'LongWick',
    games: 'The Long Wick',
    types: 'euint8, euint16, ebool',
    ops: 'randEuint8, randEuint16, add, mul, ge, gt, select',
  },
  {
    contract: 'Tidegate',
    games: 'The Tidegates',
    types: 'euint8, ebool',
    ops: 'fromExternal, randEuint8, add, mul, eq, lt, xor, select',
  },
  {
    contract: 'Granary',
    games: 'Granary Nights and the Lantern Vote',
    types: 'euint8, euint16, ebool',
    ops: 'fromExternal, randEuint8, add, sub, min, ge, le, lt, select',
  },
  {
    contract: 'Lanternfall',
    games: 'Lanternfall',
    types: 'euint8, ebool',
    ops: 'fromExternal, add, sub, mul, eq, ge, gt, le, lt, and, or, select',
  },
  {
    contract: 'Appraisal',
    games: 'The Appraisal',
    types: 'euint8, ebool',
    ops: 'randEuint8, add, ge, lt, and, select, isAllowed',
  },
  {
    contract: 'GiftRing',
    games: 'The Gift Ring',
    types: 'euint8, euint16, ebool',
    ops: 'fromExternal, randEuint8, randEuint16, add, eq, gt, min, max, shl, select',
  },
  {
    contract: 'SealedTable',
    games: 'All six (the shared base)',
    types: 'euint8, euint16, ebool',
    ops: 'allow, allowThis, makePubliclyDecryptable, toBytes32, checkSignatures',
  },
  {
    contract: 'Wax',
    games: 'The coins in your purse',
    types: 'euint64',
    ops: 'fromExternal, asEuint64, allow (through ERC7984)',
  },
];

export const ZAMA_SECTION: Section = {
  id: 'zama',
  title: 'Built on Zama',
  group: 'Under the hood',
  intro: (
    <>
      <p>
        Tamga is built on <Out href="https://www.zama.org">Zama</Out>’s FHEVM: the technology that lets a smart contract compute on encrypted
        values without ever decrypting them. Every secret in the game is a Zama ciphertext on the Sepolia test network, every random draw is made
        by Zama’s encrypted random number generator, and every reveal is checked against signatures from Zama’s key management service.
      </p>
      <p>On Sepolia, the game relies on Zama’s infrastructure:</p>
      <ul>
        <li>
          <strong>The FHEVM contracts</strong> (access control list, executor and decryption oracle), which every Tamga contract is configured
          with.
        </li>
        <li>
          <strong>The coprocessors</strong>, which do the encrypted computation each contract asks for.
        </li>
        <li>
          <strong>The relayer</strong>, which the game uses to send encrypted inputs and to ask for decryptions.
        </li>
        <li>
          <strong>The key management service (KMS)</strong>, which holds the decryption key in shares, so no single party, Zama included, can
          decrypt alone.
        </li>
      </ul>
    </>
  ),
  parts: [
    {
      id: 'zama-packages',
      title: 'The Zama packages we use',
      body: (
        <div className={styles.tableWrap}>
          <table>
            <thead>
              <tr>
                <th scope="col">Package</th>
                <th scope="col">Version</th>
                <th scope="col">Used in</th>
                <th scope="col">What it does here</th>
              </tr>
            </thead>
            <tbody>
              {PACKAGES.map((p) => (
                <tr key={p.name}>
                  <th scope="row">
                    <code>{p.name}</code>
                  </th>
                  <td>{p.version}</td>
                  <td>{p.where}</td>
                  <td>{p.what}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ),
    },
    {
      id: 'zama-in-contracts',
      title: 'In the contracts: @fhevm/solidity',
      body: (
        <>
          <p>Each game contract keeps its secrets as encrypted values and works on them with Zama’s FHE library:</p>
          <ul>
            <li>
              <strong>Encrypted inputs.</strong> A player’s sealed move arrives as an <code>externalEuint8</code> or{' '}
              <code>externalEbool</code> with a proof, and <code>FHE.fromExternal</code> checks the proof and turns it into a value the
              contract can use.
            </li>
            <li>
              <strong>Encrypted randomness.</strong> <code>FHE.randEuint8</code> and <code>FHE.randEuint16</code> draw the wick’s length, the
              cards, the villagers’ choices and the gift circle. Nobody sees the result, including us.
            </li>
            <li>
              <strong>Computing without seeing.</strong> <code>FHE.add</code>, <code>FHE.sub</code>, <code>FHE.mul</code>,{' '}
              <code>FHE.min</code> and <code>FHE.max</code> do the arithmetic; <code>FHE.eq</code>, <code>FHE.lt</code>, <code>FHE.ge</code>{' '}
              and the other comparisons give encrypted yes-or-no answers; and <code>FHE.select</code> picks between two values on one of them,
              so the contract never needs an <code>if</code> on a secret.
            </li>
            <li>
              <strong>Who may read what.</strong> <code>FHE.allowThis</code> keeps a value usable by its own contract, and{' '}
              <code>FHE.allow</code> grants it to one player, which is how only you can see your own hand.
            </li>
            <li>
              <strong>Revealing.</strong> <code>FHE.makePubliclyDecryptable</code> marks a result as public when the rules say so, and{' '}
              <code>FHE.checkSignatures</code> verifies the KMS signatures on the revealed values before the contract accepts them.
            </li>
          </ul>
        </>
      ),
    },
    {
      id: 'zama-per-game',
      title: 'Each contract’s encrypted operations',
      body: (
        <div className={styles.tableWrap}>
          <table>
            <thead>
              <tr>
                <th scope="col">Contract</th>
                <th scope="col">Runs</th>
                <th scope="col">Encrypted types</th>
                <th scope="col">FHE operations</th>
              </tr>
            </thead>
            <tbody>
              {PER_GAME.map((g) => (
                <tr key={g.contract}>
                  <th scope="row">{g.contract}</th>
                  <td>{g.games}</td>
                  <td>
                    <code>{g.types}</code>
                  </td>
                  <td>
                    <code>{g.ops}</code>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ),
    },
    {
      id: 'zama-in-browser',
      title: 'In your browser: @zama-fhe/sdk',
      body: (
        <>
          <p>
            The game loads Zama’s SDK the first time a value is sealed or read, set up with its Sepolia preset (the relayer, ACL and KMS
            addresses) and your wallet. It is used for three things:
          </p>
          <ol>
            <li>
              <strong>Sealing a move</strong>: <code>encrypt</code> encrypts your values for one contract and your address, and returns their
              handles and an input proof. The proof is computed in a background worker, so the game never freezes.
            </li>
            <li>
              <strong>Reading your own value</strong>: <code>decryption.decryptValues</code> asks the relayer for a value granted to you. Your
              wallet signs an EIP-712 permit, and the answer comes back encrypted for your key, so only your browser can open it.
            </li>
            <li>
              <strong>Opening a reveal</strong>: <code>decryption.decryptPublicValues</code> fetches the values a contract made public, with the
              KMS’s decryption proof. The game sends both to the contract’s <code>finalize</code>, where <code>FHE.checkSignatures</code>{' '}
              checks them.
            </li>
          </ol>
          <p>
            Any Zama error is turned into plain words for the player, such as “The network is busy. Wait a moment, then try again.” Turn on{' '}
            <strong>Technical details</strong> in Settings to see the real contract calls under each game.
          </p>
        </>
      ),
    },
    {
      id: 'zama-testing',
      title: 'Testing on Zama’s mock',
      body: (
        <p>
          Zama’s Hardhat plugin runs the whole FHEVM locally. The tests encrypt inputs with <code>fhevm.createEncryptedInput</code>, read
          results with <code>fhevm.userDecryptEuint</code> and <code>fhevm.publicDecrypt</code>, use <code>fhevm.debugger</code> for values
          granted to nobody, and measure every action with <code>fhevm.computeTransactionHCU</code>, so each stays under 80% of FHEVM’s
          compute limits.
        </p>
      ),
    },
    {
      id: 'zama-learn-more',
      title: 'Learn more about Zama',
      body: (
        <ul>
          <li>
            <Out href="https://docs.zama.org/protocol">The Zama Protocol documentation</Out>
          </li>
          <li>
            <Out href="https://github.com/zama-ai/fhevm-hardhat-template">The FHEVM Hardhat template</Out>, which Tamga’s contracts are built
            from
          </li>
          <li>
            <Out href="https://www.zama.org/erc-7984">ERC-7984, the confidential token standard</Out>
          </li>
        </ul>
      ),
    },
  ],
};
