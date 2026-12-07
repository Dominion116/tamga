import type { ComponentPropsWithRef, ReactNode } from 'react';
import { useId } from 'react';
import styles from './PixelPanel.module.css';

export type PanelVariant = 'glass' | 'parchment' | 'brass';

export interface PixelPanelProps extends Omit<ComponentPropsWithRef<'section'>, 'title'> {
  /** glass: cold, thin, see-through. parchment: dialogue and inventory. brass: sealed-game tables. */
  variant?: PanelVariant;
  /** An optional title bar; it also names the panel for assistive tech. */
  title?: ReactNode;
  /** Remove the inner padding (for grids and viewports that bring their own). */
  flush?: boolean;
}

/** A framed panel in one of the three frame styles of PRD §5.1. */
export function PixelPanel({
  variant = 'parchment',
  title,
  flush = false,
  className,
  children,
  ...rest
}: PixelPanelProps) {
  const titleId = useId();
  return (
    <section
      aria-labelledby={title ? titleId : undefined}
      {...rest}
      className={[styles.panel, className].filter(Boolean).join(' ')}
      data-variant={variant}
    >
      {title && (
        <header className={styles.title} id={titleId}>
          {title}
        </header>
      )}
      <div className={flush ? undefined : styles.body}>{children}</div>
    </section>
  );
}
