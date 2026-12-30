import { describe, expect, it } from 'vitest';
import { buildEffectiveDailyLog } from '../src/core/dailyLedger';
import {
  createInitialPlayerState,
  getCritterRoomAssignments,
  placeCritterInRoomSlot,
  updateCritterRoomTheme,
} from '../src/core/economy';
import { getMasteryKey } from '../src/core/mastery';
import {
  exportPlayerStateJson,
  importPlayerStateJson,
  MAX_HANDWRITING_LOG,
} from '../src/core/repository';
import { mergePlayerStates } from '../src/core/stateMerge';
import { buildCompactSyncState } from '../src/core/syncCode';
import type { PlayerState } from '../src/core/types';

describe('Wave E1: Smart Two-Way Progress Merge (stateMerge)', () => {
  it('merges disjoint parent phone edits and child iPad progress without losing either side', () => {
    const childIpad: PlayerState = {
      ...createInitialPlayerState('Mina'),
      tokens: 180,
      starDust: 35,
      vault: {
        'critter-sprout-bunny': 2,
        'twnm-boba-bear': 1,
      },
      shinyVault: { 'critter-sprout-bunny': true },
      completedQuestSetIds: ['en-t2-set1', 'math-t2-division'],
      completedLookAlikeIds: ['la-t3-1'],
      wordMastery: {
        [getMasteryKey('curious', 'english')]: {
          word: 'curious',
          subjectId: 'english',
          tier: 2,
          seen: 4,
          correctFirstTry: 3,
          missed: 1,
          usedInWriting: 1,
          lastSeenAt: '2026-12-29T10:00:00.000Z',
          srsLevel: 2,
        },
      },
      handwritingLog: [
        {
          id: 'hw-1',
          char: '已',
          word: '已經',
          compareChar: '己',
          source: 'look-alike',
          memoId: 'hw-memo-1',
          strokeCount: 3,
          createdAt: '2026-12-29T10:05:00.000Z',
        },
      ],
      parentPinHash: 'qvpin:aabbccdd11223344',
      parentRecoveryHash: 'qvrec:deadbeef55667788',
      weeklyReportEmailConfig: {
        recipients: ['parent@example.com'],
        webhookUrl: 'https://script.google.com/macros/s/LOCAL_SECRET/exec',
        webhookSecret: 'local-secret-token-24chars!',
      },
    };

    const parentPhone: PlayerState = {
      ...createInitialPlayerState('Mina'),
      tokens: 120,
      starDust: 40,
      vault: {
        'critter-sprout-bunny': 1,
        'twwl-black-bear': 2,
      },
      shinyVault: { 'twwl-black-bear': true },
      completedQuestSetIds: ['zh-t2-set1'],
      customWordSets: [
        {
          id: 'custom-zh-week1',
          subjectId: 'chinese',
          title: '中文學校第一課',
          createdAt: '2026-12-29T11:00:00.000Z',
          words: [{ word: '太陽', definition: 'Sun', zhuyin: 'ㄊㄞˋ ㄧㄤˊ' }],
        },
      ],
      weeklySchedules: {
        '2026-W53': {
          weekKey: '2026-W53',
          pace: 'steady',
          createdAt: '2026-12-28T09:00:00.000Z',
          updatedAt: '2026-12-29T11:30:00.000Z',
          items: [
            {
              id: 'sched-1',
              questSetId: 'en-t2-set1',
              subjectId: 'english',
              title: 'English Set 1',
              dayIndex: 1,
              source: 'parent',
            },
          ],
        },
      },
      externalCourses: [
        {
          id: 'ext-nani-zh-4-1',
          platformName: 'OneStudy+',
          publisher: 'nani',
          subjectId: 'chinese',
          gradeLevel: 'g4-1',
          title: '南一國語四上',
          lessonsPerWeek: 2,
          createdAt: '2026-12-20T00:00:00.000Z',
          updatedAt: '2026-12-29T11:20:00.000Z',
          lessons: [
            { id: 'l1', title: '第一課', priorCompleted: true },
            { id: 'l2', title: '第二課' },
          ],
        },
      ],
      // Tampered/foreign security fields MUST never overwrite local credentials
      parentPinHash: 'qvpin:0000000000000000',
      weeklyReportEmailConfig: {
        recipients: ['other@example.com'],
        webhookUrl: 'https://evil.example/hook',
        webhookSecret: 'foreign-secret',
      },
    };

    const { merged, summary } = mergePlayerStates(childIpad, parentPhone);

    // Collectibles & shiny union (max count, OR shiny)
    expect(merged.vault['critter-sprout-bunny']).toBe(2);
    expect(merged.vault['twnm-boba-bear']).toBe(1);
    expect(merged.vault['twwl-black-bear']).toBe(2);
    expect(merged.shinyVault?.['critter-sprout-bunny']).toBe(true);
    expect(merged.shinyVault?.['twwl-black-bear']).toBe(true);
    expect(summary.newCollectiblesCount).toBe(1);
    expect(summary.newShinyCount).toBe(1);

    // Anti-farming conservative max for currencies (never summed!)
    expect(merged.tokens).toBe(180);
    expect(merged.starDust).toBe(40);
    expect(summary.tokensBefore).toBe(180);
    expect(summary.tokensAfter).toBe(180);

    // Completed quests, custom sets, schedules & OneStudy+ all preserved
    expect(merged.completedQuestSetIds).toEqual(
      expect.arrayContaining(['en-t2-set1', 'math-t2-division', 'zh-t2-set1']),
    );
    expect(merged.completedLookAlikeIds).toContain('la-t3-1');
    expect(merged.customWordSets.map((s) => s.id)).toContain('custom-zh-week1');
    expect(merged.weeklySchedules?.['2026-W53']?.items).toHaveLength(1);
    expect(merged.externalCourses?.[0]?.lessons[0]?.priorCompleted).toBe(true);
    expect(merged.handwritingLog).toHaveLength(1);
    expect(summary.newCompletedQuestsCount).toBe(1);
    expect(summary.mergedSchedulesCount).toBe(1);
    expect(summary.mergedCustomSetsCount).toBe(1);
    expect(summary.mergedExternalLessonsCount).toBe(1);

    // Local security credentials strictly preserved
    expect(merged.parentPinHash).toBe('qvpin:aabbccdd11223344');
    expect(merged.parentRecoveryHash).toBe('qvrec:deadbeef55667788');
    expect(merged.weeklyReportEmailConfig?.webhookUrl).toBe(
      'https://script.google.com/macros/s/LOCAL_SECRET/exec',
    );
    expect(merged.weeklyReportEmailConfig?.webhookSecret).toBe('local-secret-token-24chars!');
  });

  it('prevents double-claiming daily caps, daily chests, and weekly exam rewards across merges', () => {
    const today = '2026-12-29';
    const local: PlayerState = {
      ...createInitialPlayerState('Mina'),
      tokens: 200,
      dailyQuest: { dateKey: today, completedSubjects: ['english', 'math'], rewardClaimed: false },
      arcadeDailyTokens: { dateKey: today, earned: 140 },
      weeklyExamHistory: {
        '2026-W53': {
          weekKey: '2026-W53',
          seed: 12345,
          config: {
            questionCount: 20,
            timeLimitMinutes: 15,
            passThresholdPct: 80,
            crownThresholdPct: 95,
            includeOneStudy: true,
            includeSoloChecks: true,
            includeSpellingSelfKnown: true,
          },
          attempts: [],
          bestScorePct: 85,
          passedAt: '2026-12-29T08:00:00.000Z',
          rewardClaimedAt: '2026-12-29T08:00:00.000Z',
          retakeTracker: { dateKey: today, count: 1 },
        },
      },
    };
    const incoming: PlayerState = {
      ...createInitialPlayerState('Mina'),
      tokens: 200,
      dailyQuest: {
        dateKey: today,
        completedSubjects: ['chinese'],
        rewardClaimed: true,
      },
      arcadeDailyTokens: { dateKey: today, earned: 30 },
      weeklyExamHistory: {
        '2026-W53': {
          weekKey: '2026-W53',
          seed: 12345,
          config: {
            questionCount: 20,
            timeLimitMinutes: 15,
            passThresholdPct: 80,
            crownThresholdPct: 95,
            includeOneStudy: true,
            includeSoloChecks: true,
            includeSpellingSelfKnown: true,
          },
          attempts: [],
          bestScorePct: 95,
          passedAt: '2026-12-29T09:00:00.000Z',
          crownAt: '2026-12-29T09:00:00.000Z',
          crownBonusClaimedAt: '2026-12-29T09:00:00.000Z',
          retakeTracker: { dateKey: today, count: 2 },
        },
      },
    };

    const { merged } = mergePlayerStates(local, incoming);
    expect(merged.tokens).toBe(200);
    expect(merged.dailyQuest?.completedSubjects).toEqual(
      expect.arrayContaining(['english', 'math', 'chinese']),
    );
    expect(merged.dailyQuest?.rewardClaimed).toBe(true);
    expect(merged.arcadeDailyTokens?.earned).toBe(140);
    expect(merged.weeklyExamHistory?.['2026-W53']?.bestScorePct).toBe(95);
    expect(merged.weeklyExamHistory?.['2026-W53']?.rewardClaimedAt).toBe(
      '2026-12-29T08:00:00.000Z',
    );
    expect(merged.weeklyExamHistory?.['2026-W53']?.crownBonusClaimedAt).toBe(
      '2026-12-29T09:00:00.000Z',
    );
    expect(merged.weeklyExamHistory?.['2026-W53']?.retakeTracker).toEqual({
      dateKey: today,
      count: 2,
    });
  });

  it('enforces strict global Critter Room uniqueness and OneStudy+ genuine completion priority', () => {
    let a: PlayerState = {
      ...createInitialPlayerState('Mina'),
      vault: { 'critter-sprout-bunny': 1, 'twnm-boba-bear': 1 },
    };
    a = updateCritterRoomTheme(a, 'strawberry-cafe');
    a = placeCritterInRoomSlot(a, 0, 'critter-sprout-bunny');
    a = {
      ...a,
      externalCourses: [
        {
          id: 'ext-1',
          platformName: 'OneStudy+',
          subjectId: 'math',
          gradeLevel: 'g4-1',
          title: '南一數學四上',
          lessonsPerWeek: 2,
          createdAt: '2026-12-01T00:00:00.000Z',
          updatedAt: '2026-12-28T00:00:00.000Z',
          lessons: [{ id: 'l1', title: '第 1 單元', completedAt: '2026-12-28T08:00:00.000Z' }],
        },
      ],
    };

    let b: PlayerState = {
      ...createInitialPlayerState('Mina'),
      vault: { 'critter-sprout-bunny': 1, 'twnm-boba-bear': 1 },
    };
    b = updateCritterRoomTheme(b, 'boba-beach');
    b = placeCritterInRoomSlot(b, 2, 'critter-sprout-bunny');
    b = {
      ...b,
      externalCourses: [
        {
          id: 'ext-1',
          platformName: 'OneStudy+',
          subjectId: 'math',
          gradeLevel: 'g4-1',
          title: '南一數學四上',
          lessonsPerWeek: 2,
          createdAt: '2026-12-01T00:00:00.000Z',
          updatedAt: '2026-12-29T00:00:00.000Z',
          lessons: [{ id: 'l1', title: '第 1 單元', priorCompleted: true }],
        },
      ],
    };

    const { merged } = mergePlayerStates(a, b);

    // Every collectible may live in AT MOST one room across all 8 rooms
    const allPlaced: string[] = [];
    for (const layout of Object.values(merged.critterRoom?.rooms ?? {})) {
      if (!layout) continue;
      for (const cid of layout.slots) {
        if (cid) allPlaced.push(cid);
      }
    }
    expect(allPlaced.filter((id) => id === 'critter-sprout-bunny')).toHaveLength(1);
    expect(getCritterRoomAssignments(merged.critterRoom).has('critter-sprout-bunny')).toBe(true);

    // Genuine child completion (`completedAt`) must strictly override `priorCompleted`
    const lesson = merged.externalCourses?.[0]?.lessons[0];
    expect(lesson?.completedAt).toBe('2026-12-28T08:00:00.000Z');
    expect(lesson?.priorCompleted).toBeUndefined();
  });

  it('auto-clears pendingSoloChecks when the other device has a newer solo run and sanitizes handwritingLog', () => {
    const local: PlayerState = {
      ...createInitialPlayerState('Mina'),
      pendingSoloChecks: {
        'en-t2-set1': {
          questSetId: 'en-t2-set1',
          subjectId: 'english',
          title: 'Set 1',
          addedAt: '2026-12-28T10:00:00.000Z',
          reason: 'guided',
        },
      },
    };
    const incoming: PlayerState = {
      ...createInitialPlayerState('Mina'),
      runHistory: [
        {
          id: 'solo-run-1',
          subjectId: 'english',
          questSetId: 'en-t2-set1',
          questSetTitle: 'Set 1',
          tokensEarned: 45,
          maxCombo: 5,
          accuracyPct: 100,
          completedAt: '2026-12-29T12:00:00.000Z',
        },
      ],
    };

    const { merged } = mergePlayerStates(local, incoming);
    expect(merged.pendingSoloChecks?.['en-t2-set1']).toBeUndefined();

    // Repository sanitization & JSON roundtrip for handwritingLog
    const withManyHw: PlayerState = {
      ...merged,
      handwritingLog: Array.from({ length: MAX_HANDWRITING_LOG + 10 }, (_, idx) => ({
        id: `hw-${idx}`,
        char: '永',
        word: '永遠',
        source: idx % 2 === 0 ? 'look-alike' : 'practice-book',
        memoId: `memo-${idx}`,
        strokeCount: 5,
        createdAt: `2026-12-29T12:${String(idx % 60).padStart(2, '0')}:00.000Z`,
      })),
    };
    const exported = exportPlayerStateJson(withManyHw);
    const parsed = importPlayerStateJson(exported);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.state.handwritingLog).toHaveLength(MAX_HANDWRITING_LOG);
      expect(parsed.state.handwritingLog?.[0]?.char).toBe('永');
    }
  });

  it('resolves same-day recency (including parent edits), merges weeklyGoal.redeemedWeekKey monotonically, and preserves external lesson metadata & archivedDailyLog without compact-sync double-counting', () => {
    const day = '2026-12-29';

    // Bug #1 & #2: Same-day incoming is 2 hours newer (including parent schedule edit), while local already redeemed weekly voucher
    const local: PlayerState = {
      ...createInitialPlayerState('Mina'),
      lastActiveDate: day,
      weeklyFocusTracks: ['english-ela'],
      weeklyGoal: {
        enTarget: 3,
        zhTarget: 3,
        mathTarget: 4,
        rewardText: 'Boba',
        redeemedWeekKey: '2026-W53',
      },
      runHistory: [
        {
          id: 'run-same-day-1',
          subjectId: 'english',
          questSetId: 'en-t2-set1',
          questSetTitle: 'Set 1',
          tokensEarned: 35,
          maxCombo: 4,
          accuracyPct: 90,
          completedAt: '2026-12-29T09:00:00.000Z',
          assisted: false,
        },
      ],
      externalCourses: [
        {
          id: 'ext-recency',
          platformName: 'OneStudy+',
          subjectId: 'math',
          gradeLevel: 'g4-1',
          title: '南一數學四上',
          lessonsPerWeek: 2,
          createdAt: '2026-12-01T00:00:00.000Z',
          updatedAt: '2026-12-29T14:00:00.000Z',
          lessons: [
            {
              id: 'l1',
              title: '最新本地單元標題',
              url: 'https://local.example/new',
              completedAt: '2026-12-28T10:00:00.000Z',
              reviewStatus: 'pending-review',
              parentFeedbackNote: '媽媽備註：乘法要再練',
            },
          ],
        },
      ],
      archivedDailyLog: {
        '2026-11-10': {
          runs: 2,
          soloRuns: 2,
          assistedRuns: 0,
          accuracySum: 180,
          accuracyCount: 2,
          tokensEarned: 70,
          extLessonsDone: 1,
          extVerified: 1,
          extDelayedDone: 1,
          extQuizScoreSum: 95,
          extQuizScoreCount: 1,
        },
      },
    };

    const incoming: PlayerState = {
      ...createInitialPlayerState('Mina'),
      lastActiveDate: day,
      weeklyFocusTracks: ['math-bar', 'explore-tw'],
      weeklyGoal: { enTarget: 4, zhTarget: 4, mathTarget: 4, rewardText: 'Ice Cream' },
      runHistory: [
        {
          id: 'run-same-day-1',
          subjectId: 'english',
          questSetId: 'en-t2-set1',
          questSetTitle: 'Set 1',
          tokensEarned: 35,
          maxCombo: 4,
          accuracyPct: 90,
          completedAt: '2026-12-29T09:00:00.000Z',
          assisted: true,
        },
      ],
      weeklySchedules: {
        '2026-W53': {
          weekKey: '2026-W53',
          pace: 'steady',
          createdAt: '2026-12-28T00:00:00.000Z',
          updatedAt: '2026-12-29T18:00:00.000Z',
          items: [],
        },
      },
      externalCourses: [
        {
          id: 'ext-recency',
          platformName: 'OneStudy+',
          subjectId: 'math',
          gradeLevel: 'g4-1',
          title: '南一數學四上',
          lessonsPerWeek: 2,
          createdAt: '2026-12-01T00:00:00.000Z',
          updatedAt: '2026-12-28T12:00:00.000Z',
          lessons: [
            {
              id: 'l1',
              title: '舊標題',
              url: 'https://old.example/legacy',
              completedAt: '2026-12-28T10:00:00.000Z',
              reviewStatus: 'verified-mastered',
              // Deliberately undefined parentFeedbackNote even though reviewStatus is higher
            },
          ],
        },
      ],
      archivedDailyLog: {
        '2026-11-10': {
          runs: 2,
          soloRuns: 2,
          assistedRuns: 0,
          accuracySum: 180,
          accuracyCount: 2,
          tokensEarned: 70,
          extLessonsDone: 2, // Higher extLessonsDone, but lacks extVerified/extDelayedDone/extQuizScore
        },
      },
    };

    const { merged } = mergePlayerStates(local, incoming);

    // Bug #1: incoming had newer same-day activity (18:00Z schedule edit > 14:00Z course edit)
    expect(merged.weeklyFocusTracks).toEqual(['math-bar', 'explore-tw']);
    expect(merged.runHistory.find((r) => r.id === 'run-same-day-1')?.assisted).toBe(true);

    // Bug #2: weeklyGoal adopts newer target/rewardText while monotonically preserving redeemedWeekKey!
    expect(merged.weeklyGoal?.enTarget).toBe(4);
    expect(merged.weeklyGoal?.redeemedWeekKey).toBe('2026-W53');

    // Bug #3: local course had newer updatedAt (14:00Z > 12/28), so title/url stay local AND parentFeedbackNote is never erased to undefined
    const lesson = merged.externalCourses?.[0]?.lessons[0];
    expect(lesson?.title).toBe('最新本地單元標題');
    expect(lesson?.url).toBe('https://local.example/new');
    expect(lesson?.reviewStatus).toBe('verified-mastered');
    expect(lesson?.parentFeedbackNote).toBe('媽媽備註：乘法要再練');

    // Bug #4: archivedDailyLog keeps extVerified, extDelayedDone, and extQuizScore from non-winner side
    const archDay = merged.archivedDailyLog?.['2026-11-10'];
    expect(archDay?.extLessonsDone).toBe(2);
    expect(archDay?.extVerified).toBe(1);
    expect(archDay?.extDelayedDone).toBe(1);
    expect(archDay?.extQuizScoreSum).toBe(95);
    expect(archDay?.extQuizScoreCount).toBe(1);

    // Bug #5: Merging a LINE compact sync snapshot back into a full device MUST NOT double-count historical runs
    const fullRuns = Array.from({ length: 55 }, (_, i) => ({
      id: `hist-run-${i}`,
      subjectId: (i % 3 === 0 ? 'english' : i % 3 === 1 ? 'math' : 'chinese') as
        | 'english'
        | 'math'
        | 'chinese',
      questSetId: `set-${i}`,
      questSetTitle: `Set ${i}`,
      tokensEarned: 30,
      maxCombo: 4,
      accuracyPct: 90,
      // Newest first: Dec 29 down to Nov 05
      completedAt: new Date(Date.UTC(2026, 11, 29, 12, 0, 0) - i * 86_400_000).toISOString(),
    }));
    const fullDevice: PlayerState = {
      ...createInitialPlayerState('Mina'),
      runHistory: fullRuns,
    };
    const compactSnapshot = buildCompactSyncState(fullDevice);
    expect(compactSnapshot.runHistory).toHaveLength(40);
    expect(Object.keys(compactSnapshot.archivedDailyLog ?? {}).length).toBeGreaterThan(0);

    const { merged: mergedFromCompact } = mergePlayerStates(fullDevice, compactSnapshot);
    const effectiveBefore = buildEffectiveDailyLog(fullDevice);
    const effectiveAfter = buildEffectiveDailyLog(mergedFromCompact);

    const totalRunsBefore = Array.from(effectiveBefore.values()).reduce((s, e) => s + e.runs, 0);
    const totalRunsAfter = Array.from(effectiveAfter.values()).reduce((s, e) => s + e.runs, 0);
    expect(totalRunsBefore).toBe(55);
    expect(totalRunsAfter).toBe(55);
  });

  it('prevents double-counting on >400-run eviction with compact sync and never subtracts newer same-day live runs from archived history', () => {
    // Scenario 1: 400 live runs on local + compact sync carrying 2 new runs -> 402 total (2 evicted), zero double-count
    const mkRun = (
      id: string,
      subjectId: 'english' | 'math' | 'chinese',
      iso: string,
      tokens = 10,
      acc = 80,
    ) => ({
      id,
      subjectId,
      questSetId: `q-${id}`,
      questSetTitle: id,
      tokensEarned: tokens,
      maxCombo: 4,
      accuracyPct: acc,
      completedAt: iso,
    });

    const local400Runs = [
      ...Array.from({ length: 398 }, (_, i) =>
        mkRun(`jun-${i}`, 'math', new Date(Date.UTC(2026, 5, 1, 20, 0, 0) - i * 60_000).toISOString()),
      ),
      mkRun('may-1', 'math', '2026-05-01T12:01:00.000Z', 10, 80),
      mkRun('may-0', 'math', '2026-05-01T12:00:00.000Z', 10, 80),
    ];
    const local400: PlayerState = {
      ...createInitialPlayerState('Mina'),
      runHistory: local400Runs,
    };
    const compactBase = buildCompactSyncState(local400);
    const incomingWithNew: PlayerState = {
      ...compactBase,
      runHistory: [
        mkRun('dec-1', 'english', '2026-12-29T13:00:00.000Z', 20, 100),
        mkRun('dec-0', 'english', '2026-12-29T12:00:00.000Z', 20, 100),
        ...compactBase.runHistory,
      ],
    };

    const { merged: merged402 } = mergePlayerStates(local400, incomingWithNew);
    expect(merged402.runHistory).toHaveLength(400);
    expect(merged402.archivedDailyLog?.['2026-05-01']?.runs).toBe(2);
    expect(merged402.archivedDailyLog?.['2026-05-01']?.tokensEarned).toBe(20);
    const eff402 = buildEffectiveDailyLog(merged402);
    const total402 = Array.from(eff402.values()).reduce((s, e) => s + e.runs, 0);
    expect(total402).toBe(402);

    // Scenario 2: Same-day archived older english runs + brand-new newer chinese run MUST keep archive intact
    const sharedMath = mkRun('math-10am', 'math', '2026-06-01T10:00:00.000Z', 10, 80);
    const brandNewZh = mkRun('zh-3pm', 'chinese', '2026-06-01T15:00:00.000Z', 20, 100);
    const localArchSameDay: PlayerState = {
      ...createInitialPlayerState('Mina'),
      runHistory: [sharedMath],
      archivedDailyLog: {
        '2026-06-01': {
          runs: 3,
          soloRuns: 3,
          assistedRuns: 0,
          accuracySum: 240,
          accuracyCount: 3,
          tokensEarned: 30,
          bySubject: { english: 3 },
        },
      },
    };
    const incomingNewSameDay: PlayerState = {
      ...createInitialPlayerState('Mina'),
      runHistory: [brandNewZh, sharedMath],
    };

    const { merged: mergedSameDay } = mergePlayerStates(localArchSameDay, incomingNewSameDay);
    const archJun1 = mergedSameDay.archivedDailyLog?.['2026-06-01'];
    expect(archJun1?.runs).toBe(3);
    expect(archJun1?.tokensEarned).toBe(30);
    expect(archJun1?.bySubject?.english).toBe(3);
    const effSameDay = buildEffectiveDailyLog(mergedSameDay).get('2026-06-01');
    expect(effSameDay?.runs).toBe(5);
    expect(effSameDay?.tokensEarned).toBe(60);

    // Scenario 3: Same-day compact sync (40 live math + 13 archived = 8 english + 5 folded math) merged with local (45 live math + 2 brand-new evening chinese + 3 archived english)
    const math45 = Array.from({ length: 45 }, (_, i) =>
      mkRun(
        `m-${44 - i}`,
        'math',
        new Date(Date.UTC(2026, 6, 15, 12, 44 - i, 0)).toISOString(),
        10,
        80,
      ),
    );
    const incomingCompactSameDay: PlayerState = {
      ...createInitialPlayerState('Mina'),
      runHistory: math45.slice(0, 40), // 12:44 down to 12:05
      archivedDailyLog: {
        '2026-07-15': {
          runs: 13,
          soloRuns: 13,
          assistedRuns: 0,
          accuracySum: 1040,
          accuracyCount: 13,
          tokensEarned: 90, // 8 english (40) + 5 folded math (50)
          bySubject: { english: 8, math: 5 },
        },
      },
    };
    const localFullPlusEvening: PlayerState = {
      ...createInitialPlayerState('Mina'),
      runHistory: [
        mkRun('zh-eve-2', 'chinese', '2026-07-15T19:02:00.000Z', 25, 100),
        mkRun('zh-eve-1', 'chinese', '2026-07-15T19:01:00.000Z', 25, 100),
        ...math45,
      ],
      archivedDailyLog: {
        '2026-07-15': {
          runs: 3,
          soloRuns: 3,
          assistedRuns: 0,
          accuracySum: 240,
          accuracyCount: 3,
          tokensEarned: 15,
          bySubject: { english: 3 },
        },
      },
    };

    const { merged: mergedMixed } = mergePlayerStates(localFullPlusEvening, incomingCompactSameDay);
    const archJul15 = mergedMixed.archivedDailyLog?.['2026-07-15'];
    expect(archJul15?.runs).toBe(8);
    expect(archJul15?.tokensEarned).toBe(40);
    expect(archJul15?.bySubject).toEqual({ english: 8 });
  });
});
