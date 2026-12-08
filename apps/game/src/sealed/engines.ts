import { appraisalRules } from './mock/appraisal';
import { giftRingRules } from './mock/giftRing';
import { granaryRules } from './mock/granary';
import { lanternfallRules } from './mock/lanternfall';
import { lanternVoteRules } from './mock/lanternVote';
import { longWickRules } from './mock/longWick';
import { MockEngine } from './mock/MockEngine';
import { tidegateRules } from './mock/tidegate';

/**
 * The engines the boards use. Phase 12 replaces these with ChainEngines behind the same
 * interface; the boards do not change.
 */
export const engines = {
  longWick: new MockEngine(longWickRules),
  tidegate: new MockEngine(tidegateRules),
  granary: new MockEngine(granaryRules),
  lanternVote: new MockEngine(lanternVoteRules),
  lanternfall: new MockEngine(lanternfallRules),
  appraisal: new MockEngine(appraisalRules),
  giftRing: new MockEngine(giftRingRules),
};
