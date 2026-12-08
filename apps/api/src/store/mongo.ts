import type { Collection, Db, WithId } from 'mongodb';
import { MongoClient, MongoServerError, ObjectId } from 'mongodb';
import type { Address, Drip, Nonce, PutSaveResult, Save, SaveSlot, Store, Table, User } from './types.js';

/*
 * The collections on MongoDB Atlas (PRD §10.2), with their indexes. Ids are ObjectIds in the
 * database and strings everywhere else. Wei amounts are stored as decimal strings.
 */

interface UserDoc extends Omit<User, 'id'> {
  _id: ObjectId;
}
interface SaveDoc extends Omit<Save, 'userId'> {
  userId: ObjectId;
}
interface DripDoc {
  _id: ObjectId;
  userId: ObjectId;
  address: Address;
  amountWei: string;
  txHash: string | null;
  at: Date;
}
interface TableDoc extends Omit<Table, 'hostUserId' | 'friendUserId'> {
  hostUserId: ObjectId;
  friendUserId: ObjectId | null;
}

const DUPLICATE_KEY = 11000;
const isDuplicate = (error: unknown) => error instanceof MongoServerError && error.code === DUPLICATE_KEY;

/** A string id from a client: anything that is not an ObjectId matches nothing. */
const oid = (id: string): ObjectId | null => (ObjectId.isValid(id) && id.length === 24 ? new ObjectId(id) : null);

const toUser = ({ _id, ...rest }: WithId<UserDoc>): User => ({ ...rest, id: _id.toHexString() });
const toSave = ({ userId, slot, progress, gameState, settings, version, updatedAt }: SaveDoc): Save => ({
  userId: userId.toHexString(),
  slot,
  progress,
  gameState,
  settings,
  version,
  updatedAt,
});
const toDrip = (d: DripDoc): Drip => ({
  id: d._id.toHexString(),
  userId: d.userId.toHexString(),
  address: d.address,
  amountWei: BigInt(d.amountWei),
  txHash: d.txHash,
  at: d.at,
});
const toTable = ({ code, game, contract, tableId, hostUserId, friendUserId, expiresAt }: TableDoc): Table => ({
  code,
  game,
  contract,
  tableId,
  hostUserId: hostUserId.toHexString(),
  friendUserId: friendUserId?.toHexString() ?? null,
  expiresAt,
});

export class MongoStore implements Store {
  private constructor(
    private readonly client: MongoClient,
    private readonly users: Collection<UserDoc>,
    private readonly nonces: Collection<Nonce>,
    private readonly saves: Collection<SaveDoc>,
    private readonly drips: Collection<DripDoc>,
    private readonly tables: Collection<TableDoc>,
  ) {}

  /** Connects, and makes sure every index exists (creating an existing index is a no-op). */
  static async connect(uri: string, dbName: string): Promise<MongoStore> {
    const client = new MongoClient(uri, { appName: 'tamga-api', serverSelectionTimeoutMS: 10_000 });
    await client.connect();
    const db: Db = client.db(dbName);
    const store = new MongoStore(
      client,
      db.collection<UserDoc>('users'),
      db.collection<Nonce>('nonces'),
      db.collection<SaveDoc>('saves'),
      db.collection<DripDoc>('faucetDrips'),
      db.collection<TableDoc>('tables'),
    );
    await store.ensureIndexes();
    return store;
  }

  private async ensureIndexes(): Promise<void> {
    await Promise.all([
      this.users.createIndex({ privyDid: 1 }, { unique: true, partialFilterExpression: { privyDid: { $type: 'string' } } }),
      // One user per address: a multikey unique index.
      this.users.createIndex({ addresses: 1 }, { unique: true }),
      this.saves.createIndex({ userId: 1, slot: 1 }, { unique: true }),
      // Nonces live five minutes: expiresAt is set five minutes ahead, and Atlas removes them then.
      this.nonces.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      this.nonces.createIndex({ address: 1 }),
      this.drips.createIndex({ address: 1, at: -1 }),
      this.drips.createIndex({ userId: 1, at: -1 }),
      this.drips.createIndex({ at: -1 }),
      this.tables.createIndex({ code: 1 }, { unique: true }),
      // Tables live 24 hours.
      this.tables.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    ]);
  }

  async ping(): Promise<boolean> {
    try {
      await this.client.db('admin').command({ ping: 1 });
      return true;
    } catch {
      return false;
    }
  }

  async close(): Promise<void> {
    await this.client.close();
  }

  async putNonce(nonce: Nonce): Promise<void> {
    await this.nonces.deleteMany({ address: nonce.address });
    await this.nonces.insertOne({ ...nonce });
  }

  async takeNonce(address: Address, now: Date): Promise<Nonce | null> {
    // The TTL monitor runs about once a minute, so expiry is checked here too.
    const found = await this.nonces.findOneAndDelete({ address, expiresAt: { $gt: now } });
    if (!found) return null;
    const { address: a, nonce, message, expiresAt } = found;
    return { address: a, nonce, message, expiresAt };
  }

  async userById(id: string): Promise<User | null> {
    const _id = oid(id);
    const doc = _id ? await this.users.findOne({ _id }) : null;
    return doc ? toUser(doc) : null;
  }

  async userByAddress(address: Address): Promise<User | null> {
    const doc = await this.users.findOne({ addresses: address });
    return doc ? toUser(doc) : null;
  }

  async createGuest(address: Address, displayName: string, now: Date): Promise<User> {
    const doc: UserDoc = { _id: new ObjectId(), kind: 'guest', displayName, addresses: [address], createdAt: now, lastSeenAt: now };
    try {
      await this.users.insertOne(doc);
      return toUser(doc);
    } catch (error) {
      // Two sign-ins at once for the same address: the other one made the user.
      if (!isDuplicate(error)) throw error;
      const existing = await this.userByAddress(address);
      if (!existing) throw error;
      return existing;
    }
  }

  async userByPrivyDid(did: string): Promise<User | null> {
    const doc = await this.users.findOne({ privyDid: did });
    return doc ? toUser(doc) : null;
  }

  async createAccount(did: string, address: Address, displayName: string, now: Date): Promise<User | null> {
    // Every user has at least one address, so the unique multikey index never sees an empty array.
    const doc: UserDoc = { _id: new ObjectId(), kind: 'account', privyDid: did, displayName, addresses: [address], createdAt: now, lastSeenAt: now };
    try {
      await this.users.insertOne(doc);
      return toUser(doc);
    } catch (error) {
      if (!isDuplicate(error)) throw error;
      // Either the DID (two sign-ins at once: return that account) or the address (someone else's).
      return this.userByPrivyDid(did);
    }
  }

  async addAddress(userId: string, address: Address): Promise<boolean> {
    const _id = oid(userId);
    if (!_id) return false;
    try {
      const result = await this.users.updateOne({ _id }, { $addToSet: { addresses: address } });
      return result.matchedCount === 1;
    } catch (error) {
      // The unique index on addresses: another user signed for it first.
      if (isDuplicate(error)) return false;
      throw error;
    }
  }

  async upgradeGuest(guestId: string, did: string): Promise<User | null> {
    const _id = oid(guestId);
    if (!_id) return null;
    try {
      const doc = await this.users.findOneAndUpdate(
        { _id, kind: 'guest' },
        { $set: { kind: 'account', privyDid: did, upgradedFrom: guestId } },
        { returnDocument: 'after' },
      );
      return doc ? toUser(doc) : null;
    } catch (error) {
      // The unique index on privyDid: the account was made meanwhile; the caller merges instead.
      if (isDuplicate(error)) return null;
      throw error;
    }
  }

  async mergeGuest(guestId: string, accountId: string): Promise<User | null> {
    const guestOid = oid(guestId);
    const accountOid = oid(accountId);
    if (!guestOid || !accountOid) return null;
    const guest = await this.users.findOne({ _id: guestOid, kind: 'guest' });
    if (!guest || !(await this.users.findOne({ _id: accountOid }))) return null;
    // Saves first (each slot keeps the newer), then the guest goes, then its addresses join the
    // account: the unique address index allows each address on one user only.
    const saves = await this.saves.find({ userId: guestOid }).toArray();
    for (const save of saves) await this.putSave({ ...toSave(save), userId: accountId });
    await this.saves.deleteMany({ userId: guestOid });
    await this.users.deleteOne({ _id: guestOid });
    const doc = await this.users.findOneAndUpdate(
      { _id: accountOid },
      { $addToSet: { addresses: { $each: guest.addresses } }, $set: { upgradedFrom: guestId } },
      { returnDocument: 'after' },
    );
    return doc ? toUser(doc) : null;
  }

  async touchUser(id: string, now: Date): Promise<void> {
    const _id = oid(id);
    if (_id) await this.users.updateOne({ _id }, { $set: { lastSeenAt: now } });
  }

  async setDisplayName(id: string, displayName: string): Promise<User | null> {
    const _id = oid(id);
    if (!_id) return null;
    const doc = await this.users.findOneAndUpdate({ _id }, { $set: { displayName } }, { returnDocument: 'after' });
    return doc ? toUser(doc) : null;
  }

  async getSave(userId: string, slot: SaveSlot): Promise<Save | null> {
    const _id = oid(userId);
    const doc = _id ? await this.saves.findOne({ userId: _id, slot }) : null;
    return doc ? toSave(doc) : null;
  }

  async putSave(save: Save): Promise<PutSaveResult> {
    const userId = oid(save.userId);
    if (!userId) throw new Error('Bad user id');
    const { progress, gameState, settings, version, updatedAt, slot } = save;
    try {
      // Matches only a save that is not newer; with none there, the upsert inserts. A newer save
      // makes the upsert try to insert a second (userId, slot), which the unique index refuses.
      await this.saves.updateOne(
        { userId, slot, updatedAt: { $lte: updatedAt } },
        { $set: { progress, gameState, settings, version, updatedAt } },
        { upsert: true },
      );
      return { ok: true, save };
    } catch (error) {
      if (!isDuplicate(error)) throw error;
      const current = await this.saves.findOne({ userId, slot });
      if (!current) throw error;
      return { ok: false, current: toSave(current) };
    }
  }

  async dripsSince(since: Date, userId: string, address: Address) {
    const all = (await this.drips.find({ at: { $gte: since } }).toArray()).map(toDrip);
    return { all, byUser: all.filter((d) => d.userId === userId), byAddress: all.filter((d) => d.address === address) };
  }

  async claimDrip(drip: Omit<Drip, 'id' | 'txHash'>): Promise<Drip> {
    const userId = oid(drip.userId);
    if (!userId) throw new Error('Bad user id');
    const doc: DripDoc = { _id: new ObjectId(), userId, address: drip.address, amountWei: drip.amountWei.toString(), txHash: null, at: drip.at };
    await this.drips.insertOne(doc);
    return toDrip(doc);
  }

  async settleDrip(id: string, txHash: string): Promise<void> {
    const _id = oid(id);
    if (_id) await this.drips.updateOne({ _id }, { $set: { txHash } });
  }

  async dropDrip(id: string): Promise<void> {
    const _id = oid(id);
    if (_id) await this.drips.deleteOne({ _id });
  }

  async createTable(table: Table): Promise<boolean> {
    const hostUserId = oid(table.hostUserId);
    if (!hostUserId) throw new Error('Bad user id');
    try {
      await this.tables.insertOne({ ...table, hostUserId, friendUserId: null });
      return true;
    } catch (error) {
      if (isDuplicate(error)) return false;
      throw error;
    }
  }

  async tableByCode(code: string, now: Date): Promise<Table | null> {
    const doc = await this.tables.findOne({ code, expiresAt: { $gt: now } });
    return doc ? toTable(doc) : null;
  }

  async joinTable(code: string, userId: string, now: Date): Promise<Table | null> {
    const friend = oid(userId);
    if (!friend) return null;
    // Only a free seat, and never the host's own.
    await this.tables.updateOne({ code, expiresAt: { $gt: now }, friendUserId: null, hostUserId: { $ne: friend } }, { $set: { friendUserId: friend } });
    return this.tableByCode(code, now);
  }
}
