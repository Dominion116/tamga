import { Contact, LegalPage, PageLink } from './LegalPage';
import styles from '../Pages.module.css';

/** What Tamga keeps, where it goes and for how long, in plain words. Checked against the code. */
export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      description="What Tamga keeps about you, where it goes and how to have it deleted. No advertising, no tracking, and test funds only."
      current="/privacy"
      lead={
        <p>
          Tamga is a game about privacy, so we keep as little about you as the game needs. There is no advertising and no tracking. This page says
          what is kept, where, and how to have it deleted.
        </p>
      }
    >
      <h2>Who we are</h2>
      <p>
        Tamga is made by the Tamga team as an entry to the Zama Developer Program. In this policy, “we” means the Tamga team and “the game” means
        the Tamga website and the server it talks to.
      </p>

      <h2>What stays in your browser</h2>
      <p>Most of what the game remembers never leaves your device. It is kept in your browser’s storage:</p>
      <ul>
        <li>
          <strong>Your progress and settings</strong>: the story so far, your three save slots, and choices such as text size and motion. These are
          stored under names starting with <code>tamga:v1:</code>.
        </li>
        <li>
          <strong>Your guest key</strong>, if you play as a guest. It is the private key of a wallet made for you on the test network, kept in your
          browser’s database. It never leaves your device, unless you choose to show and copy it in Settings.
        </li>
        <li>
          <strong>Your session</strong>: a sign-in token that lasts 24 hours, kept only until you close the tab.
        </li>
        <li>
          <strong>Whether you have seen the storage notice</strong>, so it is not shown again.
        </li>
      </ul>
      <p>
        You can delete all of this at any time by clearing this site’s data in your browser. If you play as a guest, that also deletes your
        guest wallet, so save anything you want to keep first.
      </p>

      <h2>What our server keeps</h2>
      <p>When you start playing, the game connects to our server so your saves can follow you and your wallet can be topped up. The server keeps:</p>
      <ul>
        <li>
          <strong>An account record</strong>: a random id, the name shown in the game (such as “Player 4cb1”), your wallet address, whether you are
          a guest, and when you joined and were last seen. If you sign in, it also keeps the id Privy gives your sign-in, but not your email
          address.
        </li>
        <li>
          <strong>Your cloud saves</strong>: the same progress and settings as in your browser.
        </li>
        <li>
          <strong>Top-up records</strong>: when test funds were sent to which address, and the transaction, so each player gets one top-up a day.
        </li>
        <li>
          <strong>Friend invites</strong>: the six-letter code, the table and who joined. Invites stop working after 24 hours.
        </li>
        <li>
          <strong>Sign-in checks</strong>: a one-time message your wallet signs, which expires after 5 minutes.
        </li>
      </ul>
      <p>
        The server counts requests from each network address for a short time, to stop abuse. It does not store those addresses with your
        account.
      </p>

      <h2>What is public on the blockchain</h2>
      <p>
        The games run on Sepolia, a public test network. Everything sent there is public and permanent, and nobody, including us, can remove it.
        That includes your wallet address, every move you make, and the results that are revealed. The values a game keeps sealed are stored
        encrypted: nobody can read them unless the game’s rules grant it, and we cannot read them either. Sepolia’s funds are for testing
        only and have no value.
      </p>

      <h2>Services we use</h2>
      <p>The game works with these services. Each one sees only what it needs, and each has its own privacy policy.</p>
      <ul>
        <li>
          <strong>Cloudflare and Vercel</strong> host the website. Like any website host, they receive your network address and browser details
          when the page loads.
        </li>
        <li>
          <strong>Google Fonts</strong> serves the game’s two fonts, so Google receives your network address when they load.
        </li>
        <li>
          <strong>Render</strong> runs our server, and <strong>MongoDB Atlas</strong> stores the records listed above.
        </li>
        <li>
          <strong>Privy</strong> handles sign-in with email, Google or a wallet, only if you choose to sign in. Privy keeps your sign-in details
          and sets its own cookies.
        </li>
        <li>
          <strong>Zama’s relayer</strong> receives your encrypted moves, and requests to read your own sealed values, signed by your wallet.
        </li>
        <li>
          <strong>A public Sepolia node</strong> receives the transactions the game sends and the reads it makes.
        </li>
      </ul>

      <h2>Cookies</h2>
      <p>
        The game itself sets no cookies. It uses your browser’s storage, described above, because the game cannot work without it. There
        are no advertising, analytics or tracking cookies. If you sign in, Privy sets cookies to keep you signed in.
      </p>

      <h2>Why we keep it</h2>
      <p>
        Only to run the game: to keep your progress, let you carry it to another device, send you test funds, and stop the faucet being
        drained. We do not sell, rent or share your information for advertising, and we do not build profiles of players.
      </p>

      <h2>How long we keep it</h2>
      <p>
        Your account record and cloud saves are kept until you ask us to delete them. Sign-in checks expire after 5 minutes and invites after
        24 hours. Top-up records are kept while the faucet runs, so its daily limit works. Anything on the blockchain is kept forever by the
        network.
      </p>

      <h2>Your choices and rights</h2>
      <ul>
        <li>Play as a guest, and nothing about you beyond a wallet address and your saves reaches our server.</li>
        <li>Clear this site’s data in your browser to remove everything stored on your device.</li>
        <li>
          Ask us, at <Contact />, for a copy of what our server keeps about you, to correct it, or to delete it. Include your wallet address so we
          can find it. We will answer within 30 days.
        </li>
      </ul>
      <p>Depending on where you live, you may also have the right to complain to your data protection authority.</p>

      <h2>Children</h2>
      <p>
        Tamga is not directed at children under 13, and we do not knowingly keep information about them. If you think a child has used the game,
        write to us and we will delete what we hold.
      </p>

      <h2>Changes</h2>
      <p>
        If this policy changes, we will update this page and the date at the top. The <PageLink href="/terms">terms of service</PageLink> and the{' '}
        <PageLink href="/docs">docs</PageLink> explain the rest of how the game works.
      </p>
      <p className={styles.note}>Questions about this policy: <Contact />.</p>
    </LegalPage>
  );
}
