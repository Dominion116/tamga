import type { Abi, Hex } from 'viem';
import type { Action, ActResult, EngineGame, OpenParams, OwnValue, RevealResult, SealedGameEngine, TableRef, TableState } from '../engine';
import { reportTrouble } from '../trouble';
import { ChainTable } from './core';

/**
 * A game's rules on the chain: the table's first public state, how it is created on the contract,
 * and what each call sends. `Local` is what the player's own client knows and keeps (what it
 * sealed itself), never anything it could not read.
 */
export interface ChainRules<G extends EngineGame, Local> {
  game: G;
  initial(params: OpenParams<G>, id: string): TableState<G>;
  /** Sends createTable (and settles any reveal it starts). */
  create(table: ChainTable<TableState<G>>, params: OpenParams<G>): Promise<Local>;
  act(table: ChainTable<TableState<G>>, local: Local, action: Action<G>): Promise<ActResult>;
  readOwn(table: ChainTable<TableState<G>>, local: Local, what: OwnValue<G>): Promise<bigint | boolean>;
  reveal(table: ChainTable<TableState<G>>, local: Local): Promise<RevealResult>;
}

let tables = 0;

interface Entry<G extends EngineGame, Local> {
  table: ChainTable<TableState<G>>;
  /** Resolves once the table exists on the contract. */
  ready: Promise<Local>;
}

/**
 * The ChainEngine (PRD §6.4): the same interface the boards already use, played on Sepolia.
 * Opening returns at once, with the table showing its creation stages; every later call waits
 * for the table to exist. Failures are reported to the table's frame in the world's words.
 */
export class ChainEngine<G extends EngineGame, Local> implements SealedGameEngine<G> {
  private readonly open_ = new Map<string, Entry<G, Local>>();

  constructor(
    private readonly rules: ChainRules<G, Local>,
    private readonly address: Hex,
    private readonly abi: Abi,
  ) {}

  private get(ref: TableRef<G>): Entry<G, Local> {
    const entry = this.open_.get(ref.id);
    if (!entry) throw new Error(`No table ${ref.id}`);
    return entry;
  }

  private async guard<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      if (error instanceof Error && error.name !== 'NotGranted') {
        reportTrouble({ words: error.message, detail: 'detail' in error ? String((error as { detail: unknown }).detail) : error.name });
      }
      throw error;
    }
  }

  async open(params: OpenParams<G>): Promise<TableRef<G>> {
    tables += 1;
    const id = `${this.rules.game}-chain-${tables}`;
    const table = new ChainTable(this.rules.initial(params, id), this.address, this.abi);
    const ready = this.guard(() => table.run(() => this.rules.create(table, params)));
    // A failed creation is shown on the frame; the board stays on its first state.
    ready.catch(() => undefined);
    this.open_.set(id, { table, ready });
    return { game: this.rules.game, id };
  }

  act(ref: TableRef<G>, action: Action<G>): Promise<ActResult> {
    const { table, ready } = this.get(ref);
    return this.guard(async () => {
      const local = await ready;
      return table.run(() => this.rules.act(table, local, action));
    });
  }

  readOwn(ref: TableRef<G>, what: OwnValue<G>): Promise<bigint | boolean> {
    const { table, ready } = this.get(ref);
    return this.guard(async () => {
      const local = await ready;
      return table.run(() => this.rules.readOwn(table, local, what));
    });
  }

  reveal(ref: TableRef<G>): Promise<RevealResult> {
    const { table, ready } = this.get(ref);
    return this.guard(async () => {
      const local = await ready;
      return table.run(() => this.rules.reveal(table, local));
    });
  }

  /** The table on the contract (for a friend's invite), once it exists. */
  async chainSeat(ref: TableRef<G>): Promise<{ contract: Hex; tableId: bigint }> {
    const { table, ready } = this.get(ref);
    await ready;
    return { contract: this.address, tableId: table.tableId };
  }

  subscribe(ref: TableRef<G>, cb: (state: TableState<G>) => void): () => void {
    return this.get(ref).table.subscribe(cb);
  }

  close(ref: TableRef<G>): void {
    this.open_.delete(ref.id);
  }
}
