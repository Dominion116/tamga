import { useCallback, useEffect, useRef, useState } from 'react';
import type { Action, ActResult, EngineGame, OpenParams, OwnValue, RevealResult, TableRef, TableState } from '../engine';
import { NotGranted } from '../engine';
import type { MockEngine } from '../mock/MockEngine';

/** The engine a board talks to: the switch between the ChainEngine and the MockEngine (engines.ts). */
type Engine<G extends EngineGame> = Pick<MockEngine<G, unknown>, 'open' | 'act' | 'readOwn' | 'reveal' | 'subscribe' | 'close'>;

export interface Table<G extends EngineGame> {
  ref: TableRef<G> | null;
  state: TableState<G> | null;
  busy: boolean;
  act(action: Action<G>): Promise<ActResult | undefined>;
  readOwn(what: OwnValue<G>): Promise<bigint | boolean | undefined>;
  reveal(): Promise<RevealResult | undefined>;
}

/**
 * Opens a table on mount (or rejoins `existing`), follows its public state, and runs one call at a
 * time. The table is forgotten on unmount unless `keep` says it lives on (the Gift Ring, whose ring
 * waits overnight while Wren carries the gifts).
 */
export function useTable<G extends EngineGame>(
  engine: Engine<G>,
  params: () => OpenParams<G>,
  options: { existing?: TableRef<G> | null; keep?: boolean; onOpen?: (ref: TableRef<G>) => void } = {},
): Table<G> {
  const [ref, setRef] = useState<TableRef<G> | null>(null);
  const [state, setState] = useState<TableState<G> | null>(null);
  const [busy, setBusy] = useState(false);
  const opts = useRef(options);
  const makeParams = useRef(params);

  useEffect(() => {
    let alive = true;
    let opened: TableRef<G> | null = null;
    let off: (() => void) | null = null;
    const join = (r: TableRef<G>) => {
      opened = r;
      if (!alive) {
        if (!opts.current.keep) engine.close(r);
        return;
      }
      setRef(r);
      off = engine.subscribe(r, setState);
      opts.current.onOpen?.(r);
    };
    const existing = opts.current.existing;
    if (existing) join(existing);
    else void engine.open(makeParams.current()).then(join);
    return () => {
      alive = false;
      off?.();
      if (opened && !opts.current.keep) engine.close(opened);
    };
  }, [engine]);

  const guarded = useCallback(
    async <T,>(work: (r: TableRef<G>) => Promise<T>): Promise<T | undefined> => {
      if (!ref) return undefined;
      setBusy(true);
      try {
        return await work(ref);
      } catch (error) {
        // A refusal is the answer a board asks for (the Appraisal's own card); anything else is
        // already on the table's frame in the world's words, and the board simply stays ready.
        if (error instanceof NotGranted) throw error;
        console.warn(error);
        return undefined;
      } finally {
        setBusy(false);
      }
    },
    [ref],
  );

  return {
    ref,
    state,
    busy,
    act: (action) => guarded((r) => engine.act(r, action)),
    readOwn: (what) => guarded((r) => engine.readOwn(r, what)),
    reveal: () => guarded((r) => engine.reveal(r)),
  };
}

/** Whether a table is free for the next call: nothing pending, nothing in flight. */
export const idle = <G extends EngineGame>(t: Table<G>): boolean => !t.busy && t.state?.stage === 'ready';
