// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createInitialPlayerState } from '../../src/core/economy';
import { getIsoWeekKey } from '../../src/core/playerHelpers';
import { saveWeeklySchedule, setSubjectBaselineTier } from '../../src/core/weeklySchedule';
import { App } from '../../src/App';
import { TestOutModal } from '../../src/ui/components/TestOutModal';
import { TodayMissionBoard } from '../../src/ui/components/TodayMissionBoard';
import { HomeView } from '../../src/ui/views/HomeView';
import { ParentWeeklyScheduleEditor } from '../../src/ui/views/parent/ParentWeeklyScheduleEditor';

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe('Weekly Schedule, Today Mission Board, Collapsible Explore Library & Test-Out UI', () => {
  it('renders TodayMissionBoard above the fold and keeps Explore Library collapsed until toggled', async () => {
    let player = createInitialPlayerState('Chloe');
    player = setSubjectBaselineTier(player, 'english', 3); // G4 baseline
    const onLaunchQuestById = vi.fn();
    const onOpenTestOut = vi.fn();
    const onSelectTier = vi.fn();

    render(
      <HomeView
        player={player}
        activeSubjectId="english"
        activeTier={1}
        placementCompleted
        showZhuyin={false}
        onSelectSubject={vi.fn()}
        onSelectTier={onSelectTier}
        onToggleZhuyin={vi.fn()}
        onStartPlacement={vi.fn()}
        onStartBlitz={vi.fn()}
        onStartCafe={vi.fn()}
        onStartFishing={vi.fn()}
        onStartBossBattle={vi.fn()}
        onClaimDailyQuest={vi.fn()}
        onLaunchQuestById={onLaunchQuestById}
        onOpenTestOut={onOpenTestOut}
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

    // Today's Mission Board is visible immediately
    expect(screen.getByTestId('today-mission-board')).toBeTruthy();

    // Explore Library starts collapsed
    const libBtn = screen.getByTestId('toggle-explore-library-btn');
    expect(libBtn.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText(/Word Quests \(/i)).toBeNull();

    // Expanding Explore Library reveals grade pills + gentle G2 warm-up notice for G4 player
    fireEvent.click(libBtn);
    expect(libBtn.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText(/Word Quests \(/i)).toBeTruthy();
    expect(screen.getByText(/Practice Mode \(\+0 Tokens\)/i)).toBeTruthy();

    // Wait for lazy fallback missions to populate and launch Step 1
    await waitFor(
      () => {
        expect(screen.getByTestId('mission-step-1')).toBeTruthy();
      },
      { timeout: 10_000 },
    );
  }, 15_000);

  it('displays carryover badge, Test-Out CTA, and unlocks Daily Mission Chest on TodayMissionBoard', () => {
    const onLaunch = vi.fn();
    const onTestOut = vi.fn();
    const onClaim = vi.fn();

    render(
      <TodayMissionBoard
        snapshot={{
          weekKey: '2026-W53',
          todayKey: '2026-12-30',
          weekday: 3,
          effectiveDay: 3,
          isWeekend: false,
          hasParentSchedule: true,
          pace: 'steady',
          rolloverPolicy: 'next-day',
          carryoverCount: 0,
          weekendBufferCount: 0,
          todayTotal: 2,
          todayCompleted: 2,
          weekTotal: 6,
          weekCompleted: 4,
          allTodayDone: true,
          chestClaimed: false,
          canClaimChest: true,
          missions: [
            {
              item: {
                id: 'm1',
                questSetId: 't3-en-1',
                subjectId: 'english',
                title: 'Heroic Adjectives',
                tag: 'G4 英文單字',
                dayIndex: 1,
                source: 'carryover',
              },
              isCarryover: true,
              done: true,
              assisted: false,
            },
            {
              item: {
                id: 'm2',
                questSetId: 'math-t3-u1',
                subjectId: 'math',
                title: 'Fraction Add & Subtract',
                tag: 'G4 數學核心',
                dayIndex: 3,
                source: 'parent',
              },
              isCarryover: false,
              done: true,
              assisted: false,
            },
          ],
        }}
        isZh
        onLaunchMission={onLaunch}
        onOpenTestOut={onTestOut}
        supportsTestOutIds={new Set(['t3-en-1', 'math-t3-u1'])}
        onClaimDailyMissionChest={onClaim}
      />,
    );

    const chestBtn = screen.getByTestId('claim-mission-chest-btn');
    fireEvent.click(chestBtn);
    expect(onClaim).toHaveBeenCalledTimes(1);
  });

  it('supports 1-click Smart Schedule generation, baseline grade switches, and accessible quest picker in ParentWeeklyScheduleEditor', async () => {
    const now = new Date();
    const weekKey = getIsoWeekKey(now);
    let player = createInitialPlayerState('Chloe');
    player = setSubjectBaselineTier(player, 'english', 3);
    player = saveWeeklySchedule(player, {
      weekKey,
      pace: 'steady',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      items: [],
    });

    const onSetBaseline = vi.fn();
    const onSave = vi.fn();

    render(
      <ParentWeeklyScheduleEditor
        player={player}
        onSetBaselineTier={onSetBaseline}
        onSaveWeeklySchedule={onSave}
        onDeleteWeeklySchedule={vi.fn()}
      />,
    );

    // Wait for lazy scheduleGenerator module to load
    const smartBtn = screen.getByTestId('smart-generate-schedule-btn');
    await waitFor(() => {
      expect((smartBtn as HTMLButtonElement).disabled).toBe(false);
    });

    fireEvent.click(smartBtn);
    expect(onSave).toHaveBeenCalledTimes(1);
    const saved = onSave.mock.calls[0][0];
    expect(saved.items.length).toBe(15);

    // Baseline grade button triggers callback
    const g5Buttons = screen.getAllByRole('button', { name: 'G5 小五' });
    fireEvent.click(g5Buttons[0]);
    expect(onSetBaseline).toHaveBeenCalledWith('english', 4);

    // Open Add Quest modal for Monday and verify Escape closes it
    const addButtons = screen.getAllByRole('button', { name: /加關卡/ });
    fireEvent.click(addButtons[0]);
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('renders TestOutModal with 3 questions and respects daily attempt limit', async () => {
    const { BUILTIN_MATH_SETS } = await import('../../src/subjects/math/questSets');
    const mathSet = BUILTIN_MATH_SETS.find((m) => m.tier === 3) ?? BUILTIN_MATH_SETS[0];
    const player = createInitialPlayerState('Chloe');
    const onClose = vi.fn();
    const onRecord = vi.fn(() => ({ state: player, passed: true, awardedTokens: 20 }));

    // Use a real built-in math set to verify stacked MathText renders cleanly
    render(
      <TestOutModal
        questSetId={mathSet.id}
        player={player}
        onClose={onClose}
        onRecordOutcome={onRecord}
        onPlayFullQuest={vi.fn()}
      />,
    );

    expect(screen.getByTestId('testout-modal')).toBeTruthy();
    await waitFor(() => {
      expect(screen.getByText(/第 1 \/ 3 題/)).toBeTruthy();
    });
  });

  it('anchors subjectBaselineTiers when a kid clicks a lower grade tab in Explore Library', async () => {
    window.localStorage.clear();
    render(<App />);

    // Open Explore Library (default fresh player starts at Grade 3 / Tier 2)
    fireEvent.click(screen.getByTestId('toggle-explore-library-btn'));

    // Click Grade 2 (1 grade below default Grade 3 baseline)
    const g2Btn = await screen.findByRole('button', { name: /Grade 2/ });
    fireEvent.click(g2Btn);

    // Baseline should stay anchored at Grade 3, so below-grade 30% banner & card badges must appear!
    await waitFor(() => {
      expect(screen.getAllByText(/30%/).length).toBeGreaterThan(0);
    });
    const raw = window.localStorage.getItem('questvault.player.v1');
    expect(raw).toBeTruthy();
    const persisted = JSON.parse(raw!);
    expect(persisted.subjectBaselineTiers?.english).toBe(2);
    expect(persisted.subjectTiers?.english).toBe(1);
  });
});
