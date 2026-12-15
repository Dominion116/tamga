import type { ClearValue } from '@zama-fhe/sdk';
import type { Abi, Hex, TransactionReceipt } from 'viem';
import { BaseError, ContractFunctionRevertedError, parseEventLogs, UserRejectedRequestError } from 'viem';
import type { EncryptInput } from '../../fhe';
import { decryptOwn, encrypt, publicDecrypt, SealError } from '../../fhe';
import { toSealError } from '../../fhe/errors';
import { publicClient, sepolia } from '../../wallet/chain';
import { tokenAddress } from '@tamga/shared';
import { ERC7984_ABI, isCoinOperator } from '../../wallet/cusdt';
import { getSigner } from '../../wallet/signer';
import type { Stage, TableCommon, TxRecord } from '../engine';
import { NotGranted } from '../engine';
import { clearTrouble, reportTrouble } from '../trouble';

/*
 * The machinery every ChainEngine game shares (PRD §6.4): a table's public state with its
 * listeners, as on the mock, but every stage is a real one. A sealed input is encrypted by the
 * Zama SDK; a transaction is sent by the player's signer and waited for; a reveal is the
 * contract's pending handles, public-decrypted through the relayer and finalized on-chain, where
 * FHE.checkSignatures checks the KMS proof. That finalize transaction is what VERIFIED stands on.
 */

/** The contracts' custom errors, in the world's words. */
const REVERTS: Record<string, string> = {
  RevealPending: 'The last result is still being checked. Please wait.',
  WrongPhase: 'You can’t do that yet.',
  NotHost: 'Only the person who started this game can do that.',
  NotYourTurn: 'It is not your turn.',
  NotYourSeat: 'That is not your place in this game.',
  NotTheInspector: 'Only the inspector can check a crate.',
  TableIsClosed: 'This game is finished.',
  AlreadyFinalized: 'That result was already revealed.',
  SeatTaken: 'Someone has already joined.',
  TooSoon: 'You already topped up today.',
};

/** Any failure on the way to the chain, as a SealError the frame can show. */
export function toChainError(error: unknown): Error {
  if (error instanceof SealError || error instanceof NotGranted) return error;
  if (error instanceof BaseError) {
    if (error.walk((e) => e instanceof UserRejectedRequestError)) {
      return new SealError('You cancelled. Nothing was sent.', 'SIGNING_REJECTED', error);
    }
    const reverted = error.walk((e) => e instanceof ContractFunctionRevertedError);
    if (reverted instanceof ContractFunctionRevertedError) {
      const name = reverted.data?.errorName ?? '';
      return new SealError(REVERTS[name] ?? 'That move was not accepted.', name || 'TRANSACTION_REVERTED', error);
    }
    if (/insufficient funds/i.test(error.message)) return toSealError(error);
    if (/HTTP request failed|timed out|fetch failed|Failed to fetch/i.test(error.message)) {
      return new SealError('The network can’t be reached. Try again in a moment.', 'NETWORK', error);
    }
  }
  return toSealError(error);
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * How long a reveal is waited for: Zama's relayer is a test service and sometimes slow or briefly
 * down, and a table cannot go on until its reveal is opened (the contract refuses every new move),
 * so the game keeps trying for ten minutes, and says so after twenty seconds. (By time, not by
 * attempts: each attempt can take a while, because Zama's own library retries inside it.)
 */
const OPEN_TRIES = 120;
const OPEN_RETRY_MS = 5_000;
const SAY_SLOW_MS = 20_000;

/**
 * Zama's SDK gives its 8, 16 and 32-bit values back as plain JavaScript numbers and only the larger
 * ones as bigints. Everything the game reads is a bigint, a boolean or an address, so numbers become
 * bigints at the door (here and in `own`). Missing this once made every reveal with small numbers,
 * like the Long Wick's log, fail in the game after it had already finished on-chain.
 */
function normalized(value: ClearValue): Exclude<ClearValue, number> {
  return typeof value === 'number' ? BigInt(value) : value;
}

/** A public cleartext as a number: booleans are 0 or 1. */
function asBigint(value: ClearValue): bigint {
  if (typeof value === 'boolean') return value ? 1n : 0n;
  if (typeof value === 'number') return BigInt(value);
  if (typeof value === 'bigint') return value;
  if (typeof value === 'string') return BigInt(value);
  throw new SealError('No result came back. Try again.', 'NO_CIPHERTEXT', null);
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
    if (this.busy) throw new SealError('Please wait for the last move to finish.', 'BUSY', null);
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
  send(label: string, functionName: string, args: readonly unknown[], handles = 0): Promise<Sent> {
    return this.transact(this.address, this.abi, label, functionName, args, handles);
  }

  /**
   * Lets this game move the player's coins (cUSDT), once: ERC-7984's setOperator, good for a week. The game
   * charges stakes, tolls and gifts from the player's own balance, and pays prizes back, all sealed.
   */
  async allowCoins(): Promise<void> {
    const token = tokenAddress();
    const signer = getSigner();
    if (!token || !signer) return;
    if (await isCoinOperator(signer.address as Hex, this.address)) return;
    const until = Math.floor(Date.now() / 1000) + 7 * 24 * 3600;
    await this.transact(token, ERC7984_ABI as unknown as Abi, 'The game may move your coins', 'setOperator', [this.address, until]);
  }

  private async transact(address: Hex, abi: Abi, label: string, functionName: string, args: readonly unknown[], handles = 0): Promise<Sent> {
    const signer = getSigner();
    if (!signer) throw new SealError('You are not signed in. Choose “Play as guest” or sign in first.', 'no_wallet', null);
    const wallet = await signer.walletClient();
    this.stage('sending');
    const hash = await wallet.writeContract({
      address,
      abi,
      functionName,
      args,
      account: wallet.account ?? signer.address,
      chain: sepolia,
    } as never);
    this.stage('confirming');
    // The transaction is already sent: a dropped connection while waiting must not look like a failed
    // move (a retry would send it again, or find the table already moved on). Keep asking for this hash.
    let receipt: TransactionReceipt | null = null;
    for (let tries = 0; !receipt; tries += 1) {
      try {
        receipt = await publicClient().waitForTransactionReceipt({ hash, timeout: 240_000 });
      } catch (error) {
        if (tries >= 6) throw error;
        await wait(3_000);
      }
    }
    if (receipt.status !== 'success') throw new SealError('That move was not accepted.', 'TRANSACTION_REVERTED', receipt);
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
    // Nothing is sent yet, so a busy or unreachable server is safe to ask again a few times.
    for (let tries = 0; ; tries += 1) {
      try {
        return await encrypt(this.address, values);
      } catch (error) {
        const code = error instanceof SealError ? error.code : '';
        if (tries >= 3 || !['RELAYER_REQUEST_FAILED', 'ENCRYPT_OFFLOAD_UNAVAILABLE', 'NETWORK'].includes(code)) throw error;
        await wait(3_000);
      }
    }
  }

  /** Reads a value by the player's own lamp. A refusal is NotGranted: the seal is not addressed to them. */
  async own(handle: Hex): Promise<Exclude<ClearValue, number>> {
    this.stage('unsealing');
    try {
      return normalized(await decryptOwn(handle, this.address));
    } catch (error) {
      if (error instanceof SealError && (error.code === 'NOT_ENTITLED' || error.code === 'NO_CIPHERTEXT')) throw new NotGranted();
      throw error;
    }
  }

  /**
   * Opens the table's pending reveal, if any: public decryption through the relayer (retried while
   * the coprocessor catches up), then finalize on-chain. Null when nothing is pending.
   */
  async finalize(label: string, expectReveal = false): Promise<Opened | null> {
    // The public node behind the game's reads is several servers, and one can be a block behind: right
    // after the move is mined, it may not show the new reveal yet (the id, or its handles). Decrypting
    // an empty list "works" and sends empty values, which the contract refuses (BadCleartexts), so a
    // reveal that is expected is waited for, and one with no handles is never decrypted.
    let revealId = 0n;
    let handles: readonly Hex[] = [];
    for (let look = 0; look < 12; look += 1) {
      const table = await this.read<{ pendingReveal: bigint }>('getTable', [this.tableId]);
      revealId = table.pendingReveal;
      if (revealId !== 0n) {
        handles = await this.read<readonly Hex[]>('revealHandles', [revealId]);
        if (handles.length > 0) break;
      } else if (!expectReveal) {
        return null;
      }
      await wait(1500);
    }
    if (revealId === 0n && !expectReveal) return null;
    if (revealId === 0n || handles.length === 0) {
      throw new SealError('The result is not on the network yet. Try again in a moment.', 'NO_REVEAL', null);
    }
    this.stage('unsealing');
    let opened: Awaited<ReturnType<typeof publicDecrypt>> | null = null;
    let saidSlow = false;
    const startedAt = Date.now();
    for (let attempt = 0; !opened; attempt += 1) {
      try {
        const answer = await publicDecrypt(handles);
        // The contract wants exactly 32 bytes for each handle; anything else is a bad answer, so ask again.
        if ((answer.abiEncoded.length - 2) / 2 !== handles.length * 32) {
          throw new SealError('The result came back incomplete. Trying again.', 'INCOMPLETE', null);
        }
        opened = answer;
      } catch (error) {
        if (attempt >= OPEN_TRIES) throw error;
        if (!saidSlow && Date.now() - startedAt > SAY_SLOW_MS) {
          saidSlow = true;
          reportTrouble({
            words: 'Zama’s network is slow to open this result. Still trying…',
            detail: error instanceof Error ? error.message : String(error),
          });
        }
        await wait(OPEN_RETRY_MS);
      }
    }
    if (saidSlow) clearTrouble();
    const { tx } = await this.send(label, 'finalize', [revealId, opened.abiEncoded, opened.proof]);
    const values = handles.map((h) => asBigint(byHandle(opened.values, h)));
    return { values, tx };
  }

  /** True while a reveal is waiting to be opened (a move that was mined but not yet revealed). */
  async hasPendingReveal(): Promise<boolean> {
    const table = await this.read<{ pendingReveal: bigint }>('getTable', [this.tableId]);
    return table.pendingReveal !== 0n;
  }

  /** What kind of reveal is waiting (the game's own number for it), or null when none is. */
  async pendingKind(): Promise<number | null> {
    const table = await this.read<{ pendingReveal: bigint }>('getTable', [this.tableId]);
    if (table.pendingReveal === 0n) return null;
    const [, kind] = await this.read<readonly [bigint, number, boolean]>('revealInfo', [table.pendingReveal]);
    return Number(kind);
  }

  /** The arguments of the table's latest event of this name (since the last transaction recorded), or null. */
  async lastEvent<T>(eventName: string): Promise<T | null> {
    const fromBlock = BigInt(Math.max(0, (this.state.txs.at(-1)?.block ?? 0) - 200));
    const logs = (await publicClient().getContractEvents({
      address: this.address,
      abi: this.abi,
      eventName,
      args: { tableId: this.tableId },
      fromBlock,
    } as never)) as unknown as { args: T }[];
    return logs.at(-1)?.args ?? null;
  }

  /**
   * Sends a move that asks for a reveal, then opens it. If a reveal is already waiting (the move was
   * mined on an earlier try but its opening failed), the move is not sent again: that one is opened.
   */
  async sendThenOpen(
    label: string,
    functionName: string,
    args: readonly unknown[],
    handles: number,
    openLabel: string,
    /** The kind of reveal this move asks for. A different kind waiting is not this move's answer. */
    expectKind?: number,
  ): Promise<{ tx: TxRecord | null; opened: Opened }> {
    let tx: TxRecord | null = null;
    const waiting = await this.pendingKind();
    if (waiting !== null && expectKind !== undefined && waiting !== expectKind) {
      throw new SealError('An earlier result is still being settled. Trying again.', 'MOVED_ON', null);
    }
    if (waiting === null) tx = (await this.send(label, functionName, args, handles)).tx;
    return { tx, opened: await this.mustFinalize(openLabel) };
  }

  /** Like finalize, for a reveal the rules know is pending. */
  async mustFinalize(label: string): Promise<Opened> {
    const opened = await this.finalize(label, true);
    if (!opened) throw new SealError('There was no seal to open.', 'NO_REVEAL', null);
    return opened;
  }
}
