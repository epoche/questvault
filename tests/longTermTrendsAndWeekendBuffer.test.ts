import { describe, expect, it } from 'vitest';
import { createInitialPlayerState } from '../src/core/economy';
import {
  appendRunsWithArchive,
  buildEffectiveDailyLog,
  foldDelayedReviewsIntoArchivedLog,
  foldExternalCourseIntoArchivedLog,
  foldRunsIntoArchivedLog,
  MAX_DAILY_LEARNING_LOG_DAYS,
  sanitizeArchivedDailyLog,
} from '../src/core/dailyLedger';
import {
  completeDelayedRecallReview,
  completeExternalLessonCheckIn,
  deleteExternalCourseTrack,
  removeLessonFromCourseTrack,
  reviewExternalLessonByParent,
  upsertExternalCourseTrack,
} from '../src/core/externalCourses';
import {
  computeFlexibleLearningTrend,
  parseLocalDateKey,
  resolveTrendDateRange,
} from '../src/core/learningTrends';
import {
  exportPlayerStateJson,
  importPlayerStateJson,
  MAX_RUN_HISTORY,
} from '../src/core/repository';
import { generateSmartWeeklySchedule } from '../src/core/scheduleGenerator';
import { buildCompactSyncState, decodeSyncCode, encodeSyncCode } from '../src/core/syncCode';
import type { ExternalCourseTrack, RunSummary, WeeklySchedule } from '../src/core/types';
import {
  computeTodayMissions,
  getRolloverProvenanceForItem,
  saveWeeklySchedule,
  setScheduleRolloverPolicy,
  toggleDeferScheduleItemToWeekend,
} from '../src/core/weeklySchedule';

function makeRun(id: string, completedAt: string, overrides?: Partial<RunSummary>): RunSummary {
  return {
    id,
    subjectId: 'chinese',
    questSetId: `zh-${id}`,
    questSetTitle: `國語關卡 ${id}`,
    tokensEarned: 25,
    maxCombo: 4,
    accuracyPct: 90,
    completedAt,
    ...overrides,
  };
}

function makeCourse(id: string): ExternalCourseTrack {
  return {
    id,
    platformName: 'OneStudy+',
    subjectId: 'chinese',
    gradeLevel: 'g4-1',
    title: '南一小四上國語',
    lessonsPerWeek: 2,
    createdAt: '2026-06-01T08:00:00Z',
    updatedAt: '2026-06-01T08:00:00Z',
    lessons: [
      { id: 'l1', title: 'L01 走進大自然' },
      { id: 'l2', title: 'L02 星空下的願望' },
      { id: 'l3', title: 'L03 台灣好味道' },
    ],
  };
}

describe('2-Year Daily Learning Ledger & Zero Double-Counting', () => {
  it('auto-archives evicted runs past MAX_RUN_HISTORY without double-counting live runs', () => {
    const baseRuns: RunSummary[] = [];
    for (let i = 0; i < MAX_RUN_HISTORY + 5; i += 1) {
      const dayOffset = Math.floor(i / 2);
      const dt = new Date(2026, 0, 1 + dayOffset, 12, 0, 0);
      baseRuns.push(
        makeRun(`r-${i}`, dt.toISOString(), {
          subjectId: i % 3 === 0 ? 'chinese' : i % 3 === 1 ? 'math' : 'english',
          accuracyPct: 80 + (i % 20),
          assisted: i % 5 === 0,
        }),
      );
    }
    baseRuns.reverse();

    const { runHistory, archivedDailyLog } = appendRunsWithArchive(
      { runHistory: [], archivedDailyLog: undefined },
      baseRuns,
      MAX_RUN_HISTORY,
    );

    expect(runHistory.length).toBe(MAX_RUN_HISTORY);
    expect(archivedDailyLog).toBeDefined();

    // Verify effective daily log sums EXACTLY MAX_RUN_HISTORY + 5 runs (zero loss, zero double-count)
    const state = {
      ...createInitialPlayerState('Chloe'),
      runHistory,
      archivedDailyLog,
    };
    const effective = buildEffectiveDailyLog(state);
    const totalRuns = Array.from(effective.values()).reduce((sum, e) => sum + e.runs, 0);
    expect(totalRuns).toBe(MAX_RUN_HISTORY + 5);

    // Importing JSON with > MAX_RUN_HISTORY runs must archive overflow (audit #2)
    const rawOverflow = {
      ...createInitialPlayerState('Chloe'),
      runHistory: baseRuns,
    };
    const importedOverflow = importPlayerStateJson(JSON.stringify(rawOverflow));
    expect(importedOverflow.ok).toBe(true);
    if (importedOverflow.ok) {
      expect(importedOverflow.state.runHistory.length).toBe(MAX_RUN_HISTORY);
      const effImport = buildEffectiveDailyLog(importedOverflow.state);
      const totalImported = Array.from(effImport.values()).reduce((sum, e) => sum + e.runs, 0);
      expect(totalImported).toBe(MAX_RUN_HISTORY + 5);
    }
  });

  it('preserves completed OneStudy+ lessons and delayed reviews in archivedDailyLog when deleting a course or lesson', () => {
    let state = createInitialPlayerState('Chloe');
    state = upsertExternalCourseTrack(state, makeCourse('os-zh-g4'));

    const checked = completeExternalLessonCheckIn(state, {
      courseId: 'os-zh-g4',
      lessonId: 'l1',
      selfRating: 'got-it',
      teachBackNote: '我用自己的話說完了第一課大意',
      quizScore: 95,
      now: new Date(2026, 9, 10, 12, 0, 0),
    });
    state = reviewExternalLessonByParent(checked.state, {
      courseId: 'os-zh-g4',
      lessonId: 'l1',
      decision: 'verified-mastered',
      now: new Date(2026, 9, 10, 14, 0, 0),
    }).state;

    // Complete delayed review on 2026-10-13
    const drId = state.delayedReviews?.[0]?.id;
    expect(drId).toBeTruthy();
    const afterDr = completeDelayedRecallReview(state, {
      reviewId: drId!,
      recallNote: '完整回想出來了',
      flashcardScorePct: 100,
      now: new Date(2026, 9, 13, 12, 0, 0),
    });
    state = afterDr.state;

    // Also complete l2 then remove just l2
    const checked2 = completeExternalLessonCheckIn(state, {
      courseId: 'os-zh-g4',
      lessonId: 'l2',
      selfRating: 'fuzzy',
      teachBackNote: '第二課講觀星方法',
      now: new Date(2026, 9, 15, 12, 0, 0),
    });
    state = removeLessonFromCourseTrack(checked2.state, 'os-zh-g4', 'l2', '2026-10-16T12:00:00Z');

    // Now delete the whole course
    state = deleteExternalCourseTrack(state, 'os-zh-g4');
    expect(state.externalCourses).toBeUndefined();

    // Effective log must STILL contain both l1 and l2 plus the delayed review!
    const trend = computeFlexibleLearningTrend(state, {
      scope: 'onestudy',
      preset: 'custom',
      customStartDate: '2026-10-01',
      customEndDate: '2026-10-31',
      now: new Date(2026, 10, 1, 12, 0, 0),
    });
    expect(trend.totalExtLessons).toBe(2);
    expect(trend.extVerifiedCount).toBe(1);
    expect(trend.extDelayedDoneCount).toBe(1);
    expect(trend.extBySubject.chinese).toBe(2);
  });

  it('prunes archivedDailyLog beyond 730 days, rejects impossible dates, and enforces cross-counter clamps', () => {
    const raw: Record<string, unknown> = {
      'bad-key': { runs: 10 },
      '2026-02-31': { runs: 10 }, // impossible calendar date
      '9999-99-99': { runs: 10 }, // future garbage key
      '2026-11-02': {
        runs: 0,
        accuracyCount: 500,
        accuracySum: 50000,
        tokensEarned: 1,
      },
      '2026-11-01': {
        runs: 5,
        soloRuns: 4,
        assistedRuns: 5, // must be clamped to runs - soloRuns = 1
        accuracySum: 450,
        accuracyCount: 99, // must be clamped to <= runs (5)
        tokensEarned: 120,
        bySubject: { chinese: 3, invalidSubj: 99 },
        extLessonsDone: 2,
        extVerified: 99, // clamped to <= extLessonsDone
        extQuizScoreCount: 99, // clamped to <= extLessonsDone + extDelayedDone (2)
        extQuizScoreSum: 9999,
        extBySubject: { science: 2, hacked: 10 },
      },
    };
    const cleaned = sanitizeArchivedDailyLog(raw);
    expect(cleaned).toBeDefined();
    expect(cleaned?.['bad-key']).toBeUndefined();
    expect(cleaned?.['2026-02-31']).toBeUndefined();
    expect(cleaned?.['9999-99-99']).toBeUndefined();
    expect(cleaned?.['2026-11-02']?.accuracyCount).toBe(0);
    expect(cleaned?.['2026-11-01']?.runs).toBe(5);
    expect(cleaned?.['2026-11-01']?.soloRuns).toBe(4);
    expect(cleaned?.['2026-11-01']?.assistedRuns).toBe(1);
    expect(cleaned?.['2026-11-01']?.accuracyCount).toBe(5);
    expect(cleaned?.['2026-11-01']?.extVerified).toBe(2);
    expect(cleaned?.['2026-11-01']?.extQuizScoreCount).toBe(2);
    expect(cleaned?.['2026-11-01']?.bySubject?.chinese).toBe(3);
    expect((cleaned?.['2026-11-01']?.bySubject as Record<string, number>)?.invalidSubj).toBeUndefined();
    expect(cleaned?.['2026-11-01']?.extBySubject?.science).toBe(2);

    // 750 days folded -> strictly capped at MAX_DAILY_LEARNING_LOG_DAYS (730)
    const manyRuns: RunSummary[] = [];
    for (let i = 0; i < 750; i += 1) {
      const dt = new Date(2025, 0, 1 + i, 12, 0, 0);
      manyRuns.push(makeRun(`d-${i}`, dt.toISOString()));
    }
    const folded = foldRunsIntoArchivedLog(undefined, manyRuns);
    expect(Object.keys(folded ?? {}).length).toBe(MAX_DAILY_LEARNING_LOG_DAYS);
  });

  it('survives JSON backup export/import AND compact QV1 sync code without losing older runs', async () => {
    let state = createInitialPlayerState('Chloe');
    const runs: RunSummary[] = [];
    for (let i = 0; i < 65; i += 1) {
      const dt = new Date(2026, 6, 1 + i, 12, 0, 0);
      runs.push(makeRun(`sync-${i}`, dt.toISOString()));
    }
    runs.reverse();
    state = { ...state, runHistory: runs };

    // JSON round-trip
    const json = exportPlayerStateJson(state);
    const imported = importPlayerStateJson(json);
    expect(imported.ok).toBe(true);
    if (imported.ok) {
      expect(imported.state.runHistory.length).toBe(65);
    }

    // QV1 compact sync trims runHistory to 40, folding remaining 25 into archivedDailyLog!
    const compact = buildCompactSyncState(state);
    const code = await encodeSyncCode(compact);
    const decoded = await decodeSyncCode(code);
    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.state.runHistory.length).toBe(40);
      const effective = buildEffectiveDailyLog(decoded.state);
      const totalRuns = Array.from(effective.values()).reduce((sum, e) => sum + e.runs, 0);
      expect(totalRuns).toBe(65);
    }
  });
});

describe('Flexible Multi-Range & 3-Scope Trend Engine', () => {
  it('auto-buckets 14d by day, 60d/90d by week, 180d by month, and handles reversed/clamped custom ranges', () => {
    const now = new Date(2026, 11, 28, 12, 0, 0); // 2026-12-28
    let state = createInitialPlayerState('Chloe');
    state = upsertExternalCourseTrack(state, makeCourse('os-zh'));

    const runs: RunSummary[] = [
      makeRun('m1', new Date(2026, 7, 15, 12, 0, 0).toISOString(), { subjectId: 'math', accuracyPct: 80 }),
      makeRun('m2', new Date(2026, 10, 10, 12, 0, 0).toISOString(), { subjectId: 'chinese', accuracyPct: 90 }),
      makeRun('m3', new Date(2026, 11, 25, 12, 0, 0).toISOString(), { subjectId: 'english', accuracyPct: 100 }),
      makeRun('m4', new Date(2026, 11, 26, 12, 0, 0).toISOString(), { subjectId: 'chinese', accuracyPct: 92, assisted: true }),
    ];
    state = { ...state, runHistory: runs };
    state = completeExternalLessonCheckIn(state, {
      courseId: 'os-zh',
      lessonId: 'l1',
      selfRating: 'got-it',
      teachBackNote: '完成第一課',
      quizScore: 88,
      now: new Date(2026, 10, 12, 12, 0, 0),
    }).state;
    state = completeExternalLessonCheckIn(state, {
      courseId: 'os-zh',
      lessonId: 'l2',
      selfRating: 'fuzzy',
      teachBackNote: '完成第二課',
      now: new Date(2026, 11, 27, 12, 0, 0),
    }).state;

    const t14 = computeFlexibleLearningTrend(state, { scope: 'combined', preset: '14d', now });
    expect(t14.granularity).toBe('day');
    expect(t14.totalDays).toBe(14);
    expect(t14.totalQuestRuns).toBe(2);
    expect(t14.soloQuestRuns).toBe(1);
    expect(t14.assistedQuestRuns).toBe(1);
    expect(t14.totalExtLessons).toBe(1);
    expect(t14.buckets.length).toBe(14);

    // 2 months (60d) -> weekly buckets
    const t60 = computeFlexibleLearningTrend(state, { scope: 'onestudy', preset: '60d', now });
    expect(t60.granularity).toBe('week');
    expect(t60.totalDays).toBe(60);
    expect(t60.totalExtLessons).toBe(2);
    expect(t60.extAvgQuizScorePct).toBe(88);

    // Half year (180d) -> monthly buckets
    const t180 = computeFlexibleLearningTrend(state, { scope: 'questvault', preset: '180d', now });
    expect(t180.granularity).toBe('month');
    expect(t180.totalQuestRuns).toBe(4);
    expect(t180.questAvgAccuracyPct).toBe(91); // (80+90+100+92)/4 = 90.5 -> 91

    // All-time starts from earliest record (2026-08-15)
    const tAll = computeFlexibleLearningTrend(state, { scope: 'combined', preset: 'all', now });
    expect(tAll.startDate).toBe('2026-08-15');
    expect(tAll.endDate).toBe('2026-12-28');
    expect(tAll.totalQuestRuns).toBe(4);
    expect(tAll.totalExtLessons).toBe(2);

    // Reversed custom dates are swapped cleanly
    const tCustom = computeFlexibleLearningTrend(state, {
      scope: 'onestudy',
      preset: 'custom',
      customStartDate: '2026-11-30',
      customEndDate: '2026-11-01',
      now,
    });
    expect(tCustom.startDate).toBe('2026-11-01');
    expect(tCustom.endDate).toBe('2026-11-30');
    expect(tCustom.totalExtLessons).toBe(1);

    // Custom range > 730 days is clamped to MAX_DAILY_LEARNING_LOG_DAYS
    const clamped = resolveTrendDateRange('custom', {
      customStartDate: '2020-01-01',
      customEndDate: '2026-12-28',
      earliestRecordDate: null,
      now,
    });
    expect(parseLocalDateKey(clamped.startDate)).not.toBeNull();
    const days =
      Math.round(
        (clamped.endObj.getTime() - clamped.startObj.getTime()) / (24 * 60 * 60 * 1000),
      ) + 1;
    expect(days).toBe(MAX_DAILY_LEARNING_LOG_DAYS);
  });

  it('folds delayed reviews and external courses cleanly via helper functions', () => {
    const course = makeCourse('c-fold');
    course.lessons[0].completedAt = '2026-09-01T12:00:00Z';
    course.lessons[0].reviewStatus = 'verified-mastered';
    const log1 = foldExternalCourseIntoArchivedLog(undefined, course);
    const log2 = foldDelayedReviewsIntoArchivedLog(log1, [
      {
        id: 'dr-1',
        mode: 'blind-recall',
        questSetId: 'dr:dr-1',
        subjectId: 'chinese',
        title: 'Recall',
        sourceCourseId: 'c-fold',
        sourceCourseTitle: '國語',
        sourceLessonId: 'l1',
        sourceLessonTitle: 'L01',
        dueDate: '2026-09-04',
        createdAt: '2026-09-01T12:00:00Z',
        completedAt: '2026-09-04T12:00:00Z',
        flashcardScorePct: 90,
      },
    ]);
    expect(log2?.['2026-09-01']?.extLessonsDone).toBe(1);
    expect(log2?.['2026-09-01']?.extVerified).toBe(1);
    expect(log2?.['2026-09-04']?.extDelayedDone).toBe(1);
    expect(log2?.['2026-09-04']?.extQuizScoreSum).toBe(90);
  });
});

describe('Explicit Rollover Provenance Badges & Configurable Weekend Buffer', () => {
  function makeWeekSchedule(
    weekKey: string,
    rolloverPolicy?: 'next-day' | 'weekend-buffer',
  ): WeeklySchedule {
    return {
      weekKey,
      pace: 'steady',
      ...(rolloverPolicy ? { rolloverPolicy } : {}),
      createdAt: '2026-12-28T08:00:00Z',
      updatedAt: '2026-12-28T08:00:00Z',
      items: [
        {
          id: 'mon-1',
          questSetId: 't3-en-1',
          subjectId: 'english',
          title: 'Monday Vocabulary',
          dayIndex: 1,
          source: 'parent',
        },
        {
          id: 'tue-1',
          questSetId: 'math-t3-u1',
          subjectId: 'math',
          title: 'Tuesday Fractions',
          dayIndex: 2,
          source: 'parent',
        },
        {
          id: 'wed-1',
          questSetId: 't3-zh-1',
          subjectId: 'chinese',
          title: 'Wednesday Reading',
          dayIndex: 3,
          source: 'parent',
        },
        {
          id: 'prev-1',
          questSetId: 't3-en-2',
          subjectId: 'english',
          title: 'Carried Over Unit',
          dayIndex: 3,
          originalDayIndex: 4,
          carriedFromWeekKey: '2026-W52',
          source: 'carryover',
        },
      ],
    };
  }

  it('labels rolled-over items explicitly under next-day policy and supports 1-click defer to weekend buffer', () => {
    const wednesday = new Date(2026, 11, 30, 12, 0, 0); // Wed 2026-W53
    const saturday = new Date(2027, 0, 2, 12, 0, 0); // Sat 2026-W53

    let state = createInitialPlayerState('Chloe');
    state = setScheduleRolloverPolicy(state, 'next-day');
    state = saveWeeklySchedule(state, makeWeekSchedule('2026-W53', 'next-day'));

    // On Wednesday, Mon & Tue unfinished items roll into today with explicit provenance badges
    const wedSnap = computeTodayMissions(state, wednesday);
    expect(wedSnap.rolloverPolicy).toBe('next-day');
    expect(wedSnap.carryoverCount).toBe(2);
    expect(wedSnap.weekendBufferCount).toBe(0);

    const monMission = wedSnap.missions.find((m) => m.item.id === 'mon-1');
    const tueMission = wedSnap.missions.find((m) => m.item.id === 'tue-1');
    const prevMission = wedSnap.missions.find((m) => m.item.id === 'prev-1');
    expect(monMission?.rolloverReason).toBe('weekday-rollover');
    expect(monMission?.rolloverBadgeZh).toContain('原訂週一');
    expect(tueMission?.rolloverBadgeZh).toContain('原訂週二');
    expect(prevMission?.rolloverReason).toBe('prior-week');
    expect(prevMission?.rolloverBadgeZh).toContain('上週順延');
    expect(prevMission?.rolloverBadgeZh).toContain('W52');

    // Now parent clicks "🌴 移至週末" on Tuesday's task
    state = toggleDeferScheduleItemToWeekend(state, '2026-W53', 'tue-1');
    const wedAfterDefer = computeTodayMissions(state, wednesday);
    expect(wedAfterDefer.missions.some((m) => m.item.id === 'tue-1')).toBe(false);
    expect(wedAfterDefer.weekendBufferCount).toBe(1);

    // On Saturday, Tuesday's deferred task + other unfinished weekday items appear in Weekend Buffer!
    const satSnap = computeTodayMissions(state, saturday);
    expect(satSnap.isWeekend).toBe(true);
    const satTue = satSnap.missions.find((m) => m.item.id === 'tue-1');
    expect(satTue).toBeDefined();
    expect(satTue?.rolloverReason).toBe('weekend-buffer');
    expect(satTue?.rolloverBadgeZh).toContain('週末緩衝');
    expect(satTue?.rolloverBadgeZh).toContain('週二');
  });

  it('routes unfinished weekday items directly to Sat-Sun Weekend Buffer under weekend-buffer policy without piling onto next weekday', () => {
    const wednesday = new Date(2026, 11, 30, 12, 0, 0); // Wed 2026-W53
    const sunday = new Date(2027, 0, 3, 12, 0, 0); // Sun 2026-W53

    let state = createInitialPlayerState('Chloe');
    state = setScheduleRolloverPolicy(state, 'weekend-buffer');
    state = saveWeeklySchedule(state, makeWeekSchedule('2026-W53', 'weekend-buffer'));

    // On Wednesday, Mon & Tue unfinished items do NOT crowd Wednesday; they sit in weekendBufferCount!
    const wedSnap = computeTodayMissions(state, wednesday);
    expect(wedSnap.rolloverPolicy).toBe('weekend-buffer');
    expect(wedSnap.carryoverCount).toBe(0);
    expect(wedSnap.weekendBufferCount).toBe(2);
    expect(wedSnap.missions.map((m) => m.item.id)).toEqual(['wed-1', 'prev-1']);

    // On Sunday, all unfinished weekday tasks surface together with explicit weekend-buffer labels
    const sunSnap = computeTodayMissions(state, sunday);
    expect(sunSnap.isWeekend).toBe(true);
    expect(sunSnap.missions.some((m) => m.item.id === 'mon-1')).toBe(true);
    expect(sunSnap.missions.some((m) => m.item.id === 'tue-1')).toBe(true);
    const monSun = sunSnap.missions.find((m) => m.item.id === 'mon-1');
    expect(monSun?.rolloverReason).toBe('weekend-buffer');
    expect(monSun?.rolloverBadgeZh).toContain('週末緩衝');
    expect(monSun?.rolloverBadgeZh).toContain('週一');
  });

  it('stamps originalDayIndex and carriedFromWeekKey when generating next week schedule from unfinished items', () => {
    const now = new Date(2026, 11, 30, 12, 0, 0); // 2026-W53
    let state = createInitialPlayerState('Chloe');
    state = setScheduleRolloverPolicy(state, 'weekend-buffer');
    state = saveWeeklySchedule(state, {
      weekKey: '2026-W53',
      pace: 'steady',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      items: [
        {
          id: 'thu-unfinished',
          questSetId: 't3-en-1',
          subjectId: 'english',
          title: 'Unfinished Thursday Quest',
          dayIndex: 4,
          source: 'parent',
        },
      ],
    });

    const generated = generateSmartWeeklySchedule(state, {
      targetWeekKey: '2027-W01',
      pace: 'steady',
      includeCarryoverAndWeaknesses: true,
      now,
    });

    expect(generated.rolloverPolicy).toBe('weekend-buffer');
    const carried = generated.items.find((it) => it.questSetId === 't3-en-1');
    expect(carried).toBeDefined();
    expect(carried?.source).toBe('carryover');
    expect(carried?.originalDayIndex).toBe(4);
    expect(carried?.carriedFromWeekKey).toBe('2026-W53');

    const prov = getRolloverProvenanceForItem(carried!, {
      isWeekend: false,
      effectiveDay: 1,
      done: false,
    });
    expect(prov.rolloverReason).toBe('prior-week');
    expect(prov.rolloverBadgeZh).toContain('W53');
    expect(prov.rolloverBadgeZh).toContain('週四');

    // Audit #3: switching rolloverPolicy updates BOTH current week and next week schedules
    state = saveWeeklySchedule(state, generated);
    state = setScheduleRolloverPolicy(state, 'next-day', now);
    expect(state.weeklySchedules?.['2026-W53']?.rolloverPolicy).toBe('next-day');
    expect(state.weeklySchedules?.['2027-W01']?.rolloverPolicy).toBe('next-day');

    // Audit #6: toggleDeferScheduleItemToWeekend refuses items completed in runHistory and cleans up originalDayIndex on restore
    const withLiveRun = {
      ...state,
      runHistory: [
        makeRun('live-done', now.toISOString(), {
          questSetId: 't3-en-1',
          subjectId: 'english',
        }),
      ],
    };
    const afterAttempt = toggleDeferScheduleItemToWeekend(
      withLiveRun,
      '2026-W53',
      'thu-unfinished',
      now.toISOString(),
    );
    expect(
      afterAttempt.weeklySchedules?.['2026-W53']?.items.find((i) => i.id === 'thu-unfinished')
        ?.deferredToWeekend,
    ).toBeUndefined();

    // Deferring then un-deferring an unfinished non-carryover item clears originalDayIndex
    const deferred = toggleDeferScheduleItemToWeekend(
      state,
      '2026-W53',
      'thu-unfinished',
      now.toISOString(),
    );
    expect(
      deferred.weeklySchedules?.['2026-W53']?.items.find((i) => i.id === 'thu-unfinished')
        ?.originalDayIndex,
    ).toBe(4);
    const restored = toggleDeferScheduleItemToWeekend(
      deferred,
      '2026-W53',
      'thu-unfinished',
      now.toISOString(),
    );
    expect(
      restored.weeklySchedules?.['2026-W53']?.items.find((i) => i.id === 'thu-unfinished')
        ?.originalDayIndex,
    ).toBeUndefined();
  });
});
