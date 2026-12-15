import { contractsDeployed } from '@tamga/shared';
import { apiEnabled } from '../net/config';
import { topUp } from '../wallet/account';
import { balanceOf, publicClient } from '../wallet/chain';
import { ensureCoins, STAKED_GAMES } from '../wallet/cusdt';
import { getSigner } from '../wallet/signer';
import type { Action, ActResult, EngineGame, OpenParams, OwnValue, RevealResult, SealedGameEngine, TableRef, TableState } from './engine';
import { appraisalRules } from './mock/appraisal';
import { giftRingRules } from './mock/giftRing';
import { granaryRules } from './mock/granary';
import { lanternfallRules } from './mock/lanternfall';
import { lanternVoteRules } from './mock/lanternVote';
import { longWickRules } from './mock/longWick';
import type { MockRules } from './mock/core';
import { MockEngine } from './mock/MockEngine';
import { tidegateRules } from './mock/tidegate';
import type { TableMode } from './trouble';
import { reportTrouble, setTableMode } from './trouble';

/*
 * The engines the boards use (PRD §6.4). Each table chooses when it opens: on Sepolia through the
 * ChainEngine when this build has the contracts, a seal is in hand, the chain answers and the
 * purse has gas; otherwise on the MockEngine, the stand-in, and the table's frame says so. The
 * boards never know which.
 */

/** The dev menu's switch: play every table on the stand-in. */
let forceStandIn = false;
export const getForceStandIn = (): boolean => forceStandIn;
export function setForceStandIn(on: boolean): void {
  forceStandIn = on;
}

type Engine<G extends EngineGame> = SealedGameEngine<G> & { close(ref: TableRef<G>): void };

type ChainModule = typeof import('./chain');
let chainModule: Promise<ChainModule | null> | null = null;

/**
 * The blockchain code is its own file, fetched when the first table opens. A flaky connection, or a
 * tab left open across an update (the old file is gone), makes that fetch fail; unhandled, the table
 * never opened and the board sat empty. So it is tried three times, and if it still fails the table
 * is played in practice mode and says why.
 */
function loadChain(): Promise<ChainModule | null> {
  chainModule ??= (async () => {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        return await import('./chain');
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 1500));
      }
    }
    chainModule = null;
    return null;
  })();
  return chainModule;
}

/**
 * The gas one table of each game takes, from the scripted rounds on the mock (docs/contracts-gas.md),
 * rounded up. A table goes to Sepolia only when the purse covers it at today's gas price, with
 * half again to spare, so a table never runs dry halfway through a round.
 */
export const ROUND_GAS: Record<EngineGame, bigint> = {
  longWick: 20_000_000n,
  tidegate: 9_000_000n,
  granary: 8_000_000n,
  lanternVote: 2_000_000n,
  lanternfall: 88_000_000n,
  appraisal: 2_200_000n,
  giftRing: 15_000_000n,
};

/** The wei a table of this game needs in the purse, at the current gas price. */
async function purseNeed(game: EngineGame): Promise<bigint> {
  const price = await publicClient().getGasPrice().catch(() => 1_000_000_000n);
  return (ROUND_GAS[game] * price * 3n) / 2n;
}

/** Why a table plays on the stand-in, or null to play on the chain. */
async function standInReason(game: EngineGame): Promise<{ mode: TableMode; words: string | null } | null> {
  if (forceStandIn) return { mode: 'standIn', words: null };
  if (!contractsDeployed) return { mode: 'standIn', words: null };
  const signer = getSigner();
  if (!signer) return { mode: 'standIn', words: 'You are playing in practice mode. To play on the live network, choose “Play as guest” or sign in.' };
  const chain = await loadChain();
  if (!chain) {
    return { mode: 'offline', words: 'The live network code could not be loaded, so you are playing in practice mode. Reload the page to try again.' };
  }
  if (!(await chain.chainReachable())) return { mode: 'offline', words: 'The network can’t be reached, so you are playing in practice mode.' };
  const need = await purseNeed(game);
  const short = (wei: bigint | null) => wei === null || wei < need;
  let wei = await balanceOf(signer.address).catch(() => null);
  if (short(wei) && apiEnabled) {
    // A fresh guest (the Judge's Path), or a purse run low: the faucet's drip may still be on the
    // road. Ask once, quietly, and wait for it rather than falling back at once. (The faucet gives
    // once a day, so a refused ask just ends the wait sooner.)
    reportTrouble({ words: 'Getting free test funds for you. This can take a minute…', detail: 'waiting for the faucet' });
    let refused = false;
    void topUp({ quiet: true }).then(
      (sent) => (refused = !sent),
      () => (refused = true),
    );
    for (let i = 0; i < 9 && short(wei) && !refused; i += 1) {
      await new Promise((r) => setTimeout(r, 5_000));
      wei = await balanceOf(signer.address).catch(() => null);
    }
  }
  if (wei === 0n || wei === null) {
    return { mode: 'offline', words: 'You have no test funds, so you are playing in practice mode. Top up in Settings → Account to play on the live network.' };
  }
  if (wei < need) {
    return { mode: 'offline', words: 'You don’t have enough test funds for this game, so you are playing in practice mode. Top up in Settings → Account.' };
  }
  // A game that plays for coins needs some: cUSDT in the wallet, or a drip from the faucet, waited for.
  if (STAKED_GAMES.includes(game)) {
    reportTrouble({ words: 'Getting your coins ready. This can take a minute…', detail: 'reading the cUSDT balance' });
    if (!(await ensureCoins())) {
      return { mode: 'offline', words: 'You have no coins to play with, so you are playing in practice mode. Try again in a little while.' };
    }
  }
  return null;
}

class SwitchEngine<G extends EngineGame> implements Engine<G> {
  /** Which engine each open table lives on. */
  private readonly by = new Map<string, Engine<G>>();

  constructor(
    private readonly game: G,
    private readonly mock: MockEngine<G, unknown>,
  ) {}

  private of(ref: TableRef<G>): Engine<G> {
    return this.by.get(ref.id) ?? this.mock;
  }

  async open(params: OpenParams<G>): Promise<TableRef<G>> {
    const reason = await standInReason(this.game);
    let engine: Engine<G> = this.mock;
    if (!reason) {
      const chain = await loadChain();
      engine = (chain?.chainEngine(this.game) as Engine<G> | null | undefined) ?? this.mock;
    }
    setTableMode(engine === this.mock ? (reason?.mode ?? 'standIn') : 'chain');
    if (reason?.words) reportTrouble({ words: reason.words, detail: reason.mode });
    const ref = await engine.open(params);
    this.by.set(ref.id, engine);
    return ref;
  }

  act(ref: TableRef<G>, action: Action<G>): Promise<ActResult> {
    return this.of(ref).act(ref, action);
  }

  readOwn(ref: TableRef<G>, what: OwnValue<G>): Promise<bigint | boolean> {
    return this.of(ref).readOwn(ref, what);
  }

  reveal(ref: TableRef<G>): Promise<RevealResult> {
    return this.of(ref).reveal(ref);
  }

  subscribe(ref: TableRef<G>, cb: (state: TableState<G>) => void): () => void {
    return this.of(ref).subscribe(ref, cb);
  }

  /** Where the table sits on Sepolia (for a friend's invite), or null on the stand-in. */
  async chainSeat(ref: TableRef<G>): Promise<{ contract: string; tableId: bigint } | null> {
    const engine = this.of(ref) as Engine<G> & { chainSeat?: (r: TableRef<G>) => Promise<{ contract: string; tableId: bigint }> };
    return engine.chainSeat ? engine.chainSeat(ref) : null;
  }

  close(ref: TableRef<G>): void {
    this.of(ref).close(ref);
    this.by.delete(ref.id);
  }
}

const switched = <G extends EngineGame>(game: G, rules: MockRules<G, never>) =>
  new SwitchEngine(game, new MockEngine(rules) as unknown as MockEngine<G, unknown>);

export const engines = {
  longWick: switched('longWick', longWickRules as MockRules<'longWick', never>),
  tidegate: switched('tidegate', tidegateRules as MockRules<'tidegate', never>),
  granary: switched('granary', granaryRules as MockRules<'granary', never>),
  lanternVote: switched('lanternVote', lanternVoteRules as MockRules<'lanternVote', never>),
  lanternfall: switched('lanternfall', lanternfallRules as MockRules<'lanternfall', never>),
  appraisal: switched('appraisal', appraisalRules as MockRules<'appraisal', never>),
  giftRing: switched('giftRing', giftRingRules as MockRules<'giftRing', never>),
};
