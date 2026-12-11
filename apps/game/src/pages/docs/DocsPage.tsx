import { useEffect, useState } from 'react';
import { PageShell } from '../PageShell';
import { GROUPS, SECTIONS } from './sections';
import styles from '../Pages.module.css';

/** Which of `ids` is being read: the last heading whose top has passed the upper part of the page. */
function useReading(ids: readonly string[]): string {
  const [current, setCurrent] = useState(ids[0] ?? '');
  useEffect(() => {
    const scroller = document.querySelector('[data-scroll-top]');
    if (!scroller) return;
    const update = () => {
      const line = scroller.getBoundingClientRect().top + 120;
      let found = ids[0] ?? '';
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) found = id;
      }
      setCurrent(found);
    };
    update();
    scroller.addEventListener('scroll', update, { passive: true });
    return () => scroller.removeEventListener('scroll', update);
  }, [ids]);
  return current;
}

const SECTION_IDS = SECTIONS.map((s) => s.id);
const ALL_IDS = SECTIONS.flatMap((s) => [s.id, ...s.parts.map((p) => p.id)]);

/**
 * The docs: three columns on a wide screen. On the left, every section; in the middle, the text; on
 * the right, the parts of the section being read. Narrower screens drop the right column, and
 * phones fold the left one into a contents menu at the top.
 */
export default function DocsPage() {
  const section = useReading(SECTION_IDS);
  const part = useReading(ALL_IDS);
  const active = SECTIONS.find((s) => s.id === section) ?? SECTIONS[0];

  // Opening /docs#part scrolls to it once the page is drawn.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView();
  }, []);

  const contents = GROUPS.map((group) => (
    <div key={group} className={styles.navGroup}>
      <p className={styles.navGroupTitle}>{group}</p>
      <ul>
        {SECTIONS.filter((s) => s.group === group).map((s) => (
          <li key={s.id}>
            <a href={`#${s.id}`} aria-current={s.id === section ? 'location' : undefined}>
              {s.title}
            </a>
          </li>
        ))}
      </ul>
    </div>
  ));

  return (
    <PageShell
      title="Docs"
      description="How to play Tamga, the rules of all seven games, how sealing works on Zama FHEVM, how to verify a reveal, and the contract addresses on Sepolia."
      current="/docs"
    >
      <div className={styles.docs}>
        <nav className={styles.sidebar} aria-label="Docs sections">
          {contents}
        </nav>

        <main id="content" tabIndex={-1} className={styles.article}>
          <h1 className={styles.title}>Tamga docs</h1>
          <p className={styles.lead}>How to play Tamga, how each game keeps its secrets, and how to check every result yourself.</p>
          <details className={styles.mobileNav}>
            <summary>Contents</summary>
            {contents}
          </details>
          {SECTIONS.map((s) => (
            <section key={s.id} aria-labelledby={s.id} className={styles.section}>
              <h2 id={s.id}>{s.title}</h2>
              {s.intro}
              {s.parts.map((p) => (
                <div key={p.id} className={styles.part}>
                  <h3 id={p.id}>{p.title}</h3>
                  {p.body}
                </div>
              ))}
            </section>
          ))}
        </main>

        <aside className={styles.toc} aria-label="On this page">
          {active && (
            <>
              <p className={styles.navGroupTitle}>On this page</p>
              <ul>
                <li>
                  <a href={`#${active.id}`} aria-current={part === active.id ? 'location' : undefined}>
                    {active.title}
                  </a>
                </li>
                {active.parts.map((p) => (
                  <li key={p.id} className={styles.tocPart}>
                    <a href={`#${p.id}`} aria-current={part === p.id ? 'location' : undefined}>
                      {p.title}
                    </a>
                  </li>
                ))}
              </ul>
            </>
          )}
        </aside>
      </div>
    </PageShell>
  );
}
