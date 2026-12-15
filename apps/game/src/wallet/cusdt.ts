import { tokenAddress } from '@tamga/shared';
import type { Address, Hex } from 'viem';
import { decryptOwn } from '../fhe';
import { api } from '../net/api';
import { apiEnabled } from '../net/config';
import { getSession } from '../net/session';
import { setCoins } from '../state/actions';
import { getSigner } from './signer';
import { publicClient } from './chain';

/*
 * The games' coins are cUSDT, Zama's Confidential USDT (Mock) on Sepolia: an ERC-7984 token whose balances are
 * sealed. A coin is 0.1 of it. The player reads their own balance by their own lamp (a private decryption), and
 * lets each game move their coins once, with setOperator. Nothing here is public: not the balance, not the stakes.
 */

/** One coin, in the token's base units (6 decimals): 0.1 cUSDT. */
export const COIN = 100_000n;

export const ERC7984_ABI = [
  { type: 'function', name: 'confidentialBalanceOf', stateMutability: 'view', inputs: [{ name: 'account', type: 'address' }], outputs: [{ name: '', type: 'bytes32' }] },
  { type: 'function', name: 'isOperator', stateMutability: 'view', inputs: [{ name: 'holder', type: 'address' }, { name: 'spender', type: 'address' }], outputs: [{ name: '', type: 'bool' }] },
  { type: 'function', name: 'setOperator', stateMutability: 'nonpayable', inputs: [{ name: 'operator', type: 'address' }, { name: 'until', type: 'uint48' }], outputs: [] },
] as const;

const ZERO_HANDLE = `0x${'0'.repeat(64)}`;

/** The player's coins, read privately: null if the token is not set up or the read failed. */
export async function coinBalance(owner: Address): Promise<number | null> {
  const token = tokenAddress();
  if (!token) return null;
  try {
    const handle = (await publicClient().readContract({ address: token, abi: ERC7984_ABI, functionName: 'confidentialBalanceOf', args: [owner] })) as Hex;
    if (handle === ZERO_HANDLE) return 0;
    const clear = await decryptOwn(handle, token);
    return Number(BigInt(clear as bigint | number | string) / COIN);
  } catch {
    return null;
  }
}

/** Whether `game` may already move the player's coins. */
export async function isCoinOperator(owner: Address, game: Address): Promise<boolean> {
  const token = tokenAddress();
  if (!token) return true;
  return (await publicClient().readContract({ address: token, abi: ERC7984_ABI, functionName: 'isOperator', args: [owner, game] })) as boolean;
}

/** Reads the player's coins and shows them in the purse. Quiet when it cannot. */
export async function refreshCoins(): Promise<void> {
  const signer = getSigner();
  if (!signer) return;
  const coins = await coinBalance(signer.address as Address);
  if (coins !== null) setCoins(coins);
}

/** The games that play for coins on the live network. The rest still count coins in the browser. */
export const STAKED_GAMES: readonly string[] = ['longWick', 'tidegate', 'giftRing'];

/**
 * Makes sure the player has coins to play with: enough cUSDT in their wallet, or a drip from the faucet,
 * waited for while it lands. False when there are none and none came.
 */
export async function ensureCoins(minCoins = 10): Promise<boolean> {
  const signer = getSigner();
  if (!signer || !tokenAddress()) return true;
  const owner = signer.address as Address;
  let have = await coinBalance(owner);
  if (have === null) return true; // The balance could not be read: do not block the game on it.
  if (have >= minCoins) {
    setCoins(have);
    return true;
  }
  const session = getSession();
  if (session && apiEnabled) {
    await api.coins(session.token, session.address).catch(() => undefined);
    for (let i = 0; i < 14; i += 1) {
      await new Promise((r) => setTimeout(r, 5_000));
      have = (await coinBalance(owner)) ?? have;
      if (have >= minCoins) break;
    }
  }
  setCoins(have);
  return have >= 1;
}
