/*
 * The collections (PRD §10.2), as the routes see them. Two implementations: MongoStore on Atlas,
 * and MemoryStore for the route tests and for running the API locally without a database.
 *
 * Data minimisation: no email addresses, names or IP addresses are stored. A user is an id, the
 * addresses they signed for, and a display name they chose (or a generated courier name).
 */

export type Address = `0x${string}`;
export type UserKind = 'guest' | 'account';
export type SaveSlot = 'auto' | 1 | 2 | 3;

export interface User {
  id: string;
  kind: UserKind;
  privyDid?: string;
  displayName: string;
  /** Lower-case addresses. */
  addresses: Address[];
  createdAt: Date;
  lastSeenAt: Date;
  upgradedFrom?: string;
}

export interface Nonce {
  address: Address;
  nonce: string;
  message: string;
  expiresAt: Date;
}

/** One cloud save (PRD §6.3). The game's own shapes are kept as given; the game sanitises them on load. */
export interface Save {
  userId: string;
  slot: SaveSlot;
  progress: Record<string, unknown>;
  gameState: Record<string, unknown> | null;
  settings: Record<string, unknown> | null;
  version: number;
  /** When the player made the change (last writer wins on this). */
  updatedAt: Date;
}

export type PutSaveResult = { ok: true; save: Save } | { ok: false; current: Save };

export interface Drip {
  id: string;
  userId: string;
  address: Address;
  amountWei: bigint;
  /** Null while the transaction is being sent. */
  txHash: string | null;
  at: Date;
}

export interface Table {
  code: string;
  game: 'tidegate';
  contract: Address;
  tableId: string;
  hostUserId: string;
  friendUserId: string | null;
  expiresAt: Date;
}

export interface Store {
  ping(): Promise<boolean>;
  close(): Promise<void>;

  putNonce(nonce: Nonce): Promise<void>;
  /** Removes and returns the address's nonce, if it has not expired: each nonce works once. */
  takeNonce(address: Address, now: Date): Promise<Nonce | null>;

  userById(id: string): Promise<User | null>;
  userByAddress(address: Address): Promise<User | null>;
  createGuest(address: Address, displayName: string, now: Date): Promise<User>;
  userByPrivyDid(did: string): Promise<User | null>;
  /**
   * Makes the account for a Privy DID with the wallet it signed for, or returns the one already
   * made (two sign-ins at once). Null if another user already has that address.
   */
  createAccount(did: string, address: Address, displayName: string, now: Date): Promise<User | null>;
  /** Adds an address the user signed for. False if another user already has it. */
  addAddress(userId: string, address: Address): Promise<boolean>;
  /**
   * Upgrade (PRD §11.2) when the DID has no account yet: the guest becomes the account, keeping
   * its id, addresses and saves. Null if the guest is gone or the DID is taken meanwhile.
   */
  upgradeGuest(guestId: string, did: string): Promise<User | null>;
  /**
   * Upgrade when the DID already has an account (made on another device): the guest's addresses
   * move to it, each save slot keeps the newer of the two, and the guest is removed.
   */
  mergeGuest(guestId: string, accountId: string): Promise<User | null>;
  touchUser(id: string, now: Date): Promise<void>;
  setDisplayName(id: string, displayName: string): Promise<User | null>;

  getSave(userId: string, slot: SaveSlot): Promise<Save | null>;
  /** Stores the save unless the one already there is newer (last writer wins on updatedAt). */
  putSave(save: Save): Promise<PutSaveResult>;

  /** Drips since a moment: the user's, the address's, and everyone's. */
  dripsSince(since: Date, userId: string, address: Address): Promise<{ byUser: Drip[]; byAddress: Drip[]; all: Drip[] }>;
  claimDrip(drip: Omit<Drip, 'id' | 'txHash'>): Promise<Drip>;
  settleDrip(id: string, txHash: string): Promise<void>;
  dropDrip(id: string): Promise<void>;

  /** Inserts a table; false if the code is taken. */
  createTable(table: Table): Promise<boolean>;
  tableByCode(code: string, now: Date): Promise<Table | null>;
  /** Seats a friend if the seat is free; returns the table as it is afterwards, or null if gone. */
  joinTable(code: string, userId: string, now: Date): Promise<Table | null>;
}
