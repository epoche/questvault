import { describe, expect, it } from 'vitest';
import { createInitialPlayerState, STAR_DUST_WISH_COST } from '../src/core/economy';
import {
  DEFAULT_WEEKLY_EXAM_CONFIG,
  WEEKLY_EXAM_EFFORT_STAR_DUST,
  WEEKLY_EXAM_EFFORT_TOKENS,
  WEEKLY_EXAM_PASS_STAR_DUST,
  WEEKLY_EXAM_PASS_TOKENS,
  type ExamQuestion,
} from '../src/core/exam/examTypes';
import {
  sanitizeWeeklyExamHistory,
  settleWeeklyOfficialExam,
} from '../src/core/exam/weeklyExamLedger';
import {
  resolveDelayedReviewModeForLesson,
  updateExternalLessonVerification,
  upsertExternalCourseTrack,
} from '../src/core/externalCourses';
import { buildDefaultTodayAutoMissions } from '../src/core/scheduleGenerator';

function makeDummyMcq(idx: number): ExamQuestion {
  return {
    id: `q-${idx}`,
    fingerprint: `0000000${idx.toString(16)}`.slice(-8),
    subjectTag: 'math',
    format: 'mcq',
    sourceReason: 'weekly-learned',
    sourceBadgeZh: '本週實學',
    prompt: `Question ${idx}?`,
    choices: [
      { id: 'a', label: 'A' },
      { id: 'b', label: 'B' },
      { id: 'c', label: 'C' },
      { id: 'd', label: 'D' },
    ],
    correctIndex: 0,
    explanation: 'A is right.',
  };
}

describe('Wave C3 — Parent Autopilot, Flashcard Pairing Preservation & Gentler Economy', () => {
  it('auto-slots the next unfinished OneStudy+ lesson in buildDefaultTodayAutoMissions when no weekly schedule exists', () => {
    const wed = new Date(2026, 4, 13, 10, 0, 0);
    let player = createInitialPlayerState('Chloe');
    player = upsertExternalCourseTrack(player, {
      id: 'ext-zh-auto',
      platformName: 'OneStudy+',
      subjectId: 'chinese',
      gradeLevel: 'g4-2',
      title: '康軒小四下國語',
      lessonsPerWeek: 2,
      createdAt: wed.toISOString(),
      updatedAt: wed.toISOString(),
      lessons: [
        { id: 'l1', title: '第一課 舊課', priorCompleted: true },
        { id: 'l2', title: '第二課 阿里山日出' },
      ],
    });

    const autoMissions = buildDefaultTodayAutoMissions(player, wed);
    expect(autoMissions).toHaveLength(4);
    const extMission = autoMissions.find((m) => m.kind === 'external');
    expect(extMission).toBeDefined();
    expect(extMission?.externalCourseId).toBe('ext-zh-auto');
    expect(extMission?.externalLessonId).toBe('l2');
    expect(extMission?.title).toBe('第二課 阿里山日出');
  });

  it('preserves pairedQuestSetId when custom flashcards are added, and falls back cleanly when flashcards are removed', () => {
    let player = createInitialPlayerState('Chloe');
    player = upsertExternalCourseTrack(player, {
      id: 'ext-sci',
      platformName: 'OneStudy+',
      subjectId: 'science',
      gradeLevel: 'g4-2',
      title: '小四自然',
      lessonsPerWeek: 1,
      createdAt: '2026-05-01T00:00:00Z',
      updatedAt: '2026-05-01T00:00:00Z',
      lessons: [
        {
          id: 'l1',
          title: '電路',
          pairedQuestSetId: 'sci-g4-circuits',
          pairedQuestTitle: 'Series & Parallel Circuits',
        },
      ],
    });

    const withCards = updateExternalLessonVerification(player, 'ext-sci', 'l1', {
      customFlashcards: [{ prompt: '串聯', answer: '只有一條通路' }],
    });
    const lessonWithCards = withCards.externalCourses![0].lessons[0];
    expect(lessonWithCards.pairedQuestSetId).toBe('sci-g4-circuits');
    expect(resolveDelayedReviewModeForLesson(lessonWithCards)).toBe('custom-flashcards');

    const clearedCards = updateExternalLessonVerification(withCards, 'ext-sci', 'l1', {
      customFlashcards: [],
    });
    const lessonAfterClear = clearedCards.externalCourses![0].lessons[0];
    expect(lessonAfterClear.pairedQuestSetId).toBe('sci-g4-circuits');
    expect(resolveDelayedReviewModeForLesson(lessonAfterClear)).toBe('paired-quest');
  });

  it('lowers Chroma Star Dust wish cost to 100 and awards upgradeable 65-79% Weekly Exam effort rewards without exceeding weekly cap', () => {
    expect(STAR_DUST_WISH_COST.chroma).toBe(100);

    const weekKey = '2026-W20';
    const questions = Array.from({ length: 10 }, (_, i) => makeDummyMcq(i));
    const player = createInitialPlayerState('Chloe');

    // Attempt 1: 70% (7/10) -> Effort Encouragement Reward (+20 Tokens, +5 Star Dust)
    const effortRes = settleWeeklyOfficialExam(player, {
      weekKey,
      seed: 1,
      config: DEFAULT_WEEKLY_EXAM_CONFIG,
      outcomes: questions.map((q, i) => ({ question: q, correct: i < 7 })),
      elapsedSec: 300,
      timedOut: false,
      todayKey: '2026-05-15',
      nowIso: '2026-05-15T10:00:00Z',
    });
    expect(effortRes.attempt.passed).toBe(false);
    expect(effortRes.tokensAwarded).toBe(WEEKLY_EXAM_EFFORT_TOKENS);
    expect(effortRes.starDustAwarded).toBe(WEEKLY_EXAM_EFFORT_STAR_DUST);
    expect(effortRes.state.weeklyExamHistory?.[weekKey]?.effortRewardClaimedAt).toBeTruthy();

    // Attempt 2: 70% again -> 0 additional tokens/dust (no double-farming effort reward)
    const effortRepeat = settleWeeklyOfficialExam(effortRes.state, {
      weekKey,
      seed: 2,
      config: DEFAULT_WEEKLY_EXAM_CONFIG,
      outcomes: questions.map((q, i) => ({ question: q, correct: i < 7 })),
      elapsedSec: 300,
      timedOut: false,
      todayKey: '2026-05-15',
      nowIso: '2026-05-15T11:00:00Z',
    });
    expect(effortRepeat.tokensAwarded).toBe(0);
    expect(effortRepeat.starDustAwarded).toBe(0);

    // Attempt 3: 80% pass -> upgrades cleanly by exact delta (+20 Tokens, +10 Dust), total weekly pass cap = 40 Tokens + 15 Dust!
    const passUpgrade = settleWeeklyOfficialExam(effortRepeat.state, {
      weekKey,
      seed: 3,
      config: DEFAULT_WEEKLY_EXAM_CONFIG,
      outcomes: questions.map((q, i) => ({ question: q, correct: i < 8 })),
      elapsedSec: 280,
      timedOut: false,
      todayKey: '2026-05-16',
      nowIso: '2026-05-16T10:00:00Z',
    });
    expect(passUpgrade.attempt.passed).toBe(true);
    expect(passUpgrade.tokensAwarded).toBe(WEEKLY_EXAM_PASS_TOKENS - WEEKLY_EXAM_EFFORT_TOKENS);
    expect(passUpgrade.starDustAwarded).toBe(
      WEEKLY_EXAM_PASS_STAR_DUST - WEEKLY_EXAM_EFFORT_STAR_DUST,
    );
    expect(passUpgrade.state.tokens).toBe(player.tokens + WEEKLY_EXAM_PASS_TOKENS);
    expect(passUpgrade.state.starDust).toBe((player.starDust ?? 0) + WEEKLY_EXAM_PASS_STAR_DUST);

    // Sanitizer preserves effortRewardClaimedAt across backup roundtrip
    const sanitized = sanitizeWeeklyExamHistory(passUpgrade.state.weeklyExamHistory);
    expect(sanitized?.[weekKey]?.effortRewardClaimedAt).toBeTruthy();
  });
});
