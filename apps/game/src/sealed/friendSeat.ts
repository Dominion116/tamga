import { tidegateAbi } from '@tamga/shared';
import type { Hex } from 'viem';
import { toSealError } from '../fhe/errors';
import { api } from '../net/api';
import { getSession } from '../net/session';
import { playAsGuest, topUp } from '../wallet/account';
import { balanceOf, publicClient, sepolia } from '../wallet/chain';
import { getSigner } from '../wallet/signer';
import type { GateCall, GateOutcome } from './engine';
import { GOODS } from './engine';

/*
 * The friend's side of a Tidegate invite (PRD §5.11 Board 2, Phase 12): open the link, play as a
 * guest, take the inspector's seat on-chain (joinSeat), and make the calls from this wallet. The
 * friend sees the slates and the one bit an inspection unseals, never inside a crate. The host's
 * client finalizes every reveal, so the friend only ever sends their own moves.
 */

const PHASES = { pack: 1, inspector: 2, toll: 3, inspect: 4, done: 5 } as const;
const CALL_CODES: Record<GateCall, number> = { wave: 0, toll: 1, inspect: 2 };
const OUTCOMES: Record<number, GateOutcome> = { 1: 'waved', 2: 'tolled', 3: 'honest', 4: 'lied' };
/** About a day of Sepolia blocks: an invite lasts 24 hours. */
const LOOKBACK = 7_200n;

export interface Seat {
  contract: Hex;
  tableId: bigint;
  host: string;
}

export interface SeatView {
  gate: number;
  phase: 'pack' | 'inspector' | 'toll' | 'inspect' | 'unsealing' | 'done';
  declarations: { goods: string; count: number }[];
  outcomes: GateOutcome[];
  result: 'won' | 'lost' | null;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function until<T>(read: () => Promise<T | null> | T | null, ms: number, every = 1_500): Promise<T | null> {
  const end = Date.now() + ms;
  for (;;) {
    const value = await read();
    if (value !== null) return value;
    if (Date.now() > end) return null;
    await wait(every);
  }
}

async function send(contract: Hex, functionName: string, args: readonly unknown[]): Promise<void> {
  const signer = getSigner();
  if (!signer) throw new Error('You are not signed in.');
  const wallet = await signer.walletClient();
  try {
    const hash = await wallet.writeContract({ address: contract, abi: tidegateAbi, functionName, args, account: wallet.account ?? signer.address, chain: sepolia } as never);
    const receipt = await publicClient().waitForTransactionReceipt({ hash, timeout: 240_000 });
    if (receipt.status !== 'success') throw new Error('That move was not accepted.');
  } catch (error) {
    throw toSealError(error);
  }
}

/** From the invite code to a seat at the table: guest, the Square, gas, then joinSeat on-chain. */
export async function takeSeat(code: string, step: (words: string) => void): Promise<Seat> {
  step('Reading the invite…');
  const invite = await api.getInvite(code);
  if (invite.seat === 'taken') throw new Error('Someone else has already joined this game.');

  if (!getSigner()) playAsGuest();
  step('Setting up your guest account…');
  const session = await until(() => {
    const signer = getSigner();
    return signer ? getSession({ address: signer.address }) : null;
  }, 75_000);
  if (!session) throw new Error('The server did not answer. Try the link again in a minute.');
  await api.joinInvite(session.token, code);

  const signer = getSigner()!;
  if ((await balanceOf(signer.address)) === 0n) {
    step('Getting free test funds for you. This can take a minute…');
    await topUp({ quiet: true });
    const funded = await until(async () => ((await balanceOf(signer.address)) > 0n ? true : null), 120_000, 5_000);
    if (!funded) throw new Error('You still have no test funds. Top up in Settings → Account, then open the link again.');
  }

  const contract = invite.contract as Hex;
  const tableId = BigInt(invite.tableId);
  const [, who] = (await publicClient().readContract({ address: contract, abi: tidegateAbi, functionName: 'seatOf', args: [tableId, 1] })) as readonly [number, Hex];
  if (who.toLowerCase() !== signer.address.toLowerCase()) {
    step('Joining the game as the inspector…');
    await send(contract, 'joinSeat', [tableId, 1]);
  }
  return { contract, tableId, host: invite.host };
}

/** The table as the inspector sees it: slates, outcomes and the phase, all public. */
export async function readSeat({ contract, tableId }: Seat): Promise<SeatView> {
  const client = publicClient();
  const table = (await client.readContract({ address: contract, abi: tidegateAbi, functionName: 'getTable', args: [tableId] })) as {
    phase: number;
    pendingReveal: bigint;
    closed: boolean;
  };
  const run = (await client.readContract({ address: contract, abi: tidegateAbi, functionName: 'runState', args: [tableId] })) as readonly [
    number,
    number,
    number,
    number,
    boolean,
    number,
    number,
    boolean,
  ];
  const latest = await client.getBlockNumber();
  const fromBlock = latest > LOOKBACK ? latest - LOOKBACK : 0n;
  const events = (name: string) =>
    client.getContractEvents({ address: contract, abi: tidegateAbi, eventName: name, args: { tableId }, fromBlock } as never) as unknown as Promise<
      { args: Record<string, number> }[]
    >;
  const [declared, settled] = await Promise.all([events('Declared'), events('GateSettled')]);
  const result = run[6] === 1 ? 'won' : run[6] === 2 ? 'lost' : null;
  const phase: SeatView['phase'] =
    table.closed || table.phase === PHASES.done
      ? table.pendingReveal !== 0n
        ? 'unsealing'
        : 'done'
      : table.pendingReveal !== 0n
        ? 'unsealing'
        : table.phase === PHASES.inspector
          ? 'inspector'
          : table.phase === PHASES.toll
            ? 'toll'
            : table.phase === PHASES.inspect
              ? 'inspect'
              : 'pack';
  return {
    gate: run[0],
    phase,
    declarations: declared.map((e) => ({ goods: GOODS[e.args.goods ?? 0] ?? 'goods', count: e.args.count ?? 0 })),
    outcomes: settled.map((e) => OUTCOMES[e.args.outcome ?? 0]).filter((o): o is GateOutcome => o !== undefined),
    result,
  };
}

export async function makeCall(seat: Seat, call: GateCall): Promise<void> {
  await send(seat.contract, 'inspectorChoose', [seat.tableId, CALL_CODES[call]]);
}

/** Opens the crate: its one bit is made public, and the courier's client unseals it. */
export async function openCrate(seat: Seat): Promise<void> {
  await send(seat.contract, 'inspect', [seat.tableId]);
}

export { toSealError };
