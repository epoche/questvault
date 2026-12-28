// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createInitialPlayerState } from '../../src/core/economy';
import {
  completeExternalLessonCheckIn,
  computeReturnTaiwanProgress,
  makeExternalScheduleQuestSetId,
  setReturnTaiwanTargetDate,
  upsertExternalCourseTrack,
} from '../../src/core/externalCourses';
import { computeTodayMissions, saveWeeklySchedule } from '../../src/core/weeklySchedule';
import { ReturnTaiwanSubjectProgressSvg } from '../../src/ui/artwork/ParentTrendSvg';
import { DelayedRecallModal } from '../../src/ui/components/DelayedRecallModal';
import { ExternalLessonCheckInModal } from '../../src/ui/components/ExternalLessonCheckInModal';
import { TodayMissionBoard } from '../../src/ui/components/TodayMissionBoard';
import { ParentExternalCoursesPanel } from '../../src/ui/views/parent/ParentExternalCoursesPanel';
import { ParentWeeklyScheduleEditor } from '../../src/ui/views/parent/ParentWeeklyScheduleEditor';

afterEach(() => {
  cleanup();
});

describe('Return-to-Taiwan External Courses, Voice Teach-Back & 3-Tier Delayed Review UI', () => {
  it('renders ExternalLessonCheckInModal with text fallback, self-rating, and Escape close', async () => {
    const course = {
      id: 'c-zh-1',
      platformName: 'OneStudy+',
      subjectId: 'chinese' as const,
      gradeLevel: 'g3-1' as const,
      title: 'OneStudy+ 小三上國語',
      baseUrl: 'https://live-study.oneclass.com.tw/',
      lessonsPerWeek: 2,
      createdAt: '2026-12-28T08:00:00Z',
      updatedAt: '2026-12-28T08:00:00Z',
      lessons: [{ id: 'l-1', title: '第 1 課：譬喻修辭' }],
    };
    const onClose = vi.fn();
    const onSubmit = vi.fn(() => ({
      awardedTokens: 25,
      dailyCapReached: false,
      alreadyRewarded: false,
    }));

    render(
      <ExternalLessonCheckInModal
        course={course}
        lesson={course.lessons[0]}
        onClose={onClose}
        onSubmitCheckIn={onSubmit}
      />,
    );

    expect(screen.getByTestId('external-checkin-modal')).toBeTruthy();
    const submitBtn = screen.getByTestId('ext-checkin-submit-btn') as HTMLButtonElement;
    expect(submitBtn.disabled).toBe(true);

    // Type teach-back note fallback
    const textarea = screen.getByLabelText(/一句話重點筆記/);
    fireEvent.change(textarea, { target: { value: '把月亮比喻成香蕉就是譬喻法！' } });
    expect(submitBtn.disabled).toBe(false);

    fireEvent.click(submitBtn);
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
      expect(screen.getByTestId('external-checkin-done')).toBeTruthy();
    });

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('supports both Tier-2 custom flashcards and Tier-3 blind recall in DelayedRecallModal', async () => {
    const onComplete = vi.fn(() => ({ awardedTokens: 20, alreadyCompleted: false }));
    const onClose = vi.fn();

    // Tier 2: Custom Flashcards
    const { unmount } = render(
      <DelayedRecallModal
        review={{
          id: 'dr-t2',
          mode: 'custom-flashcards',
          questSetId: 'dr:dr-t2',
          subjectId: 'chinese',
          title: '草船借箭 · 自訂抽考卡',
          sourceCourseId: 'c1',
          sourceCourseTitle: '小五上國語',
          sourceLessonId: 'l1',
          sourceLessonTitle: '草船借箭',
          customFlashcards: [{ prompt: '神機妙算', answer: '形容計謀高超', isVocab: false }],
          dueDate: '2026-12-28',
          createdAt: '2026-12-25T08:00:00Z',
        }}
        onClose={onClose}
        onCompleteRecall={onComplete}
      />,
    );

    expect(screen.getByTestId('delayed-flashcards-body')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /翻面核對/ }));
    fireEvent.click(screen.getByRole('button', { name: /我答對了/ }));
    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({ reviewId: 'dr-t2', flashcardScorePct: 100 }),
    );
    expect(screen.getByTestId('delayed-recall-done')).toBeTruthy();
    unmount();

    // Tier 3: Blind Recall + Day 0 note comparison
    const onComplete3 = vi.fn(() => ({ awardedTokens: 20, alreadyCompleted: false }));
    render(
      <DelayedRecallModal
        review={{
          id: 'dr-t3',
          mode: 'blind-recall',
          questSetId: 'dr:dr-t3',
          subjectId: 'chinese',
          title: '台灣溪流 · 30 秒盲考回想',
          sourceCourseId: 'c1',
          sourceCourseTitle: '小四自然',
          sourceLessonId: 'l2',
          sourceLessonTitle: '台灣溪流',
          day0TeachBackNote: '上游石頭大且有稜角，下游石頭圓滑',
          dueDate: '2026-12-28',
          createdAt: '2026-12-25T08:00:00Z',
        }}
        onClose={onClose}
        onCompleteRecall={onComplete3}
      />,
    );

    expect(screen.getByTestId('delayed-blind-recall-body')).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/文字盲考回想/), {
      target: { value: '下游石頭比較圓潤！' },
    });
    fireEvent.click(screen.getByTestId('blind-recall-submit-btn'));
    await waitFor(() => {
      expect(onComplete3).toHaveBeenCalledTimes(1);
      expect(screen.getByText(/上游石頭大且有稜角/)).toBeTruthy();
    });
  });

  it('renders external video cards, due delayed review cards, and parent-verified bonus banner on TodayMissionBoard', () => {
    const mon = new Date(2026, 11, 28, 9, 0, 0);
    let player = createInitialPlayerState('Chloe');
    player = upsertExternalCourseTrack(player, {
      id: 'ext-1',
      platformName: 'OneStudy+',
      subjectId: 'chinese',
      gradeLevel: 'g3-1',
      title: '小三國語',
      baseUrl: 'https://live-study.oneclass.com.tw/',
      lessonsPerWeek: 2,
      createdAt: mon.toISOString(),
      updatedAt: mon.toISOString(),
      lessons: [{ id: 'l-1', title: '第 1 課：譬喻修辭' }],
    });
    player = saveWeeklySchedule(player, {
      weekKey: '2026-W53',
      pace: 'light',
      createdAt: mon.toISOString(),
      updatedAt: mon.toISOString(),
      items: [
        {
          id: 'sch-ext-1',
          questSetId: makeExternalScheduleQuestSetId('ext-1', 'l-1'),
          subjectId: 'chinese',
          title: '第 1 課：譬喻修辭',
          tag: 'OneStudy+ · 國語',
          dayIndex: 1,
          source: 'external-course',
          kind: 'external',
          externalCourseId: 'ext-1',
          externalLessonId: 'l-1',
          externalPlatform: 'OneStudy+',
          externalUrl: 'https://live-study.oneclass.com.tw/',
        },
      ],
    });
    player = {
      ...player,
      pendingParentVerifiedBonus: { count: 1, tokens: 15, titles: ['第 1 課'] },
      delayedReviews: [
        {
          id: 'dr-due-1',
          mode: 'blind-recall',
          questSetId: 'dr:dr-due-1',
          subjectId: 'chinese',
          title: '台灣地形 · 30 秒盲考回想',
          sourceCourseId: 'ext-1',
          sourceCourseTitle: '小四社會',
          sourceLessonId: 'l-0',
          sourceLessonTitle: '台灣地形',
          dueDate: '2026-12-28',
          createdAt: '2026-12-25T08:00:00Z',
        },
      ],
    };

    const snap = computeTodayMissions(player, mon);
    const onOpenExt = vi.fn();
    const onOpenRecall = vi.fn();
    const onDismissBonus = vi.fn();

    render(
      <TodayMissionBoard
        snapshot={snap}
        isZh
        onLaunchMission={vi.fn()}
        onClaimDailyMissionChest={vi.fn()}
        onOpenExternalCheckIn={onOpenExt}
        onOpenDelayedRecall={onOpenRecall}
        delayedReviewsById={new Map(player.delayedReviews!.map((r) => [r.id, r]))}
        pendingParentVerifiedBonus={player.pendingParentVerifiedBonus}
        onDismissParentVerifiedBonus={onDismissBonus}
      />,
    );

    expect(screen.getByTestId('parent-verified-bonus-banner')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '收到通知' }));
    expect(onDismissBonus).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /開始 3 天驗收/ }));
    expect(onOpenRecall).toHaveBeenCalledWith('dr-due-1');

    fireEvent.click(screen.getByRole('button', { name: /看完了！60秒教爸媽/ }));
    expect(onOpenExt).toHaveBeenCalledWith('ext-1', 'l-1');
  });

  it('imports G2–G5 templates, creates custom syllabus, and verifies Voice Review Inbox in ParentExternalCoursesPanel', async () => {
    let player = createInitialPlayerState('Chloe');
    player = upsertExternalCourseTrack(player, {
      id: 'ext-inbox',
      platformName: 'OneStudy+',
      subjectId: 'chinese',
      gradeLevel: 'g3-1',
      title: '小三上國語',
      lessonsPerWeek: 2,
      createdAt: '2026-12-28T08:00:00Z',
      updatedAt: '2026-12-28T08:00:00Z',
      lessons: [{ id: 'l-v1', title: '第 1 課：譬喻法' }],
    });
    player = completeExternalLessonCheckIn(player, {
      courseId: 'ext-inbox',
      lessonId: 'l-v1',
      selfRating: 'got-it',
      teachBackNote: '用像、好像來比喻兩件東西',
      quizScore: 100,
    }).state;

    const onUpsert = vi.fn();
    const onReview = vi.fn();
    const onSync = vi.fn();

    render(
      <ParentExternalCoursesPanel
        player={player}
        onUpsertCourse={onUpsert}
        onDeleteCourse={vi.fn()}
        onUpdateCoursePace={vi.fn()}
        onToggleSkipLesson={vi.fn()}
        onRemoveLesson={vi.fn()}
        onUpdateLessonFlashcards={vi.fn()}
        onSetReturnTargetDate={vi.fn()}
        onReviewExternalLesson={onReview}
        onApplyCoursesToWeeklySchedule={onSync}
      />,
    );

    // Voice Review Inbox renders and triggers parent verification
    expect(screen.getByTestId('parent-voice-review-inbox')).toBeTruthy();
    fireEvent.click(screen.getByTestId('verify-mastered-btn-l-v1'));
    expect(onReview).toHaveBeenCalledWith('ext-inbox', 'l-v1', 'verified-mastered');

    // Open G2–G5 Taiwan 3-publisher template drawer: defaults to 南一版 (OneStudy+ 115)
    fireEvent.click(screen.getByTestId('toggle-tw-templates-btn'));
    const naniImportBtn = await waitFor(
      () => screen.getByTestId('import-tpl-os115-nani-chinese-g2-1'),
      { timeout: 5000 },
    );
    expect(screen.getByText(/L01 打招呼/)).toBeTruthy();
    fireEvent.click(naniImportBtn);
    await waitFor(() => {
      expect(onUpsert).toHaveBeenCalledTimes(1);
    });

    // Switch to 康軒版 & 翰林版 and verify verbatim OneStudy+ 115 chapters appear
    fireEvent.click(screen.getByTestId('tpl-publisher-kanghsuan'));
    expect(screen.getByTestId('import-tpl-os115-kanghsuan-chinese-g3-1')).toBeTruthy();
    expect(screen.getByText(/L01 字的小旅行/)).toBeTruthy();

    fireEvent.click(screen.getByTestId('tpl-publisher-hanlin'));
    expect(screen.getByTestId('import-tpl-os115-hanlin-chinese-g5-2')).toBeTruthy();
    expect(screen.getByText(/L01 鵝鑾鼻詩/)).toBeTruthy();

    // Switch to 108 課綱通用 tab
    fireEvent.click(screen.getByTestId('tpl-publisher-generic'));
    expect(screen.getByTestId('import-tpl-tw-zh-g2-1')).toBeTruthy();

    // Open custom syllabus drawer and paste custom lessons
    fireEvent.click(screen.getByTestId('toggle-custom-syllabus-btn'));
    fireEvent.change(screen.getByTestId('custom-syllabus-textarea'), {
      target: { value: '第 1 課：草船借箭 | 神機妙算、疑惑' },
    });
    fireEvent.click(screen.getByTestId('submit-custom-syllabus-btn'));
    await waitFor(() => {
      expect(onUpsert).toHaveBeenCalledTimes(2);
    });
  });

  it('renders Grade 6 templates, 3-year realistic pacing alert, blueprint controls, dual-instance subject SVG isolation, and Planner alert', async () => {
    let player = createInitialPlayerState('Chloe');
    player = setReturnTaiwanTargetDate(player, '2029-12-28', '2026-12-28');
    const onSetTarget = vi.fn();
    const onUpdateBlueprint = vi.fn();
    const onApplyPaces = vi.fn();

    const { unmount } = render(
      <ParentExternalCoursesPanel
        player={player}
        onUpsertCourse={vi.fn()}
        onDeleteCourse={vi.fn()}
        onUpdateCoursePace={vi.fn()}
        onToggleSkipLesson={vi.fn()}
        onRemoveLesson={vi.fn()}
        onUpdateLessonFlashcards={vi.fn()}
        onSetReturnTargetDate={onSetTarget}
        onUpdateBlueprint={onUpdateBlueprint}
        onApplyRecommendedPaces={onApplyPaces}
        onReviewExternalLesson={vi.fn()}
      />,
    );

    // Pacing alert & subject progress SVG chart immediately appear when target date is set
    expect(screen.getByTestId('return-taiwan-pacing-alert').textContent).toContain('實際有效排課');
    expect(screen.getByTestId('return-taiwan-subject-chart')).toBeTruthy();

    // Quick 3-year target preset & buffer preset callbacks fire cleanly
    fireEvent.click(screen.getByTestId('return-tw-preset-3y'));
    expect(onSetTarget).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('rt-buffer-relaxed'));
    expect(onUpdateBlueprint).toHaveBeenCalledWith({ bufferPreset: 'relaxed' });

    fireEvent.click(screen.getByTestId('rt-mode-imported-only'));
    expect(onUpdateBlueprint).toHaveBeenCalledWith({ mode: 'imported-only' });

    // Open template drawer and filter to 小六 (g6)
    fireEvent.click(screen.getByTestId('toggle-tw-templates-btn'));
    const g6Pill = await waitFor(() => screen.getByTestId('tpl-grade-g6'), { timeout: 5000 });
    fireEvent.click(g6Pill);
    await waitFor(() => {
      expect(screen.getByTestId('import-tpl-os115-nani-chinese-g6-1')).toBeTruthy();
      expect(screen.getByText(/L01 在天晴了的時候/)).toBeTruthy();
    });
    unmount();

    // Dual-instance ReturnTaiwanSubjectProgressSvg useId() isolation test
    const summary = computeReturnTaiwanProgress(player, '2026-12-28');
    const { container, unmount: unmountSvg } = render(
      <div>
        <ReturnTaiwanSubjectProgressSvg summary={summary} />
        <ReturnTaiwanSubjectProgressSvg summary={summary} />
      </div>,
    );
    const idNodes = Array.from(container.querySelectorAll('[id]'));
    expect(idNodes.length).toBeGreaterThanOrEqual(8);
    const ids = idNodes.map((n) => n.getAttribute('id'));
    expect(new Set(ids).size).toBe(ids.length);
    unmountSvg();

    // ParentWeeklyScheduleEditor displays live Return-to-Taiwan pacing alert above Mon-Fri grid
    render(<ParentWeeklyScheduleEditor player={player} onApplyRecommendedPaces={onApplyPaces} />);
    expect(screen.getByTestId('planner-return-taiwan-alert').textContent).toContain('有效排課剩');
  });
});
