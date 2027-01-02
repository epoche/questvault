import { describe, expect, it } from 'vitest';
import { getCollectibleById } from '../src/core/packs';
import {
  ALL_BEE_LEVELS,
  ALL_SPELLING_ORIGIN_IDS,
  ALL_SPELLING_POS,
} from '../src/subjects/english/spellingOrigins';
import {
  ENGLISH_SPELLING_SETS,
  getAllSpellingItems,
  getSpellingSetsByBeeLevel,
  getSpellingSetsByTier,
} from '../src/subjects/english/spellingSets';
import { SPELLING_SETS_PHASE13B_G2_G3 } from '../src/subjects/english/spellingSetsPhase13B_G2G3';
import { SPELLING_SETS_PHASE13B_G4 } from '../src/subjects/english/spellingSetsPhase13B_G4';
import {
  buildSpellingLetterTiles,
  buildVocabularyRoundQuestions,
} from '../src/subjects/english/spellingTypes';

describe('Phase 13B Layer 1: One Bee (G2-G3) & Two Bee (G4) Expansion (+38 sets / +190 words -> 270+ catalog)', () => {
  it('validates exact Phase 13B set counts, Bee level assignments, and zero duplicate words across full catalog', () => {
    expect(SPELLING_SETS_PHASE13B_G2_G3).toHaveLength(24);
    expect(SPELLING_SETS_PHASE13B_G4).toHaveLength(14);
    expect(ENGLISH_SPELLING_SETS.length).toBeGreaterThanOrEqual(54);

    expect(getSpellingSetsByTier(1)).toHaveLength(15); // 4 base + 11 G2
    expect(getSpellingSetsByTier(2)).toHaveLength(17); // 4 base + 13 G3
    expect(getSpellingSetsByTier(3)).toHaveLength(19); // 4 base + 14 G4 + 1 Wave 2B Homophones
    expect(getSpellingSetsByBeeLevel('one-bee')).toHaveLength(32); // 160 words
    expect(getSpellingSetsByBeeLevel('two-bee').length).toBeGreaterThanOrEqual(22);

    const validOrigins = new Set<string>(ALL_SPELLING_ORIGIN_IDS);
    const validPos = new Set<string>(ALL_SPELLING_POS);
    const validBees = new Set<string>(ALL_BEE_LEVELS);
    const seenSetIds = new Set<string>();
    const seenItemIds = new Set<string>();
    const seenWords = new Set<string>();

    const allPool = getAllSpellingItems();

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
        expect(item.syllables.replace(/-/g, '')).toBe(item.word);
        expect(item.word.includes(item.trickyPart.toLowerCase())).toBe(true);

        const blankMatches = item.contextSentence.match(/___/g) ?? [];
        expect(blankMatches).toHaveLength(1);
        const wordRe = new RegExp(`\\b${item.word}\\b`, 'i');
        expect(wordRe.test(item.contextSentence)).toBe(false);
        expect(wordRe.test(item.definition)).toBe(false);
        expect(item.memoryTip.length).toBeGreaterThan(10);

        const tiles = buildSpellingLetterTiles(item.word, 5);
        expect(tiles).toHaveLength(item.word.length + 3);
        const remaining = [...tiles];
        for (const ch of item.word) {
          const idx = remaining.indexOf(ch);
          expect(idx).toBeGreaterThanOrEqual(0);
          remaining.splice(idx, 1);
        }
      }

      // Every set produces 2 valid 4-option Scripps Vocabulary Round questions
      const vocabQs = buildVocabularyRoundQuestions(set, allPool, 2, 13);
      expect(vocabQs).toHaveLength(2);
      for (const q of vocabQs) {
        expect(q.choices).toHaveLength(4);
        expect(new Set(q.choices.map((c) => c.trim().toLowerCase())).size).toBe(4);
        expect(q.choices[q.correctIndex]).toBe(q.targetItem.definition.trim());
      }
    }

    expect(seenWords.size).toBeGreaterThanOrEqual(270);
  });
});
