import type { Address, PublicClient } from 'viem';
import { createPublicClient, formatEther, http } from 'viem';
import { sepolia } from 'viem/chains';
import { SEPOLIA_RPC_URL } from '../net/config';

/** Sepolia reads (PRD §11): balances now, the sealed tables in Phase 12. One client per page. */

export { sepolia };

let client: PublicClient | null = null;

export function publicClient(): PublicClient {
  client ??= createPublicClient({ chain: sepolia, transport: http(SEPOLIA_RPC_URL) }) as PublicClient;
  return client;
}

export const sepoliaTransport = () => http(SEPOLIA_RPC_URL);

export async function balanceOf(address: string): Promise<bigint> {
  return publicClient().getBalance({ address: address as Address });
}

/** "0.010": three decimals is enough to see a drip land, and fits the brass counter. */
export function formatPurse(wei: bigint): string {
  const [whole = '0', fraction = ''] = formatEther(wei).split('.');
  return `${whole}.${fraction.padEnd(3, '0').slice(0, 3)}`;
}

/** "0x1a2B…9fE0" */
export const shortAddress = (address: string): string => `${address.slice(0, 6)}…${address.slice(-4)}`;

export const explorerAddress = (address: string): string => `https://sepolia.etherscan.io/address/${address}`;
