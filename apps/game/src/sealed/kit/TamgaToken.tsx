import type { ReactNode } from 'react';
import { Glyph } from '../../components/ui';
import styles from './kit.module.css';

export type TokenState = 'sealed' | 'reading' | 'revealed';

interface TamgaTokenProps {
  state: TokenState;
  /** For assistive tech: what the token is ("The wick", "Gate 2 crate"). */
  label: string;
  /** Shown once revealed, or inside the glow while reading. */
  value?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * A sealed value (PRD §5.11): oxblood wax, the brass tamga pressed in, and a slow pulse. Reading
 * it by your own lamp warms it; revealing it breaks the wax and shows the value.
 */
export function TamgaToken({ state, label, value, size = 'md' }: TamgaTokenProps) {
  const spoken = state === 'revealed' ? `${label}: ${typeof value === 'string' ? value : 'unsealed'}` : `${label}: sealed`;
  return (
    <span className={styles.token} data-state={state} data-size={size} role="img" aria-label={spoken}>
      {state === 'revealed' ? <span className={styles.tokenValue}>{value}</span> : <Glyph name="tamgaSmall" />}
    </span>
  );
}
