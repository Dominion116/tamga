import { buildApp } from './app.js';
import { sepoliaChain } from './chain.js';
import { loadConfig } from './config.js';
import { privyVerifier } from './privy.js';
import { MongoStore } from './store/mongo.js';

/** Starts the API: config, Atlas, Sepolia, then listen on $PORT (Render sets it). */
async function main(): Promise<void> {
  const config = loadConfig();
  const store = await MongoStore.connect(config.MONGODB_URI, config.MONGODB_DB);
  const chain = sepoliaChain(config);
  const privy = privyVerifier(config);
  const app = await buildApp({ config, store, chain, privy, logger: true });

  const stop = async (signal: string) => {
    app.log.info({ signal }, 'shutting down');
    await app.close();
    await store.close();
    process.exit(0);
  };
  process.on('SIGTERM', () => void stop('SIGTERM'));
  process.on('SIGINT', () => void stop('SIGINT'));

  await app.listen({ port: config.PORT, host: config.HOST });
  app.log.info({ faucet: chain.faucet ? chain.faucet.address : 'off', accounts: privy ? 'on' : 'off' }, 'Tamga API ready');
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
