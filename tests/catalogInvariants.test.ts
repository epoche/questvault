import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS } from '../src/core/achievements';
import { COLLECTIBLES, getCollectiblesByPack, MYSTERY_PACKS, PACK_CATEGORIES } from '../src/core/packs';
import { ROOM_DECOR_ITEMS } from '../src/core/roomCatalog';
import { BUILTIN_CHAPTER_SERIES } from '../src/subjects/chinese/chapterStories';
import { BUILTIN_CHINESE_RHETORIC_SETS } from '../src/subjects/chinese/chineseRhetoricSets';
import { CHINESE_READING_QUESTS } from '../src/subjects/chinese/readingQuests';
import { BUILTIN_SHORT_ESSAY_PROMPTS } from '../src/subjects/chinese/shortEssayPrompts';
import { BUILTIN_TYPO_PUNCTUATION_SETS } from '../src/subjects/chinese/typoPunctuationSets';
import { BUILTIN_CHINESE_SETS } from '../src/subjects/chinese/wordSets';
import { BUILTIN_ENGLISH_CHAPTER_SERIES } from '../src/subjects/english/englishChapterStories';
import { ENGLISH_GRAMMAR_SETS } from '../src/subjects/english/grammarSets';
import { ENGLISH_READING_QUESTS } from '../src/subjects/english/readingQuests';
import { ENGLISH_SPELLING_SETS } from '../src/subjects/english/spellingSets';
import { BUILTIN_WORD_SETS } from '../src/subjects/english/wordSets';
import { ALL_LOGIC_MODULES } from '../src/subjects/logic/logicTypes';
import { BUILTIN_MATH_SETS } from '../src/subjects/math/questSets';
import { CLOCK_MEASURE_UNITS } from '../src/subjects/math/clockMeasureEngine';
import { SCIENCE_EXPLORE_UNITS } from '../src/subjects/explore/scienceUnits';
import { SOCIAL_EXPLORE_UNITS } from '../src/subjects/explore/socialUnits';

/**
 * Single Source of Truth for global catalog totals & cross-catalog structural invariants.
 * When adding future packs/achievements/series, update ONLY this file (not 6 old phase files!).
 */
describe('Global Catalog Invariants (Single Source of Truth)', () => {
  it('maintains exact global catalog counts and dynamic All-N category label', () => {
    expect(MYSTERY_PACKS).toHaveLength(58);
    expect(COLLECTIBLES).toHaveLength(470);
    expect(PACK_CATEGORIES.find((c) => c.id === 'all')?.label).toBe(`All ${MYSTERY_PACKS.length}`);
    expect(ACHIEVEMENTS).toHaveLength(47);
    expect(ROOM_DECOR_ITEMS).toHaveLength(16);
    expect(new Set(ROOM_DECOR_ITEMS.map((d) => d.id)).size).toBe(16);
    expect(BUILTIN_CHAPTER_SERIES).toHaveLength(10);
    expect(BUILTIN_ENGLISH_CHAPTER_SERIES).toHaveLength(5);
    expect(ALL_LOGIC_MODULES).toHaveLength(8);
    expect(BUILTIN_MATH_SETS).toHaveLength(56);
    expect(CLOCK_MEASURE_UNITS).toHaveLength(13);
    expect(BUILTIN_WORD_SETS).toHaveLength(112);
    expect(ENGLISH_READING_QUESTS).toHaveLength(20);
    expect(ENGLISH_GRAMMAR_SETS).toHaveLength(23);
    expect(ENGLISH_SPELLING_SETS).toHaveLength(92);
    expect(BUILTIN_CHINESE_SETS).toHaveLength(112);
    expect(CHINESE_READING_QUESTS).toHaveLength(20);
    expect(BUILTIN_TYPO_PUNCTUATION_SETS).toHaveLength(16);
    expect(BUILTIN_CHINESE_RHETORIC_SETS).toHaveLength(12);
    expect(BUILTIN_SHORT_ESSAY_PROMPTS).toHaveLength(10);
    expect(SCIENCE_EXPLORE_UNITS).toHaveLength(25);
    expect(SOCIAL_EXPLORE_UNITS).toHaveLength(24);
  });

  it('guarantees globally unique pack IDs, collectible IDs, collectible names, and achievement IDs', () => {
    expect(new Set(MYSTERY_PACKS.map((p) => p.id)).size).toBe(MYSTERY_PACKS.length);
    expect(new Set(COLLECTIBLES.map((c) => c.id)).size).toBe(COLLECTIBLES.length);
    expect(new Set(COLLECTIBLES.map((c) => c.name.trim().toLowerCase())).size).toBe(
      COLLECTIBLES.length,
    );
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length);

    for (const pack of MYSTERY_PACKS) {
      const items = getCollectiblesByPack(pack.id);
      expect(items.length).toBeGreaterThanOrEqual(6);
      expect(items.filter((i) => i.rarity === 'chroma')).toHaveLength(1);
    }
  });
});
