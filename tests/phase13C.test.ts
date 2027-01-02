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
import { recordWordOutcome } from '../src/core/mastery';
import {
  buildSpellingLetterTiles,
  buildStudyListEntries,
  buildVocabularyRoundQuestions,
  customSpellingRecordToSet,
  filterStudyListEntries,
  splitWordTrickyHighlight,
} from '../src/subjects/english/spellingTypes';

describe('Phase 13C Layer 1: Complete 90-Set / 450-Word SLSL-Scale Spelling Bee Catalog & Full-App Loop', () => {
  it('validates all 90 sets / 450 unique words, exact Bee tier splits, all 10 language origins, and zero spoilers', () => {
    expect(SPELLING_SETS_PHASE13C_G5).toHaveLength(16);
    expect(SPELLING_SETS_PHASE13C_THREE_BEE).toHaveLength(20);
    expect(ENGLISH_SPELLING_SETS).toHaveLength(95);

    // Exact grade-tier counts
    expect(getSpellingSetsByTier(1)).toHaveLength(15); // G2: 75 words (One Bee)
    expect(getSpellingSetsByTier(2)).toHaveLength(17); // G3: 85 words (One Bee)
    expect(getSpellingSetsByTier(3)).toHaveLength(19); // G4: 95 words (Two Bee incl. Wave 2B Homophones)
    expect(getSpellingSetsByTier(4)).toHaveLength(23); // G5: 115 words (Two Bee incl. Homophones)
    expect(getSpellingSetsByTier(5)).toHaveLength(21); // G6: 105 words (Three Bee Finals incl. Homophones)

    // Exact Scripps Bee difficulty counts
    expect(getSpellingSetsByBeeLevel('one-bee')).toHaveLength(32); // 160 words
    expect(getSpellingSetsByBeeLevel('two-bee')).toHaveLength(42); // 210 words
    expect(getSpellingSetsByBeeLevel('three-bee')).toHaveLength(21); // 105 words

    const validOrigins = new Set<string>(ALL_SPELLING_ORIGIN_IDS);
    const validPos = new Set<string>(ALL_SPELLING_POS);
    const validBees = new Set<string>(ALL_BEE_LEVELS);
    const seenSetIds = new Set<string>();
    const seenItemIds = new Set<string>();
    const seenWords = new Set<string>();
    const representedOrigins = new Set<string>();

    const allPool = getAllSpellingItems();
    expect(allPool).toHaveLength(475);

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

    expect(seenWords.size).toBe(475);
    // Every single one of the 10 Scripps language origins must be represented in the 475-word catalog!
    expect(representedOrigins.size).toBe(10);
    expect(getSpellingItemLookup().size).toBe(475);
  });

  it('integrates 95-set / 475-word Spelling Bee progress and 90s Spell-Off best score into analytics & weekly report', () => {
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
    expect(enHall.total).toBeGreaterThanOrEqual(299);

    const report = formatWeeklyReportText(player, '2026-12-13T12:00:00.000Z');
    expect(report).toContain('美式 Spelling Bee：過關 3 / 95 組（15/475 詞）');
    expect(report).toContain('90 秒 Spell-Off 最佳 19 詞');
  });

  it('highlights trickyPart cleanly on 100% of all 475 built-in words and filters Study List by level, origin, mastery, custom lists, and search', () => {
    const allItems = getAllSpellingItems();
    for (const item of allItems) {
      const parts = splitWordTrickyHighlight(item.word, item.trickyPart);
      expect(parts.before + parts.match + parts.after).toBe(item.word);
      expect(parts.match.toLowerCase()).toBe(item.trickyPart.toLowerCase());
      expect(parts.match.length).toBeGreaterThan(0);
    }

    // Disabled / unenriched custom words never produce false highlights
    expect(splitWordTrickyHighlight('quokka', 'qu', true)).toEqual({
      before: 'quokka',
      match: '',
      after: '',
    });

    const lookup = getSpellingItemLookup();
    const customSet = customSpellingRecordToSet(
      {
        id: 'custom-spell-study-test',
        title: 'Week 16 Quiz',
        createdAt: '2026-12-13',
        words: [
          { word: 'pneumonia' },
          { word: 'quokka', definition: 'A small smiling Australian marsupial' },
          { word: 'necessary' },
        ],
      },
      lookup,
    );

    let mastery = createInitialPlayerState('Chloe').wordMastery;
    mastery = recordWordOutcome(mastery, {
      word: 'pneumonia',
      subjectId: 'english',
      tier: 4,
      outcome: 'missed',
    });

    const entries = buildStudyListEntries(
      ENGLISH_SPELLING_SETS,
      [customSet],
      ['en-spell-t1-01'],
      mastery,
    );
    expect(entries).toHaveLength(478);

    expect(
      filterStudyListEntries(entries, { level: 'one-bee', origin: 'all', status: 'all', query: '' }),
    ).toHaveLength(160);
    expect(
      filterStudyListEntries(entries, { level: 'two-bee', origin: 'all', status: 'all', query: '' }),
    ).toHaveLength(210);
    expect(
      filterStudyListEntries(entries, {
        level: 'three-bee',
        origin: 'all',
        status: 'all',
        query: '',
      }),
    ).toHaveLength(105);
    expect(
      filterStudyListEntries(entries, { level: 'custom', origin: 'all', status: 'all', query: '' }),
    ).toHaveLength(3);

    // Tricky status catches missed word 'pneumonia' (both in built-in and custom list)
    const trickyOnly = filterStudyListEntries(entries, {
      level: 'all',
      origin: 'greek',
      status: 'tricky',
      query: 'pneumonia',
    });
    expect(trickyOnly.length).toBeGreaterThanOrEqual(1);
    expect(trickyOnly.every((e) => e.item.word === 'pneumonia')).toBe(true);

    // Completed built-in set en-spell-t1-01 (5 words) shows as mastered
    const masteredOnly = filterStudyListEntries(entries, {
      level: 'one-bee',
      origin: 'all',
      status: 'mastered',
      query: '',
    });
    expect(masteredOnly).toHaveLength(5);

    // Unenriched custom word 'quokka' is excluded when filtering by a specific origin
    const quokkaOldEnglish = filterStudyListEntries(entries, {
      level: 'custom',
      origin: 'old-english',
      status: 'all',
      query: 'quokka',
    });
    expect(quokkaOldEnglish).toHaveLength(0);

    // Searching by origin keyword ("Greek") matches all 60 built-in Greek words (after fixing squirrel/camel/butter origins)
    const greekByFilter = filterStudyListEntries(entries, {
      level: 'all',
      origin: 'greek',
      status: 'all',
      query: '',
    }).filter((e) => !e.isCustom);
    const greekBySearch = filterStudyListEntries(entries, {
      level: 'all',
      origin: 'all',
      status: 'all',
      query: 'Greek',
    }).filter((e) => !e.isCustom);
    expect(greekByFilter).toHaveLength(60);
    expect(greekBySearch.length).toBeGreaterThanOrEqual(60);
  });
});
