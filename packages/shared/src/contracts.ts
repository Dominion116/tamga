type Hex = `0x${string}`;
import deployment from './addresses.sepolia.json';

/*
 * Tamga's contracts on Sepolia (PRD §9.5). addresses.sepolia.json is written by
 * packages/contracts/scripts/deploy.ts; until then it is empty and every table plays on the mock.
 */

export const CONTRACT_NAMES = ['Wax', 'LongWick', 'Tidegate', 'Granary', 'Lanternfall', 'Appraisal', 'GiftRing'] as const;
export type ContractName = (typeof CONTRACT_NAMES)[number];

const listed = deployment.contracts as Partial<Record<ContractName, string>>;

/** A contract's address on Sepolia, or null before the deploy. */
export function contractAddress(name: ContractName): Hex | null {
  const address = listed[name];
  return address && /^0x[0-9a-fA-F]{40}$/.test(address) ? (address as Hex) : null;
}

/** Whether all seven are deployed. */
export const contractsDeployed = CONTRACT_NAMES.every((name) => contractAddress(name) !== null);
