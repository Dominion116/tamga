import type { KeyboardEvent, ReactNode, RefObject } from 'react';
import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { PanelVariant } from './PixelPanel';
import styles from './Modal.module.css';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** How many modals are open, so the app root stays inert until the last one closes. */
let openCount = 0;

function setAppInert(inert: boolean) {
  const root = document.getElementById('root');
  if (root) root.inert = inert;
}

export interface ModalProps {
  open: boolean;
  /** Called on Escape, on a backdrop click and by close buttons. */
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  /** Buttons along the bottom edge. */
  footer?: ReactNode;
  variant?: PanelVariant;
  /** When false, Escape and the backdrop do nothing; the footer must offer a way out. */
  dismissible?: boolean;
  /** The element focused on open; defaults to the first focusable element. */
  initialFocusRef?: RefObject<HTMLElement | null>;
  /** Widest the modal may get, in art pixels. */
  width?: number;
  /** A fixed height in art pixels (the sealed boards fill the stage); the body scrolls inside it. */
  height?: number;
}

/**
 * A dialog over everything else. Focus moves in on open, Tab cycles inside, Escape closes, focus
 * returns to whatever opened it, and the app behind is inert.
 */
export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  variant = 'parchment',
  dismissible = true,
  initialFocusRef,
  width = 200,
  height,
}: ModalProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    openCount += 1;
    setAppInert(true);

    const dialog = dialogRef.current;
    const first = initialFocusRef?.current ?? dialog?.querySelector<HTMLElement>(FOCUSABLE) ?? dialog;
    first?.focus();

    return () => {
      openCount -= 1;
      if (openCount === 0) setAppInert(false);
      previous?.focus();
    };
  }, [open, initialFocusRef]);

  if (!open) return null;

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      if (dismissible) {
        event.stopPropagation();
        onClose();
      }
      return;
    }
    if (event.key !== 'Tab') return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const items = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE));
    const first = items[0];
    const last = items[items.length - 1];
    if (!first || !last) {
      event.preventDefault();
      return;
    }
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return createPortal(
    <div
      className={styles.backdrop}
      onMouseDown={(e) => {
        if (dismissible && e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={styles.dialog}
        data-variant={variant}
        style={{
          width: `min(calc(${width} * var(--px)), calc(var(--screen-w, 100vw) - 8 * var(--px)))`,
          ...(height === undefined
            ? {}
            : { height: `min(calc(${height} * var(--px)), calc(var(--screen-h, 100dvh) - 4 * var(--px)))`, gridTemplateRows: 'auto minmax(0, 1fr) auto' }),
        }}
        onKeyDown={onKeyDown}
      >
        <header className={styles.title} id={titleId}>
          {title}
        </header>
        <div className={styles.body} style={height === undefined ? undefined : { overflow: 'auto' }}>
          {children}
        </div>
        {footer && <footer className={styles.footer}>{footer}</footer>}
      </div>
    </div>,
    document.body,
  );
}
