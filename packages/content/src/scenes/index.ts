import type { Scene } from '../types';
import { CH1_SCENES } from './ch1';
import { CH2_SCENES } from './ch2';
import { PROLOGUE_SCENES } from './prologue';

/** Every dialogue scene, in story order. Chapters III–V add theirs in later phases. */
export const SCENES: readonly Scene[] = [...PROLOGUE_SCENES, ...CH1_SCENES, ...CH2_SCENES];
