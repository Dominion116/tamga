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
  /** Whose portrait sits in the seat; a household without a face shows its wax mark. */
  npc?: NpcId;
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

// ── Granary Nights (Chapter III) ─────────────────────────────────────────────

export type StockBand = 'plenty' | 'low' | 'critical';

export interface GranaryMorning {
  survived: boolean;
  band: StockBand;
}

export interface GranaryState extends TableCommon {
  night: number;
  nights: number;
  phase: 'take' | 'night' | 'done';
  /** Seats that have sealed tonight's take. */
  sealedTonight: readonly number[];
  /** Each morning's bell: the one bit and the rough band, nothing more. */
  mornings: readonly GranaryMorning[];
  /** Wren's own household: fed on every night so far (she knows what she took). */
  hungryNights: number;
  result: 'won' | 'starved' | 'hungry' | null;
  drawBlock: number;
}

export type GranaryAction =
  | { type: 'take'; sacks: number }
  /** The households' turn: each NPC seals its take. */
  | { type: 'households' }
  /** Dawn: the bell. */
  | { type: 'morning' };

/** What talking households round changed: each is a public flag set in dialogue (PRD §8). */
export interface GranaryInfluence {
  tollers: boolean;
  fenn: boolean;
  ames: boolean;
}

// ── The Lantern Vote (Chapter III) ───────────────────────────────────────────

export interface LanternVoteState extends TableCommon {
  phase: 'ballot' | 'casting' | 'counting' | 'done';
  /** Seats that have cast; what they cast is never shown. */
  cast: readonly number[];
  /** Unsealed at the end: the count only. */
  yes: number | null;
  needed: number;
  result: 'passed' | 'failed' | null;
}

export type LanternVoteAction = { type: 'ballot'; yes: boolean } | { type: 'villager'; seat: number } | { type: 'count' };

// ── Lanternfall (Chapter IV) ─────────────────────────────────────────────────

export const GRID = 12;
export type Dir = 'up' | 'down' | 'left' | 'right';
export type Tile = { x: number; y: number };

export interface Warden {
  name: string;
  /** Where the warden stands now: patrols are public. */
  at: Tile;
  /** The warden's route, a loop of tiles. */
  route: readonly Tile[];
  step: number;
  /** Lit this turn: the lantern answers warm or cold. */
  lit: boolean;
  reading: 'warm' | 'cold' | null;
  /** Inspector Pell, who on the third floor lowers his lantern. */
  pell: boolean;
}

export interface LanternfallState extends TableCommon {
  floor: number;
  floors: number;
  turn: number;
  wardens: readonly Warden[];
  start: Tile;
  stairs: Tile;
  /** The lens's last sighting: which quarter she was in (0 top-left, 1 top-right, 2 bottom-left, 3 bottom-right). */
  sighting: { turn: number; quadrant: number } | null;
  /** A public bit each turn: caught or not. */
  caught: boolean;
  captures: number;
  /** Set once the Pell on the third floor has let her by. */
  pellPassed: boolean;
  phase: 'move' | 'done';
  result: 'won' | null;
}

export type LanternfallAction = { type: 'move'; dir: Dir };

// ── The Appraisal (Chapter IV) ───────────────────────────────────────────────

export type AppraisalMove = 'trade' | 'refuse' | 'blind';
export type SilasMove = 'offer' | 'hold' | 'blind';

export interface AppraisalState extends TableCommon {
  round: number;
  rounds: number;
  phase: 'silas' | 'wren' | 'reveal' | 'done';
  /** Silas's action each round: one public bit of his sealed policy. */
  silas: readonly SilasMove[];
  wren: readonly AppraisalMove[];
  /** Whether the cards changed hands each round. */
  swapped: readonly boolean[];
  /** Unsealed together at the end. */
  cards: { wren: number; silas: number } | null;
  result: 'won' | 'lost' | 'tied' | null;
  drawBlock: number;
}

export type AppraisalAction = { type: 'silas' } | { type: 'wren'; move: AppraisalMove } | { type: 'unseal' };

// ── The Gift Ring (Chapter V) ────────────────────────────────────────────────

export interface GiftRingLink {
  giver: number;
  receiver: number;
}

export interface GiftRingState extends TableCommon {
  phase: 'forming' | 'gifts' | 'night' | 'guess' | 'unsealing' | 'done';
  /** The ring forms over a few transactions: how many are done. */
  batches: number;
  batchesNeeded: number;
  /** Seats whose gift is sealed. */
  gifted: readonly number[];
  /** Seats whose guess is sealed. */
  guessed: readonly number[];
  /** Unsealed in the morning, link by link around the tree. */
  links: readonly GiftRingLink[];
  /** Unsealed with the links: who each seat guessed. */
  guesses: readonly (number | null)[];
  scores: readonly number[] | null;
}

export type GiftRingAction =
  | { type: 'form' }
  | { type: 'gift'; amount: number }
  /** The other seats' gifts, drawn and sealed. */
  | { type: 'others' }
  | { type: 'morning' }
  | { type: 'guess'; seat: number }
  | { type: 'unsealLink' }
  | { type: 'score' };

// ── The engine ───────────────────────────────────────────────────────────────

/** Each game's open parameters, actions, private reads and public state. */
export interface GameSpecs {
  longWick: { open: { seats: readonly Seat[] }; action: LongWickAction; own: 'wickBand'; state: LongWickState };
  tidegate: { open: { seats: readonly Seat[] }; action: TidegateAction; own: 'crate'; state: TidegateState };
  granary: { open: { seats: readonly Seat[]; influence: GranaryInfluence }; action: GranaryAction; own: 'pantry'; state: GranaryState };
  /** trust: the chapter's public trust score, 0–16 (PRD §8). */
  lanternVote: { open: { seats: readonly Seat[]; trust: number }; action: LanternVoteAction; own: 'ballot'; state: LanternVoteState };
  lanternfall: { open: { seats: readonly Seat[] }; action: LanternfallAction; own: 'position'; state: LanternfallState };
  /** Wren is granted Silas's card; her own is never granted to her, and asking is refused. */
  appraisal: { open: { seats: readonly Seat[] }; action: AppraisalAction; own: 'theirCard' | 'ownCard'; state: AppraisalState };
  giftRing: { open: { seats: readonly Seat[] }; action: GiftRingAction; own: 'receiver' | 'gift'; state: GiftRingState };
}

/**
 * A read the seal was never addressed to: the relayer refuses, because nobody granted it
 * (PRD §5.11, the fifth seal and the Appraisal's own card).
 */
export class NotGranted extends Error {
  constructor() {
    super('This seal is not addressed to you.');
    this.name = 'NotGranted';
  }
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
