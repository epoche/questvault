// @vitest-environment happy-dom
import React, { useEffect } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MotionConfig, MotionGlobalConfig } from 'motion/react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { App } from '../../src/App';
import { ACHIEVEMENTS } from '../../src/core/achievements';
import { compute14DayTrend, hashParentPin } from '../../src/core/analytics';
import { audioService } from '../../src/core/audio';
import { createInitialPlayerState } from '../../src/core/economy';
import { getMasteryKey } from '../../src/core/mastery';
import { COLLECTIBLES } from '../../src/core/packs';
import {
  applyArcadeClosedLoop,
  applyExploreUnitCompletion,
  applyLogicModuleCompletion,
  applyMixedWarmupCompletion,
} from '../../src/core/playerActions';
import { STORAGE_KEY } from '../../src/core/repository';
import { BUILTIN_CHAPTER_SERIES } from '../../src/subjects/chinese/chapterStories';
import { BUILTIN_CHINESE_RHETORIC_SETS } from '../../src/subjects/chinese/chineseRhetoricSets';
import { BUILTIN_LOOK_ALIKE_SETS } from '../../src/subjects/chinese/lookAlikeSets';
import { BUILTIN_MEASURE_IDIOM_SETS } from '../../src/subjects/chinese/measureIdiomSets';
import { BUILTIN_RADICAL_FAMILIES } from '../../src/subjects/chinese/radicalFamilies';
import { CHINESE_READING_QUESTS } from '../../src/subjects/chinese/readingQuests';
import { BUILTIN_SENTENCE_PATTERN_SETS } from '../../src/subjects/chinese/sentencePatternSets';
import { BUILTIN_SHORT_ESSAY_PROMPTS } from '../../src/subjects/chinese/shortEssayPrompts';
import { BUILTIN_TYPO_PUNCTUATION_SETS } from '../../src/subjects/chinese/typoPunctuationSets';
import { BUILTIN_CHINESE_SETS } from '../../src/subjects/chinese/wordSets';
import { BUILTIN_ENGLISH_CHAPTER_SERIES } from '../../src/subjects/english/englishChapterStories';
import { BUILTIN_FIGURATIVE_SETS } from '../../src/subjects/english/figurativeSets';
import { ENGLISH_GRAMMAR_SETS } from '../../src/subjects/english/grammarSets';
import { ENGLISH_READING_QUESTS } from '../../src/subjects/english/readingQuests';
import { ENGLISH_ROOT_FAMILIES } from '../../src/subjects/english/rootFamilies';
import { computeBeeLevelMastery } from '../../src/subjects/english/spellingDiagnosticEngine';
import { ENGLISH_SPELLING_SETS } from '../../src/subjects/english/spellingSets';
import { BUILTIN_WORD_SETS } from '../../src/subjects/english/wordSets';
import { BAR_MODEL_UNITS } from '../../src/subjects/math/barModelEngine';
import { CLOCK_MEASURE_UNITS } from '../../src/subjects/math/clockMeasureEngine';
import { BUILTIN_MATH_SETS } from '../../src/subjects/math/questSets';
import { CollectibleArt } from '../../src/ui/artwork/CollectibleArt';
import { AchievementWall } from '../../src/ui/components/AchievementWall';
import { CustomWordSetDrawer } from '../../src/ui/components/CustomWordSetDrawer';
import { useMasteryQueue } from '../../src/ui/hooks/useMasteryQueue';
import { useSafeTimers } from '../../src/ui/hooks/useSafeTimers';
import { ChinesePlacementView } from '../../src/ui/views/ChinesePlacementView';
import { MathPlacementView } from '../../src/ui/views/MathPlacementView';
import { ParentView } from '../../src/ui/views/ParentView';
import { PlacementView } from '../../src/ui/views/PlacementView';
import { SpellingDiagnosticView } from '../../src/ui/views/SpellingDiagnosticView';

const prevSkipAnimations = MotionGlobalConfig.skipAnimations;

beforeAll(() => {
  MotionGlobalConfig.skipAnimations = true;
});

afterAll(() => {
  MotionGlobalConfig.skipAnimations = prevSkipAnimations;
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.useRealTimers();
});

describe('Wave 4 — Shared Hooks, Pure Actions, Registries, PlacementShell, Expanded UI & App Integration', () => {
  it('useSafeTimers cancels all pending timeouts and intervals automatically on unmount', () => {
    vi.useFakeTimers();
    const onTimeout = vi.fn();
    const onInterval = vi.fn();

    const Harness: React.FC = () => {
      const { scheduleTimeout, scheduleInterval } = useSafeTimers({ stopSpeechOnUnmount: false });
      useEffect(() => {
        scheduleTimeout(onTimeout, 500);
        scheduleInterval(onInterval, 200);
      }, [scheduleInterval, scheduleTimeout]);
      return <div>timer-harness</div>;
    };

    const view = render(<Harness />);
    vi.advanceTimersByTime(250);
    expect(onInterval).toHaveBeenCalledTimes(1);
    expect(onTimeout).toHaveBeenCalledTimes(0);

    view.unmount();
    vi.advanceTimersByTime(2000);
    expect(onTimeout).toHaveBeenCalledTimes(0);
    expect(onInterval).toHaveBeenCalledTimes(1);
  });

  it('useMasteryQueue re-queues missed items at the tail, advances on correct, and tracks first-try mastery', () => {
    let latestApi!: ReturnType<typeof useMasteryQueue<string>>;

    const Harness: React.FC = () => {
      const api = useMasteryQueue(['alpha', 'beta']);
      latestApi = api;
      return (
        <div>
          <span data-testid="mq-cur">{api.currentItem ?? 'DONE'}</span>
          <span data-testid="mq-counts">
            {api.masteredCount}/{api.totalCount}|ft:{api.firstTryHits}|combo:{api.combo}
          </span>
          <button type="button" onClick={() => api.recordAnswer(false)}>
            Miss
          </button>
          <button type="button" onClick={() => api.recordAnswer(true)}>
            Hit
          </button>
        </div>
      );
    };

    render(<Harness />);
    expect(screen.getByTestId('mq-cur').textContent).toBe('alpha');

    // Miss 'alpha' -> moves to tail, 'beta' becomes head
    fireEvent.click(screen.getByRole('button', { name: 'Miss' }));
    expect(screen.getByTestId('mq-cur').textContent).toBe('beta');
    expect(latestApi.combo).toBe(0);

    // Hit 'beta' (first try!) -> 'alpha' returns
    fireEvent.click(screen.getByRole('button', { name: 'Hit' }));
    expect(screen.getByTestId('mq-cur').textContent).toBe('alpha');
    expect(latestApi.firstTryHits).toBe(1);
    expect(latestApi.combo).toBe(1);

    // Hit 'alpha' (second try) -> queue complete
    fireEvent.click(screen.getByRole('button', { name: 'Hit' }));
    expect(screen.getByTestId('mq-cur').textContent).toBe('DONE');
    expect(latestApi.isComplete).toBe(true);
    expect(latestApi.firstTryHits).toBe(1);
    expect(latestApi.maxCombo).toBe(2);
  });

  it('playerActions pure reducers update wordMastery, runHistory, caughtFishIds, daily Chinese, and adventure stamps', () => {
    const base = createInitialPlayerState('Chloe');
    const today = '2026-12-27';

    const arcade = applyArcadeClosedLoop(base, {
      subjectId: 'english',
      questSetId: 'arcade-fishing-english',
      questSetTitle: 'Arcade: Star Sea Fishing',
      correctCount: 5,
      attemptsCount: 6,
      bestStreak: 4,
      tokensEarned: 28,
      wordOutcomes: [{ word: 'cautious', correct: true, tier: 3 }],
      caughtSpeciesIds: ['star-clownfish', 'celestial-whale'],
    });
    expect(arcade.runHistory).toHaveLength(1);
    expect(arcade.wordMastery[getMasteryKey('cautious', 'english')]?.correctFirstTry).toBe(1);
    expect(arcade.caughtFishIds).toEqual(['star-clownfish', 'celestial-whale']);

    const logic = applyLogicModuleCompletion(arcade, 'iso-cubes', 4, 5, today);
    expect(logic.state.runHistory[0].questSetId).toBe('logic-iso-cubes');
    expect(logic.state.weeklyAdventure?.stampedDates).toContain(today);

    const explore = applyExploreUnitCompletion(
      logic.state,
      {
        unitId: 'sci-g4-circuits',
        unitTitle: '好玩的電路與串並聯',
        domain: 'science',
        tier: 3,
        firstTryCorrect: 5,
        totalQuestions: 6,
        outcomes: [
          { questionId: 'q1', correct: true },
          { questionId: 'q2', correct: false },
        ],
      },
      today,
    );
    expect(explore.state.wordMastery[getMasteryKey('explore:sci-g4-circuits:q2', 'chinese')]?.missed).toBe(1);
    expect(explore.state.dailyQuest?.completedSubjects).toContain('chinese');

    const mixed = applyMixedWarmupCompletion(
      explore.state,
      'daily-warmup',
      [
        {
          correct: true,
          masteryRef: { kind: 'word', word: 'cautious', subjectId: 'english', tier: 3 },
        },
      ],
      'english',
      today,
    );
    expect(mixed.state.runHistory[0].questSetId).toBe('mixed-daily-warmup');
  });

  it('compute14DayTrend derives 5-hall totals dynamically from live catalogs and CollectibleArt isolates dual-instance SVG IDs via Map registry', () => {
    const trend = compute14DayTrend(createInitialPlayerState('Chloe'), '2026-12-27');
    const expectedEn =
      BUILTIN_WORD_SETS.length +
      ENGLISH_READING_QUESTS.length +
      ENGLISH_ROOT_FAMILIES.length +
      ENGLISH_GRAMMAR_SETS.length +
      ENGLISH_SPELLING_SETS.length +
      BUILTIN_FIGURATIVE_SETS.length +
      BUILTIN_ENGLISH_CHAPTER_SERIES.reduce((s, sr) => s + sr.episodes.length, 0);
    const expectedMath = BUILTIN_MATH_SETS.length + BAR_MODEL_UNITS.length + CLOCK_MEASURE_UNITS.length;
    const expectedZh =
      BUILTIN_CHINESE_SETS.length +
      CHINESE_READING_QUESTS.length +
      BUILTIN_RADICAL_FAMILIES.length +
      BUILTIN_MEASURE_IDIOM_SETS.length +
      BUILTIN_SENTENCE_PATTERN_SETS.length +
      BUILTIN_LOOK_ALIKE_SETS.length +
      BUILTIN_TYPO_PUNCTUATION_SETS.length +
      BUILTIN_CHINESE_RHETORIC_SETS.length +
      BUILTIN_SHORT_ESSAY_PROMPTS.length +
      BUILTIN_CHAPTER_SERIES.reduce((s, sr) => s + sr.episodes.length, 0);

    expect(trend.labCoverage.find((l) => l.id === 'english')?.total).toBe(expectedEn);
    expect(trend.labCoverage.find((l) => l.id === 'math')?.total).toBe(expectedMath);
    expect(trend.labCoverage.find((l) => l.id === 'chinese')?.total).toBe(expectedZh);

    // Verify O(1) PackId->Renderer Map across early, Phase 2D, Phase 6, and Phase 8 collectibles + dual-instance shiny ID isolation
    const sampleIds = [
      COLLECTIBLES[0].id,
      COLLECTIBLES[Math.floor(COLLECTIBLES.length / 2)].id,
      COLLECTIBLES[COLLECTIBLES.length - 1].id,
    ];
    const art = render(
      <div>
        {sampleIds.map((cid) => (
          <React.Fragment key={cid}>
            <CollectibleArt id={cid} shiny />
            <CollectibleArt id={cid} shiny />
          </React.Fragment>
        ))}
      </div>,
    );
    const ids = Array.from(art.container.querySelectorAll('[id]')).map((el) => el.id);
    expect(ids.length).toBeGreaterThanOrEqual(6);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('AchievementWall renders all 44 achievements, filters categories, and claims unlocked rewards with re-entry guard', () => {
    const player = {
      ...createInitialPlayerState('Chloe'),
      critterFriendship: { 'critter-sprout-bunny': { xp: 35 } },
    };
    const onClaim = vi.fn(() => true);

    render(<AchievementWall player={player} onClaimAchievement={onClaim} />);
    expect(screen.getByText(`全部 ${ACHIEVEMENTS.length}`)).toBeTruthy();

    // Filter to collection category where Lv.5 Soulmate badge lives
    fireEvent.click(screen.getByRole('button', { name: '盲盒收藏' }));
    const claimBtns = screen.getAllByRole('button', { name: /領取/i });
    expect(claimBtns.length).toBeGreaterThan(0);

    // Same-tick double-click only triggers onClaim once
    fireEvent.click(claimBtns[0]);
    fireEvent.click(claimBtns[0]);
    expect(onClaim).toHaveBeenCalledTimes(1);
  });

  it('CustomWordSetDrawer loads sample list, previews parsed words, and saves via onSaveAndPlay', () => {
    const onSave = vi.fn();
    const onClose = vi.fn();

    render(
      <CustomWordSetDrawer
        open={true}
        subjectId="english"
        onClose={onClose}
        onSaveAndPlay={onSave}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Sample/i }));
    const saveBtn = screen.getByRole('button', { name: /Save & Play|Create/i });
    fireEvent.click(saveBtn);
    expect(onSave).toHaveBeenCalledTimes(1);
    const saved = onSave.mock.calls[0][0];
    expect(saved.words.length).toBe(5);
    expect(saved.subjectId).toBe('english');
  });

  it('renders unified PlacementShell across English, Math, and Chinese Placement views with strictly one <h1>', () => {
    const en = render(
      <MotionConfig reducedMotion="always">
        <PlacementView
          equippedCollectibleId="critter-sprout-bunny"
          onExit={vi.fn()}
          onComplete={vi.fn()}
          onGoToMarket={vi.fn()}
        />
      </MotionConfig>,
    );
    expect(en.container.querySelectorAll('h1').length).toBe(1);
    en.unmount();

    const math = render(
      <MotionConfig reducedMotion="always">
        <MathPlacementView
          equippedCollectibleId="critter-sprout-bunny"
          onExit={vi.fn()}
          onComplete={vi.fn()}
          onGoToMarket={vi.fn()}
        />
      </MotionConfig>,
    );
    expect(math.container.querySelectorAll('h1').length).toBe(1);
    math.unmount();

    const onToggleZhuyin = vi.fn();
    const zh = render(
      <MotionConfig reducedMotion="always">
        <ChinesePlacementView
          equippedCollectibleId="critter-sprout-bunny"
          showZhuyin={true}
          onToggleZhuyin={onToggleZhuyin}
          onExit={vi.fn()}
          onComplete={vi.fn()}
          onGoToMarket={vi.fn()}
        />
      </MotionConfig>,
    );
    expect(zh.container.querySelectorAll('h1').length).toBe(1);
    fireEvent.click(screen.getByRole('button', { name: /測驗注音：關/ }));
    expect(screen.getByRole('button', { name: /測驗注音：開/ })).toBeTruthy();
    expect(onToggleZhuyin).not.toHaveBeenCalled();
    zh.unmount();
  });

  it('SpellingDiagnosticView exercises real letter-tile tap and keyboard spelling submission (not just Skip)', () => {
    const player = createInitialPlayerState('Chloe');
    const onComplete = vi.fn(() => ({
      state: player,
      accuracyPct: 100,
      correctCount: 10,
      totalCount: 10,
      sessionTokensAwarded: 20,
      certificationBonusAwarded: 0,
      totalTokensAwarded: 20,
      remainingDailyCap: 100,
      newlyUnlockedTier: null,
      masteryAfter: computeBeeLevelMastery('one-bee', player),
      graduatedWords: [],
      newlyFlaggedReviewWords: [],
    }));

    render(
      <MotionConfig reducedMotion="always">
        <SpellingDiagnosticView
          player={player}
          equippedCollectibleId="critter-sprout-bunny"
          initialLevel="one-bee"
          initialMode="quick"
          onChangePreferredSessionSize={vi.fn()}
          onCompleteSession={onComplete}
          onStartWeakDrill={vi.fn()}
          onExit={vi.fn()}
          onGoToMarket={vi.fn()}
        />
      </MotionConfig>,
    );

    fireEvent.click(screen.getByTestId('diagnostic-size-10'));
    fireEvent.click(screen.getByTestId('diagnostic-start-btn'));
    expect(screen.getByTestId('spelling-diagnostic-testing')).toBeTruthy();

    // 1. Tap a real letter tile and confirm it updates diagnostic-answer-display
    const testingRoot = screen.getByTestId('spelling-diagnostic-testing');
    const letterButtons = Array.from(testingRoot.querySelectorAll('button')).filter(
      (b) => /^[a-z]$/i.test((b.textContent ?? '').trim()),
    );
    expect(letterButtons.length).toBeGreaterThan(2);
    fireEvent.click(letterButtons[0]);
    expect(screen.getByTestId('diagnostic-answer-display').textContent?.trim().length).toBeGreaterThanOrEqual(1);

    // 2. Switch to real Keyboard mode, type letters, and submit via Check Spelling
    fireEvent.click(screen.getByRole('button', { name: /Use Keyboard/i }));
    const input = screen.getByTestId('diagnostic-keyboard-input') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'apple' } });
    expect(input.value).toBe('apple');
    fireEvent.click(screen.getByTestId('diagnostic-submit-btn'));
    expect(screen.getByTestId('diagnostic-question-feedback')).toBeTruthy();
  });

  it('App end-to-end integration: navigates to Packs Market, opens a Mystery Pack, and persists updated tokens & vault to localStorage', async () => {
    const seeded = {
      ...createInitialPlayerState('Chloe'),
      tokens: 100,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));

    render(
      <MotionConfig reducedMotion="always">
        <App />
      </MotionConfig>,
    );
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('Chloe');

    // Switch to Packs Market tab (lazy-loaded)
    fireEvent.click(screen.getAllByRole('button', { name: /Packs/i })[0]);
    await waitFor(
      () => {
        expect(screen.getByText(/Pack Market/i)).toBeTruthy();
      },
      { timeout: 5000 },
    );

    // Switch to Classic wing (48 packs) then click Open · 25 -> must show confirmation modal first without spending Tokens yet
    fireEvent.click(screen.getByTestId('market-wing-classic'));
    const openBtns = screen.getAllByRole('button', { name: /Open · 25/i });
    expect(openBtns.length).toBeGreaterThan(0);
    fireEvent.click(openBtns[0]);
    expect(screen.getByTestId('confirm-open-pack-modal')).toBeTruthy();
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).tokens).toBe(100);

    // Cancelling confirmation spends 0 Tokens
    fireEvent.click(screen.getByTestId('confirm-open-pack-cancel'));
    await waitFor(() => {
      expect(screen.queryByTestId('confirm-open-pack-modal')).toBeNull();
    });
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).tokens).toBe(100);

    // Re-click Open · 25 and confirm -> deducts 25 Tokens (75) and adds 2nd collectible!
    fireEvent.click(openBtns[0]);
    fireEvent.click(screen.getByTestId('confirm-open-pack-confirm'));

    // Verify localStorage persisted the reduced token balance (75) and 2 owned collectibles!
    await waitFor(() => {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      expect(raw).toBeTruthy();
      const persisted = JSON.parse(raw!);
      expect(persisted.tokens).toBe(75);
      const totalCopies = Object.values(persisted.vault as Record<string, number>).reduce(
        (sum, n) => sum + n,
        0,
      );
      expect(totalCopies).toBe(2);
    });
  }, 15000);

  it('useSafeTimers keeps live timers and speech alive when stopSpeechOnUnmount toggles mid-mount', () => {
    vi.useFakeTimers();
    const onTimeout = vi.fn();
    const stopSpeechSpy = vi.spyOn(audioService, 'stopSpeech');

    const Harness: React.FC<{ stopSpeech: boolean }> = ({ stopSpeech }) => {
      const { scheduleTimeout } = useSafeTimers({ stopSpeechOnUnmount: stopSpeech });
      useEffect(() => {
        scheduleTimeout(onTimeout, 500);
      }, [scheduleTimeout]);
      return <div>toggle-harness</div>;
    };

    const view = render(<Harness stopSpeech={true} />);
    vi.advanceTimersByTime(200);
    // Toggle option mid-mount: live timer must survive and stopSpeech must NOT be called
    view.rerender(<Harness stopSpeech={false} />);
    expect(stopSpeechSpy).not.toHaveBeenCalled();

    vi.advanceTimersByTime(350);
    expect(onTimeout).toHaveBeenCalledTimes(1);

    // Unmounting with stopSpeech=false respects the latest option ref
    view.unmount();
    expect(stopSpeechSpy).not.toHaveBeenCalled();
    stopSpeechSpy.mockRestore();
  });

  it('useMasteryQueue returns completedNow: false when already empty and stays synchronous across same-tick reset()+recordAnswer()', () => {
    let latestApi!: ReturnType<typeof useMasteryQueue<string>>;

    const Harness: React.FC = () => {
      const api = useMasteryQueue<string>([]);
      latestApi = api;
      return <span data-testid="mq-empty-cur">{api.currentItem ?? 'EMPTY'}</span>;
    };

    render(<Harness />);
    expect(latestApi.isComplete).toBe(true);

    // Calling recordAnswer on an already-empty queue must never claim completedNow: true
    act(() => {
      expect(latestApi.recordAnswer(false)).toEqual({ completedNow: false, nextCombo: 0 });
      expect(latestApi.recordAnswer(true)).toEqual({ completedNow: false, nextCombo: 0 });
    });

    // Same-tick reset + two rapid answers must stay completely in sync with stateRef
    let firstRes!: { completedNow: boolean; nextCombo: number };
    let secondRes!: { completedNow: boolean; nextCombo: number };
    let strayRes!: { completedNow: boolean; nextCombo: number };
    act(() => {
      latestApi.reset(['x', 'y']);
      firstRes = latestApi.recordAnswer(true);
      secondRes = latestApi.recordAnswer(true);
      strayRes = latestApi.recordAnswer(true);
    });
    expect(firstRes).toEqual({ completedNow: false, nextCombo: 1 });
    expect(secondRes).toEqual({ completedNow: true, nextCombo: 2 });
    expect(strayRes).toEqual({ completedNow: false, nextCombo: 2 });
    expect(latestApi.isComplete).toBe(true);
    expect(latestApi.maxCombo).toBe(2);
    expect(latestApi.firstTryHits).toBe(2);
  });

  it('ParentView whitelists and deduplicates completion counters so legacy or duplicate IDs never render completed > total', () => {
    const allBarIds = BAR_MODEL_UNITS.map((u) => u.id);
    const allGrammarIds = ENGLISH_GRAMMAR_SETS.map((g) => g.id);
    const seeded = {
      ...createInitialPlayerState('Chloe'),
      parentPinHash: hashParentPin('2468'),
      completedBarModelIds: [...allBarIds, allBarIds[0], 'legacy-unknown-bar-id'],
      completedGrammarIds: [...allGrammarIds, allGrammarIds[0], 'legacy-unknown-grammar-id'],
      completedMeasureIds: ['legacy-unknown-measure-id'],
    };

    render(
      <MotionConfig reducedMotion="always">
        <ParentView
          player={seeded}
          onExit={vi.fn()}
          onStartEnglishRun={vi.fn()}
          onStartChineseRun={vi.fn()}
          onOpenCustomImporter={vi.fn()}
          onDeleteCustomSet={vi.fn()}
          onSetParentPin={vi.fn()}
        />
      </MotionConfig>,
    );

    const pinInput = screen.getByLabelText('家長 4 位數 PIN 碼');
    fireEvent.change(pinInput, { target: { value: '2468' } });
    fireEvent.click(screen.getByRole('button', { name: '解鎖進入' }));

    fireEvent.click(screen.getByTestId('parent-tab-planner'));
    fireEvent.click(screen.getByTestId('accordion-toggle-subject-labs'));

    expect(
      screen.getByText(new RegExp(`數學圖解 ${BAR_MODEL_UNITS.length}/${BAR_MODEL_UNITS.length}`)),
    ).toBeTruthy();
    expect(
      screen.getByText(new RegExp(`文法 ${ENGLISH_GRAMMAR_SETS.length}/${ENGLISH_GRAMMAR_SETS.length}`)),
    ).toBeTruthy();
    expect(
      screen.getByText(new RegExp(`量詞 0/${BUILTIN_MEASURE_IDIOM_SETS.length}`)),
    ).toBeTruthy();
  });
});
