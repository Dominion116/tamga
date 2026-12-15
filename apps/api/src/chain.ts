import type { Hex } from 'viem';
import { createPublicClient, createWalletClient, http, verifyMessage } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { sepolia } from 'viem/chains';
import type { Config } from './config.js';
import type { Address } from './store/types.js';

/*
 * What the API asks of Sepolia (PRD §10.1): checking a guest's signature, and the faucet's balance
 * and transfers. Behind an interface so the route tests can stand in for the chain.
 */

export interface Chain {
  /** Whether `signature` is `address` signing `message` (EIP-191). Needs no network. */
  verifySignature(address: Address, message: string, signature: Hex): Promise<boolean>;
  /** Null when the faucet is off (no key configured). */
  faucet: Faucet | null;
}

export interface Faucet {
  address: Address;
  balance(): Promise<bigint>;
  /** Sends Sepolia ETH and returns the transaction hash once the network has accepted it. */
  send(to: Address, amountWei: bigint): Promise<Hex>;
  /** Mints the day's sealed Wax (Wax.drip); absent when no Wax contract is configured. */
  mintWax?(to: Address): Promise<Hex>;
  /** Wraps a drip of test USDT into confidential cUSDT for `to`: the coins the games are played for. */
  mintCoins?(to: Address): Promise<Hex>;
}

/** Wax.drip(address): the faucet is the contract's minter. */
const WAX_ABI = [
  { type: 'function', name: 'drip', stateMutability: 'nonpayable', inputs: [{ name: 'to', type: 'address' }], outputs: [] },
] as const;

/**
 * Zama's confidential USDT (Mock) on Sepolia, an ERC-7984 wrapper over a test USDT that anyone can mint. The
 * faucet wallet holds the test USDT and has approved the wrapper; each drip wraps 5 of it (50 coins) for the player.
 */
const CUSDT_ADDRESS = '0x4E7B06D78965594eB5EF5414c357ca21E1554491' as Hex;
const COINS_DRIP = 5_000_000n;
const WRAPPER_ABI = [
  { type: 'function', name: 'wrap', stateMutability: 'nonpayable', inputs: [{ name: 'to', type: 'address' }, { name: 'amount', type: 'uint256' }], outputs: [{ name: '', type: 'bytes32' }] },
] as const;

export async function verifySignature(address: Address, message: string, signature: Hex): Promise<boolean> {
  try {
    return await verifyMessage({ address, message, signature });
  } catch {
    // A malformed signature is simply not a valid one.
    return false;
  }
}

export function sepoliaChain(config: Config): Chain {
  if (!config.FAUCET_PRIVATE_KEY || !config.SEPOLIA_RPC_URL) return { verifySignature, faucet: null };
  const account = privateKeyToAccount(config.FAUCET_PRIVATE_KEY as Hex);
  const transport = http(config.SEPOLIA_RPC_URL);
  const reader = createPublicClient({ chain: sepolia, transport });
  const wallet = createWalletClient({ account, chain: sepolia, transport });
  return {
    verifySignature,
    faucet: {
      address: account.address.toLowerCase() as Address,
      balance: () => reader.getBalance({ address: account.address }),
      send: (to, amountWei) => wallet.sendTransaction({ to, value: amountWei }),
      mintCoins: (to: Address) => wallet.writeContract({ address: CUSDT_ADDRESS, abi: WRAPPER_ABI, functionName: 'wrap', args: [to, COINS_DRIP] }),
      ...(config.WAX_ADDRESS
        ? { mintWax: (to: Address) => wallet.writeContract({ address: config.WAX_ADDRESS as Hex, abi: WAX_ABI, functionName: 'drip', args: [to] }) }
        : {}),
    },
  };
}
