import type { ClearValue, EncryptInput, ZamaSDK } from '@zama-fhe/sdk';
import type { Hex } from 'viem';
import { getSigner, onSignerChange } from '../wallet/signer';
import { SealError, toSealError } from './errors';

/*
 * The FHE client wrapper (PRD §11.3). One SDK per session and signer, created lazily the first
 * time it is needed; a new signer (sign-in, upgrade) gets a new one. Every error comes out as a
 * SealError, in the world's words, with the real one attached.
 *
 * The 3.x SDK builds the input itself (it replaces createEncryptedInput().add8()…encrypt() from
 * the older relayer SDK): pass typed values, get handles and one input proof.
 */

export type { EncryptInput } from '@zama-fhe/sdk';
export { SealError } from './errors';

let sdk: Promise<ZamaSDK> | null = null;
let sdkFor: string | null = null;

onSignerChange(() => {
  const next = getSigner()?.address ?? null;
  if (next === sdkFor) return;
  void sdk?.then((s) => s.terminate()).catch(() => undefined);
  sdk = null;
  sdkFor = null;
});

async function fhe(): Promise<{ sdk: ZamaSDK; user: Hex }> {
  const signer = getSigner();
  if (!signer) throw new SealError('You are not signed in. Choose “Play as guest” or sign in first.', 'no_wallet', null);
  let pending = sdk;
  if (!pending || sdkFor !== signer.address) {
    const made = import('./client').then((m) => m.createSdk(signer));
    sdk = pending = made;
    sdkFor = signer.address;
    // A failed start is not kept: the next call tries again.
    made.catch(() => {
      if (sdk !== made) return;
      sdk = null;
      sdkFor = null;
    });
  }
  return { sdk: await pending, user: signer.address };
}

export interface Sealed {
  /** One handle per value, in order. */
  handles: readonly Hex[];
  inputProof: Hex;
}

/** Seals values for a contract, bound to the player's address. */
export async function encrypt(contract: Hex, values: readonly EncryptInput[]): Promise<Sealed> {
  try {
    const { sdk: zama, user } = await fhe();
    const result = await zama.encrypt({ values, contractAddress: contract, userAddress: user });
    return { handles: result.encryptedValues, inputProof: result.inputProof };
  } catch (error) {
    throw toSealError(error);
  }
}

/** Reads a value sealed to the player, by their own lamp (user decryption, EIP-712 permit signed silently). */
export async function decryptOwn(handle: Hex, contract: Hex): Promise<ClearValue> {
  try {
    const { sdk: zama } = await fhe();
    const values = await zama.decryption.decryptValues([{ encryptedValue: handle, contractAddress: contract }]);
    return values[handle];
  } catch (error) {
    throw toSealError(error);
  }
}

export interface Unsealed {
  values: Readonly<Record<Hex, ClearValue>>;
  /** For the contract's finalize call. */
  abiEncoded: Hex;
  proof: Hex;
}

/** Opens values made public (the bell rings): cleartexts and the proof for finalize. */
export async function publicDecrypt(handles: readonly Hex[]): Promise<Unsealed> {
  try {
    const { sdk: zama } = await fhe();
    const result = await zama.decryption.decryptPublicValues([...handles]);
    return { values: result.clearValues, abiEncoded: result.abiEncodedClearValues, proof: result.decryptionProof };
  } catch (error) {
    throw toSealError(error);
  }
}

/**
 * The Phase 10 smoke test: one live encrypt against Sepolia's relayer. Any contract address will
 * do for the proof; nothing is sent on-chain.
 */
export async function smokeTest(): Promise<{ handle: Hex; proofBytes: number; ms: number }> {
  const started = performance.now();
  const signer = getSigner();
  const sealed = await encrypt(signer?.address ?? '0x0000000000000000000000000000000000000001', [{ type: 'euint8', value: 7n }]);
  const handle = sealed.handles[0];
  if (!handle) throw new SealError('Your move could not be sealed. Try again.', 'ENCRYPTION_FAILED', null);
  return { handle, proofBytes: (sealed.inputProof.length - 2) / 2, ms: Math.round(performance.now() - started) };
}
