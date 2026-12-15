import type { Hex } from 'viem';
import type { GateCall, GateOutcome, TidegateState, TxRecord } from '../engine';
import { GOODS } from '../engine';
import { COMPENSATION, FINE, GATES, TOLL } from '../mock/tidegate';
import { SealError } from '../../fhe';
import type { ChainTable } from './core';
import type { ChainRules } from './ChainEngine';

/*
 * The Tidegate on Sepolia (Tidegate.sol). Each crate's piece bit is sealed by the player; the
 * pieces through stay sealed until the last gate, when the contract unseals the count. Against
 * Grell, his call is drawn sealed before the crate is packed and his ear twitch is unsealed as a
 * tell. Against a friend (seat 1 joined from an invite), the friend makes the call and opens the
 * crate from their own wallet, and this client follows the contract until they have.
 */

const CALLS: readonly GateCall[] = ['wave', 'toll', 'inspect'];
/** Tidegate.sol's reveal kinds, and its gate outcomes by number. */
const REVEAL = { twitch: 1, call: 2, crate: 3, pieces: 4 } as const;
const OUTCOMES: readonly (GateOutcome | undefined)[] = [undefined, 'waved', 'tolled', 'honest', 'lied'];
const CALL_WORDS: Record<GateCall, string> = { wave: 'WAVES YOU ON', toll: 'ASKS A TOLL', inspect: 'INSPECTS' };
/** Tidegate.sol's phases. */
const PHASE = { pack: 1, inspector: 2, toll: 3, inspect: 4, done: 5 } as const;

interface GateLocal {
  friend: boolean;
  /** What the player sealed in each crate (their own knowledge). */
  crates: boolean[];
  /** The last finalize: the proof the run's result stands on. */
  proof: TxRecord | null;
}

type Table = ChainTable<TidegateState>;
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Waits for the friend's move: until the contract leaves `phase`, or a reveal is pending. */
async function awaitFriend(table: Table, phase: number): Promise<void> {
  table.stage('confirming');
  for (;;) {
    const t = await table.read<{ phase: number; pendingReveal: bigint; closed: boolean }>('getTable', [table.tableId]);
    if (t.phase !== phase || t.pendingReveal !== 0n || t.closed) return;
    await wait(4_000);
  }
}

/** The gate is settled on-chain: the same arithmetic here, then the next gate's tell or the count. */
async function settle(table: Table, local: GateLocal, outcome: GateOutcome): Promise<void> {
  const s = table.state;
  const piece = local.crates[s.gate] ?? false;
  const base = {
    outcomes: [...s.outcomes, outcome],
    piecesThrough: s.piecesThrough + ((outcome === 'waved' || outcome === 'tolled') && piece ? 1 : 0),
    fines: s.fines + (outcome === 'lied' ? FINE : 0),
    compensation: s.compensation + (outcome === 'honest' ? COMPENSATION : 0),
    tolls: s.tolls + (outcome === 'tolled' ? TOLL : 0),
  };
  if (outcome === 'lied') {
    table.set({ ...base, phase: 'done', result: 'lost' });
    return;
  }
  if (s.gate + 1 === GATES) {
    const opened = await table.mustFinalize('The pieces through are counted');
    local.proof = opened.tx;
    const through = Number(opened.values[0] ?? 0n);
    table.set({ ...base, piecesThrough: through, phase: 'done', result: through >= s.piecesNeeded ? 'won' : 'lost' });
    return;
  }
  let twitch = false;
  if (!local.friend) {
    const opened = await table.mustFinalize('Grell’s ear is watched');
    twitch = opened.values[0] === 1n;
  }
  table.set({ ...base, gate: s.gate + 1, phase: 'pack', call: null, twitch });
}

/** The call is public: wave settles the gate, toll and inspect wait on the player or inspector. */
async function applyCall(table: Table, local: GateLocal, call: GateCall): Promise<void> {
  table.set({ call, phase: call === 'toll' ? 'toll' : call === 'inspect' ? 'inspect' : table.state.phase });
  if (call === 'wave') await settle(table, local, 'waved');
}

export const tidegateChain: ChainRules<'tidegate', GateLocal> = {
  game: 'tidegate',

  initial: ({ seats }, id) => ({
    id,
    stage: 'ready',
    seats,
    contract: 'Tidegate',
    handles: 0,
    txs: [],
    gate: 0,
    phase: 'pack',
    twitch: false,
    declarations: [],
    call: null,
    outcomes: [],
    fines: 0,
    compensation: 0,
    tolls: 0,
    piecesThrough: 0,
    piecesNeeded: 1,
    result: null,
  }),

  async create(table, { seats }) {
    const friend = seats[1]?.kind === 'friend';
    await table.allowCoins();
    const { receipt } = await table.send(friend ? 'The gates open for a friend' : 'The gates open; Grell takes his post', 'createTable', [friend], 2);
    table.tableIdFrom(receipt);
    if (!friend) {
      const opened = await table.mustFinalize('Grell’s ear is watched');
      table.set({ twitch: opened.values[0] === 1n });
    }
    return { friend, crates: [], proof: null };
  },

  async act(table, local, action) {
    const s = table.state;
    const gate = `Gate ${s.gate + 1}`;
    const id = table.tableId;
    switch (action.type) {
      case 'pack': {
        if (s.phase !== 'pack') throw new Error('Not packing now');
        const sealed = await table.seal([{ type: 'ebool', value: action.piece }]);
        const { tx } = await table.send(`${gate}: crate sealed, labelled ${action.count} ${action.goods}`, 'pack', [
          id,
          sealed.handles[0],
          sealed.inputProof,
          GOODS.indexOf(action.goods),
          action.count,
        ], 1);
        local.crates[s.gate] = action.piece;
        table.set({ declarations: [...s.declarations, { goods: action.goods, count: action.count }], phase: 'inspector' });
        return { tx };
      }
      case 'inspector': {
        if (s.phase !== 'inspector') throw new Error('Not the inspector’s turn');
        if (local.friend) {
          await awaitFriend(table, PHASE.inspector);
          const [, , , , , lastCall] = await table.read<readonly [number, number, number, number, boolean, number]>('runState', [id]);
          const call = CALLS[lastCall] ?? 'wave';
          const made = await table.eventTx(`${gate}: ${s.seats[1]?.name ?? 'your friend'} makes the call`, 'Called');
          await applyCall(table, local, call);
          return made ? { tx: made, reveal: { label: s.seats[1]?.name ?? 'Your friend', value: CALL_WORDS[call], tx: made } } : { tx: null };
        }
        // The call may already be made and opened on an earlier try whose answer was lost on the way
        // (a dropped connection): read it from the table instead of sending the move again.
        // A wave already settled the gate on an earlier try, and what waits now is the next tell or the
        // count: carry on from the chain's GateSettled event instead of reading that reveal as the call.
        const waiting = await table.pendingKind();
        if (waiting !== null && waiting !== REVEAL.call) {
          const settled = await table.lastEvent<{ outcome: number }>('GateSettled');
          const outcome = OUTCOMES[settled?.outcome ?? 0];
          if (!outcome) throw new SealError('The last result is not on the network yet. Try again in a moment.', 'NO_REVEAL', null);
          await settle(table, local, outcome);
          return { tx: null };
        }
        const now = await table.read<{ phase: number; pendingReveal: bigint }>('getTable', [id]);
        if (now.phase !== PHASE.inspector && now.pendingReveal === 0n) {
          const [, , , , , lastCall] = await table.read<readonly [number, number, number, number, boolean, number]>('runState', [id]);
          const call = CALLS[lastCall] ?? 'wave';
          const made = await table.eventTx(`${gate}: the inspector decided`, 'Called');
          await applyCall(table, local, call);
          return made ? { tx: made, reveal: { label: s.seats[1]?.name ?? 'The inspector', value: CALL_WORDS[call], tx: made } } : { tx: null };
        }
        const { tx, opened } = await table.sendThenOpen(`${gate}: the inspector decides`, 'inspectorMove', [id], 1, `${gate}: the decision is revealed`, REVEAL.call);
        const call = CALLS[Number(opened.values[0] ?? 0n)] ?? 'wave';
        await applyCall(table, local, call);
        return { tx, reveal: { label: s.seats[1]?.name ?? 'The inspector', value: CALL_WORDS[call], tx: opened.tx } };
      }
      case 'pay': {
        if (s.phase !== 'toll') throw new Error('No toll asked');
        const { tx } = await table.send(`${gate}: fee paid`, 'payToll', [id]);
        await settle(table, local, 'tolled');
        return { tx };
      }
      case 'refuse': {
        if (s.phase !== 'toll') throw new Error('No toll asked');
        const { tx } = await table.send(`${gate}: fee refused`, 'refuseToll', [id]);
        table.set({ phase: 'inspect' });
        return { tx };
      }
      case 'ask': {
        if (s.phase !== 'inspect') throw new Error('No inspection now');
        let tx: TxRecord | null = null;
        let opened;
        if (local.friend) {
          await awaitFriend(table, PHASE.inspect);
          opened = await table.mustFinalize(`${gate}: the crate answers`);
        } else {
          // The crate may already have answered on an earlier try, whose next step then failed (the pieces
          // count, or Grell's next tell, is what waits now). That answer is in the chain's GateSettled
          // event: carry on from it, rather than reading the wrong reveal as the crate's.
          const waiting = await table.pendingKind();
          if (waiting !== null && waiting !== REVEAL.crate) {
            const settled = await table.lastEvent<{ outcome: number }>('GateSettled');
            const outcome = OUTCOMES[settled?.outcome ?? 0];
            if (!outcome) throw new SealError('The last result is not on the network yet. Try again in a moment.', 'NO_REVEAL', null);
            await settle(table, local, outcome);
            const proof = local.proof ?? table.state.txs.at(-1);
            if (!proof) return { tx: null };
            return { tx: null, reveal: { label: `${gate}: is the label true?`, value: outcome === 'lied' ? 'NO, IT IS FALSE' : 'YES, IT IS TRUE', tx: proof } };
          }
          ({ tx, opened } = await table.sendThenOpen(`${gate}: the crate is checked`, 'inspect', [id], 1, `${gate}: the crate answers`, REVEAL.crate));
        }
        const honest = opened.values[0] === 0n;
        local.proof = opened.tx;
        await settle(table, local, honest ? 'honest' : 'lied');
        return { tx, reveal: { label: `${gate}: is the label true?`, value: honest ? 'YES, IT IS TRUE' : 'NO, IT IS FALSE', tx: opened.tx } };
      }
    }
  },

  async readOwn(table, local) {
    if (local.crates[table.state.gate] === undefined) return false;
    const [piece] = await table.read<readonly [Hex, Hex]>('crateOf', [table.tableId]);
    return (await table.own(piece)) === true;
  },

  async reveal(table, local) {
    const s = table.state;
    if (s.phase !== 'done' || !local.proof) throw new Error('The gates are not finished');
    return {
      label: 'The Tidegates',
      value: `${Math.min(s.piecesThrough, s.piecesNeeded)} of ${s.piecesNeeded} machine ${s.piecesNeeded === 1 ? 'part' : 'parts'} got through. You paid ${s.fines} coins in fines and received ${s.compensation}`,
      tx: local.proof,
    };
  },
};
