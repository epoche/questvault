// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createInitialPlayerState } from '../../src/core/economy';
import { getIsoWeekKey } from '../../src/core/playerHelpers';
import { hashParentPin } from '../../src/core/playerHelpers';
import type { PlayerState, WeeklyReportEmailConfig, WeeklySchedule } from '../../src/core/types';
import { saveWeeklySchedule } from '../../src/core/weeklySchedule';
import { ParentView } from '../../src/ui/views/ParentView';
import { ParentWeeklyScheduleEditor } from '../../src/ui/views/parent/ParentWeeklyScheduleEditor';
import { WeeklyReportModal } from '../../src/ui/components/WeeklyReportModal';

afterEach(() => {
  cleanup();
  document.body.classList.remove('qv-printing-report');
  vi.restoreAllMocks();
});

function buildPlayerWithMixedSchedule(): PlayerState {
  const now = new Date();
  const weekKey = getIsoWeekKey(now);
  const sched: WeeklySchedule = {
    weekKey,
    pace: 'steady',
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    items: [
      {
        id: 'qv-1',
        questSetId: 'en-g4-1',
        subjectId: 'english',
        title: 'QuestVault 英文閱讀單元',
        dayIndex: 1,
        source: 'auto',
      },
      {
        id: 'os-1',
        questSetId: 'ext:c1:l1',
        subjectId: 'chinese',
        title: 'OneStudy+ 國語第一課影片',
        dayIndex: 1,
        source: 'external-course',
        kind: 'external',
        externalCourseId: 'c1',
        externalLessonId: 'l1',
      },
    ],
  };
  return saveWeeklySchedule(createInitialPlayerState('Mina'), sched);
}

describe('Parent 5-Tab Layout, Schedule Source Filter & WeeklyReportModal UI', () => {
  it('renders 5 dedicated Parent Corner tabs including standalone OneStudy+ tab and keeps Planner uncluttered', () => {
    let player = buildPlayerWithMixedSchedule();
    player = {
      ...player,
      parentPinHash: hashParentPin('1234'),
    };

    render(
      <ParentView
        player={player}
        onExit={vi.fn()}
        onStartEnglishRun={vi.fn()}
        onStartChineseRun={vi.fn()}
        onOpenCustomImporter={vi.fn()}
        onDeleteCustomSet={vi.fn()}
        onSetParentPin={vi.fn()}
        onUpsertExternalCourse={vi.fn()}
        onDeleteExternalCourse={vi.fn()}
        onUpdateExternalCoursePace={vi.fn()}
        onToggleSkipExternalLesson={vi.fn()}
        onRemoveExternalLesson={vi.fn()}
        onUpdateExternalLessonFlashcards={vi.fn()}
        onSetReturnTaiwanTargetDate={vi.fn()}
        onReviewExternalLesson={vi.fn()}
        onUpdateWeeklyReportEmailConfig={vi.fn()}
      />,
    );

    // Unlock ParentPinGate deterministically with saved 4-digit PIN
    const pinInput = screen.getByLabelText('家長 4 位數 PIN 碼');
    fireEvent.change(pinInput, { target: { value: '1234' } });
    fireEvent.click(screen.getByText('解鎖進入'));

    // All 5 tabs exist
    expect(screen.getByTestId('parent-tab-overview')).toBeTruthy();
    expect(screen.getByTestId('parent-tab-onestudy')).toBeTruthy();
    expect(screen.getByTestId('parent-tab-planner')).toBeTruthy();
    expect(screen.getByTestId('parent-tab-activity')).toBeTruthy();
    expect(screen.getByTestId('parent-tab-settings')).toBeTruthy();

    // Switch to standalone OneStudy+ tab -> shows ParentExternalCoursesPanel
    fireEvent.click(screen.getByTestId('parent-tab-onestudy'));
    expect(screen.getByTestId('parent-tab-panel-onestudy')).toBeTruthy();
    expect(screen.getByTestId('parent-return-taiwan-hub')).toBeTruthy();

    // Switch to Planner tab -> shows weekly schedule WITHOUT external courses stacked on top
    fireEvent.click(screen.getByTestId('parent-tab-planner'));
    expect(screen.getByTestId('parent-tab-panel-planner')).toBeTruthy();
    expect(screen.getByTestId('parent-weekly-schedule-section')).toBeTruthy();
    expect(screen.queryByTestId('parent-return-taiwan-hub')).toBeNull();

    // Open WeeklyReportModal from header button
    fireEvent.click(screen.getByTestId('open-weekly-report-modal-btn'));
    expect(screen.getByTestId('weekly-report-modal')).toBeTruthy();
    // Single-h1 invariant preserved even while modal is open!
    expect(document.querySelectorAll('h1').length).toBe(1);
  });

  it('filters Mon–Fri schedule items by source (All / QuestVault / OneStudy+)', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-28T10:00:00'));
    try {
      const player = buildPlayerWithMixedSchedule();
      render(<ParentWeeklyScheduleEditor player={player} />);

      // Ensure current week is selected (on Fri–Sun editor defaults to next week)
      const curWeekBtn = screen.getAllByRole('button').find((b) => b.textContent?.startsWith('本週（'));
      if (curWeekBtn) fireEvent.click(curWeekBtn);

      expect(screen.getByText('QuestVault 英文閱讀單元')).toBeTruthy();
      expect(screen.getByText('OneStudy+ 國語第一課影片')).toBeTruthy();

      // Filter to QuestVault only
      fireEvent.click(screen.getByTestId('schedule-source-filter-questvault'));
      expect(screen.getByText('QuestVault 英文閱讀單元')).toBeTruthy();
      expect(screen.queryByText('OneStudy+ 國語第一課影片')).toBeNull();

      // Filter to OneStudy+ only
      fireEvent.click(screen.getByTestId('schedule-source-filter-onestudy'));
      expect(screen.queryByText('QuestVault 英文閱讀單元')).toBeNull();
      expect(screen.getByText('OneStudy+ 國語第一課影片')).toBeTruthy();

      // Back to All
      fireEvent.click(screen.getByTestId('schedule-source-filter-all'));
      expect(screen.getByText('QuestVault 英文閱讀單元')).toBeTruthy();
      expect(screen.getByText('OneStudy+ 國語第一課影片')).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('supports saving email/Apps Script settings (without slamming drawer shut), A4 print class lifecycle, typo validation, and 1-click HTML email send', async () => {
    const initialPlayer = buildPlayerWithMixedSchedule();
    let savedConfig: WeeklyReportEmailConfig | undefined;
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ ok: true }),
    } as Response);

    const { rerender, unmount } = render(
      <WeeklyReportModal
        open
        onClose={vi.fn()}
        player={initialPlayer}
        onSaveEmailConfig={(cfg) => {
          savedConfig = cfg;
        }}
        initialOpenSettings={false}
      />,
    );

    // Bug #5: body.qv-printing-report is active for the full open lifetime (supports Cmd+P too)
    expect(document.body.classList.contains('qv-printing-report')).toBe(true);

    // All 4 sections rendered
    expect(screen.getByTestId('weekly-report-section-current')).toBeTruthy();
    expect(screen.getByTestId('weekly-report-section-next-week')).toBeTruthy();
    expect(screen.getByTestId('weekly-report-section-onestudy')).toBeTruthy();
    expect(screen.getByTestId('weekly-report-section-attention')).toBeTruthy();

    // Open settings drawer from closed state (initialOpenSettings=false)
    fireEvent.click(screen.getByTestId('weekly-report-settings-toggle'));
    expect(screen.getByTestId('weekly-report-settings-panel')).toBeTruthy();

    // Bug #6: Invalid email typo blocks webhook send with explicit error (never silently drops)
    fireEvent.change(screen.getByTestId('weekly-report-recipients-input'), {
      target: { value: 'mom@example.com, dad@bad' },
    });
    fireEvent.click(screen.getByTestId('weekly-report-webhook-send-btn'));
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(screen.getByTestId('weekly-report-status-notice').textContent).toContain('dad@bad');

    // Enter valid recipients & HTTPS Apps Script URL, then save
    fireEvent.change(screen.getByTestId('weekly-report-recipients-input'), {
      target: { value: 'mom@example.com, dad@example.com' },
    });
    fireEvent.change(screen.getByTestId('weekly-report-webhook-input'), {
      target: { value: 'https://script.google.com/macros/s/test123/exec' },
    });
    fireEvent.click(screen.getByTestId('weekly-report-save-settings-btn'));

    expect(savedConfig).toEqual({
      recipients: ['mom@example.com', 'dad@example.com'],
      webhookUrl: 'https://script.google.com/macros/s/test123/exec',
    });

    // Bug #1 regression: simulate parent committing updated player.weeklyReportEmailConfig;
    // settings drawer MUST stay open and confirmation notice MUST stay visible!
    const updatedPlayer: PlayerState = {
      ...initialPlayer,
      weeklyReportEmailConfig: savedConfig,
    };
    rerender(
      <WeeklyReportModal
        open
        onClose={vi.fn()}
        player={updatedPlayer}
        onSaveEmailConfig={(cfg) => {
          savedConfig = cfg;
        }}
        initialOpenSettings={false}
      />,
    );
    expect(screen.getByTestId('weekly-report-settings-panel')).toBeTruthy();
    expect(screen.getByTestId('weekly-report-status-notice').textContent).toContain('已儲存');

    // Bug #6: Editing webhook to invalid SSRF URL blocks send instead of falling back to savedWebhookUrl
    fireEvent.change(screen.getByTestId('weekly-report-webhook-input'), {
      target: { value: 'https://127.0.0.1/exec' },
    });
    fireEvent.click(screen.getByTestId('weekly-report-webhook-send-btn'));
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(screen.getByTestId('weekly-report-status-notice').textContent).toContain('網址格式不正確');

    // Restore valid webhook URL and trigger 1-click direct HTML email send
    fireEvent.change(screen.getByTestId('weekly-report-webhook-input'), {
      target: { value: 'https://script.google.com/macros/s/test123/exec' },
    });
    fireEvent.click(screen.getByTestId('weekly-report-webhook-send-btn'));
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(1);
      expect(screen.getByTestId('weekly-report-status-notice').textContent).toContain('已成功寄出');
    });

    // Trigger A4 PDF print
    fireEvent.click(screen.getByTestId('weekly-report-print-btn'));
    expect(printSpy).toHaveBeenCalledTimes(1);
    expect(document.body.classList.contains('qv-printing-report')).toBe(true);

    // Expand 3-minute Apps Script guide
    fireEvent.click(screen.getByTestId('weekly-report-gas-guide-toggle'));
    expect(screen.getByTestId('weekly-report-gas-guide').textContent).toContain('MailApp.sendEmail');

    // Unmount removes print body class cleanly
    unmount();
    expect(document.body.classList.contains('qv-printing-report')).toBe(false);
  });
});
