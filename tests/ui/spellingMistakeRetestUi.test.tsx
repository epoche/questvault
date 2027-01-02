// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { getLocalDateKey } from '../../src/core/date';
import { createInitialPlayerState } from '../../src/core/economy';
import { recordWordOutcome } from '../../src/core/mastery';
import type { PlayerState } from '../../src/core/types';
import { applySpellingWordOutcomes } from '../../src/subjects/english/spellingStateHelpers';
import { SpellingExamBanner } from '../../src/ui/components/SpellingExamBanner';
import { MixedWarmupView } from '../../src/ui/views/MixedWarmupView';
import { ParentActivityReviewTab } from '../../src/ui/views/parent/ParentActivityReviewTab';
import { SpellingDiagnosticView } from '../../src/ui/views/SpellingDiagnosticView';
import { SpellingPronouncerView } from '../../src/ui/views/SpellingPronouncerView';
import { SpellingStudyListView } from '../../src/ui/views/SpellingStudyListView';

afterEach(() => {
  cleanup();
});

function makePlayerWithTodayAndOlderMistakes(): { player: PlayerState; todayKey: string } {
  const todayKey = getLocalDateKey();
  const todayIso = new Date().toISOString();
  const olderIso = '2026-12-20T09:00:00.000Z';

  let player = createInitialPlayerState('Chloe');
  player = applySpellingWordOutcomes(
    player,
    [{ word: 'calendar', firstTryCorrect: false }],
    'daily-prep',
    olderIso,
    { todayKey: '2026-12-20' },
  ).state;
  player = applySpellingWordOutcomes(
    player,
    [{ word: 'rhythm', firstTryCorrect: false }],
    'daily-prep',
    todayIso,
    { todayKey },
  ).state;

  player = {
    ...player,
    spellingExamPlan: {
      title: '2027 School Bee',
      examDate: '2027-02-15',
      planStartDate: todayKey,
      scopeMode: 'one-bee',
      taperBufferDays: 5,
      studyDaysPerWeek: 5,
      dailyWordCap: 15,
    },
  };

  return { player, todayKey };
}

describe('Spelling Bee Mistake Retest UI & Dual-Track Flows', () => {
  it('SpellingDiagnosticView mistake-retest launches directly into study flashcards, toggles today/all & cover-peek, and starts testing', () => {
    const { player, todayKey } = makePlayerWithTodayAndOlderMistakes();
    const onCompleteSession = vi.fn((input) => ({
      state: applySpellingWordOutcomes(player, input.outcomes, 'mistake-retest', new Date().toISOString(), {
        todayKey,
      }).state,
      accuracyPct: 100,
      correctCount: input.outcomes.length,
      totalCount: input.outcomes.length,
      sessionTokensAwarded: 10,
      certificationBonusAwarded: 0,
      totalTokensAwarded: 10,
      remainingDailyCap: 110,
      newlyUnlockedTier: null,
      masteryAfter: {
        level: 'one-bee' as const,
        totalWords: 10,
        testedCount: 2,
        untestedCount: 8,
        verifiedCount: 1,
        needReviewCount: 1,
        selfKnownCount: 0,
        unseenCount: 8,
        testedPct: 20,
        verifiedPct: 10,
        trophyTargetCount: 9,
        crownTargetCount: 10,
        allTested: false,
        earnedTier: null,
        claimedTier: null,
        bestQuickPct: 0,
        quickAttempts: 0,
      },
      graduatedWords: ['rhythm'],
      progressedWords: [],
      newlyFlaggedReviewWords: [],
    }));

    render(
      <SpellingDiagnosticView
        player={player}
        equippedCollectibleId="critter-sprout-bunny"
        initialMode="mistake-retest"
        initialRetestScope="today"
        onChangePreferredSessionSize={vi.fn()}
        onCompleteSession={onCompleteSession}
        onExit={vi.fn()}
        onGoToMarket={vi.fn()}
      />,
    );

    // Phase S: lands directly on Study Flashcards with today's 1 missed word ('rhythm')
    expect(screen.getByTestId('spelling-mistake-study')).toBeTruthy();
    expect(screen.getByTestId('retest-study-card-rhythm')).toBeTruthy();
    expect(screen.queryByTestId('retest-study-card-calendar')).toBeNull();

    // Switch to All Accumulated -> shows both 'rhythm' and 'calendar'
    fireEvent.click(screen.getByTestId('retest-scope-all'));
    expect(screen.getByTestId('retest-study-card-calendar')).toBeTruthy();

    // Switch back to Today -> only 'rhythm'
    fireEvent.click(screen.getByTestId('retest-scope-today'));
    expect(screen.queryByTestId('retest-study-card-calendar')).toBeNull();

    // Toggle Cover & Peek
    fireEvent.click(screen.getByTestId('retest-study-cover-toggle'));
    expect(screen.getByText('偷看')).toBeTruthy();

    // Click Start Retest (keyboard mode is default for mistake-retest)
    fireEvent.click(screen.getByTestId('retest-start-exam-btn'));
    expect(screen.getByTestId('spelling-diagnostic-testing')).toBeTruthy();
  });

  it('SpellingDiagnosticView records usedTiles=false on blind keyboard retest and displays graduated banner on summary', () => {
    vi.useFakeTimers();
    try {
      const { player, todayKey } = makePlayerWithTodayAndOlderMistakes();
      const onCompleteSession = vi.fn((input) => {
        const applied = applySpellingWordOutcomes(
          player,
          input.outcomes,
          'mistake-retest',
          new Date().toISOString(),
          { todayKey },
        );
        return {
          state: applied.state,
          accuracyPct: 100,
          correctCount: 1,
          totalCount: 1,
          sessionTokensAwarded: 10,
          certificationBonusAwarded: 0,
          totalTokensAwarded: 10,
          remainingDailyCap: 110,
          newlyUnlockedTier: null,
          masteryAfter: {
            level: 'one-bee' as const,
            totalWords: 10,
            testedCount: 2,
            untestedCount: 8,
            verifiedCount: 1,
            needReviewCount: 1,
            selfKnownCount: 0,
            unseenCount: 8,
            testedPct: 20,
            verifiedPct: 10,
            trophyTargetCount: 9,
            crownTargetCount: 10,
            allTested: false,
            earnedTier: null,
            claimedTier: null,
            bestQuickPct: 0,
            quickAttempts: 0,
          },
          graduatedWords: applied.graduatedWords,
          progressedWords: applied.progressedWords,
          newlyFlaggedReviewWords: applied.newlyFlaggedReviewWords,
        };
      });

      render(
        <SpellingDiagnosticView
          player={player}
          equippedCollectibleId="critter-sprout-bunny"
          initialMode="mistake-retest"
          initialRetestScope="today"
          onChangePreferredSessionSize={vi.fn()}
          onCompleteSession={onCompleteSession}
          onExit={vi.fn()}
          onGoToMarket={vi.fn()}
        />,
      );

      fireEvent.click(screen.getByTestId('retest-start-exam-btn'));
      const input = screen.getByTestId('diagnostic-keyboard-input') as HTMLInputElement;
      fireEvent.change(input, { target: { value: 'rhythm' } });
      fireEvent.click(screen.getByTestId('diagnostic-submit-btn'));
      act(() => {
        vi.advanceTimersByTime(1000);
      });

      expect(onCompleteSession).toHaveBeenCalledTimes(1);
      expect(onCompleteSession.mock.calls[0][0].mode).toBe('mistake-retest');
      expect(onCompleteSession.mock.calls[0][0].outcomes).toEqual([
        { word: 'rhythm', firstTryCorrect: true, usedTiles: false },
      ]);
      expect(screen.getByTestId('diagnostic-graduated-words-banner')).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('SpellingPronouncerView offers one-click retest of missed oral words with isMistakeRetest=true', () => {
    const { player } = makePlayerWithTodayAndOlderMistakes();
    const onCompleteSession = vi.fn(
      (_payload: import('../../src/ui/views/SpellingPronouncerView').SpellingPronouncerCompletePayload) => ({
        tokensAwarded: 10,
        dailyBonusAwarded: 0,
        remainingDailyCap: 110,
        graduatedWords: [],
        newlyFlaggedReviewWords: [],
      }),
    );

    render(
      <SpellingPronouncerView
        player={player}
        initialQueueMode="weak-and-trouble"
        onCompleteSession={onCompleteSession}
        onExit={vi.fn()}
      />,
    );

    // Start oral drill (default 15, weak-and-trouble has 2 words)
    fireEvent.click(screen.getByTestId('pronouncer-start-btn'));
    // Mark first word wrong, second word right
    fireEvent.click(screen.getByTestId('pronouncer-grade-wrong'));
    fireEvent.click(screen.getByTestId('pronouncer-grade-correct'));

    expect(screen.getByTestId('spelling-pronouncer-summary')).toBeTruthy();
    const retestBtn = screen.getByTestId('pronouncer-retest-missed-btn');
    expect(retestBtn.textContent).toContain('1');

    // Click retest missed words -> only 1 word in queue, then mark correct
    fireEvent.click(retestBtn);
    fireEvent.click(screen.getByTestId('pronouncer-grade-correct'));

    expect(onCompleteSession).toHaveBeenCalledTimes(2);
    expect(onCompleteSession.mock.calls[1][0].outcomes).toHaveLength(1);
    expect(onCompleteSession.mock.calls[1][0].isMistakeRetest).toBe(true);
  });

  it('MixedWarmupView Mistake Clinic routes Spelling Bee mistakes to dedicated Spelling Bee retest card', () => {
    const { player } = makePlayerWithTodayAndOlderMistakes();
    const onStartSpellingMistakeRetest = vi.fn();

    render(
      <MixedWarmupView
        mode="mistake-clinic"
        player={player}
        showZhuyin={false}
        onToggleZhuyin={vi.fn()}
        onComplete={vi.fn(() => ({
          tokensAwarded: 0,
          healedCount: 0,
          alreadyClaimedToday: false,
          passed: true,
        }))}
        onSwitchMode={vi.fn()}
        onStartSpellingMistakeRetest={onStartSpellingMistakeRetest}
        onExit={vi.fn()}
        onGoToMarket={vi.fn()}
      />,
    );

    // 4-choice clinic has 0 items, so empty screen shows the dedicated Spelling Bee retest card
    expect(screen.getByTestId('clinic-spelling-retest-card')).toBeTruthy();
    fireEvent.click(screen.getByTestId('clinic-spelling-retest-today-btn'));
    expect(onStartSpellingMistakeRetest).toHaveBeenCalledWith('today');
  });

  it('ParentActivityReviewTab separates Spelling Bee mistakes into dedicated card and filters legacy spelling-only keys from Weak-Spot Radar', () => {
    const { player: basePlayer } = makePlayerWithTodayAndOlderMistakes();
    // Simulate legacy spelling-only word in wordMastery
    const player: PlayerState = {
      ...basePlayer,
      spellingWordFlags: {
        ...basePlayer.spellingWordFlags,
        xylophony: 'need-review',
      },
      spellingVerifiedWords: {
        ...basePlayer.spellingVerifiedWords,
        xylophony: {
          attempts: 1,
          verified: false,
          consecutiveCorrect: 0,
          lastTestedAt: new Date().toISOString(),
          missedCount: 2,
          lastMissedAt: new Date().toISOString(),
        },
      },
      wordMastery: recordWordOutcome(basePlayer.wordMastery, {
        word: 'xylophony',
        subjectId: 'english',
        tier: 3,
        outcome: 'missed',
        nowIso: new Date().toISOString(),
      }),
    };

    const onStartSpellingMistakeRetest = vi.fn();
    const onOpenSpellingPronouncerWeak = vi.fn();

    render(
      <ParentActivityReviewTab
        player={player}
        onStartEnglishRun={vi.fn()}
        onStartChineseRun={vi.fn()}
        onStartSpellingMistakeRetest={onStartSpellingMistakeRetest}
        onOpenSpellingPronouncerWeak={onOpenSpellingPronouncerWeak}
      />,
    );

    const spellingCard = screen.getByTestId('parent-radar-spelling-card');
    expect(spellingCard.textContent).toContain('xylophony');
    expect(spellingCard.textContent).toContain('rhythm');

    // General radar should show empty state because xylophony was filtered out
    expect(screen.getByText(/一般英、數、中閱讀與計算題目前無常錯弱點/)).toBeTruthy();

    fireEvent.click(screen.getByTestId('parent-radar-spelling-retest-btn'));
    expect(onStartSpellingMistakeRetest).toHaveBeenCalledWith('today');

    fireEvent.click(screen.getByTestId('parent-radar-spelling-pronouncer-btn'));
    expect(onOpenSpellingPronouncerWeak).toHaveBeenCalledTimes(1);
  });

  it('SpellingExamBanner surfaces the one-click Retest Missed button on Home', async () => {
    const { player } = makePlayerWithTodayAndOlderMistakes();
    const onStartMistakeRetest = vi.fn();

    render(
      <SpellingExamBanner
        player={player}
        isZh
        onStartDailyPrep={vi.fn()}
        onStartMistakeRetest={onStartMistakeRetest}
      />,
    );

    const retestBtn = await screen.findByTestId('home-spelling-retest-mistakes');
    expect(retestBtn.textContent).toContain('重考今日錯字 (1)');
    fireEvent.click(retestBtn);
    expect(onStartMistakeRetest).toHaveBeenCalledWith('today');
  });

  it('returning to Setup Lobby from empty mistake-retest resets mode cleanly instead of bouncing back to empty study screen', () => {
    const cleanPlayer = createInitialPlayerState('Chloe');

    render(
      <SpellingDiagnosticView
        player={cleanPlayer}
        equippedCollectibleId="critter-sprout-bunny"
        initialMode="mistake-retest"
        initialRetestScope="today"
        onChangePreferredSessionSize={vi.fn()}
        onCompleteSession={vi.fn(() => ({
          state: cleanPlayer,
          accuracyPct: 100,
          correctCount: 0,
          totalCount: 0,
          sessionTokensAwarded: 0,
          certificationBonusAwarded: 0,
          totalTokensAwarded: 0,
          remainingDailyCap: 120,
          newlyUnlockedTier: null,
          masteryAfter: {
            level: 'one-bee' as const,
            totalWords: 10,
            testedCount: 0,
            untestedCount: 10,
            verifiedCount: 0,
            selfKnownCount: 0,
            needReviewCount: 0,
            unseenCount: 10,
            testedPct: 0,
            verifiedPct: 0,
            trophyTargetCount: 9,
            crownTargetCount: 10,
            allTested: false,
            earnedTier: null,
            claimedTier: null,
            bestQuickPct: 0,
            quickAttempts: 0,
          },
          graduatedWords: [],
          progressedWords: [],
          newlyFlaggedReviewWords: [],
        }))}
        onExit={vi.fn()}
        onGoToMarket={vi.fn()}
      />,
    );

    // Starts in empty study screen
    expect(screen.getByText(/Spelling Bee 錯字全數清空/)).toBeTruthy();

    // Click "去挑一場新挑戰" -> enters Setup Lobby with non-mistake-retest mode
    fireEvent.click(screen.getByText('去挑一場新挑戰'));
    expect(screen.getByTestId('spelling-diagnostic-setup')).toBeTruthy();

    // Clicking Start launches a real test session (NOT bouncing back into empty study screen)
    fireEvent.click(screen.getByTestId('diagnostic-start-btn'));
    expect(screen.getByTestId('spelling-diagnostic-testing')).toBeTruthy();
  });

  it('SpellingStudyListView recomputes scopedNeedReview immediately when toggling between All and Custom filter', () => {
    const todayKey = getLocalDateKey();
    const todayIso = new Date().toISOString();
    let player: PlayerState = {
      ...createInitialPlayerState('Chloe'),
      customSpellingSets: [
        {
          id: 'custom-school-1',
          title: 'School List',
          kind: 'weekly',
          createdAt: todayIso,
          words: [{ word: 'xylophony', zhMeaning: '木琴聲' }],
        },
      ],
    };
    // Built-in word 'rhythm' missed, custom word 'xylophony' NOT missed
    player = applySpellingWordOutcomes(
      player,
      [{ word: 'rhythm', firstTryCorrect: false }],
      'daily-prep',
      todayIso,
      { todayKey },
    ).state;

    render(
      <SpellingStudyListView
        completedSpellingIds={player.completedSpellingIds ?? []}
        wordMastery={player.wordMastery}
        customSpellingSets={player.customSpellingSets ?? []}
        spellingWordFlags={player.spellingWordFlags}
        spellingVerifiedWords={player.spellingVerifiedWords}
        onSetWordFlag={vi.fn()}
        onStartFocusReview={vi.fn()}
        onStartSpotCheck={vi.fn()}
        onPracticeSet={vi.fn()}
        onExit={vi.fn()}
      />,
    );

    // Initially 'all' -> scopedNeedReview === 1 (button enabled)
    const reviewBtn = screen.getByTestId('study-start-focus-review') as HTMLButtonElement;
    expect(reviewBtn.disabled).toBe(false);
    expect(reviewBtn.textContent).toContain('(1)');

    // Switch to 'custom' -> 0 custom need-review words -> button becomes disabled with (0)
    fireEvent.click(screen.getByText(/Weekly Lists \(1\)/));
    expect((screen.getByTestId('study-start-focus-review') as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByTestId('study-start-focus-review').textContent).toContain('(0)');

    // Switch back to 'all' -> immediately recomputes back to (1) enabled!
    fireEvent.click(screen.getByText(/^All \(/));
    expect((screen.getByTestId('study-start-focus-review') as HTMLButtonElement).disabled).toBe(false);
    expect(screen.getByTestId('study-start-focus-review').textContent).toContain('(1)');
  });
});
