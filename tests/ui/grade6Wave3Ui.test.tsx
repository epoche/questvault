// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createInitialPlayerState } from '../../src/core/economy';
import { HomeView } from '../../src/ui/views/HomeView';

afterEach(() => {
  cleanup();
});

describe('Grade 6 Wave 3 UI Regressions (English Grade 6 Shelf, Tabs & Extras)', () => {
  it('renders Grade 6 · Middle School Bridge tab for English, removes Wave 3 banner, and displays all G6 word, reading, root, grammar & figurative sets', async () => {
    const player = createInitialPlayerState('Chloe');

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
        onStartEnglishRun={vi.fn()}
        onStartEnglishRootFamily={vi.fn()}
        onStartGrammarRepairSet={vi.fn()}
        onStartFigurativeSet={vi.fn()}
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
    fireEvent.click(screen.getByTestId('toggle-explore-library-btn'));

    // Grade 6 pill is visible and placeholder banner is gone
    expect(screen.getByRole('button', { name: /Grade 6 · Middle School Bridge/ })).toBeTruthy();
    expect(screen.queryByText(/arriving in Wave 3/i)).toBeNull();

    // Word Quests (12) rendered directly
    expect(screen.getByText('Word Quests (12)')).toBeTruthy();
    expect(screen.getByText('Claims & Evidence')).toBeTruthy();
    expect(screen.getByText('Literary Craft & Theme')).toBeTruthy();
    expect(screen.getByText('Middle School Mindset')).toBeTruthy();

    // Switch to Story Quests (4)
    fireEvent.click(screen.getByRole('button', { name: /Story Quests/ }));
    await waitFor(
      () => {
        expect(screen.getByText('Ancient Innovators')).toBeTruthy();
      },
      { timeout: 5000 },
    );
    expect(screen.getByText('Deep Ocean Frontiers')).toBeTruthy();

    // Switch to Word Roots (4)
    fireEvent.click(screen.getByRole('button', { name: /Word Roots/ }));
    expect(screen.getByText('Latin Root dict · Speak & Declare')).toBeTruthy();
    expect(screen.getByText('Greek Root chron · Master of Time')).toBeTruthy();

    // Switch to Grammar Lab (4)
    fireEvent.click(screen.getByRole('button', { name: /Grammar Lab/ }));
    expect(screen.getByText('Pronoun Case & Reflexives')).toBeTruthy();
    expect(screen.getByText('Semicolons, Colons & Appositives')).toBeTruthy();

    // Switch to Figurative Lab (3)
    fireEvent.click(screen.getByRole('button', { name: /Figurative Lab/ }));
    expect(screen.getByText('Extended Metaphors & Symbolism')).toBeTruthy();
    expect(screen.getByText('Mythic Allusions & Literary Irony')).toBeTruthy();
  });
});
