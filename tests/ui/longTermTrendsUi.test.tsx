// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createInitialPlayerState } from '../../src/core/economy';
import {
  completeExternalLessonCheckIn,
  reviewExternalLessonByParent,
  upsertExternalCourseTrack,
} from '../../src/core/externalCourses';
import { computeFlexibleLearningTrend } from '../../src/core/learningTrends';
import { getIsoWeekKey } from '../../src/core/playerHelpers';
import {
  saveWeeklySchedule,
  setScheduleRolloverPolicy,
  toggleDeferScheduleItemToWeekend,
} from '../../src/core/weeklySchedule';
import { FlexibleTrendSvg } from '../../src/ui/artwork/ParentTrendSvg';
import { TodayMissionBoard } from '../../src/ui/components/TodayMissionBoard';
import { ParentTrendDashboard } from '../../src/ui/views/parent/ParentTrendDashboard';
import { ParentWeeklyScheduleEditor } from '../../src/ui/views/parent/ParentWeeklyScheduleEditor';

afterEach(() => {
  cleanup();
});

function buildRichPlayer() {
  const now = new Date();
  let state = createInitialPlayerState('Chloe');
  state = upsertExternalCourseTrack(state, {
    id: 'os-zh-g4',
    platformName: 'OneStudy+',
    subjectId: 'chinese',
    gradeLevel: 'g4-1',
    title: '南一小四上國語',
    lessonsPerWeek: 2,
    createdAt: new Date(now.getTime() - 90 * 86400_000).toISOString(),
    updatedAt: now.toISOString(),
    lessons: [
      { id: 'l1', title: 'L01 走進大自然' },
      { id: 'l2', title: 'L02 星空下的願望' },
    ],
  });
  // Complete l1 40 days ago (shows in 60d/90d/180d, NOT 14d)
  const fortyDaysAgoDate = new Date(now.getTime() - 40 * 86400_000);
  state = completeExternalLessonCheckIn(state, {
    courseId: 'os-zh-g4',
    lessonId: 'l1',
    selfRating: 'got-it',
    teachBackNote: '用自己的話講完自然生態',
    quizScore: 92,
    now: fortyDaysAgoDate,
  }).state;
  state = reviewExternalLessonByParent(state, {
    courseId: 'os-zh-g4',
    lessonId: 'l1',
    decision: 'verified-mastered',
    now: fortyDaysAgoDate,
  }).state;

  // Complete l2 2 days ago (shows in 14d too)
  const twoDaysAgoDate = new Date(now.getTime() - 2 * 86400_000);
  state = completeExternalLessonCheckIn(state, {
    courseId: 'os-zh-g4',
    lessonId: 'l2',
    selfRating: 'fuzzy',
    teachBackNote: '學會看星座盤',
    now: twoDaysAgoDate,
  }).state;

  // Add QuestVault runs
  state = {
    ...state,
    runHistory: [
      {
        id: 'qv-1',
        subjectId: 'english',
        questSetId: 't3-en-1',
        questSetTitle: 'Heroic Adjectives',
        tokensEarned: 30,
        maxCombo: 5,
        accuracyPct: 95,
        completedAt: twoDaysAgoDate.toISOString(),
      },
      {
        id: 'qv-2',
        subjectId: 'math',
        questSetId: 'math-t3-u1',
        questSetTitle: 'Fractions',
        tokensEarned: 25,
        maxCombo: 4,
        accuracyPct: 85,
        completedAt: fortyDaysAgoDate.toISOString(),
      },
    ],
  };
  return state;
}

describe('Flexible Learning Trend Dashboard & Weekend Buffer UI', () => {
  it('switches between Combined, OneStudy+, QuestVault scopes and flexible 14d / 60d / 180d / custom date ranges', () => {
    const player = buildRichPlayer();
    render(<ParentTrendDashboard player={player} />);

    expect(screen.getByTestId('parent-flexible-trend-dashboard')).toBeTruthy();

    // Switch to OneStudy+ scope: in 14d only l2 (1 lesson) is inside the window
    fireEvent.click(screen.getByTestId('trend-scope-onestudy'));
    expect(screen.getByTestId('trend-kpi-ext-lessons').textContent).toContain('1 堂');

    // Switch to 近 2 個月 (60d): both l1 (40d ago) & l2 (2d ago) appear!
    fireEvent.click(screen.getByTestId('trend-preset-60d'));
    expect(screen.getByTestId('trend-kpi-ext-lessons').textContent).toContain('2 堂');

    // Switch to QuestVault scope in 60d: 2 runs
    fireEvent.click(screen.getByTestId('trend-scope-questvault'));
    expect(screen.getByTestId('trend-kpi-qv-runs').textContent).toContain('2 關');

    // Custom date range filter (narrow range far in the past -> 0 runs)
    fireEvent.change(screen.getByTestId('trend-custom-start'), { target: { value: '2025-01-01' } });
    fireEvent.change(screen.getByTestId('trend-custom-end'), { target: { value: '2025-01-15' } });
    expect(screen.getByTestId('trend-kpi-qv-runs').textContent).toContain('0 關');

    // Clearing custom date input reverts cleanly to 14d preset without leaving blank input (audit #7)
    fireEvent.change(screen.getByTestId('trend-custom-start'), { target: { value: '' } });
    expect((screen.getByTestId('trend-custom-start') as HTMLInputElement).value).not.toBe('');
    expect(screen.getByTestId('trend-kpi-qv-runs').textContent).toContain('1 關');
  });

  it('maintains strict React useId() SVG isolation across dual FlexibleTrendSvg instances', () => {
    const player = buildRichPlayer();
    const trendA = computeFlexibleLearningTrend(player, { scope: 'combined', preset: '60d' });
    const trendB = computeFlexibleLearningTrend(player, { scope: 'onestudy', preset: '180d' });

    const { container } = render(
      <div>
        <FlexibleTrendSvg trend={trendA} />
        <FlexibleTrendSvg trend={trendB} />
      </div>,
    );

    const idNodes = Array.from(container.querySelectorAll('[id]'));
    expect(idNodes.length).toBeGreaterThanOrEqual(4);
    const ids = idNodes.map((n) => n.getAttribute('id'));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('renders rollover policy switcher, 1-click weekend buffer defer, and sync summary in ParentWeeklyScheduleEditor', () => {
    const now = new Date();
    const wk = getIsoWeekKey(now);
    let player = createInitialPlayerState('Chloe');
    player = setScheduleRolloverPolicy(player, 'next-day');
    player = saveWeeklySchedule(player, {
      weekKey: wk,
      pace: 'steady',
      rolloverPolicy: 'next-day',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      items: [
        {
          id: 'item-mon',
          questSetId: 't3-en-1',
          subjectId: 'english',
          title: 'Monday English',
          dayIndex: 1,
          source: 'parent',
        },
        {
          id: 'item-tue',
          questSetId: 'math-t3-u1',
          subjectId: 'math',
          title: 'Tuesday Math',
          dayIndex: 2,
          originalDayIndex: 2,
          deferredToWeekend: true,
          source: 'parent',
        },
      ],
    });

    const onPolicy = vi.fn();
    const onDefer = vi.fn();

    render(
      <ParentWeeklyScheduleEditor
        player={player}
        onSetRolloverPolicy={onPolicy}
        onToggleDeferToWeekend={onDefer}
        focusCurrentWeekSignal={1}
        externalSyncSummary="已把 2 堂 OneStudy+ 課程排進本週（週一、週三）"
      />,
    );

    // Sync banner should be visible in status message
    expect(screen.getByText(/已把 2 堂 OneStudy\+ 課程排進本週/)).toBeTruthy();

    // Switch rollover policy to weekend-buffer
    fireEvent.click(screen.getByTestId('rollover-policy-weekend-buffer'));
    expect(onPolicy).toHaveBeenCalledWith('weekend-buffer');

    // Weekend buffer zone shows deferred item-tue
    const bufferZone = screen.getByTestId('weekend-buffer-zone');
    expect(bufferZone.textContent).toContain('Tuesday Math');

    // Clicking 🌴 週末 on Monday item calls onToggleDeferToWeekend
    fireEvent.click(screen.getByTestId('defer-weekend-btn-item-mon'));
    expect(onDefer).toHaveBeenCalledWith(wk, 'item-mon');

    // Verify helper state transition removes deferred flag cleanly
    const toggledBack = toggleDeferScheduleItemToWeekend(player, wk, 'item-tue');
    const updatedItem = toggledBack.weeklySchedules?.[wk]?.items.find((i) => i.id === 'item-tue');
    expect(updatedItem?.deferredToWeekend).toBeUndefined();
  });

  it('displays Weekend Buffer day header, explicit rollover badges, and accurate empty-day banner on TodayMissionBoard', () => {
    const onLaunch = vi.fn();

    const { unmount } = render(
      <TodayMissionBoard
        snapshot={{
          weekKey: '2026-W53',
          todayKey: '2027-01-02',
          weekday: 6,
          effectiveDay: 5,
          isWeekend: true,
          hasParentSchedule: true,
          pace: 'steady',
          rolloverPolicy: 'weekend-buffer',
          carryoverCount: 2,
          weekendBufferCount: 2,
          todayTotal: 2,
          todayCompleted: 0,
          weekTotal: 5,
          weekCompleted: 3,
          allTodayDone: false,
          chestClaimed: false,
          canClaimChest: false,
          missions: [
            {
              item: {
                id: 'wb-1',
                questSetId: 't3-zh-1',
                subjectId: 'chinese',
                title: '國語第 1 課',
                dayIndex: 2,
                originalDayIndex: 2,
                deferredToWeekend: true,
                source: 'parent',
              },
              isCarryover: true,
              rolloverReason: 'weekend-buffer',
              rolloverBadgeZh: '🌴 週末緩衝（原訂週二）',
              done: false,
              assisted: false,
            },
            {
              item: {
                id: 'wb-2',
                questSetId: 't3-en-1',
                subjectId: 'english',
                title: 'Heroic Adjectives',
                dayIndex: 1,
                originalDayIndex: 4,
                carriedFromWeekKey: '2026-W52',
                source: 'carryover',
              },
              isCarryover: true,
              rolloverReason: 'prior-week',
              rolloverBadgeZh: '🔁 上週順延（原訂 W52 週四）',
              done: false,
              assisted: false,
            },
          ],
        }}
        isZh={true}
        onLaunchMission={onLaunch}
        onClaimDailyMissionChest={vi.fn()}
      />,
    );

    expect(screen.getByText(/週末緩衝補完日/)).toBeTruthy();
    expect(screen.getByText('🌴 週末緩衝（原訂週二）')).toBeTruthy();
    expect(screen.getByText('🔁 上週順延（原訂 W52 週四）')).toBeTruthy();
    unmount();

    // Audit #4: weekday with 0 missions today because items are parked in weekend buffer must NOT claim all-week-cleared!
    render(
      <TodayMissionBoard
        snapshot={{
          weekKey: '2026-W53',
          todayKey: '2026-12-30',
          weekday: 3,
          effectiveDay: 3,
          isWeekend: false,
          hasParentSchedule: true,
          pace: 'steady',
          rolloverPolicy: 'weekend-buffer',
          carryoverCount: 0,
          weekendBufferCount: 2,
          todayTotal: 0,
          todayCompleted: 0,
          weekTotal: 5,
          weekCompleted: 1,
          allTodayDone: false,
          chestClaimed: false,
          canClaimChest: false,
          missions: [],
        }}
        isZh={true}
        onLaunchMission={onLaunch}
        onClaimDailyMissionChest={vi.fn()}
      />,
    );

    const emptyBanner = screen.getByTestId('today-missions-empty-banner');
    expect(emptyBanner.textContent).toContain('週末緩衝區');
    expect(emptyBanner.textContent).not.toContain('本週課表已全部完成');
  });
});
