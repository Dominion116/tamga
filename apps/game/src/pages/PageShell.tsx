import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { followLink, navigate } from '../app/route';
import { Glyph, PixelButton } from '../components/ui';
import { Disclaimer } from '../components/shell/Disclaimer';
import styles from './Pages.module.css';

const LINKS = [
  { href: '/docs', label: 'Docs' },
  { href: '/privacy', label: 'Privacy' },
  { href: '/terms', label: 'Terms' },
] as const;

const SITE = 'https://tamgagame.pages.dev';

/** Sets a <head> tag's attribute for as long as the page is open, then puts the old value back. */
function useHeadTag(selector: string, attribute: string, value: string) {
  useEffect(() => {
    const tag = document.head.querySelector(selector);
    if (!tag) return;
    const before = tag.getAttribute(attribute);
    tag.setAttribute(attribute, value);
    return () => {
      if (before !== null) tag.setAttribute(attribute, before);
    };
  }, [selector, attribute, value]);
}

interface PageShellProps {
  title: string;
  /** The page's own description, for search results. */
  description: string;
  /** Its address, such as "/docs". */
  current: string;
  children: ReactNode;
}

/** The header links, the footer and the scrolling page that Tamga's documents share. */
export function PageShell({ title, description, current, children }: PageShellProps) {
  useEffect(() => {
    const before = document.title;
    document.title = `${title} · Tamga`;
    return () => {
      document.title = before;
    };
  }, [title]);
  useHeadTag('meta[name="description"]', 'content', description);
  useHeadTag('link[rel="canonical"]', 'href', SITE + current);

  return (
    <div className={styles.page} data-page data-scroll-top>
      <a className={styles.skip} href="#content">
        Skip to the content
      </a>
      <header className={styles.header}>
        <a className={styles.brand} href="/" onClick={followLink}>
          <Glyph name="tamga" scale={2} className={styles.brandMark} />
          TAMGA
        </a>
        <nav aria-label="Tamga pages" className={styles.nav}>
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} onClick={followLink} aria-current={current === l.href ? 'page' : undefined}>
              {l.label}
            </a>
          ))}
        </nav>
        <PixelButton size="sm" onClick={() => navigate('/')}>
          Play
        </PixelButton>
      </header>
      {children}
      <footer className={styles.footer}>
        <p>
          Tamga is a free story game built on{' '}
          <a href="/docs#zama" onClick={followLink}>
            Zama’s FHEVM
          </a>
          , on the Sepolia test network. It uses test funds only, never real money.
        </p>
        <Disclaimer />
        <nav aria-label="Footer" className={styles.footerLinks}>
          <a href="/" onClick={followLink}>
            Play
          </a>
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} onClick={followLink}>
              {l.label}
            </a>
          ))}
        </nav>
      </footer>
    </div>
  );
}
