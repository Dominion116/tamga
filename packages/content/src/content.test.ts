import { describe, expect, it } from 'vitest';
import { CHAPTERS } from './chapters';
import { chapterFor, hubFor, nextChapter, requiredObjectives } from './lookup';
import { SCENES } from './scenes';
import type { Scene } from './types';
import { validateContent, validateScenes } from './validate';

describe('content', () => {
  it('passes every schema and cross-reference check', () => {
    expect(validateContent()).toEqual([]);
  });

  it('starts with the Prologue and Chapter I unlocked, and chains the rest', () => {
    const atStart = CHAPTERS.filter((c) => c.unlockCondition.type === 'start').map((c) => c.id);
    expect(atStart).toEqual(['prologue', 'ch1']);
    expect(nextChapter('ch1')?.id).toBe('ch2');
    expect(nextChapter('ch5')).toBeUndefined();
  });

  it('requires the sealed game in every chapter that has one', () => {
    expect(requiredObjectives('ch1').map((o) => o.id)).toContain('ch1-long-wick');
    expect(chapterFor('ch5').letterSeal?.fragment).toBeNull();
  });

  it('starts each chapter at its hub', () => {
    expect(hubFor('ch1').id).toBe('market-row');
    expect(hubFor('ch4').id).toBe('spire-moon-well');
  });

  it('tells the Prologue in three scenes, Chapter I in seven and Chapter II in seven', () => {
    expect(SCENES.filter((s) => s.chapter === 'prologue').map((s) => s.id)).toEqual(chapterFor('prologue').scenes);
    expect(SCENES.filter((s) => s.chapter === 'ch1')).toHaveLength(7);
    expect(SCENES.filter((s) => s.chapter === 'ch2')).toHaveLength(7);
    expect(SCENES.filter((s) => s.chapter === 'ch3')).toHaveLength(7);
    expect(SCENES.filter((s) => s.chapter === 'ch4')).toHaveLength(7);
    expect(SCENES.filter((s) => s.chapter === 'ch5')).toHaveLength(8);
  });

  it('catches a broken dialogue graph', () => {
    const [first, ...rest] = SCENES;
    if (!first) throw new Error('no scenes');
    const broken: Scene = {
      ...first,
      nodes: { ...first.nodes, stray: { speaker: 'narrator', text: 'Lost.', next: 'nowhere' } },
    };
    const problems = validateScenes([broken, ...rest]);
    expect(problems.some((p) => p.includes('"stray" is unreachable'))).toBe(true);
    expect(problems.some((p) => p.includes('"nowhere" does not exist'))).toBe(true);
  });

  it('never names the cryptography in dialogue (PRD §5.14)', () => {
    const words = /\b(fhe|ciphertext|encrypt\w*|decrypt\w*|homomorphic|blockchain)\b/i;
    const lines = SCENES.flatMap((s) => Object.values(s.nodes).flatMap((n) => [n.text, ...(n.choices ?? []).map((c) => c.label)]));
    expect(lines.filter((line) => words.test(line))).toEqual([]);
  });
});
