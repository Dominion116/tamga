import { randomBytes } from 'node:crypto';
import type { Address, Drip, Nonce, PutSaveResult, Save, SaveSlot, Store, Table, User } from './types.js';

const id = () => randomBytes(12).toString('hex');
const copy = <T>(value: T): T => structuredClone(value);

/**
 * The collections in memory: the same rules as MongoStore (single-use nonces, unique addresses,
 * last writer wins, unique table codes, expiry), for route tests and for running locally without
 * Atlas. Nothing survives a restart.
 */
export class MemoryStore implements Store {
  private users = new Map<string, User>();
  private nonces = new Map<Address, Nonce>();
  private saves = new Map<string, Save>();
  private drips = new Map<string, Drip>();
  private tables = new Map<string, Table>();

  async ping(): Promise<boolean> {
    return true;
  }

  async close(): Promise<void> {}

  async putNonce(nonce: Nonce): Promise<void> {
    this.nonces.set(nonce.address, copy(nonce));
  }

  async takeNonce(address: Address, now: Date): Promise<Nonce | null> {
    const nonce = this.nonces.get(address);
    this.nonces.delete(address);
    return nonce && nonce.expiresAt > now ? nonce : null;
  }

  async userById(userId: string): Promise<User | null> {
    const user = this.users.get(userId);
    return user ? copy(user) : null;
  }

  async userByAddress(address: Address): Promise<User | null> {
    const user = [...this.users.values()].find((u) => u.addresses.includes(address));
    return user ? copy(user) : null;
  }

  async createGuest(address: Address, displayName: string, now: Date): Promise<User> {
    const existing = await this.userByAddress(address);
    if (existing) return existing;
    const user: User = { id: id(), kind: 'guest', displayName, addresses: [address], createdAt: now, lastSeenAt: now };
    this.users.set(user.id, user);
    return copy(user);
  }

  async userByPrivyDid(did: string): Promise<User | null> {
    const user = [...this.users.values()].find((u) => u.privyDid === did);
    return user ? copy(user) : null;
  }

  async createAccount(did: string, address: Address, displayName: string, now: Date): Promise<User | null> {
    const existing = await this.userByPrivyDid(did);
    if (existing) return existing;
    if (await this.userByAddress(address)) return null;
    const user: User = { id: id(), kind: 'account', privyDid: did, displayName, addresses: [address], createdAt: now, lastSeenAt: now };
    this.users.set(user.id, user);
    return copy(user);
  }

  async addAddress(userId: string, address: Address): Promise<boolean> {
    const user = this.users.get(userId);
    if (!user) return false;
    const owner = await this.userByAddress(address);
    if (owner && owner.id !== userId) return false;
    if (!user.addresses.includes(address)) user.addresses.push(address);
    return true;
  }

  async upgradeGuest(guestId: string, did: string): Promise<User | null> {
    const guest = this.users.get(guestId);
    if (!guest || guest.kind !== 'guest' || (await this.userByPrivyDid(did))) return null;
    guest.kind = 'account';
    guest.privyDid = did;
    guest.upgradedFrom = guestId;
    return copy(guest);
  }

  async mergeGuest(guestId: string, accountId: string): Promise<User | null> {
    const guest = this.users.get(guestId);
    const account = this.users.get(accountId);
    if (!guest || guest.kind !== 'guest' || !account) return null;
    for (const [key, save] of [...this.saves]) {
      if (save.userId !== guestId) continue;
      await this.putSave({ ...save, userId: accountId });
      this.saves.delete(key);
    }
    this.users.delete(guestId);
    guest.addresses.forEach((a) => {
      if (!account.addresses.includes(a)) account.addresses.push(a);
    });
    account.upgradedFrom = guestId;
    return copy(account);
  }

  async touchUser(userId: string, now: Date): Promise<void> {
    const user = this.users.get(userId);
    if (user) user.lastSeenAt = now;
  }

  async setDisplayName(userId: string, displayName: string): Promise<User | null> {
    const user = this.users.get(userId);
    if (!user) return null;
    user.displayName = displayName;
    return copy(user);
  }

  async getSave(userId: string, slot: SaveSlot): Promise<Save | null> {
    const save = this.saves.get(`${userId}:${slot}`);
    return save ? copy(save) : null;
  }

  async putSave(save: Save): Promise<PutSaveResult> {
    const key = `${save.userId}:${save.slot}`;
    const current = this.saves.get(key);
    if (current && current.updatedAt > save.updatedAt) return { ok: false, current: copy(current) };
    this.saves.set(key, copy(save));
    return { ok: true, save: copy(save) };
  }

  async dripsSince(since: Date, userId: string, address: Address) {
    const all = [...this.drips.values()].filter((d) => d.at >= since).map(copy);
    return { all, byUser: all.filter((d) => d.userId === userId), byAddress: all.filter((d) => d.address === address) };
  }

  async claimDrip(drip: Omit<Drip, 'id' | 'txHash'>): Promise<Drip> {
    const claimed: Drip = { ...drip, id: id(), txHash: null };
    this.drips.set(claimed.id, claimed);
    return copy(claimed);
  }

  async settleDrip(dripId: string, txHash: string): Promise<void> {
    const drip = this.drips.get(dripId);
    if (drip) drip.txHash = txHash;
  }

  async dropDrip(dripId: string): Promise<void> {
    this.drips.delete(dripId);
  }

  async createTable(table: Table): Promise<boolean> {
    const existing = this.tables.get(table.code);
    if (existing && existing.expiresAt > new Date()) return false;
    this.tables.set(table.code, copy(table));
    return true;
  }

  async tableByCode(code: string, now: Date): Promise<Table | null> {
    const table = this.tables.get(code);
    return table && table.expiresAt > now ? copy(table) : null;
  }

  async joinTable(code: string, userId: string, now: Date): Promise<Table | null> {
    const table = this.tables.get(code);
    if (!table || table.expiresAt <= now) return null;
    if (table.friendUserId === null && table.hostUserId !== userId) table.friendUserId = userId;
    return copy(table);
  }
}
