import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { followLink, navigate } from '../app/route';
import { Glyph, PixelButton } from '../components/ui';
import styles from './Pages.module.css';

const LINKS = [
  { href: '/docs', label: 'Docs' },
  { href: '/privacy', label: 'Privacy' },
  { href: '/terms', label: 'Terms' },
] as const;

/** The header links, the footer and the scrolling page that Tamga's documents share. */
export function PageShell({ title, current, children }: { title: string; current: string; children: ReactNode }) {
  useEffect(() => {
    document.title = `${title} · Tamga`;
    return () => {
      document.title = 'Tamga';
    };
  }, [title]);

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
        <p>Tamga is a free story game on the Sepolia test network. It uses test funds only, never real money.</p>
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
