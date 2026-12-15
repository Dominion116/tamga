// Types, ABIs and Sepolia addresses shared by the game, the API and the contracts.
// Types, ABIs (abis.ts, generated) and Sepolia addresses (addresses.sepolia.json, from the deploy).

/** The logical pixel canvas every piece of art is authored for (PRD §5.1). */
export const BASE_WIDTH = 320;
export const BASE_HEIGHT = 180;

export { CONTRACT_NAMES, contractAddress, contractsDeployed, tokenAddress } from './contracts';
export type { ContractName } from './contracts';
export * from './abis';
