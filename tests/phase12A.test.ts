import { describe, expect, it } from 'vitest';
import {
  awardExploreUnitRewards,
  createInitialPlayerState,
  EXPLORE_DAILY_REPLAY_CAP,
  EXPLORE_FIRST_CLEAR_TOKENS,
  EXPLORE_REPLAY_TOKENS,
  getTodayExploreTokensEarned,
} from '../src/core/economy';
import { getCollectibleById } from '../src/core/packs';
import { exportPlayerStateJson, importPlayerStateJson } from '../src/core/repository';
import { SCIENCE_EXPLORE_UNIT_IDS } from '../src/subjects/explore/exploreTypes';
import {
  getScienceUnitById,
  getScienceUnitsByTier,
  SCIENCE_EXPLORE_UNITS,
} from '../src/subjects/explore/scienceUnits';

const CJK_RE = /[\u4E00-\u9FFF]/g;
const ZHUYIN_SYLLABLE_RE = /^˙?[ㄅ-ㄩ]+[ˊˇˋ]?$/;
// Strict Simplified-only Chinese characters (excludes valid Traditional chars)
const SIMPLIFIED_ONLY_RE =
  /[国学发欢会时为这来进对动说点让给样觉题认谢们书读写听见实运变还连边远选达适迟遗电线灯丝极态压锈导热风车鱼鸟马虫树叶阳阴铁]/;

function countCjk(text: string): number {
  return (text.match(CJK_RE) ?? []).length;
}

describe('Phase 12A — Taiwan 108 Curriculum Natural Science Lab', () => {
  it('contains 30 unique units matching SCIENCE_EXPLORE_UNIT_IDS (G2:4, G3:4, G4:7, G5:8, G6:7)', () => {
    expect(SCIENCE_EXPLORE_UNITS).toHaveLength(30);
    expect(new Set(SCIENCE_EXPLORE_UNITS.map((u) => u.id)).size).toBe(30);
    expect(SCIENCE_EXPLORE_UNITS.map((u) => u.id)).toEqual([...SCIENCE_EXPLORE_UNIT_IDS]);

    expect(getScienceUnitsByTier(1)).toHaveLength(4);
    expect(getScienceUnitsByTier(2)).toHaveLength(4);
    expect(getScienceUnitsByTier(3)).toHaveLength(7);
    expect(getScienceUnitsByTier(4)).toHaveLength(8);
    expect(getScienceUnitsByTier(5)).toHaveLength(7);

    expect(getScienceUnitById('sci-g4-circuits')?.title).toContain('電路');
    expect(getScienceUnitById('sci-g6-electromagnet')?.title).toContain('電磁鐵');
    expect(getScienceUnitById('sci-g3-solutions-acids')?.title).toContain('水溶液');
    expect(getScienceUnitById('sci-g6-food-microbes')?.title).toContain('微生物');
  });

  it('enforces exact 1:1 Taiwan MOE Zhuyin alignment, zero Simplified chars, MOE orthography, and valid choices across all 30 units / 180 questions', () => {
    let totalCards = 0;
    let totalQuestions = 0;

    for (const unit of SCIENCE_EXPLORE_UNITS) {
      expect(unit.domain).toBe('science');
      expect(getCollectibleById(unit.emblemCollectibleId)).toBeDefined();

      // Title Zhuyin 1:1
      const titleSyls = unit.titleZhuyin.trim().split(/\s+/);
      expect(titleSyls.length, `titleZhuyin mismatch in ${unit.id}`).toBe(countCjk(unit.title));
      for (const s of titleSyls) {
        expect(ZHUYIN_SYLLABLE_RE.test(s), `invalid zhuyin "${s}" in ${unit.id} title`).toBe(true);
      }

      // 3 encyclopedia cards
      expect(unit.cards).toHaveLength(3);
      for (const [ci, card] of unit.cards.entries()) {
        totalCards += 1;
        expect(card.englishTerm.trim().length).toBeGreaterThan(2);

        const ctSyls = card.titleZhuyin.trim().split(/\s+/);
        expect(ctSyls.length, `card ${ci} titleZhuyin mismatch in ${unit.id}`).toBe(
          countCjk(card.title),
        );
        for (const s of ctSyls) {
          expect(ZHUYIN_SYLLABLE_RE.test(s), `invalid card title zhuyin "${s}" in ${unit.id}`).toBe(
            true,
          );
        }

        const kpSyls = card.keyPointZhuyin.trim().split(/\s+/);
        expect(kpSyls.length, `card ${ci} keyPointZhuyin mismatch in ${unit.id}`).toBe(
          countCjk(card.keyPoint),
        );
        for (const s of kpSyls) {
          expect(ZHUYIN_SYLLABLE_RE.test(s), `invalid keyPoint zhuyin "${s}" in ${unit.id}`).toBe(
            true,
          );
        }

        const cardBlob = `${card.title}${card.keyPoint}${card.visual.caption ?? ''}${card.visual.answerLabel ?? ''}`;
        expect(SIMPLIFIED_ONLY_RE.test(cardBlob), `simplified char in ${unit.id} card ${ci}`).toBe(
          false,
        );
        expect(cardBlob).not.toMatch(/[濕秘嚐佈佔]/);
        expect(cardBlob).not.toContain('翹翹板');
      }

      // 6–7 questions: 4 sprint + 2–3 detective (Wave 3 adds 1 experimental inquiry question to 20 G4–G6 units)
      expect(unit.questions.length).toBeGreaterThanOrEqual(6);
      expect(unit.questions.length).toBeLessThanOrEqual(7);
      expect(unit.questions.filter((q) => q.stage === 'sprint')).toHaveLength(4);
      expect(unit.questions.filter((q) => q.stage === 'detective').length).toBeGreaterThanOrEqual(2);
      const qIdSet = new Set<string>();

      for (const q of unit.questions) {
        totalQuestions += 1;
        expect(qIdSet.has(q.id)).toBe(false);
        qIdSet.add(q.id);

        const pSyls = q.promptZhuyin.trim().split(/\s+/);
        expect(pSyls.length, `promptZhuyin mismatch in ${unit.id}:${q.id}`).toBe(
          countCjk(q.prompt),
        );
        for (const s of pSyls) {
          expect(ZHUYIN_SYLLABLE_RE.test(s), `invalid prompt zhuyin "${s}" in ${unit.id}:${q.id}`).toBe(
            true,
          );
        }

        expect(q.choices).toHaveLength(4);
        expect(new Set(q.choices.map((c) => c.trim())).size).toBe(4);
        expect([0, 1, 2, 3]).toContain(q.correctIndex);
        expect(q.explanation.trim().length).toBeGreaterThan(8);

        const qBlob = `${q.prompt}${q.choices.join('')}${q.explanation}${q.visual?.caption ?? ''}${q.visual?.answerLabel ?? ''}`;
        expect(SIMPLIFIED_ONLY_RE.test(qBlob), `simplified char in ${unit.id}:${q.id}`).toBe(false);
        expect(qBlob).not.toMatch(/[濕秘嚐佈佔]/);
        expect(qBlob).not.toContain('翹翹板');
      }
    }

    expect(totalCards).toBe(90);
    expect(totalQuestions).toBe(200);
  });

  it('enforces Explore Lab economy: +35 first clear, +15 replay capped at 60/day, and daily reset', () => {
    const base = createInitialPlayerState('Chloe');
    const day1 = '2026-12-07';
    const day2 = '2026-12-08';

    // First clear awards 35 and does NOT consume daily replay cap
    const r1 = awardExploreUnitRewards(base, 'sci-g4-circuits', 6, 6, day1);
    expect(r1.isFirstClear).toBe(true);
    expect(r1.tokensAwarded).toBe(EXPLORE_FIRST_CLEAR_TOKENS);
    expect(r1.state.completedExploreUnitIds).toContain('sci-g4-circuits');
    expect(getTodayExploreTokensEarned(r1.state, day1)).toBe(0);

    // 4 replays hit the 60-token daily replay cap (15 * 4 = 60)
    let state = r1.state;
    for (let i = 0; i < 4; i += 1) {
      const rep = awardExploreUnitRewards(state, 'sci-g4-circuits', 5, 6, day1);
      expect(rep.isFirstClear).toBe(false);
      expect(rep.tokensAwarded).toBe(EXPLORE_REPLAY_TOKENS);
      state = rep.state;
    }
    expect(getTodayExploreTokensEarned(state, day1)).toBe(EXPLORE_DAILY_REPLAY_CAP);

    // 5th replay same day yields 0 tokens
    const rCap = awardExploreUnitRewards(state, 'sci-g4-circuits', 6, 6, day1);
    expect(rCap.tokensAwarded).toBe(0);
    expect(rCap.remainingDailyReplayCap).toBe(0);

    // First clear of ANOTHER unit on same day still earns full +35
    const rNew = awardExploreUnitRewards(rCap.state, 'sci-g4-water-move', 6, 6, day1);
    expect(rNew.isFirstClear).toBe(true);
    expect(rNew.tokensAwarded).toBe(EXPLORE_FIRST_CLEAR_TOKENS);

    // Next day resets replay cap
    const rNextDay = awardExploreUnitRewards(rNew.state, 'sci-g4-circuits', 6, 6, day2);
    expect(rNextDay.tokensAwarded).toBe(EXPLORE_REPLAY_TOKENS);
    expect(getTodayExploreTokensEarned(rNextDay.state, day2)).toBe(EXPLORE_REPLAY_TOKENS);
  });

  it('round-trips Explore state in v2 JSON backup and sanitizes unknown IDs / legacy v1 saves cleanly', () => {
    const base = createInitialPlayerState('Chloe');
    const cleared = awardExploreUnitRewards(base, 'sci-g4-circuits', 6, 6, '2026-12-07').state;
    const replayed = awardExploreUnitRewards(cleared, 'sci-g4-circuits', 6, 6, '2026-12-07').state;

    const exported = exportPlayerStateJson(replayed);
    const imported = importPlayerStateJson(exported);
    expect(imported.ok).toBe(true);
    if (imported.ok) {
      expect(imported.state.completedExploreUnitIds).toEqual(['sci-g4-circuits']);
      expect(imported.state.exploreDailyTokens).toEqual({ dateKey: '2026-12-07', earned: 15 });
    }

    // Tampered payload: unknown IDs and bad exploreDailyTokens must be stripped
    const tampered = JSON.stringify({
      ...replayed,
      completedExploreUnitIds: ['sci-g4-circuits', 'fake-hacked-unit', 123],
      exploreDailyTokens: { dateKey: 'bad-date', earned: -99 },
    });
    const sanitized = importPlayerStateJson(tampered);
    expect(sanitized.ok).toBe(true);
    if (sanitized.ok) {
      expect(sanitized.state.completedExploreUnitIds).toEqual(['sci-g4-circuits']);
      expect(sanitized.state.exploreDailyTokens).toBeUndefined();
    }

    // Legacy v1 JSON without Explore fields imports cleanly
    const legacy = JSON.stringify({
      version: 1,
      displayName: 'LegacyKid',
      tokens: 40,
      activeTier: 2,
      placementCompleted: true,
      equippedCollectibleId: 'critter-sprout-bunny',
      vault: { 'critter-sprout-bunny': 1 },
      wordMastery: {},
      completedQuestSetIds: [],
      runHistory: [],
      writingLog: [],
      customWordSets: [],
      muted: false,
    });
    const importedLegacy = importPlayerStateJson(legacy);
    expect(importedLegacy.ok).toBe(true);
    if (importedLegacy.ok) {
      expect(importedLegacy.state.completedExploreUnitIds).toBeUndefined();
    }
  });
});
