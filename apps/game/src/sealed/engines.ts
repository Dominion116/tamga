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
};
