import type { Abi } from 'viem';
import type { ContractName } from '@tamga/shared';
import { appraisalAbi, contractAddress, giftRingAbi, granaryAbi, lanternfallAbi, longWickAbi, tidegateAbi } from '@tamga/shared';
import type { EngineGame } from '../engine';
import { publicClient } from '../../wallet/chain';
import { appraisalChain } from './appraisal';
import type { ChainRules } from './ChainEngine';
import { ChainEngine } from './ChainEngine';
import { giftRingChain } from './giftRing';
import { granaryChain, lanternVoteChain } from './granary';
import { lanternfallChain } from './lanternfall';
import { longWickChain } from './longWick';
import { tidegateChain } from './tidegate';

/*
 * The ChainEngines, one per game, in their own lazily loaded chunk (with the ABIs and the Zama
 * wrapper behind them): the first page load never pays for the chain.
 */

const GAMES: { [G in EngineGame]: { contract: ContractName; abi: Abi; rules: ChainRules<G, never> } } = {
  longWick: { contract: 'LongWick', abi: longWickAbi as Abi, rules: longWickChain as ChainRules<'longWick', never> },
  tidegate: { contract: 'Tidegate', abi: tidegateAbi as Abi, rules: tidegateChain as ChainRules<'tidegate', never> },
  granary: { contract: 'Granary', abi: granaryAbi as Abi, rules: granaryChain as ChainRules<'granary', never> },
  lanternVote: { contract: 'Granary', abi: granaryAbi as Abi, rules: lanternVoteChain as ChainRules<'lanternVote', never> },
  lanternfall: { contract: 'Lanternfall', abi: lanternfallAbi as Abi, rules: lanternfallChain as ChainRules<'lanternfall', never> },
  appraisal: { contract: 'Appraisal', abi: appraisalAbi as Abi, rules: appraisalChain as ChainRules<'appraisal', never> },
  giftRing: { contract: 'GiftRing', abi: giftRingAbi as Abi, rules: giftRingChain as ChainRules<'giftRing', never> },
};

const made = new Map<EngineGame, ChainEngine<EngineGame, unknown>>();

/** The game's ChainEngine, or null when its contract is not deployed on this build. */
export function chainEngine<G extends EngineGame>(game: G): ChainEngine<G, unknown> | null {
  const existing = made.get(game);
  if (existing) return existing as unknown as ChainEngine<G, unknown>;
  const spec = GAMES[game];
  const address = contractAddress(spec.contract);
  if (!address) return null;
  const engine = new ChainEngine(spec.rules as unknown as ChainRules<G, unknown>, address, spec.abi);
  made.set(game, engine as unknown as ChainEngine<EngineGame, unknown>);
  return engine;
}

/** Whether Sepolia answers within a few seconds. */
export async function chainReachable(): Promise<boolean> {
  try {
    const block = await Promise.race([
      publicClient().getBlockNumber(),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), 6_000)),
    ]);
    return block > 0n;
  } catch {
    return false;
  }
}
