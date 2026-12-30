// @vitest-environment happy-dom
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MotionGlobalConfig } from 'motion/react';
import { createInitialPlayerState } from '../../src/core/economy';
import { COLLECTIBLES } from '../../src/core/packs';
import { computeTodayMissions } from '../../src/core/weeklySchedule';
import { BUILTIN_MATH_SETS } from '../../src/subjects/math/questSets';
import { BAR_MODEL_UNITS } from '../../src/subjects/math/barModelEngine';
import { CLOCK_MEASURE_UNITS } from '../../src/subjects/math/clockMeasureEngine';
import { ChildLangProvider } from '../../src/ui/i18n/ChildLangContext';
import { MathRunView } from '../../src/ui/views/MathRunView';
import { VaultView } from '../../src/ui/views/VaultView';
import { MarketView } from '../../src/ui/views/MarketView';
import { PackOpeningModal } from '../../src/ui/components/PackOpeningModal';
import { CritterRoomPanel } from '../../src/ui/components/CritterRoomPanel';
import { TodayMissionBoard } from '../../src/ui/components/TodayMissionBoard';
import { WeeklyAdventureBar } from '../../src/ui/components/WeeklyAdventureBar';
import { BarModelQuestView } from '../../src/ui/views/BarModelQuestView';
import { ClockMeasureQuestView } from '../../src/ui/views/ClockMeasureQuestView';
import { FactFluencyView } from '../../src/ui/views/FactFluencyView';
import { LogicLabView } from '../../src/ui/views/LogicLabView';
import { BlitzView } from '../../src/ui/views/BlitzView';
import { CafeGameView } from '../../src/ui/views/CafeGameView';
import { FishingGameView } from '../../src/ui/views/FishingGameView';
import { BossBattleView } from '../../src/ui/views/BossBattleView';
import { TowerDefenseView } from '../../src/ui/views/TowerDefenseView';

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
  vi.useRealTimers();
});

describe('Wave E2 UI: Math 3-Stage Step Coach & Site-Wide zh-TW Immersion', () => {
  it('MathRunView 3-stage coach ladder: 1st miss reveals Clue 1 without spoiling, Clue 2 auto-opens Scratchpad, and zh-TW auto-opens Taiwan glossary', async () => {
    const mathSet = BUILTIN_MATH_SETS.find((s) => s.id === 'math-t1-shapes') ?? BUILTIN_MATH_SETS[0];
    const onComplete = vi.fn();

    render(
      <ChildLangProvider value="zh-TW">
        <MathRunView
          questSet={mathSet}
          equippedCollectibleId="critter-sprout-bunny"
          currentTotalTokens={100}
          onExit={() => {}}
          onCompleteRun={onComplete}
          onGoToMarket={() => {}}
        />
      </ChildLangProvider>,
    );

    // zh-TW immersion auto-opens Taiwan 108 textbook terminology bridge & renders Chinese stage pills
    expect(screen.getByTestId('math-zh-bridge-banner')).toBeTruthy();
    expect(screen.getByText('圖像概念')).toBeTruthy();
    expect(screen.getByText('快答衝刺')).toBeTruthy();
    expect(screen.getByText('應用挑戰')).toBeTruthy();

    // Advance through all Concept cards into Sprint stage (awaiting AnimatePresence mode="wait" swaps)
    for (let i = 0; i < mathSet.items.length; i += 1) {
      await waitFor(() => {
        expect(screen.getByText(`圖像秘訣 · ${i + 1}/${mathSet.items.length}`)).toBeTruthy();
      });
      const nextBtn = screen.getByRole('button', { name: /看懂了！下一個秘訣|準備好了！開始快答衝刺/ });
      fireEvent.click(nextBtn);
    }

    // Now in Sprint stage
    const hintBtn = await waitFor(() => screen.getByTestId('math-coach-hint-btn'));
    expect(screen.queryByTestId('math-coach-card')).toBeNull();
    expect(screen.queryByTestId('math-scratchpad-panel')).toBeNull();

    // Trigger proactive Step 1 Hint via button
    fireEvent.click(hintBtn);

    expect(screen.getByTestId('math-coach-card')).toBeTruthy();
    expect(screen.getByTestId('math-coach-clue-1')).toBeTruthy();
    expect(screen.queryByTestId('math-coach-clue-2')).toBeNull();
    expect(screen.queryByTestId('math-scratchpad-panel')).toBeNull();

    // Advance to Clue 2 -> shows Formula Skeleton AND auto-opens MathScratchpadOverlay!
    fireEvent.click(screen.getByTestId('math-coach-step2-btn'));
    expect(screen.getByTestId('math-coach-clue-2')).toBeTruthy();
    expect(screen.getByTestId('math-scratchpad-panel')).toBeTruthy();

    // Click "直接看完整解析" -> reveals full solution and hides coach card
    fireEvent.click(screen.getByTestId('math-coach-reveal-btn'));
    expect(screen.queryByTestId('math-coach-card')).toBeNull();
    expect(screen.getByRole('button', { name: /看懂了，下一題/ })).toBeTruthy();

    // Wait for canContinue unlock (550ms) and advance -> next question must start with coach & scratchpad closed
    await waitFor(
      () => {
        const btn = screen.getByRole('button', { name: /看懂了，下一題/ }) as HTMLButtonElement;
        expect(btn.disabled).toBe(false);
      },
      { timeout: 1500 },
    );
    fireEvent.click(screen.getByRole('button', { name: /看懂了，下一題/ }));
    await waitFor(() => {
      expect(screen.getByTestId('math-coach-hint-btn')).toBeTruthy();
    });
    expect(screen.queryByTestId('math-coach-card')).toBeNull();
    expect(screen.queryByTestId('math-scratchpad-panel')).toBeNull();
  });

  it('translates VaultView, MarketView, CritterRoomPanel, PackOpeningModal, TodayMissionBoard, and WeeklyAdventureBar cleanly under zh-TW', () => {
    const player = {
      ...createInitialPlayerState(),
      childUiLanguage: 'zh-TW' as const,
      tokens: 200,
      vault: { 'critter-sprout-bunny': 2, 'twnm-boba-bear': 1 },
    };

    const { unmount: u1 } = render(
      <ChildLangProvider value="zh-TW">
        <VaultView
          player={player}
          onEquipAvatar={() => {}}
          onSellDuplicate={() => {}}
          onCraftShiny={() => {}}
          onMeltForStarDust={() => {}}
          onWishUnlock={() => false}
          onFuseFiveUp={() => null}
          onToggleFavorite={() => {}}
        />
      </ChildLangProvider>,
    );
    expect(screen.getByText('收藏圖鑑 Vault')).toBeTruthy();
    expect(screen.getByTestId('vault-owned-only-toggle').textContent).toContain('只看已擁有');
    expect(screen.getByTestId('vault-studio-toggle').textContent).toContain('融合工坊');
    expect(screen.getByText('稀有度：')).toBeTruthy();
    expect(screen.getByText('排序：')).toBeTruthy();
    u1();

    const { unmount: u2 } = render(
      <ChildLangProvider value="zh-TW">
        <MarketView
          player={player}
          onOpenPack={() => {}}
          onGoToQuests={() => {}}
        />
      </ChildLangProvider>,
    );
    expect(screen.getByText(/盲盒市集 · \d+ 大主題/)).toBeTruthy();
    expect(screen.getByText('查看機率')).toBeTruthy();
    expect(screen.getByText('排序：')).toBeTruthy();
    u2();

    const { unmount: u3 } = render(
      <ChildLangProvider value="zh-TW">
        <CritterRoomPanel
          player={player}
          onUpdateRoomTheme={() => {}}
          onPlaceRoomCritter={() => {}}
        />
      </ChildLangProvider>,
    );
    expect(screen.getByText('我的盲盒小屋')).toBeTruthy();
    expect(screen.getByTestId('room-lights-toggle').textContent).toContain('夜燈模式');
    expect(screen.getByTestId('room-party-btn').textContent).toContain('派對開舞');
    expect(screen.getByTestId('room-arrange-toggle').textContent).toContain('佈置夥伴');
    expect(screen.getByText(/小屋繪本擺飾/)).toBeTruthy();
    u3();

    const sampleCollectible = COLLECTIBLES[0];
    const { unmount: u4 } = render(
      <ChildLangProvider value="zh-TW">
        <PackOpeningModal
          pull={{
            packId: sampleCollectible.packId,
            collectible: sampleCollectible,
            isNew: true,
            newCount: 1,
          }}
          tokensRemaining={120}
          isEquipped={false}
          onClose={() => {}}
          onOpenAnother={() => {}}
          onEquip={() => {}}
          onSellDuplicate={() => {}}
        />
      </ChildLangProvider>,
    );
    // Tap pack immediately to skip shake animation and verify zh-TW reveal UI
    fireEvent.click(screen.getByRole('button', { name: /Tap or press Enter to reveal/i }));
    expect(screen.getByText('全新入庫！')).toBeTruthy();
    expect(screen.getByText('設為頭像')).toBeTruthy();
    expect(screen.getByText('收進圖鑑')).toBeTruthy();
    expect(screen.getByText(/再開一包/)).toBeTruthy();
    u4();

    const snapshot = computeTodayMissions(player, new Date(), []);
    const { unmount: u5 } = render(
      <ChildLangProvider value="zh-TW">
        <TodayMissionBoard
          snapshot={snapshot}
          isZh={false}
          onLaunchMission={() => {}}
          onClaimDailyMissionChest={() => {}}
        />
        <WeeklyAdventureBar
          player={player}
          todayKey="2026-12-29"
          isZh={false}
          onClaimMilestone={() => {}}
          onApplyMakeup={() => {}}
        />
      </ChildLangProvider>,
    );
    expect(screen.getByText(/今日循序學習任務/)).toBeTruthy();
    expect(screen.getByText('7 天尋寶地圖')).toBeTruthy();
    u5();
  });

  it('translates Math labs, LogicLabView, and all 5 Arcades under zh-TW without showing Zhuyin toggle on English subject', () => {
    const player = {
      ...createInitialPlayerState(),
      childUiLanguage: 'zh-TW' as const,
      vault: { 'critter-sprout-bunny': 1 },
    };

    const { unmount: uBar } = render(
      <ChildLangProvider value="zh-TW">
        <BarModelQuestView
          unit={BAR_MODEL_UNITS[0]}
          equippedCollectibleId="critter-sprout-bunny"
          onComplete={() => {}}
          onExit={() => {}}
          onGoToMarket={() => {}}
        />
      </ChildLangProvider>,
    );
    expect(screen.getByText('離開')).toBeTruthy();
    expect(screen.getByText(/需要第一步解題思路提示嗎/)).toBeTruthy();
    uBar();

    const { unmount: uClock } = render(
      <ChildLangProvider value="zh-TW">
        <ClockMeasureQuestView
          unit={CLOCK_MEASURE_UNITS[0]}
          equippedCollectibleId="critter-sprout-bunny"
          onComplete={() => {}}
          onExit={() => {}}
          onGoToMarket={() => {}}
        />
      </ChildLangProvider>,
    );
    expect(screen.getByText('離開')).toBeTruthy();
    expect(screen.getByText('繁中提示：開')).toBeTruthy();
    uClock();

    const { unmount: uFluency } = render(
      <ChildLangProvider value="zh-TW">
        <FactFluencyView
          fluencyTokensToday={0}
          onComplete={() => ({ tokensAwarded: 10, remainingDailyCap: 30 })}
          onExit={() => {}}
          onGoToMarket={() => {}}
        />
      </ChildLangProvider>,
    );
    expect(screen.getByText('⚡ 心算閃電道場')).toBeTruthy();
    expect(screen.getByText('開始 10 題閃電心算！')).toBeTruthy();
    uFluency();

    const { unmount: uLogic } = render(
      <ChildLangProvider value="zh-TW">
        <LogicLabView
          player={player}
          onCompleteModule={() => ({ tokensAwarded: 20, remainingDailyCap: 40 })}
          onExit={() => {}}
          onGoToMarket={() => {}}
        />
      </ChildLangProvider>,
    );
    expect(screen.getByText('邏輯與空間思維館')).toBeTruthy();
    uLogic();

    // 5 Arcades on English subject in zh-TW UI mode -> Chinese UI chrome, NO Zhuyin toggle!
    const { unmount: uBlitz } = render(
      <ChildLangProvider value="zh-TW">
        <BlitzView
          subjectId="english"
          activeTier={3}
          equippedCollectibleId="critter-sprout-bunny"
          highScore={0}
          dailyTokensEarnedSoFar={0}
          showZhuyin={false}
          onToggleZhuyin={() => {}}
          onCompleteBlitz={() => ({ tokensAwarded: 0, remainingDailyCap: 60 })}
          onExit={() => {}}
          onGoToMarket={() => {}}
        />
      </ChildLangProvider>,
    );
    expect(screen.getByText('開始 60 秒衝分！')).toBeTruthy();
    expect(screen.queryByText(/注音/)).toBeNull();
    uBlitz();

    const { unmount: uCafe } = render(
      <ChildLangProvider value="zh-TW">
        <CafeGameView
          subjectId="english"
          activeTier={3}
          equippedCollectibleId="critter-sprout-bunny"
          vault={player.vault}
          highScore={0}
          arcadeTokensEarnedToday={0}
          showZhuyin={false}
          onToggleZhuyin={() => {}}
          onCompleteCafe={() => ({ tokensAwarded: 0, remainingDailyCap: 60 })}
          onExit={() => {}}
          onGoToMarket={() => {}}
        />
      </ChildLangProvider>,
    );
    expect(screen.getByText(/Boba Café 盲盒小店/)).toBeTruthy();
    expect(screen.queryByText(/注音/)).toBeNull();
    uCafe();

    const { unmount: uFish } = render(
      <ChildLangProvider value="zh-TW">
        <FishingGameView
          subjectId="english"
          activeTier={3}
          equippedCollectibleId="critter-sprout-bunny"
          vault={player.vault}
          highScoreLbs={0}
          arcadeTokensEarnedToday={0}
          showZhuyin={false}
          onToggleZhuyin={() => {}}
          onCompleteFishing={() => ({ tokensAwarded: 0, remainingDailyCap: 60 })}
          onExit={() => {}}
          onGoToMarket={() => {}}
        />
      </ChildLangProvider>,
    );
    expect(screen.getByText('🎣 星海釣魚大賽')).toBeTruthy();
    expect(screen.queryByText(/注音/)).toBeNull();
    uFish();

    const { unmount: uBoss } = render(
      <ChildLangProvider value="zh-TW">
        <BossBattleView
          subjectId="english"
          activeTier={3}
          vault={player.vault}
          highScore={0}
          arcadeTokensEarnedToday={0}
          showZhuyin={false}
          onToggleZhuyin={() => {}}
          onCompleteBossBattle={() => ({ tokensAwarded: 0, remainingDailyCap: 60 })}
          onExit={() => {}}
          onGoToMarket={() => {}}
        />
      </ChildLangProvider>,
    );
    expect(screen.getByText('⚔️ 盲盒夥伴大戰 Boss')).toBeTruthy();
    expect(screen.queryByText(/注音/)).toBeNull();
    uBoss();

    const { unmount: uTower } = render(
      <ChildLangProvider value="zh-TW">
        <TowerDefenseView
          subjectId="english"
          activeTier={3}
          vault={player.vault}
          highScore={0}
          arcadeTokensEarnedToday={0}
          showZhuyin={false}
          onToggleZhuyin={() => {}}
          onCompleteTowerDefense={() => ({ tokensAwarded: 0, remainingDailyCap: 60 })}
          onExit={() => {}}
          onGoToMarket={() => {}}
        />
      </ChildLangProvider>,
    );
    expect(screen.getByText('離開')).toBeTruthy();
    expect(screen.queryByText(/注音/)).toBeNull();
    uTower();
  });

  it('closes and resets MathScratchpadOverlay cleanly even when the final Sprint question is requeued repeatedly', async () => {
    const baseSet = BUILTIN_MATH_SETS[0];
    const singleItemSet = { ...baseSet, items: [baseSet.items[0]] };

    render(
      <ChildLangProvider value="zh-TW">
        <MathRunView
          questSet={singleItemSet}
          equippedCollectibleId="critter-sprout-bunny"
          currentTotalTokens={100}
          onExit={() => {}}
          onCompleteRun={() => {}}
          onGoToMarket={() => {}}
        />
      </ChildLangProvider>,
    );

    const startSprintBtn = screen.getByRole('button', { name: /準備好了！開始快答衝刺/ });
    fireEvent.click(startSprintBtn);

    // Repeat twice on the same single remaining Sprint question (2nd time requeued is already true!)
    for (let turn = 0; turn < 2; turn += 1) {
      const hintBtn = await waitFor(() => screen.getByTestId('math-coach-hint-btn'));
      expect(screen.queryByTestId('math-scratchpad-panel')).toBeNull();
      fireEvent.click(hintBtn);
      fireEvent.click(screen.getByTestId('math-coach-step2-btn'));
      expect(screen.getByTestId('math-scratchpad-panel')).toBeTruthy();
      fireEvent.click(screen.getByTestId('math-coach-reveal-btn'));
      await waitFor(
        () => {
          const btn = screen.getByRole('button', { name: /看懂了，下一題/ }) as HTMLButtonElement;
          expect(btn.disabled).toBe(false);
        },
        { timeout: 1500 },
      );
      fireEvent.click(screen.getByRole('button', { name: /看懂了，下一題/ }));
    }

    await waitFor(() => {
      expect(screen.getByTestId('math-coach-hint-btn')).toBeTruthy();
    });
    expect(screen.queryByTestId('math-scratchpad-panel')).toBeNull();
  });
});
