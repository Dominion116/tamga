import type { Hex } from 'viem';

/*
 * The guest's seal-key (PRD §11.2), kept in IndexedDB in this browser and nowhere else. A few lines
 * of IndexedDB rather than a library: one store, one record.
 */

const DB = 'tamga';
const STORE = 'keys';
const GUEST = 'guest';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB is unavailable'));
  });
}

async function run<T>(mode: IDBTransactionMode, act: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const request = act(db.transaction(STORE, mode).objectStore(STORE));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'));
    });
  } finally {
    db.close();
  }
}

const isKey = (value: unknown): value is Hex => typeof value === 'string' && /^0x[0-9a-fA-F]{64}$/.test(value);

/** The guest key, or null if this browser has none (or cannot keep one). */
export async function readGuestKey(): Promise<Hex | null> {
  try {
    const value = await run<unknown>('readonly', (s) => s.get(GUEST));
    return isKey(value) ? value : null;
  } catch {
    return null;
  }
}

/** Throws if the browser cannot keep it (some private modes): the caller says so. */
export async function writeGuestKey(key: Hex): Promise<void> {
  await run('readwrite', (s) => s.put(key, GUEST));
}
