import type { Hex } from 'viem';
import { generatePrivateKey } from 'viem/accounts';
import { toast } from '../components/ui';
import type { SessionReply, UserKind } from '../net/api';
import { api, ApiError, isOffline } from '../net/api';
import { flushCloud, startCloudSync, stopCloudSync } from '../net/cloudSync';
import { accountsEnabled, apiEnabled } from '../net/config';
import type { ApiSession } from '../net/session';
import { getSession, setSession } from '../net/session';
import { readJson, writeJson } from '../state/persist';
import type { AccountState, NetStatus } from '../state/store';
import { getState, setState } from '../state/store';
import { balanceOf } from './chain';
import { readGuestKey, writeGuestKey } from './keyStore';
import { clearLoginError, currentPrivy, LoginCancelled, waitForPrivy } from './privy/link';
import type { PrivyWalletLike, Signer } from './signer';
import { guestSigner, privySigner, setSigner } from './signer';

/*
 * Accounts and wallets (PRD §11): playing as a guest, signing in with Privy, upgrading a guest,
 * signing out, and the purse. Plain functions like the store's other actions; everything that
 * talks to the network runs in the background and reports through `session.net` and toasts, so
 * the game never waits on the API to start playing.
 */

const PRIVY_READY_MS = 30_000;
const LOGIN_MS = 15 * 60_000;
const WALLET_MS = 60_000;

/** The same courier name the API gives (routes/auth.ts), so it shows before the API answers. */
export const courierName = (address: string): string => `Player ${address.slice(2, 6).toUpperCase()}`;

function setNet(status: NetStatus, message: string | null = null): void {
  setState((s) => (s.session.net.status === status && s.session.net.message === message ? s : { ...s, session: { ...s.session, net: { status, message } } }));
}

function patchAccount(patch: Partial<AccountState>): void {
  setState((s) => ({ ...s, account: { ...s.account, ...patch } }));
}

function patchPurse(patch: Partial<AppPurse>): void {
  setState((s) => ({ ...s, session: { ...s.session, purse: { ...s.session.purse, ...patch } } }));
}
type AppPurse = ReturnType<typeof getState>['session']['purse'];

const setPrivyMounted = (privy: boolean) => setState((s) => (s.session.privy === privy ? s : { ...s, session: { ...s.session, privy } }));

/** In words for the player, with the real reason kept for the console. */
function explain(error: unknown): string {
  if (isOffline(error)) return 'The server can’t be reached. Your progress is saved on this device for now.';
  if (error instanceof ApiError) return error.message;
  console.error(error);
  return error instanceof Error ? error.message : 'Something went wrong.';
}

const toSession = (reply: SessionReply, address: string): ApiSession => ({
  token: reply.token,
  expiresAt: reply.expiresAt,
  userId: reply.user.id,
  kind: reply.user.kind,
  address: address.toLowerCase(),
});

// ── Signing in to the API ───────────────────────────────────────────────────

/** Nonce, signature, token: the guest route, or the Privy route with Privy's access token. */
async function signInToApi(kind: UserKind, signer: Signer, privyToken: string | null = null): Promise<ApiSession | null> {
  if (!apiEnabled) {
    setNet('offline', 'Online saving is not set up. Your progress is saved on this device.');
    return null;
  }
  const existing = getSession({ address: signer.address, kind });
  if (existing) {
    goOnline();
    return existing;
  }
  setNet('connecting');
  try {
    const { message } = await api.nonce(signer.address);
    const signature = await signer.signMessage(message);
    const reply =
      kind === 'guest' ? await api.guestVerify(signer.address, signature) : await api.privy(privyToken ?? '', signer.address, signature);
    const session = toSession(reply, signer.address);
    setSession(session);
    patchAccount({ displayName: reply.user.displayName });
    goOnline();
    return session;
  } catch (error) {
    setNet('failed', explain(error));
    return null;
  }
}

function goOnline(): void {
  setNet('online');
  startCloudSync();
  void autoTopUp();
}

// ── Guests (PRD §11.2) ──────────────────────────────────────────────────────

async function ensureGuestKey(): Promise<Hex> {
  const existing = await readGuestKey();
  if (existing) return existing;
  const key = generatePrivateKey();
  await writeGuestKey(key);
  return key;
}

/** The first-visit "Play as guest", and the Judge's Path: the game starts at once; the key and the API follow. */
export function playAsGuest(): void {
  setState((s) => (s.account.mode === 'guest' ? s : { ...s, account: { ...s.account, mode: 'guest', displayName: 'Courier', address: null } }));
  void connectGuest();
}

async function connectGuest(): Promise<void> {
  let key: Hex;
  try {
    key = await ensureGuestKey();
  } catch {
    setNet('failed', 'This browser can’t store your guest account (is it a private window?). You can play, but nothing is saved online.');
    return;
  }
  const signer = guestSigner(key);
  setSigner(signer);
  const { displayName } = getState().account;
  patchAccount({ address: signer.address, displayName: displayName && displayName !== 'Player' && displayName !== 'Courier' ? displayName : courierName(signer.address) });
  void refreshPurse();
  await signInToApi('guest', signer);
}

/** Settings → Account: the guest key, to keep somewhere safe. */
export async function exportGuestKey(): Promise<Hex | null> {
  return readGuestKey();
}

// ── Accounts (PRD §11.1) ────────────────────────────────────────────────────

/** Opens Privy's sign-in if needed, and waits for a wallet. Null if the player closed it. */
async function privyWallet(): Promise<PrivyWalletLike | null> {
  setPrivyMounted(true);
  try {
    const link = await waitForPrivy((l) => (l.ready ? l : null), PRIVY_READY_MS);
    clearLoginError();
    if (!link.authenticated) link.login();
    return await waitForPrivy((l) => (l.authenticated && l.wallet ? l.wallet : null), LOGIN_MS, true);
  } catch (error) {
    if (error instanceof LoginCancelled) toast.show({ tone: 'info', title: 'Sign-in closed', body: 'Nothing changed.' });
    else toast.show({ tone: 'danger', title: 'Sign-in could not start', body: explain(error) });
    if (getState().account.mode !== 'account') setPrivyMounted(false);
    return null;
  }
}

function notOpenYet(): boolean {
  if (accountsEnabled) return false;
  toast.show({ tone: 'info', title: 'Accounts are not available yet', body: 'You can play as a guest for now.' });
  return true;
}

/** "Sign in" (after the consent screen): Privy, then the API. */
export async function signIn(): Promise<void> {
  if (notOpenYet()) return;
  patchAccount({ consented: true });
  const wallet = await privyWallet();
  if (!wallet) return;
  const signer = privySigner(wallet);
  setSigner(signer);
  setState((s) => ({ ...s, account: { ...s.account, mode: 'account', address: signer.address, displayName: courierName(signer.address) } }));
  void refreshPurse();
  const token = await currentPrivy()?.getAccessToken();
  await signInToApi('account', signer, token ?? null);
}

/** A returning account at boot: Privy remembers the login; if it does not, ask to sign in again. */
async function resumeAccount(): Promise<void> {
  if (!accountsEnabled) {
    setNet('signedOut', 'Signing in is not available. Your progress is saved on this device.');
    return;
  }
  setPrivyMounted(true);
  setNet('connecting');
  try {
    const link = await waitForPrivy((l) => (l.ready ? l : null), PRIVY_READY_MS);
    if (!link.authenticated) {
      setNet('signedOut', 'You are signed out on this device. Sign in again to sync your saves.');
      return;
    }
    const wallet = await waitForPrivy((l) => l.wallet, WALLET_MS);
    const signer = privySigner(wallet);
    setSigner(signer);
    patchAccount({ address: signer.address });
    void refreshPurse();
    await signInToApi('account', signer, await link.getAccessToken());
  } catch (error) {
    setNet('failed', explain(error));
  }
}

/** Settings → Account → Upgrade (PRD §11.2): the guest's saves and address move to the account. */
export async function upgradeToAccount(): Promise<void> {
  if (notOpenYet()) return;
  if (!getSession({ kind: 'guest' })) await connectGuest();
  const guest = getSession({ kind: 'guest' });
  if (!guest) {
    toast.show({ tone: 'danger', title: 'Can’t create an account right now', body: getState().session.net.message ?? 'The server can’t be reached.' });
    return;
  }
  await flushCloud();
  patchAccount({ consented: true });
  const wallet = await privyWallet();
  if (!wallet) return;
  const signer = privySigner(wallet);
  try {
    const accessToken = (await currentPrivy()?.getAccessToken()) ?? '';
    const { message } = await api.nonce(signer.address);
    const reply = await api.upgrade(guest.token, accessToken, signer.address, await signer.signMessage(message));
    stopCloudSync();
    setSession(toSession(reply, signer.address));
    setSigner(signer);
    setState((s) => ({
      ...s,
      account: { ...s.account, mode: 'account', address: signer.address, displayName: reply.user.displayName, consented: true },
    }));
    toast.show({
      tone: 'success',
      title: 'Your account is ready',
      body: reply.merged ? 'Your guest progress was added to your existing account.' : 'Sign in on any device to continue your game.',
    });
    void refreshPurse();
    goOnline();
  } catch (error) {
    toast.show({ tone: 'danger', title: 'Your account could not be created', body: explain(error) });
  }
}

/** Signs out of the account (or leaves guest play): the choice shows again. Saves stay on this device. */
export async function signOut(): Promise<void> {
  await flushCloud();
  stopCloudSync();
  const link = currentPrivy();
  if (link?.authenticated) {
    try {
      await link.logout();
    } catch {
      // Privy is unreachable: its session ends by itself; ours ends now.
    }
  }
  setSession(null);
  setSigner(null);
  setState((s) => ({
    ...s,
    account: { mode: 'unset', displayName: null, address: null, consented: s.account.consented },
    session: { ...s.session, privy: false, net: { status: 'offline', message: null }, purse: { wei: null, reading: false, toppingUp: false } },
  }));
}

let booted = false;

/** Once, as the app starts: reconnect whoever played last. */
export function resumeAtBoot(): void {
  if (booted) return;
  booted = true;
  const { mode } = getState().account;
  if (mode === 'guest') void connectGuest();
  else if (mode === 'account') void resumeAccount();
}

// ── The purse ───────────────────────────────────────────────────────────────

export async function refreshPurse(): Promise<bigint | null> {
  const { address } = getState().account;
  if (!address) return null;
  patchPurse({ reading: true });
  try {
    const wei = await balanceOf(address);
    patchPurse({ wei: wei.toString(), reading: false });
    return wei;
  } catch {
    patchPurse({ reading: false });
    return null;
  }
}

/** Reads the purse every few seconds until the drip lands (or a minute passes). */
async function watchPurse(before: string | null): Promise<void> {
  for (let i = 0; i < 12; i += 1) {
    await new Promise((r) => setTimeout(r, 5_000));
    const wei = await refreshPurse();
    if (wei !== null && wei.toString() !== before) return;
  }
}

const RETRY_FORMAT: Intl.DateTimeFormatOptions = { weekday: 'short', hour: '2-digit', minute: '2-digit' };

/** "Top up your purse" (PRD §10.4): Sepolia ETH for gas, once a day. */
export async function topUp(options: { quiet?: boolean } = {}): Promise<boolean> {
  const session = getSession();
  if (!session) {
    if (!options.quiet) {
      toast.show({ tone: 'danger', title: 'Not connected', body: getState().session.net.message ?? 'Sign in first, then top up.' });
    }
    return false;
  }
  patchPurse({ toppingUp: true });
  // The games' coins (cUSDT) come on their own, so a wallet that already has test ETH can still ask for them.
  void api.coins(session.token, session.address).catch(() => undefined);
  try {
    await api.drip(session.token, session.address);
    toast.show({ tone: 'success', title: 'Test funds are on the way', body: 'They usually arrive in under a minute.' });
    void watchPurse(getState().session.purse.wei);
    return true;
  } catch (error) {
    if (options.quiet) return false;
    const retryAt = error instanceof ApiError && typeof error.body.retryAt === 'string' ? new Date(error.body.retryAt) : null;
    toast.show({
      tone: 'danger',
      title: 'No test funds were sent',
      body: retryAt ? `${explain(error)} Next top-up: ${retryAt.toLocaleString(undefined, RETRY_FORMAT)}.` : explain(error),
    });
    return false;
  } finally {
    patchPurse({ toppingUp: false });
  }
}

/** A new guest or account starts with an empty purse: top it up once, unasked (PRD §11.2). */
async function autoTopUp(): Promise<void> {
  const { address } = getState().account;
  if (!address) return;
  const key = `drip:auto:${address.toLowerCase()}`;
  if (readJson(key) === true) return;
  const wei = await refreshPurse();
  if (wei !== 0n) return;
  writeJson(key, true);
  await topUp({ quiet: true });
}
