import type { NpcId } from './types';

/** What a character says once their scenes are done, or before the story reaches them. */
export const NPC_IDLE: Record<NpcId, string> = {
  wren: 'Deliver it on the Longest Night. Not before.',
  ledger: 'Noted.',
  tamsin: 'Mind the Ring. It remembers everything it has sealed, and tells no one.',
  orrin: 'Everything should be seen. Then nothing can hide.',
  silas: 'Early, as ever. One sees so much more that way.',
  ossery: 'Bring the market back, little courier. Then we’ll talk.',
  marrow: 'Mind the ice on the gangplank.',
  grell: 'Declare it, or don’t bring it.',
  hesper: 'The granary keeps no secrets. That is rather the trouble.',
  pell: 'Rules are rules. Somebody has to read them.',
  tuck: 'Noodles, hot! Only customer this week was the snow.',
  nell: 'Chestnuts! Two for a chip, three if you smile.',
};
