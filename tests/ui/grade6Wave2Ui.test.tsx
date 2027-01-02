// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createInitialPlayerState, getQuestRewardPolicy } from '../../src/core/economy';
import { LOOK_ALIKE_SETS_GRADE6 } from '../../src/subjects/chinese/lookAlikeSetsGrade6';
import { HomeView } from '../../src/ui/views/HomeView';
import { LookAlikeHanziView } from '../../src/ui/views/LookAlikeHanziView';

afterEach(() => {
  cleanup();
});

describe('Grade 6 Wave 2 UI Regressions (Chinese 小六 Shelf, Tabs & Reading/Look-Alike/Idiom)', () => {
  it('renders 小六 tab for Chinese in HomeView, hides empty mode tabs, and displays G6 vocab, reading, look-alike & idiom sets', async () => {
    const player = createInitialPlayerState('Chloe');

    render(
      <HomeView
        player={player}
        activeSubjectId="chinese"
        activeTier={5}
        placementCompleted
        showZhuyin={false}
        onSelectSubject={vi.fn()}
        onSelectTier={vi.fn()}
        onToggleZhuyin={vi.fn()}
        onStartPlacement={vi.fn()}
        onStartBlitz={vi.fn()}
        onStartCafe={vi.fn()}
        onStartFishing={vi.fn()}
        onStartBossBattle={vi.fn()}
        onClaimDailyQuest={vi.fn()}
        onLaunchQuestById={vi.fn()}
        onOpenTestOut={vi.fn()}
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

    // Expand Explore Library
    const libBtn = screen.getByTestId('toggle-explore-library-btn');
    fireEvent.click(libBtn);

    // 小六 pill is visible and Wave 3 notice is NOT shown for Chinese
    expect(screen.getByRole('button', { name: /小六/ })).toBeTruthy();
    expect(screen.queryByText(/Wave 2 登場/)).toBeNull();

    // Wait for lazy HomeChineseShelf to mount with 12 Grade 6 word sets
    await waitFor(
      () => {
        expect(screen.getByText('論說文與思辨')).toBeTruthy();
      },
      { timeout: 5000 },
    );
    expect(screen.getByText('趣味文言小詞庫')).toBeTruthy();
    expect(screen.getByText('詞彙關卡 (24)')).toBeTruthy();

    // Wave 3 + Wave 2B populated G6 部首工廠 (4) and 句型魔方 (5) tabs cleanly at tier 5
    expect(screen.getByRole('button', { name: /部首工廠 \(4\)/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /句型魔方 \(5\)/ })).toBeTruthy();

    // Switch to 短篇閱讀 (4)
    fireEvent.click(screen.getByRole('button', { name: /短篇閱讀 \(4\)/ }));
    expect(screen.getByText('趣味文言小智囊')).toBeTruthy();
    expect(screen.getByText('三國智謀故事選')).toBeTruthy();

    // Switch to 形近字館 (4)
    fireEvent.click(screen.getByRole('button', { name: /形近字館 \(4\)/ }));
    expect(screen.getByText('辨・辯・瓣')).toBeTruthy();
    expect(screen.getByText('壁・璧・避')).toBeTruthy();

    // Switch to 量詞與成語 (11)
    fireEvent.click(screen.getByRole('button', { name: /量詞與成語 \(11\)/ }));
    expect(screen.getByText('小六精準用詞辨析')).toBeTruthy();
    expect(screen.getByText('古典名著智謀成語')).toBeTruthy();
  });

  it('renders 小六 (G6) grade badge in LookAlikeHanziView for Tier 5 sets', () => {
    const player = createInitialPlayerState('Chloe');
    const g6Set = LOOK_ALIKE_SETS_GRADE6[0];
    const policy = getQuestRewardPolicy(player, {
      questSetId: g6Set.id,
      kind: 'static',
      subjectId: 'chinese',
      todayKey: '2026-12-28',
      questTier: g6Set.tier,
    });

    render(
      <LookAlikeHanziView
        questSet={g6Set}
        equippedCollectibleId={player.equippedCollectibleId}
        showZhuyin={false}
        rewardPolicy={policy}
        onToggleZhuyin={vi.fn()}
        onComplete={vi.fn()}
        onExit={vi.fn()}
        onGoToMarket={vi.fn()}
      />,
    );

    expect(screen.getByText(/形近字雙胞胎辨析館 · 小六 \(G6\)/)).toBeTruthy();
    expect(screen.queryByText(/小五 \(G5\)/)).toBeNull();
  });
});
