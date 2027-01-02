import { describe, expect, it } from 'vitest';
import { createInitialPlayerState } from '../src/core/economy';
import { exportPlayerStateJson, importPlayerStateJson } from '../src/core/repository';
import { decodeSyncCode, encodeSyncCode } from '../src/core/syncCode';
import {
  applySpellingWordOutcomes,
  awardCappedSpellingDiagnosticTokens,
  BEE_MASTERY_CROWN_UPGRADE_BONUS,
  BEE_MASTERY_TROPHY_BONUS,
  buildNeedReviewFocusSet,
  buildProgressiveSweepItems,
  buildQuickDiagnosticItems,
  buildSelfKnownSpotCheckSet,
  calculateDiagnosticRawSessionTokens,
  computeBeeLevelMastery,
  computeSessionOriginBreakdown,
  computeTopWeakOriginsForParent,
  estimateRemainingSweepSessions,
  getGlobalSpellingFlagCounts,
  getSpellingItemsByBeeLevel,
  getSpellingSetMasteryCounts,
  getSpellingWordGraduationStreak,
  getSpellingWordMasteryStatus,
  isDynamicSpellingDrillSetId,
  recordSpellingDiagnosticSession,
  setSpellingPreferredSessionSize,
  setSpellingWordFlag,
  SPELLING_DIAGNOSTIC_DAILY_TOKEN_CAP,
  SPELLING_FOCUS_REVIEW_SET_ID,
  SPELLING_SPOTCHECK_SET_ID,
} from '../src/subjects/english/spellingDiagnosticEngine';
import { ENGLISH_SPELLING_SETS, getAllSpellingItems } from '../src/subjects/english/spellingSets';
import {
  getSpellingZhMeaning,
  SPELLING_ZH_MEANINGS,
} from '../src/subjects/english/spellingZhMeanings';

// Curated strictly Simplified-only glyphs (none of these appear in standard Taiwan Traditional Chinese)
const STRICT_SIMPLIFIED_GLYPHS_RE =
  /[这为从对时进实点关说话语读写学习发现经国区图书画乐车马鸟鱼门问题听见观记忆认识选择错误练习测试评级单词标记复专项诊断奖励简体头体长张条种称积极稳节范围规变样动运远还过达连适递]/;

const MAINLAND_TERMS_RE =
  /單詞|軟件|信息|視頻|土豆|菠蘿|西紅柿|網絡|質量|激光|程序員|內存|鼠標|打印機|硬盤|博客|優化|項目|默認/;

describe('Phase 14A — 475-word Taiwan Traditional Chinese Meanings Dictionary', () => {
  it('covers 100% of all 475 built-in Spelling Bee words with zero missing, zero extra, and zero duplicates', () => {
    const allItems = getAllSpellingItems();
    expect(allItems.length).toBe(475);

    const dictKeys = Object.keys(SPELLING_ZH_MEANINGS);
    expect(dictKeys.length).toBe(475);

    const expectedKeys = new Set(allItems.map((it) => it.word.toLowerCase()));
    for (const key of dictKeys) {
      expect(expectedKeys.has(key), `Unexpected extra key "${key}"`).toBe(true);
    }

    const seenMeanings = new Map<string, string>();
    for (const item of allItems) {
      const meaning = getSpellingZhMeaning(item.word);
      expect(meaning, `Missing ZH meaning for "${item.word}"`).toBeTruthy();
      expect(meaning!.length).toBeGreaterThanOrEqual(2);
      expect(meaning!.length).toBeLessThanOrEqual(14);
      // Zero ASCII letters or digits (prevents spoilers in Chinese-prompt TTS mode)
      expect(/[a-zA-Z0-9]/.test(meaning!), `ASCII spoiler in "${item.word}": ${meaning}`).toBe(
        false,
      );
      expect(
        STRICT_SIMPLIFIED_GLYPHS_RE.test(meaning!),
        `Simplified Chinese glyph in "${item.word}": ${meaning}`,
      ).toBe(false);
      expect(
        MAINLAND_TERMS_RE.test(meaning!),
        `Mainland term in "${item.word}": ${meaning}`,
      ).toBe(false);
      expect(
        seenMeanings.has(meaning!),
        `Duplicate ZH meaning "${meaning}" shared by "${seenMeanings.get(meaning!)}" and "${item.word}"`,
      ).toBe(false);
      seenMeanings.set(meaning!, item.word);
    }

    // Lookup is case-insensitive & trimmed, returning undefined for unknown/blank words
    expect(getSpellingZhMeaning('  KNIGHT  ')).toBe(SPELLING_ZH_MEANINGS.knight);
    expect(getSpellingZhMeaning('')).toBeUndefined();
    expect(getSpellingZhMeaning('notarealwordxyz')).toBeUndefined();
  });

  it('sanity checks simplified detector against known simplified strings', () => {
    expect(STRICT_SIMPLIFIED_GLYPHS_RE.test('单词')).toBe(true);
    expect(STRICT_SIMPLIFIED_GLYPHS_RE.test('穿過、通過')).toBe(false);
  });
});

describe('Phase 14A — 4-State Mastery Engine, Graduation, Sweeps & Anti-Farming', () => {
  it('enforces 4-state transitions: unseen -> self-known -> verified, never downgrading verified via self-known', () => {
    let player = createInitialPlayerState('Chloe');
    expect(getSpellingWordMasteryStatus('knight', player)).toBe('unseen');

    // Mark self-known
    player = setSpellingWordFlag(player, 'Knight', 'self-known');
    expect(getSpellingWordMasteryStatus('knight', player)).toBe('self-known');

    // Combat spot-check pass upgrades to verified & clears self-known flag
    const res1 = applySpellingWordOutcomes(
      player,
      [{ word: 'knight', firstTryCorrect: true }],
      'spot-check',
      '2026-12-27T01:00:00Z',
    );
    player = res1.state;
    expect(getSpellingWordMasteryStatus('knight', player)).toBe('verified');
    expect(player.spellingWordFlags?.knight).toBeUndefined();

    // Trying to mark self-known on an already verified word does NOT downgrade it
    const unchanged = setSpellingWordFlag(player, 'knight', 'self-known');
    expect(getSpellingWordMasteryStatus('knight', unchanged)).toBe('verified');

    // Explicitly marking need-review demotes verified so the child must prove it again
    player = setSpellingWordFlag(player, 'knight', 'need-review');
    expect(getSpellingWordMasteryStatus('knight', player)).toBe('need-review');
    expect(player.spellingVerifiedWords?.knight?.verified).toBe(false);
    expect(getSpellingWordGraduationStreak('knight', player)).toBe(0);

    // Clearing flag removes need-review cleanly
    const cleared = setSpellingWordFlag(player, 'knight', null);
    expect(getSpellingWordMasteryStatus('knight', cleared)).toBe('unseen');
  });

  it('requires 2 consecutive clean solves in review-focus mode to graduate a need-review word', () => {
    let player = createInitialPlayerState('Chloe');

    // Miss in standard mode auto-flags need-review
    const missed = applySpellingWordOutcomes(
      player,
      [{ word: 'pneumonia', firstTryCorrect: false }],
      'standard',
      '2026-12-27T01:00:00Z',
    );
    player = missed.state;
    expect(missed.newlyFlaggedReviewWords).toEqual(['pneumonia']);
    expect(getSpellingWordMasteryStatus('pneumonia', player)).toBe('need-review');
    expect(getSpellingWordGraduationStreak('pneumonia', player)).toBe(0);

    // 1st clean solve in review-focus -> streak 1/2, still need-review
    const firstHit = applySpellingWordOutcomes(
      player,
      [{ word: 'pneumonia', firstTryCorrect: true }],
      'review-focus',
      '2026-12-27T01:05:00Z',
    );
    player = firstHit.state;
    expect(firstHit.graduatedWords).toEqual([]);
    expect(getSpellingWordMasteryStatus('pneumonia', player)).toBe('need-review');
    expect(getSpellingWordGraduationStreak('pneumonia', player)).toBe(1);

    // Miss resets streak back to 0
    const slipped = applySpellingWordOutcomes(
      player,
      [{ word: 'pneumonia', firstTryCorrect: false }],
      'review-focus',
      '2026-12-27T01:06:00Z',
    );
    player = slipped.state;
    expect(getSpellingWordGraduationStreak('pneumonia', player)).toBe(0);

    // 2 consecutive clean solves graduate to verified!
    player = applySpellingWordOutcomes(
      player,
      [{ word: 'pneumonia', firstTryCorrect: true }],
      'review-focus',
      '2026-12-27T01:07:00Z',
    ).state;
    const grad = applySpellingWordOutcomes(
      player,
      [{ word: 'pneumonia', firstTryCorrect: true }],
      'review-focus',
      '2026-12-27T01:08:00Z',
    );
    player = grad.state;
    expect(grad.graduatedWords).toEqual(['pneumonia']);
    expect(getSpellingWordMasteryStatus('pneumonia', player)).toBe('verified');
    expect(player.spellingWordFlags?.pneumonia).toBeUndefined();
  });

  it('prevents self-known inflation from unlocking official Trophy/Crown and awards one-time certification bonuses accurately', () => {
    const oneBeeItems = getSpellingItemsByBeeLevel('one-bee');
    expect(oneBeeItems.length).toBe(160);

    // Marking ALL 160 One Bee words as self-known earns ZERO tested coverage and ZERO badges!
    let player = createInitialPlayerState('Chloe');
    for (const item of oneBeeItems) {
      player = setSpellingWordFlag(player, item.word, 'self-known');
    }
    const selfSummary = computeBeeLevelMastery('one-bee', player);
    expect(selfSummary.selfKnownCount).toBe(160);
    expect(selfSummary.testedCount).toBe(0);
    expect(selfSummary.verifiedCount).toBe(0);
    expect(selfSummary.allTested).toBe(false);
    expect(selfSummary.earnedTier).toBeNull();

    // Testing 159/160 cleanly (not 100% tested yet) still does NOT unlock Trophy
    const partial = recordSpellingDiagnosticSession(player, {
      level: 'one-bee',
      mode: 'sweep',
      outcomes: oneBeeItems.slice(0, 159).map((it, i) => ({
        word: it.word,
        firstTryCorrect: i < 136,
      })),
      todayKey: '2026-12-27',
    });
    expect(partial.masteryAfter.testedCount).toBe(159);
    expect(partial.masteryAfter.allTested).toBe(false);
    expect(partial.newlyUnlockedTier).toBeNull();
    expect(partial.certificationBonusAwarded).toBe(0);

    // Testing the 160th word cleanly hits 160/160 tested + 137/160 verified (86% >= 85%) -> Trophy (+60)
    const trophyRun = recordSpellingDiagnosticSession(partial.state, {
      level: 'one-bee',
      mode: 'sweep',
      outcomes: [{ word: oneBeeItems[159].word, firstTryCorrect: true }],
      todayKey: '2026-12-28',
    });
    expect(trophyRun.masteryAfter.allTested).toBe(true);
    expect(trophyRun.masteryAfter.verifiedCount).toBe(137);
    expect(trophyRun.newlyUnlockedTier).toBe('trophy');
    expect(trophyRun.certificationBonusAwarded).toBe(BEE_MASTERY_TROPHY_BONUS['one-bee']);

    // Re-running does NOT re-award Trophy bonus
    const repeatRun = recordSpellingDiagnosticSession(trophyRun.state, {
      level: 'one-bee',
      mode: 'quick',
      outcomes: [{ word: oneBeeItems[0].word, firstTryCorrect: true }],
      todayKey: '2026-12-29',
    });
    expect(repeatRun.newlyUnlockedTier).toBeNull();
    expect(repeatRun.certificationBonusAwarded).toBe(0);
    expect(repeatRun.masteryAfter.quickAttempts).toBe(1);
    expect(repeatRun.masteryAfter.bestQuickPct).toBe(100);

    // Fixing 15 missed words pushes verified from 137 to 152 (95%) -> Crown upgrade (+30 only)
    const crownRun = recordSpellingDiagnosticSession(repeatRun.state, {
      level: 'one-bee',
      mode: 'sweep',
      outcomes: oneBeeItems.slice(136, 151).map((it) => ({
        word: it.word,
        firstTryCorrect: true,
      })),
      todayKey: '2026-12-30',
    });
    expect(crownRun.masteryAfter.verifiedCount).toBe(152);
    expect(crownRun.newlyUnlockedTier).toBe('crown');
    expect(crownRun.certificationBonusAwarded).toBe(BEE_MASTERY_CROWN_UPGRADE_BONUS);

    // Direct jump to >=95% on Three Bee awards combined Trophy (120) + Crown (30) = 150 once
    const threeItems = getSpellingItemsByBeeLevel('three-bee');
    expect(threeItems.length).toBe(105);
    const directCrown = recordSpellingDiagnosticSession(createInitialPlayerState('Chloe'), {
      level: 'three-bee',
      mode: 'sweep',
      outcomes: threeItems.map((it) => ({ word: it.word, firstTryCorrect: true })),
      todayKey: '2026-12-27',
    });
    expect(directCrown.newlyUnlockedTier).toBe('crown');
    expect(directCrown.certificationBonusAwarded).toBe(
      BEE_MASTERY_TROPHY_BONUS['three-bee'] + BEE_MASTERY_CROWN_UPGRADE_BONUS,
    );

    // Two Bee (210 words) exact count boundary guard: 178/210 (84.7%) MUST NOT unlock Trophy (179);
    // 199/210 (94.7%) MUST NOT unlock Crown (200).
    const twoItems = getSpellingItemsByBeeLevel('two-bee');
    expect(twoItems.length).toBe(210);
    const twoTrophyTarget = Math.ceil(twoItems.length * 0.85);
    const twoCrownTarget = Math.ceil(twoItems.length * 0.95);
    const twoBelowTrophy = recordSpellingDiagnosticSession(createInitialPlayerState('Chloe'), {
      level: 'two-bee',
      mode: 'sweep',
      outcomes: twoItems.map((it, idx) => ({ word: it.word, firstTryCorrect: idx < twoTrophyTarget - 1 })),
      todayKey: '2026-12-27',
    });
    expect(twoBelowTrophy.masteryAfter.trophyTargetCount).toBe(twoTrophyTarget);
    expect(twoBelowTrophy.masteryAfter.verifiedPct).toBe(84);
    expect(twoBelowTrophy.masteryAfter.earnedTier).toBeNull();
    expect(twoBelowTrophy.certificationBonusAwarded).toBe(0);

    const twoAtTrophy = recordSpellingDiagnosticSession(twoBelowTrophy.state, {
      level: 'two-bee',
      mode: 'sweep',
      outcomes: [{ word: twoItems[twoTrophyTarget - 1].word, firstTryCorrect: true }],
      todayKey: '2026-12-28',
    });
    expect(twoAtTrophy.masteryAfter.earnedTier).toBe('trophy');
    expect(twoAtTrophy.certificationBonusAwarded).toBe(BEE_MASTERY_TROPHY_BONUS['two-bee']);

    const twoBelowCrown = recordSpellingDiagnosticSession(twoAtTrophy.state, {
      level: 'two-bee',
      mode: 'sweep',
      outcomes: twoItems.slice(twoTrophyTarget, twoCrownTarget - 1).map((it) => ({ word: it.word, firstTryCorrect: true })),
      todayKey: '2026-12-29',
    });
    expect(twoBelowCrown.masteryAfter.crownTargetCount).toBe(twoCrownTarget);
    expect(twoBelowCrown.masteryAfter.verifiedPct).toBe(94);
    expect(twoBelowCrown.masteryAfter.earnedTier).toBe('trophy');
    expect(twoBelowCrown.certificationBonusAwarded).toBe(0);

    const twoAtCrown = recordSpellingDiagnosticSession(twoBelowCrown.state, {
      level: 'two-bee',
      mode: 'sweep',
      outcomes: [{ word: twoItems[twoCrownTarget - 1].word, firstTryCorrect: true }],
      todayKey: '2026-12-30',
    });
    expect(twoAtCrown.masteryAfter.earnedTier).toBe('crown');
    expect(twoAtCrown.certificationBonusAwarded).toBe(BEE_MASTERY_CROWN_UPGRADE_BONUS);

    expect(getSpellingZhMeaning('rendezvous')).toBe('約定會面或會合點');
  });

  it('sweeps 100% of Three Bee (105 words) in 7 progressive sessions with ZERO duplicate words', () => {
    let player = createInitialPlayerState('Chloe');
    const seenWords = new Set<string>();
    const sessionSizes: number[] = [];

    for (let day = 1; day <= 7; day += 1) {
      const remainingBefore = computeBeeLevelMastery('three-bee', player).untestedCount;
      expect(estimateRemainingSweepSessions(remainingBefore, 15)).toBe(8 - day);

      const batch = buildProgressiveSweepItems('three-bee', player, 15, day * 101);
      sessionSizes.push(batch.items.length);
      expect(batch.isReviewBoostSweep).toBe(false);
      expect(batch.isFinalUntestedSweep).toBe(day === 7);

      for (const item of batch.items) {
        const key = item.word.toLowerCase();
        expect(seenWords.has(key), `Duplicate swept word "${key}" on day ${day}`).toBe(false);
        seenWords.add(key);
      }

      // Miss the first word on day 1 so we verify review-boost sweep after 100% tested
      const res = recordSpellingDiagnosticSession(player, {
        level: 'three-bee',
        mode: 'sweep',
        outcomes: batch.items.map((it, idx) => ({
          word: it.word,
          firstTryCorrect: !(day === 1 && idx === 0),
        })),
        todayKey: `2026-12-${String(10 + day).padStart(2, '0')}`,
      });
      player = res.state;
    }

    expect(sessionSizes).toEqual([15, 15, 15, 15, 15, 15, 15]);
    expect(seenWords.size).toBe(105);
    expect(computeBeeLevelMastery('three-bee', player).untestedCount).toBe(0);

    // Next sweep targets the 1 remaining need-review word via review-boost mode!
    const boostBatch = buildProgressiveSweepItems('three-bee', player, 15, 999);
    expect(boostBatch.isReviewBoostSweep).toBe(true);
    expect(boostBatch.items.length).toBe(1);
  });

  it('builds stratified Quick Diagnostic items, Focus Review sets, Spot-Check sets, and origin breakdowns', () => {
    const quick = buildQuickDiagnosticItems('one-bee', 20, 42);
    expect(quick.length).toBe(20);
    expect(new Set(quick.map((w) => w.word)).size).toBe(20);
    // Stratified across sets: each word in a 20-question One Bee sample comes from a distinct set!
    const setIds = new Set(
      quick.map((w) => ENGLISH_SPELLING_SETS.find((s) => s.items.some((it) => it.word === w.word))?.id),
    );
    expect(setIds.size).toBe(20);

    let player = createInitialPlayerState('Chloe');
    expect(buildNeedReviewFocusSet(player, 'all')).toBeNull();
    expect(buildSelfKnownSpotCheckSet(player, 'all')).toBeNull();

    player = setSpellingWordFlag(player, 'knight', 'need-review');
    player = setSpellingWordFlag(player, 'pneumonia', 'need-review');
    player = setSpellingWordFlag(player, 'castle', 'self-known');

    const focusAll = buildNeedReviewFocusSet(player, 'all', 8, 7);
    expect(focusAll).not.toBeNull();
    expect(focusAll!.id).toBe(SPELLING_FOCUS_REVIEW_SET_ID);
    expect(isDynamicSpellingDrillSetId(focusAll!.id)).toBe(true);
    expect(focusAll!.items.map((i) => i.word).sort()).toEqual(['knight', 'pneumonia']);

    const focusOneBee = buildNeedReviewFocusSet(player, 'one-bee', 8, 7);
    expect(focusOneBee!.items.map((i) => i.word)).toEqual(['knight']);

    const spot = buildSelfKnownSpotCheckSet(player, 'one-bee', 10, 7);
    expect(spot).not.toBeNull();
    expect(spot!.id).toBe(SPELLING_SPOTCHECK_SET_ID);
    expect(isDynamicSpellingDrillSetId(spot!.id)).toBe(true);
    expect(spot!.items.map((i) => i.word)).toEqual(['castle']);

    const globalCounts = getGlobalSpellingFlagCounts(player);
    expect(globalCounts.totalWords).toBe(475);
    expect(globalCounts.needReview).toBe(2);
    expect(globalCounts.selfKnown).toBe(1);
    expect(globalCounts.unseen).toBe(472);

    const setCounts = getSpellingSetMasteryCounts(ENGLISH_SPELLING_SETS[0], player);
    expect(setCounts.needReview).toBe(1); // knight
    expect(setCounts.selfKnown).toBe(1); // castle
    expect(setCounts.total).toBe(5);

    const topWeak = computeTopWeakOriginsForParent(player, 5);
    expect(topWeak.length).toBeGreaterThanOrEqual(1);
    expect(topWeak.some((r) => r.originId === 'greek')).toBe(true);

    const originStats = computeSessionOriginBreakdown(quick.slice(0, 4), [
      { word: quick[0].word, firstTryCorrect: false },
      { word: quick[1].word, firstTryCorrect: true },
      { word: quick[2].word, firstTryCorrect: true },
      { word: quick[3].word, firstTryCorrect: true },
    ]);
    expect(originStats[0].accuracyPct).toBeLessThanOrEqual(originStats[originStats.length - 1].accuracyPct);
  });

  it('enforces shared 120 Tokens/day cap and 0-correct anti-farm rule', () => {
    expect(calculateDiagnosticRawSessionTokens(0, 20)).toBe(0);
    expect(calculateDiagnosticRawSessionTokens(20, 20)).toBeLessThanOrEqual(70);

    let player = createInitialPlayerState('Chloe');
    const r1 = awardCappedSpellingDiagnosticTokens(player, 70, '2026-12-27');
    expect(r1.tokensAwarded).toBe(70);
    expect(r1.remainingDailyCap).toBe(50);

    const r2 = awardCappedSpellingDiagnosticTokens(r1.state, 70, '2026-12-27');
    expect(r2.tokensAwarded).toBe(50);
    expect(r2.remainingDailyCap).toBe(0);

    const r3 = awardCappedSpellingDiagnosticTokens(r2.state, 35, '2026-12-27');
    expect(r3.tokensAwarded).toBe(0);
    expect(r3.state.tokens).toBe(player.tokens + SPELLING_DIAGNOSTIC_DAILY_TOKEN_CAP);

    // Next day resets cleanly
    const nextDay = awardCappedSpellingDiagnosticTokens(r3.state, 20, '2026-12-28');
    expect(nextDay.tokensAwarded).toBe(20);
    expect(nextDay.remainingDailyCap).toBe(100);
  });

  it('preserves all Phase 14 fields through JSON backup/restore & QV1 sync codes and sanitizes tampered payloads', async () => {
    let player = createInitialPlayerState('Chloe');
    player = setSpellingWordFlag(player, 'knight', 'need-review');
    player = setSpellingWordFlag(player, 'castle', 'self-known');
    player = setSpellingPreferredSessionSize(player, 25);
    player = recordSpellingDiagnosticSession(player, {
      level: 'one-bee',
      mode: 'quick',
      outcomes: [
        { word: 'balloon', firstTryCorrect: true },
        { word: 'wrist', firstTryCorrect: false },
      ],
      todayKey: '2026-12-27',
    }).state;

    // 1. JSON Backup & Restore roundtrip
    const json = exportPlayerStateJson(player);
    const restored = importPlayerStateJson(json);
    expect(restored.ok).toBe(true);
    if (!restored.ok) return;
    expect(restored.state.spellingWordFlags).toEqual(player.spellingWordFlags);
    expect(restored.state.spellingVerifiedWords).toEqual(player.spellingVerifiedWords);
    expect(restored.state.spellingDiagnostics).toEqual(player.spellingDiagnostics);
    expect(restored.state.spellingDiagnosticDailyTokens).toEqual(
      player.spellingDiagnosticDailyTokens,
    );
    expect(restored.state.spellingPreferredSessionSize).toBe(25);

    // 2. QV1 Sync Code roundtrip
    const code = await encodeSyncCode(player);
    const decoded = await decodeSyncCode(code);
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    expect(decoded.state.spellingWordFlags).toEqual(player.spellingWordFlags);
    expect(decoded.state.spellingVerifiedWords?.balloon?.verified).toBe(true);
    expect(decoded.state.spellingPreferredSessionSize).toBe(25);

    // 3. Legacy v1 JSON backup (without any Phase 14 fields) still imports cleanly
    const legacyV1 = JSON.stringify({
      version: 1,
      displayName: 'Chloe',
      tokens: 120,
      vault: { 'critter-sprout-bunny': 1 },
      equippedCollectibleId: 'critter-sprout-bunny',
      activeTier: 2,
      completedQuestSetIds: [],
      wordMastery: {},
      runHistory: [],
      writingLog: [],
    });
    const importedLegacy = importPlayerStateJson(legacyV1);
    expect(importedLegacy.ok).toBe(true);
    if (importedLegacy.ok) {
      expect(importedLegacy.state.spellingWordFlags).toBeUndefined();
      expect(importedLegacy.state.spellingPreferredSessionSize).toBeUndefined();
    }

    // 4. Tampered JSON sanitization
    const tamperedImport = importPlayerStateJson(
      JSON.stringify({
        ...player,
        spellingWordFlags: {
          'KNIGHT ': 'need-review',
          thumb: 'need-review',
          'bad key!': 'need-review',
          castle: 'invalid-flag',
          a: 'self-known',
        },
        spellingVerifiedWords: {
          knight: { attempts: 3, verified: true, consecutiveCorrect: 2, lastTestedAt: 'not-a-date' },
          thumb: { attempts: 4, verified: false, consecutiveCorrect: 5, lastTestedAt: '2026-12-27T00:00:00Z' },
          balloon: { attempts: -5, verified: true, consecutiveCorrect: -2, lastTestedAt: '2026-12-27' },
          '123': { attempts: 10, verified: true, consecutiveCorrect: 5 },
        },
        spellingDiagnostics: {
          'one-bee': { bestQuickPct: 999, quickAttempts: -3, claimedTier: 'diamond', lastQuickAt: 'bogus-date' },
          'two-bee': { bestQuickPct: 88, quickAttempts: 2, claimedTier: 'trophy', lastQuickAt: '2026-12-27T00:00:00Z' },
        },
        spellingDiagnosticDailyTokens: { dateKey: 'bad-date', earned: 9999 },
        spellingPreferredSessionSize: 999,
      }),
    );
    expect(tamperedImport.ok).toBe(true);
    if (!tamperedImport.ok) return;
    const tampered = tamperedImport.state;
    expect(tampered.spellingWordFlags).toEqual({ knight: 'need-review', thumb: 'need-review' });
    // Conflicting verified:true on a need-review word is forced to verified:false with streak reset to 0
    expect(tampered.spellingVerifiedWords?.knight?.verified).toBe(false);
    expect(tampered.spellingVerifiedWords?.knight?.consecutiveCorrect).toBe(0);
    expect(tampered.spellingVerifiedWords?.knight?.lastTestedAt).toBe(new Date(0).toISOString());
    // Tampered need-review streak >= 2 is clamped to 1
    expect(tampered.spellingVerifiedWords?.thumb?.consecutiveCorrect).toBe(1);
    expect(tampered.spellingVerifiedWords?.balloon?.attempts).toBe(1);
    expect(tampered.spellingVerifiedWords?.['123']).toBeUndefined();
    expect(tampered.spellingDiagnostics?.['one-bee']).toEqual({
      bestQuickPct: 100,
      quickAttempts: 0,
    });
    expect(tampered.spellingDiagnostics?.['two-bee']?.claimedTier).toBe('trophy');
    expect(tampered.spellingDiagnostics?.['two-bee']?.lastQuickAt).toBe('2026-12-27T00:00:00Z');
    expect(tampered.spellingDiagnosticDailyTokens).toBeUndefined();
    expect(tampered.spellingPreferredSessionSize).toBeUndefined();
  });
});
