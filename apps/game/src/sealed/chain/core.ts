import type { ClearValue } from '@zama-fhe/sdk';
import type { Abi, Hex, TransactionReceipt } from 'viem';
import { BaseError, ContractFunctionRevertedError, parseEventLogs, UserRejectedRequestError } from 'viem';
import type { EncryptInput } from '../../fhe';
import { decryptOwn, encrypt, publicDecrypt, SealError } from '../../fhe';
import { toSealError } from '../../fhe/errors';
import { publicClient, sepolia } from '../../wallet/chain';
import { getSigner } from '../../wallet/signer';
import type { Stage, TableCommon, TxRecord } from '../engine';
import { NotGranted } from '../engine';

/*
 * The machinery every ChainEngine game shares (PRD §6.4): a table's public state with its
 * listeners, as on the mock, but every stage is a real one. A sealed input is encrypted by the
 * Zama SDK; a transaction is sent by the player's signer and waited for; a reveal is the
 * contract's pending handles, public-decrypted through the relayer and finalized on-chain, where
 * FHE.checkSignatures checks the KMS proof. That finalize transaction is what VERIFIED stands on.
 */

/** The contracts' custom errors, in the world's words. */
const REVERTS: Record<string, string> = {
  RevealPending: 'The bell is still ringing for the last seal. Wait for it.',
  WrongPhase: 'Not yet: the table is waiting on something else.',
  NotHost: 'Only the one who called the table may do that.',
  NotYourTurn: 'It is not your turn.',
  NotYourSeat: 'That seat is not yours.',
  NotTheInspector: 'Only the inspector may open a crate.',
  TableIsClosed: 'This table is finished.',
  AlreadyFinalized: 'That seal was already opened.',
  SeatTaken: 'Someone already sits there.',
  TooSoon: 'Your purse was filled today already.',
};

/** Any failure on the way to the chain, as a SealError the frame can show. */
export function toChainError(error: unknown): Error {
  if (error instanceof SealError || error instanceof NotGranted) return error;
  if (error instanceof BaseError) {
    if (error.walk((e) => e instanceof UserRejectedRequestError)) {
      return new SealError('You lifted your seal away. Nothing was sent.', 'SIGNING_REJECTED', error);
    }
    const reverted = error.walk((e) => e instanceof ContractFunctionRevertedError);
    if (reverted instanceof ContractFunctionRevertedError) {
      const name = reverted.data?.errorName ?? '';
      return new SealError(REVERTS[name] ?? 'Ledger refused the seal.', name || 'TRANSACTION_REVERTED', error);
    }
    if (/insufficient funds/i.test(error.message)) return toSealError(error);
    if (/HTTP request failed|timed out|fetch failed|Failed to fetch/i.test(error.message)) {
      return new SealError('The roads to the Square are closed. Try again in a moment.', 'NETWORK', error);
    }
  }
  return toSealError(error);
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** A public cleartext as a number: booleans are 0 or 1. */
function asBigint(value: ClearValue): bigint {
  if (typeof value === 'boolean') return value ? 1n : 0n;
  if (typeof value === 'bigint') return value;
  if (typeof value === 'string') return BigInt(value);
  throw new SealError('The bell rang but no value came. Try again.', 'NO_CIPHERTEXT', null);
}

/** Looks a handle up in a result keyed by handles, whatever their case. */
function byHandle<T>(record: Readonly<Record<string, T>>, handle: string): T | undefined {
  if (handle in record) return record[handle];
  const lower = handle.toLowerCase();
  const key = Object.keys(record).find((k) => k.toLowerCase() === lower);
  return key === undefined ? undefined : record[key];
}

export interface Sent {
  receipt: TransactionReceipt;
  tx: TxRecord;
}

export interface Opened {
  /** The cleartexts, in the order of the reveal's handles. */
  values: bigint[];
  /** The finalize transaction: the proof checked on-chain. */
  tx: TxRecord;
}

/** One table on a contract: its public state, its listeners, and the chain calls rules use. */
export class ChainTable<S extends TableCommon> {
  private listeners = new Set<(s: S) => void>();
  private busy = false;
  /** The contract's table id, once createTable is mined. */
  tableId = 0n;

  constructor(
    public state: S,
    readonly address: Hex,
    readonly abi: Abi,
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

  stage(stage: Stage): void {
    this.set({ stage });
  }

  /** Runs one call at a time, and always leaves the table ready again. Errors come out in the world's words. */
  async run<T>(work: () => Promise<T>): Promise<T> {
    if (this.busy) throw new SealError('The table is busy. Wait for the bell.', 'BUSY', null);
    this.busy = true;
    try {
      return await work();
    } catch (error) {
      throw toChainError(error);
    } finally {
      this.busy = false;
      this.set({ stage: 'ready' });
    }
  }

  /** Reads the contract. */
  read<T>(functionName: string, args: readonly unknown[] = []): Promise<T> {
    return publicClient().readContract({ address: this.address, abi: this.abi, functionName, args } as never) as Promise<T>;
  }

  /** Sends a transaction from the player's seal and waits for it to be mined. */
  async send(label: string, functionName: string, args: readonly unknown[], handles = 0): Promise<Sent> {
    const signer = getSigner();
    if (!signer) throw new SealError('No seal is in your hand. Choose how you play first.', 'no_wallet', null);
    const wallet = await signer.walletClient();
    this.stage('sending');
    const hash = await wallet.writeContract({
      address: this.address,
      abi: this.abi,
      functionName,
      args,
      account: wallet.account ?? signer.address,
      chain: sepolia,
    } as never);
    this.stage('confirming');
    const receipt = await publicClient().waitForTransactionReceipt({ hash, timeout: 240_000 });
    if (receipt.status !== 'success') throw new SealError('Ledger refused the seal.', 'TRANSACTION_REVERTED', receipt);
    const tx: TxRecord = { label, fn: `${functionName}()`, hash, block: Number(receipt.blockNumber), mock: false };
    this.set({ txs: [...this.state.txs, tx], handles: this.state.handles + handles });
    return { receipt, tx };
  }

  /**
   * Another seat's transaction (a friend's call), found by its event for this table since the
   * table's last recorded block, and recorded like the player's own.
   */
  async eventTx(label: string, eventName: string): Promise<TxRecord | null> {
    const fromBlock = BigInt(this.state.txs.at(-1)?.block ?? 0);
    const logs = (await publicClient().getContractEvents({
      address: this.address,
      abi: this.abi,
      eventName,
      args: { tableId: this.tableId },
      fromBlock,
    } as never)) as unknown as { transactionHash: Hex; blockNumber: bigint }[];
    const last = logs.at(-1);
    if (!last) return null;
    const tx: TxRecord = { label, fn: eventName, hash: last.transactionHash, block: Number(last.blockNumber), mock: false };
    this.set({ txs: [...this.state.txs, tx] });
    return tx;
  }

  /** The table id from a createTable receipt's TableCreated event. */
  tableIdFrom(receipt: TransactionReceipt): bigint {
    const [created] = parseEventLogs({ abi: this.abi, logs: receipt.logs, eventName: 'TableCreated' } as never) as unknown as {
      args: { tableId: bigint };
    }[];
    if (!created) throw new SealError('The table was not set. Try again.', 'NO_TABLE', receipt);
    this.tableId = created.args.tableId;
    return this.tableId;
  }

  /** Seals values for this contract, bound to the player's address. */
  async seal(values: readonly EncryptInput[]): Promise<{ handles: readonly Hex[]; inputProof: Hex }> {
    this.stage('sealing');
    return encrypt(this.address, values);
  }

  /** Reads a value by the player's own lamp. A refusal is NotGranted: the seal is not addressed to them. */
  async own(handle: Hex): Promise<ClearValue> {
    this.stage('unsealing');
    try {
      return await decryptOwn(handle, this.address);
    } catch (error) {
      if (error instanceof SealError && (error.code === 'NOT_ENTITLED' || error.code === 'NO_CIPHERTEXT')) throw new NotGranted();
      throw error;
    }
  }

  /**
   * Opens the table's pending reveal, if any: public decryption through the relayer (retried while
   * the coprocessor catches up), then finalize on-chain. Null when nothing is pending.
   */
  async finalize(label: string): Promise<Opened | null> {
    const table = await this.read<{ pendingReveal: bigint }>('getTable', [this.tableId]);
    const revealId = table.pendingReveal;
    if (revealId === 0n) return null;
    const handles = await this.read<readonly Hex[]>('revealHandles', [revealId]);
    this.stage('unsealing');
    let opened: Awaited<ReturnType<typeof publicDecrypt>> | null = null;
    for (let attempt = 0; !opened; attempt += 1) {
      try {
        opened = await publicDecrypt(handles);
      } catch (error) {
        if (attempt >= 23) throw error;
        await wait(5_000);
      }
    }
    const { tx } = await this.send(label, 'finalize', [revealId, opened.abiEncoded, opened.proof]);
    const values = handles.map((h) => asBigint(byHandle(opened.values, h)));
    return { values, tx };
  }

  /** Like finalize, for a reveal the rules know is pending. */
  async mustFinalize(label: string): Promise<Opened> {
    const opened = await this.finalize(label);
    if (!opened) throw new SealError('There was no seal to open.', 'NO_REVEAL', null);
    return opened;
  }
}
