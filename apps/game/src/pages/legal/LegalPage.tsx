import type { ReactNode } from 'react';
import { followLink } from '../../app/route';
import { PageShell } from '../PageShell';
import { CONTACT_EMAIL } from './contact';
import styles from '../Pages.module.css';

export const UPDATED = '11 December 2026';

/** How to reach us, or plainly that the address is still to come. */
export function Contact() {
  return CONTACT_EMAIL ? (
    <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
  ) : (
    <strong>the contact address on this page, which is being set up</strong>
  );
}

/** A link to another of Tamga's pages. */
export function PageLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} onClick={followLink}>
      {children}
    </a>
  );
}

/** One column of plain text for the privacy policy and the terms. */
export function LegalPage({
  title,
  description,
  current,
  lead,
  children,
}: {
  title: string;
  description: string;
  current: string;
  lead: ReactNode;
  children: ReactNode;
}) {
  return (
    <PageShell title={title} description={description} current={current}>
      <main id="content" tabIndex={-1} className={styles.legal}>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.updated}>Last updated {UPDATED}</p>
        <div className={styles.lead}>{lead}</div>
        <div className={styles.prose}>{children}</div>
      </main>
    </PageShell>
  );
}
