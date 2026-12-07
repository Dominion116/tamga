import { describe, expect, it } from 'vitest';
import { CHAPTERS } from './chapters';
import { chapterFor, nextChapter, requiredObjectives } from './lookup';
import { validateContent } from './validate';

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
});
