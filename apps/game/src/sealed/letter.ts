import { NotGranted } from './engine';
import { pause } from './mock/core';

/**
 * The fifth seal (PRD §5.11, Board 5 step 6): asking to read it by your own lamp. On the chain
 * (Phase 12) this is a real user-decryption request that the relayer refuses, because the seal's
 * handle was only ever granted to Orrin Vale. The mock waits as the request would, and is refused
 * the same way.
 */
export async function askLastSeal(): Promise<never> {
  await pause('sending');
  await pause('unsealing');
  throw new NotGranted();
}
