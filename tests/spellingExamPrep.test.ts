import { describe, expect, it } from 'vitest';
import {
  classifyEnglishVoices,
  pickNextPronouncerVoice,
  SYNTHETIC_PRONOUNCER_PERSONAS,
  type VoiceLike,
} from '../src/core/audio';
import { createInitialPlayerState, saveCustomSpellingSet } from '../src/core/economy';
import { resolveQuestLaunchAction } from '../src/core/focusPlanner';
import { getIsoWeekKey } from '../src/core/playerHelpers';
import { exportPlayerStateJson, importPlayerStateJson } from '../src/core/repository';
import {
  buildDefaultTodayAutoMissions,
  generateSmartWeeklySchedule,
} from '../src/core/scheduleGenerator';
import { mergePlayerStates } from '../src/core/stateMerge';
import type { CustomSpellingSetRecord, PlayerState, SpellingExamPlan } from '../src/core/types';
import {
  buildWeeklySummaryReport,
  formatWeeklyReportHtmlEmail,
  formatWeeklyReportPlainText,
} from '../src/core/weeklyReport';
import { markScheduledQuestCompleted } from '../src/core/weeklySchedule';
import {
  buildDailyExamPrepBatch,
  buildMockBeeBatch,
  buildPronouncerQueue,
  buildUnenrichedWordsAiPrompt,
  buildWeeklyReportSpellingExamSummary,
  claimSpellingExamMilestone,
  computeSpellingExamSnapshot,
  resolveExamTargetItems,
} from '../src/subjects/english/spellingExamEngine';
import { getSpellingItemLookup } from '../src/subjects/english/spellingSets';
import {
  addDaysToSpellingDateKey,
  appendSpellingMockBeeResult,
  applySpellingWordOutcomes,
  clearSpellingExamPlan,
  computeNextSpellingReviewDate,
  isSpellingWordDueForReview,
  makeSpellingExamPrepQuestId,
  recordSpellingDiagnosticSessionFromItems,
  setSpellingExamPlan,
  setSpellingWordFlag,
  SPELLING_EXAM_DAILY_BONUS,
  SPELLING_EXAM_MILESTONE_REWARDS,
  updateSpellingExamDailyProgress,
  updateSpellingPronouncerVoicePref,
} from '../src/subjects/english/spellingStateHelpers';
import {
  customSpellingRecordToSet,
  MAX_COMPETITION_SPELLING_WORDS,
  MAX_WEEKLY_SPELLING_WORDS,
  parseCustomSpellingList,
} from '../src/subjects/english/spellingTypes';

function makePlan(overrides: Partial<SpellingExamPlan> = {}): SpellingExamPlan {
  return {
    title: 'Spring School Spelling Bee',
    examDate: '2026-04-20',
    planStartDate: '2026-03-20',
    scopeMode: 'one-bee',
    builtInLevels: ['one-bee'],
    taperBufferDays: 5,
    studyDaysPerWeek: 5,
    dailyWordCap: 15,
    autoScheduleInMissions: true,
    ...overrides,
  };
}

function makeCompetitionListRecord(id: string, words: string[]): CustomSpellingSetRecord {
  const lookup = getSpellingItemLookup();
  const parsed = parseCustomSpellingList(
    'School Official Bee List',
    words.join('\n'),
    lookup,
    '2026-04-01T10:00:00.000Z',
    { kind: 'competition' },
  );
  if (!parsed.ok) throw new Error(parsed.error);
  return {
    ...parsed.record,
    id,
  };
}

describe('Spelling Bee Exam Countdown — Exam-Aware SRS', () => {
  it('uses [1, 3, 7, 14] intervals for normal words and [1, 2, 5, 10] for chronic trouble words', () => {
    const today = '2026-03-01';
    const farExam = '2026-06-01';

    expect(
      computeNextSpellingReviewDate({ srsLevel: 1, missedCount: 0, todayKey: today, examDate: farExam }),
    ).toBe('2026-03-02');
    expect(
      computeNextSpellingReviewDate({ srsLevel: 2, missedCount: 0, todayKey: today, examDate: farExam }),
    ).toBe('2026-03-04');
    expect(
      computeNextSpellingReviewDate({ srsLevel: 3, missedCount: 0, todayKey: today, examDate: farExam }),
    ).toBe('2026-03-08');
    expect(
      computeNextSpellingReviewDate({ srsLevel: 4, missedCount: 0, todayKey: today, examDate: farExam }),
    ).toBe('2026-03-15');

    // Chronic trouble word (missedCount >= 2) gets tighter schedule
    expect(
      computeNextSpellingReviewDate({ srsLevel: 2, missedCount: 2, todayKey: today, examDate: farExam }),
    ).toBe('2026-03-03');
    expect(
      computeNextSpellingReviewDate({ srsLevel: 3, missedCount: 2, todayKey: today, examDate: farExam }),
    ).toBe('2026-03-06');
    expect(
      computeNextSpellingReviewDate({ srsLevel: 4, missedCount: 3, todayKey: today, examDate: farExam }),
    ).toBe('2026-03-11');
  });

  it('compresses SRS intervals within 14d and 7d of examDate and NEVER schedules past examDate', () => {
    // 10 days before exam -> compressed to floor(10 * 0.6) = 6 days -> Apr 16
    const d10 = computeNextSpellingReviewDate({
      srsLevel: 4,
      missedCount: 0,
      todayKey: '2026-04-10',
      examDate: '2026-04-20',
    });
    expect(d10).toBe('2026-04-16');

    // 4 days before exam -> compressed to floor(4 / 2) = 2 days -> Apr 18
    const d4 = computeNextSpellingReviewDate({
      srsLevel: 4,
      missedCount: 0,
      todayKey: '2026-04-16',
      examDate: '2026-04-20',
    });
    expect(d4 <= '2026-04-19').toBe(true);
    expect(d4).toBe('2026-04-18');

    // 1 day before exam -> capped at examDate
    const d1 = computeNextSpellingReviewDate({
      srsLevel: 3,
      missedCount: 0,
      todayKey: '2026-04-19',
      examDate: '2026-04-20',
    });
    expect(d1).toBe('2026-04-20');
  });

  it('pulls previously missed or low-streak words back into review inside the final 5-day taper window', () => {
    let player = createInitialPlayerState('Chloe');
    player = setSpellingExamPlan(player, makePlan({ examDate: '2026-04-20' }));

    player = {
      ...player,
      spellingVerifiedWords: {
        necessary: {
          attempts: 3,
          verified: true,
          consecutiveCorrect: 2,
          lastTestedAt: '2026-04-10T10:00:00.000Z',
          missedCount: 1,
          srsLevel: 2,
          nextReviewDate: '2026-04-25',
        },
        rhythm: {
          attempts: 4,
          verified: true,
          consecutiveCorrect: 4,
          lastTestedAt: '2026-04-10T10:00:00.000Z',
          missedCount: 0,
          srsLevel: 3,
          nextReviewDate: '2026-04-25',
        },
      },
    };

    expect(isSpellingWordDueForReview('necessary', player, '2026-04-10', '2026-04-20')).toBe(false);
    expect(isSpellingWordDueForReview('necessary', player, '2026-04-17', '2026-04-20')).toBe(true);
    expect(isSpellingWordDueForReview('rhythm', player, '2026-04-17', '2026-04-20')).toBe(false);
  });

  it('prevents same-day cramming from inflating srsLevel beyond 1 when a word is not due', () => {
    let player = createInitialPlayerState('Chloe');
    player = setSpellingExamPlan(player, makePlan({ examDate: '2026-05-20' }));
    const res1 = applySpellingWordOutcomes(
      player,
      [{ word: 'necessary', firstTryCorrect: true }],
      'daily-prep',
      '2026-04-01T10:00:00.000Z',
      { todayKey: '2026-04-01' },
    );
    expect(res1.state.spellingVerifiedWords?.necessary?.srsLevel).toBe(1);
    expect(res1.state.spellingVerifiedWords?.necessary?.nextReviewDate).toBe('2026-04-02');

    // Repeating same word on the same day should NOT jump srsLevel to 2
    const res2 = applySpellingWordOutcomes(
      res1.state,
      [{ word: 'necessary', firstTryCorrect: true }],
      'daily-prep',
      '2026-04-01T15:00:00.000Z',
      { todayKey: '2026-04-01' },
    );
    expect(res2.state.spellingVerifiedWords?.necessary?.srsLevel).toBe(1);

    // Repeating on due date (2026-04-02) advances srsLevel to 2 and increments oralVerifiedCount
    const res3 = applySpellingWordOutcomes(
      res2.state,
      [{ word: 'necessary', firstTryCorrect: true }],
      'oral-pronouncer',
      '2026-04-02T10:00:00.000Z',
      { todayKey: '2026-04-02', isOralOrStage: true },
    );
    expect(res3.state.spellingVerifiedWords?.necessary?.srsLevel).toBe(2);
    expect(res3.state.spellingVerifiedWords?.necessary?.oralVerifiedCount).toBe(1);
  });

  it('tracks missedCount & resets srsLevel=0 on wrong answer', () => {
    const player = createInitialPlayerState('Chloe');
    const r1 = applySpellingWordOutcomes(
      player,
      [{ word: 'camouflage', firstTryCorrect: false }],
      'mock-stage',
      '2026-04-01T10:00:00.000Z',
      { todayKey: '2026-04-01' },
    );
    expect(r1.state.spellingVerifiedWords?.camouflage?.missedCount).toBe(1);
    expect(r1.state.spellingVerifiedWords?.camouflage?.srsLevel).toBe(0);
    expect(r1.state.spellingWordFlags?.camouflage).toBe('need-review');

    const r2 = applySpellingWordOutcomes(
      r1.state,
      [{ word: 'camouflage', firstTryCorrect: false }],
      'oral-pronouncer',
      '2026-04-02T10:00:00.000Z',
      { todayKey: '2026-04-02' },
    );
    expect(r2.state.spellingVerifiedWords?.camouflage?.missedCount).toBe(2);
    expect(r2.state.spellingVerifiedWords?.camouflage?.lastMissedAt).toBe('2026-04-02T10:00:00.000Z');
  });
});

describe('500-Word Competition List Parser & Enrichment', () => {
  it('supports up to 50 words in weekly mode and 500 words in competition mode with pipe enrichment and spoiler masking', () => {
    const lookup = getSpellingItemLookup();
    const rawPipe = [
      'necessary',
      'quasar | 類星體 | a very bright object far away | Scientists observed a bright ___ in deep space. | qua-sar',
      'fjord | 峽灣 | a narrow sea inlet | The boat crossed the icy fjord at dawn. | fjord',
      'necessary', // duplicate should collapse
    ].join('\n');

    const parsed = parseCustomSpellingList(
      'School Bee 2026',
      rawPipe,
      lookup,
      '2026-04-01T10:00:00.000Z',
      { kind: 'competition' },
    );
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.record.kind).toBe('competition');
    expect(parsed.record.words.length).toBe(3);
    expect(parsed.enrichedCount).toBe(1); // 'necessary' from built-in catalog
    expect(parsed.unenrichedWords).toEqual([]); // quasar & fjord have custom defs

    const playable = customSpellingRecordToSet(parsed.record, lookup);
    const quasar = playable.items.find((it) => it.word === 'quasar')!;
    expect(quasar.zhMeaning).toBe('類星體');
    expect(quasar.syllables).toBe('qua-sar');
    expect(quasar.contextSentence).toContain('___');
    expect(quasar.contextSentence.toLowerCase()).not.toContain('quasar');

    // Spoiler sentence containing target word 'fjord' without ___ is rejected & replaced with safe fallback
    const fjord = playable.items.find((it) => it.word === 'fjord')!;
    expect(fjord.contextSentence.toLowerCase()).not.toContain('fjord');

    // Verify weekly cap (50) vs competition cap (500)
    const sixtyUnique = Array.from({ length: 60 }, (_, i) => {
      const a = String.fromCharCode(97 + (i % 26));
      const b = String.fromCharCode(97 + (Math.floor(i / 26) % 26));
      return `word${a}${b}test`;
    });
    const weeklyRes = parseCustomSpellingList(
      'Weekly',
      sixtyUnique.join('\n'),
      lookup,
      '2026-04-01T10:00:00.000Z',
      { kind: 'weekly' },
    );
    expect(weeklyRes.ok).toBe(true);
    if (weeklyRes.ok) {
      expect(weeklyRes.record.words.length).toBe(MAX_WEEKLY_SPELLING_WORDS);
      expect(weeklyRes.truncatedCount).toBe(10);
    }

    const compRes = parseCustomSpellingList(
      'Comp',
      sixtyUnique.join('\n'),
      lookup,
      '2026-04-01T10:00:00.000Z',
      { kind: 'competition' },
    );
    expect(compRes.ok).toBe(true);
    if (compRes.ok) {
      expect(compRes.record.words.length).toBe(60);
      expect(compRes.truncatedCount).toBe(0);
      expect(MAX_COMPETITION_SPELLING_WORDS).toBe(500);
      expect(compRes.unenrichedWords.length).toBe(60);

      const aiPrompt = buildUnenrichedWordsAiPrompt(compRes.unenrichedWords.slice(0, 5));
      expect(aiPrompt).toContain('繁體中文');
      expect(aiPrompt).toContain('wordaatest');
    }
  });
});

describe('Spelling Exam Engine — Countdown, Pacing, Batches & Milestones', () => {
  it('resolves all 5 scope modes accurately and computes honest readiness', () => {
    let player = createInitialPlayerState('Chloe');
    const customRec = makeCompetitionListRecord('comp-school-1', [
      'necessary',
      'rhythm',
      'quasar',
      'fjord',
      'zephyr',
    ]);
    player = saveCustomSpellingSet(player, customRec);

    expect(resolveExamTargetItems(makePlan({ scopeMode: 'one-bee' }), player).length).toBe(160);
    expect(resolveExamTargetItems(makePlan({ scopeMode: 'one-two-bee' }), player).length).toBe(360);
    expect(resolveExamTargetItems(makePlan({ scopeMode: 'all-builtin' }), player).length).toBe(460);
    expect(
      resolveExamTargetItems(
        makePlan({ scopeMode: 'custom-list', customSetIds: ['comp-school-1'] }),
        player,
      ).length,
    ).toBe(5);

    // Combined deduplicates overlapping built-in words
    const combined = resolveExamTargetItems(
      makePlan({
        scopeMode: 'combined',
        builtInLevels: ['one-bee'],
        customSetIds: ['comp-school-1'],
      }),
      player,
    );
    expect(combined.length).toBeGreaterThanOrEqual(163);
    expect(combined.length).toBeLessThanOrEqual(165);

    // Honest readiness: self-known barely moves the needle vs verified
    let selfKnownOnly = setSpellingExamPlan(
      player,
      makePlan({ scopeMode: 'custom-list', customSetIds: ['comp-school-1'] }),
    );
    for (const w of ['necessary', 'rhythm', 'quasar', 'fjord', 'zephyr']) {
      selfKnownOnly = setSpellingWordFlag(selfKnownOnly, w, 'self-known');
    }
    const snapSelf = computeSpellingExamSnapshot(selfKnownOnly, '2026-04-01')!;
    expect(snapSelf.readinessPct).toBeLessThanOrEqual(20);
    expect(snapSelf.selfKnownCount).toBe(5);
    expect(snapSelf.verifiedCount).toBe(0);

    // Verified words push readiness toward 100%
    const verifiedAll = applySpellingWordOutcomes(
      selfKnownOnly,
      ['necessary', 'rhythm', 'quasar', 'fjord', 'zephyr'].map((w) => ({
        word: w,
        firstTryCorrect: true,
      })),
      'daily-prep',
      '2026-04-01T10:00:00.000Z',
      { todayKey: '2026-04-01' },
    ).state;
    const snapVer = computeSpellingExamSnapshot(verifiedAll, '2026-04-01')!;
    expect(snapVer.readinessPct).toBe(100);
    expect(snapVer.claimableMilestones).toEqual([25, 50, 75, 100]);
  });

  it('transitions cleanly across sweep, taper, exam-day, and post-exam phases', () => {
    const player = setSpellingExamPlan(
      createInitialPlayerState('Chloe'),
      makePlan({ examDate: '2026-04-20', planStartDate: '2026-03-20', taperBufferDays: 5 }),
    );
    expect(computeSpellingExamSnapshot(player, '2026-04-01')!.phase).toBe('sweep');
    expect(computeSpellingExamSnapshot(player, '2026-04-17')!.phase).toBe('taper');
    expect(computeSpellingExamSnapshot(player, '2026-04-20')!.phase).toBe('exam-day');
    expect(computeSpellingExamSnapshot(player, '2026-04-22')!.phase).toBe('post-exam');
  });

  it('prioritizes need-review -> due -> new -> self-known buckets in buildDailyExamPrepBatch and enforces one-time milestones', () => {
    let player = createInitialPlayerState('Chloe');
    const customRec = makeCompetitionListRecord('comp-small', [
      'alpha',
      'bravo',
      'charlie',
      'delta',
      'echo',
      'foxtrot',
    ]);
    player = saveCustomSpellingSet(player, customRec);
    player = setSpellingExamPlan(
      player,
      makePlan({
        scopeMode: 'custom-list',
        customSetIds: ['comp-small'],
        examDate: '2026-04-20',
        dailyWordCap: 6,
      }),
    );

    // alpha: need-review (missed twice), bravo: verified & due, charlie: self-known, delta/echo/foxtrot: unseen
    player = applySpellingWordOutcomes(
      player,
      [
        { word: 'alpha', firstTryCorrect: false },
        { word: 'alpha', firstTryCorrect: false },
        { word: 'bravo', firstTryCorrect: true },
      ],
      'daily-prep',
      '2026-03-25T10:00:00.000Z',
      { todayKey: '2026-03-25' },
    ).state;
    player = setSpellingWordFlag(player, 'charlie', 'self-known');

    const batch = buildDailyExamPrepBatch(player, '2026-04-01', 42);
    expect(batch.items.length).toBeGreaterThan(0);
    // Bucket A captures need-review ('alpha') BEFORE due ('bravo')
    expect(batch.reviewWordKeys[0]).toBe('alpha');
    expect(batch.reviewWordKeys).toContain('bravo');
    expect(batch.newWordKeys.some((k) => ['delta', 'echo', 'foxtrot'].includes(k))).toBe(true);

    // Mock Bee & Pronouncer queues work cleanly
    const mockBatch = buildMockBeeBatch(player, 4, 7, '2026-04-01');
    expect(mockBatch.length).toBe(4);
    const pronWeak = buildPronouncerQueue(player, 'weak-and-trouble', 10, '2026-04-01', 7);
    expect(pronWeak.some((it) => it.word === 'alpha')).toBe(true);

    // Claim 25% milestone once only (make 2/6 verified -> 33%)
    const progressed = applySpellingWordOutcomes(
      player,
      [
        { word: 'delta', firstTryCorrect: true },
        { word: 'echo', firstTryCorrect: true },
      ],
      'daily-prep',
      '2026-04-01T10:00:00.000Z',
      { todayKey: '2026-04-01' },
    ).state;
    const c1 = claimSpellingExamMilestone(progressed, 25, '2026-04-01');
    expect(c1.tokensAwarded).toBe(SPELLING_EXAM_MILESTONE_REWARDS[25]);
    expect(c1.state.spellingExamPlan?.claimedMilestones).toContain(25);
    const c2 = claimSpellingExamMilestone(c1.state, 25, '2026-04-01');
    expect(c2.tokensAwarded).toBe(0);
    expect(c2.state.tokens).toBe(c1.state.tokens);
  });

  it('guards built-in Bee Trophy/Crown claims against daily-prep and mock-stage short custom batches', () => {
    const player = createInitialPlayerState('Chloe');
    const miniItems = [
      { word: 'alpha' },
      { word: 'bravo' },
      { word: 'charlie' },
    ];
    const res = recordSpellingDiagnosticSessionFromItems(player, miniItems, {
      level: 'one-bee',
      mode: 'mock-stage',
      outcomes: miniItems.map((it) => ({ word: it.word, firstTryCorrect: true })),
      todayKey: '2026-04-01',
    });
    expect(res.newlyUnlockedTier).toBeNull();
    expect(res.certificationBonusAwarded).toBe(0);
    expect(res.state.spellingDiagnostics?.['one-bee']?.claimedTier).toBeUndefined();
  });
});

describe('Storage Sanitization, Two-Way State Merge & Schedule Integration', () => {
  it('sanitizes tampered spellingExamPlan JSON and preserves valid fields on roundtrip', () => {
    let player = createInitialPlayerState('Chloe');
    player = setSpellingExamPlan(
      player,
      makePlan({
        examDate: '2026-05-15',
        claimedMilestones: [25, 50],
        pronouncerVoicePref: { mode: 'shuffle', accentFilter: 'en-GB' },
      }),
    );
    player = appendSpellingMockBeeResult(player, {
      id: 'mock-1',
      dateKey: '2026-04-10',
      completedAt: '2026-04-10T10:00:00.000Z',
      mode: 'mock-stage',
      totalWords: 15,
      correctCount: 13,
      accuracyPct: 87,
      maxStreak: 6,
      missedWords: ['rhythm', 'chrysanthemum'],
      readinessPctAtTime: 62,
    });
    player = updateSpellingExamDailyProgress(player, {
      todayKey: '2026-04-10',
      practicedWordsCount: 15,
      newWordsCount: 10,
      reviewedWordsCount: 5,
      dailyTarget: 15,
    }).state;

    // Clean roundtrip
    const exported = exportPlayerStateJson(player);
    const cleanRes = importPlayerStateJson(exported);
    expect(cleanRes.ok).toBe(true);
    if (!cleanRes.ok) return;
    expect(cleanRes.state.spellingExamPlan?.examDate).toBe('2026-05-15');
    expect(cleanRes.state.spellingExamPlan?.claimedMilestones).toEqual([25, 50]);
    expect(cleanRes.state.spellingExamPlan?.mockHistory?.length).toBe(1);
    expect(cleanRes.state.spellingExamPlan?.dailyPrepTracker?.dailyBonusClaimed).toBe(true);
    expect(cleanRes.state.tokens).toBe(createInitialPlayerState('Chloe').tokens + SPELLING_EXAM_DAILY_BONUS);

    // Tampered payload rejected/clamped safely
    const rawTampered = JSON.parse(exported);
    rawTampered.spellingExamPlan.taperBufferDays = 999;
    rawTampered.spellingExamPlan.dailyWordCap = -50;
    rawTampered.spellingExamPlan.claimedMilestones = [25, 999, 'bad'];
    rawTampered.spellingExamPlan.scopeMode = 'invalid-scope';
    const sanitizedRes = importPlayerStateJson(JSON.stringify(rawTampered));
    expect(sanitizedRes.ok).toBe(true);
    if (sanitizedRes.ok) {
      expect(sanitizedRes.state.spellingExamPlan?.taperBufferDays).toBe(21);
      expect(sanitizedRes.state.spellingExamPlan?.dailyWordCap).toBe(5);
      expect(sanitizedRes.state.spellingExamPlan?.claimedMilestones).toEqual([25]);
      expect(sanitizedRes.state.spellingExamPlan?.scopeMode).toBe('one-two-bee');
    }

    // Invalid examDate drops the corrupted exam plan without crashing
    rawTampered.spellingExamPlan.examDate = '2026-02-31';
    const droppedRes = importPlayerStateJson(JSON.stringify(rawTampered));
    expect(droppedRes.ok).toBe(true);
    if (droppedRes.ok) {
      expect(droppedRes.state.spellingExamPlan).toBeUndefined();
    }
  });

  it('deep-clones and monotonically merges spellingExamPlan and SRS records across devices', () => {
    const base = setSpellingExamPlan(
      createInitialPlayerState('Chloe'),
      makePlan({ examDate: '2026-05-15', title: 'Spring Bee' }),
    );
    const local: PlayerState = {
      ...base,
      spellingExamPlan: {
        ...base.spellingExamPlan!,
        claimedMilestones: [25],
        dailyPrepTracker: {
          dateKey: '2026-04-10',
          wordsPracticed: 10,
          newWordsSwept: 6,
          reviewWordsDone: 4,
        },
        mockHistory: [
          {
            id: 'mock-a',
            dateKey: '2026-04-09',
            completedAt: '2026-04-09T10:00:00.000Z',
            mode: 'mock-stage',
            totalWords: 15,
            correctCount: 12,
            accuracyPct: 80,
            maxStreak: 5,
            missedWords: ['rhythm'],
            readinessPctAtTime: 50,
          },
        ],
      },
      spellingVerifiedWords: {
        rhythm: {
          attempts: 2,
          verified: false,
          consecutiveCorrect: 0,
          lastTestedAt: '2026-04-09T10:00:00.000Z',
          missedCount: 2,
          srsLevel: 0,
        },
      },
    };
    const incoming: PlayerState = {
      ...base,
      spellingExamPlan: {
        ...base.spellingExamPlan!,
        claimedMilestones: [50],
        dailyPrepTracker: {
          dateKey: '2026-04-10',
          wordsPracticed: 15,
          newWordsSwept: 10,
          reviewWordsDone: 5,
          dailyBonusClaimed: true,
        },
        mockHistory: [
          {
            id: 'mock-b',
            dateKey: '2026-04-10',
            completedAt: '2026-04-10T12:00:00.000Z',
            mode: 'oral-pronouncer',
            totalWords: 10,
            correctCount: 9,
            accuracyPct: 90,
            maxStreak: 7,
            missedWords: ['camouflage'],
            readinessPctAtTime: 65,
          },
        ],
      },
      spellingVerifiedWords: {
        rhythm: {
          attempts: 3,
          verified: true,
          consecutiveCorrect: 2,
          lastTestedAt: '2026-04-10T12:00:00.000Z',
          missedCount: 1,
          srsLevel: 2,
          nextReviewDate: '2026-04-12',
          oralVerifiedCount: 1,
        },
      },
    };

    const merged = mergePlayerStates(local, incoming).merged;
    expect(merged.spellingExamPlan?.claimedMilestones).toEqual([25, 50]);
    expect(merged.spellingExamPlan?.dailyPrepTracker?.wordsPracticed).toBe(15);
    expect(merged.spellingExamPlan?.dailyPrepTracker?.dailyBonusClaimed).toBe(true);
    expect(merged.spellingExamPlan?.mockHistory?.map((h) => h.id)).toEqual(['mock-b', 'mock-a']);
    expect(merged.spellingVerifiedWords?.rhythm?.verified).toBe(true);
    expect(merged.spellingVerifiedWords?.rhythm?.missedCount).toBe(2);
    expect(merged.spellingVerifiedWords?.rhythm?.oralVerifiedCount).toBe(1);

    // Mutating merged must not mutate inputs (deep clone isolation)
    merged.spellingExamPlan!.mockHistory![0].missedWords.push('mutated');
    expect(incoming.spellingExamPlan!.mockHistory![0].missedWords).toEqual(['camouflage']);

    // Clear plan helper
    expect(clearSpellingExamPlan(merged).spellingExamPlan).toBeUndefined();
  });

  it('auto-schedules Mon-Fri spelling-exam-prep:d1..d5 without cross-day bleed and resolves launch action', () => {
    const now = new Date('2026-04-06T12:00:00'); // Monday
    const weekKey = getIsoWeekKey(now);
    const futureDate = addDaysToSpellingDateKey('2026-04-06', 20);
    let player = setSpellingExamPlan(
      createInitialPlayerState('Chloe'),
      makePlan({ examDate: futureDate, planStartDate: '2026-04-01' }),
    );

    const sched = generateSmartWeeklySchedule(player, {
      targetWeekKey: weekKey,
      pace: 'steady',
      now,
    });
    const prepItems = sched.items.filter((it) => it.kind === 'spelling-prep');
    expect(prepItems.length).toBe(5);
    expect(prepItems.map((it) => it.questSetId)).toEqual([
      makeSpellingExamPrepQuestId(1),
      makeSpellingExamPrepQuestId(2),
      makeSpellingExamPrepQuestId(3),
      makeSpellingExamPrepQuestId(4),
      makeSpellingExamPrepQuestId(5),
    ]);

    // Marking Monday complete leaves Tuesday–Friday untouched
    player = {
      ...player,
      weeklySchedules: { [sched.weekKey]: sched },
    };
    const afterMon = markScheduledQuestCompleted(
      player,
      makeSpellingExamPrepQuestId(1),
      '2026-04-06T14:00:00.000Z',
    );
    const updatedItems = afterMon.weeklySchedules![sched.weekKey].items.filter(
      (it) => it.kind === 'spelling-prep',
    );
    expect(Boolean(updatedItems[0].completedAt)).toBe(true);
    expect(updatedItems.slice(1).every((it) => !it.completedAt)).toBe(true);

    // Auto-mission fallback includes today's prep card
    const autoMissions = buildDefaultTodayAutoMissions(
      setSpellingExamPlan(
        createInitialPlayerState('Chloe'),
        makePlan({ examDate: futureDate, planStartDate: '2026-04-01' }),
      ),
      now,
    );
    expect(autoMissions.some((it) => it.kind === 'spelling-prep')).toBe(true);

    // Launch action resolves to spelling-exam-daily-prep
    const launch = resolveQuestLaunchAction(makeSpellingExamPrepQuestId(1), player);
    expect(launch).toEqual({
      kind: 'spelling-exam-daily-prep',
      questSetId: makeSpellingExamPrepQuestId(1),
    });
  });
});

describe('Multi-Voice Computer Pronouncer Engine (audio.ts)', () => {
  it('filters Apple novelty voices, groups by accent, avoids back-to-back repeats, and falls back to synthetic personas', () => {
    const rawVoices: VoiceLike[] = [
      { name: 'Albert', lang: 'en-US', voiceURI: 'albert' },
      { name: 'Zarvox', lang: 'en-US', voiceURI: 'zarvox' },
      { name: 'Bubbles', lang: 'en-US', voiceURI: 'bubbles' },
      { name: 'Samantha', lang: 'en-US', voiceURI: 'samantha', localService: true },
      { name: 'Ava (Enhanced)', lang: 'en-US', voiceURI: 'ava', localService: true },
      { name: 'Daniel (Enhanced)', lang: 'en-GB', voiceURI: 'daniel', localService: true },
      { name: 'Karen', lang: 'en-AU', voiceURI: 'karen', localService: true },
      { name: 'Mei-Jia', lang: 'zh-TW', voiceURI: 'meijia', localService: true },
    ];

    const classified = classifyEnglishVoices(rawVoices);
    expect(classified.map((v) => v.name)).toEqual([
      'Ava (Enhanced)',
      'Samantha',
      'Daniel (Enhanced)',
      'Karen',
    ]);
    expect(classified[0].accentGroup).toBe('en-US');
    expect(classified[0].isEnhanced).toBe(true);
    expect(classified[2].accentGroup).toBe('en-GB');
    expect(classified[3].accentGroup).toBe('en-AU');

    // Shuffle mode avoids immediate repeat
    const first = pickNextPronouncerVoice(classified, { mode: 'shuffle', accentFilter: 'all' }, 0);
    expect(first).not.toBeNull();
    const second = pickNextPronouncerVoice(
      classified,
      { mode: 'shuffle', accentFilter: 'all' },
      1,
      first!.voiceURI,
    );
    expect(second).not.toBeNull();
    expect(second!.voiceURI).not.toBe(first!.voiceURI);

    // Accent filter restricts to en-GB
    const ukOnly = pickNextPronouncerVoice(
      classified,
      { mode: 'shuffle', accentFilter: 'en-GB' },
      0,
    );
    expect(ukOnly?.accentGroup).toBe('en-GB');

    // Parent-read mode returns null (device stays silent)
    expect(pickNextPronouncerVoice(classified, { mode: 'parent-read' }, 0)).toBeNull();

    // Single-voice device falls back to 4 synthetic personas
    const single = classifyEnglishVoices([
      { name: 'Default English', lang: 'en-US', voiceURI: 'default-en' },
    ]);
    const synth0 = pickNextPronouncerVoice(single, { mode: 'shuffle', accentFilter: 'all' }, 0);
    const synth1 = pickNextPronouncerVoice(
      single,
      { mode: 'shuffle', accentFilter: 'all' },
      1,
      synth0?.voiceURI,
    );
    expect(SYNTHETIC_PRONOUNCER_PERSONAS.length).toBe(4);
    expect(synth0?.syntheticPreset).toBeDefined();
    expect(synth1?.voiceURI).not.toBe(synth0?.voiceURI);

    // Voice pref helper persists on exam plan
    const withPref = updateSpellingPronouncerVoicePref(
      setSpellingExamPlan(createInitialPlayerState('Chloe'), makePlan()),
      { mode: 'fixed', voiceURI: 'daniel', voiceName: 'Daniel', lang: 'en-GB' },
    );
    expect(withPref.spellingExamPlan?.pronouncerVoicePref).toMatchObject({
      mode: 'fixed',
      voiceURI: 'daniel',
    });
  });
});

describe('Weekly Report Section 6 — Spelling Bee Exam Summary & HTML XSS Escaping', () => {
  it('renders Section 6 in plain text and escapes untrusted characters in HTML email', () => {
    const refNow = new Date('2026-04-10T12:00:00');
    const windowStart = new Date('2026-04-06T00:00:00').getTime();
    const windowEnd = new Date('2026-04-13T00:00:00').getTime();
    let player = createInitialPlayerState('Chloe');
    player = setSpellingExamPlan(
      player,
      makePlan({
        title: 'Bee <script>alert(1)</script> Final',
        examDate: '2026-04-20',
        planStartDate: '2026-03-20',
        scopeMode: 'one-two-bee',
      }),
    );
    player = applySpellingWordOutcomes(
      player,
      [{ word: 'necessary', firstTryCorrect: false }],
      'oral-pronouncer',
      '2026-04-10T10:00:00.000Z',
      { todayKey: '2026-04-10' },
    ).state;

    const spellingExam = buildWeeklyReportSpellingExamSummary(
      player,
      windowStart,
      windowEnd,
      '2026-04-10',
    );
    expect(spellingExam).toBeDefined();
    expect(spellingExam?.topTroubleWords.length).toBeGreaterThan(0);

    const report = buildWeeklySummaryReport(player, refNow, { spellingExam });
    const plain = formatWeeklyReportPlainText(report);
    const html = formatWeeklyReportHtmlEmail(report);

    expect(plain).toContain('六、Spelling Bee 備賽進度與本週重點口考字');
    expect(plain).toContain('necessary');
    expect(html).toContain('六、Spelling Bee 備賽進度與本週重點口考字');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).not.toContain('<script>alert(1)</script>');
  });
});

describe('White-Box Audit Regression Guards (Bugs #2, #3, #4, #7)', () => {
  it('Bug #2: blocks infinite milestone (+190) and daily bonus (+15) re-farming across title rename, date shift, clear/recreate, and cross-device merge', () => {
    let player = createInitialPlayerState('Chloe');
    const customRec = makeCompetitionListRecord('comp-guard', [
      'alpha',
      'bravo',
      'charlie',
      'delta',
    ]);
    player = saveCustomSpellingSet(player, customRec);
    player = setSpellingExamPlan(
      player,
      makePlan({
        title: 'Bee A',
        examDate: '2026-04-20',
        scopeMode: 'custom-list',
        customSetIds: ['comp-guard'],
        dailyWordCap: 4,
      }),
    );
    player = applySpellingWordOutcomes(
      player,
      ['alpha', 'bravo', 'charlie', 'delta'].map((w) => ({ word: w, firstTryCorrect: true })),
      'daily-prep',
      '2026-04-01T10:00:00.000Z',
      { todayKey: '2026-04-01' },
    ).state;

    // Claim 25% milestone & daily bonus (+15)
    const m1 = claimSpellingExamMilestone(player, 25, '2026-04-01');
    expect(m1.tokensAwarded).toBe(SPELLING_EXAM_MILESTONE_REWARDS[25]);
    const d1 = updateSpellingExamDailyProgress(m1.state, {
      todayKey: '2026-04-01',
      practicedWordsCount: 4,
      newWordsCount: 4,
      reviewedWordsCount: 0,
      dailyTarget: 4,
    });
    expect(d1.dailyBonusAwarded).toBe(SPELLING_EXAM_DAILY_BONUS);
    expect(d1.state.spellingExamDailyBonusDateKey).toBe('2026-04-01');

    // Attempt exploit: clear plan, recreate with different title AND shifted date (+1 day)
    let recreated = clearSpellingExamPlan(d1.state);
    recreated = setSpellingExamPlan(
      recreated,
      makePlan({
        title: 'Bee B Renamed',
        examDate: '2026-04-21',
        scopeMode: 'custom-list',
        customSetIds: ['comp-guard'],
        dailyWordCap: 4,
      }),
    );
    // 25% milestone must STILL be on 30-day cooldown
    const m2 = claimSpellingExamMilestone(recreated, 25, '2026-04-01');
    expect(m2.tokensAwarded).toBe(0);
    // Same-day +15 daily bonus must STILL be blocked
    const d2 = updateSpellingExamDailyProgress(recreated, {
      todayKey: '2026-04-01',
      practicedWordsCount: 4,
      newWordsCount: 0,
      reviewedWordsCount: 4,
      dailyTarget: 4,
    });
    expect(d2.dailyBonusAwarded).toBe(0);

    // 31 days later, a brand-new competition CAN claim 25% again
    const mLater = claimSpellingExamMilestone(recreated, 25, '2026-05-02');
    expect(mLater.tokensAwarded).toBe(SPELLING_EXAM_MILESTONE_REWARDS[25]);

    // Cross-device merge with different titles preserves same-day dailyBonusClaimed & milestone dates
    const devA = d1.state;
    const devB = setSpellingExamPlan(
      createInitialPlayerState('Chloe'),
      makePlan({ title: 'Different Title', examDate: '2026-04-25' }),
    );
    const merged = mergePlayerStates(devA, devB).merged;
    expect(merged.spellingExamDailyBonusDateKey).toBe('2026-04-01');
    expect(merged.spellingExamMilestoneClaimedDates?.[25]).toBe('2026-04-01');
    // Roundtrip sanitization preserves both fields
    const rt = importPlayerStateJson(exportPlayerStateJson(merged));
    expect(rt.ok).toBe(true);
    if (rt.ok) {
      expect(rt.state.spellingExamDailyBonusDateKey).toBe('2026-04-01');
      expect(rt.state.spellingExamMilestoneClaimedDates?.[25]).toBe('2026-04-01');
    }
  });

  it('Bug #3: marks auto-path spelling-prep done when daily goal met via oral pronouncer and ticks off rolled-over Thursday card on Saturday', async () => {
    const { computeTodayMissions, markNextPendingSpellingPrepCompleted } = await import(
      '../src/core/weeklySchedule'
    );
    const nowSat = new Date('2026-04-11T12:00:00'); // Saturday
    const todayKey = '2026-04-11';
    let player = setSpellingExamPlan(
      createInitialPlayerState('Chloe'),
      makePlan({ examDate: '2026-04-25', dailyWordCap: 10 }),
    );
    const snapBefore = computeSpellingExamSnapshot(player, todayKey)!;
    // Meet daily target via Oral Pronouncer (no daily-prep runHistory entry)
    player = updateSpellingExamDailyProgress(player, {
      todayKey,
      practicedWordsCount: snapBefore.dailyQuota.totalTarget,
      newWordsCount: snapBefore.dailyQuota.totalTarget,
      reviewedWordsCount: 0,
      dailyTarget: snapBefore.dailyQuota.totalTarget,
    }).state;

    const autoItems = buildDefaultTodayAutoMissions(player, nowSat);
    const snap = computeTodayMissions(player, nowSat, autoItems);
    const prepMission = snap.missions.find((m) => m.item.kind === 'spelling-prep');
    expect(prepMission).toBeDefined();
    expect(prepMission?.done).toBe(true);

    // Parent schedule: Friday d5 already completed, Thursday d4 rolled over to Saturday
    const weekKey = getIsoWeekKey(nowSat);
    const sched = generateSmartWeeklySchedule(player, {
      targetWeekKey: weekKey,
      pace: 'steady',
      now: new Date('2026-04-06T12:00:00'),
    });
    const prepIdx5 = sched.items.findIndex(
      (it) => it.questSetId === makeSpellingExamPrepQuestId(5),
    );
    sched.items[prepIdx5] = { ...sched.items[prepIdx5], completedAt: '2026-04-10T10:00:00.000Z' };
    // Mark Mon..Wed done, leave Thu d4 unfinished
    for (const d of [1, 2, 3] as const) {
      const idx = sched.items.findIndex((it) => it.questSetId === makeSpellingExamPrepQuestId(d));
      sched.items[idx] = { ...sched.items[idx], completedAt: '2026-04-08T10:00:00.000Z' };
    }
    const withSched: PlayerState = {
      ...player,
      weeklySchedules: { [weekKey]: sched },
    };
    const afterSat = markNextPendingSpellingPrepCompleted(
      withSched,
      undefined,
      nowSat.toISOString(),
    );
    const thuItem = afterSat.weeklySchedules![weekKey].items.find(
      (it) => it.questSetId === makeSpellingExamPrepQuestId(4),
    );
    expect(Boolean(thuItem?.completedAt)).toBe(true);
  });

  it('Bug #4 & #7: excludes non-launchable spelling runs from weakness schedule, avoids cross-week spelling-prep carryover collisions, and honors explicit empty customSetIds in combined mode', () => {
    const monWeek1 = new Date('2026-04-06T12:00:00');
    const monWeek2 = new Date('2026-04-13T12:00:00');
    const wk1 = getIsoWeekKey(monWeek1);
    const wk2 = getIsoWeekKey(monWeek2);
    let player = setSpellingExamPlan(
      createInitialPlayerState('Chloe'),
      makePlan({ examDate: '2026-05-01', planStartDate: '2026-04-01' }),
    );
    const sched1 = generateSmartWeeklySchedule(player, {
      targetWeekKey: wk1,
      pace: 'steady',
      now: monWeek1,
    });
    // Leave Week 1 spelling-prep items unfinished + add <85% mock/oral/diag runs
    player = {
      ...player,
      weeklySchedules: { [wk1]: sched1 },
      runHistory: [
        {
          id: 'r-mock',
          subjectId: 'english',
          questSetId: 'spelling-mock-stage',
          questSetTitle: '🎭 Mock Bee Stage',
          completedAt: '2026-04-12T10:00:00.000Z',
          accuracyPct: 60,
          maxCombo: 3,
          tokensEarned: 10,
        },
        {
          id: 'r-oral',
          subjectId: 'english',
          questSetId: 'spelling-oral-pronouncer',
          questSetTitle: '🎙️ Spelling Oral Pronouncer',
          completedAt: '2026-04-12T11:00:00.000Z',
          accuracyPct: 65,
          maxCombo: 3,
          tokensEarned: 10,
        },
      ],
    };
    const sched2 = generateSmartWeeklySchedule(player, {
      targetWeekKey: wk2,
      pace: 'steady',
      now: monWeek2,
    });
    expect(sched2.items.some((it) => it.questSetId === 'spelling-mock-stage')).toBe(false);
    expect(sched2.items.some((it) => it.questSetId === 'spelling-oral-pronouncer')).toBe(false);
    const wk2Prep = sched2.items.filter((it) => it.kind === 'spelling-prep');
    expect(wk2Prep.length).toBe(5);
    expect(wk2Prep.map((it) => it.dayIndex)).toEqual([1, 2, 3, 4, 5]);

    // Bug #7: explicit empty customSetIds in combined mode does not silently re-add competition lists
    const withCustom = saveCustomSpellingSet(
      player,
      makeCompetitionListRecord('comp-unchecked', ['quasar', 'fjord', 'zephyr']),
    );
    const resolved = resolveExamTargetItems(
      makePlan({ scopeMode: 'combined', builtInLevels: ['one-bee'], customSetIds: [] }),
      withCustom,
    );
    expect(resolved.length).toBe(160);
    expect(resolved.some((it) => it.word === 'quasar')).toBe(false);
  });
});

