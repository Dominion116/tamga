// A loose stand-in for @privy-io/node, for the local typecheck only (no sibling has it; see
// CLAUDE.md). Render's build checks against the real package. Covers what src/privy.ts uses.
declare module '@privy-io/node' {
  export interface VerifyAccessTokenResponse {
    app_id: string;
    issuer: string;
    issued_at: number;
    expiration: number;
    session_id: string;
    user_id: string;
  }
  export class PrivyClient {
    constructor(options: { appId: string; appSecret: string });
    utils(): { auth(): { verifyAccessToken(accessToken: string): Promise<VerifyAccessTokenResponse> } };
  }
}
