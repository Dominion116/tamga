import styles from './Disclaimer.module.css';

/** The competition's required notice, word for word. Shown in the app wherever a visitor lands. */
export const DISCLAIMER = 'This project is not audited, endorsed or operated by Zama. Use at your own risk.';

export function Disclaimer({ className }: { className?: string }) {
  return <p className={[styles.disclaimer, className].filter(Boolean).join(' ')}>{DISCLAIMER}</p>;
}
