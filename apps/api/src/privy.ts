import { PrivyClient } from '@privy-io/node';
import type { Config } from './config.js';

/*
 * Privy sign-in (PRD §11.1): the game sends the access token Privy gave the player, and the API
 * checks it against the app's keys. Privy keeps the identity; the API keeps only the DID (§10.2).
 */

export interface Privy {
  /** The player's Privy DID (did:privy:…), or null if the token is invalid or expired. */
  verify(accessToken: string): Promise<string | null>;
}

/** Null when Privy is not configured: account sign-in is then off, and guests still play. */
export function privyVerifier(config: Config): Privy | null {
  if (!config.PRIVY_APP_ID || !config.PRIVY_APP_SECRET) return null;
  const client = new PrivyClient({ appId: config.PRIVY_APP_ID, appSecret: config.PRIVY_APP_SECRET });
  return {
    async verify(accessToken) {
      try {
        const claims = await client.utils().auth().verifyAccessToken(accessToken);
        return claims.user_id;
      } catch {
        return null;
      }
    },
  };
}
