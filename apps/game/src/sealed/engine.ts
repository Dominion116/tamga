import type { GameId, NpcId } from '@tamga/content';

/*
 * The sealed-game engine boundary (PRD §6.4). Every board talks to one interface, so Phases 7–8
 * run on the MockEngine and Phase 12 swaps in the ChainEngine without touching any board.
 *
 * A board only ever sees public state (TableState) and what the player may read by their own lamp
 * (readOwn). The sealed values themselves stay inside the engine: in the mock, in a closure the
 * board cannot reach; on the chain, as encrypted handles.
 */

/** Waiting stages, each named in-world on the boards (PRD §3.2 principle 3). */
export type Stage = 'ready' | 'sealing' | 'sending' | 'confirming' | 'unsealing';

export const STAGE_WORDS: Record<Stage, string> = {
  ready: '',
  sealing: 'Pressing the seal…',
  sending: 'A runner carries it to the table…',
  confirming: 'Waiting for the bell…',
  unsealing: 'Ledger checks the wax…',
};

export type SeatKind = 'player' | 'npc' | 'friend';

export interface Seat {
  name: string;
  kind: SeatKind;
  /** Whose portrait sits in the seat. */
  npc: NpcId;
}

/** One transaction, for the Proof Card and Under the Hood. */
export interface TxRecord {
  label: string;
  fn: string;
  hash: `0x${string}`;
  block: number;
  /** Made up by the MockEngine. */
  mock: boolean;
}

/** What every table shows, whatever the game. */
export interface TableCommon {
  id: string;
  stage: Stage;
  seats: readonly Seat[];
  /** For Under the Hood (PRD §5.11). */
  contract: string;
  handles: number;
  txs: readonly TxRecord[];
}

// ── The Long Wick (Chapter I) ────────────────────────────────────────────────

export type WickBand = 'long' | 'low' | 'embers';
export const WICK_BANDS: readonly WickBand[] = ['long', 'low', 'embers'];

export interface LongWickState extends TableCommon {
  turn: number;
  pot: number;
  sparks: number;
  burning: boolean;
  /** The last spark's public bit. */
  last: { seat: number; burst: boolean } | null;
  winner: number | null;
  /** The Moon Well block the wick was drawn at. */
  drawBlock: number;
  /** Unsealed only after the burst: each spark's burn, in order. */
  log: readonly { seat: number; burn: number }[] | null;
}

export type LongWickAction = { type: 'spark'; seat: number } | { type: 'hold'; seat: number };

// ── The Tidegate (Chapter II) ────────────────────────────────────────────────

export const GOODS = ['apples', 'salt fish', 'rope'] as const;
export type Goods = (typeof GOODS)[number];
export type GateCall = 'wave' | 'toll' | 'inspect';
export type GateOutcome = 'waved' | 'tolled' | 'honest' | 'lied';

export interface TidegateState extends TableCommon {
  gate: number;
  phase: 'pack' | 'inspector' | 'toll' | 'inspect' | 'done';
  /** Grell's ear before the crate is packed: a tell, right three times in four. */
  twitch: boolean;
  /** Public slates: what Wren declared at each gate. */
  declarations: readonly { goods: Goods; count: number }[];
  /** The inspector's call at the current gate, once made public. */
  call: GateCall | null;
  outcomes: readonly GateOutcome[];
  fines: number;
  compensation: number;
  tolls: number;
  piecesThrough: number;
  piecesNeeded: number;
  result: 'won' | 'lost' | null;
}

export type TidegateAction =
  | { type: 'pack'; goods: Goods; count: number; piece: boolean }
  /** The inspector's turn: his sealed call is made public. */
  | { type: 'inspector' }
  /** Wren pays the toll, or refuses it (and is inspected). */
  | { type: 'pay' }
  | { type: 'refuse' }
  /** The inspection: the crate answers one question, honest or not. */
  | { type: 'ask' };

// ── The engine ───────────────────────────────────────────────────────────────

/** Each game's open parameters, actions, private reads and public state. Phase 8 adds the rest. */
export interface GameSpecs {
  longWick: { open: { seats: readonly Seat[] }; action: LongWickAction; own: 'wickBand'; state: LongWickState };
  tidegate: { open: { seats: readonly Seat[] }; action: TidegateAction; own: 'crate'; state: TidegateState };
}

export type EngineGame = keyof GameSpecs & GameId;
export type OpenParams<G extends EngineGame> = GameSpecs[G]['open'];
export type Action<G extends EngineGame> = GameSpecs[G]['action'];
export type OwnValue<G extends EngineGame> = GameSpecs[G]['own'];
export type TableState<G extends EngineGame> = GameSpecs[G]['state'];

export interface TableRef<G extends EngineGame> {
  game: G;
  id: string;
}

/** A value unsealed in the Square, with the transaction that proves it. */
export interface RevealResult {
  label: string;
  value: string;
  tx: TxRecord;
}

export interface ActResult {
  tx: TxRecord | null;
  /** When the action ended in a public reveal (a burst bit, an honesty bit). */
  reveal?: RevealResult;
}

export type Unsubscribe = () => void;

export interface SealedGameEngine<G extends EngineGame> {
  /** Creates or joins a table. */
  open(params: OpenParams<G>): Promise<TableRef<G>>;
  /** Seals inputs and sends them. */
  act(table: TableRef<G>, action: Action<G>): Promise<ActResult>;
  /** Reads something by the player's own lamp (user decryption). */
  readOwn(table: TableRef<G>, what: OwnValue<G>): Promise<bigint | boolean>;
  /** Unseals the table's final result in the Square (public decryption). */
  reveal(table: TableRef<G>): Promise<RevealResult>;
  subscribe(table: TableRef<G>, cb: (state: TableState<G>) => void): Unsubscribe;
}
