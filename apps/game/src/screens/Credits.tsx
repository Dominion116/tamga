import { useEffect, useState } from 'react';
import { CREDITS } from '@tamga/content';
import { PixelButton, PixelPanel } from '../components/ui';
import { goTo } from '../state/actions';
import { useStore } from '../state/store';
import styles from './Credits.module.css';

/** One credited asset, from public/assets/manifest.json. */
interface AssetCredit {
  name: string;
  use: string;
  author: string;
  licence: string;
  source: string;
}

interface AssetCredits {
  fonts: AssetCredit[];
  files: AssetCredit[];
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function toCredit(raw: unknown): AssetCredit | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  const name = text(r.name) || text(r.path);
  if (!name || !text(r.author) || !text(r.licence)) return null;
  return { name, use: text(r.use), author: text(r.author), licence: text(r.licence), source: text(r.source) };
}

function parseManifest(raw: unknown): AssetCredits {
  const r = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const list = (value: unknown) =>
    Array.isArray(value) ? value.map(toCredit).filter((c): c is AssetCredit => c !== null) : [];
  return { fonts: list(r.remote), files: list(r.files) };
}

type Load = { state: 'loading' } | { state: 'ready'; credits: AssetCredits } | { state: 'failed' };

/** The Credits screen: people and projects from content, assets from the asset manifest. */
export function Credits() {
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const overlayOpen = useStore((s) => s.session.overlays.length > 0);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${import.meta.env.BASE_URL}assets/manifest.json`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json() as Promise<unknown>;
      })
      .then((json) => setLoad({ state: 'ready', credits: parseManifest(json) }))
      .catch(() => {
        if (!controller.signal.aborted) setLoad({ state: 'failed' });
      });
    return () => controller.abort();
  }, []);

  // Escape leads back to the menu, unless an overlay is open and owns Escape.
  useEffect(() => {
    if (overlayOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') goTo('menu');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [overlayOpen]);

  return (
    <div className={styles.credits}>
      <header className={styles.header}>
        <h1 className={styles.title}>Credits</h1>
        <PixelButton variant="glass" size="sm" autoFocus onClick={() => goTo('menu')}>
          Back
        </PixelButton>
      </header>

      <PixelPanel variant="parchment" className={styles.panel} tabIndex={0} aria-label="Credits">
        {CREDITS.map((section) => (
          <section key={section.title} className={styles.section}>
            <h2 className={styles.heading}>{section.title}</h2>
            <dl className={styles.list}>
              {section.entries.map((entry) => (
                <div key={`${entry.role}-${entry.name}`} className={styles.row}>
                  <dt>{entry.role}</dt>
                  <dd>
                    {entry.url ? (
                      <a href={entry.url} target="_blank" rel="noreferrer">
                        {entry.name}
                      </a>
                    ) : (
                      entry.name
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}

        <section className={styles.section}>
          <h2 className={styles.heading}>Fonts, art and sound</h2>
          {load.state === 'loading' && <p className={styles.note}>Reading the ledger…</p>}
          {load.state === 'failed' && (
            <p className={styles.note}>The asset ledger could not be read. Check your connection and try again.</p>
          )}
          {load.state === 'ready' && (
            <>
              <dl className={styles.list}>
                {[...load.credits.fonts, ...load.credits.files].map((credit) => (
                  <div key={credit.name} className={styles.row}>
                    <dt>{credit.name}</dt>
                    <dd>
                      {credit.source ? (
                        <a href={credit.source} target="_blank" rel="noreferrer">
                          {credit.author}
                        </a>
                      ) : (
                        credit.author
                      )}
                      <span className={styles.licence}> · {credit.licence}</span>
                    </dd>
                  </div>
                ))}
              </dl>
              {load.credits.files.length === 0 && (
                <p className={styles.note}>The art and sound are placeholders drawn for Tamga until the asset packs arrive.</p>
              )}
            </>
          )}
        </section>
      </PixelPanel>
    </div>
  );
}
