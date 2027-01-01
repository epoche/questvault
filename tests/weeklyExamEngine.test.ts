import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS, claimAchievementReward, evaluateAchievements } from '../src/core/achievements';
import { createInitialPlayerState } from '../src/core/economy';
import {
  buildOneStudyAiExamPrompt,
  parseAndValidateCustomExamJson,
} from '../src/core/exam/aiExamPrompt';
import {
  ALL_HELD_OUT_EXAM_BANK,
  generatePreExamReviewPaper,
  generateWeeklyOfficialExam,
  previewWeeklyExamCoverage,
} from '../src/core/exam/examGenerator';
import {
  buildChineseRadicalExamQuestion,
  buildDynamicMathExamQuestion,
  buildEnglishRootExamQuestion,
  buildOneStudyFlashcardExamQuestion,
  mulberry32,
} from '../src/core/exam/examTransformers';
import {
  DEFAULT_WEEKLY_EXAM_CONFIG,
  WEEKLY_EXAM_CROWN_STAR_DUST,
  WEEKLY_EXAM_MAX_RETAKES_PER_DAY,
  WEEKLY_EXAM_PASS_STAR_DUST,
  WEEKLY_EXAM_PASS_TOKENS,
  type CustomExamQuestion,
  type ExamQuestion,
} from '../src/core/exam/examTypes';
import {
  addCustomExamQuestions,
  applyParentOralGrades,
  deleteCustomExamQuestion,
  getOfficialExamRetakeEligibility,
  getWeeklyExamRecord,
  recordWeeklyMistakeEvents,
  settlePreExamReviewPaper,
  settleWeeklyOfficialExam,
  setWeeklyExamConfig,
  weekSeedFromKey,
} from '../src/core/exam/weeklyExamLedger';
import { collectWeeklyExamScope } from '../src/core/exam/weeklyScopeCollector';
import { parseCustomFlashcardsText } from '../src/core/externalCourses';
import { getMasteryKey } from '../src/core/mastery';
import { getIsoWeekKey } from '../src/core/playerHelpers';
import { exportPlayerStateJson, importPlayerStateJson } from '../src/core/repository';
import { decodeSyncCode, encodeSyncCode } from '../src/core/syncCode';
import type { ExternalCourseTrack, PlayerState } from '../src/core/types';
import {
  buildWeeklySummaryReport,
  formatWeeklyReportHtmlEmail,
  formatWeeklyReportPlainText,
} from '../src/core/weeklyReport';
import { BUILTIN_CHINESE_RHETORIC_SETS } from '../src/subjects/chinese/chineseRhetoricSets';
import { BUILTIN_LOOK_ALIKE_SETS } from '../src/subjects/chinese/lookAlikeSets';
import { BUILTIN_MEASURE_IDIOM_SETS } from '../src/subjects/chinese/measureIdiomSets';
import { BUILTIN_RADICAL_FAMILIES } from '../src/subjects/chinese/radicalFamilies';
import { CHINESE_READING_QUESTS } from '../src/subjects/chinese/readingQuests';
import { BUILTIN_SENTENCE_PATTERN_SETS } from '../src/subjects/chinese/sentencePatternSets';
import { BUILTIN_TYPO_PUNCTUATION_SETS } from '../src/subjects/chinese/typoPunctuationSets';
import { BUILTIN_FIGURATIVE_SETS } from '../src/subjects/english/figurativeSets';
import { ENGLISH_GRAMMAR_SETS } from '../src/subjects/english/grammarSets';
import { ENGLISH_READING_QUESTS } from '../src/subjects/english/readingQuests';
import { ENGLISH_ROOT_FAMILIES } from '../src/subjects/english/rootFamilies';
import { isSocialExploreVisual } from '../src/subjects/explore/exploreTypes';
import { SCIENCE_EXPLORE_UNITS } from '../src/subjects/explore/scienceUnits';
import { SOCIAL_EXPLORE_UNITS } from '../src/subjects/explore/socialUnits';
import { BUILTIN_MATH_SETS } from '../src/subjects/math/questSets';
import { ExploreScienceSvg } from '../src/ui/artwork/ExploreScienceSvg';
import { ExploreSocialSvg } from '../src/ui/artwork/ExploreSocialSvg';

function makeMidWeekPlayer(now: Date): { player: PlayerState; weekKey: string; nowIso: string } {
  const weekKey = getIsoWeekKey(now);
  const nowIso = now.toISOString();
  let player = createInitialPlayerState('Chloe');

  const externalCourse: ExternalCourseTrack = {
    id: 'course-zh-g4',
    platformName: 'OneStudy+',
    title: '康軒 小四國語上',
    publisher: 'kanghsuan',
    subjectId: 'chinese',
    gradeLevel: 'g4-1',
    lessonsPerWeek: 2,
    createdAt: nowIso,
    updatedAt: nowIso,
    lessons: [
      {
        id: 'l-prior',
        title: '第一課 先前已上過不該出題',
        priorCompleted: true,
      },
      {
        id: 'l-skipped',
        title: '第二課 已略過不該出題',
        skipped: true,
      },
      {
        id: 'l-flash',
        title: '第三課 海洋生態速記',
        completedAt: nowIso,
        customFlashcards: [
          {
            prompt: '黑潮經過台灣東岸會帶來哪種影響？',
            answer: '帶來溫暖海水與豐富魚群',
          },
          {
            prompt: '珊瑚白化主要是因為海水發生什麼變化？',
            answer: '海水溫度異常升高',
          },
        ],
      },
      {
        id: 'l-blind',
        title: '第四課 沒有配對也沒有抽考卡的盲區課',
        completedAt: nowIso,
      },
    ],
  };

  player = {
    ...player,
    subjectTiers: { english: 3, math: 3, chinese: 3 },
    externalCourses: [externalCourse],
    runHistory: [
      {
        id: 'run-en-1',
        subjectId: 'english',
        questSetId: 'en-g4-1',
        questSetTitle: 'English Core 1',
        completedAt: nowIso,
        accuracyPct: 75,
        maxCombo: 3,
        tokensEarned: 35,
      },
      {
        id: 'run-math-1',
        subjectId: 'math',
        questSetId: 'math-t3-1',
        questSetTitle: 'Math Core 1',
        completedAt: nowIso,
        accuracyPct: 85,
        maxCombo: 5,
        tokensEarned: 40,
      },
      {
        id: 'run-sci-1',
        subjectId: 'chinese',
        questSetId: 'sci-g4-water-cycle',
        questSetTitle: '水循環探險',
        completedAt: nowIso,
        accuracyPct: 70,
        maxCombo: 2,
        tokensEarned: 30,
      },
      {
        id: 'run-soc-1',
        subjectId: 'chinese',
        questSetId: 'soc-g4-taiwan-rivers',
        questSetTitle: '台灣河川探險',
        completedAt: nowIso,
        accuracyPct: 80,
        maxCombo: 4,
        tokensEarned: 30,
      },
      {
        id: 'run-zh-1',
        subjectId: 'chinese',
        questSetId: 'zh-t3-1',
        questSetTitle: '中文核心詞彙',
        completedAt: nowIso,
        accuracyPct: 75,
        maxCombo: 3,
        tokensEarned: 35,
      },
      {
        id: 'run-gram-1',
        subjectId: 'english',
        questSetId: 'en-gram-t3-1',
        questSetTitle: 'Grammar Repair 1',
        completedAt: nowIso,
        accuracyPct: 65,
        maxCombo: 2,
        tokensEarned: 25,
        assisted: true,
      },
      {
        id: 'run-logic-1',
        subjectId: 'math',
        questSetId: 'logic-spatial-cubes',
        questSetTitle: '3D 積木數數',
        completedAt: nowIso,
        accuracyPct: 75,
        maxCombo: 3,
        tokensEarned: 25,
      },
    ],
    pendingSoloChecks: {
      'en-gram-t3-1': {
        questSetId: 'en-gram-t3-1',
        title: 'Grammar Repair 1',
        subjectId: 'english',
        addedAt: nowIso,
        reason: 'guided',
      },
    },
    spellingWordFlags: {
      library: 'self-known',
      rhythm: 'need-review',
    },
    wordMastery: {
      [getMasteryKey('curious', 'english')]: {
        word: 'curious',
        subjectId: 'english',
        tier: 3,
        seen: 3,
        correctFirstTry: 1,
        missed: 2,
        usedInWriting: 0,
        lastSeenAt: nowIso,
        lastMissedAt: nowIso,
      },
      [getMasteryKey('勇氣', 'chinese')]: {
        word: '勇氣',
        subjectId: 'chinese',
        tier: 3,
        seen: 3,
        correctFirstTry: 1,
        missed: 2,
        usedInWriting: 0,
        lastSeenAt: nowIso,
        lastMissedAt: nowIso,
      },
    },
  };

  player = recordWeeklyMistakeEvents(
    player,
    [
      {
        subjectTag: 'science',
        sourceQuestId: 'sci-g4-water-cycle',
        itemKey: 'sci-g4-water-cycle-q1',
        label: '水循環',
        tier: 3,
      },
      {
        subjectTag: 'social',
        sourceQuestId: 'soc-g4-taiwan-rivers',
        itemKey: 'soc-g4-taiwan-rivers-q1',
        label: '台灣河川',
        tier: 3,
      },
      {
        subjectTag: 'english',
        sourceQuestId: 'en-gram-t3-1',
        itemKey: 'en-gram-t3-1-q1',
        label: 'Grammar 1',
        tier: 3,
      },
    ],
    nowIso,
  );

  return { player, weekKey, nowIso };
}

describe('Weekly Gatekeeper Exam — 486 Held-Out Bank Structural & Anti-Spoiler Invariants', () => {
  it('ships exactly 486 held-out questions covering 100% of all 243 static units with Pool A + Pool B pairs', () => {
    expect(ALL_HELD_OUT_EXAM_BANK).toHaveLength(486);

    const expectedUnitIds = [
      ...SCIENCE_EXPLORE_UNITS.map((u) => u.id),
      ...SOCIAL_EXPLORE_UNITS.map((u) => u.id),
      ...ENGLISH_GRAMMAR_SETS.map((s) => s.id),
      ...BUILTIN_FIGURATIVE_SETS.map((s) => s.id),
      ...ENGLISH_READING_QUESTS.map((r) => r.id),
      ...CHINESE_READING_QUESTS.map((r) => r.id),
      ...BUILTIN_SENTENCE_PATTERN_SETS.map((s) => s.id),
      ...BUILTIN_MEASURE_IDIOM_SETS.map((s) => s.id),
      ...BUILTIN_LOOK_ALIKE_SETS.map((s) => s.id),
      ...BUILTIN_TYPO_PUNCTUATION_SETS.map((s) => s.id),
      ...BUILTIN_CHINESE_RHETORIC_SETS.map((s) => s.id),
    ];
    expect(expectedUnitIds).toHaveLength(243);

    const byUnit = new Map<string, { A: number; B: number }>();
    const ids = new Set<string>();
    const prompts = new Set<string>();

    for (const q of ALL_HELD_OUT_EXAM_BANK) {
      expect(ids.has(q.id), `duplicate held-out id ${q.id}`).toBe(false);
      ids.add(q.id);

      const normPrompt = `${q.unitId}::${q.prompt.trim()}`;
      expect(prompts.has(normPrompt), `duplicate prompt in ${q.id}`).toBe(false);
      prompts.add(normPrompt);

      expect(q.prompt.trim().length).toBeGreaterThanOrEqual(8);
      expect(q.explanation.trim().length).toBeGreaterThanOrEqual(6);
      expect((q.reviewHint ?? '').trim().length).toBeGreaterThanOrEqual(4);
      expect(q.choices).toHaveLength(4);
      expect(new Set(q.choices.map((c) => c.trim())).size, `duplicate choices in ${q.id}`).toBe(4);
      expect(q.choices.every((c) => c.trim().length > 0)).toBe(true);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThanOrEqual(3);

      const rec = byUnit.get(q.unitId) ?? { A: 0, B: 0 };
      rec[q.pool] += 1;
      byUnit.set(q.unitId, rec);
    }

    for (const unitId of expectedUnitIds) {
      const pair = byUnit.get(unitId);
      expect(pair, `missing held-out pair for unit ${unitId}`).toEqual({ A: 1, B: 1 });
    }
  });

  it('renders every held-out Science & Social exploreVisual safely with revealed={false}, unique useId() in dual instances, and zero visual/caption spoilers', () => {
    const withVisuals = ALL_HELD_OUT_EXAM_BANK.filter((q) => Boolean(q.exploreVisual));
    expect(withVisuals.length).toBeGreaterThanOrEqual(85);

    for (const q of withVisuals) {
      const spec = q.exploreVisual!;
      const element = isSocialExploreVisual(spec)
        ? React.createElement(
            'div',
            null,
            React.createElement(ExploreSocialSvg, { spec, revealed: false }),
            React.createElement(ExploreSocialSvg, { spec, revealed: false }),
          )
        : React.createElement(
            'div',
            null,
            React.createElement(ExploreScienceSvg, { spec, revealed: false }),
            React.createElement(ExploreScienceSvg, { spec, revealed: false }),
          );

      const markup = renderToStaticMarkup(element);
      expect(markup).toContain('<svg');
      const ids = Array.from(markup.matchAll(/\bid="([^"]+)"/g)).map((m) => m[1]);
      expect(new Set(ids).size, `duplicate SVG id in ${q.id}`).toBe(ids.length);

      // Anti-spoiler guard: caption must never echo the exact correct choice verbatim
      const correctChoice = q.choices[q.correctIndex]?.trim() ?? '';
      const caption = (spec.caption ?? '').trim();
      if (correctChoice.length >= 2 && caption.length >= 2) {
        expect(
          caption.includes(correctChoice),
          `caption spoiler in ${q.id}: caption="${caption}" leaks answer="${correctChoice}"`,
        ).toBe(false);
      }
    }

    // Specific audit regressions (Bugs #7 & #8)
    const sci05b = ALL_HELD_OUT_EXAM_BANK.find((q) => q.id === 'ho-sci-05b');
    expect(sci05b?.exploreVisual).toBeUndefined();

    const sci08a = ALL_HELD_OUT_EXAM_BANK.find((q) => q.id === 'ho-sci-08a');
    expect(sci08a?.exploreVisual?.kind).toBe('magnet-poles');
    if (sci08a?.exploreVisual?.kind === 'magnet-poles') {
      expect(sci08a.exploreVisual.mode).not.toBe('repel-nn');
    }

    const sci11a = ALL_HELD_OUT_EXAM_BANK.find((q) => q.id === 'ho-sci-11a');
    expect(sci11a?.exploreVisual?.kind).toBe('moon-phase');
    if (sci11a?.exploreVisual?.kind === 'moon-phase') {
      expect(sci11a.exploreVisual.phase).not.toBe('full');
    }

    const soc10b = ALL_HELD_OUT_EXAM_BANK.find((q) => q.id === 'ho-soc-10b');
    expect(soc10b?.prompt).toContain('東北季風');
    expect(soc10b?.choices[1]).not.toContain('乾季');

    const zhLa14a = ALL_HELD_OUT_EXAM_BANK.find((q) => q.unitId === 'zh-la-14' && q.pool === 'A');
    expect(zhLa14a?.explanation).toContain('秝');
    expect(zhLa14a?.explanation).not.toContain('林＋止');

    const zhIdiom1a = ALL_HELD_OUT_EXAM_BANK.find((q) => q.unitId === 'zh-idiom-t1-1' && q.pool === 'A');
    expect(zhIdiom1a?.prompt).toContain('先寫完功課');
    expect(zhIdiom1a?.choices[zhIdiom1a.correctIndex]).toBe('再');

    const zhTpG5MixedB = ALL_HELD_OUT_EXAM_BANK.find(
      (q) => q.unitId === 'zh-tp-g5-mixed-1' && q.pool === 'B',
    );
    expect(zhTpG5MixedB?.prompt).not.toContain('『');
  });
});

describe('Weekly Scope Collector, Dual-Pool Non-Repetition & OneStudy+ Blind-Spot Guard', () => {
  it('strictly excludes OneStudy+ priorCompleted and skipped lessons while classifying flashcard & blind-spot lessons', () => {
    const now = new Date('2026-05-14T15:00:00Z');
    const { player, weekKey } = makeMidWeekPlayer(now);
    const scope = collectWeeklyExamScope(player, weekKey);

    const includedLessonIds = scope.oneStudyLessons.map((x) => x.lesson.id);
    expect(includedLessonIds).not.toContain('l-prior');
    expect(includedLessonIds).not.toContain('l-skipped');
    expect(includedLessonIds).toContain('l-flash');
    expect(includedLessonIds).toContain('l-blind');

    const flashEntry = scope.oneStudyLessons.find((x) => x.lesson.id === 'l-flash');
    const blindEntry = scope.oneStudyLessons.find((x) => x.lesson.id === 'l-blind');
    expect(flashEntry?.summary.coverageTier).toBe('tier2-flashcard');
    expect(blindEntry?.summary.coverageTier).toBe('tier3-blind-spot');
    expect(scope.blindSpotLessons.map((b) => b.lessonId)).toEqual(['l-blind']);
  });

  it('guarantees zero fingerprint overlap between Pool A Review Paper and Pool B Official Exam, and fresh questions on retake', () => {
    const now = new Date('2026-05-14T15:00:00Z');
    const { player, weekKey, nowIso } = makeMidWeekPlayer(now);

    const reviewPaper = generatePreExamReviewPaper(player, {
      weekKey,
      seed: weekSeedFromKey(weekKey),
      now,
    });
    expect(reviewPaper.mode).toBe('review');
    expect(reviewPaper.questions.length).toBeGreaterThanOrEqual(8);

    // Settle review paper so Pool A fingerprints are logged in seenExamQuestionFingerprints
    const afterReview = settlePreExamReviewPaper(player, {
      weekKey,
      seed: reviewPaper.seed,
      config: reviewPaper.config,
      outcomes: reviewPaper.questions.map((q) => ({ question: q, firstTryCorrect: true })),
      elapsedSec: 180,
      nowIso,
    });
    expect(afterReview.state.tokens).toBe(player.tokens); // 0 extra tokens for review paper

    const officialPaper1 = generateWeeklyOfficialExam(afterReview.state, {
      weekKey,
      seed: weekSeedFromKey(weekKey) + 11,
      now,
    });
    expect(officialPaper1.mode).toBe('official');
    expect(officialPaper1.questions.length).toBe(DEFAULT_WEEKLY_EXAM_CONFIG.questionCount);

    // Every official question strips reviewHint
    for (const q of officialPaper1.questions) {
      expect(q.reviewHint).toBeUndefined();
    }

    // Zero overlap between Pool A review and Pool B official #1
    const reviewFps = new Set(reviewPaper.questions.map((q) => q.fingerprint));
    const overlap1 = officialPaper1.questions.filter((q) => reviewFps.has(q.fingerprint));
    expect(overlap1).toHaveLength(0);

    // Settle official #1 as failed (60%), then generate official retake #2 -> fresh questions
    const afterAttempt1 = settleWeeklyOfficialExam(afterReview.state, {
      weekKey,
      seed: officialPaper1.seed,
      config: officialPaper1.config,
      outcomes: officialPaper1.questions.map((q, idx) => ({
        question: q,
        correct: idx < 12,
      })),
      elapsedSec: 420,
      timedOut: false,
      todayKey: '2026-05-14',
      nowIso,
    });
    expect(afterAttempt1.attempt.passed).toBe(false);
    expect(afterAttempt1.tokensAwarded).toBe(0);

    const officialPaper2 = generateWeeklyOfficialExam(afterAttempt1.state, {
      weekKey,
      seed: weekSeedFromKey(weekKey) + 97,
      now,
    });
    const attempt1Fps = new Set(officialPaper1.questions.map((q) => q.fingerprint));
    const repeatedNonOral = officialPaper2.questions.filter(
      (q) => q.format !== 'oral-rubric' && attempt1Fps.has(q.fingerprint),
    );
    expect(repeatedNonOral.length).toBeLessThanOrEqual(2);
  });

  it('gracefully builds a valid exam paper even on Monday with zero weekly runs (early-week fallback)', () => {
    const fresh = createInitialPlayerState('Newbie');
    const weekKey = '2026-W20';
    const coverage = previewWeeklyExamCoverage(fresh, weekKey);
    expect(coverage.usedFallbackFill).toBe(true);

    const paper = generateWeeklyOfficialExam(fresh, { weekKey, seed: 101 });
    expect(paper.questions.length).toBe(DEFAULT_WEEKLY_EXAM_CONFIG.questionCount);
    expect(paper.coverage.usedFallbackFill).toBe(true);
  });
});

describe('Non-Inflationary Economy, Once-Per-Week Lock, Daily Retake Cap, Solo Graduation & Oral Grading', () => {
  function makeSyntheticQuestions(count: number, includeOral = false): ExamQuestion[] {
    const list: ExamQuestion[] = [];
    for (let i = 0; i < count; i += 1) {
      list.push({
        id: `q-${i}`,
        fingerprint: `fp-${i}`,
        subjectTag: i === 0 ? 'english' : i === 1 ? 'spelling' : 'math',
        format: i === 1 ? 'spelling-input' : 'mcq',
        tier: 3,
        sourceReason: i === 0 ? 'solo-check' : 'weekly-learned',
        sourceBadgeZh: '測試來源',
        sourceQuestId: i === 0 ? 'en-gram-t3-1' : `math-t3-${i}`,
        prompt: `Test question ${i}`,
        ...(i === 1
          ? {
              expectedSpelling: 'library',
              masteryRef: { kind: 'spelling' as const, word: 'library' },
            }
          : {
              choices: [
                { id: `c-${i}-0`, label: 'A' },
                { id: `c-${i}-1`, label: 'B' },
                { id: `c-${i}-2`, label: 'C' },
                { id: `c-${i}-3`, label: 'D' },
              ],
              correctIndex: 0,
            }),
        explanation: 'Explanation',
      });
    }
    if (includeOral) {
      list.push({
        id: 'oral-1',
        fingerprint: 'fp-oral-1',
        subjectTag: 'onestudy',
        format: 'oral-rubric',
        tier: 3,
        sourceReason: 'onestudy-oral',
        sourceBadgeZh: 'OneStudy+ 口頭驗收',
        prompt: '請說出本課 3 個重點',
        oralGuide: {
          courseId: 'course-zh-g4',
          lessonId: 'l-blind',
          courseTitle: '康軒 小四國語上',
          lessonTitle: '第四課',
          subjectLabelZh: '國語',
          keyPoints: ['重點一', '重點二', '重點三'],
        },
        explanation: '口頭評分',
      });
    }
    return list;
  }

  it('enforces strict once-per-week pass reward, separate crown upgrade bonus, daily 2-retake cap, solo check graduation, and spelling verification', () => {
    const now = new Date('2026-05-15T10:00:00Z');
    const { player, weekKey, nowIso } = makeMidWeekPlayer(now);
    const qs = makeSyntheticQuestions(10);
    const cfg = { ...DEFAULT_WEEKLY_EXAM_CONFIG, questionCount: 12 as const };

    // Attempt 1: 80% PASS -> +40 Tokens + 15 Star Dust, graduates en-gram-t3-1 & verifies 'library'
    const res1 = settleWeeklyOfficialExam(player, {
      weekKey,
      seed: 1,
      config: cfg,
      outcomes: qs.map((q, i) => ({ question: q, correct: i < 8 })),
      elapsedSec: 300,
      timedOut: false,
      todayKey: '2026-05-15',
      nowIso,
    });
    expect(res1.attempt.passed).toBe(true);
    expect(res1.attempt.crown).toBe(false);
    expect(res1.firstPassThisWeek).toBe(true);
    expect(res1.tokensAwarded).toBe(WEEKLY_EXAM_PASS_TOKENS);
    expect(res1.starDustAwarded).toBe(WEEKLY_EXAM_PASS_STAR_DUST);
    expect(res1.state.tokens).toBe(player.tokens + WEEKLY_EXAM_PASS_TOKENS);
    expect(res1.state.starDust).toBe((player.starDust ?? 0) + WEEKLY_EXAM_PASS_STAR_DUST);
    expect(res1.clearedSoloCheckIds).toContain('en-gram-t3-1');
    expect(res1.state.pendingSoloChecks?.['en-gram-t3-1']).toBeUndefined();
    expect(res1.state.spellingWordFlags?.library).toBeUndefined();
    expect(res1.state.spellingVerifiedWords?.library?.verified).toBe(true);

    // Attempt 2 same day: 100% CROWN -> 0 extra Tokens, +15 Crown Star Dust ONLY
    const res2 = settleWeeklyOfficialExam(res1.state, {
      weekKey,
      seed: 2,
      config: cfg,
      outcomes: qs.map((q) => ({ question: q, correct: true })),
      elapsedSec: 260,
      timedOut: false,
      todayKey: '2026-05-15',
      nowIso,
    });
    expect(res2.attempt.crown).toBe(true);
    expect(res2.firstPassThisWeek).toBe(false);
    expect(res2.firstCrownThisWeek).toBe(true);
    expect(res2.tokensAwarded).toBe(0);
    expect(res2.starDustAwarded).toBe(WEEKLY_EXAM_CROWN_STAR_DUST);

    // Daily retake cap: 2 official attempts used today -> 3rd blocked today, allowed tomorrow
    const eligSameDay = getOfficialExamRetakeEligibility(res2.state, weekKey, '2026-05-15');
    expect(eligSameDay.allowed).toBe(false);
    expect(eligSameDay.usedToday).toBe(WEEKLY_EXAM_MAX_RETAKES_PER_DAY);

    const eligNextDay = getOfficialExamRetakeEligibility(res2.state, weekKey, '2026-05-16');
    expect(eligNextDay.allowed).toBe(true);

    // Attempt 3 next day (same week): 100% again -> 0 Tokens, 0 Star Dust (zero inflation!)
    const res3 = settleWeeklyOfficialExam(res2.state, {
      weekKey,
      seed: 3,
      config: cfg,
      outcomes: qs.map((q) => ({ question: q, correct: true })),
      elapsedSec: 250,
      timedOut: false,
      todayKey: '2026-05-16',
      nowIso: '2026-05-16T10:00:00Z',
    });
    expect(res3.tokensAwarded).toBe(0);
    expect(res3.starDustAwarded).toBe(0);
  });

  it('merges parent oral grading retroactively and awards once-per-week pass reward only once', () => {
    const player = createInitialPlayerState('Chloe');
    const weekKey = '2026-W20';
    // 4 auto questions: 3/4 = 75% (below 80%), plus 1 oral question ungraded initially
    const qs = makeSyntheticQuestions(4, true);
    const res1 = settleWeeklyOfficialExam(player, {
      weekKey,
      seed: 10,
      config: DEFAULT_WEEKLY_EXAM_CONFIG,
      outcomes: qs.map((q, i) => ({
        question: q,
        correct: q.format === 'oral-rubric' ? false : i < 3,
      })),
      elapsedSec: 200,
      timedOut: false,
      todayKey: '2026-05-15',
      nowIso: '2026-05-15T10:00:00Z',
    });
    expect(res1.attempt.scorePct).toBe(75);
    expect(res1.attempt.passed).toBe(false);
    expect(res1.tokensAwarded).toBe(0);

    // Parent grades oral-1 as 'pass' -> (3 + 1) / (4 + 1) = 80% -> PASS!
    const graded = applyParentOralGrades(
      res1.state,
      weekKey,
      res1.attempt.id,
      { 'oral-1': 'pass' },
      '2026-05-15T10:05:00Z',
    );
    expect(graded.updatedAttempt?.scorePct).toBe(80);
    expect(graded.updatedAttempt?.passed).toBe(true);
    expect(graded.tokensAwarded).toBe(WEEKLY_EXAM_PASS_TOKENS);
    expect(graded.starDustAwarded).toBe(WEEKLY_EXAM_PASS_STAR_DUST);

    // Re-grading again must NOT double-award tokens or Star Dust
    const gradedAgain = applyParentOralGrades(
      graded.state,
      weekKey,
      res1.attempt.id,
      { 'oral-1': 'pass' },
      '2026-05-15T10:06:00Z',
    );
    expect(gradedAgain.tokensAwarded).toBe(0);
    expect(gradedAgain.starDustAwarded).toBe(0);
  });

  it('unlocks and claims the 3 new Weekly Exam milestone achievements across multi-week passes and crowns', () => {
    expect(ACHIEVEMENTS).toHaveLength(47);
    let state = createInitialPlayerState('Chloe');
    const qs = makeSyntheticQuestions(4);

    for (const wk of ['2026-W17', '2026-W18', '2026-W19', '2026-W20']) {
      const settled = settleWeeklyOfficialExam(state, {
        weekKey: wk,
        seed: weekSeedFromKey(wk),
        config: DEFAULT_WEEKLY_EXAM_CONFIG,
        outcomes: qs.map((q) => ({ question: q, correct: true })),
        elapsedSec: 200,
        timedOut: false,
        todayKey: '2026-05-15',
      });
      state = settled.state;
    }

    const statuses = evaluateAchievements(state);
    expect(statuses.find((s) => s.def.id === 'weekly-exam-first-pass')?.unlocked).toBe(true);
    expect(statuses.find((s) => s.def.id === 'weekly-exam-4-weeks')?.unlocked).toBe(true);
    expect(statuses.find((s) => s.def.id === 'weekly-exam-crown-3')?.unlocked).toBe(true);

    const claim = claimAchievementReward(state, 'weekly-exam-first-pass');
    expect(claim.ok).toBe(true);
    if (claim.ok) {
      expect(claim.rewardType).toBe('starDust');
      expect(claim.rewardAmount).toBe(20);
      expect(claimAchievementReward(claim.state, 'weekly-exam-first-pass').ok).toBe(false);
    }
  });
});

describe('AI Exam Prompt, Safe JSON Importer, Sanitization, Sync Code & Weekly Report', () => {
  it('generates targeted OneStudy+ AI prompts and safely parses/validates fenced JSON while warning on Simplified chars', () => {
    const prompt = buildOneStudyAiExamPrompt({
      displayName: 'Chloe',
      weekKey: '2026-W20',
      blindSpotLessons: [
        {
          courseId: 'c1',
          courseTitle: '康軒 小四國語上',
          lessonId: 'l4',
          lessonTitle: '第四課 海洋筆記',
          subjectLabelZh: '國語',
          gradeLabelZh: '小四',
          publisherLabelZh: '康軒',
          coverageTier: 'tier3-blind-spot',
          flashcardCount: 0,
          customQuestionCount: 0,
          needsReview: false,
        },
      ],
    });
    expect(prompt).toContain('courseId: "c1"');
    expect(prompt).toContain('lessonId: "l4"');
    expect(prompt).toContain('第四課 海洋筆記');

    const validJson = [
      '```json',
      JSON.stringify([
        {
          subjectTag: 'chinese',
          tier: 3,
          externalCourseId: 'c1',
          externalLessonId: 'l4',
          lessonTitle: '第四課 海洋筆記',
          prompt: '這篇文章主要想告訴我們什麼保護海洋的做法？',
          choices: ['減少使用免洗塑膠', '把垃圾倒進海裡', '捕捉所有小魚', '開採珊瑚礁'],
          correctIndex: 0,
          explanation: '減少免洗塑膠能避免海龜誤食。',
        },
      ]),
      '```',
    ].join('\n');

    const parsed = parseAndValidateCustomExamJson(validJson);
    expect(parsed.ok).toBe(true);
    expect(parsed.questions).toHaveLength(1);
    expect(parsed.warnings).toHaveLength(0);

    // Simplified character triggers warning (using Unicode escape \u8FD9)
    const simpJson = JSON.stringify([
      {
        subjectTag: 'chinese',
        tier: 3,
        prompt: `\u8FD9是一個測試題目嗎？請問答案是什麼？`,
        choices: ['甲', '乙', '丙', '丁'],
        correctIndex: 1,
        explanation: '這是測試詳解。',
      },
    ]);
    const simpRes = parseAndValidateCustomExamJson(simpJson);
    expect(simpRes.ok).toBe(true);
    expect(simpRes.warnings.length).toBeGreaterThan(0);

    // Duplicate choices rejected
    const badRes = parseAndValidateCustomExamJson(
      JSON.stringify([
        {
          subjectTag: 'math',
          prompt: '1 + 1 = ?',
          choices: ['2', '2', '3', '4'],
          correctIndex: 0,
          explanation: '1+1=2',
        },
      ]),
    );
    expect(badRes.ok).toBe(false);
    expect(badRes.errors.length).toBeGreaterThan(0);
  });

  it('sanitizes tampered exam fields, round-trips v1/v2 JSON & QV1 sync code, and includes Section 5 in Weekly Report', async () => {
    const now = new Date('2026-05-15T12:00:00Z');
    let { player, weekKey } = makeMidWeekPlayer(now);
    player = setWeeklyExamConfig(player, {
      questionCount: 15,
      timeLimitMinutes: 20,
      passThresholdPct: 85,
      crownThresholdPct: 95,
    });
    const customQ: CustomExamQuestion = {
      id: 'cq-1',
      subjectTag: 'onestudy',
      tier: 3,
      externalCourseId: 'course-zh-g4',
      externalLessonId: 'l-blind',
      lessonTitle: '第四課',
      prompt: '這堂課的核心重點是什麼？',
      choices: ['核心重點一', '錯誤干擾項二', '錯誤干擾項三', '錯誤干擾項四'],
      correctIndex: 0,
      explanation: '詳解說明。',
      createdAt: now.toISOString(),
    };
    player = addCustomExamQuestions(player, [customQ]).state;
    expect(player.customExamQuestions).toHaveLength(1);

    // Round-trip through export + importPlayerStateJson with tampered field
    const rawJson = JSON.parse(exportPlayerStateJson(player));
    const imported = importPlayerStateJson(
      JSON.stringify({
        ...rawJson,
        weeklyExamConfig: {
          ...rawJson.weeklyExamConfig,
          questionCount: 999, // tampered invalid -> falls back to default 20
        },
      }),
    );
    expect(imported.ok).toBe(true);
    if (!imported.ok) return;
    expect(imported.state.weeklyExamConfig?.questionCount).toBe(20);
    expect(imported.state.weeklyExamConfig?.passThresholdPct).toBe(85);
    expect(imported.state.customExamQuestions).toHaveLength(1);

    // Delete custom question works cleanly
    const deleted = deleteCustomExamQuestion(imported.state, 'cq-1');
    expect(deleted.customExamQuestions ?? []).toHaveLength(0);

    // QV1 sync code roundtrip preserves config & custom questions cleanly
    const code = await encodeSyncCode(player);
    const decoded = await decodeSyncCode(code);
    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.state.weeklyExamConfig?.passThresholdPct).toBe(85);
      expect(decoded.state.customExamQuestions).toHaveLength(1);
      expect(getWeeklyExamRecord(decoded.state, weekKey)).toBeUndefined();
    }

    // Weekly Report includes Section 5
    const report = buildWeeklySummaryReport(player, now);
    expect(report.weeklyExam.passThresholdPct).toBe(85);
    expect(report.weeklyExam.totalPassedWeeks).toBe(0);
    expect(formatWeeklyReportPlainText(report)).toContain('【五、本週把關考卷紀錄】');
    expect(formatWeeklyReportHtmlEmail(report)).toContain('五、本週把關考卷紀錄');
  });
});

describe('White-Box Audit Regressions (Bugs #1, #5, #6, #9, #10)', () => {
  it('Bug #1: buildDynamicMathExamQuestion aligns visual, reveal flag, and explanation with wordProblem vs sprint mode', () => {
    const mathSet = BUILTIN_MATH_SETS.find((s) =>
      s.items.some((item) => item.wordProblemPrompt && item.wordProblemVisual && item.sprintVisual),
    );
    expect(mathSet).toBeTruthy();
    if (!mathSet) return;
    const skill = mathSet.items.find(
      (item) => item.wordProblemPrompt && item.wordProblemVisual && item.sprintVisual,
    )!;

    const officialQ = buildDynamicMathExamQuestion(
      skill,
      mathSet.id,
      mathSet.title,
      1,
      'official',
      'weekly-learned',
      '數學把關',
      mulberry32(123),
      new Set(),
    );
    expect(officialQ.revealMathVisualOnFeedback).toBe(false);
    expect(officialQ.reviewHint).toBeUndefined();
    expect(officialQ.explanation.length).toBeGreaterThan(0);

    // Also test a skill with revealVisualOnFeedback: true and NO wordProblemVisual
    const sprintGuardedSet = BUILTIN_MATH_SETS.find((s) =>
      s.items.some((item) => item.revealVisualOnFeedback === true && !item.wordProblemVisual),
    );
    if (sprintGuardedSet) {
      const guardedSkill = sprintGuardedSet.items.find(
        (item) => item.revealVisualOnFeedback === true && !item.wordProblemVisual,
      )!;
      const officialNoVisual = buildDynamicMathExamQuestion(
        guardedSkill,
        sprintGuardedSet.id,
        sprintGuardedSet.title,
        2,
        'official',
        'weekly-learned',
        '數學把關',
        mulberry32(456),
        new Set(),
      );
      // Must NOT leak sprintVisual onto a word problem that has no wordProblemVisual
      expect(officialNoVisual.mathVisual).toBeUndefined();

      const reviewWithSprint = buildDynamicMathExamQuestion(
        guardedSkill,
        sprintGuardedSet.id,
        sprintGuardedSet.title,
        3,
        'review',
        'weekly-learned',
        '數學複習',
        mulberry32(456),
        new Set(),
      );
      expect(reviewWithSprint.revealMathVisualOnFeedback).toBe(true);
      expect(reviewWithSprint.reviewHint).toContain(sprintGuardedSet.title);
    }
  });

  it('Bug #5: buildOneStudyFlashcardExamQuestion excludes same-lesson vocab siblings from distractors and never leaks the answer in speakText', () => {
    const course: ExternalCourseTrack = {
      id: 'ext-zh-1',
      platformName: 'OneStudy+',
      title: '南一 小四國語上',
      publisher: 'nani',
      subjectId: 'chinese',
      gradeLevel: 'g4-1',
      lessonsPerWeek: 2,
      createdAt: '2026-05-10T00:00:00Z',
      updatedAt: '2026-05-10T00:00:00Z',
      lessons: [],
    };
    const siblingCards = [
      { prompt: '星辰圖鑑', answer: '星辰圖鑑', isVocab: true },
      { prompt: '晨露微光', answer: '晨露微光', isVocab: true },
      { prompt: '碧波蕩漾', answer: '碧波蕩漾', isVocab: true },
      { prompt: '彩霞滿天', answer: '彩霞滿天', isVocab: true },
    ];
    const lesson = {
      id: 'les-1',
      title: '第一課 山海之間',
      completedAt: '2026-05-12T00:00:00Z',
      customFlashcards: siblingCards,
    };

    const q = buildOneStudyFlashcardExamQuestion(
      course,
      lesson,
      siblingCards[0],
      siblingCards,
      1,
      'official',
      mulberry32(99),
    );
    const choiceLabels = (q.choices ?? []).map((c) => c.label);
    expect(choiceLabels).toHaveLength(4);
    expect(choiceLabels[q.correctIndex ?? 0]).toBe('星辰圖鑑');
    // Same-lesson sibling words MUST NEVER appear as distractors (prevents multi-correct ambiguity)
    expect(choiceLabels).not.toContain('晨露微光');
    expect(choiceLabels).not.toContain('碧波蕩漾');
    expect(choiceLabels).not.toContain('彩霞滿天');
    // speakText must NEVER leak the exact answer word verbatim
    expect(q.speakText ?? '').not.toContain('星辰圖鑑');

    // Built-in catalog word delegates to isomorphic vocab question
    const builtinCard = { prompt: '勇氣', answer: '勇氣', isVocab: true };
    const delegated = buildOneStudyFlashcardExamQuestion(
      course,
      lesson,
      builtinCard,
      [builtinCard],
      2,
      'official',
      mulberry32(77),
    );
    expect(delegated.subjectTag).toBe('onestudy');
    expect(delegated.choices).toHaveLength(4);

    // Bug #5-R: real parseCustomFlashcardsText & starter-template boilerplate answer strings must NEVER
    // be treated as definitions or allow same-lesson siblings back into distractors
    const parsedVocabCards = parseCustomFlashcardsText('星辰圖鑑\n晨露微光\n碧波蕩漾\n彩霞滿天');
    expect(parsedVocabCards.every((c) => c.isVocab)).toBe(true);
    const parsedLesson = {
      id: 'les-parsed',
      title: '第二課 海岸風景',
      completedAt: '2026-05-12T00:00:00Z',
      customFlashcards: parsedVocabCards,
    };
    const parsedQ = buildOneStudyFlashcardExamQuestion(
      course,
      parsedLesson,
      parsedVocabCards[0],
      parsedVocabCards,
      3,
      'official',
      mulberry32(101),
    );
    expect(parsedQ.prompt).not.toContain('正確唸出這個詞彙');
    expect(parsedQ.prompt).not.toContain('根據解釋');
    const parsedChoices = (parsedQ.choices ?? []).map((c) => c.label);
    expect(parsedChoices).toContain('星辰圖鑑');
    expect(parsedChoices).not.toContain('晨露微光');
    expect(parsedChoices).not.toContain('碧波蕩漾');
    expect(parsedChoices).not.toContain('彩霞滿天');

    const starterVocabCards = [
      { prompt: '山嵐霧氣', answer: '唸出詞彙並口頭造一句話', isVocab: true },
      { prompt: '溪畔倒影', answer: '唸出詞彙並口頭造一句話', isVocab: true },
      { prompt: '林間微風', answer: '唸出詞彙並口頭造一句話', isVocab: true },
      { prompt: '古道青苔', answer: '唸出詞彙並口頭造一句話', isVocab: true },
    ];
    const starterLesson = {
      id: 'les-starter',
      title: '第三課 山林健行',
      completedAt: '2026-05-12T00:00:00Z',
      customFlashcards: starterVocabCards,
    };
    const starterQ = buildOneStudyFlashcardExamQuestion(
      course,
      starterLesson,
      starterVocabCards[0],
      starterVocabCards,
      4,
      'official',
      mulberry32(202),
    );
    expect(starterQ.prompt).not.toContain('唸出詞彙');
    expect(starterQ.prompt).not.toContain('根據解釋');
    const starterChoices = (starterQ.choices ?? []).map((c) => c.label);
    expect(starterChoices).toContain('山嵐霧氣');
    expect(starterChoices).not.toContain('溪畔倒影');
    expect(starterChoices).not.toContain('林間微風');
    expect(starterChoices).not.toContain('古道青苔');
  });

  it('Bug #6: applyParentOralGrades handles multi-oral incremental grading, blocks prototype-pollution/fake keys, and recomputes onestudy breakdown', () => {
    const player = createInitialPlayerState('Chloe');
    const weekKey = '2026-W20';
    const questions: ExamQuestion[] = [
      ...Array.from({ length: 4 }, (_, i) => ({
        id: `auto-${i}`,
        fingerprint: `fp-auto-${i}`,
        subjectTag: 'math' as const,
        format: 'mcq' as const,
        tier: 3 as const,
        sourceReason: 'weekly-learned' as const,
        sourceBadgeZh: '數學',
        prompt: `Math Q ${i}`,
        choices: [
          { id: 'a', label: '1' },
          { id: 'b', label: '2' },
          { id: 'c', label: '3' },
          { id: 'd', label: '4' },
        ],
        correctIndex: 0,
        explanation: 'exp',
      })),
      ...['oral-a', 'oral-b'].map((oid) => ({
        id: oid,
        fingerprint: `fp-${oid}`,
        subjectTag: 'onestudy' as const,
        format: 'oral-rubric' as const,
        tier: 3 as const,
        sourceReason: 'onestudy-oral' as const,
        sourceBadgeZh: 'OneStudy+ 口頭驗收',
        prompt: `Oral ${oid}`,
        oralGuide: {
          courseId: 'c1',
          lessonId: oid,
          courseTitle: '康軒 國語',
          lessonTitle: oid,
          subjectLabelZh: '國語',
          keyPoints: ['重點'],
        },
        explanation: '口頭評分',
      })),
    ];

    // 3/4 auto correct (75% < 80%) + 2 ungraded oral questions
    const settled = settleWeeklyOfficialExam(player, {
      weekKey,
      seed: 12,
      config: DEFAULT_WEEKLY_EXAM_CONFIG,
      outcomes: questions.map((q, idx) => ({
        question: q,
        correct: q.format === 'oral-rubric' ? false : idx < 3,
      })),
      elapsedSec: 180,
      timedOut: false,
      todayKey: '2026-05-15',
      nowIso: '2026-05-15T10:00:00Z',
    });

    expect(settled.attempt.oralQuestionIds).toEqual(['oral-a', 'oral-b']);
    expect(settled.attempt.subjectBreakdown.onestudy).toBeUndefined();

    // Grade oral-a + inject fake/prototype-pollution keys -> only oral-a accepted -> 4/5 = 80% PASS
    const maliciousGrades = Object.assign(Object.create(null), {
      'oral-a': 'pass',
      'fake-key': 'pass',
      __proto__: 'pass',
      constructor: 'pass',
      prototype: 'pass',
    }) as Record<string, 'pass' | 'partial' | 'miss'>;

    const step1 = applyParentOralGrades(
      settled.state,
      weekKey,
      settled.attempt.id,
      maliciousGrades,
      '2026-05-15T10:05:00Z',
    );
    expect(step1.updatedAttempt?.correctCount).toBe(4);
    expect(step1.updatedAttempt?.totalCount).toBe(5);
    expect(step1.updatedAttempt?.scorePct).toBe(80);
    expect(step1.updatedAttempt?.passed).toBe(true);
    expect(step1.updatedAttempt?.subjectBreakdown.onestudy).toEqual({ correct: 1, total: 1 });
    expect(Object.keys(getWeeklyExamRecord(step1.state, weekKey)?.oralCheckGrades ?? {})).toEqual([
      'oral-a',
    ]);
    expect(step1.tokensAwarded).toBe(WEEKLY_EXAM_PASS_TOKENS);

    // Incrementally grade oral-b as 'miss' -> 4/6 = 67%, preserves oral-a, no double reward
    const step2 = applyParentOralGrades(
      step1.state,
      weekKey,
      settled.attempt.id,
      { 'oral-b': 'miss' },
      '2026-05-15T10:06:00Z',
    );
    expect(step2.updatedAttempt?.correctCount).toBe(4);
    expect(step2.updatedAttempt?.totalCount).toBe(6);
    expect(step2.updatedAttempt?.subjectBreakdown.onestudy).toEqual({ correct: 1, total: 2 });
    expect(step2.tokensAwarded).toBe(0);
    expect(step2.starDustAwarded).toBe(0);
  });

  it('Bug #9: root and radical exam questions source distractors from the same family first and match speakText to mode', () => {
    const rootFamily = ENGLISH_ROOT_FAMILIES.find((f) => f.items.length >= 4)!;
    const rootQ = buildEnglishRootExamQuestion(
      rootFamily,
      rootFamily.items[0],
      1,
      'official',
      'weekly-learned',
      '字根把關',
      mulberry32(31),
    );
    const sameRootWords = new Set(rootFamily.items.map((it) => it.word));
    for (const c of rootQ.choices ?? []) {
      expect(sameRootWords.has(c.label)).toBe(true);
    }

    const radFamily = BUILTIN_RADICAL_FAMILIES.find((f) => f.items.length >= 4)!;
    const radItem = radFamily.items[0];
    const radQ = buildChineseRadicalExamQuestion(
      radFamily,
      radItem,
      1,
      'official',
      'weekly-learned',
      '部首把關',
      mulberry32(37),
    );
    const sameRadChars = new Set(radFamily.items.map((it) => it.char));
    for (const c of radQ.choices ?? []) {
      expect(sameRadChars.has(c.label)).toBe(true);
    }
    expect(radQ.speakText).toContain('部首線索');
    expect(radQ.speakText).not.toContain('___');
  });

  it('Bug #10: settling 12 Pre-Exam Review papers never evicts Official Exam attempts from weekly history or sanitized backups', () => {
    let state = createInitialPlayerState('Chloe');
    const weekKey = '2026-W20';
    const sampleQ: ExamQuestion = {
      id: 'q-1',
      fingerprint: 'fp-1',
      subjectTag: 'math',
      format: 'mcq',
      tier: 3,
      sourceReason: 'weekly-learned',
      sourceBadgeZh: '數學',
      prompt: '2 + 3 = ?',
      choices: [
        { id: '0', label: '5' },
        { id: '1', label: '4' },
        { id: '2', label: '6' },
        { id: '3', label: '7' },
      ],
      correctIndex: 0,
      explanation: '2 + 3 = 5',
    };

    // 1. Settle an official exam attempt first
    const officialRes = settleWeeklyOfficialExam(state, {
      weekKey,
      seed: 1,
      config: DEFAULT_WEEKLY_EXAM_CONFIG,
      outcomes: [{ question: sampleQ, correct: true }],
      elapsedSec: 120,
      timedOut: false,
      todayKey: '2026-05-15',
      nowIso: '2026-05-15T09:00:00Z',
    });
    state = officialRes.state;
    const officialAttemptId = officialRes.attempt.id;

    // 2. Settle 12 review papers afterwards
    for (let i = 0; i < 12; i += 1) {
      state = settlePreExamReviewPaper(state, {
        weekKey,
        seed: 100 + i,
        config: DEFAULT_WEEKLY_EXAM_CONFIG,
        outcomes: [{ question: sampleQ, firstTryCorrect: true }],
        elapsedSec: 60,
        nowIso: `2026-05-15T10:${String(i).padStart(2, '0')}:00Z`,
      }).state;
    }

    const rec = getWeeklyExamRecord(state, weekKey);
    expect(rec?.attempts.some((a) => a.id === officialAttemptId && a.mode === 'official')).toBe(true);
    expect(rec?.attempts.filter((a) => a.mode === 'review').length).toBeLessThanOrEqual(6);

    // 3. Round-trip through JSON export/import sanitization -> official attempt still intact
    const imported = importPlayerStateJson(exportPlayerStateJson(state));
    expect(imported.ok).toBe(true);
    if (imported.ok) {
      const recAfterImport = getWeeklyExamRecord(imported.state, weekKey);
      expect(
        recAfterImport?.attempts.some((a) => a.id === officialAttemptId && a.mode === 'official'),
      ).toBe(true);
    }
  });
});

