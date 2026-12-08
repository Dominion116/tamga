import type { PrivyWalletLike } from '../signer';

/*
 * What the lazily loaded Privy bridge (PrivyBridge.tsx) publishes, for the account actions to wait
 * on. This file is tiny and always loaded; Privy's own package loads only when someone signs in.
 */

export interface PrivyLink {
  ready: boolean;
  authenticated: boolean;
  /** The embedded wallet if there is one, else the first connected Ethereum wallet. */
  wallet: PrivyWalletLike | null;
  login(): void;
  logout(): Promise<void>;
  getAccessToken(): Promise<string | null>;
}

let link: PrivyLink | null = null;
/** Set when the login window closes without a sign-in; cleared when a new login starts. */
let loginError: string | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

export function publishPrivy(next: PrivyLink | null): void {
  link = next;
  notify();
}

export function reportLoginError(error: string): void {
  loginError = error;
  notify();
}

export function clearLoginError(): void {
  loginError = null;
}

export class LoginCancelled extends Error {
  constructor(reason: string) {
    super(reason);
    this.name = 'LoginCancelled';
  }
}

/**
 * Resolves with `pick(link)` once it is not null; rejects on a login error (when `failOnLoginError`)
 * or after `timeoutMs`.
 */
export function waitForPrivy<T>(pick: (link: PrivyLink) => T | null, timeoutMs: number, failOnLoginError = false): Promise<T> {
  return new Promise((resolve, reject) => {
    const check = (): boolean => {
      if (failOnLoginError && loginError) {
        reject(new LoginCancelled(loginError));
        return true;
      }
      const value = link ? pick(link) : null;
      if (value !== null) {
        resolve(value);
        return true;
      }
      return false;
    };
    if (check()) return;
    const timer = setTimeout(() => {
      listeners.delete(listener);
      reject(new Error('Privy did not answer in time.'));
    }, timeoutMs);
    const listener = () => {
      if (check()) {
        clearTimeout(timer);
        listeners.delete(listener);
      }
    };
    listeners.add(listener);
  });
}

export const currentPrivy = (): PrivyLink | null => link;
