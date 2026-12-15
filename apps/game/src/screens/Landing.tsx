import { useEffect, useMemo, useRef } from 'react';
import { useReducedMotion } from '../app/motion';
import { CHAPTERS } from '@tamga/content';
import { enterLandscape } from '../app/landscape';
import { Disclaimer } from '../components/shell/Disclaimer';
import { followLink } from '../app/route';
import { MotionButton } from '../components/shell/MotionButton';
import { Glyph, PixelButton, PixelPanel } from '../components/ui';
import { CANDLE, GLASS, INK } from '../phaser/art';
import { goTo } from '../state/actions';
import { ditherTile, landingArt } from './landing/landingArt';
import styles from './Landing.module.css';

const NIGHT = [GLASS[950], GLASS[900], GLASS[800]];
// Down the page the sky goes from cold night to candlelight, as the story does.
const TO_CANDLELIGHT = [GLASS[800], INK[700], CANDLE[800], CANDLE[700], CANDLE[600], CANDLE[500]];

/** A sky of flat bands, each one breaking up into the next. */
function Sky({ bands }: { bands: readonly string[] }) {
  const tiles = useMemo(() => bands.map((_, i) => (i === 0 ? undefined : ditherTile(bands[i - 1] ?? ''))), [bands]);
  return (
    <div className={styles.sky} aria-hidden="true">
      {bands.map((colour, i) => (
        <div key={colour} className={styles.band} style={{ backgroundColor: colour, backgroundImage: tiles[i] }} />
      ))}
    </div>
  );
}

/**
 * The landing page: what Tamga is, and one button into the game. It fills the window and scrolls,
 * unlike the other screens, so it also reads well on a phone held upright.
 */
export function Landing() {
  const art = landingArt();
  const pageRef = useRef<HTMLDivElement>(null);
  const journeyRef = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();

  // So the arrow keys and Page Down scroll the page straight away.
  useEffect(() => {
    pageRef.current?.focus({ preventScroll: true });
  }, []);

  // The game is played sideways: on a phone, starting it turns the screen.
  const start = () => {
    enterLandscape();
    goTo('menu');
  };

  return (
    <div ref={pageRef} className={styles.page} data-page tabIndex={-1}>
      <section className={styles.hero} aria-labelledby="landing-title">
        <Sky bands={NIGHT} />
        <div className={styles.stars} style={{ backgroundImage: art.stars }} aria-hidden="true" />
        <div className={styles.city} style={{ backgroundImage: art.nightCity }} aria-hidden="true" />
        <div className={styles.snow} style={{ backgroundImage: art.snow }} aria-hidden="true" />

        <div className={styles.top}>
          <span>A story game</span>
          <span className={styles.topRight}>
            <span className={styles.lives} aria-hidden="true">
              <Glyph name="pip" scale={2} />
              <Glyph name="pip" scale={2} />
              <Glyph name="pip" scale={2} />
            </span>
            <MotionButton />
          </span>
        </div>

        <div className={styles.intro}>
          <h1 id="landing-title" className={styles.logo}>
            <Glyph name="tamga" scale={2} className={styles.mark} />
            TAMGA
          </h1>
          <p className={styles.tagline}>
            <span>In a city of glass, privacy is against the law. Deliver one sealed letter and change that.</span>
          </p>
          <PixelButton className={styles.start} onClick={start}>
            Start the game
          </PixelButton>
          <p className={styles.builtOn}>
            Every secret is encrypted with{' '}
            <a href="/docs#zama" onClick={followLink}>
              Zama’s FHEVM
            </a>{' '}
            on the Sepolia test network.
          </p>
        </div>

        <button
          type="button"
          className={styles.scrollHint}
          onClick={() => journeyRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' })}
        >
          Scroll
          <Glyph name="down" scale={2} />
          <span className="visually-hidden"> to read how it works</span>
        </button>

        <div className={styles.cast}>
          <div className={styles.person}>
            <p className={styles.bubble}>
              <span className={styles.name}>Tamsin</span> Take this letter to the Governor.
            </p>
            <div className={`${styles.sprite} ${styles.tamsin}`} style={{ backgroundImage: art.tamsin }} aria-hidden="true" />
          </div>
          <div className={styles.person}>
            <p className={styles.bubble}>
              <span className={styles.name}>Wren</span> Nobody will open it on the way.
            </p>
            <div className={`${styles.sprite} ${styles.wren}`} style={{ backgroundImage: art.wren }} aria-hidden="true" />
          </div>
        </div>
      </section>

      <section ref={journeyRef} className={styles.journey} aria-labelledby="landing-how">
        <Sky bands={TO_CANDLELIGHT} />
        <div className={styles.city} style={{ backgroundImage: art.warmCity }} aria-hidden="true" />
        <div className={styles.lanterns} style={{ backgroundImage: art.lanterns }} aria-hidden="true" />
        <div className={styles.ledge} style={{ backgroundImage: art.ledge }} aria-hidden="true" />

        <div className={styles.how}>
          <h2 id="landing-how" className={styles.heading}>
            How does it work?
          </h2>
          <p className={styles.lead}>
            You are Wren, a young courier. Walk around the city, talk to people and play three short games. In each one, something stays hidden
            from everyone, and that is what makes it fair. The hidden values are kept encrypted on the blockchain with Zama’s FHEVM, so nobody
            can peek, not even us.
          </p>
        </div>

        <ol className={styles.chapters}>
          {CHAPTERS.filter((c) => c.number > 0).map((c) => (
            <li key={c.id}>
              <PixelPanel title={`Chapter ${c.number}`} className={styles.card}>
                <h3 className={styles.chapterTitle}>{c.title}</h3>
                <p className={styles.chapterText}>{c.description}</p>
              </PixelPanel>
            </li>
          ))}
        </ol>

        <PixelButton className={styles.start} onClick={start}>
          Start the game
        </PixelButton>

        <div className={styles.run} aria-hidden="true">
          <div className={`${styles.sprite} ${styles.runner}`} style={{ backgroundImage: art.wren }} />
        </div>
        <div className={styles.street} style={{ backgroundImage: art.street }} aria-hidden="true" />
      </section>

      <footer className={styles.footer}>
        <p>
          A free story game built on{' '}
          <a href="https://www.zama.org" target="_blank" rel="noreferrer">
            Zama
          </a>{' '}
          FHEVM, on the Sepolia test network. Test funds only, never real money.
        </p>
        <Disclaimer />
        <nav aria-label="About Tamga" className={styles.footerLinks}>
          <a href="/docs" onClick={followLink}>
            Docs
          </a>
          <a href="/privacy" onClick={followLink}>
            Privacy
          </a>
          <a href="/terms" onClick={followLink}>
            Terms
          </a>
        </nav>
      </footer>
    </div>
  );
}
