import { describe, expect, it } from 'vitest';
import {
  awardSpellOffRewards,
  createInitialPlayerState,
  deleteCustomSpellingSet,
  getTodaySpellOffTokensEarned,
  saveCustomSpellingSet,
  SPELL_OFF_DAILY_TOKEN_CAP,
} from '../src/core/economy';
import { exportPlayerStateJson, importPlayerStateJson } from '../src/core/repository';
import {
  ALL_BEE_LEVELS,
  ALL_SPELLING_ORIGIN_IDS,
  ALL_SPELLING_POS,
  BEE_LEVEL_META,
  PART_OF_SPEECH_LABELS,
  SPELLING_ORIGIN_GUIDES,
} from '../src/subjects/english/spellingOrigins';
import {
  ENGLISH_SPELLING_SETS,
  getAllSpellingItems,
  getSpellingItemLookup,
} from '../src/subjects/english/spellingSets';
import {
  buildSpellingLetterTiles,
  buildVocabularyRoundQuestions,
  calculateSpellOffTokens,
  customSpellingRecordToSet,
  parseCustomSpellingList,
} from '../src/subjects/english/spellingTypes';

describe('Phase 13A Layer 1: Spelling Bee Pronouncer System, Origin Guides, Vocab Round, 90s Spell-Off & Parent Importer', () => {
  it('validates all 10 Origin Cheat-Sheet cards, Bee Level metadata, and enriched built-in Spelling Bee catalog invariants', () => {
    expect(ALL_SPELLING_ORIGIN_IDS).toHaveLength(10);
    for (const originId of ALL_SPELLING_ORIGIN_IDS) {
      const guide = SPELLING_ORIGIN_GUIDES[originId];
      expect(guide.id).toBe(originId);
      expect(guide.label.length).toBeGreaterThan(2);
      expect(guide.zhLabel.length).toBeGreaterThan(2);
      expect(guide.signatureClues.length).toBeGreaterThanOrEqual(3);
      expect(guide.decodingTip.length).toBeGreaterThan(15);
      expect(guide.exampleWords.length).toBeGreaterThanOrEqual(3);
    }

    for (const bee of ALL_BEE_LEVELS) {
      expect(BEE_LEVEL_META[bee].id).toBe(bee);
    }
    for (const pos of ALL_SPELLING_POS) {
      expect(PART_OF_SPEECH_LABELS[pos].label.length).toBeGreaterThan(2);
    }

    const validOrigins = new Set<string>(ALL_SPELLING_ORIGIN_IDS);
    const validPos = new Set<string>(ALL_SPELLING_POS);
    const validBees = new Set<string>(ALL_BEE_LEVELS);
    const seenWords = new Set<string>();

    for (const set of ENGLISH_SPELLING_SETS) {
      expect(validBees.has(set.beeLevel)).toBe(true);
      expect(set.items).toHaveLength(5);

      for (const item of set.items) {
        expect(item.word).toMatch(/^[a-z]+$/);
        expect(seenWords.has(item.word)).toBe(false);
        seenWords.add(item.word);
        expect(validPos.has(item.partOfSpeech)).toBe(true);
        expect(validOrigins.has(item.languageOfOrigin)).toBe(true);

        // Syllables join cleanly back to the exact target word
        expect(item.syllables.replace(/-/g, '')).toBe(item.word);

        // Zero literal word spoiler in definition or contextSentence
        const wordRe = new RegExp(`\\b${item.word}\\b`, 'i');
        expect(wordRe.test(item.definition)).toBe(false);
        expect(wordRe.test(item.contextSentence)).toBe(false);
        expect(item.contextSentence.match(/___/g) ?? []).toHaveLength(1);
      }
    }
    expect(seenWords.size).toBeGreaterThanOrEqual(80);
  });

  it('builds deterministic Scripps Vocabulary Round questions with 4 unique non-spoiler definitions', () => {
    const allPool = getAllSpellingItems();
    for (const set of ENGLISH_SPELLING_SETS.slice(0, 8)) {
      const qs = buildVocabularyRoundQuestions(set, allPool, 2, 11);
      expect(qs).toHaveLength(2);
      for (const q of qs) {
        expect(q.choices).toHaveLength(4);
        expect(new Set(q.choices.map((c) => c.trim().toLowerCase())).size).toBe(4);
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThanOrEqual(3);
        expect(q.choices[q.correctIndex]).toBe(q.targetItem.definition.trim());
        const wordRe = new RegExp(`\\b${q.targetItem.word}\\b`, 'i');
        for (const ch of q.choices) {
          expect(wordRe.test(ch)).toBe(false);
        }
      }
    }
  });

  it('parses parent weekly Spelling Lists, auto-enriches known words, deduplicates, and guards invalid inputs', () => {
    const lookup = getSpellingItemLookup();

    // Reject < 3 valid words
    const tooFew = parseCustomSpellingList('Short', 'knight, thumb', lookup);
    expect(tooFew.ok).toBe(false);

    // Mixed plain + numbered + "word - definition" + duplicates
    const mixedRaw = `
      1. necessary - truly essential
      2. rhythm
      necessary, squirrel, galaxy, astronaut
      3) bridge : a structure across a river
    `;
    const parsed = parseCustomSpellingList('Week 15 Bee', mixedRaw, lookup);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    expect(parsed.record.title).toBe('Week 15 Bee');
    expect(parsed.record.words.map((w) => w.word)).toEqual([
      'necessary',
      'rhythm',
      'squirrel',
      'galaxy',
      'astronaut',
      'bridge',
    ]);
    // necessary, rhythm, squirrel, bridge are in built-in catalog -> >= 4 enriched
    expect(parsed.enrichedCount).toBeGreaterThanOrEqual(4);

    const playable = customSpellingRecordToSet(parsed.record, lookup);
    expect(playable.isCustom).toBe(true);
    expect(playable.items).toHaveLength(6);

    const rhythmItem = playable.items.find((i) => i.word === 'rhythm')!;
    expect(rhythmItem.languageOfOrigin).toBe('greek');
    expect(rhythmItem.syllables).toBe('rhy-thm');

    const necItem = playable.items.find((i) => i.word === 'necessary')!;
    expect(necItem.definition).toBe('truly essential'); // preserves parent's non-spoiler custom definition!
    expect(necItem.languageOfOrigin).toBe('latin');

    const customOnly = playable.items.find((i) => i.word === 'astronaut')!;
    expect(customOnly.contextSentence).toContain('___');
    expect(customOnly.definition.toLowerCase()).not.toContain('astronaut');
    expect(customOnly.isUnenrichedCustom).toBe(true);

    // Pangram-like word containing all decoy letters terminates cleanly without hanging
    const pangramTiles = buildSpellingLetterTiles('pseudocholinesterase', -3);
    expect(pangramTiles).toHaveLength('pseudocholinesterase'.length + 3);

    // Pure unenriched custom list without definitions must not generate generic placeholder Vocab Round Qs
    const plainUnknown = parseCustomSpellingList('Unknown List', 'quasar, fjord, zephyr', lookup);
    expect(plainUnknown.ok).toBe(true);
    if (plainUnknown.ok) {
      const unknownSet = customSpellingRecordToSet(plainUnknown.record, lookup);
      expect(buildVocabularyRoundQuestions(unknownSet, getAllSpellingItems(), 2, 1)).toEqual([]);
    }
  });

  it('enforces Spell-Off 90 Token/day cap, tracks personal best, and round-trips v1/v2 JSON backups safely', () => {
    const today = '2026-12-13';
    const tomorrow = '2026-12-14';
    let state = createInitialPlayerState('Chloe');

    expect(calculateSpellOffTokens(0, 0)).toBe(0);
    expect(calculateSpellOffTokens(8, 6)).toBe(40); // 8*4 + 8 streak bonus
    expect(calculateSpellOffTokens(20, 10)).toBe(45); // per-run max 45

    const r1 = awardSpellOffRewards(state, 12, 8, today); // raw 45
    expect(r1.tokensAwarded).toBe(45);
    expect(r1.isNewBest).toBe(true);
    expect(r1.remainingDailyCap).toBe(SPELL_OFF_DAILY_TOKEN_CAP - 45);
    expect(r1.state.bestSpellOffScore).toBe(12);
    expect(getTodaySpellOffTokensEarned(r1.state, today)).toBe(45);

    const r2 = awardSpellOffRewards(r1.state, 10, 5, today); // raw 45 -> hits 90/day cap cleanly
    expect(r2.tokensAwarded).toBe(45);
    expect(r2.isNewBest).toBe(false);
    expect(r2.remainingDailyCap).toBe(0);

    const r3 = awardSpellOffRewards(r2.state, 15, 10, today); // 0 tokens today, but updates personal best!
    expect(r3.tokensAwarded).toBe(0);
    expect(r3.isNewBest).toBe(true);
    expect(r3.state.bestSpellOffScore).toBe(15);

    // Next day resets daily cap
    const r4 = awardSpellOffRewards(r3.state, 6, 4, tomorrow);
    expect(r4.tokensAwarded).toBe(24);
    expect(getTodaySpellOffTokensEarned(r4.state, tomorrow)).toBe(24);

    // Save & delete custom spelling lists
    const parsed = parseCustomSpellingList('School List', 'knight, rhythm, calendar', getSpellingItemLookup());
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    state = saveCustomSpellingSet(r4.state, parsed.record);
    expect(state.customSpellingSets).toHaveLength(1);

    // Full JSON backup export -> import round-trip
    const exported = exportPlayerStateJson(state);
    const imported = importPlayerStateJson(exported);
    expect(imported.ok).toBe(true);
    if (!imported.ok) return;
    expect(imported.state.bestSpellOffScore).toBe(15);
    expect(imported.state.spellOffDailyTokens).toEqual({ dateKey: tomorrow, earned: 24 });
    expect(imported.state.customSpellingSets).toHaveLength(1);
    expect(imported.state.customSpellingSets?.[0].words.map((w) => w.word)).toEqual([
      'knight',
      'rhythm',
      'calendar',
    ]);

    // Malformed customSpellingSets & invalid dates are sanitized cleanly on import
    const tampered = JSON.parse(exported);
    tampered.bestSpellOffScore = -99;
    tampered.spellOffDailyTokens = { dateKey: 'bad-date', earned: 9999 };
    tampered.customSpellingSets = [
      { id: 'bad-1', title: 'Too Short', createdAt: '2026-01-01', words: [{ word: 'ok' }] },
      {
        id: 'good-1',
        title: 'Clean Set',
        createdAt: '2026-01-01',
        words: [{ word: 'knight' }, { word: '123bad!' }, { word: 'rhythm' }, { word: 'bridge' }],
      },
    ];
    const sanitized = importPlayerStateJson(JSON.stringify(tampered));
    expect(sanitized.ok).toBe(true);
    if (!sanitized.ok) return;
    expect(sanitized.state.bestSpellOffScore).toBeUndefined();
    expect(sanitized.state.spellOffDailyTokens).toBeUndefined();
    expect(sanitized.state.customSpellingSets).toHaveLength(1);
    expect(sanitized.state.customSpellingSets?.[0].words.map((w) => w.word)).toEqual([
      'knight',
      'rhythm',
      'bridge',
    ]);

    const afterDelete = deleteCustomSpellingSet(state, parsed.record.id);
    expect(afterDelete.customSpellingSets).toHaveLength(0);
  });
});
