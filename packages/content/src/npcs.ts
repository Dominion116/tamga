import type { NpcId } from './types';

/** What a character says once their scenes are done, or before the story reaches them. */
export const NPC_IDLE: Record<NpcId, string> = {
  wren: 'I have to deliver this letter on Midwinter’s Eve.',
  ledger: 'Noted.',
  tamsin: 'Look after the ring, Wren. It can keep any secret.',
  orrin: 'If everyone can see everything, nobody can be cheated. That’s what I believed.',
  silas: 'I’m always early. You learn so much more that way.',
  ossery: 'Help the market, and I’ll help you. That’s our deal.',
  marrow: 'Careful on the ramp. It’s icy.',
  grell: 'Nothing leaves these docks until I’ve checked it.',
  hesper: 'We’ll get through the winter, as long as we look after each other.',
  pell: 'Rules are rules. But it doesn’t hurt to read them carefully.',
  tuck: 'Hot noodles! The best in the city. Also the only ones open.',
  nell: 'Hot chestnuts! Two for a coin, three if you smile.',
};
