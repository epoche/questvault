import { describe, expect, it } from 'vitest';
import { createInitialPlayerState } from '../src/core/economy';
import {
  acknowledgeParentVerifiedBonus,
  completeDelayedRecallReview,
  completeExternalLessonCheckIn,
  computeReturnTaiwanProgress,
  DELAYED_RECALL_TOKENS,
  deleteExternalCourseTrack,
  EXTERNAL_LESSON_CHECKIN_TOKENS,
  EXTERNAL_PARENT_VERIFY_BONUS,
  getDueDelayedReviews,
  getPendingVoiceReviewLessons,
  getRecommendedStartGradeForSubject,
  markDelayedReviewCompleted,
  parseCustomFlashcardsText,
  removeLessonFromCourseTrack,
  resolveDelayedReviewModeForLesson,
  reviewExternalLessonByParent,
  sanitizeExternalUrl,
  setReturnTaiwanTargetDate,
  updateExternalLessonVerification,
  upsertExternalCourseTrack,
} from '../src/core/externalCourses';
import {
  buildCustomExternalCourseTrack,
  instantiateExternalTemplate,
  TAIWAN_EXTERNAL_COURSE_TEMPLATES,
} from '../src/core/externalCourseTemplates';
import { buildParentActionAlerts } from '../src/core/parentSoloCheck';
import { createLocalStorageRepository, exportPlayerStateJson } from '../src/core/repository';
import {
  generateSmartWeeklySchedule,
  listAllSchedulableQuests,
} from '../src/core/scheduleGenerator';
import {
  computeTodayMissions,
  saveWeeklySchedule,
  setSubjectBaselineTier,
  verifyDailyMissionChestEligibility,
} from '../src/core/weeklySchedule';

function makeMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };
}

describe('Return-to-Taiwan External Courses, 60s Voice Teach-Back & 3-Tier Delayed Reviews', () => {
  it('blocks XSS/non-HTTP URLs and preserves valid HTTPS links', () => {
    expect(sanitizeExternalUrl('javascript:alert(1)')).toBeUndefined();
    expect(sanitizeExternalUrl('data:text/html,<script>alert(1)</script>')).toBeUndefined();
    expect(sanitizeExternalUrl('not-a-url')).toBeUndefined();
    expect(sanitizeExternalUrl('https://live-study.oneclass.com.tw/course/1')).toBe(
      'https://live-study.oneclass.com.tw/course/1',
    );
  });

  it('instantiates all G2–G5 Taiwan 108 templates with 100% valid paired QuestVault IDs', () => {
    const player = createInitialPlayerState('Chloe');
    const validIds = new Set(listAllSchedulableQuests(player).map((q) => q.questSetId));

    // Must cover flexible starting points across G2, G3, G4, G5 and 4 core Taiwan subjects
    const grades = new Set(TAIWAN_EXTERNAL_COURSE_TEMPLATES.map((t) => t.gradeLevel.slice(0, 2)));
    expect(grades.has('g2')).toBe(true);
    expect(grades.has('g3')).toBe(true);
    expect(grades.has('g4')).toBe(true);
    expect(grades.has('g5')).toBe(true);

    for (const tpl of TAIWAN_EXTERNAL_COURSE_TEMPLATES) {
      const track = instantiateExternalTemplate(tpl, player, '2026-12-28T08:00:00Z');
      expect(track.lessons.length).toBeGreaterThanOrEqual(4);
      for (const lesson of track.lessons) {
        if (lesson.pairedQuestSetId) {
          expect(validIds.has(lesson.pairedQuestSetId)).toBe(true);
        }
      }
    }
  });

  it('parses custom OneStudy+ syllabus with URLs, vocab lists, Q=A cards & auto-matching', () => {
    const player = createInitialPlayerState('Chloe');
    const track = buildCustomExternalCourseTrack(
      {
        platformName: 'OneStudy+',
        subjectId: 'chinese',
        gradeLevel: 'g4-1',
        title: '南一四上國語',
        lessonsPerWeek: 2,
        rawSyllabusText: [
          '第 1 課：草船借箭 | https://live-study.oneclass.com.tw/lesson/1 | 神機妙算、疑惑、承擔',
          '第 2 課：串聯與並聯電路 | javascript:alert(1)',
          '第 3 課：概數與四捨五入 | 四捨五入口訣 = 看下一位滿5進1',
          '第 4 課：台灣海岸生態',
        ].join('\n'),
      },
      player,
    );

    expect(track).toBeTruthy();
    expect(track!.lessons.length).toBe(4);
    // Lesson 1: valid URL + Tier-2 vocab flashcards (honored over auto-match)
    expect(track!.lessons[0].url).toBe('https://live-study.oneclass.com.tw/lesson/1');
    expect(track!.lessons[0].customFlashcards?.length).toBe(3);
    expect(resolveDelayedReviewModeForLesson(track!.lessons[0])).toBe('custom-flashcards');
    // Lesson 2: malicious javascript: URL stripped; Chinese course must NOT cross-match sci-g4-circuits!
    expect(track!.lessons[1].url).toBeUndefined();
    expect(track!.lessons[1].pairedQuestSetId).toBeUndefined();

    // Science course DOES match sci-g4-circuits
    const sciTrack = buildCustomExternalCourseTrack(
      {
        platformName: 'OneStudy+',
        subjectId: 'science',
        gradeLevel: 'g4-1',
        title: '小四自然',
        lessonsPerWeek: 1,
        rawSyllabusText: '單元 1：串聯與並聯電路 | javascript:alert(1)',
      },
      player,
    );
    expect(sciTrack!.lessons[0].url).toBeUndefined();
    expect(sciTrack!.lessons[0].pairedQuestSetId).toBe('sci-g4-circuits');
    expect(resolveDelayedReviewModeForLesson(sciTrack!.lessons[0])).toBe('paired-quest');

    // Lesson 3: Q = A card parsed as Tier-2
    expect(track!.lessons[2].customFlashcards?.[0]).toEqual({
      prompt: '四捨五入口訣',
      answer: '看下一位滿5進1',
      isVocab: false,
    });
    // Lesson 4: unmapped topic cleanly falls back to Tier-3 universal blind recall
    expect(resolveDelayedReviewModeForLesson(track!.lessons[3])).toBe('blind-recall');

    const cards = parseCustomFlashcardsText('通分 = 化成同分母\n約分、擴分');
    expect(cards.length).toBe(3);
  });

  it('enforces 1x reward per external lesson, 3/day cap, and all 3 delayed verification tiers', () => {
    let player = createInitialPlayerState('Chloe');
    const day0 = new Date(2026, 11, 28, 10, 0, 0); // 2026-12-28
    const day3 = new Date(2026, 11, 31, 10, 0, 0); // 2026-12-31 (+3 days)

    player = upsertExternalCourseTrack(player, {
      id: 'ext-mix',
      platformName: 'OneStudy+',
      subjectId: 'chinese',
      gradeLevel: 'g3-1',
      title: 'OneStudy+ 測試課表',
      lessonsPerWeek: 2,
      createdAt: day0.toISOString(),
      updatedAt: day0.toISOString(),
      lessons: [
        {
          id: 'l-tier1',
          title: '單元 1：串聯電路',
          pairedQuestSetId: 'sci-g4-circuits',
          pairedQuestTitle: 'Series & Parallel Circuits',
        },
        {
          id: 'l-tier2',
          title: '第 2 課：草船借箭',
          customFlashcards: [{ prompt: '神機妙算', answer: '形容計謀高超', isVocab: false }],
        },
        {
          id: 'l-tier3',
          title: '第 3 課：台灣溪流生態',
        },
        {
          id: 'l-cap4',
          title: '第 4 課：超出當日上限',
        },
      ],
    });

    // Check in Tier 1 lesson (+25)
    const r1 = completeExternalLessonCheckIn(player, {
      courseId: 'ext-mix',
      lessonId: 'l-tier1',
      selfRating: 'got-it',
      quizScore: 95,
      voiceMemoId: 'vm-1',
      voiceDurationSec: 32,
      now: day0,
    });
    expect(r1.awardedTokens).toBe(EXTERNAL_LESSON_CHECKIN_TOKENS);
    expect(r1.scheduledDelayedReview?.mode).toBe('paired-quest');
    expect(r1.scheduledDelayedReview?.dueDate).toBe('2026-12-31');

    // Re-submitting same lesson is strictly idempotent (0 extra tokens)
    const r1Dup = completeExternalLessonCheckIn(r1.state, {
      courseId: 'ext-mix',
      lessonId: 'l-tier1',
      selfRating: 'got-it',
      now: day0,
    });
    expect(r1Dup.awardedTokens).toBe(0);
    expect(r1Dup.alreadyRewarded).toBe(true);

    // Check in Tier 2 (+25) and Tier 3 (+25)
    const r2 = completeExternalLessonCheckIn(r1.state, {
      courseId: 'ext-mix',
      lessonId: 'l-tier2',
      selfRating: 'fuzzy',
      teachBackNote: '諸葛亮用草人借十萬支箭',
      now: day0,
    });
    expect(r2.awardedTokens).toBe(EXTERNAL_LESSON_CHECKIN_TOKENS);
    expect(r2.scheduledDelayedReview?.mode).toBe('custom-flashcards');

    const r3 = completeExternalLessonCheckIn(r2.state, {
      courseId: 'ext-mix',
      lessonId: 'l-tier3',
      selfRating: 'got-it',
      voiceMemoId: 'vm-3',
      voiceDurationSec: 28,
      now: day0,
    });
    expect(r3.awardedTokens).toBe(EXTERNAL_LESSON_CHECKIN_TOKENS);
    expect(r3.scheduledDelayedReview?.mode).toBe('blind-recall');
    expect(r3.scheduledDelayedReview?.day0VoiceMemoId).toBe('vm-3');

    // 4th external lesson same day hits daily cap (0 tokens, still logs completion & schedules delayed review)
    const r4 = completeExternalLessonCheckIn(r3.state, {
      courseId: 'ext-mix',
      lessonId: 'l-cap4',
      selfRating: 'got-it',
      now: day0,
    });
    expect(r4.awardedTokens).toBe(0);
    expect(r4.dailyCapReached).toBe(true);
    player = r4.state;

    // On Day 0, NONE of the +3 day delayed reviews are due yet, and playing sci-g4-circuits early does NOT clear it!
    expect(getDueDelayedReviews(player, '2026-12-28').length).toBe(0);
    const earlyTry = markDelayedReviewCompleted(player, 'sci-g4-circuits', day0, false);
    expect(earlyTry.delayedReviews?.find((r) => r.questSetId === 'sci-g4-circuits')?.completedAt).toBeUndefined();

    // On Day +3, all 4 delayed reviews surface automatically on Today's Mission Board!
    const dueOnDay3 = getDueDelayedReviews(player, '2026-12-31');
    expect(dueOnDay3.length).toBe(4);
    expect(verifyDailyMissionChestEligibility(player, day3)).toBe(false);

    // Assisted pass on Day +3 does NOT clear Tier-1 delayed review; independent pass DOES!
    const guidedDay3 = markDelayedReviewCompleted(player, 'sci-g4-circuits', day3, true);
    expect(guidedDay3.delayedReviews?.find((r) => r.questSetId === 'sci-g4-circuits')?.completedAt).toBeUndefined();
    const soloDay3 = markDelayedReviewCompleted(player, 'sci-g4-circuits', day3, false);
    expect(soloDay3.delayedReviews?.find((r) => r.questSetId === 'sci-g4-circuits')?.completedAt).toBeTruthy();

    // Tier-2 custom-flashcards recall blocked on Day 0, succeeds on Day +3 (+20 once)
    const tier2Id = r2.scheduledDelayedReview!.id;
    const earlyTier2 = completeDelayedRecallReview(soloDay3, {
      reviewId: tier2Id,
      flashcardScorePct: 100,
      now: day0,
    });
    expect(earlyTier2.awardedTokens).toBe(0);

    const passTier2 = completeDelayedRecallReview(soloDay3, {
      reviewId: tier2Id,
      flashcardScorePct: 100,
      now: day3,
    });
    expect(passTier2.awardedTokens).toBe(DELAYED_RECALL_TOKENS);
    const dupTier2 = completeDelayedRecallReview(passTier2.state, {
      reviewId: tier2Id,
      flashcardScorePct: 100,
      now: day3,
    });
    expect(dupTier2.awardedTokens).toBe(0);
    expect(dupTier2.alreadyCompleted).toBe(true);

    // Tier-3 blind recall stores Day+3 voice memo and awards +20 once
    const tier3Id = r3.scheduledDelayedReview!.id;
    const passTier3 = completeDelayedRecallReview(passTier2.state, {
      reviewId: tier3Id,
      recallVoiceMemoId: 'vm-day3-3',
      recallVoiceDurationSec: 25,
      recallNote: '溪流上游水流急石頭大',
      now: day3,
    });
    expect(passTier3.awardedTokens).toBe(DELAYED_RECALL_TOKENS);

    // Parent Voice Inbox surfaces pending reviews + Day+3 recall comparison + Overview Alert!
    const pendingInbox = getPendingVoiceReviewLessons(passTier3.state);
    expect(pendingInbox.length).toBe(4);
    expect(pendingInbox.find((e) => e.lesson.id === 'l-tier3')?.completedRecall?.recallVoiceMemoId).toBe(
      'vm-day3-3',
    );
    const alerts = buildParentActionAlerts(passTier3.state, day3.toISOString());
    expect(alerts.some((a) => a.id === 'external-voice-reviews')).toBe(true);

    // Parent verifies 'verified-mastered' (+15 once + kid banner)
    const verified = reviewExternalLessonByParent(passTier3.state, {
      courseId: 'ext-mix',
      lessonId: 'l-tier1',
      decision: 'verified-mastered',
      now: day3,
    });
    expect(verified.bonusTokens).toBe(EXTERNAL_PARENT_VERIFY_BONUS);
    expect(verified.state.pendingParentVerifiedBonus?.tokens).toBe(EXTERNAL_PARENT_VERIFY_BONUS);
    const verifiedDup = reviewExternalLessonByParent(verified.state, {
      courseId: 'ext-mix',
      lessonId: 'l-tier1',
      decision: 'verified-mastered',
      now: day3,
    });
    expect(verifiedDup.bonusTokens).toBe(0);
    const dismissed = acknowledgeParentVerifiedBonus(verified.state);
    expect(dismissed.pendingParentVerifiedBonus).toBeUndefined();
  });

  it('computes Return-to-Taiwan progress, flexible G2–G5 start recommendation, smart schedule weaving & JSON round-trip', () => {
    let player = createInitialPlayerState('Chloe');
    player = setSubjectBaselineTier(player, 'chinese', 1); // G2 baseline!
    const zhRec = getRecommendedStartGradeForSubject(player, 'chinese');
    expect(zhRec.recommendedGradeLevel).toBe('g2-2');
    expect(zhRec.labelZh).toBe('小二下');

    const tplZh = TAIWAN_EXTERNAL_COURSE_TEMPLATES.find((t) => t.id === 'tw-zh-g2-2')!;
    const tplSci = TAIWAN_EXTERNAL_COURSE_TEMPLATES.find((t) => t.id === 'tw-sci-g4')!;
    const trackZh = instantiateExternalTemplate(tplZh, player);
    const trackSci = instantiateExternalTemplate(tplSci, player);
    player = upsertExternalCourseTrack(player, trackZh);
    player = upsertExternalCourseTrack(player, trackSci);
    player = setReturnTaiwanTargetDate(player, '2027-06-01');

    const prog = computeReturnTaiwanProgress(player, '2026-12-28');
    expect(prog.hasCourses).toBe(true);
    expect(prog.bySubject.length).toBe(2);
    expect(prog.paceStatus).toBe('ahead');

    // Smart weekly schedule weaves external lessons spread across Mon–Fri
    const mon = new Date(2026, 11, 28, 9, 0, 0);
    const sched = generateSmartWeeklySchedule(player, {
      targetWeekKey: '2026-W53',
      pace: 'steady',
      now: mon,
    });
    const extScheduled = sched.items.filter((i) => i.kind === 'external');
    expect(extScheduled.length).toBeGreaterThanOrEqual(2);
    // Spread across distinct days (at most 1 video per day when <= 5)
    const extDays = new Set(extScheduled.map((i) => i.dayIndex));
    expect(extDays.size).toBe(extScheduled.length);

    player = saveWeeklySchedule(player, sched);
    const todaySnap = computeTodayMissions(player, mon);
    expect(todaySnap.missions.some((m) => m.item.kind === 'external')).toBe(true);

    // Repository sanitization round-trip preserves everything & blocks XSS
    const storage = makeMemoryStorage();
    const repo = createLocalStorageRepository(storage);
    repo.save(player);
    const reloaded = repo.load();
    expect(reloaded.externalCourses?.length).toBe(2);
    expect(reloaded.returnTaiwanTargetDate).toBe('2027-06-01');

    // Deleting a course cleans its schedules & delayed reviews
    const afterDel = deleteExternalCourseTrack(reloaded, trackZh.id);
    expect(afterDel.externalCourses?.length).toBe(1);
    const exported = JSON.parse(exportPlayerStateJson(afterDel));
    expect(exported.externalCourses?.length).toBe(1);
  });

  it('Layer 2 Audit Regressions: domain isolation, removeLesson cleanup, Tier-1 Day+3 guard, needs-review re-open, overdue paceStatus & flashcard override', () => {
    const mon = new Date(2026, 11, 28, 9, 0, 0);
    const thu = new Date(2026, 11, 31, 9, 0, 0);
    let player = createInitialPlayerState('Chloe');

    // #1: Chinese templates with 四季 / 動物 must NEVER be hijacked by Science units
    const zhG2Tpl = TAIWAN_EXTERNAL_COURSE_TEMPLATES.find((t) => t.id === 'tw-zh-g2-1')!;
    const zhG2Track = instantiateExternalTemplate(zhG2Tpl, player, mon.toISOString());
    for (const l of zhG2Track.lessons) {
      expect(l.pairedQuestSetId?.startsWith('sci-')).not.toBe(true);
      expect(l.pairedQuestSetId?.startsWith('soc-')).not.toBe(true);
    }

    // #7: 0 courses with future target date must be 'no-target' (not 'ahead'); overdue date with remaining lessons must be 'behind'
    const emptyWithTarget = setReturnTaiwanTargetDate(player, '2027-06-01');
    expect(computeReturnTaiwanProgress(emptyWithTarget, '2026-12-28').paceStatus).toBe('no-target');

    player = upsertExternalCourseTrack(player, {
      id: 'ext-audit',
      platformName: 'OneStudy+',
      subjectId: 'science',
      gradeLevel: 'g4-1',
      title: '小四自然',
      lessonsPerWeek: 1,
      createdAt: mon.toISOString(),
      updatedAt: mon.toISOString(),
      lessons: [
        {
          id: 'l-a1',
          title: '電路',
          pairedQuestSetId: 'sci-g4-circuits',
          pairedQuestTitle: 'Series & Parallel Circuits',
        },
        { id: 'l-a2', title: '昆蟲' },
      ],
    });
    const overduePlayer = setReturnTaiwanTargetDate(player, '2026-12-20');
    expect(computeReturnTaiwanProgress(overduePlayer, '2026-12-28').paceStatus).toBe('behind');

    // #8: Saving explicit custom flashcards on a paired lesson clears pairedQuestSetId so Tier-2 activates
    const withCards = updateExternalLessonVerification(player, 'ext-audit', 'l-a1', {
      customFlashcards: [{ prompt: '串聯', answer: '只有一條通路' }],
    });
    const updatedL1 = withCards.externalCourses![0].lessons[0];
    expect(updatedL1.pairedQuestSetId).toBeUndefined();
    expect(resolveDelayedReviewModeForLesson(updatedL1)).toBe('custom-flashcards');

    // #3: Scheduled Tier-1 delayed review must NOT be satisfied by a Day 0 runHistory entry
    const checked = completeExternalLessonCheckIn(player, {
      courseId: 'ext-audit',
      lessonId: 'l-a1',
      selfRating: 'got-it',
      now: mon,
    });
    const drId = checked.scheduledDelayedReview!.id;
    let pTier1: typeof player = {
      ...checked.state,
      runHistory: [
        {
          id: 'run-day0',
          subjectId: 'chinese',
          questSetId: 'sci-g4-circuits',
          questSetTitle: '自然：電路',
          tokensEarned: 40,
          maxCombo: 6,
          accuracyPct: 100,
          completedAt: mon.toISOString(),
        },
      ],
    };
    pTier1 = saveWeeklySchedule(pTier1, {
      weekKey: '2026-W53',
      pace: 'light',
      createdAt: mon.toISOString(),
      updatedAt: mon.toISOString(),
      items: [
        {
          id: 'sch-dr-1',
          questSetId: 'sci-g4-circuits',
          subjectId: 'chinese',
          title: 'Series & Parallel Circuits',
          dayIndex: 4,
          source: 'delayed-review',
          kind: 'delayed-review',
          delayedReviewId: drId,
        },
      ],
    });
    // On Thursday, delayed review is STILL incomplete because Day 0 run did not satisfy Day+3 check
    expect(computeTodayMissions(pTier1, thu).missions[0].done).toBe(false);

    // #4: Parent marks 'needs-review', child completes Day+3 recall -> lesson re-enters Parent Voice Inbox ('pending-review')!
    const l2Checked = completeExternalLessonCheckIn(player, {
      courseId: 'ext-audit',
      lessonId: 'l-a2',
      selfRating: 'fuzzy',
      now: mon,
    });
    const flagged = reviewExternalLessonByParent(l2Checked.state, {
      courseId: 'ext-audit',
      lessonId: 'l-a2',
      decision: 'needs-review',
      now: mon,
    });
    expect(getPendingVoiceReviewLessons(flagged.state).length).toBe(0);
    const pendingDr = flagged.state.delayedReviews!.find((r) => r.sourceLessonId === 'l-a2')!;
    const recalled = completeDelayedRecallReview(flagged.state, {
      reviewId: pendingDr.id,
      recallNote: '完全變態有卵幼蟲蛹成蟲',
      now: thu,
    });
    expect(getPendingVoiceReviewLessons(recalled.state).some((e) => e.lesson.id === 'l-a2')).toBe(true);

    // #2: removeLessonFromCourseTrack purges referencing delayedReviews and weeklySchedules items
    const cleaned = removeLessonFromCourseTrack(pTier1, 'ext-audit', 'l-a1');
    expect(cleaned.delayedReviews ?? []).toHaveLength(0);
    expect(cleaned.weeklySchedules?.['2026-W53']?.items ?? []).toHaveLength(0);
  });
});
