import { describe, expect, it } from 'vitest';
import { compute14DayTrend, formatWeeklyReportText } from '../src/core/analytics';
import { createInitialPlayerState } from '../src/core/economy';
import { getCollectibleById } from '../src/core/packs';
import {
  ALL_BEE_LEVELS,
  ALL_SPELLING_ORIGIN_IDS,
  ALL_SPELLING_POS,
} from '../src/subjects/english/spellingOrigins';
import {
  ENGLISH_SPELLING_SETS,
  getAllSpellingItems,
  getSpellingItemLookup,
  getSpellingSetsByBeeLevel,
  getSpellingSetsByTier,
} from '../src/subjects/english/spellingSets';
import { SPELLING_SETS_PHASE13C_G5 } from '../src/subjects/english/spellingSetsPhase13C_G5';
import { SPELLING_SETS_PHASE13C_THREE_BEE } from '../src/subjects/english/spellingSetsPhase13C_ThreeBee';
import {
  buildSpellingLetterTiles,
  buildVocabularyRoundQuestions,
} from '../src/subjects/english/spellingTypes';

describe('Phase 13C Layer 1: Complete 90-Set / 450-Word SLSL-Scale Spelling Bee Catalog & Full-App Loop', () => {
  it('validates all 90 sets / 450 unique words, exact Bee tier splits, all 10 language origins, and zero spoilers', () => {
    expect(SPELLING_SETS_PHASE13C_G5).toHaveLength(16);
    expect(SPELLING_SETS_PHASE13C_THREE_BEE).toHaveLength(20);
    expect(ENGLISH_SPELLING_SETS).toHaveLength(90);

    // Exact grade-tier counts
    expect(getSpellingSetsByTier(1)).toHaveLength(15); // G2: 75 words (One Bee)
    expect(getSpellingSetsByTier(2)).toHaveLength(17); // G3: 85 words (One Bee)
    expect(getSpellingSetsByTier(3)).toHaveLength(18); // G4: 90 words (Two Bee)
    expect(getSpellingSetsByTier(4)).toHaveLength(40); // G5: 20 Two Bee + 20 Three Bee = 200 words

    // Exact Scripps Bee difficulty counts
    expect(getSpellingSetsByBeeLevel('one-bee')).toHaveLength(32); // 160 words
    expect(getSpellingSetsByBeeLevel('two-bee')).toHaveLength(38); // 190 words
    expect(getSpellingSetsByBeeLevel('three-bee')).toHaveLength(20); // 100 words

    const validOrigins = new Set<string>(ALL_SPELLING_ORIGIN_IDS);
    const validPos = new Set<string>(ALL_SPELLING_POS);
    const validBees = new Set<string>(ALL_BEE_LEVELS);
    const seenSetIds = new Set<string>();
    const seenItemIds = new Set<string>();
    const seenWords = new Set<string>();
    const representedOrigins = new Set<string>();

    const allPool = getAllSpellingItems();
    expect(allPool).toHaveLength(450);

    for (const set of ENGLISH_SPELLING_SETS) {
      expect(seenSetIds.has(set.id)).toBe(false);
      seenSetIds.add(set.id);
      expect(validBees.has(set.beeLevel)).toBe(true);
      expect(getCollectibleById(set.emblemCollectibleId)).toBeTruthy();
      expect(set.items).toHaveLength(5);

      for (const item of set.items) {
        expect(seenItemIds.has(item.id)).toBe(false);
        seenItemIds.add(item.id);
        expect(item.word).toMatch(/^[a-z]+$/);
        expect(seenWords.has(item.word)).toBe(false);
        seenWords.add(item.word);

        expect(validPos.has(item.partOfSpeech)).toBe(true);
        expect(validOrigins.has(item.languageOfOrigin)).toBe(true);
        representedOrigins.add(item.languageOfOrigin);

        expect(item.syllables.replace(/-/g, '')).toBe(item.word);
        expect(item.word.includes(item.trickyPart.toLowerCase())).toBe(true);

        const blankMatches = item.contextSentence.match(/___/g) ?? [];
        expect(blankMatches).toHaveLength(1);
        const wordRe = new RegExp(`\\b${item.word}\\b`, 'i');
        expect(wordRe.test(item.contextSentence)).toBe(false);
        expect(wordRe.test(item.definition)).toBe(false);
        expect(item.memoryTip.length).toBeGreaterThan(10);

        const tiles = buildSpellingLetterTiles(item.word, 7);
        expect(tiles).toHaveLength(item.word.length + 3);
        const remaining = [...tiles];
        for (const ch of item.word) {
          const idx = remaining.indexOf(ch);
          expect(idx).toBeGreaterThanOrEqual(0);
          remaining.splice(idx, 1);
        }
      }

      const vocabQs = buildVocabularyRoundQuestions(set, allPool, 2, 19);
      expect(vocabQs).toHaveLength(2);
      for (const q of vocabQs) {
        expect(q.choices).toHaveLength(4);
        expect(new Set(q.choices.map((c) => c.trim().toLowerCase())).size).toBe(4);
        expect(q.choices[q.correctIndex]).toBe(q.targetItem.definition.trim());
      }
    }

    expect(seenWords.size).toBe(450);
    // Every single one of the 10 Scripps language origins must be represented in the 450-word catalog!
    expect(representedOrigins.size).toBe(10);
    expect(getSpellingItemLookup().size).toBe(450);
  });

  it('integrates 90-set / 450-word Spelling Bee progress and 90s Spell-Off best score into analytics & weekly report', () => {
    const player = createInitialPlayerState('Chloe');
    player.completedSpellingIds = [
      'en-spell-t1-01',
      'en-spell-p13b-g4-01',
      'en-spell-p13c-3b-01',
      'custom-spell-fake-id', // custom set must NOT inflate built-in catalog denominator or count
    ];
    player.bestSpellOffScore = 19;

    const trend = compute14DayTrend(player, '2026-12-13');
    const enHall = trend.labCoverage.find((h) => h.id === 'english')!;
    expect(enHall.completed).toBe(3); // only 3 built-in spelling sets counted
    // 100 word sets + 12 reading + 16 roots + 16 grammar + 90 spelling + 12 figurative + 20 chapters = 266
    expect(enHall.total).toBe(266);

    const report = formatWeeklyReportText(player, '2026-12-13T12:00:00.000Z');
    expect(report).toContain('美式 Spelling Bee：通關 3 / 90 組（15/450 詞）');
    expect(report).toContain('90 秒 Spell-Off 最佳 19 詞');
  });
});
