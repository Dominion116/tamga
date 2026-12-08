import { ConfirmDialog } from '../ui';

interface ConsentDialogProps {
  open: boolean;
  /** "Sign in" or "Upgrade". */
  action: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * The one consent screen (PRD §11.1), shown before the first sign-in: after it, the account's
 * wallet signs game moves and reading permits without asking each time.
 */
export function ConsentDialog({ open, action, onConfirm, onCancel }: ConsentDialogProps) {
  return (
    <ConfirmDialog open={open} title="Before you sign in" confirmLabel={action} cancelLabel="Not now" onConfirm={onConfirm} onCancel={onCancel}>
      Tamga will sign game moves for you on Sepolia testnet. Your account gets a wallet that seals your moves without asking each time.
      It holds only test coin, which has no value. Privy keeps your sign-in; the game keeps only an id.
    </ConfirmDialog>
  );
}
