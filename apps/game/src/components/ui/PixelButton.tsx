import type { ComponentPropsWithRef, MouseEvent, ReactNode } from 'react';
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
}

/**
 * The game's button (PRD §5.1): idle, hover (raised 1 px plus a highlight), pressed (down 1 px, no
 * shadow) and an always-visible dashed focus ring. Disabled buttons stay focusable, so a tooltip
 * can say why they are locked; they are dimmed, show a lock glyph and ignore clicks.
 */
export function PixelButton({
  variant = 'candle',
  size = 'md',
  icon,
  demoState,
  disabled,
  className,
  children,
  onClick,
  type = 'button',
  ...rest
}: PixelButtonProps) {
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (disabled) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };

  return (
    <button
      {...rest}
      type={type}
      className={[styles.button, className].filter(Boolean).join(' ')}
      data-variant={variant}
      data-size={size}
      data-demo={demoState}
      aria-disabled={disabled || undefined}
      onClick={handleClick}
    >
      {disabled ? <Glyph name="lock" /> : icon}
      {children !== undefined && <span className={styles.label}>{children}</span>}
    </button>
  );
}
