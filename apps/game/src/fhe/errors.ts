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
  RELAYER_REQUEST_FAILED: 'The server is busy. Try again.',
  ENCRYPTION_FAILED: 'Your move could not be sealed. Try again.',
  ENCRYPT_OFFLOAD_UNAVAILABLE: 'Your move could not be sealed. Try again.',
  DECRYPTION_FAILED: 'That could not be opened. Try again.',
  NOT_ENTITLED: 'This seal is not addressed to you.',
  NO_CIPHERTEXT: 'There is nothing to show yet.',
  SIGNING_REJECTED: 'You cancelled. Nothing was sent.',
  SIGNING_FAILED: 'Your move could not be signed. Try again.',
  KEYPAIR_EXPIRED: 'Your private view has expired. Try again.',
  INVALID_KEYPAIR: 'Your private view has expired. Try again.',
  TRANSPORT_KEY_PAIR_CHANGED: 'Your private view has expired. Try again.',
  RPC_RATE_LIMITED: 'The network is busy. Wait a moment, then try again.',
  TRANSACTION_REVERTED: 'That move was not accepted.',
  TRANSACTION_OUTCOME_UNKNOWN: 'This is taking longer than usual. Check again in a moment.',
  WALLET_NOT_CONNECTED: 'You are not signed in. Choose “Play as guest” or sign in first.',
  SIGNER_NOT_CONFIGURED: 'You are not signed in. Choose “Play as guest” or sign in first.',
  CHAIN_MISMATCH: 'Your wallet is on the wrong network. Switch to Sepolia.',
  CONFIGURATION: 'This is not set up in this version of the game.',
  no_wallet: 'You are not signed in. Choose “Play as guest” or sign in first.',
  insufficient_funds: 'You have no test funds left. Top up in Settings → Account.',
};

const looksPoor = (error: unknown): boolean =>
  error instanceof Error && (error.name === 'InsufficientFundsError' || /insufficient funds/i.test(error.message));

export function toSealError(error: unknown): SealError {
  if (error instanceof SealError) return error;
  if (looksPoor(error)) return new SealError(WORDS.insufficient_funds as string, 'insufficient_funds', error);
  const code = typeof (error as { code?: unknown })?.code === 'string' ? (error as { code: string }).code : 'unknown';
  return new SealError(WORDS[code] ?? 'Something went wrong. Try again.', code, error);
}
