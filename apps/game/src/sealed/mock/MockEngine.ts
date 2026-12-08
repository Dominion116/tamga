import type { Action, ActResult, EngineGame, OpenParams, OwnValue, RevealResult, SealedGameEngine, TableRef, TableState } from '../engine';
import type { MockRules } from './core';
import { currentBlock, freshSeed, MockTable, seeded } from './core';

let tables = 0;

/**
 * The MockEngine (PRD §6.4): each game's rules run in the browser with seeded randomness and
 * delays shaped like Sepolia's, so every waiting state can be designed and played before the
 * contracts exist. Sealed values live only in each table's `secret`, which no board can reach.
 */
export class MockEngine<G extends EngineGame, Secret> implements SealedGameEngine<G> {
  private readonly open_ = new Map<string, { table: MockTable<TableState<G>>; secret: Secret }>();

  constructor(private readonly rules: MockRules<G, Secret>) {}

  private get(ref: TableRef<G>) {
    const entry = this.open_.get(ref.id);
    if (!entry) throw new Error(`No table ${ref.id}`);
    return entry;
  }

  async open(params: OpenParams<G>): Promise<TableRef<G>> {
    tables += 1;
    const id = `${this.rules.game}-${tables}`;
    const random = seeded(freshSeed());
    const { state, secret } = this.rules.create(params, id, random, currentBlock());
    this.open_.set(id, { table: new MockTable(state, random), secret });
    return { game: this.rules.game, id };
  }

  act(ref: TableRef<G>, action: Action<G>): Promise<ActResult> {
    const { table, secret } = this.get(ref);
    return table.run(() => this.rules.act(table, secret, action));
  }

  readOwn(ref: TableRef<G>, what: OwnValue<G>): Promise<bigint | boolean> {
    const { table, secret } = this.get(ref);
    return table.run(() => this.rules.readOwn(table, secret, what));
  }

  reveal(ref: TableRef<G>): Promise<RevealResult> {
    const { table, secret } = this.get(ref);
    return table.run(() => this.rules.reveal(table, secret));
  }

  subscribe(ref: TableRef<G>, cb: (state: TableState<G>) => void): () => void {
    return this.get(ref).table.subscribe(cb);
  }

  /** Forgets a table when its board closes. */
  close(ref: TableRef<G>): void {
    this.open_.delete(ref.id);
  }
}
