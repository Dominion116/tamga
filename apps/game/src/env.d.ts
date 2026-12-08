// Ambient types this app needs from Vite, declared here so the app does not depend on `vite/client`
// being resolvable (the local typecheck runs without node_modules; see CLAUDE.md).

declare module '*.module.css' {
  const classes: Readonly<Record<string, string>>;
  export default classes;
}

declare module '*.css';

interface ImportMetaEnv {
  readonly DEV: boolean;
  readonly PROD: boolean;
  readonly MODE: string;
  readonly BASE_URL: string;
  /** The Tamga API (apps/api on Render). Unset: the game plays offline, saves stay on the device. */
  readonly VITE_API_URL?: string;
  /** The Privy app id. Unset: only guests can play. */
  readonly VITE_PRIVY_APP_ID?: string;
  /** A Sepolia RPC for balances and the sealed tables. Defaults to a public one. */
  readonly VITE_SEPOLIA_RPC_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
