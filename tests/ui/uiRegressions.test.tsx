// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MotionConfig, MotionGlobalConfig } from 'motion/react';
import { exportPlayerStateJson } from '../../src/core/repository';
import {
  createInitialPlayerState,
  getQuestRewardPolicy,
  placeCritterInRoomSlot,
  updateCritterRoomTheme,
} from '../../src/core/economy';
import { COLLECTIBLES, MYSTERY_PACKS } from '../../src/core/packs';
import { BUILTIN_LOOK_ALIKE_SETS } from '../../src/subjects/chinese/lookAlikeSets';
import { CHINESE_READING_QUESTS } from '../../src/subjects/chinese/readingQuests';
import { BUILTIN_FIGURATIVE_SETS } from '../../src/subjects/english/figurativeSets';
import { BUILTIN_MATH_SETS } from '../../src/subjects/math/questSets';
import { CLOCK_MEASURE_UNITS } from '../../src/subjects/math/clockMeasureEngine';
import { audioService } from '../../src/core/audio';
import { CollectibleArt } from '../../src/ui/artwork/CollectibleArt';
import { CritterRoomBackdrop } from '../../src/ui/artwork/CritterRoomArt';
import { MathVisual } from '../../src/ui/artwork/MathVisual';
import { ClockMeasureQuestView } from '../../src/ui/views/ClockMeasureQuestView';
import { FigurativeLabView } from '../../src/ui/views/FigurativeLabView';
import { HomeView } from '../../src/ui/views/HomeView';
import { LookAlikeHanziView } from '../../src/ui/views/LookAlikeHanziView';
import { MarketView } from '../../src/ui/views/MarketView';
import { MathRunView } from '../../src/ui/views/MathRunView';
import { MixedWarmupView } from '../../src/ui/views/MixedWarmupView';
import { PlacementView } from '../../src/ui/views/PlacementView';
import { ReadingRunView } from '../../src/ui/views/ReadingRunView';
import { VaultView } from '../../src/ui/views/VaultView';
import { WritingLogView } from '../../src/ui/views/WritingLogView';
import { getWeekDateKeys, recordAdventureStamp } from '../../src/core/adventureMap';
import { compute14DayTrend, hashParentPin } from '../../src/core/analytics';
import { feedCritterTreat, petCritter, recordCritterPopQuizResult } from '../../src/core/critterCare';
import { recordWordOutcome } from '../../src/core/mastery';
import { ParentTrendSvg } from '../../src/ui/artwork/ParentTrendSvg';
import { CritterRoomPanel } from '../../src/ui/components/CritterRoomPanel';
import { DeviceVoiceSyncPanel } from '../../src/ui/components/DeviceVoiceSyncPanel';
import { TopBar } from '../../src/ui/components/TopBar';
import { WeeklyAdventureBar } from '../../src/ui/components/WeeklyAdventureBar';
import { useKeyboardSafeArea } from '../../src/ui/hooks/useKeyboardSafeArea';
import { BUILTIN_WORD_SETS } from '../../src/subjects/english/wordSets';
import { BUILTIN_CHINESE_SETS } from '../../src/subjects/chinese/wordSets';
import { RunView } from '../../src/ui/views/RunView';
import { ChineseRunView } from '../../src/ui/views/ChineseRunView';
import { ExploreScienceSvg } from '../../src/ui/artwork/ExploreScienceSvg';
import { ExploreSocialSvg } from '../../src/ui/artwork/ExploreSocialSvg';
import { ExploreLabView } from '../../src/ui/views/ExploreLabView';
import { ENGLISH_SPELLING_SETS, getAllSpellingItems } from '../../src/subjects/english/spellingSets';
import { SpellingStageSvg } from '../../src/ui/artwork/SpellingStageSvg';
import { SpellingDiagnosticSvg } from '../../src/ui/artwork/SpellingDiagnosticSvg';
import { SpellingBeeView } from '../../src/ui/views/SpellingBeeView';
import { SpellingDiagnosticView } from '../../src/ui/views/SpellingDiagnosticView';
import { SpellingHubView } from '../../src/ui/views/SpellingHubView';
import { SpellOffView } from '../../src/ui/views/SpellOffView';
import { SpellingStudyListView } from '../../src/ui/views/SpellingStudyListView';
import { ParentView } from '../../src/ui/views/ParentView';
import { CustomSpellingModal } from '../../src/ui/components/CustomSpellingModal';
import { AppErrorBoundary } from '../../src/ui/components/AppErrorBoundary';
import { App } from '../../src/App';
import {
  getSpellingItemsByBeeLevel,
  recordSpellingDiagnosticSession,
  setSpellingWordFlag,
} from '../../src/subjects/english/spellingDiagnosticEngine';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const FULL_POLICY = getQuestRewardPolicy(createInitialPlayerState('Chloe'), {
  questSetId: 'test-set-new',
  kind: 'static',
  subjectId: 'english',
  todayKey: '2026-11-24',
});

describe('UI Component Regressions (happy-dom + React Testing Library)', () => {
  it('enforces synchronous re-entry locks in FigurativeLabView: rapid double-clicks never double-complete', () => {
    const questSet = BUILTIN_FIGURATIVE_SETS[0];
    const onComplete = vi.fn();

    render(
      <FigurativeLabView
        questSet={questSet}
        equippedCollectibleId="fox-01"
        rewardPolicy={FULL_POLICY}
        onComplete={onComplete}
        onExit={vi.fn()}
        onGoToMarket={vi.fn()}
      />,
    );

    for (let i = 0; i < questSet.questions.length; i++) {
      const q = questSet.questions[i];
      const correctBtn = screen.getByRole('button', { name: new RegExp(q.choices[q.correctIndex].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) });
      // Rapid double-click on choice in the same tick
      fireEvent.click(correctBtn);
      fireEvent.click(correctBtn);

      const isLast = i === questSet.questions.length - 1;
      const nextBtn = screen.getByRole('button', {
        name: isLast ? /Finish Quest/i : /Got It, Next/i,
      });
      // Rapid double-click on Next / Finish
      fireEvent.click(nextBtn);
      fireEvent.click(nextBtn);
    }

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete.mock.calls[0][0].correctCount).toBe(questSet.questions.length);
  });

  it('enforces re-entry lock & respects showZhuyin=false on wrong answers in LookAlikeHanziView', () => {
    const questSet = BUILTIN_LOOK_ALIKE_SETS[0];
    const onComplete = vi.fn();

    const { container } = render(
      <LookAlikeHanziView
        questSet={questSet}
        equippedCollectibleId="fox-01"
        showZhuyin={false}
        rewardPolicy={FULL_POLICY}
        onToggleZhuyin={vi.fn()}
        onComplete={onComplete}
        onExit={vi.fn()}
        onGoToMarket={vi.fn()}
      />,
    );

    // Advance from Stage 1 compare to Stage 2 sprint
    const startSprintBtn = screen.getByRole('button', { name: /開始 5 題辨字衝刺/i });
    fireEvent.click(startSprintBtn);

    // Intentionally miss question 0 to verify wrong-answer banner hides <rt> zhuyin when showZhuyin=false
    const q0 = questSet.questions[0];
    const wrongIdx = q0.correctIndex === 0 ? 1 : 0;
    const wrongBtn = screen.getByRole('button', { name: new RegExp(q0.choices[wrongIdx]) });
    fireEvent.click(wrongBtn);
    fireEvent.click(wrongBtn);
    expect(container.querySelectorAll('rt').length).toBe(0);

    // Advance through remaining questions with rapid double-clicks
    for (let i = 0; i < questSet.questions.length; i++) {
      if (i > 0) {
        const q = questSet.questions[i];
        const btn = screen.getByRole('button', { name: new RegExp(q.choices[q.correctIndex]) });
        fireEvent.click(btn);
        fireEvent.click(btn);
      }
      const isLast = i === questSet.questions.length - 1;
      const nextBtn = screen.getByRole('button', {
        name: isLast ? /看結算寶箱/i : /我知道了，下一題/i,
      });
      fireEvent.click(nextBtn);
      fireEvent.click(nextBtn);
    }

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete.mock.calls[0][0].correctCount).toBe(questSet.questions.length - 1);
  });

  it('enforces re-entry lock in PlacementView against same-tick double-clicks', () => {
    const onComplete = vi.fn();
    render(
      <PlacementView
        equippedCollectibleId="fox-01"
        onExit={vi.fn()}
        onComplete={onComplete}
        onGoToMarket={vi.fn()}
      />,
    );

    // Warm-Up 1 of N should be displayed initially
    expect(screen.getByText(/Warm-Up 1 of \d+/i)).toBeTruthy();

    // Find all 4 choice buttons inside the grid and double-click rapidly
    const allButtons = screen.getAllByRole('button');
    const choiceButtons = allButtons.filter(
      (b) => !/Exit|Hear Word|Skip/i.test(b.textContent ?? ''),
    );
    expect(choiceButtons.length).toBeGreaterThanOrEqual(4);
    fireEvent.click(choiceButtons[0]);
    fireEvent.click(choiceButtons[1]);

    // Should still be on Warm-Up 1 (not skipped ahead) and never fired onComplete
    expect(screen.getByText(/Warm-Up 1 of \d+/i)).toBeTruthy();
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('prevents ghost completion in MathRunView when exiting early while timers are pending', () => {
    vi.useFakeTimers();
    const onExit = vi.fn();
    const onCompleteRun = vi.fn();
    const mathSet = BUILTIN_MATH_SETS[0];

    const { unmount } = render(
      <MathRunView
        questSet={mathSet}
        equippedCollectibleId="fox-01"
        currentTotalTokens={50}
        rewardPolicy={FULL_POLICY}
        onExit={onExit}
        onCompleteRun={onCompleteRun}
        onGoToMarket={vi.fn()}
      />,
    );

    // Click Exit during Stage 0 concept card
    const exitBtn = screen.getByRole('button', { name: /Exit/i });
    fireEvent.click(exitBtn);
    expect(onExit).toHaveBeenCalledTimes(1);

    // Unmount and flush any lingering timers for 3 seconds
    unmount();
    vi.advanceTimersByTime(3000);
    expect(onCompleteRun).not.toHaveBeenCalled();
  });

  it('filters VaultView live search ("Origami"), Craftable/Favorites pills, and resets empty search', () => {
    const player = createInitialPlayerState('Chloe');
    const firstItem = COLLECTIBLES[0];
    player.vault[firstItem.id] = 3; // Craftable Shiny
    player.vault['music-origami-crane'] = 1; // Unlocked Origami Paper Crane
    player.favoriteCollectibleIds = [firstItem.id];

    render(
      <VaultView
        player={player}
        onEquipAvatar={vi.fn()}
        onSellDuplicate={vi.fn()}
        onCraftShiny={vi.fn()}
        onMeltForStarDust={vi.fn()}
        onWishUnlock={() => true}
        onFuseFiveUp={() => null}
        onToggleFavorite={vi.fn()}
      />,
    );

    const searchInput = screen.getByLabelText('Search Vault collectibles') as HTMLInputElement;
    fireEvent.change(searchInput, { target: { value: 'Origami' } });
    expect(screen.getByText(/Origami Paper Crane/i)).toBeTruthy();

    // Nonexistent query shows reset button and clears search
    fireEvent.change(searchInput, { target: { value: 'zzzz_no_such_critter' } });
    const resetBtn = screen.getByRole('button', { name: /Show All/i });
    fireEvent.click(resetBtn);
    expect(searchInput.value).toBe('');

    // Craftable filter pill shows our 3x item
    const craftableBtn = screen.getByRole('button', { name: /Craft 3→1/i });
    fireEvent.click(craftableBtn);
    expect(screen.getAllByText(firstItem.name).length).toBeGreaterThanOrEqual(1);
  }, 15_000);

  it('supports MarketView Pinned Wishlist Pack: progress when short, Open Now when affordable, and unpin', () => {
    const pack = MYSTERY_PACKS[0];
    const onOpenPack = vi.fn();
    const onToggleWishlistPack = vi.fn();

    // Case 1: Insufficient tokens
    const poorPlayer = createInitialPlayerState('Chloe');
    poorPlayer.tokens = Math.max(0, pack.cost - 10);
    poorPlayer.pinnedWishlistPackId = pack.id;

    const { rerender } = render(
      <MarketView
        player={poorPlayer}
        onOpenPack={onOpenPack}
        onGoToQuests={vi.fn()}
        onToggleWishlistPack={onToggleWishlistPack}
      />,
    );

    expect(screen.getByText(/10 more Tokens/i)).toBeTruthy();

    // Case 2: Affordable tokens -> shows Open Now button and fires onOpenPack
    const richPlayer = { ...poorPlayer, tokens: pack.cost + 20 };
    rerender(
      <MarketView
        player={richPlayer}
        onOpenPack={onOpenPack}
        onGoToQuests={vi.fn()}
        onToggleWishlistPack={onToggleWishlistPack}
      />,
    );

    const openNowBtn = screen.getByRole('button', { name: new RegExp(`Open Now · ${pack.cost}`) });
    fireEvent.click(openNowBtn);
    expect(onOpenPack).toHaveBeenCalledWith(pack.id);

    // Unpin wishlist pack
    const unpinBtn = screen.getByRole('button', { name: 'Unpin wishlist pack' });
    fireEvent.click(unpinBtn);
    expect(onToggleWishlistPack).toHaveBeenCalledWith(pack.id);
  });

  it('handles WritingLogView JSON Backup Restore: rejects corrupt JSON safely and imports valid JSON', async () => {
    const player = createInitialPlayerState('Chloe');
    const onImportState = vi.fn();

    const { container } = render(
      <WritingLogView
        player={player}
        activeSubjectId="english"
        onSelectSubject={vi.fn()}
        onImportState={onImportState}
        onStartEnglishRun={vi.fn()}
        onStartMathRun={vi.fn()}
        onStartChineseRun={vi.fn()}
        onGoToQuests={vi.fn()}
      />,
    );

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput).toBeTruthy();

    // 1. Corrupt JSON -> shows error without calling onImportState
    const badFile = new File(['{not valid json'], 'bad.json', { type: 'application/json' });
    Object.defineProperty(badFile, 'text', { value: async () => '{not valid json' });
    fireEvent.change(fileInput, { target: { files: [badFile] } });
    await vi.waitFor(() => {
      expect(screen.getByText(/valid QuestVault JSON|JSON/i)).toBeTruthy();
    });
    expect(onImportState).not.toHaveBeenCalled();

    // 2. Valid exported JSON -> opens 2-step confirmation diff preview before calling onImportState
    const backupPlayer = createInitialPlayerState('Mia');
    backupPlayer.tokens = 180;
    const validJson = exportPlayerStateJson(backupPlayer);
    const goodFile = new File([validJson], 'backup.json', { type: 'application/json' });
    Object.defineProperty(goodFile, 'text', { value: async () => validJson });
    fireEvent.change(fileInput, { target: { files: [goodFile] } });
    await vi.waitFor(() => {
      expect(screen.getByTestId('json-restore-confirm-box')).toBeTruthy();
    });
    expect(onImportState).not.toHaveBeenCalled();

    // Cancel aborts restore cleanly
    fireEvent.click(screen.getByTestId('json-restore-cancel-btn'));
    expect(screen.queryByTestId('json-restore-confirm-box')).toBeNull();
    expect(onImportState).not.toHaveBeenCalled();

    // Re-select and Confirm triggers onImportState with restored displayName & tokens
    const goodFile2 = new File([validJson], 'backup2.json', { type: 'application/json' });
    Object.defineProperty(goodFile2, 'text', { value: async () => validJson });
    fireEvent.change(fileInput, { target: { files: [goodFile2] } });
    await vi.waitFor(() => {
      expect(screen.getByTestId('json-restore-confirm-btn')).toBeTruthy();
    });
    fireEvent.click(screen.getByTestId('json-restore-confirm-btn'));
    expect(onImportState).toHaveBeenCalledTimes(1);
    expect(onImportState.mock.calls[0][0].displayName).toBe('Mia');
    expect(onImportState.mock.calls[0][0].tokens).toBe(180);
  });

  it('renders strictly one <h1> in HomeView, toggles Arcade Hall, and closes TopBar menu on Escape', () => {
    const player = createInitialPlayerState('Chloe');

    const { container } = render(
      <>
        <TopBar
          player={player}
          activeTab="quests"
          activeSubjectId="english"
          onSelectTab={vi.fn()}
          onSelectSubject={vi.fn()}
          onToggleMute={vi.fn()}
          onRenamePlayer={vi.fn()}
          onOpenParent={vi.fn()}
        />
        <HomeView
          player={player}
          activeSubjectId="english"
          activeTier={1}
          placementCompleted={false}
          showZhuyin={false}
          onSelectSubject={vi.fn()}
          onSelectTier={vi.fn()}
          onToggleZhuyin={vi.fn()}
          onStartPlacement={vi.fn()}
          onStartBlitz={vi.fn()}
          onStartCafe={vi.fn()}
          onStartFishing={vi.fn()}
          onStartBossBattle={vi.fn()}
          onStartTowerDefense={vi.fn()}
          onOpenLogicLab={vi.fn()}
          onOpenMixedWarmup={vi.fn()}
          onClaimDailyQuest={vi.fn()}
          onStartEnglishRun={vi.fn()}
          onStartEnglishRootFamily={vi.fn()}
          onStartGrammarRepairSet={vi.fn()}
          onStartMathRun={vi.fn()}
          onStartChineseRun={vi.fn()}
          onStartChineseListening={vi.fn()}
          onStartRadicalFamily={vi.fn()}
          onStartMeasureIdiomSet={vi.fn()}
          onStartChapterSeries={vi.fn()}
          onStartReadingRun={vi.fn()}
          onOpenCustomImporter={vi.fn()}
          onDeleteCustomSet={vi.fn()}
          onGoToMarket={vi.fn()}
        />
      </>,
    );

    // Strictly 1 semantic <h1>
    expect(container.querySelectorAll('h1').length).toBe(1);
    // Zero <form> or type="submit"
    expect(container.querySelectorAll('form, [type="submit"]').length).toBe(0);

    // Arcade Hall drawer toggles cleanly
    const arcadeBtn = screen.getByRole('button', { name: /Arcade Games \(5\)/i });
    expect(arcadeBtn.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(arcadeBtn);
    expect(arcadeBtn.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText('Tower Defense')).toBeTruthy();

    // TopBar subject menu opens and closes on Escape
    const subjectBtn = container.querySelector('header button[aria-haspopup="menu"]') as HTMLButtonElement;
    expect(subjectBtn.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(subjectBtn);
    expect(subjectBtn.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('menu')).toBeTruthy();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('keeps WeeklyAdventureBar collapsed by default, expands SVG island map, and enforces chest claim re-entry lock', () => {
    const weekDates = getWeekDateKeys('2026-11-25');
    let player = createInitialPlayerState('Chloe');
    player = recordAdventureStamp(player, weekDates[0], 'english');
    player = recordAdventureStamp(player, weekDates[1], 'math');
    player = recordAdventureStamp(player, weekDates[2], 'chinese');
    const onClaim = vi.fn();

    render(
      <WeeklyAdventureBar
        player={player}
        todayKey={weekDates[2]}
        isZh={false}
        onClaimMilestone={onClaim}
        onApplyMakeup={vi.fn()}
      />,
    );

    // Collapsed by default: no island SVG yet
    expect(screen.queryByRole('img', { name: /Treasure Adventure Map/i })).toBeNull();

    // Expand map
    fireEvent.click(screen.getByRole('button', { name: /Open Map/i }));
    expect(screen.getByRole('img', { name: /Treasure Adventure Map/i })).toBeTruthy();

    // Rapid double-click on 3-day Claim! chest fires onClaim strictly ONCE
    const claimBtn = screen.getByRole('button', { name: /^Claim!$/i });
    fireEvent.click(claimBtn);
    fireEvent.click(claimBtn);
    expect(onClaim).toHaveBeenCalledTimes(1);
    expect(onClaim).toHaveBeenCalledWith(3);
  });

  it('supports CritterRoomPanel 2.0 pet, treat feeding, bilingual pop-quiz re-entry lock, and 16 room stickers', () => {
    let player = createInitialPlayerState('Chloe');
    const starterId = player.equippedCollectibleId;
    player.vault[starterId] = 1;
    player.critterRoom = {
      themeId: 'strawberry-cafe',
      slots: [starterId, null, null, null, null, null, null, null],
      decorIds: [],
    };
    const todayKey = '2026-11-24';

    const onPet = vi.fn((cid: string) => {
      const res = petCritter(player, cid, todayKey);
      player = res.state;
      return res;
    });
    const onFeed = vi.fn((cid: string, treatId: 'boba' | 'daifuku' | 'cookie') => {
      const res = feedCritterTreat(player, cid, treatId, todayKey);
      player = res.state;
      return res;
    });
    const onPopQuiz = vi.fn((cid: string, isCorrect: boolean) => {
      const res = recordCritterPopQuizResult(player, cid, isCorrect, todayKey);
      player = res.state;
      return res;
    });

    const { container } = render(
      <CritterRoomPanel
        player={player}
        showZhuyin={false}
        onToggleZhuyin={vi.fn()}
        onUpdateRoomTheme={vi.fn()}
        onPlaceRoomCritter={vi.fn()}
        onToggleRoomDecor={vi.fn()}
        onPetCritter={onPet}
        onFeedCritterTreat={onFeed}
        onAnswerRoomPopQuiz={onPopQuiz}
      />,
    );

    // Zero <form> and displays 16 room decor stickers
    expect(container.querySelectorAll('form, [type="submit"]').length).toBe(0);
    expect(screen.getByText(/Room Decor Stickers \(16\)/)).toBeTruthy();

    // Tap placed critter in slot 0
    const placedSlotBtn = screen.getByRole('button', { name: /in Display Shelf/i });
    fireEvent.click(placedSlotBtn);

    // Same-tick double-click on Pet fires strictly ONCE
    const petBtn = screen.getByRole('button', { name: /^Pet$/i });
    fireEvent.click(petBtn);
    fireEvent.click(petBtn);
    expect(onPet).toHaveBeenCalledTimes(1);

    // Open bilingual pop-quiz bubble and double-click first choice -> fires strictly ONCE
    const quizBtn = screen.getByRole('button', { name: /Pop-Quiz/i });
    fireEvent.click(quizBtn);
    const quizContainer = screen.getByText(/English Pop-Quiz|中文驚喜小考/).closest('div')?.parentElement?.parentElement;
    expect(quizContainer).toBeTruthy();
    const choiceBtns = Array.from(quizContainer!.querySelectorAll('button')).filter(
      (b) => !/注音|Next Question/.test(b.textContent ?? '') && b.getAttribute('aria-label') !== 'Speak quiz word',
    );
    expect(choiceBtns.length).toBe(2);
    fireEvent.click(choiceBtns[0]);
    fireEvent.click(choiceBtns[0]);
    expect(onPopQuiz).toHaveBeenCalledTimes(1);
    expect(onFeed).toHaveBeenCalledTimes(0);
  });

  it('supports DeviceVoiceSyncPanel speech rate toggle, QV1 sync code generate/restore, and invalid code rejection with zero <form>', async () => {
    const player = createInitialPlayerState('Mia');
    player.tokens = 320;
    const onImportState = vi.fn();
    const onRecordBackup = vi.fn();
    const onChangeRate = vi.fn();

    const { container } = render(
      <DeviceVoiceSyncPanel
        player={player}
        onImportState={onImportState}
        onRecordBackup={onRecordBackup}
        onChangeSpeechRateMode={onChangeRate}
      />,
    );

    expect(container.querySelectorAll('form, [type="submit"]').length).toBe(0);

    // Toggle slow speech rate
    fireEvent.click(screen.getByRole('button', { name: /慢速練習 0\.82×/ }));
    expect(onChangeRate).toHaveBeenCalledWith('slow');

    // Generate portable sync code
    fireEvent.click(screen.getByRole('button', { name: /產生／複製同步短碼/ }));
    const codeBox = (await vi.waitFor(() =>
      screen.getByLabelText('Generated QuestVault sync code'),
    )) as HTMLTextAreaElement;
    expect(codeBox.value).toMatch(/^QV1[ZR]:[0-9a-f]{8}:/);
    expect(onRecordBackup).toHaveBeenCalledTimes(1);
    const validCode = codeBox.value;

    // Open restore box & reject invalid code safely
    fireEvent.click(screen.getByRole('button', { name: /貼上同步短碼還原/ }));
    const pasteBox = screen.getByLabelText('Paste QuestVault sync code') as HTMLTextAreaElement;
    fireEvent.change(pasteBox, { target: { value: 'QV1R:00000000:corrupted' } });
    fireEvent.click(screen.getByRole('button', { name: /立即驗證並還原進度/ }));
    await vi.waitFor(() => {
      expect(screen.getByText(/校驗失敗|格式不正確|損毀/)).toBeTruthy();
    });
    expect(onImportState).not.toHaveBeenCalled();

    // Paste valid generated code -> opens 2-step diff confirmation box first
    fireEvent.change(pasteBox, { target: { value: validCode } });
    fireEvent.click(screen.getByRole('button', { name: /預覽並檢查短碼|立即驗證並還原進度/ }));
    await vi.waitFor(() => {
      expect(screen.getByTestId('sync-restore-confirm-box')).toBeTruthy();
    });
    expect(onImportState).not.toHaveBeenCalled();

    // Cancel aborts without importing
    fireEvent.click(screen.getByTestId('sync-restore-cancel-btn'));
    expect(screen.queryByTestId('sync-restore-confirm-box')).toBeNull();
    expect(onImportState).not.toHaveBeenCalled();

    // Re-preview and Confirm -> restores player cleanly & clears stale generated code box
    fireEvent.click(screen.getByRole('button', { name: /預覽並檢查短碼|立即驗證並還原進度/ }));
    await vi.waitFor(() => {
      expect(screen.getByTestId('sync-restore-confirm-btn')).toBeTruthy();
    });
    fireEvent.click(screen.getByTestId('sync-restore-confirm-btn'));
    expect(onImportState).toHaveBeenCalledTimes(1);
    expect(onImportState.mock.calls[0][0].displayName).toBe('Mia');
    expect(onImportState.mock.calls[0][0].tokens).toBe(320);
    expect(screen.queryByLabelText('Generated QuestVault sync code')).toBeNull();
  });

  it('renders ClockMeasureQuestView with analog clock SVG, Zh hint toggle, re-entry lock, and zero <form>', () => {
    const unit = CLOCK_MEASURE_UNITS[0]; // clock-basic
    const onComplete = vi.fn();

    const { container } = render(
      <ClockMeasureQuestView
        unit={unit}
        equippedCollectibleId="critter-sprout-bunny"
        rewardPolicy={FULL_POLICY}
        onComplete={onComplete}
        onExit={vi.fn()}
        onGoToMarket={vi.fn()}
      />,
    );

    expect(container.querySelectorAll('form, [type="submit"]').length).toBe(0);
    expect(container.querySelectorAll('h1').length).toBe(1);
    expect(screen.getByRole('img', { name: /Analog clock/i })).toBeTruthy();

    // Toggle Traditional Chinese helper hint on/off
    const hintBtn = screen.getByRole('button', { name: /繁中提示：關/ });
    fireEvent.click(hintBtn);
    expect(screen.getByRole('button', { name: /繁中提示：開/ })).toBeTruthy();

    // Same-tick double-click on choice button triggers single answer evaluation (never double-completes)
    const choiceBtns = Array.from(container.querySelectorAll('section button')).filter(
      (b) => b.getAttribute('aria-label') !== 'Read question aloud',
    );
    expect(choiceBtns.length).toBe(4);
    fireEvent.click(choiceBtns[0]);
    fireEvent.click(choiceBtns[1]);
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('renders ParentTrendSvg with isolated useId defs and DeviceVoiceSyncPanel sandbox-safe offline badge', () => {
    const emptyPlayer = createInitialPlayerState('Chloe');
    const emptyTrend = compute14DayTrend(emptyPlayer, '2026-03-05');

    const activePlayer = createInitialPlayerState('Chloe');
    activePlayer.runHistory = [
      {
        id: 'r1',
        subjectId: 'math',
        questSetId: 'clock-basic',
        questSetTitle: 'Clock Basic',
        completedAt: new Date(2026, 2, 5, 11, 0, 0).toISOString(),
        accuracyPct: 90,
        maxCombo: 5,
        tokensEarned: 35,
      },
      {
        id: 'r2',
        subjectId: 'english',
        questSetId: 'en-t1-action-heroes',
        questSetTitle: 'Action Heroes',
        completedAt: new Date(2026, 2, 4, 15, 0, 0).toISOString(),
        accuracyPct: 100,
        maxCombo: 6,
        tokensEarned: 35,
      },
    ];
    const activeTrend = compute14DayTrend(activePlayer, '2026-03-05');

    const { container } = render(
      <>
        <ParentTrendSvg trend={emptyTrend} />
        <ParentTrendSvg trend={activeTrend} />
        <DeviceVoiceSyncPanel player={activePlayer} />
      </>,
    );

    expect(container.querySelectorAll('form, [type="submit"]').length).toBe(0);
    // Two charts rendered concurrently must have distinct linearGradient IDs (zero static SVG ID collision)
    const gradIds = Array.from(container.querySelectorAll('linearGradient')).map((g) => g.id);
    expect(gradIds.length).toBe(2);
    expect(new Set(gradIds).size).toBe(2);
    // Empty state callout shows on empty chart, polyline shows on populated chart
    expect(screen.getByText(/近 14 天尚無闖關紀錄/)).toBeTruthy();
    expect(container.querySelectorAll('svg path').length).toBeGreaterThanOrEqual(1);
    // Offline badge safely degrades in happy-dom / strict sandbox without throwing
    expect(screen.getByTestId('pwa-offline-status-badge').textContent).toContain('離線');
  });

  it('auto-pilots HomeView Hero CTA with Weekly Focus badge and renders ClockMeasureSvg in Mistake Clinic', async () => {
    const player = createInitialPlayerState('Chloe');
    player.weeklyFocusTracks = ['clock-measure'];
    player.wordMastery = recordWordOutcome(player.wordMastery, {
      word: 'Clock: Read 3:15',
      subjectId: 'math',
      tier: 1,
      outcome: 'missed',
    });

    const onStartClockMeasure = vi.fn();
    const { unmount } = render(
      <HomeView
        player={player}
        activeSubjectId="english"
        activeTier={1}
        placementCompleted={false}
        showZhuyin={false}
        onSelectSubject={vi.fn()}
        onSelectTier={vi.fn()}
        onToggleZhuyin={vi.fn()}
        onStartPlacement={vi.fn()}
        onStartBlitz={vi.fn()}
        onStartCafe={vi.fn()}
        onStartFishing={vi.fn()}
        onStartBossBattle={vi.fn()}
        onStartTowerDefense={vi.fn()}
        onOpenLogicLab={vi.fn()}
        onOpenMixedWarmup={vi.fn()}
        onClaimDailyQuest={vi.fn()}
        onStartEnglishRun={vi.fn()}
        onStartEnglishRootFamily={vi.fn()}
        onStartGrammarRepairSet={vi.fn()}
        onStartMathRun={vi.fn()}
        onStartClockMeasureUnit={onStartClockMeasure}
        onStartChineseRun={vi.fn()}
        onStartChineseListening={vi.fn()}
        onStartRadicalFamily={vi.fn()}
        onStartMeasureIdiomSet={vi.fn()}
        onStartChapterSeries={vi.fn()}
        onStartReadingRun={vi.fn()}
        onOpenCustomImporter={vi.fn()}
        onDeleteCustomSet={vi.fn()}
        onGoToMarket={vi.fn()}
      />,
    );

    const badge = await screen.findByTestId('hero-focus-badge');
    expect(badge.textContent).toContain('Weekly Focus');
    fireEvent.click(badge.closest('button') as HTMLButtonElement);
    expect(onStartClockMeasure).toHaveBeenCalledTimes(1);
    expect(onStartClockMeasure.mock.calls[0][0].id).toBe('clock-basic');
    unmount();

    // Mistake Clinic renders ClockMeasureSvg for missed Clock & Measure skill
    const { container } = render(
      <MixedWarmupView
        mode="mistake-clinic"
        player={player}
        showZhuyin={false}
        onToggleZhuyin={vi.fn()}
        onComplete={vi.fn(() => ({
          tokensAwarded: 15,
          healedCount: 1,
          alreadyClaimedToday: false,
          passed: true,
        }))}
        onSwitchMode={vi.fn()}
        onExit={vi.fn()}
        onGoToMarket={vi.fn()}
      />,
    );

    expect(container.querySelectorAll('form, [type="submit"]').length).toBe(0);
    expect(screen.getByTestId('clinic-clock-measure-visual')).toBeTruthy();
  });

  it('renders us-money SVG with unique useId defs and supports Chinese tap-to-read highlight & stopSpeech cleanup', () => {
    // 1. Concurrent us-money SVGs must have isolated useId gradient IDs and zero spoiler total
    const moneySpec = {
      kind: 'us-money' as const,
      bills: [1, 5] as (1 | 5 | 10)[],
      coins: ['quarter', 'nickel', 'penny', 'dime'] as ('quarter' | 'dime' | 'nickel' | 'penny')[],
      mode: 'count' as const,
    };
    const { container: moneyContainer, unmount: unmountMoney } = render(
      <>
        <MathVisual spec={moneySpec} />
        <MathVisual spec={moneySpec} />
      </>,
    );
    const defsIds = Array.from(
      moneyContainer.querySelectorAll('radialGradient, linearGradient'),
    ).map((el) => el.id);
    expect(defsIds.length).toBe(6);
    expect(new Set(defsIds).size).toBe(6);
    expect(moneyContainer.textContent).toContain('$5');
    expect(moneyContainer.textContent).toContain('25¢');
    expect(moneyContainer.textContent).not.toContain('$6.41'); // zero spoiler!
    unmountMoney();

    // 2. Chinese ReadingRunView tap-any-sentence warm-yellow highlight + auto read-along + unmount cleanup
    vi.useFakeTimers();
    const speakSpy = vi
      .spyOn(audioService, 'speak')
      .mockImplementation((_text, _lang, _rate, callbacks) => {
        callbacks?.onEnd?.();
      });
    const stopSpy = vi.spyOn(audioService, 'stopSpeech').mockImplementation(() => {});

    try {
      const zhSet = CHINESE_READING_QUESTS[0];
      const { container, unmount } = render(
        <ReadingRunView
          questSet={zhSet}
          equippedCollectibleId="critter-sprout-bunny"
          showZhuyin={false}
          rewardPolicy={FULL_POLICY}
          onToggleZhuyin={vi.fn()}
          onExit={vi.fn()}
          onCompleteReading={vi.fn()}
          onGoToMarket={vi.fn()}
        />,
      );

      expect(container.querySelectorAll('form, [type="submit"]').length).toBe(0);
      expect(container.querySelectorAll('h1').length).toBe(1);

      // Tap sentence 0 when speech does NOT immediately end -> warm yellow highlight stays active
      speakSpy.mockImplementationOnce(() => {});
      const s0 = screen.getByTestId('zh-sentence-btn-0');
      fireEvent.click(s0);
      expect(s0.getAttribute('aria-pressed')).toBe('true');
      expect(s0.className).toContain('bg-[#FEF08A]');
      expect(speakSpy).toHaveBeenCalledWith(
        zhSet.passages[0].sentences[0],
        'zh-TW',
        0.94,
        expect.any(Object),
      );

      // Start sequential auto read-along -> advances from sentence 0 to sentence 1 after 260ms pause
      const toggleBtn = screen.getByTestId('zh-readalong-toggle');
      fireEvent.click(toggleBtn);
      expect(toggleBtn.textContent).toContain('停止跟讀');
      vi.advanceTimersByTime(300);
      expect(speakSpy.mock.calls.some((c) => c[0] === zhSet.passages[0].sentences[1])).toBe(true);

      // Clicking Read Question during active auto read-along must stop read-along cleanly (never stuck!)
      fireEvent.click(screen.getByRole('button', { name: '朗讀題目' }));
      expect(toggleBtn.textContent).toContain('逐句自動跟讀');
      expect(s0.getAttribute('aria-pressed')).toBe('false');

      // Unmount triggers audioService.stopSpeech() cleanly
      stopSpy.mockClear();
      unmount();
      expect(stopSpy).toHaveBeenCalled();
    } finally {
      speakSpy.mockRestore();
      stopSpy.mockRestore();
    }
  });

  it('keeps Stage 3 textarea safe above iPad virtual keyboard and avoids synchronous blur layout shift', () => {
    vi.useFakeTimers();

    function KeyboardSafeHarness() {
      const { bottomPaddingPx, handleFocus, handleBlur } = useKeyboardSafeArea();
      return (
        <div data-testid="kb-wrap" style={{ paddingBottom: `${bottomPaddingPx}px` }}>
          <textarea
            data-testid="kb-input"
            onFocus={(e) => handleFocus(e.currentTarget)}
            onBlur={handleBlur}
          />
        </div>
      );
    }

    render(<KeyboardSafeHarness />);
    const wrap = screen.getByTestId('kb-wrap');
    const input = screen.getByTestId('kb-input') as HTMLTextAreaElement;
    const scrollSpy = vi.fn();
    input.scrollIntoView = scrollSpy;

    expect(wrap.style.paddingBottom).toBe('0px');

    // Focusing textarea immediately adds >=320px bottom room and schedules 300ms re-center scroll
    fireEvent.focus(input);
    expect(Number.parseInt(wrap.style.paddingBottom, 10)).toBeGreaterThanOrEqual(320);
    expect(scrollSpy).toHaveBeenCalledTimes(1);

    act(() => {
      vi.advanceTimersByTime(310);
    });
    expect(scrollSpy).toHaveBeenCalledTimes(2);

    // Blurring keeps padding stable during the 220ms tap window so Open Chest / Quick-Start buttons never jump
    fireEvent.blur(input);
    expect(Number.parseInt(wrap.style.paddingBottom, 10)).toBeGreaterThanOrEqual(320);

    // Re-focusing inside 220ms cancels the collapse
    act(() => {
      vi.advanceTimersByTime(100);
    });
    fireEvent.focus(input);
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(Number.parseInt(wrap.style.paddingBottom, 10)).toBeGreaterThanOrEqual(320);

    // Final blur settles back to 0px cleanly after 220ms
    fireEvent.blur(input);
    act(() => {
      vi.advanceTimersByTime(240);
    });
    expect(wrap.style.paddingBottom).toBe('0px');
  });

  it('allows skipping optional Stage 3 writing bonus to complete both English RunView and ChineseRunView with re-entry lock', async () => {
    // 1. English RunView (1-word subset for fast Stage 0 -> 1 -> 2 -> 3 -> 4 progression)
    const miniEnSet = {
      ...BUILTIN_WORD_SETS[0],
      id: 'en-mini-skip-test',
      words: [BUILTIN_WORD_SETS[0].words[0]],
    };
    const enTarget = miniEnSet.words[0].word;
    const onEnComplete = vi.fn();

    const { unmount: unmountEn } = render(
      <MotionConfig reducedMotion="always" transition={{ duration: 0 }}>
        <RunView
          wordSet={miniEnSet}
          equippedCollectibleId="critter-sprout-bunny"
          currentTotalTokens={0}
          rewardPolicy={FULL_POLICY}
          onExit={vi.fn()}
          onCompleteRun={onEnComplete}
          onGoToMarket={vi.fn()}
        />
      </MotionConfig>,
    );

    // Stage 0: Spotlight -> Sprint
    fireEvent.click(screen.getByRole('button', { name: /Start Sprint/i }));
    // Stage 1: Sprint -> Upgrade (choice buttons include shortcut badge e.g. "whisper 2")
    fireEvent.click(
      await screen.findByRole('button', { name: new RegExp(`^${enTarget}\\b`, 'i') }, { timeout: 3000 }),
    );
    // Stage 2: Upgrade -> Optional Bonus Forge (wait for Stage 2 heading, not HUD pill)
    await screen.findByRole('heading', { name: /Upgrade the Sentence/i }, { timeout: 3000 });
    fireEvent.click(
      await screen.findByRole('button', { name: new RegExp(`^${enTarget}\\b`, 'i') }, { timeout: 3000 }),
    );

    // Stage 3: Optional Bonus Forge — Skip button works immediately even with empty textarea
    const enSkipBtn = await screen.findByTestId('forge-skip-complete', {}, { timeout: 3000 });
    fireEvent.click(enSkipBtn);
    fireEvent.click(enSkipBtn); // rapid double-click blocked by completedRef lock

    expect(onEnComplete).toHaveBeenCalledTimes(1);
    const enPayload = onEnComplete.mock.calls[0][0];
    expect(enPayload.writingEntry).toBeUndefined();
    expect(enPayload.summary.tokensEarned).toBeGreaterThan(0);
    expect(enPayload.summary.tokensEarned).toBeLessThan(25); // Stage 0+1+2 only, no +25 writing bonus
    expect(await screen.findByText(/Run Complete!/i, {}, { timeout: 3000 })).toBeTruthy();
    unmountEn();

    // 2. ChineseRunView (1-word subset)
    const miniZhSet = {
      ...BUILTIN_CHINESE_SETS[0],
      id: 'zh-mini-skip-test',
      words: [BUILTIN_CHINESE_SETS[0].words[0]],
    };
    const zhTarget = miniZhSet.words[0].word;
    const onZhComplete = vi.fn();

    const { unmount: unmountZh } = render(
      <MotionConfig reducedMotion="always" transition={{ duration: 0 }}>
        <ChineseRunView
          wordSet={miniZhSet}
          equippedCollectibleId="critter-sprout-bunny"
          currentTotalTokens={0}
          showZhuyin={false}
          rewardPolicy={FULL_POLICY}
          onToggleZhuyin={vi.fn()}
          onExit={vi.fn()}
          onCompleteRun={onZhComplete}
          onGoToMarket={vi.fn()}
        />
      </MotionConfig>,
    );

    // Stage 0: Spotlight -> Sprint
    fireEvent.click(screen.getByRole('button', { name: /開始快選/ }));
    // Stage 1: Sprint -> Upgrade
    fireEvent.click(
      await screen.findByRole('button', { name: new RegExp(`^${zhTarget}`) }, { timeout: 3000 }),
    );
    // Stage 2: Upgrade -> Optional Bonus Forge (wait for Stage 2 heading, not HUD pill)
    await screen.findByRole('heading', { name: /升級|錯字抓抓樂/ }, { timeout: 3000 });
    fireEvent.click(
      await screen.findByRole('button', { name: new RegExp(`^${zhTarget}`) }, { timeout: 3000 }),
    );

    // Stage 3: Optional Bonus Forge — Skip button works immediately + double-click locked
    const zhSkipBtn = await screen.findByTestId('zh-forge-skip-complete', {}, { timeout: 3000 });
    fireEvent.click(zhSkipBtn);
    fireEvent.click(zhSkipBtn);

    expect(onZhComplete).toHaveBeenCalledTimes(1);
    const zhPayload = onZhComplete.mock.calls[0][0];
    expect(zhPayload.writingEntry).toBeUndefined();
    expect(zhPayload.summary.tokensEarned).toBeGreaterThan(0);
    expect(zhPayload.summary.tokensEarned).toBeLessThan(25);
    expect(await screen.findByText(/中文關卡完成！/, {}, { timeout: 3000 })).toBeTruthy();
    unmountZh();
  }, 15_000);

  it('renders concurrent 3D volume-prism SVGs with isolated useId gradients and zero spoiler when showVolume is false', () => {
    const { container } = render(
      <>
        <MathVisual
          spec={{ kind: 'volume-prism', length: 5, width: 3, height: 2, unit: 'cm', showVolume: false }}
        />
        <MathVisual
          spec={{ kind: 'volume-prism', length: 4, width: 2, height: 3, unit: 'cm', showVolume: true }}
        />
      </>,
    );

    const gradIds = Array.from(container.querySelectorAll('linearGradient')).map((g) => g.id);
    expect(gradIds.length).toBe(6);
    expect(new Set(gradIds).size).toBe(6);
    expect(container.textContent).toContain('L = 5');
    expect(container.textContent).toContain('W = 3');
    expect(container.textContent).toContain('H = 2');
    expect(container.textContent).not.toContain('30 cubic cm'); // anti-spoiler on first prism
    expect(container.textContent).toContain('V = 4 × 2 × 3 = 24 cubic cm'); // concept reveal on second prism
  });

  it('renders concurrent ExploreScienceSvg instances with isolated useId defs and strict anti-spoiler gating', () => {
    const { container } = render(
      <>
        <ExploreScienceSvg
          spec={{
            kind: 'circuit-board',
            mode: 'closed',
            caption: '觀察電路狀態',
            answerLabel: '通路會亮燈',
          }}
          revealed={false}
        />
        <ExploreScienceSvg
          spec={{
            kind: 'circuit-board',
            mode: 'closed',
            caption: '觀察電路狀態',
            answerLabel: '通路會亮燈',
          }}
          revealed={true}
        />
        <ExploreScienceSvg
          spec={{
            kind: 'moon-phase',
            phase: 'first-quarter',
            caption: '右半邊亮',
            answerLabel: '上弦月',
          }}
          revealed={false}
        />
        <ExploreScienceSvg
          spec={{
            kind: 'moon-phase',
            phase: 'full',
            caption: '圓滿月亮',
            answerLabel: '十五滿月',
          }}
          revealed={true}
        />
      </>,
    );

    const defIds = Array.from(
      container.querySelectorAll('linearGradient, radialGradient, clipPath'),
    ).map((el) => el.id);
    expect(defIds.length).toBeGreaterThanOrEqual(6);
    expect(new Set(defIds).size).toBe(defIds.length);
    // Anti-spoiler: hidden answerLabel on unrevealed moon-phase must NOT leak
    expect(container.textContent).not.toContain('上弦月');
    expect(container.textContent).toContain('十五滿月');
    expect(container.textContent).toContain('通路會亮燈');
  });

  it('supports ExploreLabView grade switching, Zhuyin toggle, zh-TW read-aloud, stopSpeech on exit, and re-entry lock', () => {
    const speakSpy = vi.spyOn(audioService, 'speak').mockImplementation(() => {});
    const stopSpy = vi.spyOn(audioService, 'stopSpeech').mockImplementation(() => {});
    const onToggleZhuyin = vi.fn();
    const onExit = vi.fn();
    const onCompleteUnit = vi.fn(() => ({
      tokensAwarded: 35,
      isFirstClear: true,
      remainingDailyReplayCap: 60,
    }));

    const player = createInitialPlayerState('Chloe');

    const { unmount } = render(
      <MotionConfig reducedMotion="always" transition={{ duration: 0 }}>
        <ExploreLabView
          player={player}
          todayKey="2026-12-07"
          showZhuyin={false}
          initialTier={3}
          onToggleZhuyin={onToggleZhuyin}
          onCompleteUnit={onCompleteUnit}
          onExit={onExit}
        />
      </MotionConfig>,
    );

    // Strictly single h1 in lobby
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);

    // Toggle Zhuyin
    fireEvent.click(screen.getByRole('button', { name: /注音：關/ }));
    expect(onToggleZhuyin).toHaveBeenCalledTimes(1);

    // Switch to Grade 4 Circuits unit
    fireEvent.click(screen.getByRole('button', { name: /好玩的電路與串並聯/ }));
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);

    // Read aloud card in zh-TW
    fireEvent.click(screen.getByRole('button', { name: /朗讀圖卡/ }));
    expect(speakSpy).toHaveBeenCalledWith(expect.any(String), 'zh-TW');

    // Advance through 3 encyclopedia cards to Stage 1 Sprint
    fireEvent.click(screen.getByRole('button', { name: /下一張圖卡/ }));
    fireEvent.click(screen.getByRole('button', { name: /下一張圖卡/ }));
    fireEvent.click(screen.getByRole('button', { name: /開始視覺快答/ }));

    // Anti-spoiler: question-specific englishTerm ("Open Circuit") must NOT show before answering
    expect(screen.queryByText('Open Circuit')).toBeNull();

    // Rapid double-click on first two choice buttons should lock after first click
    const choiceBtns = screen
      .getAllByRole('button')
      .filter((b) => /^[ABCD]/.test(b.textContent ?? ''));
    expect(choiceBtns).toHaveLength(4);
    fireEvent.click(choiceBtns[0]);
    fireEvent.click(choiceBtns[1]);
    // After answering, question-specific englishTerm is revealed and Next button appears
    expect(screen.getByText('Open Circuit')).toBeTruthy();
    const nextBtn = screen.getByRole('button', { name: /繼續下一題/ });
    // Rapid double-click on Next button must advance only once (advancingRef lock)
    fireEvent.click(nextBtn);
    fireEvent.click(nextBtn);

    // Back to lobby and exit triggers stopSpeech
    stopSpy.mockClear();
    fireEvent.click(screen.getByRole('button', { name: /探索館大廳/ }));
    expect(stopSpy).toHaveBeenCalled();

    stopSpy.mockClear();
    fireEvent.click(screen.getByRole('button', { name: /返回首頁/ }));
    expect(stopSpy).toHaveBeenCalled();
    expect(onExit).toHaveBeenCalledTimes(1);

    unmount();

    // Direct deep-link via initialUnitId must populate sprintQueue cleanly
    const { unmount: unmountDirect } = render(
      <MotionConfig reducedMotion="always" transition={{ duration: 0 }}>
        <ExploreLabView
          player={player}
          todayKey="2026-12-07"
          showZhuyin={false}
          initialUnitId="sci-g4-circuits"
          onToggleZhuyin={onToggleZhuyin}
          onCompleteUnit={onCompleteUnit}
          onExit={onExit}
        />
      </MotionConfig>,
    );
    fireEvent.click(screen.getByRole('button', { name: /下一張圖卡/ }));
    fireEvent.click(screen.getByRole('button', { name: /下一張圖卡/ }));
    fireEvent.click(screen.getByRole('button', { name: /開始視覺快答/ }));
    expect(screen.getAllByRole('button').filter((b) => /^[ABCD]/.test(b.textContent ?? ''))).toHaveLength(4);
    unmountDirect();

    speakSpy.mockRestore();
    stopSpy.mockRestore();
  });

  it('renders concurrent ExploreSocialSvg instances with isolated useId defs, anti-spoiler gating, and Mistake Clinic Explore visual', () => {
    const { container } = render(
      <>
        <ExploreSocialSvg
          spec={{
            kind: 'taiwan-map',
            highlightRegion: 'all',
            overlay: 'position',
            caption: '猜猜橫越台灣的紅色虛線',
            answerLabel: '北回歸線（北緯 23.5 度）',
          }}
          revealed={false}
        />
        <ExploreSocialSvg
          spec={{
            kind: 'taiwan-map',
            highlightRegion: 'all',
            overlay: 'position',
            caption: '猜猜橫越台灣的紅色虛線',
            answerLabel: '北回歸線（北緯 23.5 度）',
          }}
          revealed={true}
        />
        <ExploreSocialSvg
          spec={{
            kind: 'history-timeline',
            highlightEra: 'sail',
            caption: '台灣歷史時間軸',
            answerLabel: '17 世紀大航海時代',
          }}
          revealed={false}
        />
        <ExploreSocialSvg
          spec={{
            kind: 'history-timeline',
            highlightEra: 'qing',
            caption: '台灣歷史時間軸',
            answerLabel: '清帝國開港時期',
          }}
          revealed={true}
        />
      </>,
    );

    const defIds = Array.from(container.querySelectorAll('linearGradient')).map((el) => el.id);
    expect(defIds.length).toBeGreaterThanOrEqual(6);
    expect(new Set(defIds).size).toBe(defIds.length);
    // Anti-spoiler: unrevealed history-timeline hides '大航海' behind '？時期'
    expect(container.textContent).toContain('？時期');
    expect(container.textContent).toContain('北回歸線（北緯 23.5 度）');

    // Mistake Clinic renders Explore visual for missed Social question
    cleanup();
    let player = createInitialPlayerState('Chloe');
    player = {
      ...player,
      wordMastery: recordWordOutcome(player.wordMastery, {
        word: 'explore:soc-g5-age-of-sail:q1',
        subjectId: 'chinese',
        tier: 4,
        outcome: 'missed',
        nowIso: '2026-12-07T10:00:00.000Z',
      }),
    };

    render(
      <MotionConfig reducedMotion="always" transition={{ duration: 0 }}>
        <MixedWarmupView
          mode="mistake-clinic"
          player={player}
          showZhuyin={false}
          onToggleZhuyin={vi.fn()}
          onComplete={() => ({
            tokensAwarded: 15,
            healedCount: 1,
            alreadyClaimedToday: false,
            passed: true,
          })}
          onSwitchMode={vi.fn()}
          onExit={vi.fn()}
          onGoToMarket={vi.fn()}
        />
      </MotionConfig>,
    );

    expect(screen.getByTestId('clinic-explore-visual')).toBeTruthy();
    expect(screen.getByText(/熱蘭遮城/)).toBeTruthy();
  });

  it('launches Explore Lab unit directly from HomeView Hero CTA when explore-tw Weekly Focus is active', async () => {
    const onOpenExploreLab = vi.fn();
    const player = {
      ...createInitialPlayerState('Chloe'),
      subjectTiers: { english: 3 as const, math: 3 as const, chinese: 3 as const },
      weeklyFocusTracks: ['explore-tw' as const],
    };

    render(
      <MotionConfig reducedMotion="always" transition={{ duration: 0 }}>
        <HomeView
          player={player}
          activeSubjectId="chinese"
          activeTier={3}
          placementCompleted={true}
          showZhuyin={false}
          onSelectSubject={vi.fn()}
          onSelectTier={vi.fn()}
          onToggleZhuyin={vi.fn()}
          onStartPlacement={vi.fn()}
          onStartBlitz={vi.fn()}
          onStartCafe={vi.fn()}
          onStartFishing={vi.fn()}
          onStartBossBattle={vi.fn()}
          onOpenExploreLab={onOpenExploreLab}
          onClaimDailyQuest={vi.fn()}
          onStartEnglishRun={vi.fn()}
          onStartEnglishRootFamily={vi.fn()}
          onStartGrammarRepairSet={vi.fn()}
          onStartMathRun={vi.fn()}
          onStartChineseRun={vi.fn()}
          onStartChineseListening={vi.fn()}
          onStartRadicalFamily={vi.fn()}
          onStartMeasureIdiomSet={vi.fn()}
          onStartChapterSeries={vi.fn()}
          onStartReadingRun={vi.fn()}
          onOpenCustomImporter={vi.fn()}
          onDeleteCustomSet={vi.fn()}
          onGoToMarket={vi.fn()}
        />
      </MotionConfig>,
    );

    const heroBtn = await screen.findByRole('button', { name: /自然探索 · 好玩的電路與串並聯/ });
    fireEvent.click(heroBtn);
    expect(onOpenExploreLab).toHaveBeenCalledWith({
      domain: 'science',
      unitId: 'sci-g4-circuits',
    });
  });

  it('isolates concurrent SpellingStageSvg useId gradients and supports Stage Bee Pronouncer clues, Vocabulary Round, stopSpeech cleanup, SpellOff pause lock, and CustomSpellingModal', () => {
    vi.useFakeTimers();

    // 1. Concurrent SpellingStageSvg useId isolation
    const { container: svgBox } = render(
      <>
        <SpellingStageSvg status="idle" beeLevel="one-bee" />
        <SpellingStageSvg status="bell" beeLevel="two-bee" activeClueLabel="Greek" />
        <SpellingStageSvg status="correct" beeLevel="three-bee" roundBadge="3/5" />
      </>,
    );
    const gradIds = Array.from(svgBox.querySelectorAll('linearGradient')).map((g) => g.id);
    expect(gradIds).toHaveLength(15);
    expect(new Set(gradIds).size).toBe(15);
    cleanup();

    // 2. SpellingBeeView Stage Bee mode: Ask the Pronouncer 5 clues + Origin Cheat Sheet + Vocab Round + stopSpeech on exit
    const speakSpy = vi.spyOn(audioService, 'speak').mockImplementation(() => {});
    const stopSpy = vi.spyOn(audioService, 'stopSpeech').mockImplementation(() => {});
    const onComplete = vi.fn();
    const onExit = vi.fn();

    const sampleSet = ENGLISH_SPELLING_SETS[0]; // knight, thumb, island, wrist, castle
    const { unmount } = render(
      <MotionConfig reducedMotion="always" transition={{ duration: 0 }}>
        <SpellingBeeView
          questSet={sampleSet}
          initialMode="stage"
          vocabPoolItems={getAllSpellingItems()}
          equippedCollectibleId="critter-sprout-bunny"
          rewardPolicy={FULL_POLICY}
          onComplete={onComplete}
          onExit={onExit}
          onGoToMarket={vi.fn()}
        />
      </MotionConfig>,
    );

    // Strictly single h1
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    // Stage Bee hides definition & sentence until asked
    expect(screen.queryByText(sampleSet.items[0].definition)).toBeNull();

    // Ask Pronouncer: Definition, Part of Speech, Origin (opens cheat sheet!), Sentence (strictly ___ masked!)
    fireEvent.click(screen.getByRole('button', { name: /^Definition$/i }));
    expect(screen.getByText(sampleSet.items[0].definition)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /^Part of Speech$/i }));
    expect(screen.getByTestId('pronouncer-pos-badge').textContent).toContain('Noun');

    fireEvent.click(screen.getByRole('button', { name: /^Origin$/i }));
    expect(screen.getByTestId('origin-cheatsheet-card').textContent).toContain('Old English');

    fireEvent.click(screen.getByRole('button', { name: /^Sentence$/i }));
    expect(screen.getByText(new RegExp(sampleSet.items[0].contextSentence.slice(0, 20)))).toBeTruthy();
    expect(screen.queryByText(new RegExp(`\\b${sampleSet.items[0].word}\\b`, 'i'))).toBeNull();
    expect(speakSpy).toHaveBeenCalled();

    // Switch to keyboard and spell first 2 words to trigger Scripps Vocabulary Round
    fireEvent.click(screen.getByRole('button', { name: /Keyboard/i }));
    for (let i = 0; i < 2; i += 1) {
      const input = screen.getByLabelText('Type spelling answer');
      fireEvent.change(input, { target: { value: sampleSet.items[i].word } });
      fireEvent.click(screen.getByRole('button', { name: /Check Spelling/i }));
      act(() => {
        vi.advanceTimersByTime(800);
      });
    }

    // Vocabulary Round is now active with 4 Blooket choice buttons
    const vocabSection = screen.getByTestId('spelling-vocab-round');
    expect(vocabSection).toBeTruthy();
    const vocabChoiceBtns = Array.from(vocabSection.querySelectorAll('button')).filter(
      (b) => /[▲◆●■]/.test(b.textContent ?? ''),
    );
    expect(vocabChoiceBtns).toHaveLength(4);
    // Rapid double click locked by vocabAnsweringRef
    fireEvent.click(vocabChoiceBtns[0]);
    fireEvent.click(vocabChoiceBtns[1]);
    expect(screen.getByRole('button', { name: /Back to Spelling Stage/i })).toBeTruthy();

    // Exit stops speech cleanly
    stopSpy.mockClear();
    fireEvent.click(screen.getByRole('button', { name: /^Exit$/i }));
    expect(stopSpy).toHaveBeenCalled();
    expect(onExit).toHaveBeenCalledTimes(1);
    unmount();

    // 3. SpellOffView lobby + active 90s + wrong answer 1.5s timer pause lock
    const onSpellOffFinish = vi.fn(() => ({
      tokensAwarded: 15,
      remainingDailyCap: 45,
      isNewBest: true,
    }));
    const { unmount: unmountSpellOff } = render(
      <MotionConfig reducedMotion="always" transition={{ duration: 0 }}>
        <SpellOffView
          equippedCollectibleId="critter-sprout-bunny"
          bestScore={0}
          todayTokensEarned={0}
          onFinish={onSpellOffFinish}
          onExit={vi.fn()}
          onGoToMarket={vi.fn()}
        />
      </MotionConfig>,
    );
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: /Keyboard/i }));
    fireEvent.click(screen.getByRole('button', { name: /Start 90-Second Spell-Off/i }));
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);

    const spellOffInput = screen.getByLabelText('Spell-Off word input');
    fireEvent.change(spellOffInput, { target: { value: 'zzzzzz' } });
    fireEvent.click(screen.getByRole('button', { name: /Lock In/i }));
    expect(screen.getByTestId('spelloff-wrong-pause')).toBeTruthy();
    expect(screen.getByTestId('spelloff-timer').textContent).toContain('PAUSED');
    unmountSpellOff();

    // 4. CustomSpellingModal zero <form>, sample preview + save callback
    const onSaveAndPlay = vi.fn();
    const { container: modalContainer } = render(
      <CustomSpellingModal open={true} onClose={vi.fn()} onSaveAndPlay={onSaveAndPlay} />,
    );
    expect(modalContainer.querySelector('form')).toBeNull();
    expect(modalContainer.querySelector('[type="submit"]')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /填入範例清單/ }));
    expect(screen.getByTestId('custom-spelling-preview').textContent).toContain('自動命中內建詞庫');
    fireEvent.click(screen.getByRole('button', { name: /儲存並立即開練/ }));
    expect(onSaveAndPlay).toHaveBeenCalledTimes(1);

    speakSpy.mockRestore();
    stopSpy.mockRestore();
  });

  it('supports Spelling Bee 5-word Study Warm-Up (Cover & Peek, Listen All, mid-quiz peek anti-exploit) and 450-word Study List handbook', () => {
    vi.useFakeTimers();
    const speakSpy = vi
      .spyOn(audioService, 'speak')
      .mockImplementation((_text, _lang, _rate, callbacks) => {
        callbacks?.onEnd?.();
      });
    const stopSpy = vi.spyOn(audioService, 'stopSpeech').mockImplementation(() => {});

    // 1. SpellingBeeView with initialStudyWarmup=true
    const sampleSet = ENGLISH_SPELLING_SETS[0];
    const onComplete = vi.fn();
    const { container: beeContainer, unmount: unmountBee } = render(
      <MotionConfig reducedMotion="always" transition={{ duration: 0 }}>
        <SpellingBeeView
          questSet={sampleSet}
          initialMode="practice"
          initialStudyWarmup={true}
          vocabPoolItems={getAllSpellingItems()}
          equippedCollectibleId="critter-sprout-bunny"
          rewardPolicy={FULL_POLICY}
          onComplete={onComplete}
          onExit={vi.fn()}
          onGoToMarket={vi.fn()}
        />
      </MotionConfig>,
    );

    expect(beeContainer.querySelectorAll('form, [type="submit"]').length).toBe(0);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByTestId('spelling-study-warmup')).toBeTruthy();

    // Cover & Peek masks words + hides ruleTag (no spoiler!) and allows peeking single card
    fireEvent.click(screen.getByRole('button', { name: /Cover & Peek/i }));
    expect(screen.getByTestId('study-word-masked-0')).toBeTruthy();
    expect(screen.queryByText(new RegExp(sampleSet.items[0].ruleTag))).toBeNull();
    fireEvent.click(screen.getAllByRole('button', { name: /^Peek$/i })[0]);
    expect(screen.queryByTestId('study-word-masked-0')).toBeNull();

    // Listen All sequences through cards and stops cleanly on transition into quiz
    fireEvent.click(screen.getByRole('button', { name: /Listen All/i }));
    expect(speakSpy).toHaveBeenCalledWith(sampleSet.items[0].word, 'en-US', 0.88, expect.any(Object));
    act(() => {
      vi.advanceTimersByTime(700);
    });
    expect(speakSpy).toHaveBeenCalledWith(sampleSet.items[1].word, 'en-US', 0.88, expect.any(Object));

    // Clicking Start Practice enters quiz; answering word 1 cleanly then peeking mid-quiz via Study
    // pauses first-try bonus on remaining words (zero exploit!)
    fireEvent.click(screen.getByRole('button', { name: /Start Practice/i }));
    expect(screen.queryByTestId('spelling-study-warmup')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Keyboard/i }));
    fireEvent.change(screen.getByLabelText('Type spelling answer'), {
      target: { value: sampleSet.items[0].word },
    });
    fireEvent.click(screen.getByRole('button', { name: /Check Spelling/i }));
    act(() => {
      vi.advanceTimersByTime(800);
    });

    // Mid-quiz Study peek opens Study Warm-Up with Resume Quiz banner and marks remaining words as peeked
    fireEvent.click(screen.getByRole('button', { name: /^Study$/i }));
    expect(screen.getByTestId('spelling-study-warmup')).toBeTruthy();
    const resumeBtns = screen.getAllByRole('button', { name: /Resume Quiz/i });
    expect(resumeBtns.length).toBeGreaterThanOrEqual(1);
    fireEvent.click(resumeBtns[0]);
    for (let i = 1; i < sampleSet.items.length; i += 1) {
      fireEvent.change(screen.getByLabelText('Type spelling answer'), {
        target: { value: sampleSet.items[i].word },
      });
      fireEvent.click(screen.getByRole('button', { name: /Check Spelling/i }));
      act(() => {
        vi.advanceTimersByTime(800);
      });
    }
    expect(onComplete).toHaveBeenCalledTimes(1);
    const completionPayload = onComplete.mock.calls[0][0];
    expect(completionPayload.wordOutcomes[0].firstTryCorrect).toBe(true);
    expect(completionPayload.wordOutcomes[1].firstTryCorrect).toBe(false);
    expect(completionPayload.accuracyPct).toBe(20);

    stopSpy.mockClear();
    unmountBee();
    expect(stopSpy).toHaveBeenCalled();

    // 2. SpellingStudyListView (450 words, Greek cheat sheet, search, Cover & Peek hides cheat sheet, safe print, cleanup)
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});
    const onPracticeSet = vi.fn();
    const { container: listContainer, unmount: unmountList } = render(
      <SpellingStudyListView
        completedSpellingIds={['en-spell-t1-01']}
        wordMastery={{}}
        customSpellingSets={[]}
        onPracticeSet={onPracticeSet}
        onExit={vi.fn()}
      />,
    );

    expect(listContainer.querySelectorAll('form, [type="submit"]').length).toBe(0);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(document.body.classList.contains('qv-printing-study-list')).toBe(true);
    expect(listContainer.textContent).toContain('Showing 450 words');

    // Origin filter reveals Origin Spelling Cheat Sheet (inside collapsible Filters & Origins drawer)
    fireEvent.click(screen.getByTestId('study-toggle-filters'));
    fireEvent.click(screen.getByRole('button', { name: /Greek/i }));
    expect(screen.getByTestId('study-origin-guide').textContent).toContain('Greek Spelling Cheat Sheet');

    // Search narrows cleanly to pneumonia
    const searchInput = screen.getByLabelText('Search spelling words, definitions, or sets');
    fireEvent.change(searchInput, { target: { value: 'pneumonia' } });
    expect(listContainer.textContent).toContain('Showing 1 word');

    // Cover & Peek masks item 0 and hides origin cheat sheet (preventing example-word spoilers!)
    fireEvent.click(screen.getByRole('button', { name: /Cover & Peek/i }));
    expect(screen.getByTestId('study-list-masked-0')).toBeTruthy();
    expect(screen.queryByTestId('study-origin-guide')).toBeNull();

    // Print triggers window.print() safely
    fireEvent.click(screen.getByRole('button', { name: /Print \(/i }));
    expect(printSpy).toHaveBeenCalledTimes(1);

    // Practice Set button launches quiz with startWithStudy=false
    fireEvent.click(screen.getByRole('button', { name: /Practice Set/i }));
    expect(onPracticeSet).toHaveBeenCalledTimes(1);
    expect(onPracticeSet.mock.calls[0][1]).toBe('practice');
    expect(onPracticeSet.mock.calls[0][2]).toBe(false);

    // Unmount cleans up print class and stops speech
    stopSpy.mockClear();
    unmountList();
    expect(stopSpy).toHaveBeenCalled();
    expect(document.body.classList.contains('qv-printing-study-list')).toBe(false);

    printSpy.mockRestore();
    speakSpy.mockRestore();
    stopSpy.mockRestore();
  });

  it('launches dedicated SpellingHubView from Home Hero dock and verifies 90-set/450-word progress, Bee filters, Hide Completed, and callbacks', () => {
    const player = createInitialPlayerState('Chloe');
    player.completedSpellingIds = ['en-spell-t1-01', 'en-spell-p13c-3b-01'];
    player.bestSpellOffScore = 15;

    const onOpenSpellingHub = vi.fn();
    const { container: homeContainer, unmount: unmountHome } = render(
      <HomeView
        player={player}
        activeSubjectId="english"
        activeTier={3}
        placementCompleted={true}
        showZhuyin={false}
        onSelectSubject={vi.fn()}
        onSelectTier={vi.fn()}
        onToggleZhuyin={vi.fn()}
        onStartPlacement={vi.fn()}
        onStartBlitz={vi.fn()}
        onStartCafe={vi.fn()}
        onStartFishing={vi.fn()}
        onStartBossBattle={vi.fn()}
        onOpenSpellingHub={onOpenSpellingHub}
        onClaimDailyQuest={vi.fn()}
        onStartEnglishRun={vi.fn()}
        onStartEnglishRootFamily={vi.fn()}
        onStartGrammarRepairSet={vi.fn()}
        onStartMathRun={vi.fn()}
        onStartChineseRun={vi.fn()}
        onStartChineseListening={vi.fn()}
        onStartRadicalFamily={vi.fn()}
        onStartMeasureIdiomSet={vi.fn()}
        onStartChapterSeries={vi.fn()}
        onStartReadingRun={vi.fn()}
        onOpenCustomImporter={vi.fn()}
        onDeleteCustomSet={vi.fn()}
        onGoToMarket={vi.fn()}
      />,
    );

    // HomeView Hero quick-launch dock has Spelling Bee button (and English sub-tabs no longer duplicate it)
    const heroBeeButtons = screen.getAllByRole('button', { name: /^Spelling Bee$/i });
    expect(heroBeeButtons).toHaveLength(1);
    expect(homeContainer.textContent).not.toContain('Spelling Bee (18)');
    fireEvent.click(heroBeeButtons[0]);
    expect(onOpenSpellingHub).toHaveBeenCalledTimes(1);
    unmountHome();

    // Dedicated SpellingHubView Arena
    const onStartSpellingSet = vi.fn();
    const onOpenStudyList = vi.fn();
    const onStartSpellOff = vi.fn();
    const onOpenCustomImporter = vi.fn();
    const onExit = vi.fn();

    const { container: hubContainer } = render(
      <SpellingHubView
        player={player}
        activeTier={3}
        onStartSpellingSet={onStartSpellingSet}
        onOpenStudyList={onOpenStudyList}
        onStartSpellOff={onStartSpellOff}
        onOpenCustomImporter={onOpenCustomImporter}
        onDeleteCustomSet={vi.fn()}
        onExit={onExit}
      />,
    );

    expect(hubContainer.querySelectorAll('form, [type="submit"]').length).toBe(0);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(hubContainer.textContent).toContain('2/90 Sets · 10/450 Words');
    expect(hubContainer.textContent).toContain('Best 15');

    // Core action buttons
    fireEvent.click(screen.getByRole('button', { name: /Study List \(450\)/i }));
    expect(onOpenStudyList).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: /90s Spell-Off/i }));
    expect(onStartSpellOff).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: /Import Weekly List/i }));
    expect(onOpenCustomImporter).toHaveBeenCalledTimes(1);

    // Three Bee filter + Hide Completed hides completed en-spell-p13c-3b-01 (Greek Silent P & PN)
    fireEvent.click(screen.getByRole('button', { name: /Three Bee \(20\)/i }));
    expect(screen.getByText('Greek Silent P & PN')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Hide Completed/i }));
    expect(screen.queryByText('Greek Silent P & PN')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Showing To-Learn Only/i }));
    expect(screen.getByText('Greek Silent P & PN')).toBeTruthy();

    // Clicking a set launches SpellingBeeView in practice mode
    fireEvent.click(screen.getByText('Greek Silent P & PN'));
    expect(onStartSpellingSet).toHaveBeenCalledTimes(1);
    expect(onStartSpellingSet.mock.calls[0][0].id).toBe('en-spell-p13c-3b-01');

    fireEvent.click(screen.getByRole('button', { name: /Back to Home/i }));
    expect(onExit).toHaveBeenCalledTimes(1);
  });

  it('isolates SVG gradient and clipPath useId definitions across concurrent CritterRoomBackdrop instances and separates SVG translate from CSS animations', () => {
    const { container } = render(
      <>
        <CritterRoomBackdrop
          themeId="strawberry-cafe"
          decorIds={['decor-boba-lamp', 'decor-rainbow-neon', 'decor-starlight-string']}
          cozyLights={true}
          partyMode={true}
        />
        <CritterRoomBackdrop
          themeId="coral-pearl-palace"
          decorIds={['decor-star-mobile', 'decor-aurora-globe']}
          cozyLights={false}
          partyMode={false}
        />
        <CritterRoomBackdrop themeId="boba-beach" decorIds={[]} />
        <CritterRoomBackdrop themeId="fairy-treehouse" decorIds={[]} />
        <CritterRoomBackdrop themeId="sakura-teahouse" decorIds={[]} />
        <CritterRoomBackdrop themeId="rainbow-cloud-castle" decorIds={[]} />
        <CritterRoomBackdrop themeId="starlight-attic" decorIds={[]} />
        <CritterRoomBackdrop themeId="winter-cocoa-igloo" decorIds={[]} />
      </>,
    );

    const defIds = Array.from(
      container.querySelectorAll('linearGradient, radialGradient, clipPath'),
    ).map((el) => el.id);
    expect(defIds.length).toBeGreaterThanOrEqual(48);
    expect(new Set(defIds).size).toBe(defIds.length);

    // Prevent CSS keyframe transform animations from clobbering SVG presentation transform="translate(...)"
    const animatedTransformSelector = [
      '.qv-room-sway',
      '.qv-room-twinkle',
      '.qv-room-drift',
      '.qv-room-wave',
      '.qv-room-bubble',
      '.qv-room-petal',
      '.qv-room-steam',
      '.qv-room-shoot',
      '.qv-room-spin',
    ].join(', ');
    const clobbered = Array.from(container.querySelectorAll(animatedTransformSelector)).filter((el) =>
      el.hasAttribute('transform'),
    );
    expect(clobbered).toHaveLength(0);
  });

  it('supports CritterRoomPanel 3.0 independent per-room counters, global 1-room move notice, picker filters, Cozy Night Lights, Party Dance, and Theme Magic Toy', () => {
    vi.useFakeTimers();

    const commonItem = COLLECTIBLES.find((c) => c.rarity === 'common')!;
    const rareItem = COLLECTIBLES.find((c) => c.rarity === 'rare')!;
    const legendaryItem = COLLECTIBLES.find((c) => c.rarity === 'legendary')!;
    const chromaItem = COLLECTIBLES.find((c) => c.rarity === 'chroma')!;
    let state = createInitialPlayerState('Chloe');
    state = {
      ...state,
      vault: {
        [commonItem.id]: 1,
        [rareItem.id]: 1,
        [legendaryItem.id]: 1,
        [chromaItem.id]: 1,
      },
    };
    // Put 1 distinct critter in strawberry-cafe and 2 distinct critters in sakura-teahouse (chromaItem stays unhoused)
    state = placeCritterInRoomSlot(state, 0, commonItem.id);
    state = updateCritterRoomTheme(state, 'sakura-teahouse');
    state = placeCritterInRoomSlot(state, 1, rareItem.id);
    state = placeCritterInRoomSlot(state, 2, legendaryItem.id);
    state = updateCritterRoomTheme(state, 'strawberry-cafe');

    const onUpdateRoomTheme = vi.fn((themeId) => {
      state = updateCritterRoomTheme(state, themeId);
    });
    const onPlaceRoomCritter = vi.fn((slotIndex: number, cid: string | null) => {
      state = placeCritterInRoomSlot(state, slotIndex, cid);
    });

    const { container, rerender, unmount } = render(
      <CritterRoomPanel
        player={state}
        onUpdateRoomTheme={onUpdateRoomTheme}
        onPlaceRoomCritter={onPlaceRoomCritter}
        onToggleRoomDecor={vi.fn()}
      />,
    );

    expect(container.querySelectorAll('form, [type="submit"]').length).toBe(0);
    // 2.5D diorama WebP image renders for active room, and placed critter uses frameless figurine mode
    const dioramaImg = screen.getByTestId('room-diorama-img') as HTMLImageElement;
    expect(dioramaImg.getAttribute('src')).toBe('./art/rooms/strawberry-cafe.webp');
    expect(container.querySelectorAll('[data-variant="figurine"]').length).toBeGreaterThanOrEqual(1);

    // Arrange Spots toggle reveals per-room 2.5D furniture labels cleanly (Taiwan Traditional Chinese)
    // and tapping an occupied buddy in Arrange Mode opens the Picker dialog directly for 1-tap swap
    const arrangeBtn = screen.getByTestId('room-arrange-toggle');
    expect(arrangeBtn.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(arrangeBtn);
    expect(arrangeBtn.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByText('陽光窗邊座')).toBeTruthy();
    expect(screen.getByText('⇄ 原木展示架')).toBeTruthy();
    fireEvent.click(screen.getByLabelText(`${commonItem.name} in Display Shelf`));
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(arrangeBtn);
    expect(arrangeBtn.getAttribute('aria-pressed')).toBe('false');

    // Figurine silhouette must keep brightness(0) in inline style.filter (not overwritten by drop-shadow)
    const { container: silContainer, unmount: unmountSil } = render(
      <CollectibleArt id={commonItem.id} size={64} variant="figurine" silhouette />,
    );
    const silSvg = silContainer.querySelector('svg');
    expect(silSvg?.style.filter).toBe('brightness(0)');
    unmountSil();

    // Per-room occupancy counts on the 8 theme cards
    expect(screen.getByTestId('room-theme-count-strawberry-cafe').textContent).toBe('1/8');
    expect(screen.getByTestId('room-theme-count-sakura-teahouse').textContent).toBe('2/8');
    expect(screen.getByTestId('room-theme-count-starlight-attic').textContent).toBe('0/8');

    // Open picker dialog for slot 2 -> verify Escape dismissal, then reopen and test picker filters + cross-room move!
    fireEvent.click(screen.getByLabelText('Place critter in slot 2'));
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(screen.getByLabelText('Place critter in slot 2'));
    // Legendary critter currently in sakura-teahouse displays its room badge
    expect(screen.getByTestId(`picker-resident-badge-${legendaryItem.id}`).textContent).toContain(
      'Sakura Teahouse',
    );
    // Turning "Unhoused Only" ON hides housed critters and leaves only chromaItem
    const unhousedToggle = screen.getByTestId('room-picker-unhoused-toggle');
    fireEvent.click(unhousedToggle);
    expect(unhousedToggle.getAttribute('aria-pressed')).toBe('true');
    expect(screen.queryByTestId(`picker-resident-badge-${legendaryItem.id}`)).toBeNull();
    expect(screen.getByText(chromaItem.name)).toBeTruthy();

    // Reset unhoused toggle, filter by Legendary rarity, then move legendaryItem directly from sakura-teahouse!
    fireEvent.click(unhousedToggle);
    fireEvent.click(screen.getByTestId('room-picker-rarity-legendary'));
    expect(screen.queryByText(chromaItem.name)).toBeNull();
    fireEvent.click(screen.getByText(legendaryItem.name));
    expect(onPlaceRoomCritter).toHaveBeenCalledWith(1, legendaryItem.id);
    expect(screen.getByTestId('room-interactive-notice').textContent).toContain('搬家來到');

    // Rerender with updated state -> strawberry-cafe now 2/8, sakura-teahouse dropped to 1/8!
    rerender(
      <CritterRoomPanel
        player={state}
        onUpdateRoomTheme={onUpdateRoomTheme}
        onPlaceRoomCritter={onPlaceRoomCritter}
        onToggleRoomDecor={vi.fn()}
      />,
    );
    expect(screen.getByTestId('room-theme-count-strawberry-cafe').textContent).toBe('2/8');
    expect(screen.getByTestId('room-theme-count-sakura-teahouse').textContent).toBe('1/8');

    // Cozy Night Lights toggle
    const lightsBtn = screen.getByTestId('room-lights-toggle');
    expect(lightsBtn.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(lightsBtn);
    expect(lightsBtn.getAttribute('aria-pressed')).toBe('true');

    // Theme Magic Toy button spawns floating particles + cheerful notice
    const magicBtn = screen.getByTestId('room-magic-btn');
    expect(magicBtn.textContent).toContain('Boba Bubbles');
    fireEvent.click(magicBtn);
    expect(screen.getByTestId('room-particle-layer').children.length).toBeGreaterThanOrEqual(5);
    expect(screen.getByTestId('room-interactive-notice').textContent).toContain('草莓');

    // Window hotspot also triggers magic particles cleanly
    fireEvent.click(screen.getByTestId('room-window-hotspot'));
    expect(screen.getByTestId('room-particle-layer').children.length).toBeGreaterThanOrEqual(5);

    // Party Dance activates partyMode and auto-expires after 4.5s
    const partyBtn = screen.getByTestId('room-party-btn');
    fireEvent.click(partyBtn);
    expect(partyBtn.getAttribute('aria-pressed')).toBe('true');
    act(() => {
      vi.advanceTimersByTime(4600);
    });
    expect(partyBtn.getAttribute('aria-pressed')).toBe('false');

    // Switch room to sakura-teahouse -> stops speech cleanly, displays sakura diorama, & preserves 1% Y-depth ordering
    const stopSpeechSpy = vi.spyOn(audioService, 'stopSpeech');
    fireEvent.click(screen.getByRole('button', { name: /Sakura Teahouse/ }));
    expect(stopSpeechSpy).toHaveBeenCalledTimes(1);
    stopSpeechSpy.mockRestore();
    expect(onUpdateRoomTheme).toHaveBeenCalledWith('sakura-teahouse');
    // Place chromaItem at slot 5 (topPct: 74, foreground) and rareItem at slot 6 (topPct: 67, rear) to verify Y-depth zIndex
    state = placeCritterInRoomSlot(state, 5, chromaItem.id);
    state = placeCritterInRoomSlot(state, 6, rareItem.id);
    rerender(
      <CritterRoomPanel
        player={state}
        onUpdateRoomTheme={onUpdateRoomTheme}
        onPlaceRoomCritter={onPlaceRoomCritter}
        onToggleRoomDecor={vi.fn()}
      />,
    );
    expect(screen.getByTestId('room-diorama-img').getAttribute('src')).toBe(
      './art/rooms/sakura-teahouse.webp',
    );
    expect(screen.getByTestId('room-magic-btn').textContent).toContain('Sakura Flurry');
    const fgBtn = screen.getByLabelText(new RegExp(chromaItem.name, 'i'));
    const bgBtn = screen.getByLabelText(new RegExp(rareItem.name, 'i'));
    expect(Number(fgBtn.style.zIndex)).toBeGreaterThan(Number(bgBtn.style.zIndex));

    // Arrange Spots mode supports removing an occupied critter directly inside the Picker dialog
    fireEvent.click(screen.getByTestId('room-arrange-toggle'));
    fireEvent.click(fgBtn);
    expect(screen.getByRole('dialog')).toBeTruthy();
    const removeFromPickerBtn = screen.getByTestId('room-picker-remove-btn');
    fireEvent.click(removeFromPickerBtn);
    expect(onPlaceRoomCritter).toHaveBeenCalledWith(5, null);
    expect(screen.queryByRole('dialog')).toBeNull();
    rerender(
      <CritterRoomPanel
        player={state}
        onUpdateRoomTheme={onUpdateRoomTheme}
        onPlaceRoomCritter={onPlaceRoomCritter}
        onToggleRoomDecor={vi.fn()}
      />,
    );
    // Opening the now-empty slot 6 (#6 = index 5) omits the Remove button
    fireEvent.click(screen.getByLabelText('Place critter in slot 6'));
    expect(screen.queryByTestId('room-picker-remove-btn')).toBeNull();
    fireEvent.keyDown(document, { key: 'Escape' });

    // Unmount with active timers should clean up cleanly with zero errors
    fireEvent.click(screen.getByTestId('room-party-btn'));
    unmount();
    act(() => {
      vi.advanceTimersByTime(5000);
    });
  });

  it('supports VaultView composable "Owned Only", multi-select rarity filter, sort switcher, and room residency badges', () => {
    const foodPack = MYSTERY_PACKS.find((p) => p.category === 'food')!;
    const ownedFoodCommon = COLLECTIBLES.find(
      (c) => c.packId === foodPack.id && c.rarity === 'common',
    )!;
    const ownedLegendary = COLLECTIBLES.find((c) => c.rarity === 'legendary')!;
    const ownedChroma = COLLECTIBLES.find((c) => c.rarity === 'chroma')!;
    const ownedFirstItem = COLLECTIBLES[0];

    let player = createInitialPlayerState('Chloe');
    player = {
      ...player,
      vault: {
        [ownedFirstItem.id]: 5,
        [ownedFoodCommon.id]: 2,
        [ownedLegendary.id]: 1,
        [ownedChroma.id]: 1,
      },
    };
    player = updateCritterRoomTheme(player, 'sakura-teahouse');
    player = placeCritterInRoomSlot(player, 0, ownedChroma.id);

    const { container } = render(
      <VaultView
        player={player}
        onEquipAvatar={vi.fn()}
        onSellDuplicate={vi.fn()}
        onCraftShiny={vi.fn()}
        onMeltForStarDust={vi.fn()}
        onWishUnlock={() => true}
        onFuseFiveUp={() => null}
        onToggleFavorite={vi.fn()}
      />,
    );

    const ownedToggle = screen.getByTestId('vault-owned-only-toggle');
    expect(ownedToggle.getAttribute('aria-pressed')).toBe('false');
    expect(ownedToggle.textContent).toContain('Owned Only');
    // Paginated initial view renders 24 cards (with Show More for the rest)
    expect(screen.getAllByText('???').length).toBeGreaterThanOrEqual(15);
    expect(screen.getByTestId('vault-load-more')).toBeTruthy();

    // Turning Owned Only ON hides ALL unowned silhouettes ('???') across the entire vault
    fireEvent.click(ownedToggle);
    expect(ownedToggle.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getAllByText(ownedFirstItem.name).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(ownedFoodCommon.name).length).toBeGreaterThanOrEqual(1);
    expect(screen.queryAllByText('???')).toHaveLength(0);

    // Room residency badge appears on housed owned card (ownedChroma) and NOT on unhoused card
    expect(screen.getByTestId(`vault-room-badge-${ownedChroma.id}`).textContent).toContain(
      'Sakura Teahouse',
    );
    expect(screen.queryByTestId(`vault-room-badge-${ownedLegendary.id}`)).toBeNull();

    // Multi-select Rarity filter: select Legendary + Chroma together while Owned Only is ON!
    const legBtn = screen.getByTestId('vault-rarity-filter-legendary');
    const chromaBtn = screen.getByTestId('vault-rarity-filter-chroma');
    fireEvent.click(legBtn);
    fireEvent.click(chromaBtn);
    expect(legBtn.getAttribute('aria-pressed')).toBe('true');
    expect(chromaBtn.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByTestId(`vault-card-${ownedLegendary.id}`)).toBeTruthy();
    expect(screen.getByTestId(`vault-card-${ownedChroma.id}`)).toBeTruthy();
    expect(screen.queryByTestId(`vault-card-${ownedFoodCommon.id}`)).toBeNull();

    // Sort by Rarity High->Low puts Chroma strictly before Legendary
    fireEvent.click(screen.getByTestId('vault-sort-rarity'));
    const sortedRarityCards = Array.from(
      container.querySelectorAll('[data-testid^="vault-card-"]'),
    ).map((el) => el.getAttribute('data-testid'));
    expect(sortedRarityCards).toEqual([
      `vault-card-${ownedChroma.id}`,
      `vault-card-${ownedLegendary.id}`,
    ]);

    // Clear rarity filter and test Sort by Count High->Low (ownedFirstItem has ×5 -> first!)
    fireEvent.click(screen.getByTestId('vault-rarity-clear'));
    fireEvent.click(screen.getByTestId('vault-sort-count'));
    const sortedCountCards = Array.from(
      container.querySelectorAll('[data-testid^="vault-card-"]'),
    ).map((el) => el.getAttribute('data-testid'));
    expect(sortedCountCards[0]).toBe(`vault-card-${ownedFirstItem.id}`);

    // Filtering to an owned-only rarity with 0 matches shows rarity empty-state copy
    fireEvent.click(screen.getByTestId('vault-rarity-filter-epic'));
    expect(screen.getByText(/No critters match these rarity filters/i)).toBeTruthy();
    fireEvent.click(screen.getByTestId('vault-rarity-clear'));

    // Composes with Category filter (Food & Café -> still shows ONLY ownedFoodCommon, zero '???' silhouettes)
    fireEvent.click(screen.getByRole('button', { name: /Food & Café/i }));
    expect(screen.getAllByText(ownedFoodCommon.name).length).toBeGreaterThanOrEqual(1);
    expect(screen.queryAllByText('???')).toHaveLength(0);

    // Switching to a category with 0 owned items shows empty state + special Shiny filter keeps its dedicated empty state
    fireEvent.click(screen.getByRole('button', { name: /Holidays/i }));
    expect(screen.getByText(/Turn off "Owned Only"/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Shiny \(0\)/i }));
    expect(screen.getByText(/No Shiny Foils Crafted Yet!/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Show All/i }));
    expect(ownedToggle.getAttribute('aria-pressed')).toBe('false');

    // Turning Owned Only ON then clicking Wish List automatically switches Owned Only OFF so unowned silhouettes show
    fireEvent.click(ownedToggle);
    expect(ownedToggle.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: /Wish List/i }));
    expect(ownedToggle.getAttribute('aria-pressed')).toBe('false');
    expect(screen.getAllByText('???').length).toBeGreaterThanOrEqual(15);
  }, 15_000);

  it('Phase 14A: renders bilingual Taiwan ZH meanings, zh-TW TTS, 3-state flagging, 5-state mastery filter, Quick Triage mode, and Focus/Spot-Check launches in SpellingStudyListView', () => {
    const speakSpy = vi.spyOn(audioService, 'speak').mockImplementation(() => true);
    const stopSpy = vi.spyOn(audioService, 'stopSpeech').mockImplementation(() => {});

    const onSetWordFlag = vi.fn();
    const onStartFocusReview = vi.fn();
    const onStartSpotCheck = vi.fn();

    const { container, unmount } = render(
      <SpellingStudyListView
        completedSpellingIds={[]}
        wordMastery={{}}
        customSpellingSets={[]}
        spellingWordFlags={{ knight: 'need-review', castle: 'self-known' }}
        spellingVerifiedWords={{
          knight: {
            attempts: 2,
            verified: false,
            consecutiveCorrect: 1,
            lastTestedAt: '2026-12-27T00:00:00Z',
          },
          thumb: {
            attempts: 1,
            verified: true,
            consecutiveCorrect: 1,
            lastTestedAt: '2026-12-27T00:00:00Z',
          },
        }}
        onSetWordFlag={onSetWordFlag}
        onStartFocusReview={onStartFocusReview}
        onStartSpotCheck={onStartSpotCheck}
        onPracticeSet={vi.fn()}
        onExit={vi.fn()}
      />,
    );

    expect(container.querySelectorAll('form, [type="submit"]').length).toBe(0);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);

    // First word card (#1 knight) shows Taiwan Traditional Chinese meaning + graduation streak 1/2
    expect(screen.getByTestId('study-list-zh-0').textContent).toContain('騎士');
    expect(screen.getByTestId('study-list-item-0').textContent).toContain('Need Review · 1/2');

    // Clicking zh-TW speaker triggers zh-TW TTS
    fireEvent.click(screen.getByLabelText('Speak Chinese meaning 1'));
    expect(speakSpy).toHaveBeenCalledWith('騎士', 'zh-TW', 0.92);

    // 5-state mastery filters narrow list accurately (inside collapsible Filters & Origins drawer)
    fireEvent.click(screen.getByTestId('study-toggle-filters'));
    fireEvent.click(screen.getByTestId('study-filter-need-review'));
    expect(container.textContent).toContain('Showing 1 word');
    fireEvent.click(screen.getByTestId('study-filter-self-known'));
    expect(container.textContent).toContain('Showing 1 word');
    expect(container.textContent).toContain('castle');
    fireEvent.click(screen.getByTestId('study-filter-verified'));
    expect(container.textContent).toContain('Showing 1 word');
    expect(container.textContent).toContain('thumb');

    // Verified word cannot be downgraded via "我會了" button (disabled)
    const verifiedKnownBtn = screen.getByTestId('study-flag-known-0') as HTMLButtonElement;
    expect(verifiedKnownBtn.disabled).toBe(true);

    // Reset filter to all & test flagging toggle + Focus Review / Spot-Check callbacks
    fireEvent.click(screen.getByTestId('study-filter-all'));
    fireEvent.click(screen.getByTestId('study-flag-review-0'));
    // knight is already need-review -> clicking toggles to null
    expect(onSetWordFlag).toHaveBeenCalledWith('knight', null);

    fireEvent.click(screen.getByTestId('study-start-focus-review'));
    expect(onStartFocusReview).toHaveBeenCalledWith('all');
    fireEvent.click(screen.getByTestId('study-start-spotcheck'));
    expect(onStartSpotCheck).toHaveBeenCalledWith('all');

    // Chinese search works!
    const searchInput = screen.getByLabelText('Search spelling words, definitions, or sets');
    fireEvent.change(searchInput, { target: { value: '騎士' } });
    expect(container.textContent).toContain('Showing 1 word');

    // Quick Triage Flashcard Mode: open, mark review, reach completion summary, and close cleanly
    fireEvent.click(screen.getByTestId('study-quick-triage-btn'));
    expect(screen.getByTestId('study-quick-triage-panel')).toBeTruthy();
    expect(screen.getByTestId('triage-current-word').textContent).toContain('knight');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    onSetWordFlag.mockClear();
    fireEvent.click(screen.getByTestId('triage-mark-review'));
    expect(onSetWordFlag).toHaveBeenCalledWith('knight', 'need-review');
    expect(screen.getByTestId('study-quick-triage-panel').textContent).toContain('這一輪分類完 1 個單字');
    fireEvent.click(screen.getByRole('button', { name: /返回單字列表/ }));
    expect(screen.queryByTestId('study-quick-triage-panel')).toBeNull();

    stopSpy.mockClear();
    unmount();
    expect(stopSpy).toHaveBeenCalled();

    // Quick Triage deduplicates words shared with parent weekly lists & shows Weekly badge on custom words
    const { unmount: unmountCustom } = render(
      <SpellingStudyListView
        completedSpellingIds={[]}
        wordMastery={{}}
        customSpellingSets={[
          {
            id: 'custom-week-14a',
            title: 'Week 10 Custom',
            createdAt: '2026-12-27T00:00:00Z',
            words: [{ word: 'knight' }, { word: 'quokka' }, { word: 'wombat' }],
          },
        ]}
        onSetWordFlag={vi.fn()}
        onPracticeSet={vi.fn()}
        onExit={vi.fn()}
      />,
    );
    // 450 built-in + 2 unique custom (knight deduplicated!) = 452 triage candidates (not 453)
    expect(screen.getByTestId('study-quick-triage-btn').textContent).toContain('(452)');
    // Filtering to Weekly Lists shows Weekly badge inside Quick Triage card
    fireEvent.click(screen.getByRole('button', { name: /Weekly Lists \(3\)/ }));
    fireEvent.click(screen.getByTestId('study-quick-triage-btn'));
    expect(screen.getByTestId('study-quick-triage-panel').textContent).toContain('📋 Weekly');
    unmountCustom();

    speakSpy.mockRestore();
    stopSpy.mockRestore();
  }, 15_000);

  it('Phase 14B: isolates concurrent SpellingDiagnosticSvg useId defs with zero transform+animation conflicts', () => {
    const { container } = render(
      <div>
        <SpellingDiagnosticSvg
          level="one-bee"
          testedCount={160}
          verifiedCount={140}
          totalWords={160}
          testedPct={100}
          verifiedPct={87}
          earnedTier="trophy"
          mode="certified"
        />
        <SpellingDiagnosticSvg
          level="three-bee"
          testedCount={100}
          verifiedCount={98}
          totalWords={100}
          testedPct={100}
          verifiedPct={98}
          earnedTier="crown"
          mode="certified"
        />
      </div>,
    );

    const defsEls = Array.from(container.querySelectorAll('svg defs [id]'));
    expect(defsEls.length).toBeGreaterThanOrEqual(8);
    const ids = defsEls.map((el) => el.getAttribute('id'));
    expect(new Set(ids).size).toBe(ids.length);

    // Strictly verify zero SVG elements combine transform attribute with qv-room-* CSS animation classes
    const animatedWithTransform = Array.from(container.querySelectorAll('svg [transform]')).filter(
      (el) => /\bqv-room-/.test(el.getAttribute('class') ?? ''),
    );
    expect(animatedWithTransform).toHaveLength(0);
  });

  it('Phase 14B: completes SpellingDiagnosticView end-to-end with 3 voice modes, session size memory, weakness radar, and stopSpeech cleanup', () => {
    const speakSpy = vi.spyOn(audioService, 'speak').mockImplementation(() => true);
    const stopSpy = vi.spyOn(audioService, 'stopSpeech').mockImplementation(() => {});

    let player = createInitialPlayerState('Chloe');
    const onChangePreferredSessionSize = vi.fn();
    const onStartWeakDrill = vi.fn();
    const onCompleteSession = vi.fn((input) => {
      const res = recordSpellingDiagnosticSession(player, {
        ...input,
        todayKey: '2026-12-27',
      });
      player = res.state;
      return res;
    });

    const { container, unmount } = render(
      <SpellingDiagnosticView
        player={player}
        equippedCollectibleId={player.equippedCollectibleId}
        initialLevel="one-bee"
        initialMode="sweep"
        onChangePreferredSessionSize={onChangePreferredSessionSize}
        onCompleteSession={onCompleteSession}
        onStartWeakDrill={onStartWeakDrill}
        onExit={vi.fn()}
        onGoToMarket={vi.fn()}
      />,
    );

    expect(container.querySelectorAll('form, [type="submit"]').length).toBe(0);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);

    // Selecting 10-question limit persists preference & updates remaining sweep estimate (160/10 = 16 rounds)
    fireEvent.click(screen.getByTestId('diagnostic-size-10'));
    expect(onChangePreferredSessionSize).toHaveBeenCalledWith(10);
    expect(screen.getByTestId('diagnostic-sweep-estimate').textContent).toContain('16 sessions');

    // Switch to Chinese-prompt mode & start session
    fireEvent.click(screen.getByTestId('diagnostic-voice-zh-prompt'));
    fireEvent.click(screen.getByTestId('diagnostic-start-btn'));
    expect(screen.getByTestId('spelling-diagnostic-testing')).toBeTruthy();
    expect(screen.getByTestId('diagnostic-zh-prompt')).toBeTruthy();

    // Switch mid-test to English-only -> hides Chinese prompt, then back to bilingual
    fireEvent.click(screen.getByTestId('diagnostic-voice-mid-en-only'));
    expect(screen.queryByTestId('diagnostic-zh-prompt')).toBeNull();
    fireEvent.click(screen.getByTestId('diagnostic-voice-mid-bilingual'));
    expect(screen.getByTestId('diagnostic-zh-prompt')).toBeTruthy();

    // Complete all 10 questions via "這題不會（看答案）" -> "下一題" to test honest scoring & missed-word radar
    for (let i = 0; i < 10; i += 1) {
      fireEvent.click(screen.getByTestId('diagnostic-skip-btn'));
      expect(screen.getByTestId('diagnostic-question-feedback')).toBeTruthy();
      if (i === 0) {
        // Switching voice mode while feedback is displayed must NOT replay speech or unlock skip
        speakSpy.mockClear();
        fireEvent.click(screen.getByTestId('diagnostic-voice-mid-zh-prompt'));
        expect(speakSpy).not.toHaveBeenCalled();
      }
      fireEvent.click(screen.getByTestId('diagnostic-next-after-wrong'));
    }

    // Reached summary radar screen!
    expect(onCompleteSession).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('spelling-diagnostic-summary')).toBeTruthy();
    expect(screen.getByTestId('spelling-diagnostic-summary').textContent).toContain('0/10 (0%)');
    expect(screen.getByTestId('spelling-diagnostic-summary').textContent).toContain('10/160');

    // Clicking "立刻專攻這次錯的" passes the missed items to onStartWeakDrill
    fireEvent.click(screen.getByTestId('diagnostic-drill-missed-btn'));
    expect(onStartWeakDrill).toHaveBeenCalledTimes(1);
    expect(onStartWeakDrill.mock.calls[0][0]).toHaveLength(10);
    expect(onStartWeakDrill.mock.calls[0][1]).toBe('one-bee');

    stopSpy.mockClear();
    unmount();
    expect(stopSpy).toHaveBeenCalled();

    speakSpy.mockRestore();
    stopSpy.mockRestore();
  });

  it('Phase 14B: upgrades SpellingHubView (4-color mastery cards + weak-set filter) and ParentView (Spelling diagnostic radar & top weak origins)', () => {
    let player = createInitialPlayerState('Chloe');
    player = setSpellingWordFlag(player, 'knight', 'need-review');
    player = setSpellingWordFlag(player, 'pneumonia', 'need-review');
    player = setSpellingWordFlag(player, 'castle', 'self-known');
    player.completedSpellingIds = ['en-spell-t1-01'];
    // Certify Three Bee Trophy (100/100 tested, 90 verified)
    const threeItems = getSpellingItemsByBeeLevel('three-bee');
    player = recordSpellingDiagnosticSession(player, {
      level: 'three-bee',
      mode: 'sweep',
      outcomes: threeItems.map((it, idx) => ({ word: it.word, firstTryCorrect: idx < 90 })),
      todayKey: '2026-12-27',
    }).state;
    player = recordSpellingDiagnosticSession(player, {
      level: 'one-bee',
      mode: 'quick',
      outcomes: [{ word: 'thumb', firstTryCorrect: true }],
      todayKey: '2026-12-27',
    }).state;

    // 1. SpellingHubView checks
    const onOpenDiagnostic = vi.fn();
    const onStartFocusReview = vi.fn();
    const { container: hubContainer, unmount: unmountHub } = render(
      <SpellingHubView
        player={player}
        activeTier={3}
        onStartSpellingSet={vi.fn()}
        onOpenStudyList={vi.fn()}
        onStartSpellOff={vi.fn()}
        onOpenCustomImporter={vi.fn()}
        onDeleteCustomSet={vi.fn()}
        onOpenDiagnostic={onOpenDiagnostic}
        onStartFocusReview={onStartFocusReview}
        onExit={vi.fn()}
      />,
    );

    expect(screen.getByTestId('hub-mastery-card-three-bee').textContent).toContain('🏅 Trophy');
    expect(screen.getByTestId('hub-diag-sweep-three-bee').textContent).toContain('🔥 重考錯字 (10)');
    fireEvent.click(screen.getByTestId('hub-diag-quick-two-bee'));
    expect(onOpenDiagnostic).toHaveBeenCalledWith('two-bee', 'quick');
    fireEvent.click(screen.getByTestId('hub-start-focus-review'));
    expect(onStartFocusReview).toHaveBeenCalledWith('all');

    // Switch to One Bee (only en-spell-t1-01 has weak word knight, and en-spell-t1-01 is completed!)
    // Enabling both onlyWeakSets + Hide Completed shows clear reveal button without contradicting "(1)"!
    fireEvent.click(screen.getByRole('button', { name: /One Bee \(32\)/ }));
    fireEvent.click(screen.getByTestId('hub-filter-weak-sets'));
    fireEvent.click(screen.getByRole('button', { name: /Hide Completed/ }));
    expect(hubContainer.textContent).toContain('被「Hide Completed」隱藏');
    fireEvent.click(screen.getByRole('button', { name: '顯示已通關的不熟關卡' }));
    expect(hubContainer.textContent).toContain('Silent Letters I');
    expect(hubContainer.textContent).toContain('剩 1 個不熟字');
    unmountHub();

    // 2. ParentView Spelling Diagnostic Radar (deterministic PIN unlock)
    const parentPlayer = { ...player, parentPinHash: hashParentPin('2468') };
    const { unmount: unmountParent } = render(
      <ParentView
        player={parentPlayer}
        onExit={vi.fn()}
        onStartEnglishRun={vi.fn()}
        onStartChineseRun={vi.fn()}
        onOpenCustomImporter={vi.fn()}
        onDeleteCustomSet={vi.fn()}
        onSetParentPin={vi.fn()}
        onUpdateWeeklyGoal={vi.fn()}
        onUpdateWeeklyFocusTracks={vi.fn()}
        onRedeemWeeklyReward={vi.fn()}
        onRecordBackup={vi.fn()}
        onImportState={vi.fn()}
        onChangeSpeechRateMode={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText('家長 4 位數 PIN 碼'), { target: { value: '2468' } });
    fireEvent.click(screen.getByRole('button', { name: '解鎖進入' }));

    fireEvent.click(screen.getByTestId('parent-tab-planner'));
    fireEvent.click(screen.getByTestId('accordion-toggle-spelling'));

    const radar = screen.getByTestId('parent-spelling-diagnostic-radar');
    expect(radar.textContent).toContain('分開記錄');
    expect(radar.textContent).toContain('🏅 過關金盃');
    expect(radar.textContent).toContain('100%（共 1 次）');
    expect(radar.textContent).toContain('最常錯的前五大字源');
    unmountParent();

    // 3. SpellingDiagnosticView Setup copy matches earnedTier accurately (96/100 Crown must not say "幫你拿金盃")
    let crownPlayer = createInitialPlayerState('Chloe');
    crownPlayer = recordSpellingDiagnosticSession(crownPlayer, {
      level: 'three-bee',
      mode: 'sweep',
      outcomes: threeItems.map((it, idx) => ({ word: it.word, firstTryCorrect: idx < 96 })),
      todayKey: '2026-12-27',
    }).state;
    const { unmount: unmountCrownDiag } = render(
      <SpellingDiagnosticView
        player={crownPlayer}
        equippedCollectibleId={crownPlayer.equippedCollectibleId}
        initialLevel="three-bee"
        initialMode="sweep"
        onChangePreferredSessionSize={vi.fn()}
        onCompleteSession={vi.fn()}
        onStartWeakDrill={vi.fn()}
        onExit={vi.fn()}
        onGoToMarket={vi.fn()}
      />,
    );
    const sweepModeBtnText = screen.getByTestId('diagnostic-mode-sweep').textContent ?? '';
    expect(sweepModeBtnText).toContain('toward 100%');
    expect(sweepModeBtnText).not.toContain('Earn Trophy');
    unmountCrownDiag();
  });

  it('Wave 1: AppErrorBoundary catches render & ChunkLoadError crashes with bilingual recovery actions', () => {
    const ThrowingChunkChild = () => {
      throw new Error('Failed to fetch dynamically imported module: ./assets/VaultView.js');
    };
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      const { container } = render(
        <AppErrorBoundary>
          <ThrowingChunkChild />
        </AppErrorBoundary>,
      );
      expect(container.querySelectorAll('form, [type="submit"]').length).toBe(0);
      expect(screen.getByRole('alert')).toBeTruthy();
      expect(screen.getByText(/離線或頁面載入中斷/)).toBeTruthy();
      expect(screen.getByRole('button', { name: /重新載入/ })).toBeTruthy();
      expect(screen.getByRole('button', { name: /匯出存檔備份/ })).toBeTruthy();
    } finally {
      errSpy.mockRestore();
    }
  });

  it('Wave 1: ExploreSocialSvg and MathVisual hide answers until revealed (anti-spoiler)', () => {
    // 1. ExploreSocialSvg legend & disaster-kit
    const { rerender, container } = render(
      <ExploreSocialSvg
        spec={{ kind: 'compass-map', mode: 'legend', caption: '解讀地圖符號的工具' }}
        revealed={false}
      />,
    );
    expect(container.textContent).not.toContain('圖例');
    expect(container.textContent).not.toContain('醫院');
    rerender(
      <ExploreSocialSvg
        spec={{ kind: 'compass-map', mode: 'legend', caption: '解讀地圖符號的工具' }}
        revealed
      />,
    );
    expect(container.textContent).toContain('醫院');

    rerender(
      <ExploreSocialSvg
        spec={{ kind: 'civic-diagram', mode: 'disaster-kit', caption: '地震自保與防災包' }}
        revealed={false}
      />,
    );
    expect(container.textContent).not.toContain('💧');
    expect(container.textContent).not.toContain('🔦');
    expect(container.textContent).not.toContain('🩹');
    rerender(
      <ExploreSocialSvg
        spec={{ kind: 'civic-diagram', mode: 'disaster-kit', caption: '地震自保與防災包' }}
        revealed
      />,
    );
    expect(container.textContent).toContain('💧');
    expect(container.textContent).toContain('🔦');
    expect(container.textContent).toContain('🩹');

    // 2. MathVisual aria-labels gate answer values behind revealed
    const { unmount: unmountFrac } = render(
      <MathVisual spec={{ kind: 'fraction-bar', numerator: 3, denominator: 4 }} />,
    );
    const hiddenFrac = screen.getByRole('img', { name: 'Fraction bar diagram' });
    expect(hiddenFrac.getAttribute('aria-label')).not.toContain('3 out of 4');
    unmountFrac();

    const { unmount: unmountFracRev } = render(
      <MathVisual spec={{ kind: 'fraction-bar', numerator: 3, denominator: 4 }} revealed />,
    );
    expect(screen.getByRole('img', { name: /3 out of 4/ })).toBeTruthy();
    unmountFracRev();

    const { unmount: unmountArea } = render(
      <MathVisual spec={{ kind: 'area-grid', width: 6, height: 4, showMissing: 'width' }} />,
    );
    expect(screen.getByRole('img', { name: 'Rectangle dimensions diagram' })).toBeTruthy();
    unmountArea();

    const { unmount: unmountLine } = render(
      <MathVisual
        spec={{ kind: 'number-line-round', low: 100, mid: 150, high: 200, value: 173 }}
      />,
    );
    const hiddenLine = screen.getByRole('img', { name: 'Number line from 100 to 200' });
    expect(hiddenLine.getAttribute('aria-label')).not.toContain('173');
    unmountLine();

    // perimeter-rect with unknownSide hides spec.height until revealed
    const { unmount: unmountPerim } = render(
      <MathVisual
        spec={{ kind: 'perimeter-rect', width: 9, height: 6, unit: 'm', unknownSide: true }}
      />,
    );
    const hiddenPerim = screen.getByRole('img', { name: 'Rectangle with width 9 m and unknown height' });
    expect(hiddenPerim.getAttribute('aria-label')).not.toContain('6');
    unmountPerim();

    const { unmount: unmountPerimRev } = render(
      <MathVisual
        spec={{ kind: 'perimeter-rect', width: 9, height: 6, unit: 'm', unknownSide: true }}
        revealed
      />,
    );
    expect(screen.getByRole('img', { name: 'Rectangle 9 by 6 m' })).toBeTruthy();
    unmountPerimRev();
  });

  it('Wave 1: TopBar displays dynamic Grade 2-5 / 小二-小五 and ParentView shows /10 Clock & Measure + G2-G5 badges', () => {
    const basePlayer = createInitialPlayerState('Chloe');
    const g5Player = {
      ...basePlayer,
      subjectTiers: { english: 4 as const, math: 2 as const, chinese: 1 as const },
    };
    const { rerender, unmount } = render(
      <TopBar
        player={g5Player}
        activeTab="quests"
        activeSubjectId="english"
        onSelectTab={vi.fn()}
        onSelectSubject={vi.fn()}
        onToggleMute={vi.fn()}
        onRenamePlayer={vi.fn()}
        onOpenParent={vi.fn()}
      />,
    );
    expect(screen.getByText(/Grade 5/)).toBeTruthy();

    rerender(
      <TopBar
        player={g5Player}
        activeTab="quests"
        activeSubjectId="chinese"
        onSelectTab={vi.fn()}
        onSelectSubject={vi.fn()}
        onToggleMute={vi.fn()}
        onRenamePlayer={vi.fn()}
        onOpenParent={vi.fn()}
      />,
    );
    expect(screen.getByText(/小二/)).toBeTruthy();
    unmount();

    // ParentView shows /10 (CLOCK_MEASURE_UNITS.length) and G2..G5 instead of /8 or T1..T4
    const parentPlayer = {
      ...basePlayer,
      parentPinHash: hashParentPin('1357'),
      wordMastery: recordWordOutcome(basePlayer.wordMastery, {
        word: 'courage',
        subjectId: 'english',
        tier: 3,
        outcome: 'missed',
      }),
    };
    const { container } = render(
      <ParentView
        player={parentPlayer}
        onExit={vi.fn()}
        onStartEnglishRun={vi.fn()}
        onStartChineseRun={vi.fn()}
        onOpenCustomImporter={vi.fn()}
        onDeleteCustomSet={vi.fn()}
        onSetParentPin={vi.fn()}
        onUpdateWeeklyGoal={vi.fn()}
        onUpdateWeeklyFocusTracks={vi.fn()}
        onRedeemWeeklyReward={vi.fn()}
        onRecordBackup={vi.fn()}
        onImportState={vi.fn()}
        onChangeSpeechRateMode={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByLabelText('家長 4 位數 PIN 碼'), { target: { value: '1357' } });
    fireEvent.click(screen.getByRole('button', { name: '解鎖進入' }));

    // Clock & Measure progress lives inside the Planner tab's collapsible subject-labs accordion
    fireEvent.click(screen.getByTestId('parent-tab-planner'));
    fireEvent.click(screen.getByTestId('accordion-toggle-subject-labs'));
    expect(container.textContent).toContain(`0/${CLOCK_MEASURE_UNITS.length}`);

    // Weak spot radar (G4 instead of T3) lives in the Activity & Review tab
    fireEvent.click(screen.getByTestId('parent-tab-activity'));
    expect(container.textContent).toContain('G4');
    expect(container.textContent).not.toContain('T3');
  });

  it('Wave 1: App guards mid-quiz TopBar navigation with ConfirmLeaveModal (Stay vs Leave), leaves passive LogicLab lobby unguarded, and lets storageWarning be dismissed', async () => {
    window.localStorage.clear();
    const prevSkip = MotionGlobalConfig.skipAnimations;
    MotionGlobalConfig.skipAnimations = true;
    try {
      const { container, unmount } = render(
        <MotionConfig reducedMotion="always" transition={{ duration: 0 }}>
          <App />
        </MotionConfig>,
      );

      // 1. Passive LogicLab lobby stays UNGUARDED when tapping TopBar Packs
      fireEvent.click(screen.getByRole('button', { name: /Logic & Spatial/i }));
      await vi.waitFor(() => {
        expect(screen.getByRole('heading', { level: 1, name: /邏輯與空間|Logic/i })).toBeTruthy();
      });
      fireEvent.click(screen.getAllByRole('button', { name: /Packs/i })[0]);
      expect(screen.queryByTestId('confirm-leave-session-modal')).toBeNull();
      await vi.waitFor(
        () => {
          expect(screen.getByRole('heading', { level: 1, name: /Market|Pack/i })).toBeTruthy();
        },
        { timeout: 5000 },
      );

      // Return to Quests, expand Explore Library, and launch an actual quest run
      fireEvent.click(screen.getAllByRole('button', { name: /Quests/i })[0]);
      const libToggle = await vi.waitFor(() => screen.getByTestId('toggle-explore-library-btn'));
      fireEvent.click(libToggle);
      const firstQuestBtn = await vi.waitFor(() => {
        const btn = Array.from(container.querySelectorAll('main button')).find((el) =>
          /Art Studio Words|Ocean Explorers|Nature/.test(el.textContent ?? ''),
        );
        if (!btn) throw new Error('Quest card button not ready');
        return btn;
      });
      fireEvent.click(firstQuestBtn);

      // Wait for RunView to mount (shows Exit button)
      await vi.waitFor(() => {
        expect(screen.getByRole('button', { name: /Exit/i })).toBeTruthy();
      });

      // 2. Click Packs in TopBar -> should NOT leave immediately; opens confirm-leave-session-modal
      fireEvent.click(screen.getAllByRole('button', { name: /Packs/i })[0]);
      expect(screen.getByTestId('confirm-leave-session-modal')).toBeTruthy();

      // Clicking Stay keeps the active quiz mounted
      fireEvent.click(screen.getByTestId('confirm-leave-stay-btn'));
      expect(screen.queryByTestId('confirm-leave-session-modal')).toBeNull();
      expect(screen.getByRole('button', { name: /Exit/i })).toBeTruthy();

      // Click Packs again and click Leave -> navigates cleanly to MarketView
      fireEvent.click(screen.getAllByRole('button', { name: /Packs/i })[0]);
      fireEvent.click(screen.getByTestId('confirm-leave-proceed-btn'));
      await vi.waitFor(() => {
        expect(screen.getByRole('heading', { level: 1, name: /Market|Pack/i })).toBeTruthy();
      });

      // 3. Storage quota warning can be dismissed cleanly without re-triggering save loop
      const setItemSpy = vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
        throw new Error('QuotaExceededError');
      });
      try {
        fireEvent.click(screen.getByRole('button', { name: /Mute audio|Unmute audio/i }));
        await vi.waitFor(() => {
          expect(screen.getByTestId('storage-warning-banner')).toBeTruthy();
        });
        const callsAfterFail = setItemSpy.mock.calls.length;
        fireEvent.click(screen.getByRole('button', { name: '知道了' }));
        expect(screen.queryByTestId('storage-warning-banner')).toBeNull();
        // Dismissing banner must NOT trigger another save attempt
        expect(setItemSpy.mock.calls.length).toBe(callsAfterFail);
      } finally {
        setItemSpy.mockRestore();
      }
      unmount();
    } finally {
      MotionGlobalConfig.skipAnimations = prevSkip;
    }
  }, 15000);

  it('Wave 1 Pass-2: AppErrorBoundary scrubs PIN on export & preserves local PIN on rollback, and DeviceVoiceSyncPanel clears stale pendingRestore on edit/collapse', async () => {
    // 1. AppErrorBoundary PIN scrub + rollback preservation
    const pinHash = hashParentPin('2468');
    const curState = { ...createInitialPlayerState('Chloe'), parentPinHash: pinHash, tokens: 99 };
    const oldRollback = { ...createInitialPlayerState('Chloe'), tokens: 555 };
    window.localStorage.setItem('questvault.player.v1', JSON.stringify(curState));
    window.localStorage.setItem('questvault.player.backup.prev', JSON.stringify(oldRollback));

    const capturedBlobs: Blob[] = [];
    const origCreateObjectUrl = URL.createObjectURL;
    const origRevokeObjectUrl = URL.revokeObjectURL;
    URL.createObjectURL = vi.fn((blob: Blob) => {
      capturedBlobs.push(blob);
      return 'blob:mock';
    }) as unknown as typeof URL.createObjectURL;
    URL.revokeObjectURL = vi.fn();

    const ThrowingChild = () => {
      throw new Error('Boom render crash');
    };
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      const { unmount } = render(
        <AppErrorBoundary>
          <ThrowingChild />
        </AppErrorBoundary>,
      );

      fireEvent.click(screen.getByRole('button', { name: /匯出存檔備份/ }));
      expect(capturedBlobs).toHaveLength(1);
      const exportedText = await capturedBlobs[0].text();
      expect(exportedText).not.toContain(pinHash);
      expect(exportedText).not.toContain('parentPinHash');

      // Rollback restore writes old tokens (555) while preserving current device's parentPinHash
      fireEvent.click(screen.getByRole('button', { name: /回復上一份自動備份/ }));
      const restoredRaw = window.localStorage.getItem('questvault.player.v1') ?? '';
      const restoredObj = JSON.parse(restoredRaw) as { tokens: number; parentPinHash?: string };
      expect(restoredObj.tokens).toBe(555);
      expect(restoredObj.parentPinHash).toBe(pinHash);
      unmount();
    } finally {
      errSpy.mockRestore();
      URL.createObjectURL = origCreateObjectUrl;
      URL.revokeObjectURL = origRevokeObjectUrl;
      window.localStorage.clear();
    }

    // 2. DeviceVoiceSyncPanel clears stale pendingRestore on textarea edit and box collapse
    const p1 = createInitialPlayerState('Mia');
    p1.tokens = 250;
    const { unmount: unmountSync } = render(
      <DeviceVoiceSyncPanel
        player={p1}
        onImportState={vi.fn()}
        onRecordBackup={vi.fn()}
        onChangeSpeechRateMode={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /產生／複製同步短碼/ }));
    const codeBox = (await vi.waitFor(() =>
      screen.getByLabelText('Generated QuestVault sync code'),
    )) as HTMLTextAreaElement;
    const code = codeBox.value;

    fireEvent.click(screen.getByRole('button', { name: /貼上同步短碼還原/ }));
    const pasteBox = screen.getByLabelText('Paste QuestVault sync code') as HTMLTextAreaElement;
    fireEvent.change(pasteBox, { target: { value: code } });
    fireEvent.click(screen.getByRole('button', { name: /立即驗證並還原進度/ }));
    await vi.waitFor(() => {
      expect(screen.getByTestId('sync-restore-confirm-box')).toBeTruthy();
    });

    // Editing textarea must immediately invalidate pendingRestore preview
    fireEvent.change(pasteBox, { target: { value: `${code}x` } });
    expect(screen.queryByTestId('sync-restore-confirm-box')).toBeNull();

    // Re-validate then collapse & reopen -> pendingRestore must be cleared
    fireEvent.change(pasteBox, { target: { value: code } });
    fireEvent.click(screen.getByRole('button', { name: /立即驗證並還原進度/ }));
    await vi.waitFor(() => {
      expect(screen.getByTestId('sync-restore-confirm-box')).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: /收合貼上區/ }));
    fireEvent.click(screen.getByRole('button', { name: /貼上同步短碼還原/ }));
    expect(screen.queryByTestId('sync-restore-confirm-box')).toBeNull();
    unmountSync();
  });
});












