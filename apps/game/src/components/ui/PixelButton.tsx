import type { ComponentPropsWithRef, MouseEvent, ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { Glyph } from './Glyph';
import styles from './PixelButton.module.css';

export type ButtonVariant = 'candle' | 'glass' | 'parchment';

/** Forces a visual state, for the #dev design page only. */
export type ButtonDemoState = 'hover' | 'pressed' | 'focus';

export interface PixelButtonProps extends ComponentPropsWithRef<'button'> {
  variant?: ButtonVariant;
  size?: 'md' | 'sm';
  /** A leading glyph or icon. */
  icon?: ReactNode;
  demoState?: ButtonDemoState;
  /** Let the button be pressed again at once. By default it is dimmed after a press, so a double-click does nothing twice. */
  repeat?: boolean;
}

/** How long a pressed button stays spent when its handler finishes at once. */
const SPENT_MS = 900;

/**
 * The game's button (PRD §5.1): idle, hover (raised 1 px plus a highlight), pressed (down 1 px, no
 * shadow) and an always-visible dashed focus ring. Disabled buttons stay focusable, so a tooltip
 * can say why they are locked; they are dimmed, show a lock glyph and ignore clicks. A pressed button
 * is spent for a moment too (dimmed, no lock): until its handler's promise settles, or for a short
 * while if the handler is not async, so a double-click or an impatient second click does nothing.
 */
export function PixelButton({
  variant = 'candle',
  size = 'md',
  icon,
  demoState,
  repeat = false,
  disabled,
  className,
  children,
  onClick,
  type = 'button',
  ...rest
}: PixelButtonProps) {
  const [spent, setSpent] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (disabled || spent) {
      event.preventDefault();
      return;
    }
    const result: unknown = onClick?.(event);
    if (repeat || !onClick) return;
    setSpent(true);
    const release = () => {
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setSpent(false), SPENT_MS);
    };
    if (result instanceof Promise) void result.then(release, release);
    else release();
  };

  return (
    <button
      {...rest}
      type={type}
      className={[styles.button, className].filter(Boolean).join(' ')}
      data-variant={variant}
      data-size={size}
      data-demo={demoState}
      aria-disabled={disabled || spent || undefined}
      data-spent={spent || undefined}
      onClick={handleClick}
    >
      {disabled ? <Glyph name="lock" /> : icon}
      {children !== undefined && <span className={styles.label}>{children}</span>}
    </button>
  );
}
