import type { Action, ActResult, EngineGame, OpenParams, OwnValue, RevealResult, Stage, TableCommon, TableState, TxRecord } from '../engine';

/*
 * The machinery every mock game shares: a table's public state with its listeners, the waiting
 * stages with delays shaped like Sepolia's, and transaction records. Each game's rules
 * (longWick.ts, tidegate.ts) keep their sealed values in a closure the board never sees.
 */

/**
 * How long each stage lasts. "sepolia" matches the chain's typical timings (a block is about 12 s,
 * a public decryption a few seconds); "brisk" keeps the same stages but shorter, for playing
 * through the story. The dev menu switches between them.
 */
export type MockPace = 'brisk' | 'sepolia';
const PACES: Record<MockPace, Record<Exclude<Stage, 'ready'>, [number, number]>> = {
  brisk: { sealing: [500, 800], sending: [300, 500], confirming: [1200, 2200], unsealing: [800, 1300] },
  sepolia: { sealing: [1200, 2000], sending: [600, 1200], confirming: [9000, 14000], unsealing: [3000, 6000] },
};

let pace: MockPace = 'brisk';
export const getMockPace = (): MockPace => pace;
export function setMockPace(next: MockPace): void {
  pace = next;
}

/** A Sepolia-looking block height that moves on as the mock "mines". */
let block = 7_340_000 + Math.floor(Math.random() * 10_000);
export const currentBlock = (): number => block;

/** Seeded randomness for a table: the Moon Well's draws, the NPCs' sealed choices. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function freshSeed(): number {
  const one = new Uint32Array(1);
  crypto.getRandomValues(one);
  return one[0] ?? 1;
}

function mockHash(): `0x${string}` {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return `0x${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Waits as long as a stage lasts at the current pace, for calls outside a table. */
export function pause(stage: Exclude<Stage, 'ready'>): Promise<void> {
  const [lo, hi] = PACES[pace][stage];
  return wait(lo + Math.floor(Math.random() * (hi - lo)));
}

/** One live mock table: public state, its listeners, and the helpers rules use. */
export class MockTable<S extends TableCommon> {
  private listeners = new Set<(s: S) => void>();
  private busy = false;

  constructor(
    public state: S,
    private readonly random: () => number,
  ) {}

  subscribe(cb: (s: S) => void): () => void {
    this.listeners.add(cb);
    cb(this.state);
    return () => {
      this.listeners.delete(cb);
    };
  }

  set(patch: Partial<S> | Partial<TableCommon>): void {
    this.state = { ...this.state, ...patch } as S;
    this.listeners.forEach((cb) => cb(this.state));
  }

  /** A number from 0 to n−1, from the table's Moon Well. */
  draw(n: number): number {
    return Math.floor(this.random() * n);
  }

  chance(p: number): boolean {
    return this.random() < p;
  }

  /** Shows a waiting stage for as long as the pace says. */
  async stage(stage: Exclude<Stage, 'ready'>): Promise<void> {
    this.set({ stage });
    const [lo, hi] = PACES[pace][stage];
    await wait(lo + Math.floor(Math.random() * (hi - lo)));
  }

  /** Records a mined transaction. */
  tx(label: string, fn: string, handles = 0): TxRecord {
    block += 1 + Math.floor(Math.random() * 3);
    const record: TxRecord = { label, fn, hash: mockHash(), block, mock: true };
    this.set({ txs: [...this.state.txs, record], handles: this.state.handles + handles });
    return record;
  }

  get block(): number {
    return block;
  }

  /** Runs one action at a time, and always leaves the table ready again. */
  async run<T extends ActResult | RevealResult | bigint | boolean>(work: () => Promise<T>): Promise<T> {
    if (this.busy) throw new Error('The table is busy');
    this.busy = true;
    try {
      return await work();
    } finally {
      this.busy = false;
      this.set({ stage: 'ready' });
    }
  }
}

/** A game's mock rules: how a table starts, and what each call does to it. Secret is what stays sealed. */
export interface MockRules<G extends EngineGame, Secret> {
  game: G;
  create(params: OpenParams<G>, id: string, random: () => number, block: number): { state: TableState<G>; secret: Secret };
  act(table: MockTable<TableState<G>>, secret: Secret, action: Action<G>): Promise<ActResult>;
  readOwn(table: MockTable<TableState<G>>, secret: Secret, what: OwnValue<G>): Promise<bigint | boolean>;
  reveal(table: MockTable<TableState<G>>, secret: Secret): Promise<RevealResult>;
}
