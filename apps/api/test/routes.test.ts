import { privateKeyToAccount } from 'viem/accounts';
import { afterEach, describe, expect, it } from 'vitest';
import type { TestApi } from './helpers.js';
import { bearer, KEYS, signedNonce, signIn, testApi } from './helpers.js';

let api: TestApi;
afterEach(async () => {
  await api?.app.close();
});

const save = (updatedAt: string, chapter = 'ch1') => ({
  progress: { currentChapter: chapter },
  settings: { audio: { music: 0.5 } },
  version: 1,
  updatedAt,
});

describe('health', () => {
  it('reports the database and the faucet', async () => {
    api = await testApi();
    const res = await api.app.inject({ method: 'GET', url: '/health' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ ok: true, db: 'up', faucet: { enabled: true, low: false } });
  });

  it('warns when the faucet runs low', async () => {
    api = await testApi();
    api.faucet.balance = 10n ** 16n;
    const res = await api.app.inject({ method: 'GET', url: '/health' });
    expect(res.json()).toMatchObject({ faucet: { low: true, warning: 'faucet low' } });
  });
});

describe('guest sign-in', () => {
  it('creates a guest on first sign-in and finds the same one after', async () => {
    api = await testApi();
    const first = await signIn(api, KEYS.alice);
    const again = await signIn(api, KEYS.alice);
    expect(first.token).toBeTruthy();
    expect(again.userId).toBe(first.userId);
    const me = await api.app.inject({ method: 'GET', url: '/me', headers: bearer(first.token) });
    expect(me.statusCode).toBe(200);
    expect(me.json()).toMatchObject({ kind: 'guest', addresses: [first.address], displayName: expect.stringMatching(/^Courier [0-9A-F]{4}$/) });
  });

  it('refuses a signature from another key', async () => {
    api = await testApi();
    const alice = privateKeyToAccount(KEYS.alice);
    const bob = privateKeyToAccount(KEYS.bob);
    const { message } = (await api.app.inject({ method: 'POST', url: '/auth/guest/nonce', payload: { address: alice.address } })).json() as { message: string };
    const signature = await bob.signMessage({ message });
    const res = await api.app.inject({ method: 'POST', url: '/auth/guest/verify', payload: { address: alice.address, signature } });
    expect(res.statusCode).toBe(401);
    expect(res.json()).toMatchObject({ error: 'bad_signature' });
  });

  it('uses each nonce once, and only for five minutes', async () => {
    api = await testApi();
    const alice = privateKeyToAccount(KEYS.alice);
    const ask = async () => ((await api.app.inject({ method: 'POST', url: '/auth/guest/nonce', payload: { address: alice.address } })).json() as { message: string }).message;
    const verify = (signature: string) => api.app.inject({ method: 'POST', url: '/auth/guest/verify', payload: { address: alice.address, signature } });

    const signature = await alice.signMessage({ message: await ask() });
    expect((await verify(signature)).statusCode).toBe(200);
    expect((await verify(signature)).json()).toMatchObject({ error: 'nonce_expired' });

    const late = await alice.signMessage({ message: await ask() });
    api.clock.advance(5 * 60_000 + 1);
    expect((await verify(late)).json()).toMatchObject({ error: 'nonce_expired' });
  });

  it('validates the body', async () => {
    api = await testApi();
    const res = await api.app.inject({ method: 'POST', url: '/auth/guest/nonce', payload: { address: 'not-an-address' } });
    expect(res.statusCode).toBe(400);
    expect(res.json()).toMatchObject({ error: 'invalid', fields: [{ path: 'address' }] });
  });

  it('rejects missing, forged and expired tokens', async () => {
    api = await testApi();
    expect((await api.app.inject({ method: 'GET', url: '/me' })).statusCode).toBe(401);
    expect((await api.app.inject({ method: 'GET', url: '/me', headers: bearer('not.a.jwt') })).statusCode).toBe(401);
    const { token } = await signIn(api, KEYS.alice);
    expect((await api.app.inject({ method: 'GET', url: '/me', headers: bearer(token) })).statusCode).toBe(200);
    // A token lives 24 hours.
    api.clock.advance(24 * 3600_000 + 1000);
    expect((await api.app.inject({ method: 'GET', url: '/me', headers: bearer(token) })).statusCode).toBe(401);
  });
});

describe('account sign-in (Privy)', () => {
  const privy = async (did: string, key: `0x${string}` = KEYS.carol) => {
    const proof = await signedNonce(api, key);
    return api.app.inject({ method: 'POST', url: '/auth/privy', payload: { accessToken: `privy:${did}`, ...proof } });
  };

  it('creates an account with its wallet, and finds it again', async () => {
    api = await testApi();
    const first = await privy('did:privy:carol');
    expect(first.statusCode).toBe(200);
    const body = first.json() as { token: string; user: { id: string; kind: string; addresses: string[] } };
    expect(body.user.kind).toBe('account');
    expect(body.user.addresses).toEqual([privateKeyToAccount(KEYS.carol).address.toLowerCase()]);
    const again = await privy('did:privy:carol');
    expect((again.json() as { user: { id: string } }).user.id).toBe(body.user.id);
    const me = await api.app.inject({ method: 'GET', url: '/me', headers: bearer(body.token) });
    expect(me.json()).toMatchObject({ kind: 'account' });
  });

  it('refuses a bad Privy token, a wallet the caller cannot sign for, and a guest’s wallet', async () => {
    api = await testApi();
    const proof = await signedNonce(api, KEYS.carol);
    const bad = await api.app.inject({ method: 'POST', url: '/auth/privy', payload: { accessToken: 'forged', ...proof } });
    expect(bad.statusCode).toBe(401);
    const other = await signedNonce(api, KEYS.bob);
    const wrong = await api.app.inject({
      method: 'POST',
      url: '/auth/privy',
      payload: { accessToken: 'privy:did:privy:x', address: privateKeyToAccount(KEYS.carol).address, signature: other.signature },
    });
    expect(wrong.statusCode).toBe(401);
    await signIn(api, KEYS.alice);
    const taken = await privy('did:privy:alice', KEYS.alice);
    expect(taken.statusCode).toBe(409);
    expect(taken.json()).toMatchObject({ error: 'address_taken' });
  });

  it('is off without Privy keys, and health says so', async () => {
    api = await testApi({}, { privy: false });
    expect((await privy('did:privy:carol')).json()).toMatchObject({ error: 'accounts_off' });
    expect((await api.app.inject({ method: 'GET', url: '/health' })).json()).toMatchObject({ accounts: 'off' });
  });
});

describe('upgrade', () => {
  const upgrade = async (guestToken: string, did: string) => {
    const proof = await signedNonce(api, KEYS.carol);
    return api.app.inject({ method: 'POST', url: '/auth/upgrade', headers: bearer(guestToken), payload: { accessToken: `privy:${did}`, ...proof } });
  };

  it('turns a guest into an account, keeping its id, saves and address', async () => {
    api = await testApi();
    const guest = await signIn(api, KEYS.alice);
    await api.app.inject({ method: 'PUT', url: '/saves/auto', headers: bearer(guest.token), payload: save('2026-12-08T11:00:00.000Z', 'ch2') });
    const res = await upgrade(guest.token, 'did:privy:alice');
    expect(res.statusCode).toBe(200);
    const body = res.json() as { token: string; merged: boolean; user: { id: string; kind: string; addresses: string[] } };
    expect(body).toMatchObject({ merged: false, user: { id: guest.userId, kind: 'account' } });
    expect(body.user.addresses).toContain(guest.address);
    expect(body.user.addresses).toContain(privateKeyToAccount(KEYS.carol).address.toLowerCase());
    const saved = await api.app.inject({ method: 'GET', url: '/saves/auto', headers: bearer(body.token) });
    expect(saved.json()).toMatchObject({ progress: { currentChapter: 'ch2' } });
  });

  it('merges into an account made on another device, keeping the newer save', async () => {
    api = await testApi();
    const proof = await signedNonce(api, KEYS.carol);
    const account = (await api.app.inject({ method: 'POST', url: '/auth/privy', payload: { accessToken: 'privy:did:privy:dana', ...proof } })).json() as {
      token: string;
      user: { id: string };
    };
    await api.app.inject({ method: 'PUT', url: '/saves/auto', headers: bearer(account.token), payload: save('2026-12-08T10:00:00.000Z', 'ch1') });
    const guest = await signIn(api, KEYS.alice);
    await api.app.inject({ method: 'PUT', url: '/saves/auto', headers: bearer(guest.token), payload: save('2026-12-08T11:00:00.000Z', 'ch3') });
    await api.app.inject({ method: 'PUT', url: '/saves/1', headers: bearer(guest.token), payload: save('2026-12-08T11:00:00.000Z', 'ch2') });

    const res = await upgrade(guest.token, 'did:privy:dana');
    const body = res.json() as { token: string; merged: boolean; user: { id: string; addresses: string[] } };
    expect(body).toMatchObject({ merged: true, user: { id: account.user.id } });
    expect(body.user.addresses).toContain(guest.address);
    expect((await api.app.inject({ method: 'GET', url: '/saves/auto', headers: bearer(body.token) })).json()).toMatchObject({ progress: { currentChapter: 'ch3' } });
    expect((await api.app.inject({ method: 'GET', url: '/saves/1', headers: bearer(body.token) })).json()).toMatchObject({ progress: { currentChapter: 'ch2' } });
    expect(await api.store.userById(guest.userId)).toBeNull();
  });

  it('only upgrades a guest', async () => {
    api = await testApi();
    const proof = await signedNonce(api, KEYS.carol);
    const account = (await api.app.inject({ method: 'POST', url: '/auth/privy', payload: { accessToken: 'privy:did:privy:erin', ...proof } })).json() as { token: string };
    const res = await upgrade(account.token, 'did:privy:erin');
    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({ error: 'not_guest' });
  });
});

describe('/me', () => {
  it('changes the display name, within limits', async () => {
    api = await testApi();
    const { token } = await signIn(api, KEYS.alice);
    const ok = await api.app.inject({ method: 'PATCH', url: '/me', headers: bearer(token), payload: { displayName: '  Wren’s friend ' } });
    expect(ok.json()).toMatchObject({ displayName: 'Wren’s friend' });
    const bad = await api.app.inject({ method: 'PATCH', url: '/me', headers: bearer(token), payload: { displayName: '<script>' } });
    expect(bad.statusCode).toBe(400);
  });
});

describe('saves', () => {
  it('stores and returns a slot, and 404s an empty one', async () => {
    api = await testApi();
    const { token } = await signIn(api, KEYS.alice);
    expect((await api.app.inject({ method: 'GET', url: '/saves/auto', headers: bearer(token) })).statusCode).toBe(404);
    const put = await api.app.inject({ method: 'PUT', url: '/saves/auto', headers: bearer(token), payload: save('2026-12-08T11:00:00.000Z') });
    expect(put.statusCode).toBe(200);
    const got = await api.app.inject({ method: 'GET', url: '/saves/auto', headers: bearer(token) });
    expect(got.json()).toMatchObject({ slot: 'auto', progress: { currentChapter: 'ch1' }, gameState: null, version: 1, updatedAt: '2026-12-08T11:00:00.000Z' });
  });

  it('keeps each user’s saves apart, and each slot apart', async () => {
    api = await testApi();
    const alice = await signIn(api, KEYS.alice);
    const bob = await signIn(api, KEYS.bob);
    await api.app.inject({ method: 'PUT', url: '/saves/2', headers: bearer(alice.token), payload: save('2026-12-08T11:00:00.000Z', 'ch3') });
    expect((await api.app.inject({ method: 'GET', url: '/saves/2', headers: bearer(bob.token) })).statusCode).toBe(404);
    expect((await api.app.inject({ method: 'GET', url: '/saves/1', headers: bearer(alice.token) })).statusCode).toBe(404);
  });

  it('lets the last writer win, and answers an older write with the newer save', async () => {
    api = await testApi();
    const { token } = await signIn(api, KEYS.alice);
    await api.app.inject({ method: 'PUT', url: '/saves/1', headers: bearer(token), payload: save('2026-12-08T11:30:00.000Z', 'ch4') });
    const older = await api.app.inject({ method: 'PUT', url: '/saves/1', headers: bearer(token), payload: save('2026-12-08T11:00:00.000Z', 'ch2') });
    expect(older.statusCode).toBe(409);
    expect(older.json()).toMatchObject({ error: 'newer_save', current: { progress: { currentChapter: 'ch4' } } });
    const newer = await api.app.inject({ method: 'PUT', url: '/saves/1', headers: bearer(token), payload: save('2026-12-08T11:45:00.000Z', 'ch5') });
    expect(newer.statusCode).toBe(200);
  });

  it('refuses a bad slot, a bad body and a save from the future', async () => {
    api = await testApi();
    const { token } = await signIn(api, KEYS.alice);
    expect((await api.app.inject({ method: 'GET', url: '/saves/4', headers: bearer(token) })).statusCode).toBe(400);
    expect((await api.app.inject({ method: 'PUT', url: '/saves/1', headers: bearer(token), payload: { progress: 'nope', version: 1, updatedAt: 'x' } })).statusCode).toBe(400);
    expect((await api.app.inject({ method: 'PUT', url: '/saves/1', headers: bearer(token), payload: save('2027-01-01T00:00:00.000Z') })).statusCode).toBe(400);
  });
});

describe('faucet', () => {
  it('drips to the user’s own address, once a day', async () => {
    api = await testApi();
    const { token, address } = await signIn(api, KEYS.alice);
    const first = await api.app.inject({ method: 'POST', url: '/faucet/drip', headers: bearer(token), payload: {} });
    expect(first.statusCode).toBe(200);
    expect(first.json()).toMatchObject({ address, amountWei: (5n * 10n ** 16n).toString(), wax: { minted: false } });
    expect(api.sent).toEqual([{ to: address, amountWei: 5n * 10n ** 16n }]);

    const second = await api.app.inject({ method: 'POST', url: '/faucet/drip', headers: bearer(token), payload: {} });
    expect(second.statusCode).toBe(429);
    expect(second.json()).toMatchObject({ error: 'drip_cooldown', retryAt: '2026-12-09T12:00:00.000Z' });

    // A day later the 24 h token has expired too, so the player signs in again, as they would.
    api.clock.advance(24 * 3600_000 + 1);
    const again = await signIn(api, KEYS.alice);
    expect((await api.app.inject({ method: 'POST', url: '/faucet/drip', headers: bearer(again.token), payload: {} })).statusCode).toBe(200);
  });

  it('never pays an address the user did not sign in with', async () => {
    api = await testApi();
    const { token } = await signIn(api, KEYS.alice);
    const bob = privateKeyToAccount(KEYS.bob).address;
    const res = await api.app.inject({ method: 'POST', url: '/faucet/drip', headers: bearer(token), payload: { address: bob } });
    expect(res.statusCode).toBe(403);
    expect(api.sent).toHaveLength(0);
  });

  it('mints the day’s Wax with the ETH, and keeps the drip if the mint fails', async () => {
    api = await testApi({}, { wax: true });
    const alice = await signIn(api, KEYS.alice);
    const first = await api.app.inject({ method: 'POST', url: '/faucet/drip', headers: bearer(alice.token), payload: {} });
    expect(first.statusCode).toBe(200);
    expect(first.json()).toMatchObject({ wax: { minted: true, txHash: `0x${'a'.repeat(64)}` } });
    expect(api.waxMinted).toEqual([alice.address]);

    api.faucet.failWax = true;
    const bob = await signIn(api, KEYS.bob);
    const second = await api.app.inject({ method: 'POST', url: '/faucet/drip', headers: bearer(bob.token), payload: {} });
    expect(second.statusCode).toBe(200);
    expect(second.json()).toMatchObject({ wax: { minted: false } });
    expect(api.sent).toHaveLength(2);
  });

  it('stops at the global daily cap', async () => {
    api = await testApi({ FAUCET_DAILY_CAP_WEI: (5n * 10n ** 16n).toString() });
    const alice = await signIn(api, KEYS.alice);
    const bob = await signIn(api, KEYS.bob);
    expect((await api.app.inject({ method: 'POST', url: '/faucet/drip', headers: bearer(alice.token), payload: {} })).statusCode).toBe(200);
    const capped = await api.app.inject({ method: 'POST', url: '/faucet/drip', headers: bearer(bob.token), payload: {} });
    expect(capped.statusCode).toBe(503);
    expect(capped.json()).toMatchObject({ error: 'faucet_cap' });
  });

  it('does not count a drip that failed to send', async () => {
    api = await testApi();
    const { token } = await signIn(api, KEYS.alice);
    api.faucet.failNext = true;
    expect((await api.app.inject({ method: 'POST', url: '/faucet/drip', headers: bearer(token), payload: {} })).statusCode).toBe(502);
    expect((await api.app.inject({ method: 'POST', url: '/faucet/drip', headers: bearer(token), payload: {} })).statusCode).toBe(200);
  });

  it('says so when the faucet is off or dry', async () => {
    api = await testApi({}, { faucet: false });
    const { token } = await signIn(api, KEYS.alice);
    expect((await api.app.inject({ method: 'POST', url: '/faucet/drip', headers: bearer(token), payload: {} })).json()).toMatchObject({ error: 'faucet_off' });
    await api.app.close();

    api = await testApi();
    api.faucet.balance = 0n;
    const dry = await signIn(api, KEYS.alice);
    expect((await api.app.inject({ method: 'POST', url: '/faucet/drip', headers: bearer(dry.token), payload: {} })).json()).toMatchObject({ error: 'faucet_low' });
  });
});

describe('tables', () => {
  const contract = '0x1111111111111111111111111111111111111111';

  it('invites a friend to the inspector’s seat, once', async () => {
    api = await testApi();
    const host = await signIn(api, KEYS.alice);
    const friend = await signIn(api, KEYS.bob);
    const made = await api.app.inject({ method: 'POST', url: '/tables', headers: bearer(host.token), payload: { game: 'tidegate', contract, tableId: '7' } });
    expect(made.statusCode).toBe(201);
    const { code, link } = made.json() as { code: string; link: string };
    expect(code).toMatch(/^[A-HJKMNP-Z2-9]{6}$/);
    expect(link).toBe(`https://tamgagame.vercel.app/#table=${code}`);

    const look = await api.app.inject({ method: 'GET', url: `/tables/${code.toLowerCase()}` });
    expect(look.json()).toMatchObject({ seat: 'open', host: expect.stringMatching(/^Courier/) });
    expect(JSON.stringify(look.json())).not.toContain(host.userId);

    expect((await api.app.inject({ method: 'POST', url: `/tables/${code}/join`, headers: bearer(host.token) })).statusCode).toBe(409);
    const joined = await api.app.inject({ method: 'POST', url: `/tables/${code}/join`, headers: bearer(friend.token) });
    expect(joined.json()).toMatchObject({ seat: 'yours' });
    expect((await api.app.inject({ method: 'POST', url: `/tables/${code}/join`, headers: bearer(friend.token) })).statusCode).toBe(200);
  });

  it('closes a table after a day', async () => {
    api = await testApi();
    const host = await signIn(api, KEYS.alice);
    const { code } = (await api.app.inject({ method: 'POST', url: '/tables', headers: bearer(host.token), payload: { game: 'tidegate', contract, tableId: '1' } })).json() as { code: string };
    api.clock.advance(24 * 3600_000 + 1);
    expect((await api.app.inject({ method: 'GET', url: `/tables/${code}` })).statusCode).toBe(404);
  });

  it('only invites to the Tidegate', async () => {
    api = await testApi();
    const host = await signIn(api, KEYS.alice);
    const res = await api.app.inject({ method: 'POST', url: '/tables', headers: bearer(host.token), payload: { game: 'giftRing', contract, tableId: '1' } });
    expect(res.statusCode).toBe(400);
  });
});

describe('the edges', () => {
  it('allows the game’s origin and refuses others', async () => {
    api = await testApi({ NODE_ENV: 'production' });
    const ok = await api.app.inject({ method: 'GET', url: '/health', headers: { origin: 'https://tamgagame.vercel.app' } });
    expect(ok.headers['access-control-allow-origin']).toBe('https://tamgagame.vercel.app');
    const other = await api.app.inject({ method: 'GET', url: '/health', headers: { origin: 'https://evil.example' } });
    expect(other.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('rate-limits sign-in', async () => {
    api = await testApi();
    const address = privateKeyToAccount(KEYS.alice).address;
    const codes: number[] = [];
    for (let i = 0; i < 12; i += 1) codes.push((await api.app.inject({ method: 'POST', url: '/auth/guest/nonce', payload: { address } })).statusCode);
    expect(codes.slice(0, 10).every((c) => c === 200)).toBe(true);
    expect(codes.at(-1)).toBe(429);
  });

  it('refuses a bad environment with every problem listed', async () => {
    const { loadConfig } = await import('../src/config.js');
    expect(() => loadConfig({ MONGODB_URI: 'postgres://x', JWT_SECRET: 'short' })).toThrow(/MONGODB_URI[\s\S]*JWT_SECRET/);
    expect(() => loadConfig({ MONGODB_URI: 'mongodb://x', JWT_SECRET: 'x'.repeat(32), FAUCET_PRIVATE_KEY: `0x${'1'.repeat(64)}` })).toThrow(/SEPOLIA_RPC_URL/);
    // Blank optional variables count as unset.
    const blank = loadConfig({ MONGODB_URI: 'mongodb://x', JWT_SECRET: 'x'.repeat(32), FAUCET_PRIVATE_KEY: '', WAX_ADDRESS: '', PRIVY_APP_ID: '', PRIVY_APP_SECRET: '' });
    expect(blank.FAUCET_PRIVATE_KEY).toBeUndefined();
    expect(blank.WAX_ADDRESS).toBeUndefined();
  });
});
