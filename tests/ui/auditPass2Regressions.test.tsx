// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createInitialPlayerState } from '../../src/core/economy';
import { scrubLocalSecretsFromRawJson } from '../../src/core/repository';
import * as voiceMemoStore from '../../src/core/voiceMemoStore';
import { WritingLogView } from '../../src/ui/views/WritingLogView';
import { ParentActivityReviewTab } from '../../src/ui/views/parent/ParentActivityReviewTab';

afterEach(() => {
  vi.restoreAllMocks();
  cleanup();
});

describe('Layer 2 Audit Fixes — Secret Scrubbing & Voice Memo Playback', () => {
  it('scrubLocalSecretsFromRawJson strips PIN/recovery/webhook secrets from both valid and partially corrupt JSON', () => {
    const validRaw = JSON.stringify({
      displayName: 'Chloe',
      parentPinHash: 'sha256:secretpin',
      parentRecoveryHash: 'sha256:secretrec',
      weeklyReportEmailConfig: {
        recipients: ['mom@example.com'],
        webhookUrl: 'https://script.google.com/macros/s/SECRET/exec',
        webhookSecret: 'supersecret24chars000000',
      },
    });
    const scrubbedValid = scrubLocalSecretsFromRawJson(validRaw);
    expect(scrubbedValid).not.toContain('secretpin');
    expect(scrubbedValid).not.toContain('secretrec');
    expect(scrubbedValid).not.toContain('webhookUrl');
    expect(scrubbedValid).not.toContain('supersecret24chars000000');
    expect(scrubbedValid).toContain('mom@example.com');

    const corruptRaw = '{"displayName":"Chloe","parentPinHash":"abc","parentRecoveryHash":"def","webhookSecret":"ghi", BROKEN';
    const scrubbedCorrupt = scrubLocalSecretsFromRawJson(corruptRaw);
    expect(scrubbedCorrupt).not.toContain('parentPinHash');
    expect(scrubbedCorrupt).not.toContain('parentRecoveryHash');
    expect(scrubbedCorrupt).not.toContain('webhookSecret');
    expect(scrubbedCorrupt).toContain('Chloe');
  });

  it('renders VoiceMemoPlayerButton and loads audio blob in both WritingLogView and ParentActivityReviewTab', async () => {
    const mockBlob = new Blob(['fake-audio'], { type: 'audio/mp4' });
    vi.spyOn(voiceMemoStore, 'loadVoiceMemo').mockResolvedValue({
      blob: mockBlob,
      durationSec: 6,
    });
    const createUrlSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-audio-url');
    const revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    const player = {
      ...createInitialPlayerState('Chloe'),
      writingLog: [
        {
          id: 'w-voice-1',
          subjectId: 'english' as const,
          questSetId: 't2-en-1',
          questSetTitle: 'Adventure Pack',
          targetWords: ['curious'],
          sentence: '🎙️ [Spoken Sentence 6s] Word: curious',
          voiceMemoId: 'vm-sent-en-1',
          voiceDurationSec: 6,
          createdAt: '2026-05-15T10:00:00Z',
        },
      ],
    };

    const { unmount } = render(
      <WritingLogView
        player={player}
        activeSubjectId="english"
        onSelectSubject={vi.fn()}
        onStartEnglishRun={vi.fn()}
        onStartMathRun={vi.fn()}
        onStartChineseRun={vi.fn()}
        onGoToQuests={vi.fn()}
        onChangeSpeechRateMode={vi.fn()}
        onRecordBackup={vi.fn()}
      />,
    );

    const loadBtn = screen.getByTestId('voice-memo-load-vm-sent-en-1');
    fireEvent.click(loadBtn);
    await waitFor(() => {
      expect(screen.getByTestId('voice-memo-player-vm-sent-en-1')).toBeTruthy();
    });
    expect(createUrlSpy).toHaveBeenCalled();
    unmount();
    expect(revokeSpy).toHaveBeenCalledWith('blob:mock-audio-url');

    // Also visible in ParentActivityReviewTab
    render(
      <ParentActivityReviewTab
        player={player}
        onStartEnglishRun={vi.fn()}
        onStartChineseRun={vi.fn()}
      />,
    );
    expect(screen.getByTestId('voice-memo-load-vm-sent-en-1')).toBeTruthy();
  });
});
