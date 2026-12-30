import { describe, expect, it } from 'vitest';
import { countTotalCompletedQuests, evaluateAchievements } from '../src/core/achievements';
import { hashParentPin } from '../src/core/analytics';
import { createInitialPlayerState } from '../src/core/economy';
import { formatSubjectGradeTag } from '../src/core/registry';
import {
  createLocalStorageRepository,
  exportPlayerStateCompactJson,
  importPlayerStateJson,
  loadRollbackSnapshot,
  mergePreservedLocalSecurity,
  ROLLBACK_STORAGE_KEY,
  saveRollbackSnapshot,
  type KeyValueStorage,
} from '../src/core/repository';
import { encodeSyncCode } from '../src/core/syncCode';
import { customChineseRecordToWordSet } from '../src/subjects/chinese/chineseCustomParser';
import { BUILTIN_LOOK_ALIKE_SETS } from '../src/subjects/chinese/lookAlikeSets';
import { CHINESE_READING_QUESTS } from '../src/subjects/chinese/readingQuests';
import { BUILTIN_CHINESE_SETS } from '../src/subjects/chinese/wordSets';
import { customRecordToWordSet } from '../src/subjects/english/customParser';
import { getAllSpellingItems } from '../src/subjects/english/spellingSets';
import { SCIENCE_EXPLORE_UNITS } from '../src/subjects/explore/scienceUnits';
import { SOCIAL_EXPLORE_UNITS } from '../src/subjects/explore/socialUnits';
import {
  generateClockMeasureQuestion,
  makeSeededRng,
} from '../src/subjects/math/clockMeasureEngine';
import { generateDynamicMathItem } from '../src/subjects/math/mathGenerator';
import { BUILTIN_MATH_SETS } from '../src/subjects/math/questSets';

function parseFractionValue(label: string): number | null {
  const trimmed = label.trim();
  const mixedMatch = /^(\d+)\s+(\d+)\/(\d+)\b/.exec(trimmed);
  if (mixedMatch) {
    const whole = Number(mixedMatch[1]);
    const num = Number(mixedMatch[2]);
    const den = Number(mixedMatch[3]);
    return den > 0 ? whole + num / den : null;
  }
  const fracMatch = /^(\d+)\/(\d+)\b/.exec(trimmed);
  if (fracMatch) {
    const num = Number(fracMatch[1]);
    const den = Number(fracMatch[2]);
    return den > 0 ? num / den : null;
  }
  const intMatch = /^(\d+)\b/.exec(trimmed);
  if (intMatch) return Number(intMatch[1]);
  return null;
}

describe('Wave 1 Safety, Persistence, Math Fuzz & MOE Content Regressions', () => {
  it('deeply sanitizes customWordSets inner words, caps displayName/sentence, and never crashes parsers', () => {
    const base = createInitialPlayerState('A'.repeat(80));
    const hostile = {
      ...base,
      displayName: '   ' + 'X'.repeat(60),
      writingLog: [
        {
          id: 'w-long',
          word: 'adventure',
          sentence: 'S'.repeat(2500),
          createdAt: '2026-12-27T00:00:00.000Z',
        },
      ],
      customWordSets: [
        null,
        { id: 'empty-words', title: 'Bad', words: [] },
        { id: 'non-array-words', title: 'Bad2', words: 'oops' },
        {
          id: 'mixed-en',
          subjectId: 'english',
          title: 'Mixed English',
          tier: 2,
          words: [
            null,
            { word: '', meaning: 'missing' },
            { word: 123, meaning: 'not a string' },
            { word: '  brave  ', meaning: '  courageous  ', sentence: 'She is brave.' },
          ],
        },
        {
          id: 'mixed-zh',
          subjectId: 'chinese',
          title: 'Mixed Chinese',
          tier: 2,
          words: [
            { word: '勇敢', meaning: 'brave', zhuyin: 'ㄩㄥˇ ㄍㄢˇ' },
            { word: null, meaning: 'bad' },
          ],
        },
      ],
    };

    const imported = importPlayerStateJson(JSON.stringify(hostile));
    expect(imported.ok).toBe(true);
    if (!imported.ok) return;

    expect(imported.state.displayName.length).toBe(32);
    expect(imported.state.writingLog[0].sentence.length).toBe(2000);
    expect(imported.state.customWordSets).toHaveLength(2);
    expect(imported.state.customWordSets[0].words).toHaveLength(1);
    expect(imported.state.customWordSets[0].words[0].word).toBe('brave');

    // Converting sanitized custom sets into playable sets must never throw
    expect(() => customRecordToWordSet(imported.state.customWordSets[0])).not.toThrow();
    expect(() => customChineseRecordToWordSet(imported.state.customWordSets[1])).not.toThrow();
  });

  it('preserves local parentPinHash on restore, round-trips rollback snapshot, and returns SaveResult error on total quota failure', () => {
    const validPinHash = hashParentPin('2468');
    const attackerPinHash = hashParentPin('0000');
    const local = createInitialPlayerState('Chloe');
    local.parentPinHash = validPinHash;
    const imported = createInitialPlayerState('Mia');
    imported.parentPinHash = undefined;

    const merged = mergePreservedLocalSecurity(local, imported);
    expect(merged.displayName).toBe('Mia');
    expect(merged.parentPinHash).toBe(validPinHash);

    // Crafted JSON with its own parentPinHash cannot overwrite an existing local PIN
    const hostileIncoming = { ...createInitialPlayerState('Evil'), parentPinHash: attackerPinHash };
    expect(mergePreservedLocalSecurity(local, hostileIncoming).parentPinHash).toBe(validPinHash);

    // Portable import cannot plant a Parent PIN on a device that had no PIN configured
    const unpinnedLocal = createInitialPlayerState('Chloe');
    expect(mergePreservedLocalSecurity(unpinnedLocal, hostileIncoming).parentPinHash).toBeUndefined();

    // Rollback snapshot round-trip
    const mem = new Map<string, string>();
    const storage: KeyValueStorage = {
      getItem: (k) => mem.get(k) ?? null,
      setItem: (k, v) => {
        mem.set(k, v);
      },
    };
    local.tokens = 420;
    expect(saveRollbackSnapshot(local, storage)).toBe(true);
    const restored = loadRollbackSnapshot(storage);
    expect(restored?.tokens).toBe(420);
    expect(restored?.parentPinHash).toBe(validPinHash);

    // Corrupt rollback snapshot returns null without throwing
    mem.set(ROLLBACK_STORAGE_KEY, '{broken');
    expect(loadRollbackSnapshot(storage)).toBeNull();

    // Total storage quota failure returns { ok: false, error } without throwing
    const alwaysFailStorage: KeyValueStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    const repo = createLocalStorageRepository(alwaysFailStorage);
    const saveRes = repo.save(local);
    expect(saveRes.ok).toBe(false);
    if (!saveRes.ok) {
      expect(saveRes.error).toContain('儲存空間不足');
    }

    // Compact JSON exporter produces minified single-line JSON with parentPinHash stripped
    const compact = exportPlayerStateCompactJson(local);
    expect(compact.includes('\n')).toBe(false);
    expect(compact.includes(validPinHash)).toBe(false);
  });

  it('throws SYNC_CODE_TOO_LARGE when an oversized uncompressed sync payload exceeds 260,000 chars', async () => {
    const huge = createInitialPlayerState('Chloe');
    for (let i = 0; i < 4000; i++) {
      huge.wordMastery[`english:word_${i}_${'x'.repeat(30)}`] = {
        word: `word_${i}`,
        subjectId: 'english',
        tier: 3,
        seen: 4,
        correctFirstTry: 3,
        missed: 1,
        usedInWriting: 0,
        lastSeenAt: '2026-12-27T00:00:00.000Z',
        nextReviewAt: '2026-12-30T00:00:00.000Z',
      };
    }
    const origCS = (globalThis as Record<string, unknown>).CompressionStream;
    try {
      Object.defineProperty(globalThis, 'CompressionStream', {
        value: undefined,
        configurable: true,
        writable: true,
      });
      await expect(encodeSyncCode(huge)).rejects.toThrow('SYNC_CODE_TOO_LARGE');
    } finally {
      Object.defineProperty(globalThis, 'CompressionStream', {
        value: origCS,
        configurable: true,
        writable: true,
      });
    }
  });

  it('counts completedExploreUnitIds toward total completed quests and unlocks quest milestones', () => {
    const state = createInitialPlayerState('Chloe');
    state.completedExploreUnitIds = ['sci-g2-magnet', 'soc-g2-family'];
    expect(countTotalCompletedQuests(state)).toBe(2);
    const progress = evaluateAchievements(state);
    const firstQuest = progress.find((a) => a.def.id === 'ach-first-quest');
    const tenQuests = progress.find((a) => a.def.id === 'ach-10-quests');
    expect(firstQuest?.unlocked).toBe(true);
    expect(tenQuests?.current).toBe(2);
  });

  it('formats dynamic grade tags accurately for English/Math (Grade 2-5) and Chinese (小二-小五)', () => {
    expect(formatSubjectGradeTag('english', 1)).toBe('Grade 2');
    expect(formatSubjectGradeTag('math', 4)).toBe('Grade 5');
    expect(formatSubjectGradeTag('chinese', 1)).toBe('小二');
    expect(formatSubjectGradeTag('chinese', 4)).toBe('小五');
  });

  it('fuzz-verifies 200 seeds of m-t3-add-like and m-t4-lp-sum produce zero mathematically equivalent fraction choices', () => {
    const allItems = BUILTIN_MATH_SETS.flatMap((s) => s.items);
    const addLikeBase = allItems.find((i) => i.id === 'm-t3-add-like')!;
    const lpSumBase = allItems.find((i) => i.id === 'm-t4-lp-sum')!;
    expect(addLikeBase).toBeTruthy();
    expect(lpSumBase).toBeTruthy();

    for (let seed = 1; seed <= 200; seed++) {
      const q1 = generateDynamicMathItem(addLikeBase, makeSeededRng(seed * 31 + 7));
      for (const choices of [
        [q1.correctAnswer, ...q1.distractors],
        [q1.wordProblemAnswer, ...q1.wordProblemDistractors],
      ]) {
        const values = choices.map((c) => parseFractionValue(c));
        expect(values.every((v) => v !== null)).toBe(true);
        const rounded = new Set(values.map((v) => Math.round((v as number) * 10000)));
        expect(rounded.size).toBe(4);
      }

      const q2 = generateDynamicMathItem(lpSumBase, makeSeededRng(seed * 53 + 11));
      for (const choices of [
        [q2.correctAnswer, ...q2.distractors],
        [q2.wordProblemAnswer, ...q2.wordProblemDistractors],
      ]) {
        const values = choices.map((c) => parseFractionValue(c));
        expect(values.every((v) => v !== null)).toBe(true);
        const rounded = new Set(values.map((v) => Math.round((v as number) * 10000)));
        expect(rounded.size).toBe(4);
      }
    }
  });

  it('verifies Wave 1 Math & Clock fixes: point A label, valid doubling story, 12:xx clock hint, and 4-quadrilateral Square choices', () => {
    const allItems = BUILTIN_MATH_SETS.flatMap((s) => s.items);
    const coordBase = allItems.find((i) => i.id === 'm-g5-coord-read')!;
    const patBase = allItems.find((i) => i.id === 'm-t1-pat-mult')!;
    const shapeBase = allItems.find((i) => i.id === 'm-t2-shape-angles')!;

    for (let seed = 1; seed <= 30; seed++) {
      const coord = generateDynamicMathItem(coordBase, makeSeededRng(seed * 17));
      expect(coord.sprintPrompt.toLowerCase()).toContain('point a');
      expect(coord.sprintPrompt.toLowerCase()).not.toContain('star');

      const pat = generateDynamicMathItem(patBase, makeSeededRng(seed * 23));
      expect(pat.wordProblemPrompt.toLowerCase()).not.toContain('fold');
      expect(pat.wordProblemPrompt).toContain('Day 5');

      const qClock = generateClockMeasureQuestion('clock-basic', seed, makeSeededRng(seed * 41));
      expect(qClock.zhHint).not.toContain('選較小的數字');
    }

    expect([shapeBase.wordProblemAnswer, ...shapeBase.wordProblemDistractors]).toEqual([
      'Square',
      'Rectangle',
      'Rhombus',
      'Trapezoid',
    ]);
  });

  it('verifies Wave 1 Spelling Bee etymology/syllables and Taiwan MOE curriculum fixes', () => {
    const byWord = new Map(getAllSpellingItems().map((it) => [it.word, it]));
    expect(byWord.get('colonel')?.syllables).toBe('col-o-nel');
    expect(byWord.get('tortilla')?.syllables).toBe('tor-til-la');
    expect(byWord.get('squirrel')?.languageOfOrigin).toBe('french');
    expect(byWord.get('camel')?.languageOfOrigin).toBe('latin');
    expect(byWord.get('butter')?.languageOfOrigin).toBe('old-english');

    // Look-alike zh-la-04 is authentic Taiwan MOE 未・末 (not simplified 休・體)
    const la04 = BUILTIN_LOOK_ALIKE_SETS.find((s) => s.id === 'zh-la-04')!;
    expect(la04.title).toContain('未・末');
    expect(la04.title).not.toContain('休・體');

    // Chinese word sets have no 午后 or 文具盒, and 鉛筆 prompt uses 筆袋 without leaking 鉛筆
    const allZhWordsJson = JSON.stringify(BUILTIN_CHINESE_SETS);
    expect(allZhWordsJson).not.toContain('午后');
    expect(allZhWordsJson).not.toContain('文具盒');
    const pencilItem = BUILTIN_CHINESE_SETS.flatMap((s) => s.words).find((w) => w.word === '鉛筆');
    expect(pencilItem?.upgradeBefore).toContain('筆袋');
    expect(pencilItem?.upgradeBefore).not.toContain('鉛筆');

    // Reading quests fixed 殼斗科 -> ㄎㄜˊ
    const allReadingJson = JSON.stringify(CHINESE_READING_QUESTS);
    expect(allReadingJson).not.toContain('ㄑㄧㄠˋ ㄉㄡˇ ㄎㄜ');

    // Explore units fixed 小主播, 儲蓄, monsoon self-spoiler, offshore island county names
    const allExploreJson = JSON.stringify([...SCIENCE_EXPLORE_UNITS, ...SOCIAL_EXPLORE_UNITS]);
    expect(allExploreJson).toContain('ㄒㄧㄠˇ ㄓㄨˇ ㄅㄛˋ');
    expect(allExploreJson).not.toContain('ㄔㄨˇ ㄒㄩˋ');
    expect(allExploreJson).not.toContain('從東北方吹來的哪一種季風');
    expect(allExploreJson).toContain('澎湖縣、金門縣、連江縣（馬祖）');
  });
});
