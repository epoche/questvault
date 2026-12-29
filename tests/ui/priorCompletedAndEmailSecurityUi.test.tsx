// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createInitialPlayerState } from '../../src/core/economy';
import {
  markExternalLessonsPriorCompletedUpTo,
  setCourseAllPriorCompleted,
  togglePriorCompletedExternalLesson,
  upsertExternalCourseTrack,
} from '../../src/core/externalCourses';
import {
  instantiateExternalTemplate,
  TAIWAN_EXTERNAL_COURSE_TEMPLATES,
} from '../../src/core/externalCourseTemplates';
import type { PlayerState, WeeklyReportEmailConfig } from '../../src/core/types';
import { WeeklyReportModal } from '../../src/ui/components/WeeklyReportModal';
import { ParentExternalCoursesPanel } from '../../src/ui/views/parent/ParentExternalCoursesPanel';

afterEach(() => {
  cleanup();
  document.body.classList.remove('qv-printing-report');
  vi.restoreAllMocks();
});

function buildPlayerWithCourse(): { player: PlayerState; courseId: string; lessonIds: string[] } {
  let player = createInitialPlayerState('Mina');
  const tpl = TAIWAN_EXTERNAL_COURSE_TEMPLATES.find((t) => t.id === 'os115-nani-chinese-g4-1')!;
  const track = instantiateExternalTemplate(tpl, player, '2026-12-01T08:00:00.000Z');
  player = upsertExternalCourseTrack(player, track);
  return {
    player,
    courseId: track.id,
    lessonIds: track.lessons.map((l) => l.id),
  };
}

describe('OneStudy+ Prior-Completed UI & WeeklyReportModal 3-Layer Security UI', () => {
  it('supports single toggle, mark-up-to batch, and whole-course prior-completed buttons in ParentExternalCoursesPanel', () => {
    const { player: initial, courseId, lessonIds } = buildPlayerWithCourse();
    let current = initial;

    const renderPanel = (state: PlayerState, rerenderFn?: (ui: React.ReactElement) => void) => {
      const ui = (
        <ParentExternalCoursesPanel
          player={state}
          onUpsertCourse={vi.fn()}
          onDeleteCourse={vi.fn()}
          onUpdateCoursePace={vi.fn()}
          onToggleSkipLesson={vi.fn()}
          onTogglePriorCompletedLesson={(cid, lid) => {
            current = togglePriorCompletedExternalLesson(current, cid, lid);
          }}
          onMarkLessonsPriorCompletedUpTo={(cid, lid) => {
            current = markExternalLessonsPriorCompletedUpTo(current, cid, lid);
          }}
          onSetCourseAllPriorCompleted={(cid, markDone) => {
            current = setCourseAllPriorCompleted(current, cid, markDone);
          }}
          onRemoveLesson={vi.fn()}
          onUpdateLessonFlashcards={vi.fn()}
          onSetReturnTargetDate={vi.fn()}
          onReviewExternalLesson={vi.fn()}
        />
      );
      if (rerenderFn) {
        rerenderFn(ui);
        return null;
      }
      return render(ui);
    };

    const view = renderPanel(current)!;

    // Expand lessons in the course
    fireEvent.click(screen.getByText(/展開 \d+ 單元/));

    // Toggle lesson 0 as prior completed
    fireEvent.click(screen.getByTestId(`toggle-prior-complete-${lessonIds[0]}`));
    renderPanel(current, view.rerender);
    expect(screen.getByTestId(`prior-completed-badge-${lessonIds[0]}`).textContent).toContain(
      '先前已上過',
    );

    // Click "⏫ 含前全完成" on lesson #3 (index 2)
    fireEvent.click(screen.getByTestId(`mark-up-to-${lessonIds[2]}`));
    renderPanel(current, view.rerender);
    expect(screen.getByTestId(`prior-completed-badge-${lessonIds[1]}`)).toBeTruthy();
    expect(screen.getByTestId(`prior-completed-badge-${lessonIds[2]}`)).toBeTruthy();

    // Click whole-course "整冊標為已上過"
    const wholeCourseBtn = screen.getByTestId(`course-mark-all-prior-${courseId}`);
    expect(wholeCourseBtn.textContent).toContain('整冊標為已上過');
    fireEvent.click(wholeCourseBtn);
    renderPanel(current, view.rerender);
    expect(screen.getByTestId(`course-mark-all-prior-${courseId}`).textContent).toContain(
      '取消整冊已上過',
    );
    expect(screen.getByTestId(`prior-completed-badge-${lessonIds[lessonIds.length - 1]}`)).toBeTruthy();

    // Click "取消整冊已上過" to revert cleanly
    fireEvent.click(screen.getByTestId(`course-mark-all-prior-${courseId}`));
    renderPanel(current, view.rerender);
    expect(screen.queryByTestId(`prior-completed-badge-${lessonIds[0]}`)).toBeNull();
    expect(screen.getByTestId(`course-mark-all-prior-${courseId}`).textContent).toContain(
      '整冊標為已上過',
    );
  });

  it('generates 24-char secret, embeds ALLOWED_TO & SECRET_TOKEN into Apps Script, explains Google Unverified prompt, and sends secret in POST body', async () => {
    const player = createInitialPlayerState('Mina');
    let savedConfig: WeeklyReportEmailConfig | undefined;
    const capturedBodies: Array<Record<string, unknown>> = [];

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
      capturedBodies.push(JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>);
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ ok: true }),
      } as Response;
    });

    render(
      <WeeklyReportModal
        open
        onClose={vi.fn()}
        player={player}
        onSaveEmailConfig={(cfg) => {
          savedConfig = cfg;
        }}
        initialOpenSettings
      />,
    );

    // Fill recipient email & Apps Script URL
    fireEvent.change(screen.getByTestId('weekly-report-recipients-input'), {
      target: { value: 'mom@example.com' },
    });
    fireEvent.change(screen.getByTestId('weekly-report-webhook-input'), {
      target: { value: 'https://script.google.com/macros/s/secure123/exec' },
    });

    // Click "產生 24 碼安全密鑰" -> auto-opens guide & embeds both recipient and secret in code block
    fireEvent.click(screen.getByTestId('weekly-report-generate-secret-btn'));
    const secretInput = screen.getByTestId('weekly-report-secret-input') as HTMLInputElement;
    const generatedSecret = secretInput.value;
    expect(generatedSecret).toHaveLength(24);

    const codeBlock = screen.getByTestId('weekly-report-gas-code').textContent ?? '';
    expect(codeBlock).toContain('"mom@example.com"');
    expect(codeBlock).toContain(generatedSecret);
    expect(codeBlock).toContain('MAX_PER_DAY = 5');

    // Google Unverified App FAQ is clearly visible
    const faq = screen.getByTestId('weekly-report-unverified-faq').textContent ?? '';
    expect(faq).toContain('MailApp');
    expect(faq).toContain('進階 (Advanced)');

    // Save settings includes webhookSecret
    fireEvent.click(screen.getByTestId('weekly-report-save-settings-btn'));
    expect(savedConfig).toEqual({
      recipients: ['mom@example.com'],
      webhookUrl: 'https://script.google.com/macros/s/secure123/exec',
      webhookSecret: generatedSecret,
    });

    // Direct send includes secret in JSON POST body
    fireEvent.click(screen.getByTestId('weekly-report-webhook-send-btn'));
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });
    expect(capturedBodies[0]?.secret).toBe(generatedSecret);
  });

  it('Bug #4 regression: clearing secret or webhook URL input never resurrects erased saved values in script preview or send', async () => {
    const savedSecret = 'SavedSecret_2026_KeepOut9';
    const player: PlayerState = {
      ...createInitialPlayerState('Mina'),
      weeklyReportEmailConfig: {
        recipients: ['mom@example.com'],
        webhookUrl: 'https://script.google.com/macros/s/saved-url/exec',
        webhookSecret: savedSecret,
      },
    };
    const capturedBodies: Array<Record<string, unknown>> = [];
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
      capturedBodies.push(JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>);
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ ok: true }),
      } as Response;
    });

    render(
      <WeeklyReportModal
        open
        onClose={vi.fn()}
        player={player}
        onSaveEmailConfig={vi.fn()}
        initialOpenSettings
      />,
    );

    // Expand guide and verify saved secret is initially present
    fireEvent.click(screen.getByTestId('weekly-report-gas-guide-toggle'));
    expect(screen.getByTestId('weekly-report-gas-code').textContent).toContain(savedSecret);

    // Clear secret input -> script MUST immediately revert to placeholder (never keep old savedSecret!)
    fireEvent.change(screen.getByTestId('weekly-report-secret-input'), {
      target: { value: '' },
    });
    expect(screen.getByTestId('weekly-report-gas-code').textContent).not.toContain(savedSecret);
    expect(screen.getByTestId('weekly-report-gas-code').textContent).toContain(
      'REPLACE_WITH_YOUR_24_CHAR_SECRET',
    );

    // Sending with cleared secret omits secret in POST payload
    fireEvent.click(screen.getByTestId('weekly-report-webhook-send-btn'));
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });
    expect(capturedBodies[0]?.secret).toBeUndefined();

    // Clear webhook URL input -> clicking send MUST block with warning instead of silently using erased savedUrl
    fireEvent.change(screen.getByTestId('weekly-report-webhook-input'), {
      target: { value: '' },
    });
    fireEvent.click(screen.getByTestId('weekly-report-webhook-send-btn'));
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('weekly-report-status-notice').textContent).toContain('尚未設定');
  });

  it('Bug #2 regression: AppErrorBoundary emergency backup export scrubs parentPinHash, webhookUrl, AND webhookSecret', async () => {
    const { STORAGE_KEY } = await import('../../src/core/repository');
    const { AppErrorBoundary } = await import('../../src/ui/components/AppErrorBoundary');

    const rawSave = JSON.stringify({
      ...createInitialPlayerState('Mina'),
      parentPinHash: 'secret-pin-hash',
      weeklyReportEmailConfig: {
        recipients: ['mom@example.com'],
        webhookUrl: 'https://script.google.com/macros/s/top-secret-hook/exec',
        webhookSecret: 'TopSecret_24Char_Token99',
      },
    });
    window.localStorage.setItem(STORAGE_KEY, rawSave);

    const exportedTexts: string[] = [];
    const origCreateObjectURL = URL.createObjectURL;
    const origRevokeObjectURL = URL.revokeObjectURL;
    URL.createObjectURL = vi.fn((blob: Blob | MediaSource) => {
      if (blob instanceof Blob) {
        void blob.text().then((txt) => exportedTexts.push(txt));
      }
      return 'blob:mock';
    });
    URL.revokeObjectURL = vi.fn();
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const consoleErrSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const Bomb = () => {
      throw new Error('Simulated crash');
    };

    try {
      render(
        <AppErrorBoundary>
          <Bomb />
        </AppErrorBoundary>,
      );

      fireEvent.click(screen.getByText('匯出存檔備份'));
      await waitFor(() => {
        expect(exportedTexts.length).toBe(1);
      });
      expect(exportedTexts[0]).not.toContain('secret-pin-hash');
      expect(exportedTexts[0]).not.toContain('top-secret-hook');
      expect(exportedTexts[0]).not.toContain('TopSecret_24Char_Token99');
      expect(exportedTexts[0]).toContain('mom@example.com');
    } finally {
      URL.createObjectURL = origCreateObjectURL;
      URL.revokeObjectURL = origRevokeObjectURL;
      clickSpy.mockRestore();
      consoleErrSpy.mockRestore();
      window.localStorage.removeItem(STORAGE_KEY);
    }
  });
});
