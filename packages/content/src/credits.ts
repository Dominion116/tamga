/**
 * The people and projects named on the Credits screen. Asset credits (art, audio, fonts) are not
 * listed here: the screen reads them from apps/game/public/assets/manifest.json, so a licence
 * recorded there is always credited.
 */
export interface CreditEntry {
  role: string;
  name: string;
  url?: string;
}

export interface CreditSection {
  title: string;
  entries: readonly CreditEntry[];
}

export const CREDITS: readonly CreditSection[] = [
  {
    title: 'Tamga',
    entries: [{ role: 'Story, design and code', name: 'The Tamga team' }],
  },
  {
    title: 'Built with',
    entries: [
      { role: 'Seals', name: 'Zama FHEVM', url: 'https://www.zama.ai' },
      { role: 'Sealed Wax', name: 'OpenZeppelin Confidential Contracts', url: 'https://github.com/OpenZeppelin/openzeppelin-confidential-contracts' },
      { role: 'The city', name: 'Phaser', url: 'https://phaser.io' },
      { role: 'Interface', name: 'React', url: 'https://react.dev' },
      { role: 'Build', name: 'Vite', url: 'https://vite.dev' },
      { role: 'The road to Sepolia', name: 'viem', url: 'https://viem.sh' },
      { role: 'Accounts', name: 'Privy', url: 'https://www.privy.io' },
      { role: 'Contracts toolkit', name: 'Hardhat', url: 'https://hardhat.org' },
      { role: 'The courier office', name: 'Fastify and MongoDB Atlas', url: 'https://fastify.dev' },
    ],
  },
];
