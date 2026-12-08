import type { Hex, WalletClient } from 'viem';
import { createWalletClient, custom } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { sepolia, sepoliaTransport } from './chain';

/*
 * Whoever signs for the player (PRD §11): the guest key on this device, or the Privy wallet.
 * Both sign silently: the guest key because it lives here, the Privy embedded wallet because its
 * wallet UIs are off after the one consent screen. Sign-in, the faucet and the FHE wrapper only
 * ever see this interface.
 */

export interface Signer {
  kind: 'guest' | 'privy';
  /** Checksummed. */
  address: Hex;
  signMessage(message: string): Promise<Hex>;
  /** A viem wallet client on Sepolia, for transactions and EIP-712 permits. */
  walletClient(): Promise<WalletClient>;
}

export function guestSigner(key: Hex): Signer {
  const account = privateKeyToAccount(key);
  let client: WalletClient | null = null;
  return {
    kind: 'guest',
    address: account.address,
    signMessage: (message) => account.signMessage({ message }),
    walletClient: async () => {
      client ??= createWalletClient({ account, chain: sepolia, transport: sepoliaTransport() });
      return client;
    },
  };
}

/** The slice of a Privy wallet this needs (kept narrow so the Privy package stays lazy). */
export interface PrivyWalletLike {
  address: string;
  sign(message: string): Promise<string>;
  switchChain(chainId: number): Promise<void>;
  getEthereumProvider(): Promise<Parameters<typeof custom>[0]>;
}

export function privySigner(wallet: PrivyWalletLike): Signer {
  let client: WalletClient | null = null;
  return {
    kind: 'privy',
    address: wallet.address as Hex,
    signMessage: async (message) => (await wallet.sign(message)) as Hex,
    walletClient: async () => {
      if (!client) {
        await wallet.switchChain(sepolia.id);
        const provider = await wallet.getEthereumProvider();
        client = createWalletClient({ account: wallet.address as Hex, chain: sepolia, transport: custom(provider) });
      }
      return client;
    },
  };
}

let current: Signer | null = null;
const listeners = new Set<() => void>();

export const getSigner = (): Signer | null => current;

export function setSigner(signer: Signer | null): void {
  current = signer;
  listeners.forEach((l) => l());
}

export function onSignerChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
