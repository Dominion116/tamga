import { contractAddress, waxAbi } from '@tamga/shared';
import type { Hex } from 'viem';
import { getSigner } from '../wallet/signer';
import { NotGranted } from './engine';
import { pause } from './mock/core';

/**
 * The fifth seal (PRD §5.11, Board 5 step 6): asking to read it by your own lamp.
 *
 * On Sepolia this is a real user-decryption request for a handle the player was never granted:
 * the Wax ledger's sealed total, which the contract keeps to itself and shows only to its keeper
 * (Wax.discloseSupply). The relayer checks the ACL and refuses; that refusal is what the letter
 * shows. Without the chain (no contracts on this build, no seal in hand, the roads closed), the
 * stand-in waits as the request would, and is refused the same way.
 */
export async function askLastSeal(): Promise<never> {
  const wax = contractAddress('Wax');
  if (wax && getSigner()) {
    try {
      const [{ publicClient }, { decryptOwn }] = await Promise.all([import('../wallet/chain'), import('../fhe')]);
      const handle = (await publicClient().readContract({ address: wax, abi: waxAbi, functionName: 'confidentialTotalSupply' })) as Hex;
      await decryptOwn(handle, wax);
    } catch {
      // The refusal (or any failure on the way) is the same answer: not addressed to you.
      throw new NotGranted();
    }
    // A handle that opened would mean the ACL granted it: never expected; still, the seal stays shut.
    throw new NotGranted();
  }
  await pause('sending');
  await pause('unsealing');
  throw new NotGranted();
}
