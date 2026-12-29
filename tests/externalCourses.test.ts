import { describe, expect, it } from 'vitest';
import { createInitialPlayerState } from '../src/core/economy';
import {
  acknowledgeParentVerifiedBonus,
  applyRecommendedPacesToCourses,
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
  OFFICIAL_ONESTUDY_LESSON_COUNTS,
  parseCustomFlashcardsText,
  removeLessonFromCourseTrack,
  renameExternalLesson,
  resolveDelayedReviewModeForLesson,
  reviewExternalLessonByParent,
  sanitizeExternalUrl,
  setReturnTaiwanBlueprint,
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

  it('instantiates all 3-publisher OneStudy+ 115 templates & generic 108 templates with 100% valid paired QuestVault IDs', () => {
    const player = createInitialPlayerState('Chloe');
    const validIds = new Set(listAllSchedulableQuests(player).map((q) => q.questSetId));

    // Must cover all 3 Taiwan textbook publishers (38 books each = 114 official: G2 上/下 國數生 + G3-G6 上/下 國數自社) + generic
    const byPub = {
      nani: TAIWAN_EXTERNAL_COURSE_TEMPLATES.filter((t) => t.publisher === 'nani'),
      kanghsuan: TAIWAN_EXTERNAL_COURSE_TEMPLATES.filter((t) => t.publisher === 'kanghsuan'),
      hanlin: TAIWAN_EXTERNAL_COURSE_TEMPLATES.filter((t) => t.publisher === 'hanlin'),
      generic: TAIWAN_EXTERNAL_COURSE_TEMPLATES.filter((t) => t.publisher === 'generic'),
    };
    expect(byPub.nani.length).toBe(38);
    expect(byPub.kanghsuan.length).toBe(38);
    expect(byPub.hanlin.length).toBe(38);
    expect(byPub.generic.length).toBeGreaterThanOrEqual(10);

    // Single-source-of-truth invariant: compact OFFICIAL_ONESTUDY_LESSON_COUNTS MUST match every official template 100%
    for (const pub of ['nani', 'kanghsuan', 'hanlin'] as const) {
      for (const tpl of byPub[pub]) {
        if (tpl.gradeLevel === 'custom') continue;
        expect(OFFICIAL_ONESTUDY_LESSON_COUNTS[pub][tpl.gradeLevel]?.[tpl.subjectId]).toBe(
          tpl.lessons.length,
        );
      }
    }

    // Spot-check verbatim OneStudy+ 115 titles across G2-G6 and all 3 publishers
    const naniG2Zh = byPub.nani.find((t) => t.id === 'os115-nani-chinese-g2-1');
    const khG3Zh = byPub.kanghsuan.find((t) => t.id === 'os115-kanghsuan-chinese-g3-1');
    const hlG5Zh = byPub.hanlin.find((t) => t.id === 'os115-hanlin-chinese-g5-2');
    const naniG4Sci = byPub.nani.find((t) => t.id === 'os115-nani-science-g4-2');
    const naniG6Zh1 = byPub.nani.find((t) => t.id === 'os115-nani-chinese-g6-1');
    const naniG6Math1 = byPub.nani.find((t) => t.id === 'os115-nani-math-g6-1');
    const khG6Zh2 = byPub.kanghsuan.find((t) => t.id === 'os115-kanghsuan-chinese-g6-2');
    const hlG6Sci2 = byPub.hanlin.find((t) => t.id === 'os115-hanlin-science-g6-2');
    expect(naniG2Zh?.lessons[0].title).toBe('L01 打招呼');
    expect(khG3Zh?.lessons[0].title).toBe('L01 字的小旅行');
    expect(hlG5Zh?.lessons[0].title).toBe('L01 鵝鑾鼻詩');
    expect(naniG4Sci?.lessons.length).toBe(4);
    expect(naniG4Sci?.lessons[3].title).toBe('第4單元 了解臺灣的環境');
    expect(naniG6Zh1?.lessons[0].title).toBe('L01 在天晴了的時候');
    expect(naniG6Math1?.lessons[0].title).toBe('第1單元 質因數分解和短除法');
    expect(khG6Zh2?.lessons[0].title).toBe('L01 馬達加斯加，出發！');
    expect(hlG6Sci2?.lessons[0].title).toBe('第1單元 簡單機械');

    // Must cover flexible starting points across G2, G3, G4, G5, G6
    const grades = new Set(TAIWAN_EXTERNAL_COURSE_TEMPLATES.map((t) => t.gradeLevel.slice(0, 2)));
    expect(grades.has('g2')).toBe(true);
    expect(grades.has('g3')).toBe(true);
    expect(grades.has('g4')).toBe(true);
    expect(grades.has('g5')).toBe(true);
    expect(grades.has('g6')).toBe(true);

    for (const tpl of TAIWAN_EXTERNAL_COURSE_TEMPLATES) {
      const track = instantiateExternalTemplate(tpl, player, '2026-12-28T08:00:00Z');
      expect(track.publisher).toBe(tpl.publisher);
      expect(track.lessons.length).toBeGreaterThanOrEqual(3);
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
    player = setReturnTaiwanTargetDate(player, '2027-06-01', '2026-12-28');

    // In 'imported-only' mode, only the 2 imported tracks are counted -> ahead of 5-month target
    const importedOnlyPlayer = setReturnTaiwanBlueprint(
      player,
      { mode: 'imported-only' },
      '2026-12-28',
    );
    const progImported = computeReturnTaiwanProgress(importedOnlyPlayer, '2026-12-28');
    expect(progImported.hasCourses).toBe(true);
    expect(progImported.bySubject.length).toBe(2);
    expect(progImported.paceStatus).toBe('ahead');

    // In default 'blueprint' mode (g2-2 -> g6-2 across 4 subjects in only 5 months), realistically warns 'behind'!
    const progBlueprint = computeReturnTaiwanProgress(player, '2026-12-28');
    expect(progBlueprint.bySubject.length).toBe(4);
    expect(progBlueprint.plannedFutureSemesters).toBeGreaterThan(20);
    expect(progBlueprint.paceStatus).toBe('behind');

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
    expect(reloaded.returnTaiwanBlueprint?.endGrade).toBe('g6-2');

    // Deleting a course cleans its schedules & delayed reviews
    const afterDel = deleteExternalCourseTrack(reloaded, trackZh.id);
    expect(afterDel.externalCourses?.length).toBe(1);
    const exported = JSON.parse(exportPlayerStateJson(afterDel));
    expect(exported.externalCourses?.length).toBe(1);
  });

  it('computes 3-year realistic effective study weeks (70%/80%/88% + pre-move buffer), per-subject weekly slots, applyRecommendedPaces, and Parent Overview alerts', () => {
    const today = '2026-12-28';
    const threeYearsLater = '2029-12-28'; // 1096 days = 156.6 calendar weeks
    let player = createInitialPlayerState('Chloe');

    // Import just 1 book (南一小四上國語, 12 lessons, low pace 0.5/wk)
    const tplG4Zh = TAIWAN_EXTERNAL_COURSE_TEMPLATES.find((t) => t.id === 'os115-nani-chinese-g4-1')!;
    const track = {
      ...instantiateExternalTemplate(tplG4Zh, player, '2026-12-28T08:00:00Z'),
      lessonsPerWeek: 0.5,
    };
    player = upsertExternalCourseTrack(player, track);
    player = setReturnTaiwanTargetDate(player, threeYearsLater, today);
    player = setReturnTaiwanBlueprint(
      player,
      {
        mode: 'blueprint',
        publisher: 'nani',
        startGrade: 'g4-1',
        endGrade: 'g6-2',
        subjects: ['chinese', 'math', 'science', 'social'],
        bufferPreset: 'standard',
        planStartDate: today,
      },
      today,
    );

    const std = computeReturnTaiwanProgress(player, today);
    // 156.6 cal wks - 4 pre-move wks = 152.6 * 0.8 = 122.1 effective study weeks (NOT 156!)
    expect(std.calendarWeeksRemaining).toBeCloseTo(156.6, 1);
    expect(std.effectiveStudyWeeks).toBeCloseTo(122.1, 1);
    expect(std.bufferWeeksReserved).toBeGreaterThanOrEqual(34);
    // G4-1..G6-2 南一 4 subjects = 69 (zh) + 54 (math) + 23 (sci) + 25 (soc) = 171 lessons total
    expect(std.totalLessons).toBe(171);
    expect(std.importedTotalLessons).toBe(12);
    expect(std.plannedFutureLessons).toBe(159);
    expect(std.bySubject.length).toBe(4);
    // Chinese at 0.5 lessons/wk needs 138 active weeks > 122.1 effective weeks -> behind!
    const zh = std.bySubject.find((s) => s.subjectId === 'chinese')!;
    expect(zh.status).toBe('behind');
    expect(std.paceStatus).toBe('behind');
    expect(zh.recommendedWeeklySlot).toBe(1); // ceil(69/122.1 = 0.57 -> 1.0 in 0.5 steps)

    // Parent Overview alerts must surface the Return-to-Taiwan behind alert!
    const alerts = buildParentActionAlerts(player, '2026-12-28T12:00:00Z');
    expect(alerts.some((a) => a.id === 'return-taiwan-behind')).toBe(true);

    // Switching to 'relaxed' (70%, 6-wk pre-move buffer) shrinks effectiveStudyWeeks further
    const relaxedPlayer = setReturnTaiwanBlueprint(player, { bufferPreset: 'relaxed' }, today);
    const rel = computeReturnTaiwanProgress(relaxedPlayer, today);
    expect(rel.effectiveStudyWeeks!).toBeLessThan(std.effectiveStudyWeeks!);

    // One-click applyRecommendedPacesToCourses upgrades Chinese track from 0.5 -> 1.0 so it's no longer behind!
    const applied = applyRecommendedPacesToCourses(player, today);
    expect(applied.externalCourses?.[0]?.lessonsPerWeek).toBe(1);
    const afterApply = computeReturnTaiwanProgress(applied, today);
    expect(afterApply.paceStatus).not.toBe('behind');

    // Audit #2: G6 Social '第3單元 戰後臺灣的經濟與城鄉發展' pairs directly to dedicated Grade 6 soc-g6-postwar-economy (NOT G3 smart-shopping!)
    const g6SocTpl = TAIWAN_EXTERNAL_COURSE_TEMPLATES.find((t) => t.id === 'os115-nani-social-g6-1')!;
    const g6SocTrack = instantiateExternalTemplate(g6SocTpl, player, '2026-12-28T08:00:00Z');
    const unit3 = g6SocTrack.lessons.find((l) => l.title.includes('戰後臺灣的經濟與城鄉發展'));
    expect(unit3?.pairedQuestSetId).toBe('soc-g6-postwar-economy');

    // Audit #3: Dynamic endGrade label in Parent Overview alert (not hardcoded 小六下)
    const g5EndPlayer = setReturnTaiwanTargetDate(
      setReturnTaiwanBlueprint(player, { endGrade: 'g5-2' }, today),
      '2028-06-01',
      today,
    );
    const g5Alerts = buildParentActionAlerts(g5EndPlayer, '2026-12-28T12:00:00Z');
    const rtAlert = g5Alerts.find((a) => a.id === 'return-taiwan-behind');
    expect(rtAlert?.detail).toContain('小五下');
    expect(rtAlert?.detail).not.toContain('小六下');

    // Audit #4: Impossible calendar dates rejected & future-dated completions excluded from recent velocity
    const badDatePlayer = setReturnTaiwanTargetDate(player, '2026-02-31', today);
    expect(badDatePlayer.returnTaiwanTargetDate).toBeUndefined();
    const badGradePlayer = setReturnTaiwanBlueprint(
      player,
      { startGrade: 'g99-1' as unknown as 'g4-1' },
      today,
    );
    expect(badGradePlayer.returnTaiwanBlueprint?.startGrade).toBe('g4-1');
    const futureDonePlayer = completeExternalLessonCheckIn(player, {
      courseId: track.id,
      lessonId: track.lessons[0].id,
      selfRating: 'got-it',
      teachBackNote: 'future test',
      now: new Date(2027, 0, 10, 12, 0, 0),
    }).state;
    const futureProg = computeReturnTaiwanProgress(futureDonePlayer, today);
    expect(futureProg.actualRecentTotalPerWeek).toBe(0);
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

    // #7: 0 courses with future target date in 'imported-only' mode must be 'no-target' (not 'ahead'); overdue date with remaining lessons must be 'behind'
    const emptyWithTarget = setReturnTaiwanBlueprint(
      setReturnTaiwanTargetDate(player, '2027-06-01', '2026-12-28'),
      { mode: 'imported-only' },
      '2026-12-28',
    );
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

    // #8: Saving explicit custom flashcards on a paired lesson activates Tier-2 flashcards WITHOUT wiping pairedQuestSetId
    const withCards = updateExternalLessonVerification(player, 'ext-audit', 'l-a1', {
      customFlashcards: [{ prompt: '串聯', answer: '只有一條通路' }],
    });
    const updatedL1 = withCards.externalCourses![0].lessons[0];
    expect(updatedL1.pairedQuestSetId).toBe('sci-g4-circuits');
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

  it('renames external lessons across tracks, active schedules & delayed reviews, and sanitizes publisher + life subject', () => {
    const mon = new Date(2026, 11, 28, 10, 0, 0);
    let player = createInitialPlayerState('Chloe');
    player = upsertExternalCourseTrack(player, {
      id: 'ext-kh-soc',
      platformName: 'OneStudy+',
      publisher: 'kanghsuan',
      subjectId: 'social',
      gradeLevel: 'g3-2',
      title: 'OneStudy+ 小三下社會（康軒版）',
      lessonsPerWeek: 1,
      lessons: [{ id: 'u1', title: '第1單元' }],
      createdAt: mon.toISOString(),
      updatedAt: mon.toISOString(),
    });
    player = upsertExternalCourseTrack(player, {
      id: 'ext-nani-life',
      platformName: 'OneStudy+',
      publisher: 'nani',
      subjectId: 'life',
      gradeLevel: 'g2-1',
      title: 'OneStudy+ 小二上生活（南一版）',
      lessonsPerWeek: 1,
      lessons: [{ id: 't1', title: '主題1 標誌與生活' }],
      createdAt: mon.toISOString(),
      updatedAt: mon.toISOString(),
    });

    // Schedule & check in u1 so both weeklySchedule item & delayedReview exist
    player = {
      ...player,
      weeklySchedules: {
        '2026-W53': {
          weekKey: '2026-W53',
          pace: 'steady',
          createdAt: mon.toISOString(),
          updatedAt: mon.toISOString(),
          items: [
            {
              id: 'sched-u1',
              dayIndex: 1,
              questSetId: 'ext:ext-kh-soc:u1',
              subjectId: 'chinese',
              title: '第1單元',
              kind: 'external',
              externalCourseId: 'ext-kh-soc',
              externalLessonId: 'u1',
              source: 'external-course',
            },
          ],
        },
      },
    };
    const checked = completeExternalLessonCheckIn(player, {
      courseId: 'ext-kh-soc',
      lessonId: 'u1',
      selfRating: 'got-it',
      now: mon,
    });
    const createdReviewId = checked.state.delayedReviews![0].id;
    const withScheduledDr = {
      ...checked.state,
      weeklySchedules: {
        ...checked.state.weeklySchedules,
        '2026-W53': {
          ...checked.state.weeklySchedules!['2026-W53'],
          items: [
            ...checked.state.weeklySchedules!['2026-W53'].items,
            {
              id: 'sched-dr-u1',
              dayIndex: 4 as const,
              questSetId: `dr:${createdReviewId}`,
              subjectId: 'chinese' as const,
              title: checked.state.delayedReviews![0].title,
              kind: 'delayed-review' as const,
              externalCourseId: 'ext-kh-soc',
              externalLessonId: 'u1',
              delayedReviewId: createdReviewId,
              source: 'delayed-review' as const,
            },
          ],
        },
      },
    };
    const renamed = renameExternalLesson(
      withScheduledDr,
      'ext-kh-soc',
      'u1',
      '第1單元 居住的地方',
      mon.toISOString(),
    );

    expect(renamed.externalCourses?.find((c) => c.id === 'ext-kh-soc')?.lessons[0].title).toBe(
      '第1單元 居住的地方',
    );
    expect(renamed.weeklySchedules?.['2026-W53']?.items[0].title).toBe('第1單元 居住的地方');
    expect(renamed.weeklySchedules?.['2026-W53']?.items[1].title).toContain('第1單元 居住的地方');
    expect(renamed.delayedReviews?.[0].sourceLessonTitle).toBe('第1單元 居住的地方');
    expect(renamed.delayedReviews?.[0].title).toContain('第1單元 居住的地方');

    // Layer 2 Audit Pass-2 Regressions: verify exact topic pairing with zero substring false positives
    const checkPair = (tplId: string, lessonPrefix: string) => {
      const tpl = TAIWAN_EXTERNAL_COURSE_TEMPLATES.find((t) => t.id === tplId)!;
      const track = instantiateExternalTemplate(tpl, player, mon.toISOString());
      return track.lessons.find((l) => l.title.startsWith(lessonPrefix))?.pairedQuestSetId;
    };
    expect(checkPair('os115-nani-math-g4-2', '第9單元 時間的加減')).toMatch(/^clock-/);
    expect(checkPair('os115-nani-math-g2-1', '第3單元 幾公分')).toBe('measure-ruler');
    expect(checkPair('os115-nani-math-g2-1', '第6單元 兩步驟的加減')).toMatch(/^bm-/);
    expect(checkPair('os115-nani-math-g3-1', '第7單元 公升和毫升')).toMatch(/^(measure-|math-t3-units)/);
    expect(checkPair('os115-kanghsuan-math-g5-2', 'ch7 表面積')).toBe('math-g5-volume-prisms');
    expect(checkPair('os115-nani-math-g5-1', '第6單元 異分母分數的加減')).toBe('math-g5-unlike-fractions');
    expect(checkPair('os115-hanlin-science-g5-2', '第2單元 空氣與燃燒')).toBe('sci-g5-air-fire');

    // Repository sanitization round-trip preserves valid publisher + 'life' subject, strips invalid publisher
    const exported = JSON.parse(exportPlayerStateJson(renamed));
    exported.externalCourses[0].publisher = 'kanghsuan';
    exported.externalCourses[1].publisher = 'invalid-publisher';
    const storage = makeMemoryStorage();
    storage.setItem('questvault.player.v1', JSON.stringify(exported));
    const repo = createLocalStorageRepository(storage);
    const reloaded = repo.load();
    expect(reloaded.externalCourses?.[0].publisher).toBe('kanghsuan');
    expect(reloaded.externalCourses?.[1].subjectId).toBe('life');
    expect(reloaded.externalCourses?.[1].publisher).toBeUndefined();
    const prog = computeReturnTaiwanProgress(reloaded, '2026-12-28');
    expect(prog.bySubject.some((s) => s.subjectId === 'life')).toBe(true);
  });
});
