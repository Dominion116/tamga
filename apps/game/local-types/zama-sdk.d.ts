// A loose stand-in for @zama-fhe/sdk, for the local typecheck only (no sibling has it; see
// CLAUDE.md). Vercel's build checks against the real package. Covers what src/fhe uses.
declare module '@zama-fhe/sdk' {
  import type { Address, Hex } from 'viem';
  export type EncryptedValue = Hex;
  // As in the real package: its 8, 16 and 32-bit numbers come back as plain numbers, the larger ones as bigints.
  export type ClearValue = boolean | number | bigint | string | undefined;
  export type EncryptInput =
    | { readonly type: 'euint8' | 'euint16' | 'euint32' | 'euint64' | 'euint128' | 'euint256'; readonly value: bigint }
    | { readonly type: 'ebool'; readonly value: boolean | 1n | 0n }
    | { readonly type: 'eaddress'; readonly value: Address };
  export interface EncryptResult {
    readonly encryptedValues: readonly EncryptedValue[];
    inputProof: Hex;
  }
  export interface DecryptPublicValuesResult {
    readonly clearValues: Record<EncryptedValue, ClearValue>;
    abiEncodedClearValues: Hex;
    decryptionProof: Hex;
  }
  export interface ZamaConfig {
    readonly __zamaConfig: true;
  }
  export class ZamaSDK {
    constructor(config: ZamaConfig);
    encrypt(params: { values: readonly EncryptInput[]; contractAddress: Address; userAddress: Address }): Promise<EncryptResult>;
    readonly decryption: {
      decryptValues(inputs: { encryptedValue: EncryptedValue; contractAddress: Address }[]): Promise<Record<EncryptedValue, ClearValue>>;
      decryptPublicValues(values: EncryptedValue[]): Promise<DecryptPublicValuesResult>;
    };
    terminate(): void;
  }
}
declare module '@zama-fhe/sdk/viem' {
  import type { PublicClient, WalletClient } from 'viem';
  import type { ZamaConfig } from '@zama-fhe/sdk';
  import type { FheChain } from '@zama-fhe/sdk/chains';
  import type { WebRelayerConfig } from '@zama-fhe/sdk/web';
  export function createConfig(params: {
    chains: readonly [FheChain, ...FheChain[]];
    relayers: Record<number, WebRelayerConfig>;
    publicClient: PublicClient;
    walletClient: WalletClient;
  }): ZamaConfig;
}
declare module '@zama-fhe/sdk/web' {
  export interface WebRelayerConfig {
    readonly __webRelayer: true;
  }
  export function web(options?: { offloadEncrypt?: 'auto' | boolean; timeout?: number }): WebRelayerConfig;
}
declare module '@zama-fhe/sdk/chains' {
  export interface FheChain {
    readonly id: number;
    readonly relayerUrl: string;
  }
  export const sepolia: FheChain & { readonly id: 11155111 };
}
