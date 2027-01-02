import { describe, expect, it } from 'vitest';
import { countTotalCompletedQuests } from '../src/core/achievements';
import { compute14DayTrend } from '../src/core/analytics';
import { createInitialPlayerState } from '../src/core/economy';
import { resolveQuestLaunchAction } from '../src/core/focusPlanner';
import { COLLECTIBLES } from '../src/core/packs';
import { resolveQuestCatalogMeta } from '../src/core/parentSoloCheck';
import { completeQuestRun } from '../src/core/questCompletion';
import { exportPlayerStateJson, importPlayerStateJson } from '../src/core/repository';
import { listAllSchedulableQuests } from '../src/core/scheduleGenerator';
import { mergePlayerStates } from '../src/core/stateMerge';
import {
  BUILTIN_CHINESE_RHETORIC_SETS,
  getChineseRhetoricSetsByTier,
} from '../src/subjects/chinese/chineseRhetoricSets';
import {
  BUILTIN_SHORT_ESSAY_PROMPTS,
  getShortEssayPromptsByTier,
} from '../src/subjects/chinese/shortEssayPrompts';
import {
  BUILTIN_TYPO_PUNCTUATION_SETS,
  getTypoPunctuationSetsByTier,
} from '../src/subjects/chinese/typoPunctuationSets';

const VALID_COLLECTIBLE_IDS = new Set(COLLECTIBLES.map((c) => c.id));

describe('Wave E3 — Taiwan Chinese Practical Modules (Data & Core Wiring)', () => {
  it('validates all 16 Typo & Punctuation sets (64 items) structural invariants', () => {
    expect(BUILTIN_TYPO_PUNCTUATION_SETS).toHaveLength(16);
    const setIds = new Set<string>();
    const itemIds = new Set<string>();

    // Tiers 2..5 (G3..G6) each have 4 sets
    for (const tier of [2, 3, 4, 5] as const) {
      expect(getTypoPunctuationSetsByTier(tier)).toHaveLength(4);
    }

    for (const set of BUILTIN_TYPO_PUNCTUATION_SETS) {
      expect(setIds.has(set.id), `duplicate set id ${set.id}`).toBe(false);
      setIds.add(set.id);
      expect(VALID_COLLECTIBLE_IDS.has(set.emblemCollectibleId), `bad emblem ${set.emblemCollectibleId}`).toBe(true);
      expect(set.items).toHaveLength(4);

      for (const item of set.items) {
        expect(itemIds.has(item.id), `duplicate item id ${item.id}`).toBe(false);
        itemIds.add(item.id);
        expect(item.choices).toHaveLength(4);
        expect(new Set(item.choices).size, `duplicate choices in ${item.id}`).toBe(4);
        expect(item.choices.includes(item.correctAnswer), `answer missing in choices for ${item.id}`).toBe(true);
        expect(item.correctedSentence.includes('□'), `unfilled slot in correctedSentence ${item.id}`).toBe(false);
        expect(item.explanation.trim().length).toBeGreaterThanOrEqual(8);

        if (item.kind === 'typo') {
          const chars = Array.from(item.rawSentence);
          expect(item.wrongCharIndex, `${item.id} needs wrongCharIndex`).toBeDefined();
          const idx = item.wrongCharIndex!;
          expect(idx).toBeGreaterThanOrEqual(0);
          expect(idx).toBeLessThan(chars.length);
          expect(chars[idx], `${item.id} wrongChar mismatch`).toBe(item.wrongChar);
          expect(item.wrongChar, `${item.id} wrongChar equals answer`).not.toBe(item.correctAnswer);
          const patched = [...chars];
          patched[idx] = item.correctAnswer;
          expect(patched.join(''), `${item.id} patched sentence !== correctedSentence`).toBe(
            item.correctedSentence,
          );
        } else {
          const slots = item.rawSentence.match(/□/g) ?? [];
          expect(slots, `${item.id} punctuation sentence must have exactly 1 □ slot`).toHaveLength(1);
          expect(item.rawSentence.replace('□', item.correctAnswer)).toBe(item.correctedSentence);
        }
      }
    }
  });

  it('validates all 18 Chinese Rhetoric sets (72 items) with strict anti-spoiler highlights', () => {
    expect(BUILTIN_CHINESE_RHETORIC_SETS).toHaveLength(18);
    const setIds = new Set<string>();
    const itemIds = new Set<string>();

    // Tiers 3..5 (G4..G6) each have 6 sets (4 original + 2 Wave 2B)
    for (const tier of [3, 4, 5] as const) {
      expect(getChineseRhetoricSetsByTier(tier)).toHaveLength(6);
    }

    for (const set of BUILTIN_CHINESE_RHETORIC_SETS) {
      expect(setIds.has(set.id)).toBe(false);
      setIds.add(set.id);
      expect(VALID_COLLECTIBLE_IDS.has(set.emblemCollectibleId)).toBe(true);
      expect(set.guides.length).toBeGreaterThanOrEqual(1);
      expect(set.items).toHaveLength(4);

      for (const item of set.items) {
        expect(itemIds.has(item.id)).toBe(false);
        itemIds.add(item.id);
        expect(item.choices).toHaveLength(4);
        expect(new Set(item.choices).size).toBe(4);
        expect(item.choices[item.correctIndex]).toBe(item.device);
        expect(item.passage.includes(item.highlightPhrase), `${item.id} highlight not in passage`).toBe(true);
        // Anti-spoiler: highlightPhrase must not contain the rhetoric device name itself
        expect(item.highlightPhrase.includes(item.device), `${item.id} highlight leaks device`).toBe(false);
        expect(item.explanation.trim().length).toBeGreaterThanOrEqual(8);
      }
    }
  });

  it('validates all 14 Short Essay Workshop prompts (3-step & 4-step practical writing)', () => {
    expect(BUILTIN_SHORT_ESSAY_PROMPTS).toHaveLength(14);
    expect(getShortEssayPromptsByTier(3)).toHaveLength(4);
    expect(getShortEssayPromptsByTier(4)).toHaveLength(5);
    expect(getShortEssayPromptsByTier(5)).toHaveLength(5);

    const ids = new Set<string>();
    for (const prompt of BUILTIN_SHORT_ESSAY_PROMPTS) {
      expect(ids.has(prompt.id)).toBe(false);
      ids.add(prompt.id);
      expect(VALID_COLLECTIBLE_IDS.has(prompt.emblemCollectibleId)).toBe(true);
      expect(prompt.steps.length).toBeGreaterThanOrEqual(3);
      expect(prompt.steps.length).toBeLessThanOrEqual(4);
      for (const step of prompt.steps) {
        expect(step.starterChips.length).toBeGreaterThanOrEqual(2);
      }
      expect(prompt.vocabBank.length).toBeGreaterThanOrEqual(4);
      expect(prompt.samplePreview.trim().length).toBeGreaterThanOrEqual(30);
    }
  });

  it('integrates Wave E3 modules across completion, achievements, analytics, schedule, focus launch, repository, and smart merge', () => {
    const tp = BUILTIN_TYPO_PUNCTUATION_SETS[0];
    const rh = BUILTIN_CHINESE_RHETORIC_SETS[0];
    const ep = BUILTIN_SHORT_ESSAY_PROMPTS[0];

    let player = createInitialPlayerState('Chloe');
    const baseCov = compute14DayTrend(player, '2026-12-30').labCoverage.find(
      (c) => c.id === 'chinese',
    )!;
    expect(baseCov.completed).toBe(0);

    player = completeQuestRun(player, {
      subjectId: 'chinese',
      questSetId: tp.id,
      questSetTitle: `改錯標點：${tp.title}`,
      completionField: 'completedTypoPunctuationIds',
      rawTokensEarned: 38,
      accuracyPct: 100,
      maxCombo: 4,
      todayKey: '2026-12-30',
      runIdPrefix: 'zh-tp',
      tier: tp.tier,
    }).state;

    player = completeQuestRun(player, {
      subjectId: 'chinese',
      questSetId: rh.id,
      questSetTitle: `中文修辭：${rh.title}`,
      completionField: 'completedChineseRhetoricIds',
      rawTokensEarned: 38,
      accuracyPct: 100,
      maxCombo: 4,
      todayKey: '2026-12-30',
      runIdPrefix: 'zh-rh',
      tier: rh.tier,
    }).state;

    player = completeQuestRun(player, {
      subjectId: 'chinese',
      questSetId: ep.id,
      questSetTitle: `短文工坊：${ep.title}`,
      completionField: 'completedShortEssayIds',
      rawTokensEarned: 32,
      accuracyPct: 100,
      maxCombo: 3,
      todayKey: '2026-12-30',
      runIdPrefix: 'zh-essay',
      tier: ep.tier,
      writingEntry: {
        id: 'essay-test-1',
        subjectId: 'chinese',
        questSetId: ep.id,
        questSetTitle: `📝 短文工坊：${ep.title}`,
        targetWords: [],
        sentence: '這是我自己完成的三段式短文作品。',
        createdAt: '2026-12-30T10:00:00.000Z',
      },
    }).state;

    expect(player.completedTypoPunctuationIds).toEqual([tp.id]);
    expect(player.completedChineseRhetoricIds).toEqual([rh.id]);
    expect(player.completedShortEssayIds).toEqual([ep.id]);
    expect(countTotalCompletedQuests(player)).toBe(3);

    const afterCov = compute14DayTrend(player, '2026-12-30').labCoverage.find(
      (c) => c.id === 'chinese',
    )!;
    expect(afterCov.completed).toBe(3);
    expect(afterCov.total).toBe(baseCov.total);

    // Focus launcher & solo-check catalog metadata & schedulable quests
    expect(resolveQuestLaunchAction(tp.id, player)?.kind).toBe('typo-punctuation');
    expect(resolveQuestLaunchAction(rh.id, player)?.kind).toBe('chinese-rhetoric');
    expect(resolveQuestLaunchAction(ep.id, player)?.kind).toBe('short-essay');
    expect(resolveQuestCatalogMeta(tp.id)?.completionField).toBe('completedTypoPunctuationIds');
    expect(resolveQuestCatalogMeta(rh.id)?.completionField).toBe('completedChineseRhetoricIds');
    expect(resolveQuestCatalogMeta(ep.id)?.completionField).toBe('completedShortEssayIds');

    const schedIds = new Set(listAllSchedulableQuests(player).map((q) => q.questSetId));
    expect(schedIds.has(tp.id)).toBe(true);
    expect(schedIds.has(rh.id)).toBe(true);
    expect(schedIds.has(ep.id)).toBe(true);

    // Repository export/import roundtrip (including long 600-char 3-paragraph short essay preservation)
    const longEssay = '週末傍晚我和家人一起去夜市，'.repeat(50);
    expect(longEssay.length).toBeGreaterThan(500);
    player = {
      ...player,
      writingLog: [
        {
          id: 'essay-long-1',
          subjectId: 'chinese',
          questSetId: ep.id,
          questSetTitle: `📝 短文工坊：${ep.title}`,
          targetWords: [],
          sentence: longEssay,
          createdAt: '2026-12-30T10:15:00.000Z',
        },
        ...player.writingLog,
      ],
    };
    const json = exportPlayerStateJson(player);
    const parsed = importPlayerStateJson(json);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.state.completedTypoPunctuationIds).toEqual([tp.id]);
      expect(parsed.state.completedChineseRhetoricIds).toEqual([rh.id]);
      expect(parsed.state.completedShortEssayIds).toEqual([ep.id]);
      expect(parsed.state.writingLog[0]?.sentence).toBe(longEssay);
    }

    // Smart merge union across two devices
    const otherDevice = createInitialPlayerState('Chloe');
    otherDevice.completedTypoPunctuationIds = [BUILTIN_TYPO_PUNCTUATION_SETS[1].id];
    otherDevice.completedChineseRhetoricIds = [BUILTIN_CHINESE_RHETORIC_SETS[1].id];
    otherDevice.completedShortEssayIds = [BUILTIN_SHORT_ESSAY_PROMPTS[1].id];
    const { merged, summary } = mergePlayerStates(player, otherDevice);
    expect(merged.completedTypoPunctuationIds).toHaveLength(2);
    expect(merged.completedChineseRhetoricIds).toHaveLength(2);
    expect(merged.completedShortEssayIds).toHaveLength(2);
    expect(summary.newCompletedQuestsCount).toBe(3);
  });
});
