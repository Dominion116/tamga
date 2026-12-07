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
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
