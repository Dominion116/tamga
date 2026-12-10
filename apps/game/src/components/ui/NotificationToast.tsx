import { createPortal } from 'react-dom';
import type { GlyphName } from './Glyph';
import { Glyph } from './Glyph';
import type { Toast, ToastTone } from './toast';
import { toast, useToasts } from './toast';
import styles from './NotificationToast.module.css';

/** Each tone has its own glyph and word, so it never depends on colour alone. */
const TONE: Record<ToastTone, { glyph: GlyphName; word: string }> = {
  info: { glyph: 'info', word: 'Note' },
  success: { glyph: 'check', word: 'Done' },
  warning: { glyph: 'bang', word: 'Careful' },
  danger: { glyph: 'cross', word: 'Problem' },
};

interface NotificationToastProps {
  toast: Toast;
  onDismiss?: () => void;
}

/** One notification card. Usually rendered by ToastViewport, not by hand. */
export function NotificationToast({ toast: item, onDismiss }: NotificationToastProps) {
  const tone = TONE[item.tone];
  return (
    <div
      className={styles.toast}
      data-tone={item.tone}
      onMouseEnter={() => toast.hold(item.id)}
      onMouseLeave={() => toast.release(item.id)}
      onFocus={() => toast.hold(item.id)}
      onBlur={() => toast.release(item.id)}
    >
      <span className={styles.badge}>
        <Glyph name={tone.glyph} />
        <span className="visually-hidden">{tone.word}:</span>
      </span>
      <div className={styles.text}>
        <p className={styles.title}>{item.title}</p>
        {item.body && <p className={styles.body}>{item.body}</p>}
      </div>
      {onDismiss && (
        <button type="button" className={styles.close} onClick={onDismiss} aria-label="Dismiss">
          <Glyph name="cross" />
        </button>
      )}
    </div>
  );
}

/** Mount once at the app root. Toasts stack at the top right and are announced politely. */
export function ToastViewport() {
  const toasts = useToasts();
  return createPortal(
    <div className={styles.viewport} role="status" aria-live="polite">
      {toasts.map((t) => (
        <NotificationToast key={t.id} toast={t} onDismiss={() => toast.dismiss(t.id)} />
      ))}
    </div>,
    document.body,
  );
}
