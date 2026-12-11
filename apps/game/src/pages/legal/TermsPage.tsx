import { Contact, LegalPage, PageLink } from './LegalPage';
import styles from '../Pages.module.css';

/** The terms for playing Tamga, in plain words. */
export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of service"
      description="The terms for playing Tamga: a free game on the Sepolia test network, with test funds that have no value, provided as it is."
      current="/terms"
      lead={
        <p>
          These terms apply when you play Tamga. In short: the game is free, it runs on a test network with test funds that are worth nothing,
          and it is provided as it is. By playing, you agree to them.
        </p>
      }
    >
      <h2>The game</h2>
      <p>
        Tamga is a free story game made by the Tamga team as an entry to the Zama Developer Program. You can play it in a web browser, as a guest
        or with an account. There is nothing to buy.
      </p>

      <h2>Test network only</h2>
      <ul>
        <li>
          The games run on <strong>Sepolia</strong>, a test network for Ethereum. Its ETH and the game’s Wax tokens are test funds. They have{' '}
          <strong>no real value</strong>, cannot be exchanged for money, and may be reset or lost at any time.
        </li>
        <li>Never send real funds to a wallet the game made for you, and never use one for anything except the game.</li>
        <li>The faucet tops up wallets so people can play. It has daily limits, and we may change or stop it.</li>
      </ul>

      <h2>Your wallet</h2>
      <p>
        If you play as a guest, your wallet’s key is kept only in your browser. If you clear your browser’s data or lose your device, the
        wallet is gone, and we cannot recover it. If you sign in, Privy looks after your sign-in and wallet under its own terms. Anything sent to
        the blockchain is public and permanent; the <PageLink href="/privacy">privacy policy</PageLink> explains what that means.
      </p>

      <h2>Practice mode</h2>
      <p>
        When the test network or our server cannot be reached, or your wallet cannot pay for a move, a game plays in practice mode in your browser
        instead. Practice games are marked as such and are not recorded on the blockchain.
      </p>

      <h2>Fair use</h2>
      <p>Please don’t:</p>
      <ul>
        <li>try to drain the faucet, for example with many wallets or by automating top-ups;</li>
        <li>attack, overload or try to break into the game, the server or the contracts, other than through responsible disclosure to us;</li>
        <li>use the game or its friend invites to harass anyone, or to break the law.</li>
      </ul>
      <p>We may block a wallet or an account that does, and remove its saves.</p>

      <h2>Accounts and saves</h2>
      <p>
        We try to keep your saves safe, but this is a test project: we may change the game in ways that reset progress, and we may close it.
        Keep that in mind before spending a long time on one save.
      </p>

      <h2>Ownership</h2>
      <p>
        The game’s code is released under the MIT licence. The story, characters and art belong to the Tamga team. The fonts and other assets
        belong to their makers and are used under their own licences, listed on the in-game Credits screen. Zama, Ethereum and other names
        belong to their owners; using them here does not mean they endorse Tamga.
      </p>

      <h2>No warranty</h2>
      <p>
        Tamga is provided “as is” and “as available”, without any warranty. We do not promise that it will always work, be free of errors, or
        keep your progress. As far as the law allows, we are not liable for any loss that comes from using it, including lost test funds, lost
        progress or lost wallets. Some places do not allow these limits, so they apply only as far as the law allows.
      </p>

      <h2>Changes</h2>
      <p>
        We may update these terms. If we do, we will change this page and the date at the top. If you keep playing after that, you accept the new
        terms. If you don’t agree to them, please stop playing and ask us to delete your data.
      </p>
      <p className={styles.note}>Questions about these terms: <Contact />.</p>
    </LegalPage>
  );
}
