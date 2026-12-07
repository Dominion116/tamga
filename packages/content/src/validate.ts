import { CHAPTERS } from './chapters';
import { COLLECTIBLES, OBJECTIVES } from './objectives';
import { chapterSchema, collectibleSchema, objectiveSchema } from './schemas';
import { CHAPTER_IDS } from './types';

/**
 * Validates every content record against its schema, then the rules no single schema can see:
 * unique ids, references that resolve, and the v1 shape (PRD §7.1, §7.4). Returns a list of
 * problems; an empty list means the content is sound.
 */
export function validateContent(): string[] {
  const problems: string[] = [];

  const check = <T>(label: string, items: readonly T[], schema: { safeParse: (v: unknown) => { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } } }) => {
    items.forEach((item, i) => {
      const result = schema.safeParse(item);
      if (!result.success) {
        result.error?.issues.forEach((issue) =>
          problems.push(`${label}[${i}].${issue.path.map(String).join('.')}: ${issue.message}`),
        );
      }
    });
  };
  check('chapters', CHAPTERS, chapterSchema);
  check('objectives', OBJECTIVES, objectiveSchema);
  check('collectibles', COLLECTIBLES, collectibleSchema);

  const unique = (label: string, ids: readonly string[]) => {
    const seen = new Set<string>();
    ids.forEach((id) => {
      if (seen.has(id)) problems.push(`${label}: duplicate id "${id}"`);
      seen.add(id);
    });
  };
  unique('chapters', CHAPTERS.map((c) => c.id));
  unique('objectives', OBJECTIVES.map((o) => o.id));
  unique('collectibles', COLLECTIBLES.map((c) => c.id));
  unique('locations', CHAPTERS.flatMap((c) => c.locations));

  // Exactly the Prologue and five chapters, in order (PRD §7.1).
  if (CHAPTERS.map((c) => c.id).join() !== CHAPTER_IDS.join()) {
    problems.push(`chapters: expected ${CHAPTER_IDS.join(', ')} in that order`);
  }
  CHAPTERS.forEach((c, i) => {
    if (c.number !== i) problems.push(`${c.id}: number should be ${i}`);
  });

  const objectives = new Map(OBJECTIVES.map((o) => [o.id, o]));
  const collectibles = new Map(COLLECTIBLES.map((c) => [c.id, c]));
  const chapterIds = new Set<string>(CHAPTER_IDS);

  CHAPTERS.forEach((chapter) => {
    chapter.objectives.forEach((id) => {
      const objective = objectives.get(id);
      if (!objective) problems.push(`${chapter.id}: objective "${id}" does not exist`);
      else if (objective.chapter !== chapter.id) problems.push(`${chapter.id}: objective "${id}" belongs to ${objective.chapter}`);
    });
    chapter.collectibles.forEach((id) => {
      const collectible = collectibles.get(id);
      if (!collectible) problems.push(`${chapter.id}: collectible "${id}" does not exist`);
      else if (collectible.chapter !== chapter.id) problems.push(`${chapter.id}: collectible "${id}" belongs to ${collectible.chapter}`);
    });
    if (!chapter.objectives.some((id) => objectives.get(id)?.required)) {
      problems.push(`${chapter.id}: needs at least one required objective`);
    }
    if (chapter.unlockCondition.type === 'chapterComplete' && !chapterIds.has(chapter.unlockCondition.chapter)) {
      problems.push(`${chapter.id}: unlocks after an unknown chapter`);
    }
  });

  // Every objective and collectible is listed by its own chapter.
  OBJECTIVES.forEach((o) => {
    if (!CHAPTERS.find((c) => c.id === o.chapter)?.objectives.includes(o.id)) {
      problems.push(`objective "${o.id}" is not listed by ${o.chapter}`);
    }
  });
  COLLECTIBLES.forEach((c) => {
    if (!CHAPTERS.find((ch) => ch.id === c.chapter)?.collectibles.includes(c.id)) {
      problems.push(`collectible "${c.id}" is not listed by ${c.chapter}`);
    }
  });

  // Chapters I–V open seals 1–5, one each, in order; the Prologue opens none.
  CHAPTERS.forEach((c) => {
    const expected = c.number === 0 ? undefined : c.number;
    if (c.letterSeal?.index !== expected) problems.push(`${c.id}: letter seal should be ${expected ?? 'none'}`);
  });
  const fifth = CHAPTERS.find((c) => c.letterSeal?.index === 5);
  if (fifth?.letterSeal?.fragment !== null) problems.push('the fifth seal’s fragment must stay null: it is never shown');

  return problems;
}
