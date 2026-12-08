/*
 * Every FHE SDK error, said in the world's words (PRD §5.14), with the real one kept for the
 * Under the hood drawer. Reads the SDK error's `code` without importing the SDK, so this file
 * costs the first load nothing.
 */

export class SealError extends Error {
  constructor(
    /** What the player reads. */
    readonly inWorld: string,
    /** The SDK's code (ZamaErrorCode), or a local one. */
    readonly code: string,
    /** The original error, for Under the hood. */
    readonly raw: unknown,
  ) {
    super(inWorld);
    this.name = 'SealError';
  }

  /** The real reason, one line. */
  get detail(): string {
    return this.raw instanceof Error ? `${this.code}: ${this.raw.message}` : this.code;
  }
}

const WORDS: Record<string, string> = {
  RELAYER_REQUEST_FAILED: 'The Well is busy. Try again.',
  ENCRYPTION_FAILED: 'The wax would not take the seal. Try again.',
  ENCRYPT_OFFLOAD_UNAVAILABLE: 'The wax would not take the seal. Try again.',
  DECRYPTION_FAILED: 'Your lamp could not read the seal. Try again.',
  NOT_ENTITLED: 'This seal is not addressed to you.',
  NO_CIPHERTEXT: 'There is nothing under this seal yet.',
  SIGNING_REJECTED: 'You lifted your seal away. Nothing was sent.',
  SIGNING_FAILED: 'Your seal slipped. Try again.',
  KEYPAIR_EXPIRED: 'Your lamp needs relighting. Try again.',
  INVALID_KEYPAIR: 'Your lamp needs relighting. Try again.',
  TRANSPORT_KEY_PAIR_CHANGED: 'Your lamp needs relighting. Try again.',
  RPC_RATE_LIMITED: 'The roads are crowded. Wait a moment, then try again.',
  TRANSACTION_REVERTED: 'Ledger refused the seal.',
  TRANSACTION_OUTCOME_UNKNOWN: 'The wax is cooling longer than it should. Look again in a moment.',
  WALLET_NOT_CONNECTED: 'No seal is in your hand. Choose how you play first.',
  SIGNER_NOT_CONFIGURED: 'No seal is in your hand. Choose how you play first.',
  CHAIN_MISMATCH: 'Your seal is set for another road. Switch to Sepolia.',
  CONFIGURATION: 'The Well is not set up on this build.',
  no_wallet: 'No seal is in your hand. Choose how you play first.',
  insufficient_funds: 'Your purse is empty — top up?',
};

const looksPoor = (error: unknown): boolean =>
  error instanceof Error && (error.name === 'InsufficientFundsError' || /insufficient funds/i.test(error.message));

export function toSealError(error: unknown): SealError {
  if (error instanceof SealError) return error;
  if (looksPoor(error)) return new SealError(WORDS.insufficient_funds as string, 'insufficient_funds', error);
  const code = typeof (error as { code?: unknown })?.code === 'string' ? (error as { code: string }).code : 'unknown';
  return new SealError(WORDS[code] ?? 'Something went wrong at the Well. Try again.', code, error);
}
