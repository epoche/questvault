import { describe, expect, it } from 'vitest';
import {
  applyQuestRewardMultiplier,
  awardBlitzSessionRewards,
  awardCafeSessionRewards,
  BELOW_GRADE_DAILY_TOKEN_CAP,
  createInitialPlayerState,
  getQuestRewardPolicy,
  MATH_REPLAY_DAILY_TOKEN_CAP,
  TEST_OUT_MAX_ATTEMPTS_PER_DAY,
  TEST_OUT_PASS_TOKENS,
} from '../src/core/economy';
import { resolveQuestLaunchAction } from '../src/core/focusPlanner';
import { applyLogicModuleCompletion } from '../src/core/playerActions';
import { getIsoWeekKey } from '../src/core/playerHelpers';
import {
  applyTestOutOutcome,
  completeQuestRun,
  consumeTestOutAttempt,
} from '../src/core/questCompletion';
import { exportPlayerStateJson, importPlayerStateJson } from '../src/core/repository';
import {
  buildDefaultTodayAutoMissions,
  buildTestOutQuiz,
  computeWeeklyScheduleRecap,
  generateSmartWeeklySchedule,
  listAllSchedulableQuests,
} from '../src/core/scheduleGenerator';
import {
  claimDailyMissionChest,
  computeTodayMissions,
  DAILY_MISSION_CHEST_BONUS,
  getNextIsoWeekKey,
  getPreviousIsoWeekKey,
  saveWeeklySchedule,
  setSubjectBaselineTier,
  verifyDailyMissionChestEligibility,
} from '../src/core/weeklySchedule';

describe('Weekly Schedule, Rollover, Grade-Scaled Anti-Farming & Test-Out Engine', () => {
  it('rolls over unfinished earlier weekday items into today and unlocks Daily Mission Chest once per day', () => {
    // Wednesday 2026-12-30 (ISO week 2026-W53)
    const wednesday = new Date(2026, 11, 30, 10, 0, 0);
    const weekKey = getIsoWeekKey(wednesday);
    const todayKey = '2026-12-30';

    let player = createInitialPlayerState('Chloe');
    player = saveWeeklySchedule(player, {
      weekKey,
      pace: 'light',
      createdAt: wednesday.toISOString(),
      updatedAt: wednesday.toISOString(),
      items: [
        {
          id: 'sch-mon-1',
          questSetId: 't3-en-1',
          subjectId: 'english',
          title: 'Monday Vocab (Unfinished)',
          dayIndex: 1,
          source: 'parent',
        },
        {
          id: 'sch-tue-1',
          questSetId: 't3-en-2',
          subjectId: 'english',
          title: 'Tuesday Vocab (Done Tuesday)',
          dayIndex: 2,
          source: 'parent',
          completedAt: new Date(2026, 11, 29, 15, 0, 0).toISOString(),
        },
        {
          id: 'sch-wed-1',
          questSetId: 'math-t3-u1',
          subjectId: 'math',
          title: 'Wednesday Math',
          dayIndex: 3,
          source: 'parent',
        },
        {
          id: 'sch-thu-1',
          questSetId: 'zh-t2-u1',
          subjectId: 'chinese',
          title: 'Thursday Chinese',
          dayIndex: 4,
          source: 'parent',
        },
      ],
    });

    const snap = computeTodayMissions(player, wednesday);
    expect(snap.hasParentSchedule).toBe(true);
    expect(snap.effectiveDay).toBe(3);
    // Monday unfinished rolled over + Wednesday scheduled (Tuesday already done yesterday is excluded; Thursday not due yet)
    expect(snap.missions.map((m) => m.item.questSetId)).toEqual(['t3-en-1', 'math-t3-u1']);
    expect(snap.missions[0].isCarryover).toBe(true);
    expect(snap.missions[1].isCarryover).toBe(false);
    expect(snap.carryoverCount).toBe(1);
    expect(snap.weekCompleted).toBe(1);
    expect(snap.weekTotal).toBe(4);
    expect(snap.canClaimChest).toBe(false);

    // Complete both Monday rollover and Wednesday math today via completeQuestRun
    const r1 = completeQuestRun(player, {
      subjectId: 'english',
      questSetId: 't3-en-1',
      questSetTitle: 'Monday Vocab',
      completionField: 'completedQuestSetIds',
      rawTokensEarned: 40,
      accuracyPct: 100,
      todayKey,
      nowIso: wednesday.toISOString(),
      tier: 3,
    });
    const r2 = completeQuestRun(r1.state, {
      subjectId: 'math',
      questSetId: 'math-t3-u1',
      questSetTitle: 'Wednesday Math',
      kind: 'math',
      completionField: 'completedQuestSetIds',
      rawTokensEarned: 40,
      accuracyPct: 100,
      todayKey,
      nowIso: wednesday.toISOString(),
      tier: 3,
    });

    const snapAfter = computeTodayMissions(r2.state, wednesday);
    expect(snapAfter.todayCompleted).toBe(2);
    expect(snapAfter.todayTotal).toBe(2);
    expect(snapAfter.allTodayDone).toBe(true);
    expect(snapAfter.canClaimChest).toBe(true);

    // Claim Daily Mission Chest (+35 Tokens) — strictly once per day
    const chest1 = claimDailyMissionChest(r2.state, todayKey, snapAfter.allTodayDone);
    expect(chest1.ok).toBe(true);
    if (chest1.ok) {
      expect(chest1.bonusTokens).toBe(DAILY_MISSION_CHEST_BONUS);
      expect(chest1.state.tokens).toBe(r2.state.tokens + DAILY_MISSION_CHEST_BONUS);
      const chest2 = claimDailyMissionChest(chest1.state, todayKey, true);
      expect(chest2.ok).toBe(false);
    }
  });

  it('enforces gentle grade-scaled anti-farming while honoring 100% parent-scheduled gap reviews', () => {
    const wed = new Date(2026, 11, 30, 11, 0, 0);
    const todayKey = '2026-12-30';
    const weekKey = getIsoWeekKey(wed);

    // Child baseline: English G4 (tier 3), Math G4 (tier 3), Chinese G3 (tier 2)
    let player = createInitialPlayerState('Chloe');
    player = setSubjectBaselineTier(player, 'english', 3);
    player = setSubjectBaselineTier(player, 'math', 3);
    player = setSubjectBaselineTier(player, 'chinese', 2);

    // 1. Playing 2 grades below baseline (G2, tier 1 vs G4 baseline 3) -> 0% warm-up practice
    const g2Policy = getQuestRewardPolicy(player, {
      questSetId: 'en-g2-unscheduled',
      kind: 'static',
      subjectId: 'english',
      todayKey,
      questTier: 1,
      nowIso: wed.toISOString(),
    });
    expect(g2Policy.tier).toBe('below-grade-0');
    expect(g2Policy.multiplier).toBe(0);

    // 2. Playing 1 grade below baseline (G3, tier 2 vs G4 baseline 3) -> 30% capped at 25 Tokens/day
    const g3Run1 = completeQuestRun(player, {
      subjectId: 'english',
      questSetId: 'en-g3-warmup-1',
      questSetTitle: 'G3 Warmup 1',
      completionField: 'completedQuestSetIds',
      rawTokensEarned: 60, // 30% = 18 Tokens
      accuracyPct: 100,
      todayKey,
      nowIso: wed.toISOString(),
      tier: 2,
    });
    expect(g3Run1.policy.tier).toBe('below-grade-30');
    expect(g3Run1.awardedTokens).toBe(18);

    const g3Run2 = completeQuestRun(g3Run1.state, {
      subjectId: 'english',
      questSetId: 'en-g3-warmup-2',
      questSetTitle: 'G3 Warmup 2',
      completionField: 'completedQuestSetIds',
      rawTokensEarned: 60, // 30% = 18, clamped to remaining 25 - 18 = 7!
      accuracyPct: 100,
      todayKey,
      nowIso: wed.toISOString(),
      tier: 2,
    });
    expect(g3Run2.awardedTokens).toBe(BELOW_GRADE_DAILY_TOKEN_CAP - 18);

    // 3rd below-grade run same day -> 0 Tokens (daily cap exhausted)
    const g3Run3 = completeQuestRun(g3Run2.state, {
      subjectId: 'english',
      questSetId: 'en-g3-warmup-3',
      questSetTitle: 'G3 Warmup 3',
      completionField: 'completedQuestSetIds',
      rawTokensEarned: 60,
      accuracyPct: 100,
      todayKey,
      nowIso: wed.toISOString(),
      tier: 2,
    });
    expect(g3Run3.awardedTokens).toBe(0);

    // 3. Stretch challenge ABOVE baseline (G5, tier 4 vs G4 baseline 3) -> 120% bonus!
    const g5Policy = getQuestRewardPolicy(player, {
      questSetId: 'en-g5-stretch',
      kind: 'static',
      subjectId: 'english',
      todayKey,
      questTier: 4,
      nowIso: wed.toISOString(),
    });
    expect(g5Policy.tier).toBe('full-stretch');
    expect(g5Policy.multiplier).toBe(1.2);
    expect(applyQuestRewardMultiplier(50, g5Policy.multiplier)).toBe(60);

    // 4. Parent-scheduled G2 review quest -> ALWAYS 100% on first daily run, 0% on 2nd same-day attempt!
    const withSched = saveWeeklySchedule(player, {
      weekKey,
      pace: 'steady',
      createdAt: wed.toISOString(),
      updatedAt: wed.toISOString(),
      items: [
        {
          id: 'sch-gap-1',
          questSetId: 'en-g2-scheduled-review',
          subjectId: 'english',
          title: 'Scheduled G2 Phonics Review',
          tier: 1,
          dayIndex: 3,
          source: 'parent',
        },
      ],
    });
    const schedRun1 = completeQuestRun(withSched, {
      subjectId: 'english',
      questSetId: 'en-g2-scheduled-review',
      questSetTitle: 'Scheduled G2 Phonics Review',
      completionField: 'completedQuestSetIds',
      rawTokensEarned: 50,
      accuracyPct: 100,
      todayKey,
      nowIso: wed.toISOString(),
      tier: 1,
    });
    expect(schedRun1.policy.tier).toBe('full-scheduled');
    expect(schedRun1.awardedTokens).toBe(50);

    // Same-day repeat of that scheduled G2 quest is blocked (0 Tokens)
    const schedRun2 = completeQuestRun(schedRun1.state, {
      subjectId: 'english',
      questSetId: 'en-g2-scheduled-review',
      questSetTitle: 'Scheduled G2 Phonics Review',
      completionField: 'completedQuestSetIds',
      rawTokensEarned: 50,
      accuracyPct: 100,
      todayKey,
      nowIso: wed.toISOString(),
      tier: 1,
    });
    expect(schedRun2.awardedTokens).toBe(0);
  });

  it('caps replaying already-mastered dynamic Math units and blocks below-grade Arcade farming', () => {
    const todayKey = '2026-12-30';
    let player = createInitialPlayerState('Chloe');
    player = setSubjectBaselineTier(player, 'math', 3); // G4 baseline
    player = { ...player, completedQuestSetIds: ['math-t3-mastered'] };

    // Mastered math replay -> 20% capped at MATH_REPLAY_DAILY_TOKEN_CAP (30/day)
    const r1 = completeQuestRun(player, {
      subjectId: 'math',
      questSetId: 'math-t3-mastered',
      questSetTitle: 'Mastered Fractions',
      kind: 'math',
      completionField: 'completedQuestSetIds',
      rawTokensEarned: 100, // 20% = 20
      accuracyPct: 100,
      todayKey,
      tier: 3,
    });
    expect(r1.policy.tier).toBe('math-replay-20');
    expect(r1.awardedTokens).toBe(20);

    const r2 = completeQuestRun(r1.state, {
      subjectId: 'math',
      questSetId: 'math-t3-mastered',
      questSetTitle: 'Mastered Fractions',
      kind: 'math',
      completionField: 'completedQuestSetIds',
      rawTokensEarned: 100, // 20% = 20, clamped to 30 - 20 = 10
      accuracyPct: 100,
      todayKey,
      tier: 3,
    });
    expect(r2.awardedTokens).toBe(MATH_REPLAY_DAILY_TOKEN_CAP - 20);

    const r3 = completeQuestRun(r2.state, {
      subjectId: 'math',
      questSetId: 'math-t3-mastered',
      questSetTitle: 'Mastered Fractions',
      kind: 'math',
      completionField: 'completedQuestSetIds',
      rawTokensEarned: 100,
      accuracyPct: 100,
      todayKey,
      tier: 3,
    });
    expect(r3.awardedTokens).toBe(0);

    // Arcade below-grade guard: G4 player running G2 Blitz gets 0 Tokens (high score still saved!)
    const blitzG2 = awardBlitzSessionRewards(player, 'math', 450, 60, todayKey, 1);
    expect(blitzG2.tokensAwarded).toBe(0);
    expect(blitzG2.state.blitzHighScores?.math).toBe(450);

    // G4 player running G3 Boba Café gets 30% capped by BELOW_GRADE_DAILY_TOKEN_CAP (25)
    const cafeG3 = awardCafeSessionRewards(player, 'math', 300, 60, todayKey, 2);
    expect(cafeG3.tokensAwarded).toBe(18); // 30% of 60
    expect(cafeG3.state.belowGradeDailyTokens?.earned).toBe(18);
  });

  it('generates balanced Mon-Fri smart schedules, Sunday recaps, and valid Test-Out quizzes', () => {
    const sunday = new Date(2026, 11, 27, 19, 0, 0);
    const prevWeek = getPreviousIsoWeekKey(sunday);
    const nextWeek = getNextIsoWeekKey(sunday);

    let player = createInitialPlayerState('Chloe');
    player = setSubjectBaselineTier(player, 'english', 3);
    player = setSubjectBaselineTier(player, 'math', 3);
    player = setSubjectBaselineTier(player, 'chinese', 2);
    const catalogBefore = listAllSchedulableQuests(player);
    const realEnG4 = catalogBefore.find((c) => c.subjectId === 'english' && c.tier === 3)!;
    player = saveWeeklySchedule(player, {
      weekKey: prevWeek,
      pace: 'light',
      createdAt: sunday.toISOString(),
      updatedAt: sunday.toISOString(),
      items: [
        {
          id: 'prev-1',
          questSetId: realEnG4.questSetId,
          subjectId: 'english',
          title: realEnG4.title,
          tier: 3,
          dayIndex: 1,
          source: 'parent',
        },
      ],
    });

    const recap = computeWeeklyScheduleRecap(player, sunday);
    expect(recap.hasData).toBe(true);
    expect(recap.isLastWeek).toBe(true);
    expect(recap.unfinishedItems.length).toBe(1);

    const generated = generateSmartWeeklySchedule(player, {
      targetWeekKey: nextWeek,
      pace: 'steady',
      includeCarryoverAndWeaknesses: true,
      now: sunday,
    });
    expect(generated.items.length).toBe(15); // 3/day * 5 weekdays
    // Unique quest IDs across the week & every item launchable!
    const ids = new Set(generated.items.map((i) => i.questSetId));
    expect(ids.size).toBe(generated.items.length);
    for (const item of generated.items) {
      expect(resolveQuestLaunchAction(item.questSetId, player)).not.toBeNull();
    }
    // Carryover from previous week was automatically carried into next week
    expect(
      generated.items.some(
        (i) => i.questSetId === realEnG4.questSetId && i.source === 'carryover',
      ),
    ).toBe(true);

    // Auto fallback missions (3 balanced subjects)
    const autoMissions = buildDefaultTodayAutoMissions(player, sunday);
    expect(autoMissions.length).toBe(3);
    expect(new Set(autoMissions.map((m) => m.subjectId)).size).toBe(3);

    // Catalog has rich schedulable options across all 3 subjects
    const catalog = listAllSchedulableQuests(player);
    expect(catalog.length).toBeGreaterThan(250);

    // Test-Out quiz builder for English, Chinese, and Math
    const firstEn = catalog.find((c) => c.subjectId === 'english' && c.supportsTestOut)!;
    const firstZh = catalog.find((c) => c.subjectId === 'chinese' && c.supportsTestOut)!;
    const firstMath = catalog.find((c) => c.subjectId === 'math' && c.supportsTestOut)!;

    const enQuiz = buildTestOutQuiz(firstEn.questSetId, () => 0.4);
    const zhQuiz = buildTestOutQuiz(firstZh.questSetId, () => 0.4);
    const mathQuiz = buildTestOutQuiz(firstMath.questSetId, () => 0.4);

    expect(enQuiz?.questions.length).toBe(3);
    expect(zhQuiz?.questions.length).toBe(3);
    expect(mathQuiz?.questions.length).toBe(3);

    // Test-Out fail -> 0 tokens & not completed; Test-Out pass -> completed + tokens; 3rd attempt blocked!
    const failRes = applyTestOutOutcome(player, {
      questSetId: firstEn.questSetId,
      subjectId: 'english',
      title: firstEn.title,
      tier: 3,
      kind: 'static',
      passed: false,
      correctCount: 2,
      totalQuestions: 3,
      todayKey: '2026-12-30',
    });
    expect(failRes.passed).toBe(false);
    expect(failRes.awardedTokens).toBe(0);
    expect(failRes.state.completedQuestSetIds).not.toContain(firstEn.questSetId);

    const passRes = applyTestOutOutcome(failRes.state, {
      questSetId: firstEn.questSetId,
      subjectId: 'english',
      title: firstEn.title,
      tier: 3,
      kind: 'static',
      passed: true,
      correctCount: 3,
      totalQuestions: 3,
      wordsInSet: enQuiz!.wordsInSet,
      todayKey: '2026-12-30',
    });
    expect(passRes.passed).toBe(true);
    expect(passRes.awardedTokens).toBe(TEST_OUT_PASS_TOKENS);
    expect(passRes.state.completedQuestSetIds).toContain(firstEn.questSetId);

    // 3rd attempt same day blocked by TEST_OUT_MAX_ATTEMPTS_PER_DAY
    const blockedRes = applyTestOutOutcome(passRes.state, {
      questSetId: firstEn.questSetId,
      subjectId: 'english',
      title: firstEn.title,
      tier: 3,
      kind: 'static',
      passed: true,
      correctCount: 3,
      totalQuestions: 3,
      todayKey: '2026-12-30',
    });
    expect(TEST_OUT_MAX_ATTEMPTS_PER_DAY).toBe(2);
    expect(blockedRes.blockedByLimit).toBe(true);
    expect(blockedRes.awardedTokens).toBe(0);
  });

  it('sanitizes and round-trips weeklySchedules, subjectBaselineTiers, and anti-farming fields safely', () => {
    let player = createInitialPlayerState('Chloe');
    player = setSubjectBaselineTier(player, 'english', 3);
    player = setSubjectBaselineTier(player, 'math', 4);
    player = setSubjectBaselineTier(player, 'chinese', 2);
    player = saveWeeklySchedule(player, {
      weekKey: '2026-W53',
      pace: 'steady',
      createdAt: '2026-12-28T08:00:00.000Z',
      updatedAt: '2026-12-28T08:00:00.000Z',
      items: [
        {
          id: 'sch-1',
          questSetId: 't3-en-1',
          subjectId: 'english',
          title: 'Test Vocab',
          tier: 3,
          dayIndex: 1,
          source: 'parent',
        },
      ],
    });
    player = {
      ...player,
      dailyMissionChestDate: '2026-12-28',
      belowGradeDailyTokens: { dateKey: '2026-12-28', earned: 12 },
      mathReplayDailyTokens: { dateKey: '2026-12-28', earned: 10 },
      testOutDailyAttempts: { dateKey: '2026-12-28', counts: { 't3-en-1': 1 } },
    };

    const json = exportPlayerStateJson(player);
    const restored = importPlayerStateJson(json);
    expect(restored.ok).toBe(true);
    if (restored.ok) {
      expect(restored.state.subjectBaselineTiers).toEqual({ english: 3, math: 4, chinese: 2 });
      expect(restored.state.weeklySchedules?.['2026-W53']?.items.length).toBe(1);
      expect(restored.state.dailyMissionChestDate).toBe('2026-12-28');
      expect(restored.state.belowGradeDailyTokens).toEqual({ dateKey: '2026-12-28', earned: 12 });
      expect(restored.state.mathReplayDailyTokens).toEqual({ dateKey: '2026-12-28', earned: 10 });
      expect(restored.state.testOutDailyAttempts).toEqual({
        dateKey: '2026-12-28',
        counts: { 't3-en-1': 1 },
      });
    }

    // Tampered payload sanitization
    const tampered = JSON.parse(json);
    tampered.subjectBaselineTiers = { english: 99, math: 3, chinese: 'bad' };
    tampered.weeklySchedules['INVALID-WEEK'] = { weekKey: 'INVALID-WEEK', pace: 'steady', items: [] };
    tampered.dailyMissionChestDate = 'not-a-date';
    tampered.belowGradeDailyTokens = { dateKey: '2026-12-28', earned: -50 };
    const clean = importPlayerStateJson(JSON.stringify(tampered));
    expect(clean.ok).toBe(true);
    if (clean.ok) {
      expect(clean.state.subjectBaselineTiers).toEqual({ math: 3 });
      expect(clean.state.weeklySchedules?.['INVALID-WEEK']).toBeUndefined();
      expect(clean.state.dailyMissionChestDate).toBeUndefined();
      expect(clean.state.belowGradeDailyTokens?.earned).toBe(0);
    }
  });

  it('guards all Layer 2 audit invariants (auto-path pinning, no 7x scheduled farm, chapter series sync, weekend replay block, early-close Test-Out, Sunday current-week recap, failed Logic exclusion, weekly dedupe)', () => {
    // Bug #1: Default auto-path pins completed quests today so 3/3 + Daily Mission Chest is reachable
    const wed = new Date(2026, 11, 30, 14, 0, 0);
    const wedKey = '2026-12-30';
    let autoPlayer = createInitialPlayerState('Chloe');
    const initialAuto = buildDefaultTodayAutoMissions(autoPlayer, wed);
    expect(initialAuto.length).toBe(3);

    for (const item of initialAuto) {
      autoPlayer = completeQuestRun(autoPlayer, {
        subjectId: item.subjectId,
        questSetId: item.questSetId,
        questSetTitle: item.title,
        kind: item.subjectId === 'math' ? 'math' : 'static',
        completionField: 'completedQuestSetIds',
        rawTokensEarned: 30,
        accuracyPct: 100,
        todayKey: wedKey,
        nowIso: wed.toISOString(),
        tier: item.tier ?? 2,
      }).state;
    }
    const pinnedAuto = buildDefaultTodayAutoMissions(autoPlayer, wed);
    const autoSnap = computeTodayMissions(autoPlayer, wed, pinnedAuto);
    expect(autoSnap.todayCompleted).toBe(3);
    expect(autoSnap.todayTotal).toBe(3);
    expect(autoSnap.allTodayDone).toBe(true);
    expect(autoSnap.canClaimChest).toBe(true);
    expect(verifyDailyMissionChestEligibility(autoPlayer, wed)).toBe(true);

    // Bug #2 & #4: Completed Monday scheduled G2 quest cannot be farmed Tue-Sun nor replayed on Saturday for a free chest
    const mon = new Date(2026, 11, 28, 10, 0, 0);
    const tue = new Date(2026, 11, 29, 10, 0, 0);
    const sat = new Date(2027, 0, 2, 10, 0, 0);
    const weekKey = getIsoWeekKey(mon);
    let p = createInitialPlayerState('Chloe');
    p = setSubjectBaselineTier(p, 'english', 3); // G4 baseline
    p = saveWeeklySchedule(p, {
      weekKey,
      pace: 'light',
      createdAt: mon.toISOString(),
      updatedAt: mon.toISOString(),
      items: [
        {
          id: 'm1',
          questSetId: 'en-g2-gap',
          subjectId: 'english',
          title: 'G2 Gap Review',
          tier: 1,
          dayIndex: 1,
          source: 'parent',
        },
        // Bug #8: Duplicate questSetId on another day must be stripped by saveWeeklySchedule
        {
          id: 'm2-dup',
          questSetId: 'en-g2-gap',
          subjectId: 'english',
          title: 'Duplicate Day 3',
          tier: 1,
          dayIndex: 3,
          source: 'parent',
        },
      ],
    });
    expect(p.weeklySchedules?.[weekKey]?.items.length).toBe(1);

    // Monday: 100% full-scheduled
    const monRun = completeQuestRun(p, {
      subjectId: 'english',
      questSetId: 'en-g2-gap',
      questSetTitle: 'G2 Gap Review',
      completionField: 'completedQuestSetIds',
      rawTokensEarned: 50,
      accuracyPct: 100,
      todayKey: '2026-12-28',
      nowIso: mon.toISOString(),
      tier: 1,
    });
    expect(monRun.policy.tier).toBe('full-scheduled');
    expect(monRun.awardedTokens).toBe(50);

    // Tuesday: already independently cleared this week -> reverts to below-grade-0 (NOT 100%!)
    const tuePolicy = getQuestRewardPolicy(monRun.state, {
      questSetId: 'en-g2-gap',
      kind: 'static',
      subjectId: 'english',
      todayKey: '2026-12-29',
      questTier: 1,
      nowIso: tue.toISOString(),
    });
    expect(tuePolicy.tier).toBe('below-grade-0');
    expect(tuePolicy.multiplier).toBe(0);

    // Saturday replay of Monday's cleared quest does NOT unlock Saturday's Daily Mission Chest
    const satReplay = completeQuestRun(monRun.state, {
      subjectId: 'english',
      questSetId: 'en-g2-gap',
      questSetTitle: 'G2 Gap Review',
      completionField: 'completedQuestSetIds',
      rawTokensEarned: 50,
      accuracyPct: 100,
      todayKey: '2027-01-02',
      nowIso: sat.toISOString(),
      tier: 1,
    });
    const satSnap = computeTodayMissions(satReplay.state, sat);
    expect(satSnap.canClaimChest).toBe(false);
    expect(verifyDailyMissionChestEligibility(satReplay.state, sat)).toBe(false);

    // Bug #3: Chapter Series episode unlocks scheduled 100% via scheduleQuestSetId and marks series completed
    let chapPlayer = createInitialPlayerState('Chloe');
    chapPlayer = setSubjectBaselineTier(chapPlayer, 'chinese', 3); // G4 baseline
    chapPlayer = saveWeeklySchedule(chapPlayer, {
      weekKey,
      pace: 'light',
      createdAt: mon.toISOString(),
      updatedAt: mon.toISOString(),
      items: [
        {
          id: 'ch-sch-1',
          questSetId: 'zh-chap-series-1',
          subjectId: 'chinese',
          title: 'Chapter Series 1',
          tier: 1,
          dayIndex: 1,
          source: 'parent',
        },
      ],
    });
    const epRes = completeQuestRun(chapPlayer, {
      subjectId: 'chinese',
      questSetId: 'zh-chap-series-1-ep1',
      scheduleQuestSetId: 'zh-chap-series-1',
      questSetTitle: 'Chapter Series 1 Ep 1',
      completionField: 'completedChapterEpisodeIds',
      rawTokensEarned: 40,
      accuracyPct: 100,
      todayKey: '2026-12-28',
      nowIso: mon.toISOString(),
      tier: 1,
    });
    expect(epRes.policy.tier).toBe('full-scheduled');
    expect(epRes.awardedTokens).toBe(40);
    expect(computeTodayMissions(epRes.state, mon).todayCompleted).toBe(1);

    // Bug #5: Consuming attempt synchronously on Q1 prevents early-close retry bypass without double-counting
    let toPlayer = createInitialPlayerState('Chloe');
    const c1 = consumeTestOutAttempt(toPlayer, 'q-to-1', wedKey);
    expect(c1.ok).toBe(true);
    // Child closes modal early -> attempt 1 is already recorded!
    const c2 = consumeTestOutAttempt(c1.state, 'q-to-1', wedKey);
    expect(c2.ok).toBe(true);
    // Completing Q3 on attempt 2 with attemptAlreadyConsumed: true succeeds cleanly
    const pass2 = applyTestOutOutcome(c2.state, {
      questSetId: 'q-to-1',
      subjectId: 'english',
      title: 'Test Out Quest',
      tier: 2,
      kind: 'static',
      passed: true,
      correctCount: 3,
      totalQuestions: 3,
      todayKey: wedKey,
      attemptAlreadyConsumed: true,
    });
    expect(pass2.passed).toBe(true);
    expect(pass2.blockedByLimit).toBeUndefined();
    // Attempt 3 is strictly blocked!
    const c3 = consumeTestOutAttempt(pass2.state, 'q-to-1', wedKey);
    expect(c3.ok).toBe(false);

    // Bug #6: Sunday Recap when BOTH prevWeek and currentWeek exist must recap currentWeek (the week just finished)
    const sunday = new Date(2026, 11, 27, 19, 0, 0);
    const curWk = getIsoWeekKey(sunday);
    const prevWk = getPreviousIsoWeekKey(sunday);
    const nextWk = getNextIsoWeekKey(sunday);
    let multiWeekPlayer = createInitialPlayerState('Chloe');
    const cat = listAllSchedulableQuests(multiWeekPlayer);
    const qPrev = cat[0];
    const qCur = cat[1];
    multiWeekPlayer = saveWeeklySchedule(multiWeekPlayer, {
      weekKey: prevWk,
      pace: 'light',
      createdAt: sunday.toISOString(),
      updatedAt: sunday.toISOString(),
      items: [{ id: 'p-1', questSetId: qPrev.questSetId, subjectId: qPrev.subjectId, title: qPrev.title, dayIndex: 1, source: 'parent' }],
    });
    multiWeekPlayer = saveWeeklySchedule(multiWeekPlayer, {
      weekKey: curWk,
      pace: 'light',
      createdAt: sunday.toISOString(),
      updatedAt: sunday.toISOString(),
      items: [{ id: 'c-1', questSetId: qCur.questSetId, subjectId: qCur.subjectId, title: qCur.title, dayIndex: 2, source: 'parent' }],
    });
    const sunRecap = computeWeeklyScheduleRecap(multiWeekPlayer, sunday);
    expect(sunRecap.weekKey).toBe(curWk);
    expect(sunRecap.isLastWeek).toBe(false);
    const nextGen = generateSmartWeeklySchedule(multiWeekPlayer, {
      targetWeekKey: nextWk,
      pace: 'light',
      includeCarryoverAndWeaknesses: true,
      now: sunday,
    });
    expect(nextGen.items.some((i) => i.questSetId === qCur.questSetId && i.source === 'carryover')).toBe(true);

    // Bug #7: Failing a scheduled Logic Lab module (0/5, 0% accuracy) does NOT mark mission done
    let logicPlayer = createInitialPlayerState('Chloe');
    logicPlayer = saveWeeklySchedule(logicPlayer, {
      weekKey,
      pace: 'light',
      createdAt: mon.toISOString(),
      updatedAt: mon.toISOString(),
      items: [
        {
          id: 'log-1',
          questSetId: 'logic-iso-cubes',
          subjectId: 'math',
          title: 'Iso Cubes',
          dayIndex: 1,
          source: 'parent',
        },
      ],
    });
    const failedLogic = applyLogicModuleCompletion(
      logicPlayer,
      'iso-cubes',
      0,
      5,
      '2026-12-28',
      mon.toISOString(),
    );
    expect(computeTodayMissions(failedLogic.state, mon).todayCompleted).toBe(0);
    expect(computeTodayMissions(failedLogic.state, mon).canClaimChest).toBe(false);
  });
});
