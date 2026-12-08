import { ZamaSDK } from '@zama-fhe/sdk';
import { sepolia as sepoliaFhe } from '@zama-fhe/sdk/chains';
import { createConfig } from '@zama-fhe/sdk/viem';
import { web } from '@zama-fhe/sdk/web';
import { publicClient } from '../wallet/chain';
import type { Signer } from '../wallet/signer';

/*
 * The Zama SDK, built for one signer on Sepolia (PRD §11.3). Its own chunk: loaded the first time
 * a seal is made or read, never on the first page load. The Sepolia preset carries the relayer,
 * the ACL and the KMS addresses; the testnet relayer needs no key.
 */

export async function createSdk(signer: Signer): Promise<ZamaSDK> {
  const walletClient = await signer.walletClient();
  const config = createConfig({
    chains: [sepoliaFhe],
    // The encryption proof runs in a worker when the browser allows one, so the game never freezes.
    relayers: { [sepoliaFhe.id]: web({ offloadEncrypt: 'auto' }) },
    publicClient: publicClient(),
    walletClient,
  });
  return new ZamaSDK(config);
}
