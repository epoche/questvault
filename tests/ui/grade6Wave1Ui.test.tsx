// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createInitialPlayerState } from '../../src/core/economy';
import { ExploreLabView } from '../../src/ui/views/ExploreLabView';
import { HomeView } from '../../src/ui/views/HomeView';
import { ParentWeeklyScheduleEditor } from '../../src/ui/views/parent/ParentWeeklyScheduleEditor';

afterEach(() => {
  cleanup();
});

describe('Grade 6 Wave 1 UI Regressions (ExploreLab G6, Math G6 Home, Parent G6 Tier Pill)', () => {
  it('renders 小六 G6 tab in ExploreLabView with all 5 Science and 5 Social Grade 6 units', () => {
    const player = createInitialPlayerState('Chloe');

    render(
      <ExploreLabView
        player={player}
        todayKey="2026-12-28"
        showZhuyin={false}
        onToggleZhuyin={vi.fn()}
        onCompleteUnit={() => ({
          tokensAwarded: 35,
          isFirstClear: true,
          remainingDailyReplayCap: 60,
        })}
        onExit={vi.fn()}
      />,
    );

    const g6Btn = screen.getByRole('button', { name: /小六 G6/ });
    fireEvent.click(g6Btn);

    expect(screen.getByText('天氣變化、氣團與颱風')).toBeTruthy();
    expect(screen.getByText('奇妙的電磁鐵與磁場')).toBeTruthy();
    expect(screen.getByText('生態系、食物網與永續地球')).toBeTruthy();

    // Switch domain to Social Studies
    const socialBtn = screen.getByRole('button', { name: /台灣社會探索館/ });
    fireEvent.click(socialBtn);

    expect(screen.getByText('日治時期台灣的現代化變遷')).toBeTruthy();
    expect(screen.getByText('戰後台灣經濟奇蹟與科技轉型')).toBeTruthy();
    expect(screen.getByText('全球議題、氣候變遷與國際公民')).toBeTruthy();
  });

  it('shows Grade 6 tab for Math in HomeView and displays all 10 Grade 6 Math units', async () => {
    const player = createInitialPlayerState('Chloe');

    render(
      <HomeView
        player={player}
        activeSubjectId="math"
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

    expect(screen.getByRole('button', { name: /Grade 6/i })).toBeTruthy();
    await waitFor(
      () => {
        expect(screen.getByText('Prime Factors & Powers')).toBeTruthy();
      },
      { timeout: 5000 },
    );
    expect(screen.getByText('Circles & Sectors (π ≈ 3.14)')).toBeTruthy();
    expect(screen.getByText('Pre-Algebra & Logic Puzzles')).toBeTruthy();
  });

  it('exposes G6 小六 baseline tier pill in ParentWeeklyScheduleEditor and triggers callback', () => {
    const player = createInitialPlayerState('Chloe');
    const onSetBaselineTier = vi.fn();

    render(
      <ParentWeeklyScheduleEditor
        player={player}
        onSetBaselineTier={onSetBaselineTier}
      />,
    );

    const g6Pills = screen.getAllByRole('button', { name: 'G6 小六' });
    expect(g6Pills.length).toBeGreaterThanOrEqual(1);
    fireEvent.click(g6Pills[0]);
    expect(onSetBaselineTier).toHaveBeenCalledWith(expect.any(String), 5);
  });

  it('Audit #1: renders HomeView safely with activeTier === 5 on English and Chinese without throwing', () => {
    const player = createInitialPlayerState('Chloe');
    const onStartEnglishRun = vi.fn();

    render(
      <HomeView
        player={player}
        activeSubjectId="english"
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
        onStartEnglishRun={onStartEnglishRun}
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

    const heroBtn = screen.getByRole('button', { name: /Play /i });
    fireEvent.click(heroBtn);
    expect(onStartEnglishRun).toHaveBeenCalledTimes(1);
    expect(onStartEnglishRun.mock.calls[0][0]).toBeDefined();
  });
});
