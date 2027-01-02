// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { getLocalDateKey } from '../../src/core/date';
import { createInitialPlayerState } from '../../src/core/economy';
import { recordWordOutcome } from '../../src/core/mastery';
import type { PlayerState } from '../../src/core/types';
import { HERITAGE_PHONETIC_ITEMS } from '../../src/subjects/chinese/heritagePhoneticsLab';
import { applyChineseListeningMistakeOutcomes } from '../../src/subjects/chinese/listeningMistakeHelpers';
import { BUILTIN_CHINESE_SETS } from '../../src/subjects/chinese/wordSets';
import { applySpellingWordOutcomes } from '../../src/subjects/english/spellingStateHelpers';
import { BUILTIN_WORD_SETS } from '../../src/subjects/english/wordSets';
import { SCIENCE_EXPLORE_UNITS } from '../../src/subjects/explore/scienceUnits';
import { BAR_MODEL_UNITS } from '../../src/subjects/math/barModelEngine';
import { getFactHeatmapKey, recordFactAttempt } from '../../src/subjects/math/factFluencyEngine';
import { ChineseListeningView } from '../../src/ui/views/ChineseListeningView';
import { FactFluencyView } from '../../src/ui/views/FactFluencyView';
import { MixedWarmupView } from '../../src/ui/views/MixedWarmupView';
import { ParentActivityReviewTab } from '../../src/ui/views/parent/ParentActivityReviewTab';

afterEach(() => {
  cleanup();
});

function buildFullUiTestPlayer(): {
  player: PlayerState;
  enWord: string;
  zhWord: string;
  exploreUnitId: string;
  barModelUnitId: string;
  phoneticId: string;
} {
  const todayKey = getLocalDateKey();
  const todayIso = new Date().toISOString();
  const enWord = BUILTIN_WORD_SETS[0].words[0].word;
  const zhWord = BUILTIN_CHINESE_SETS[0].words[0].word;
  const exploreUnit = SCIENCE_EXPLORE_UNITS[0];
  const barModelUnitId = BAR_MODEL_UNITS[0].id;
  const phoneticId = HERITAGE_PHONETIC_ITEMS[0].id;

  let player = createInitialPlayerState('Chloe');
  let wm = player.wordMastery;
  wm = recordWordOutcome(wm, {
    word: enWord,
    subjectId: 'english',
    tier: 3,
    outcome: 'missed',
    nowIso: todayIso,
  });
  wm = recordWordOutcome(wm, {
    word: zhWord,
    subjectId: 'chinese',
    tier: 3,
    outcome: 'missed',
    nowIso: todayIso,
  });
  wm = recordWordOutcome(wm, {
    word: `explore:${exploreUnit.id}:${exploreUnit.questions[0].id}`,
    subjectId: 'chinese',
    tier: 3,
    outcome: 'missed',
    nowIso: todayIso,
  });

  let mf = player.mathFactMastery;
  const redKey = getFactHeatmapKey(7, 8, 'multiplication');
  mf = recordFactAttempt(mf, redKey, false, 4800);

  player = {
    ...player,
    wordMastery: wm,
    mathFactMastery: mf,
    weeklyMistakeEvents: [
      {
        dateKey: todayKey,
        weekKey: '2026-W53',
        missedAt: todayIso,
        subjectTag: 'math',
        sourceQuestId: barModelUnitId,
        itemKey: 'q1',
        label: `Bar Model: ${BAR_MODEL_UNITS[0].title}`,
        tier: BAR_MODEL_UNITS[0].tier,
      },
      {
        dateKey: todayKey,
        weekKey: '2026-W53',
        missedAt: todayIso,
        subjectTag: 'logic',
        sourceQuestId: 'logic-iso-cubes',
        itemKey: 'iso-cubes',
        label: '邏輯與空間：立體積木數數看',
        tier: 3,
      },
    ],
  };

  player = applySpellingWordOutcomes(
    player,
    [{ word: 'rhythm', firstTryCorrect: false }],
    'daily-prep',
    todayIso,
    { todayKey },
  ).state;

  player = applyChineseListeningMistakeOutcomes(
    player,
    [
      { key: zhWord, mode: 'vocab', correct: false, tier: 3 },
      { key: `hp:${phoneticId}`, mode: 'phonetics', itemId: phoneticId, correct: false, tier: 3 },
    ],
    todayIso,
  ).state;

  return {
    player,
    enWord,
    zhWord,
    exploreUnitId: exploreUnit.id,
    barModelUnitId,
    phoneticId,
  };
}

describe('All-Subjects Mistake Retest UI Flows (Phases 1–3)', () => {
  it('MixedWarmupView renders live subject filter bar, today toggle, and all 3 dual-track banners', () => {
    const { player } = buildFullUiTestPlayer();
    const onStartSpelling = vi.fn();
    const onStartListening = vi.fn();
    const onStartFluencyWeak = vi.fn();

    render(
      <MixedWarmupView
        mode="mistake-clinic"
        player={player}
        showZhuyin={true}
        onToggleZhuyin={vi.fn()}
        onComplete={vi.fn(() => ({
          tokensAwarded: 6,
          healedCount: 1,
          alreadyClaimedToday: false,
          passed: true,
        }))}
        onSavePartialClinicOutcomes={vi.fn()}
        onSwitchMode={vi.fn()}
        onStartSpellingMistakeRetest={onStartSpelling}
        onStartChineseListeningRetest={onStartListening}
        onStartMathFluencyWeak={onStartFluencyWeak}
        onExit={vi.fn()}
        onGoToMarket={vi.fn()}
      />,
    );

    expect(screen.getByTestId('clinic-filter-bar')).toBeTruthy();
    expect(screen.getByTestId('clinic-filter-all')).toBeTruthy();
    expect(screen.getByTestId('clinic-filter-english')).toBeTruthy();
    expect(screen.getByTestId('clinic-filter-math')).toBeTruthy();
    expect(screen.getByTestId('clinic-filter-chinese')).toBeTruthy();
    expect(screen.getByTestId('clinic-filter-explore')).toBeTruthy();
    expect(screen.getByTestId('clinic-filter-logic')).toBeTruthy();
    expect(screen.getByTestId('clinic-filter-today-toggle')).toBeTruthy();

    // Dual-track banners are clickable and route cleanly
    fireEvent.click(screen.getByTestId('clinic-spelling-retest-banner-btn'));
    expect(onStartSpelling).toHaveBeenCalledWith('today');

    fireEvent.click(screen.getByTestId('clinic-listening-retest-banner-btn'));
    expect(onStartListening).toHaveBeenCalledWith('today');

    fireEvent.click(screen.getByTestId('clinic-fluency-weak-banner-btn'));
    expect(onStartFluencyWeak).toHaveBeenCalledTimes(1);

    // Switching subject filter updates aria-pressed cleanly
    fireEvent.click(screen.getByTestId('clinic-filter-chinese'));
    expect(screen.getByTestId('clinic-filter-chinese').getAttribute('aria-pressed')).toBe('true');

    // Toggling today-only updates aria-pressed cleanly
    fireEvent.click(screen.getByTestId('clinic-filter-today-toggle'));
    expect(screen.getByTestId('clinic-filter-today-toggle').getAttribute('aria-pressed')).toBe(
      'true',
    );
  });

  it('FactFluencyView renders red-fact weak blitz CTA on lobby and auto-launches when initialWeakOnly is true', () => {
    const { player } = buildFullUiTestPlayer();

    const { unmount } = render(
      <FactFluencyView
        factMastery={player.mathFactMastery}
        fluencyTokensToday={0}
        onComplete={vi.fn(() => ({ tokensAwarded: 10, remainingDailyCap: 50 }))}
        onExit={vi.fn()}
        onGoToMarket={vi.fn()}
      />,
    );

    expect(screen.getByTestId('fluency-start-weak-btn')).toBeTruthy();
    unmount();

    // Auto-launch into active question when initialWeakOnly=true
    render(
      <FactFluencyView
        factMastery={player.mathFactMastery}
        fluencyTokensToday={0}
        initialWeakOnly={true}
        returnLabel="返回家長室"
        onComplete={vi.fn(() => ({ tokensAwarded: 10, remainingDailyCap: 50 }))}
        onExit={vi.fn()}
        onGoToMarket={vi.fn()}
      />,
    );

    expect(screen.queryByTestId('fluency-start-weak-btn')).toBeNull();
    expect(screen.getByText(/7 × 8 = \?/)).toBeTruthy();
  });

  it('ChineseListeningView renders mistake-retest review deck with today/all scope and starts audio retest cleanly', () => {
    const { player, zhWord, phoneticId } = buildFullUiTestPlayer();
    const onComplete = vi.fn();

    render(
      <ChineseListeningView
        tier={3}
        showZhuyin={true}
        listeningMistakes={player.chineseListeningMistakes}
        initialMode="mistake-retest"
        initialRetestScope="all"
        returnLabel="返回家長室"
        onToggleZhuyin={vi.fn()}
        onExit={vi.fn()}
        onComplete={onComplete}
      />,
    );

    expect(screen.getByTestId('listening-mode-mistake-retest')).toBeTruthy();
    expect(screen.getByTestId('listening-mistake-review')).toBeTruthy();
    expect(screen.getByTestId(`listening-review-card-${zhWord}`)).toBeTruthy();
    expect(screen.getByTestId(`listening-review-card-hp:${phoneticId}`)).toBeTruthy();

    fireEvent.click(screen.getByTestId('listening-start-retest-btn'));
    expect(screen.queryByTestId('listening-mistake-review')).toBeNull();
  });

  it('ParentActivityReviewTab renders 6 radar tabs, 3 dual-track cards, clinic launcher, and per-row retest & native relaunch buttons', () => {
    const { player, enWord, barModelUnitId } = buildFullUiTestPlayer();
    const onStartMistakeClinic = vi.fn();
    const onStartSpelling = vi.fn();
    const onStartListening = vi.fn();
    const onStartFluencyWeak = vi.fn();
    const onLaunchBarModel = vi.fn();
    const onLaunchLogic = vi.fn();

    render(
      <ParentActivityReviewTab
        player={player}
        onStartEnglishRun={vi.fn()}
        onStartChineseRun={vi.fn()}
        onStartSpellingMistakeRetest={onStartSpelling}
        onStartMistakeClinic={onStartMistakeClinic}
        onStartMathFluencyWeak={onStartFluencyWeak}
        onStartChineseListeningRetest={onStartListening}
        onLaunchBarModelUnit={onLaunchBarModel}
        onLaunchLogicModule={onLaunchLogic}
      />,
    );

    // 6 radar tabs exist
    expect(screen.getByTestId('parent-radar-tab-all')).toBeTruthy();
    expect(screen.getByTestId('parent-radar-tab-english')).toBeTruthy();
    expect(screen.getByTestId('parent-radar-tab-chinese')).toBeTruthy();
    expect(screen.getByTestId('parent-radar-tab-math')).toBeTruthy();
    expect(screen.getByTestId('parent-radar-tab-explore')).toBeTruthy();
    expect(screen.getByTestId('parent-radar-tab-logic')).toBeTruthy();

    // All 3 dual-track cards render on 'all'
    expect(screen.getByTestId('parent-radar-spelling-card')).toBeTruthy();
    expect(screen.getByTestId('parent-radar-listening-card')).toBeTruthy();
    expect(screen.getByTestId('parent-radar-fluency-card')).toBeTruthy();

    fireEvent.click(screen.getByTestId('parent-radar-listening-retest-btn'));
    expect(onStartListening).toHaveBeenCalledWith('today');

    fireEvent.click(screen.getByTestId('parent-radar-fluency-weak-btn'));
    expect(onStartFluencyWeak).toHaveBeenCalledTimes(1);

    // Per-tab clinic launcher
    fireEvent.click(screen.getByTestId('parent-radar-clinic-today-btn'));
    expect(onStartMistakeClinic).toHaveBeenCalledWith({ subjectFilter: 'all', todayOnly: true });

    // Per-row pin retest for English word
    fireEvent.click(screen.getByTestId(`parent-radar-row-retest-${enWord.toLowerCase()}`));
    expect(onStartMistakeClinic).toHaveBeenCalledWith({
      subjectFilter: 'english',
      todayOnly: false,
      prioritizeKey: enWord.toLowerCase(),
    });

    // Switch to Math tab -> Bar Model native relaunch button
    fireEvent.click(screen.getByTestId('parent-radar-tab-math'));
    fireEvent.click(screen.getByTestId(`parent-radar-row-native-${barModelUnitId}`));
    expect(onLaunchBarModel).toHaveBeenCalledWith(barModelUnitId);

    // Switch to Logic tab -> Logic native relaunch button
    fireEvent.click(screen.getByTestId('parent-radar-tab-logic'));
    fireEvent.click(screen.getByTestId('parent-radar-row-native-iso-cubes'));
    expect(onLaunchLogic).toHaveBeenCalledWith('iso-cubes');

    // Switch to Explore tab -> Science/Social separated from Chinese
    fireEvent.click(screen.getByTestId('parent-radar-tab-explore'));
    expect(screen.queryByTestId('parent-radar-listening-card')).toBeNull();
    expect(screen.getByTestId('parent-radar-clinic-launch-btn')).toBeTruthy();
  });

  it('audit regression #2 & #3: ChineseListeningView prevents same-tick double-submit on missed-retest and refreshes lockedPolicy for Round 2', () => {
    const { player } = buildFullUiTestPlayer();
    const onComplete = vi.fn();
    const round1Policy = {
      multiplier: 1,
      tier: 'full-new' as const,
      todayCount: 0,
      isAlreadyCompleted: false,
      dueWordCount: 1,
      badgeLabel: '100% First Play',
      zhBadgeLabel: '首次挑戰 100%',
    };
    const round2Policy = {
      multiplier: 0,
      tier: 'practice-0' as const,
      todayCount: 1,
      isAlreadyCompleted: true,
      dueWordCount: 0,
      badgeLabel: 'Practice Mode',
      zhBadgeLabel: '純練習模式',
    };

    const { rerender, container } = render(
      <ChineseListeningView
        tier={3}
        showZhuyin={true}
        rewardPolicy={round1Policy}
        listeningMistakes={{
          [BUILTIN_CHINESE_SETS[0].words[0].word]:
            player.chineseListeningMistakes![BUILTIN_CHINESE_SETS[0].words[0].word],
        }}
        initialMode="mistake-retest"
        initialRetestScope="all"
        onToggleZhuyin={vi.fn()}
        onExit={vi.fn()}
        onComplete={onComplete}
      />,
    );

    // Start 1-question retest and intentionally answer wrong to reach summary with listening-retest-missed-btn
    fireEvent.click(screen.getByTestId('listening-start-retest-btn'));
    const targetWord = BUILTIN_CHINESE_SETS[0].words[0].word;
    const choiceButtons = Array.from(container.querySelectorAll('div.grid button'));
    const wrongBtn = choiceButtons.find(
      (b) => b.textContent && !b.textContent.includes(targetWord),
    );
    expect(wrongBtn).toBeTruthy();
    fireEvent.click(wrongBtn!);
    fireEvent.click(screen.getByText(/開啟成績寶箱|下一題/));

    const retestBtn = screen.getByTestId('listening-retest-missed-btn');
    // Rapid same-tick double click must only fire onComplete ONCE
    fireEvent.click(retestBtn);
    fireEvent.click(retestBtn);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete.mock.calls[0][0].keepOpen).toBe(true);

    // Parent updates rewardPolicy to practice-0 after Round 1 claim -> Round 2 must reflect +0 tokens
    rerender(
      <ChineseListeningView
        tier={3}
        showZhuyin={true}
        rewardPolicy={round2Policy}
        listeningMistakes={{
          [targetWord]: player.chineseListeningMistakes![targetWord],
        }}
        initialMode="mistake-retest"
        initialRetestScope="all"
        onToggleZhuyin={vi.fn()}
        onExit={vi.fn()}
        onComplete={onComplete}
      />,
    );

    fireEvent.click(screen.getByTestId('listening-start-retest-btn'));
    const round2ChoiceButtons = Array.from(container.querySelectorAll('div.grid button'));
    const rightBtn = round2ChoiceButtons.find(
      (b) => b.textContent && b.textContent.includes(targetWord),
    );
    expect(rightBtn).toBeTruthy();
    fireEvent.click(rightBtn!);
    fireEvent.click(screen.getByText(/開啟成績寶箱|下一題/));

    // Round 2 summary must display live +0 tokens (not stale Round 1 payout)
    expect(screen.getAllByText(/\+0/).length).toBeGreaterThan(0);
  });

  it('audit regression #4: BarModelQuestView freezes lockedPolicy during Round 1 and refreshes it on bar-model-retry-btn', async () => {
    vi.useFakeTimers();
    const randSpy = vi.spyOn(Math, 'random').mockReturnValue(0.42);
    try {
      const { act } = await import('@testing-library/react');
      const barModelEngine = await import('../../src/subjects/math/barModelEngine');
      const { BarModelQuestView } = await import('../../src/ui/views/BarModelQuestView');
      const unit = BAR_MODEL_UNITS[0];
      const expectedSession = barModelEngine.buildBarModelSession(unit.id, 4);

      const round1Policy = {
        multiplier: 1,
        tier: 'full-solo-check' as const,
        todayCount: 0,
        isAlreadyCompleted: false,
        dueWordCount: 4,
        badgeLabel: 'Solo Challenge',
        zhBadgeLabel: '獨立挑戰 100%',
      };
      const round2Policy = {
        multiplier: 0,
        tier: 'practice-0' as const,
        todayCount: 1,
        isAlreadyCompleted: true,
        dueWordCount: 0,
        badgeLabel: 'Practice Mode',
        zhBadgeLabel: '純練習模式',
      };

      const onComplete = vi.fn();
      const { rerender, container } = render(
        <BarModelQuestView
          unit={unit}
          equippedCollectibleId="critter-sprout-bunny"
          rewardPolicy={round1Policy}
          onComplete={onComplete}
          onExit={vi.fn()}
          onGoToMarket={vi.fn()}
        />,
      );
      expect(screen.getByText(/Solo Challenge/)).toBeTruthy();

      // Update prop mid-round -> Round 1 stays locked on Solo Challenge
      rerender(
        <BarModelQuestView
          unit={unit}
          equippedCollectibleId="critter-sprout-bunny"
          rewardPolicy={round2Policy}
          onComplete={onComplete}
          onExit={vi.fn()}
          onGoToMarket={vi.fn()}
        />,
      );
      expect(screen.getByText(/Solo Challenge/)).toBeTruthy();

      // Complete all 4 questions of Round 1
      for (const q of expectedSession) {
        const btns = Array.from(container.querySelectorAll('div.grid button'));
        const btn = btns.find((b) => b.textContent?.trim().endsWith(q.correctChoice));
        expect(btn).toBeTruthy();
        fireEvent.click(btn!);
        await act(async () => {
          await vi.advanceTimersByTimeAsync(1200);
        });
      }
      expect(onComplete).toHaveBeenCalledTimes(1);

      // Click Retry -> lockedPolicy refreshes to Round 2 Practice Mode!
      fireEvent.click(screen.getByTestId('bar-model-retry-btn'));
      expect(screen.getByText(/Practice Mode/)).toBeTruthy();
      expect(screen.queryByText(/Solo Challenge/)).toBeNull();
    } finally {
      randSpy.mockRestore();
      vi.useRealTimers();
    }
  });
});
