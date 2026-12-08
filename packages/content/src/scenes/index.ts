import type { Scene } from '../types';
import { CH1_SCENES } from './ch1';
import { CH2_SCENES } from './ch2';
import { CH3_SCENES } from './ch3';
import { CH4_SCENES } from './ch4';
import { CH5_SCENES } from './ch5';
import { PROLOGUE_SCENES } from './prologue';

/** Every dialogue scene, in story order. */
export const SCENES: readonly Scene[] = [...PROLOGUE_SCENES, ...CH1_SCENES, ...CH2_SCENES, ...CH3_SCENES, ...CH4_SCENES, ...CH5_SCENES];
