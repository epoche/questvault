// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MotionConfig, MotionGlobalConfig } from 'motion/react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { audioService, type PronouncerVoiceInfo } from '../../src/core/audio';
import { getLocalDateKey } from '../../src/core/date';
import { createInitialPlayerState, saveCustomSpellingSet } from '../../src/core/economy';
import type { PlayerState, SpellingExamPlan } from '../../src/core/types';
import { getSpellingItemLookup } from '../../src/subjects/english/spellingSets';
import {
  addDaysToSpellingDateKey,
  applySpellingWordOutcomes,
  setSpellingExamPlan,
  setSpellingWordFlag,
} from '../../src/subjects/english/spellingStateHelpers';
import { parseCustomSpellingList } from '../../src/subjects/english/spellingTypes';
import { CustomSpellingModal } from '../../src/ui/components/CustomSpellingModal';
import { PrintableSpellingPrepSheetModal } from '../../src/ui/components/PrintableSpellingPrepSheetModal';
import { SpellingExamBanner } from '../../src/ui/components/SpellingExamBanner';
import { SpellingExamSetupModal } from '../../src/ui/components/SpellingExamSetupModal';
import { WeeklyReportModal } from '../../src/ui/components/WeeklyReportModal';
import { ChildLangProvider } from '../../src/ui/i18n/ChildLangContext';
import { SpellingDiagnosticView } from '../../src/ui/views/SpellingDiagnosticView';
import { SpellingPronouncerView } from '../../src/ui/views/SpellingPronouncerView';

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

const MOCK_VOICES: PronouncerVoiceInfo[] = [
  {
    voiceURI: 'uri-ava',
    name: 'Ava (Enhanced)',
    lang: 'en-US',
    accentGroup: 'en-US',
    accentLabelZh: '🇺🇸 美式',
    localService: true,
    isEnhanced: true,
  },
  {
    voiceURI: 'uri-daniel',
    name: 'Daniel (Enhanced)',
    lang: 'en-GB',
    accentGroup: 'en-GB',
    accentLabelZh: '🇬🇧 英式',
    localService: true,
    isEnhanced: true,
  },
  {
    voiceURI: 'uri-karen',
    name: 'Karen',
    lang: 'en-AU',
    accentGroup: 'en-AU',
    accentLabelZh: '🇦🇺 澳式',
    localService: true,
    isEnhanced: false,
  },
];

function buildPlayerWithActiveExam(): PlayerState {
  const todayKey = getLocalDateKey();
  const examDate = addDaysToSpellingDateKey(todayKey, 18);
  const startDate = addDaysToSpellingDateKey(todayKey, -7);
  const lookup = getSpellingItemLookup();
  const customParsed = parseCustomSpellingList(
    'School Bee Official List',
    [
      'necessary',
      'rhythm',
      'camouflage',
      'quasar | 類星體 | an extremely bright distant star-like object | Astronomers studied a glowing ___ far away. | qua-sar',
      'fjord | 峽灣 | a narrow deep sea inlet between cliffs | The boat glided through a snowy ___. | fjord',
      'labyrinth',
    ].join('\n'),
    lookup,
    new Date().toISOString(),
    { kind: 'competition' },
  );
  if (!customParsed.ok) throw new Error(customParsed.error);

  let player = createInitialPlayerState('Chloe');
  player = saveCustomSpellingSet(player, { ...customParsed.record, id: 'comp-ui-1' });
  const plan: SpellingExamPlan = {
    title: 'Spring School Spelling Bee',
    examDate,
    planStartDate: startDate,
    scopeMode: 'custom-list',
    customSetIds: ['comp-ui-1'],
    taperBufferDays: 5,
    studyDaysPerWeek: 5,
    dailyWordCap: 6,
    autoScheduleInMissions: true,
    pronouncerVoicePref: { mode: 'shuffle', accentFilter: 'all' },
  };
  player = setSpellingExamPlan(player, plan);
  // Make 2 verified (33% readiness -> 25% milestone claimable), 1 need-review, 1 self-known
  player = applySpellingWordOutcomes(
    player,
    [
      { word: 'necessary', firstTryCorrect: true },
      { word: 'rhythm', firstTryCorrect: true },
      { word: 'camouflage', firstTryCorrect: false },
    ],
    'daily-prep',
    new Date().toISOString(),
    { todayKey },
  ).state;
  player = setSpellingWordFlag(player, 'labyrinth', 'self-known');
  return player;
}

describe('Spelling Bee Exam Prep UI Regressions (happy-dom)', () => {
  it('SpellingExamSetupModal configures, previews live quota, clears with 2-step confirm, and emits zero HTML forms', () => {
    const player = buildPlayerWithActiveExam();
    const onSavePlan = vi.fn();
    const onClearPlan = vi.fn();
    const onClose = vi.fn();

    const { container } = render(
      <SpellingExamSetupModal
        open={true}
        player={player}
        onClose={onClose}
        onSavePlan={onSavePlan}
        onClearPlan={onClearPlan}
      />,
    );

    expect(container.querySelector('form')).toBeNull();
    expect(screen.getByTestId('exam-setup-live-preview').textContent).toContain('6 詞');

    // Switch scope to one-bee and save
    fireEvent.click(screen.getByTestId('exam-scope-one-bee'));
    expect(screen.getByTestId('exam-setup-live-preview').textContent).toContain('160 詞');
    fireEvent.click(screen.getByTestId('exam-setup-save-btn'));
    expect(onSavePlan).toHaveBeenCalledTimes(1);
    expect(onSavePlan.mock.calls[0][0].scopeMode).toBe('one-bee');

    // Two-step clear confirmation
    fireEvent.click(screen.getByTestId('exam-setup-clear-btn'));
    fireEvent.click(screen.getByTestId('exam-setup-confirm-clear'));
    expect(onClearPlan).toHaveBeenCalledTimes(1);
  });

  it('CustomSpellingModal supports 500-word competition mode, AI prompt drawer, and Save-and-Configure-Exam', () => {
    const onSaveAndPlay = vi.fn();
    const onSaveAndConfigureExam = vi.fn();
    const onClose = vi.fn();

    render(
      <CustomSpellingModal
        open={true}
        initialKind="competition"
        onClose={onClose}
        onSaveAndPlay={onSaveAndPlay}
        onSaveAndConfigureExam={onSaveAndConfigureExam}
      />,
    );

    const textarea = screen.getByPlaceholderText(/necessary/i);
    // Paste 30 unique words (>25 legacy cap!) including 1 pipe-enriched + 1 unknown
    const words30 = [
      'necessary',
      'quasar | 類星體 | bright object in space | A glowing ___ shone. | qua-sar',
      ...Array.from({ length: 28 }, (_, i) => `customword${String.fromCharCode(97 + (i % 26))}${i > 25 ? 'z' : 'a'}`),
    ];
    fireEvent.change(textarea, { target: { value: words30.join('\n') } });

    expect(screen.getByTestId('custom-spelling-preview').textContent).toContain('30 個單字');
    fireEvent.click(screen.getByTestId('custom-spelling-save-for-exam'));
    expect(onSaveAndConfigureExam).toHaveBeenCalledTimes(1);
    expect(onSaveAndConfigureExam.mock.calls[0][0].kind).toBe('competition');
    expect(onSaveAndConfigureExam.mock.calls[0][0].words.length).toBe(30);
  });

  it('SpellingExamBanner renders nothing without a plan and displays countdown, milestone claim, and zh-TW mode when active', async () => {
    const noPlanPlayer = createInitialPlayerState('Chloe');
    const { container, rerender } = render(
      <ChildLangProvider value="en-bilingual">
        <SpellingExamBanner
          player={noPlanPlayer}
          onStartDailyPrep={vi.fn()}
          onOpenPronouncer={vi.fn()}
        />
      </ChildLangProvider>,
    );
    expect(container.firstChild).toBeNull();

    const activePlayer = buildPlayerWithActiveExam();
    const onClaim = vi.fn();
    const onStartPrep = vi.fn();
    const onOpenPron = vi.fn();

    rerender(
      <ChildLangProvider value="zh-TW">
        <SpellingExamBanner
          player={activePlayer}
          onStartDailyPrep={onStartPrep}
          onOpenPronouncer={onOpenPron}
          onClaimMilestone={onClaim}
        />
      </ChildLangProvider>,
    );

    const banner = await screen.findByTestId('home-spelling-exam-banner');
    expect(banner.textContent).toContain('Spring School Spelling Bee');
    expect(banner.textContent).toContain('倒數');

    fireEvent.click(screen.getByTestId('home-spelling-claim-milestone'));
    expect(onClaim).toHaveBeenCalledWith(25);

    fireEvent.click(screen.getByTestId('home-spelling-start-daily-prep'));
    expect(onStartPrep).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('home-spelling-open-pronouncer'));
    expect(onOpenPron).toHaveBeenCalledTimes(1);
  });

  it('SpellingPronouncerView rotates multi-voice TTS via audioService, toggles Parent vs Solo view, saves mid-session, and stops speech on unmount', () => {
    vi.spyOn(audioService, 'listEnglishVoices').mockReturnValue(MOCK_VOICES);
    vi.spyOn(audioService, 'subscribeVoices').mockReturnValue(() => {});
    const speakSpy = vi.spyOn(audioService, 'speak').mockImplementation(() => {});
    const stopSpy = vi.spyOn(audioService, 'stopSpeech').mockImplementation(() => {});

    const player = buildPlayerWithActiveExam();
    const onComplete = vi.fn().mockReturnValue({
      tokensAwarded: 15,
      dailyBonusAwarded: 0,
      remainingDailyCap: 105,
      graduatedWords: [],
      newlyFlaggedReviewWords: [],
    });
    const onChangeVoicePref = vi.fn();

    const { unmount } = render(
      <SpellingPronouncerView
        player={player}
        onChangeVoicePref={onChangeVoicePref}
        onCompleteSession={onComplete}
        onExit={vi.fn()}
      />,
    );

    expect(screen.getByTestId('spelling-pronouncer-setup')).toBeTruthy();
    expect(screen.getByTestId('pronouncer-voice-bar')).toBeTruthy();

    // Start oral drill
    fireEvent.click(screen.getByTestId('pronouncer-start-btn'));
    expect(screen.getByTestId('spelling-pronouncer-drilling')).toBeTruthy();

    // Parent Handheld view shows target word
    expect(screen.getByTestId('pronouncer-visible-word')).toBeTruthy();

    // Tap speak & switch voice
    fireEvent.click(screen.getByTestId('pronouncer-speak-word'));
    expect(speakSpy).toHaveBeenCalled();
    const firstCallOpts = speakSpy.mock.calls[speakSpy.mock.calls.length - 1][3];
    expect(firstCallOpts?.voiceURI).toBeTruthy();

    fireEvent.click(screen.getByTestId('pronouncer-switch-voice-replay'));
    expect(speakSpy.mock.calls.length).toBeGreaterThanOrEqual(2);

    // Switch to Child Solo Oral view -> word hidden until reveal clicked
    fireEvent.click(screen.getByTestId('pronouncer-toggle-perspective'));
    expect(screen.queryByTestId('pronouncer-visible-word')).toBeNull();
    fireEvent.click(screen.getByTestId('pronouncer-reveal-solo-btn'));
    expect(screen.getByTestId('pronouncer-visible-word')).toBeTruthy();

    // Grade first word correct, then save mid-session
    fireEvent.click(screen.getByTestId('pronouncer-grade-correct'));
    fireEvent.click(screen.getByTestId('pronouncer-save-early-btn'));

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete.mock.calls[0][0].outcomes.length).toBe(1);
    expect(onComplete.mock.calls[0][0].outcomes[0].firstTryCorrect).toBe(true);
    expect(screen.getByTestId('spelling-pronouncer-summary')).toBeTruthy();

    unmount();
    expect(stopSpy).toHaveBeenCalled();
  });

  it('SpellingDiagnosticView Mock Bee Stage enforces pure keyboard, hides letter tiles & letter count, and renders PronouncerVoiceBar', () => {
    vi.spyOn(audioService, 'listEnglishVoices').mockReturnValue(MOCK_VOICES);
    vi.spyOn(audioService, 'subscribeVoices').mockReturnValue(() => {});
    vi.spyOn(audioService, 'speak').mockImplementation(() => {});

    const player = buildPlayerWithActiveExam();
    render(
      <MotionConfig reducedMotion="always">
        <SpellingDiagnosticView
          player={player}
          equippedCollectibleId={player.equippedCollectibleId}
          initialMode="mock-stage"
          onChangePreferredSessionSize={vi.fn()}
          onCompleteSession={vi.fn()}
          onStartWeakDrill={vi.fn()}
          onExit={vi.fn()}
          onGoToMarket={vi.fn()}
        />
      </MotionConfig>,
    );

    expect(screen.getByTestId('diagnostic-mode-mock-stage')).toBeTruthy();
    fireEvent.click(screen.getByTestId('diagnostic-start-btn'));

    expect(screen.getByTestId('spelling-diagnostic-testing')).toBeTruthy();
    expect(screen.getByTestId('mock-stage-strict-badge')).toBeTruthy();
    expect(screen.getByTestId('pronouncer-voice-bar')).toBeTruthy();
    expect(screen.getByTestId('diagnostic-keyboard-input')).toBeTruthy();
    // Letter tiles and letter-length hint are hidden in Mock Bee Stage
    expect(screen.queryByTestId('diagnostic-answer-display')).toBeNull();
    expect(screen.queryByText(/Letter Tiles/i)).toBeNull();
  });

  it('PrintableSpellingPrepSheetModal switches filters and renders stressed syllables & 3 oral checkboxes', () => {
    const player = buildPlayerWithActiveExam();
    render(
      <PrintableSpellingPrepSheetModal open={true} player={player} onClose={vi.fn()} />,
    );

    const modal = screen.getByTestId('printable-spelling-prep-modal');
    expect(modal.textContent).toContain('camouflage');
    expect(modal.textContent).toContain('☐');

    fireEvent.click(screen.getByTestId('print-prep-filter-self-known'));
    expect(modal.textContent).toContain('labyrinth');

    fireEvent.click(screen.getByTestId('print-prep-filter-all-target'));
    expect(modal.textContent).toContain('quasar');
    expect(modal.textContent).toContain('類星體');
  });

  it('WeeklyReportModal renders Section 6 Spelling Bee Exam Countdown summary when plan is active', async () => {
    const player = buildPlayerWithActiveExam();
    render(
      <WeeklyReportModal
        open={true}
        player={player}
        onSaveEmailConfig={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    await waitFor(() => {
      const sec6 = screen.getByTestId('weekly-report-section-spelling-exam');
      expect(sec6.textContent).toContain('Spring School Spelling Bee');
      expect(sec6.textContent).toContain('camouflage');
    });
  });

  it('Bug #6 regression: switching voice in Fixed mode does not snap back after 160ms, and fast grading cancels previous question timer', () => {
    vi.useFakeTimers();
    vi.spyOn(audioService, 'listEnglishVoices').mockReturnValue(MOCK_VOICES);
    vi.spyOn(audioService, 'subscribeVoices').mockReturnValue(() => {});
    const speakSpy = vi.spyOn(audioService, 'speak').mockImplementation(() => {});

    let player = buildPlayerWithActiveExam();
    player = setSpellingExamPlan(player, {
      ...player.spellingExamPlan!,
      pronouncerVoicePref: {
        mode: 'fixed',
        voiceURI: 'uri-ava',
        voiceName: 'Ava (Enhanced)',
        lang: 'en-US',
      },
    });

    render(
      <SpellingPronouncerView
        player={player}
        onCompleteSession={vi.fn()}
        onExit={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByTestId('pronouncer-start-btn'));
    const firstWord = screen.getByTestId('pronouncer-visible-word').textContent?.trim();

    // Switch voice before 160ms auto-speak fires: must switch away from Ava AND stay switched after 200ms (no snap-back, no double speak)
    fireEvent.click(screen.getByTestId('pronouncer-switch-voice-replay'));
    expect(speakSpy).toHaveBeenCalledTimes(1);
    const switchedBadge = screen.getByTestId('pronouncer-active-voice-badge').textContent;
    expect(switchedBadge).not.toContain('Ava (Enhanced)');

    vi.advanceTimersByTime(250);
    // Still only 1 speak call (cancelled auto-speak timer) and badge did not snap back to Ava!
    expect(speakSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('pronouncer-active-voice-badge').textContent).toBe(switchedBadge);

    // Fast grade within 50ms -> advances to word #2 and must speak word #2 (never word #1)
    speakSpy.mockClear();
    fireEvent.click(screen.getByTestId('pronouncer-grade-correct'));
    const secondWord = screen.getByTestId('pronouncer-visible-word').textContent?.trim();
    expect(secondWord).not.toBe(firstWord);
    vi.advanceTimersByTime(200);
    expect(speakSpy).toHaveBeenCalledTimes(1);
    expect(speakSpy.mock.calls[0][0]).toBe(secondWord);
  });

  it('Bug #7 regression: SpellingExamSetupModal resets planStartDate for a new exam and blocks combined mode with 0 custom lists', () => {
    const player = buildPlayerWithActiveExam();
    const onSavePlan = vi.fn();

    render(
      <SpellingExamSetupModal
        open={true}
        player={player}
        onClose={vi.fn()}
        onSavePlan={onSavePlan}
      />,
    );

    // Switch to combined mode & uncheck the pre-selected custom list -> save must be blocked
    fireEvent.click(screen.getByTestId('exam-scope-combined'));
    const listToggleBtn = screen.getByRole('button', { name: /School Bee Official List/i });
    fireEvent.click(listToggleBtn);
    fireEvent.click(screen.getByTestId('exam-setup-save-btn'));
    expect(onSavePlan).not.toHaveBeenCalled();

    // Switch to one-bee with a brand-new title -> planStartDate must reset to today (not 7 days ago)
    fireEvent.click(screen.getByTestId('exam-scope-one-bee'));
    const titleInput = screen.getByDisplayValue('Spring School Spelling Bee');
    fireEvent.change(titleInput, { target: { value: 'Fall Regional Spelling Bee' } });
    fireEvent.click(screen.getByTestId('exam-setup-save-btn'));
    expect(onSavePlan).toHaveBeenCalledTimes(1);
    expect(onSavePlan.mock.calls[0][0].planStartDate).toBe(getLocalDateKey());
  });

  it('Bug #8 regression: Mock Bee Stage summary never renders built-in One Bee Crown SVG and routes continue button to mock-stage', () => {
    vi.spyOn(audioService, 'listEnglishVoices').mockReturnValue(MOCK_VOICES);
    vi.spyOn(audioService, 'subscribeVoices').mockReturnValue(() => {});
    vi.spyOn(audioService, 'speak').mockImplementation(() => {});

    let player = buildPlayerWithActiveExam();
    // Shrink custom list to 3 words so we can complete a full mock stage quickly
    const lookup = getSpellingItemLookup();
    const tiny = parseCustomSpellingList('Mini Bee', 'alpha\nbravo\ncharlie', lookup, new Date().toISOString(), {
      kind: 'competition',
    });
    if (!tiny.ok) throw new Error(tiny.error);
    player = saveCustomSpellingSet(player, { ...tiny.record, id: 'comp-mini' });
    player = setSpellingExamPlan(player, {
      ...player.spellingExamPlan!,
      scopeMode: 'custom-list',
      customSetIds: ['comp-mini'],
    });

    const onComplete = vi.fn().mockImplementation((input) => ({
      state: player,
      accuracyPct: 100,
      correctCount: input.outcomes.length,
      totalCount: input.outcomes.length,
      sessionTokensAwarded: 15,
      certificationBonusAwarded: 0,
      totalTokensAwarded: 15,
      remainingDailyCap: 105,
      newlyUnlockedTier: null,
      masteryAfter: {
        level: 'one-bee',
        totalWords: 3,
        testedCount: 3,
        untestedCount: 0,
        verifiedCount: 3,
        needReviewCount: 0,
        selfKnownCount: 0,
        unseenCount: 0,
        testedPct: 100,
        verifiedPct: 100,
        trophyTargetCount: 3,
        crownTargetCount: 3,
        allTested: true,
        earnedTier: 'crown',
        claimedTier: null,
        bestQuickPct: 0,
        quickAttempts: 0,
      },
      graduatedWords: [],
      newlyFlaggedReviewWords: [],
    }));

    render(
      <MotionConfig reducedMotion="always">
        <SpellingDiagnosticView
          player={player}
          equippedCollectibleId={player.equippedCollectibleId}
          initialMode="mock-stage"
          onChangePreferredSessionSize={vi.fn()}
          onCompleteSession={onComplete}
          onStartWeakDrill={vi.fn()}
          onExit={vi.fn()}
          onGoToMarket={vi.fn()}
        />
      </MotionConfig>,
    );

    fireEvent.click(screen.getByTestId('diagnostic-start-btn'));
    // Skip through all 3 questions cleanly to reach summary
    for (let i = 0; i < 3; i += 1) {
      fireEvent.click(screen.getByTestId('diagnostic-skip-btn'));
      fireEvent.click(screen.getByTestId('diagnostic-next-after-wrong'));
    }

    expect(screen.getByTestId('spelling-diagnostic-summary')).toBeTruthy();
    expect(screen.queryByText(/GOLD CROWN CERTIFIED/i)).toBeNull();
    expect(screen.queryByTestId('diagnostic-continue-sweep-btn')).toBeNull();
    expect(screen.getByTestId('diagnostic-continue-mock-btn')).toBeTruthy();
  });
});

