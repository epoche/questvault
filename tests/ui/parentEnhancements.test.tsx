// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MotionConfig, MotionGlobalConfig } from 'motion/react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { createInitialPlayerState } from '../../src/core/economy';
import { hashParentPin } from '../../src/core/playerHelpers';
import type { PlayerState } from '../../src/core/types';
import { BUILTIN_CHINESE_SETS } from '../../src/subjects/chinese/wordSets';
import { RewardPolicyBanner } from '../../src/ui/components/RewardPolicyBanner';
import { ChineseRunView } from '../../src/ui/views/ChineseRunView';
import { ParentView } from '../../src/ui/views/ParentView';
import { useGuidedTelemetry } from '../../src/ui/hooks/useGuidedTelemetry';

describe('Parent Corner 4-Tab Architecture, Guided Solo-Check & Chinese Proofreading UI', () => {
  let prevSkip: boolean | undefined;

  beforeAll(() => {
    prevSkip = MotionGlobalConfig.skipAnimations;
    MotionGlobalConfig.skipAnimations = true;
  });

  afterAll(() => {
    MotionGlobalConfig.skipAnimations = prevSkip;
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  function makeRichPlayer(): PlayerState {
    const base = createInitialPlayerState('Mia');
    const nowIso = new Date().toISOString();
    return {
      ...base,
      activeTier: 3, // Grade 4
      subjectTiers: { english: 3, math: 3, chinese: 3 },
      parentPinHash: hashParentPin('2468'),
      pendingSoloChecks: {
        'zh-t2-tricky-homophone-1': {
          questSetId: 'zh-t2-tricky-homophone-1',
          subjectId: 'chinese',
          title: '高頻同音易錯字 1',
          tier: 2,
          addedAt: nowIso,
          reason: 'guided',
        },
      },
      runHistory: [
        {
          id: 'run-zh-guided',
          subjectId: 'chinese',
          questSetId: 'zh-t2-tricky-homophone-1',
          questSetTitle: '高頻同音易錯字 1',
          tokensEarned: 45,
          maxCombo: 5,
          accuracyPct: 100,
          completedAt: nowIso,
          assisted: true,
          tier: 2,
          durationSec: 460,
          zhuyinOn: true,
        },
        {
          id: 'run-zh-solo',
          subjectId: 'chinese',
          questSetId: 'zh-p11-g5-confusables',
          questSetTitle: '高年級高頻錯別字特訓',
          tokensEarned: 50,
          maxCombo: 5,
          accuracyPct: 95,
          completedAt: nowIso,
          tier: 1,
          durationSec: 110,
          zhuyinOn: false,
        },
        {
          id: 'run-en-fast',
          subjectId: 'english',
          questSetId: 'en-g2-01',
          questSetTitle: 'G2 Warmup',
          tokensEarned: 20,
          maxCombo: 1,
          accuracyPct: 50,
          completedAt: nowIso,
          tier: 1,
          durationSec: 12,
        },
        {
          id: 'run-math-low',
          subjectId: 'math',
          questSetId: 'math-g2-01',
          questSetTitle: 'G2 Math',
          tokensEarned: 30,
          maxCombo: 4,
          accuracyPct: 100,
          completedAt: nowIso,
          tier: 1,
          durationSec: 85,
        },
      ],
    };
  }

  it('switches cleanly across all 4 ParentView tabs, displays smart alerts & grade distribution, and wires guided toggle + accordions', () => {
    const player = makeRichPlayer();
    const onToggleRunGuided = vi.fn();
    const onRemoveSoloCheck = vi.fn();
    const onLaunchQuestById = vi.fn();

    render(
      <MotionConfig reducedMotion="always" transition={{ duration: 0 }}>
        <ParentView
          player={player}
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
          onToggleRunGuided={onToggleRunGuided}
          onRemoveSoloCheck={onRemoveSoloCheck}
          onLaunchQuestById={onLaunchQuestById}
        />
      </MotionConfig>,
    );

    // Unlock Parent PIN
    fireEvent.change(screen.getByLabelText('家長 4 位數 PIN 碼'), { target: { value: '2468' } });
    fireEvent.click(screen.getByRole('button', { name: '解鎖進入' }));

    // Tab 1: Overview (default)
    const overviewPanel = screen.getByTestId('parent-tab-panel-overview');
    expect(overviewPanel.getAttribute('role')).toBe('tabpanel');
    expect(overviewPanel.getAttribute('aria-labelledby')).toBe('parent-tab-overview');
    expect(screen.getByTestId('parent-grade-distribution')).toBeTruthy();
    expect(screen.getByTestId('parent-action-alerts')).toBeTruthy();
    expect(screen.getByTestId('parent-action-alerts').textContent).toContain('獨立複驗');
    expect(screen.getByTestId('parent-action-alerts').textContent).toContain('低於目前設定年級');

    // Tab 2: Activity & Review
    fireEvent.click(screen.getByTestId('parent-tab-activity'));
    const activityPanel = screen.getByTestId('parent-tab-panel-activity');
    expect(activityPanel.getAttribute('role')).toBe('tabpanel');
    expect(activityPanel.getAttribute('aria-labelledby')).toBe('parent-tab-activity');
    expect(screen.getByTestId('parent-solo-check-queue').textContent).toContain('高頻同音易錯字 1');

    // Verify signals on run rows: 含注音 + 耗時較長, 純漢字, 作答偏快
    const guidedRow = screen.getByTestId('parent-run-row-run-zh-guided');
    expect(guidedRow.textContent).toContain('親子共學');
    expect(guidedRow.textContent).toContain('含注音');
    expect(guidedRow.textContent).toContain('耗時較長');

    const soloZhRow = screen.getByTestId('parent-run-row-run-zh-solo');
    expect(soloZhRow.textContent).toContain('獨立完成');
    expect(soloZhRow.textContent).toContain('純漢字');

    const fastRow = screen.getByTestId('parent-run-row-run-en-fast');
    expect(fastRow.textContent).toContain('作答偏快');

    // Click retroactive guided toggle button on solo row
    const markGuidedBtn = soloZhRow.querySelector('button');
    expect(markGuidedBtn?.textContent).toContain('標為親子共學');
    fireEvent.click(markGuidedBtn!);
    expect(onToggleRunGuided).toHaveBeenCalledWith('run-zh-solo');

    // Launch solo check & remove solo check
    fireEvent.click(screen.getByRole('button', { name: '獨立開考' }));
    expect(onLaunchQuestById).toHaveBeenCalledWith('zh-t2-tricky-homophone-1');

    fireEvent.click(screen.getByRole('button', { name: '移出待複驗：高頻同音易錯字 1' }));
    expect(onRemoveSoloCheck).toHaveBeenCalledWith('zh-t2-tricky-homophone-1');

    // Tab 3: Planner & Labs (collapsed by default, expandable on click)
    fireEvent.click(screen.getByTestId('parent-tab-planner'));
    const plannerPanel = screen.getByTestId('parent-tab-panel-planner');
    expect(plannerPanel.getAttribute('role')).toBe('tabpanel');
    expect(plannerPanel.getAttribute('aria-labelledby')).toBe('parent-tab-planner');
    const exploreToggle = screen.getByTestId('accordion-toggle-explore');
    expect(exploreToggle.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(exploreToggle);
    expect(exploreToggle.getAttribute('aria-expanded')).toBe('true');
    expect(plannerPanel.textContent).toContain('自然科學');

    // Tab 4: Backup & Security
    fireEvent.click(screen.getByTestId('parent-tab-settings'));
    const settingsPanel = screen.getByTestId('parent-tab-panel-settings');
    expect(settingsPanel.getAttribute('role')).toBe('tabpanel');
    expect(settingsPanel.getAttribute('aria-labelledby')).toBe('parent-tab-settings');
    expect(settingsPanel.textContent).toContain('家長 PIN 碼');
  });

  it('ChineseRunView Stage 2 proofreading renders 4 choices without pre-answer Zhuyin and reports guided telemetry on completion', async () => {
    const confusableSet = BUILTIN_CHINESE_SETS.find(
      (s) => s.shortTag === '易錯辨析' && s.id === 'zh-t2-tricky-homophone-1',
    );
    expect(confusableSet).toBeDefined();
    // 1-word subset for fast Stage 0 -> 1 -> 2 -> 3 flow while still exercising 易錯辨析 Stage 2 proofreading
    const miniConfusableSet = {
      ...confusableSet!,
      words: [confusableSet!.words[0]],
    };
    const targetWord = miniConfusableSet.words[0].word;
    const onCompleteRun = vi.fn();

    const { container } = render(
      <MotionConfig reducedMotion="always" transition={{ duration: 0 }}>
        <ChineseRunView
          wordSet={miniConfusableSet}
          equippedCollectibleId="boba-bear"
          currentTotalTokens={100}
          showZhuyin={true}
          onToggleZhuyin={vi.fn()}
          onExit={vi.fn()}
          onCompleteRun={onCompleteRun}
          onGoToMarket={vi.fn()}
        />
      </MotionConfig>,
    );

    // Toggle Guided Mode ON
    const guidedToggle = screen.getByTestId('guided-mode-toggle');
    expect(guidedToggle.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(guidedToggle);
    expect(guidedToggle.getAttribute('aria-pressed')).toBe('true');

    // Stage 0 -> Stage 1 (Sprint)
    fireEvent.click(screen.getByRole('button', { name: /準備好了！開始快選/ }));
    await screen.findByText(/語境選詞快打/, {}, { timeout: 3000 });

    const extractChoiceWord = (btn: Element): string => {
      const clone = btn.cloneNode(true) as HTMLElement;
      clone.querySelectorAll('rt, rp').forEach((el) => el.remove());
      return (clone.textContent ?? '').replace(/\s+/g, '').replace(/[1-4]$/, '').trim();
    };

    const sprintChoices = Array.from(container.querySelectorAll('section .grid button.qv-arcade-btn'));
    const sprintTargetBtn = sprintChoices.find((btn) => extractChoiceWord(btn) === targetWord);
    expect(sprintTargetBtn).toBeTruthy();
    fireEvent.click(sprintTargetBtn!);

    // Stage 2: Proofreading (錯字抓抓樂)
    await screen.findByText(/錯字抓抓樂/, {}, { timeout: 3000 });
    expect(container.textContent).toContain('火眼金睛模式');

    const stage2Choices = Array.from(container.querySelectorAll('section .grid button.qv-arcade-btn'));
    expect(stage2Choices).toHaveLength(4);
    // Crucial check: even though showZhuyin={true}, pre-answer proofreading choices hide <rt> Zhuyin!
    const rtInsideChoices = stage2Choices.flatMap((btn) => Array.from(btn.querySelectorAll('rt')));
    expect(rtInsideChoices).toHaveLength(0);

    const stage2TargetBtn = stage2Choices.find((btn) => extractChoiceWord(btn) === targetWord);
    expect(stage2TargetBtn).toBeTruthy();
    fireEvent.click(stage2TargetBtn!);

    // Stage 3: Skip optional forge to complete run
    const skipBtn = await screen.findByTestId('zh-forge-skip-complete', {}, { timeout: 3000 });
    fireEvent.click(skipBtn);

    expect(onCompleteRun).toHaveBeenCalledTimes(1);
    const payload = onCompleteRun.mock.calls[0][0];
    expect(payload.summary.assisted).toBe(true);
    expect(payload.summary.tier).toBe(miniConfusableSet.tier);
    expect(typeof payload.summary.durationSec).toBe('number');
    expect(payload.summary.zhuyinOn).toBe(true);
    expect(payload.wordOutcomes.length).toBeGreaterThan(0);
    expect(payload.wordOutcomes.every((o: { assisted?: boolean }) => o.assisted === true)).toBe(true);
  });

  it('useGuidedTelemetry.resetTelemetry resets assisted state & ref across replays/units (Audit Bug #4)', () => {
    const Harness = () => {
      const { assisted, assistedRef, toggleAssisted, resetTelemetry } = useGuidedTelemetry();
      return (
        <div>
          <span data-testid="assisted-state">{String(assisted)}</span>
          <span data-testid="assisted-ref">{String(assistedRef.current)}</span>
          <button type="button" onClick={toggleAssisted}>
            toggle
          </button>
          <button type="button" onClick={resetTelemetry}>
            reset
          </button>
        </div>
      );
    };
    render(<Harness />);
    expect(screen.getByTestId('assisted-state').textContent).toBe('false');
    fireEvent.click(screen.getByRole('button', { name: 'toggle' }));
    expect(screen.getByTestId('assisted-state').textContent).toBe('true');
    expect(screen.getByTestId('assisted-ref').textContent).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'reset' }));
    expect(screen.getByTestId('assisted-state').textContent).toBe('false');
    expect(screen.getByTestId('assisted-ref').textContent).toBe('false');
  });

  it('RewardPolicyBanner displays golden 100% solo-check banner instead of practice-0 fallback', () => {
    const { container } = render(
      <RewardPolicyBanner
        lang="zh"
        policy={{
          multiplier: 1,
          tier: 'full-solo-check',
          todayCount: 1,
          isAlreadyCompleted: false,
          dueWordCount: 0,
          badgeLabel: 'Solo Challenge · 100%',
          zhBadgeLabel: '⭐ 獨立挑戰 · 100%',
        }}
      />,
    );
    expect(container.textContent).toContain('獨立挑戰模式');
    expect(container.textContent).toContain('100%');
    expect(container.textContent).not.toContain('+0 代幣');
  });
});
