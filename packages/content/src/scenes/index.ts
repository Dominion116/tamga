import type { Scene } from '../types';
import { CH1_SCENES } from './ch1';
import { PROLOGUE_SCENES } from './prologue';

/** Every dialogue scene, in story order. Chapters II–V add theirs in later phases. */
export const SCENES: readonly Scene[] = [...PROLOGUE_SCENES, ...CH1_SCENES];
