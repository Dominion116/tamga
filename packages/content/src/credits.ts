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
      { role: 'Seals', name: 'Zama', url: 'https://www.zama.ai' },
      { role: 'Interface', name: 'React', url: 'https://react.dev' },
      { role: 'Build', name: 'Vite', url: 'https://vite.dev' },
    ],
  },
];
