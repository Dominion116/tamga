import { z } from 'zod';

/*
 * Configuration from the environment (PRD §10.5), validated once at start. Every variable is
 * listed in .env.example. Secrets (the JWT secret, the faucet key, the Atlas URI) never leave the
 * server.
 */

const ETH = 10n ** 18n;

const wei = (fallback: bigint) =>
  z
    .string()
    .regex(/^\d+$/, 'must be a whole number of wei')
    .optional()
    .transform((v) => (v === undefined ? fallback : BigInt(v)));

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65_535).default(8080),
  HOST: z.string().default('0.0.0.0'),
  MONGODB_URI: z.string().regex(/^mongodb(\+srv)?:\/\//, 'must be a mongodb:// or mongodb+srv:// URI'),
  MONGODB_DB: z.string().min(1).default('tamga'),
  JWT_SECRET: z.string().min(32, 'must be at least 32 characters'),
  /** Comma-separated origins allowed by CORS. */
  CORS_ORIGINS: z
    .string()
    .default('https://tamgagame.pages.dev,https://tamgagame.vercel.app')
    .transform((v) =>
      v
        .split(',')
        .map((o) => o.trim())
        .filter(Boolean),
    ),
  /** Where invite links point. */
  GAME_URL: z.url().default('https://tamgagame.pages.dev'),
  SEPOLIA_RPC_URL: z.url().optional(),
  /** Without it the faucet is off: /faucet/drip answers 503 and /health says so. */
  FAUCET_PRIVATE_KEY: z
    .string()
    .regex(/^0x[0-9a-fA-F]{64}$/, 'must be a 0x-prefixed 32-byte hex key')
    .optional(),
  /** The Wax contract (Phase 11). With the faucet on, each drip also mints 5 sealed Wax; the faucet's
   *  address must be the contract's minter (WAX_MINTER at deploy, or Wax.setMinter). */
  WAX_ADDRESS: z
    .string()
    .regex(/^0x[0-9a-fA-F]{40}$/, 'must be a 0x-prefixed 20-byte address')
    .optional(),
  /** Privy (PRD §11.1). Without both, /auth/privy and /auth/upgrade answer 503 and guests still play. */
  PRIVY_APP_ID: z.string().min(1).optional(),
  PRIVY_APP_SECRET: z.string().min(1).optional(),
  /**
   * 0.005 ETH: Sepolia gas is about 0.001 gwei, so a whole game costs around 0.00002 ETH. This covers hundreds of rounds
   * and still leaves room if gas spikes (docs/contracts-gas.md has the gas each game uses).
   */
  FAUCET_DRIP_WEI: wei(ETH / 200n),
  /** 1 ETH a day in all. The faucet's own balance is the real limit: it refuses a drip it cannot cover. */
  FAUCET_DAILY_CAP_WEI: wei(ETH),
  /** /health warns below 0.02 ETH, about four drips. */
  FAUCET_LOW_WEI: wei(ETH / 50n),
});

export type Config = z.output<typeof schema>;

/** Reads and checks the environment; throws one readable error listing every problem. A blank
 *  variable counts as unset: .env.example and Render's form both leave optional ones empty. */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = schema.safeParse(Object.fromEntries(Object.entries(env).filter(([, v]) => v?.trim())));
  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => `  ${i.path.join('.') || '(env)'}: ${i.message}`);
    throw new Error(`Invalid environment:\n${lines.join('\n')}`);
  }
  if (parsed.data.FAUCET_PRIVATE_KEY && !parsed.data.SEPOLIA_RPC_URL) {
    throw new Error('Invalid environment:\n  SEPOLIA_RPC_URL: required when FAUCET_PRIVATE_KEY is set');
  }
  if (Boolean(parsed.data.PRIVY_APP_ID) !== Boolean(parsed.data.PRIVY_APP_SECRET)) {
    throw new Error('Invalid environment:\n  PRIVY_APP_ID, PRIVY_APP_SECRET: set both, or neither');
  }
  return parsed.data;
}
