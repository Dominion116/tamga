import type { ReactNode } from 'react';
import { useRef } from 'react';
import { Glyph } from './Glyph';
import { Modal } from './Modal';
import { PixelButton } from './PixelButton';

export interface ConfirmDialogProps {
  open: boolean;
  title: ReactNode;
  children: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** danger: a destructive choice. Focus starts on Cancel so Enter never destroys by accident. */
  tone?: 'default' | 'danger';
  onConfirm: () => void;
  onCancel: () => void;
}

/** A yes/no question. Escape and the backdrop count as Cancel. */
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'default',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);

  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      initialFocusRef={tone === 'danger' ? cancelRef : confirmRef}
      footer={
        <>
          <PixelButton ref={cancelRef} variant="parchment" onClick={onCancel}>
            {cancelLabel}
          </PixelButton>
          <PixelButton
            ref={confirmRef}
            variant="candle"
            icon={tone === 'danger' ? <Glyph name="bang" /> : undefined}
            onClick={onConfirm}
          >
            {confirmLabel}
          </PixelButton>
        </>
      }
    >
      {children}
    </Modal>
  );
}
