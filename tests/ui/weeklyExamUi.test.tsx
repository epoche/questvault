// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MotionConfig, MotionGlobalConfig } from 'motion/react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { audioService } from '../../src/core/audio';
import { createInitialPlayerState } from '../../src/core/economy';
import { generateWeeklyOfficialExam } from '../../src/core/exam/examGenerator';
import {
  DEFAULT_WEEKLY_EXAM_CONFIG,
  WEEKLY_EXAM_PASS_STAR_DUST,
  WEEKLY_EXAM_PASS_TOKENS,
  type CustomExamQuestion,
  type WeeklyExamConfig,
} from '../../src/core/exam/examTypes';
import {
  addCustomExamQuestions,
  applyParentOralGrades,
  settlePreExamReviewPaper,
  settleWeeklyOfficialExam,
  setWeeklyExamConfig,
} from '../../src/core/exam/weeklyExamLedger';
import { getIsoWeekKey, hashParentPin } from '../../src/core/playerHelpers';
import type { ExternalCourseTrack, PlayerState } from '../../src/core/types';
import { PrintableExamModal } from '../../src/ui/components/PrintableExamModal';
import { ParentView } from '../../src/ui/views/ParentView';
import { WeeklyExamView } from '../../src/ui/views/WeeklyExamView';

let prevSkipAnimations: boolean | undefined;
beforeAll(() => {
  prevSkipAnimations = MotionGlobalConfig.skipAnimations;
  MotionGlobalConfig.skipAnimations = true;
});

afterAll(() => {
  MotionGlobalConfig.skipAnimations = prevSkipAnimations;
});

afterEach(() => {
  cleanup();
  document.body.classList.remove('qv-printing-exam');
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function buildPlayerWithBlindSpot(): { player: PlayerState; weekKey: string } {
  const now = new Date();
  const weekKey = getIsoWeekKey(now);
  const nowIso = now.toISOString();
  let player = createInitialPlayerState('Chloe');
  const course: ExternalCourseTrack = {
    id: 'course-1',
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
        id: 'l-blind-1',
        title: '第五課 台灣老街散步',
        completedAt: nowIso,
      },
      {
        id: 'l-prior-1',
        title: '第一課 先前已上過',
        priorCompleted: true,
      },
    ],
  };
  player = setWeeklyExamConfig(
    {
      ...player,
      parentPinHash: hashParentPin('1234'),
      externalCourses: [course],
      runHistory: [
        {
          id: 'run-1',
          subjectId: 'math',
          questSetId: 'math-t3-1',
          questSetTitle: 'Math Core',
          completedAt: nowIso,
          accuracyPct: 80,
          maxCombo: 4,
          tokensEarned: 35,
        },
        {
          id: 'run-2',
          subjectId: 'chinese',
          questSetId: 'sci-g4-water-cycle',
          questSetTitle: '水循環',
          completedAt: nowIso,
          accuracyPct: 70,
          maxCombo: 2,
          tokensEarned: 30,
        },
      ],
    },
    { questionCount: 12, timeLimitMinutes: 10 },
  );
  return { player, weekKey };
}

describe('Weekly Gatekeeper Exam UI — Lobby, AI Import, Review Loop, Official Timed Exam, Printable Sheet & Parent 6th Tab', () => {
  it('renders WeeklyExamView Lobby with OneStudy+ blind-spot alert and imports custom JSON via ExamAiImportModal', async () => {
    const { player, weekKey } = buildPlayerWithBlindSpot();
    const imported: CustomExamQuestion[] = [];

    render(
      <MotionConfig reducedMotion="always">
        <WeeklyExamView
          player={player}
          weekKey={weekKey}
          showZhuyin={false}
          onToggleZhuyin={vi.fn()}
          onSettleOfficialExam={(input) =>
            settleWeeklyOfficialExam(player, { ...input, todayKey: '2026-05-15' })
          }
          onSettleReviewPaper={(input) => {
            const r = settlePreExamReviewPaper(player, input);
            return { healedCount: r.healedCount, accuracyPct: r.accuracyPct };
          }}
          onGradeOralChecks={() => ({ tokensAwarded: 0, starDustAwarded: 0 })}
          onImportCustomQuestions={(qs) => {
            imported.push(...qs);
            return { addedCount: qs.length };
          }}
          onDeleteCustomQuestion={vi.fn()}
          onExit={vi.fn()}
          onGoToMarket={vi.fn()}
        />
      </MotionConfig>,
    );

    expect(screen.getByTestId('weekly-exam-lobby')).toBeTruthy();
    expect(screen.getByTestId('onestudy-blindspot-banner')).toBeTruthy();
    expect(screen.getByText(/台灣老街散步/)).toBeTruthy();
    expect(screen.queryByText(/先前已上過/)).toBeNull();

    // Open AI Import modal and import a valid JSON question
    fireEvent.click(screen.getByTestId('open-ai-exam-import-btn'));
    const textarea = await screen.findByTestId('exam-ai-json-textarea');
    fireEvent.change(textarea, {
      target: {
        value: JSON.stringify([
          {
            subjectTag: 'chinese',
            tier: 3,
            externalCourseId: 'course-1',
            externalLessonId: 'l-blind-1',
            lessonTitle: '第五課 台灣老街散步',
            prompt: '台灣老街建築常見哪一種遮雨廊道？',
            choices: ['亭仔腳（騎樓）', '玻璃帷幕', '地下鐵', '摩天輪'],
            correctIndex: 0,
            explanation: '騎樓在台語稱為亭仔腳，可遮陽避雨。',
          },
        ]),
      },
    });

    const importBtn = await screen.findByTestId('confirm-import-ai-json-btn');
    fireEvent.click(importBtn);
    expect(imported).toHaveLength(1);
    expect(imported[0].externalLessonId).toBe('l-blind-1');
  });

  it('runs Official Timed Exam end-to-end, guards active state via onExamActiveChange, settles with rewards, and merges parent oral grade', async () => {
    let { player, weekKey } = buildPlayerWithBlindSpot();
    const activeChanges: boolean[] = [];
    const stopSpeechSpy = vi.spyOn(audioService, 'stopSpeech').mockImplementation(() => {});

    const { unmount } = render(
      <MotionConfig reducedMotion="always">
        <WeeklyExamView
          player={player}
          weekKey={weekKey}
          showZhuyin={false}
          onToggleZhuyin={vi.fn()}
          onSettleOfficialExam={(input) => {
            const res = settleWeeklyOfficialExam(player, {
              ...input,
              outcomes: input.outcomes.map((o) =>
                o.question.format === 'oral-rubric' ? o : { ...o, correct: true },
              ),
              todayKey: '2026-05-15',
            });
            player = res.state;
            return res;
          }}
          onSettleReviewPaper={(input) => {
            const r = settlePreExamReviewPaper(player, input);
            player = r.state;
            return { healedCount: r.healedCount, accuracyPct: r.accuracyPct };
          }}
          onGradeOralChecks={(wk, attemptId, grades) => {
            const r = applyParentOralGrades(player, wk, attemptId, grades);
            player = r.state;
            return {
              updatedScorePct: r.updatedAttempt?.scorePct,
              passed: r.updatedAttempt?.passed,
              crown: r.updatedAttempt?.crown,
              tokensAwarded: r.tokensAwarded,
              starDustAwarded: r.starDustAwarded,
            };
          }}
          onImportCustomQuestions={(qs) => {
            const r = addCustomExamQuestions(player, qs);
            player = r.state;
            return { addedCount: r.addedCount };
          }}
          onDeleteCustomQuestion={vi.fn()}
          onExamActiveChange={(active) => activeChanges.push(active)}
          onExit={vi.fn()}
          onGoToMarket={vi.fn()}
        />
      </MotionConfig>,
    );

    // Start official timed exam
    fireEvent.click(screen.getByTestId('start-official-exam-btn'));
    expect(screen.getByTestId('weekly-exam-official-runner')).toBeTruthy();
    expect(screen.getByTestId('exam-countdown-timer')).toBeTruthy();
    expect(activeChanges).toContain(true);

    // Answer first question if MCQ
    const opt0 = screen.queryByTestId('exam-choice-0');
    if (opt0) fireEvent.click(opt0);

    // Click submit -> confirmation modal -> confirm submit
    fireEvent.click(screen.getByTestId('exam-submit-trigger-btn'));
    const confirmBtn = await screen.findByTestId('confirm-submit-exam-btn');
    fireEvent.click(confirmBtn);

    // Official summary renders with reward banner (100% earns pass + crown Star Dust = 30)
    expect(await screen.findByTestId('weekly-exam-official-summary')).toBeTruthy();
    const rewardBanner = screen.getByTestId('exam-reward-banner');
    expect(rewardBanner.textContent).toContain(`+${WEEKLY_EXAM_PASS_TOKENS}`);
    expect(rewardBanner.textContent).toContain(`+${WEEKLY_EXAM_PASS_STAR_DUST * 2}`);

    // If oral grading card is present (blind-spot lesson included), verify PIN lock then test saving parent oral grades
    const oralCard = screen.queryByTestId('parent-oral-grading-card');
    if (oralCard) {
      expect(screen.getByTestId('oral-grading-pin-gate')).toBeTruthy();
      expect(screen.queryByTestId('save-oral-grades-btn')).toBeNull();
      fireEvent.change(screen.getByTestId('oral-grade-pin-input'), { target: { value: '1234' } });
      fireEvent.click(screen.getByTestId('oral-grade-unlock-btn'));
      const passBtns = screen.getAllByRole('button', { name: /會了/ });
      expect(passBtns.length).toBeGreaterThan(0);
      fireEvent.click(passBtns[0]);
      fireEvent.click(screen.getByTestId('save-oral-grades-btn'));
      expect(await screen.findByText(/口述題評分已合併/)).toBeTruthy();
    }

    unmount();
    expect(stopSpeechSpy).toHaveBeenCalled();
  });

  it('opens PrintableExamModal, toggles print sections & Zhuyin, and cleans up body print class on unmount', () => {
    const { player, weekKey } = buildPlayerWithBlindSpot();
    const paper = generateWeeklyOfficialExam(player, { weekKey, seed: 42 });
    const onClose = vi.fn();

    const { unmount } = render(
      <PrintableExamModal
        paper={paper}
        displayName="Chloe"
        initialShowZhuyin={false}
        onClose={onClose}
      />,
    );

    expect(document.body.classList.contains('qv-printing-exam')).toBe(true);
    expect(screen.getByTestId('printable-student-sheet')).toBeTruthy();
    expect(screen.getByTestId('printable-answer-key')).toBeTruthy();

    // Toggle to student-only -> hides answer key
    fireEvent.click(screen.getByRole('button', { name: '只印學生卷' }));
    expect(screen.getByTestId('printable-student-sheet')).toBeTruthy();
    expect(screen.queryByTestId('printable-answer-key')).toBeNull();

    // Toggle to key-only -> hides student sheet, shows answer key
    fireEvent.click(screen.getByRole('button', { name: '只印解答卷' }));
    expect(screen.queryByTestId('printable-student-sheet')).toBeNull();
    expect(screen.getByTestId('printable-answer-key')).toBeTruthy();

    unmount();
    expect(document.body.classList.contains('qv-printing-exam')).toBe(false);
  });

  it('renders ParentView 6th tab (每週考卷) and updates weekly exam rules via ParentWeeklyExamPanel', async () => {
    const { player } = buildPlayerWithBlindSpot();
    const configUpdates: Partial<WeeklyExamConfig>[] = [];
    const onOpenExam = vi.fn();

    render(
      <ParentView
        player={player}
        onExit={vi.fn()}
        onStartEnglishRun={vi.fn()}
        onStartChineseRun={vi.fn()}
        onOpenCustomImporter={vi.fn()}
        onDeleteCustomSet={vi.fn()}
        onSetParentPin={vi.fn()}
        onUpdateWeeklyExamConfig={(patch) => configUpdates.push(patch)}
        onImportCustomExamQuestions={() => ({ addedCount: 0 })}
        onDeleteCustomExamQuestion={vi.fn()}
        onOpenWeeklyExam={onOpenExam}
      />,
    );

    // Unlock Parent PIN gate (1234)
    fireEvent.change(screen.getByLabelText('家長 4 位數 PIN 碼'), { target: { value: '1234' } });
    fireEvent.click(screen.getByRole('button', { name: '解鎖進入' }));

    const examTab = await screen.findByTestId('parent-tab-exam');
    fireEvent.click(examTab);

    await waitFor(() => {
      expect(screen.getByTestId('parent-weekly-exam-panel')).toBeTruthy();
    });

    // Change pass threshold to 85%
    fireEvent.click(screen.getByRole('button', { name: '85%' }));
    expect(configUpdates).toContainEqual({ passThresholdPct: 85 });

    // Launch exam for child
    fireEvent.click(screen.getByTestId('parent-launch-exam-btn'));
    expect(onOpenExam).toHaveBeenCalledWith('lobby');
  });

  it('starts Pre-Exam Review Paper and progresses through interactive feedback with hints', () => {
    const { player, weekKey } = buildPlayerWithBlindSpot();
    const onSettleReview = vi.fn(() => ({ healedCount: 2, accuracyPct: 85 }));

    render(
      <MotionConfig reducedMotion="always">
        <WeeklyExamView
          player={player}
          initialMode="review"
          weekKey={weekKey}
          showZhuyin={false}
          onToggleZhuyin={vi.fn()}
          onSettleOfficialExam={(input) =>
            settleWeeklyOfficialExam(player, {
              ...input,
              config: DEFAULT_WEEKLY_EXAM_CONFIG,
              todayKey: '2026-05-15',
            })
          }
          onSettleReviewPaper={onSettleReview}
          onGradeOralChecks={() => ({ tokensAwarded: 0, starDustAwarded: 0 })}
          onImportCustomQuestions={() => ({ addedCount: 0 })}
          onDeleteCustomQuestion={vi.fn()}
          onExit={vi.fn()}
          onGoToMarket={vi.fn()}
        />
      </MotionConfig>,
    );

    expect(screen.getByTestId('weekly-exam-review-runner')).toBeTruthy();
    const opt0 = screen.queryByTestId('review-choice-0');
    if (opt0) {
      fireEvent.click(opt0);
      expect(screen.getByTestId('review-next-btn')).toBeTruthy();
    }
  });

  it('locks Lobby PrintableExamModal to student-only (zero answer-key spoiler) while allowing answer key after official completion', async () => {
    let { player, weekKey } = buildPlayerWithBlindSpot();

    render(
      <MotionConfig reducedMotion="always">
        <WeeklyExamView
          player={player}
          weekKey={weekKey}
          showZhuyin={false}
          onToggleZhuyin={vi.fn()}
          onSettleOfficialExam={(input) => {
            const res = settleWeeklyOfficialExam(player, {
              ...input,
              outcomes: input.outcomes.map((o) =>
                o.question.format === 'oral-rubric' ? o : { ...o, correct: true },
              ),
              todayKey: '2026-05-15',
            });
            player = res.state;
            return res;
          }}
          onSettleReviewPaper={(input) => {
            const r = settlePreExamReviewPaper(player, input);
            return { healedCount: r.healedCount, accuracyPct: r.accuracyPct };
          }}
          onGradeOralChecks={(wk, attemptId, grades) => {
            const r = applyParentOralGrades(player, wk, attemptId, grades);
            player = r.state;
            return {
              updatedScorePct: r.updatedAttempt?.scorePct,
              correctCount: r.updatedAttempt?.correctCount,
              totalCount: r.updatedAttempt?.totalCount,
              passed: r.updatedAttempt?.passed,
              crown: r.updatedAttempt?.crown,
              subjectBreakdown: r.updatedAttempt?.subjectBreakdown,
              tokensAwarded: r.tokensAwarded,
              starDustAwarded: r.starDustAwarded,
            };
          }}
          onImportCustomQuestions={() => ({ addedCount: 0 })}
          onDeleteCustomQuestion={vi.fn()}
          onExit={vi.fn()}
          onGoToMarket={vi.fn()}
        />
      </MotionConfig>,
    );

    // 1. Open print modal from Lobby -> MUST lock to student-only (no answer key spoiler!)
    fireEvent.click(screen.getByTestId('lobby-open-print-btn'));
    expect(await screen.findByTestId('printable-student-sheet')).toBeTruthy();
    expect(screen.queryByTestId('printable-answer-key')).toBeNull();
    expect(screen.queryByRole('button', { name: '學生卷 + 解答卷' })).toBeNull();

    // Close modal via Escape
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByTestId('printable-student-sheet')).toBeNull();
    });

    // 2. Complete Official Exam -> summary updates oral correctCount/totalCount & allows answer-key print
    fireEvent.click(screen.getByTestId('start-official-exam-btn'));
    fireEvent.click(screen.getByTestId('exam-submit-trigger-btn'));
    fireEvent.click(await screen.findByTestId('confirm-submit-exam-btn'));
    expect(await screen.findByTestId('weekly-exam-official-summary')).toBeTruthy();

    // Verify oral grade updates correctCount / totalCount on summary screen (Bug #6 UI) after Parent PIN unlock
    const oralCard = screen.queryByTestId('parent-oral-grading-card');
    if (oralCard) {
      const beforeText = screen.getByTestId('weekly-exam-official-summary').textContent ?? '';
      expect(beforeText).toContain('11 / 11 題');
      fireEvent.change(screen.getByTestId('oral-grade-pin-input'), { target: { value: '1234' } });
      fireEvent.click(screen.getByTestId('oral-grade-unlock-btn'));
      const passBtns = screen.getAllByRole('button', { name: /會了/ });
      fireEvent.click(passBtns[0]);
      fireEvent.click(screen.getByTestId('save-oral-grades-btn'));
      expect(await screen.findByText(/12 \/ 12 題/)).toBeTruthy();
    }

    // 3. Post-exam print button DOES unlock the answer key
    fireEvent.click(screen.getByRole('button', { name: /列印本次考卷與解答/ }));
    expect(await screen.findByTestId('printable-student-sheet')).toBeTruthy();
    expect(screen.getByTestId('printable-answer-key')).toBeTruthy();
  });

  it('respects custom crownThresholdPct and hides revealMathVisualOnFeedback diagrams on student sheet (Bugs #2 & #11)', () => {
    const { player, weekKey } = buildPlayerWithBlindSpot();
    const customPlayer = setWeeklyExamConfig(player, {
      questionCount: 12,
      passThresholdPct: 80,
      crownThresholdPct: 90,
    });
    const basePaper = generateWeeklyOfficialExam(customPlayer, { weekKey, seed: 77 });
    const paperWithSpoilerGuardedMath = {
      ...basePaper,
      questions: [
        {
          id: 'math-spoiler-guard-1',
          fingerprint: 'fp-math-guard-1',
          subjectTag: 'math' as const,
          format: 'mcq' as const,
          tier: 3 as const,
          sourceReason: 'weekly-learned' as const,
          sourceBadgeZh: '數學把關',
          prompt: 'Which fraction matches 3 out of 4 equal parts?',
          mathVisual: { kind: 'fraction-bar' as const, numerator: 3, denominator: 4, color: '#2563EB' },
          revealMathVisualOnFeedback: true,
          choices: [
            { id: 'c0', label: '3/4' },
            { id: 'c1', label: '1/4' },
            { id: 'c2', label: '2/4' },
            { id: 'c3', label: '4/4' },
          ],
          correctIndex: 0,
          explanation: '3 shaded parts out of 4 equals 3/4.',
        },
        ...basePaper.questions.slice(1),
      ],
    };

    render(
      <PrintableExamModal
        paper={paperWithSpoilerGuardedMath}
        displayName="Chloe"
        initialShowZhuyin={false}
        allowAnswerKey={false}
        onClose={vi.fn()}
      />,
    );

    const sheet = screen.getByTestId('printable-student-sheet');
    expect(sheet.textContent).toContain('90%+ 特優皇冠');
    expect(sheet.textContent).not.toContain('95%+ 特優皇冠');
    // The first question has revealMathVisualOnFeedback: true -> its MathVisual SVG MUST NOT render on student sheet
    const firstArticle = sheet.querySelector('article');
    expect(firstArticle?.querySelector('svg')).toBeNull();
  });
});
