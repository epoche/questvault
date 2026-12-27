// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createInitialPlayerState } from '../../src/core/economy';
import { COLLECTIBLES, getCollectiblesByPack } from '../../src/core/packs';
import { CritterRoomPanel } from '../../src/ui/components/CritterRoomPanel';
import { PackOpeningModal } from '../../src/ui/components/PackOpeningModal';
import { BlitzView } from '../../src/ui/views/BlitzView';
import { BossBattleView } from '../../src/ui/views/BossBattleView';
import { CafeGameView } from '../../src/ui/views/CafeGameView';
import { FishingGameView } from '../../src/ui/views/FishingGameView';
import { LogicLabView } from '../../src/ui/views/LogicLabView';
import { MarketView } from '../../src/ui/views/MarketView';
import { TowerDefenseView } from '../../src/ui/views/TowerDefenseView';
import { VaultView } from '../../src/ui/views/VaultView';

afterEach(() => {
  cleanup();
});

describe('Wave 3 UI Regressions (5 Arcades, Pack Modal, Market, Vault, Room Lv.5 & Logic Deep Link)', () => {
  it('PackOpeningModal fixes already-Shiny badge, renders inline Melt/Craft Shiny, and supports 5-Pack Multi-Open grid', () => {
    const sample = COLLECTIBLES[0];
    const onMelt = vi.fn();
    const onCraft = vi.fn();
    const onMeltAll = vi.fn();

    // Already Shiny duplicate must display "Already Shiny!" and NEVER "toward Shiny"
    const { rerender } = render(
      <PackOpeningModal
        pull={{ packId: sample.packId, collectible: sample, isNew: false, newCount: 4 }}
        tokensRemaining={100}
        isEquipped={false}
        isShiny={true}
        onClose={vi.fn()}
        onOpenAnother={vi.fn()}
        onEquip={vi.fn()}
        onSellDuplicate={vi.fn()}
        onMeltDuplicate={onMelt}
        onCraftShiny={onCraft}
      />,
    );
    // Tap envelope to reveal immediately
    const ripping = screen.queryByText(/Ripping open pack/i);
    if (ripping) {
      fireEvent.click(ripping.previousElementSibling!);
    }
    expect(screen.getByTestId('pack-already-shiny-badge').textContent).toContain('Already Shiny');
    expect(screen.queryByTestId('pack-craft-shiny-btn')).toBeNull();
    fireEvent.click(screen.getByTestId('pack-melt-btn'));
    expect(onMelt).toHaveBeenCalledWith(sample.id);

    // Non-shiny duplicate with 3+ copies shows inline Craft Shiny button
    rerender(
      <PackOpeningModal
        pull={{ packId: sample.packId, collectible: sample, isNew: false, newCount: 3 }}
        tokensRemaining={100}
        isEquipped={false}
        isShiny={false}
        onClose={vi.fn()}
        onOpenAnother={vi.fn()}
        onEquip={vi.fn()}
        onSellDuplicate={vi.fn()}
        onMeltDuplicate={onMelt}
        onCraftShiny={onCraft}
      />,
    );
    const ripping2 = screen.queryByText(/Ripping open pack/i);
    if (ripping2) fireEvent.click(ripping2.previousElementSibling!);
    fireEvent.click(screen.getByTestId('pack-craft-shiny-btn'));
    expect(onCraft).toHaveBeenCalledWith(sample.id);

    // 5-Pack Multi-Open grid renders 5 pulls and Melt Dupes CTA
    const packItems = getCollectiblesByPack(sample.packId);
    rerender(
      <PackOpeningModal
        pull={null}
        multiPull={{
          packId: sample.packId,
          packJustCompleted: true,
          pulls: [
            { collectible: packItems[0], isNew: true, newCount: 1 },
            { collectible: packItems[1], isNew: false, newCount: 2 },
            { collectible: packItems[2], isNew: false, newCount: 3 },
            { collectible: packItems[3], isNew: true, newCount: 1 },
            { collectible: packItems[4], isNew: false, newCount: 2 },
          ],
        }}
        tokensRemaining={200}
        isEquipped={false}
        onClose={vi.fn()}
        onOpenAnother={vi.fn()}
        onOpenMulti={vi.fn()}
        onEquip={vi.fn()}
        onSellDuplicate={vi.fn()}
        onMeltAllDupes={onMeltAll}
      />,
    );
    const openingMulti = screen.queryByText(/Opening 5 Packs/i);
    if (openingMulti) fireEvent.click(openingMulti.previousElementSibling!);
    expect(screen.getByTestId('multi-pack-grid').children.length).toBe(5);
    fireEvent.click(screen.getByTestId('pack-melt-all-btn'));
    expect(onMeltAll).toHaveBeenCalledWith([packItems[1].id, packItems[2].id, packItems[4].id]);
  });

  it('MarketView opens Pack Preview Modal, renders Lucky Boost & x5 button, and claims Pack Completion bonus', () => {
    const critterItems = getCollectiblesByPack('critter');
    const fullVault: Record<string, number> = {};
    for (const item of critterItems) fullVault[item.id] = 1;
    const player = {
      ...createInitialPlayerState('Chloe'),
      tokens: 200,
      packPityCounter: 11,
      vault: fullVault,
    };
    const onOpenMulti = vi.fn();
    const onClaim = vi.fn(() => ({ tokensAwarded: 40, starDustAwarded: 20 }));

    render(
      <MarketView
        player={player}
        onOpenPack={vi.fn()}
        onOpenPackMulti={onOpenMulti}
        onClaimPackCompletion={onClaim}
        onGoToQuests={vi.fn()}
      />,
    );

    expect(screen.getByTestId('market-pity-badge').textContent).toContain('2× Epic+ Boost');
    fireEvent.click(screen.getByTestId('pack-preview-critter'));
    expect(screen.getByTestId('market-pack-preview-modal')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Close pack preview'));
    expect(screen.queryByTestId('market-pack-preview-modal')).toBeNull();

    fireEvent.click(screen.getByTestId('open-pack-multi-critter'));
    expect(onOpenMulti).toHaveBeenCalledWith('critter');

    fireEvent.click(screen.getByTestId('claim-pack-bonus-critter'));
    expect(onClaim).toHaveBeenCalledWith('critter');
  });

  it('VaultView warns and requires 2nd click confirmation before 5->1 Fusion when target rarity is 100% owned', () => {
    const allUncommon = COLLECTIBLES.filter((c) => c.rarity === 'uncommon');
    const vault: Record<string, number> = { 'critter-sprout-bunny': 7 };
    for (const c of allUncommon) vault[c.id] = 1;
    const player = { ...createInitialPlayerState('Chloe'), vault };
    const onFuse = vi.fn(() => ({ awarded: allUncommon[0], isNew: false }));

    render(
      <VaultView
        player={player}
        onEquipAvatar={vi.fn()}
        onSellDuplicate={vi.fn()}
        onCraftShiny={vi.fn()}
        onMeltForStarDust={vi.fn()}
        onWishUnlock={vi.fn(() => true)}
        onFuseFiveUp={onFuse}
        onToggleFavorite={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByTestId('vault-studio-toggle'));
    const commonFuseBtn = screen.getByText(/All Owned/i).closest('button')!;
    fireEvent.click(commonFuseBtn);
    expect(onFuse).not.toHaveBeenCalled();
    expect(screen.getByTestId('vault-fuse-duplicate-warning')).toBeTruthy();

    fireEvent.click(screen.getByText(/Tap Again to Confirm/i).closest('button')!);
    expect(onFuse).toHaveBeenCalledWith('common');
  });

  it('CritterRoomPanel renders Lv.5 Golden Crown aura, Quiz XP cap badge, and persisted Cozy Lights callback', () => {
    const buddyId = 'critter-sprout-bunny';
    const onLights = vi.fn();
    const player = {
      ...createInitialPlayerState('Chloe'),
      roomCozyLights: true,
      critterFriendship: { [buddyId]: { xp: 35 } },
      critterRoom: {
        themeId: 'strawberry-cafe' as const,
        slots: [buddyId, null, null, null, null, null, null, null],
      },
    };

    render(
      <CritterRoomPanel
        player={player}
        onUpdateRoomTheme={vi.fn()}
        onPlaceRoomCritter={vi.fn()}
        onToggleCozyLights={onLights}
      />,
    );

    expect(screen.getByTestId('room-quiz-xp-badge').textContent).toContain('0/12');
    expect(screen.getByTestId(`room-slot-lv5-${buddyId}`)).toBeTruthy();
    expect(screen.getByTestId('room-lights-toggle').getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(screen.getByTestId('room-lights-toggle'));
    expect(onLights).toHaveBeenCalledTimes(1);

    // Tap the Lv.5 critter to see its battle bonus badge
    fireEvent.click(screen.getByTestId(`room-slot-lv5-${buddyId}`).closest('button')!);
    expect(screen.getByTestId('room-lv5-aura-badge').textContent).toContain('+5 Boss ATK');
  });

  it('renders all 5 upgraded Arcade Views and LogicLabView deep-link cleanly', () => {
    const vault: Record<string, number> = {};
    for (const c of COLLECTIBLES.slice(0, 15)) vault[c.id] = 1;

    // 1. Tower Defense (4-charge cap + full roster > 12 + real critter pads)
    const td = render(
      <TowerDefenseView
        subjectId="english"
        activeTier={2}
        vault={vault}
        critterFriendship={{ [COLLECTIBLES[0].id]: { xp: 35 } }}
        highScore={0}
        arcadeTokensEarnedToday={0}
        showZhuyin={false}
        onToggleZhuyin={vi.fn()}
        onCompleteTowerDefense={vi.fn(() => ({ tokensAwarded: 20, remainingDailyCap: 130 }))}
        onExit={vi.fn()}
        onGoToMarket={vi.fn()}
      />,
    );
    expect(screen.getByTestId('td-charges-left').textContent).toContain('4/4');
    td.unmount();

    // 2. Boss Battle (4 player hearts on battle screen)
    const boss = render(
      <BossBattleView
        subjectId="math"
        activeTier={2}
        vault={vault}
        critterFriendship={{ [COLLECTIBLES[0].id]: { xp: 35 } }}
        highScore={0}
        arcadeTokensEarnedToday={0}
        showZhuyin={false}
        onToggleZhuyin={vi.fn()}
        onCompleteBossBattle={vi.fn(() => ({ tokensAwarded: 20, remainingDailyCap: 130 }))}
        onExit={vi.fn()}
        onGoToMarket={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /^Battle /i }));
    expect(screen.getByTestId('boss-player-hearts').textContent).toContain('4/4');
    boss.unmount();

    // 3. Fishing (Aquarium toggle + 14 species grid)
    const fish = render(
      <FishingGameView
        subjectId="english"
        activeTier={2}
        equippedCollectibleId={COLLECTIBLES[0].id}
        vault={vault}
        caughtFishIds={['star-clownfish', 'celestial-whale']}
        highScoreLbs={100}
        arcadeTokensEarnedToday={0}
        showZhuyin={false}
        onToggleZhuyin={vi.fn()}
        onCompleteFishing={vi.fn(() => ({ tokensAwarded: 20, remainingDailyCap: 130 }))}
        onExit={vi.fn()}
        onGoToMarket={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByTestId('fishing-aquarium-toggle'));
    expect(screen.getByTestId('fishing-aquarium-grid').children.length).toBe(14);
    fish.unmount();

    // 4. Cafe (20/20 restock quiz cap display)
    const cafe = render(
      <CafeGameView
        subjectId="english"
        activeTier={2}
        equippedCollectibleId={COLLECTIBLES[0].id}
        vault={vault}
        highScore={0}
        arcadeTokensEarnedToday={0}
        showZhuyin={false}
        onToggleZhuyin={vi.fn()}
        onCompleteCafe={vi.fn(() => ({ tokensAwarded: 20, remainingDailyCap: 130 }))}
        onExit={vi.fn()}
        onGoToMarket={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /Open Café/i }));
    expect(screen.getByTestId('cafe-restock-remaining').textContent).toContain('20/20');
    cafe.unmount();

    // 5. Blitz (shared 150 Arcade Cap display)
    const blitz = render(
      <BlitzView
        subjectId="english"
        activeTier={2}
        equippedCollectibleId={COLLECTIBLES[0].id}
        highScore={0}
        arcadeTokensEarnedToday={45}
        dailyTokensEarnedSoFar={10}
        showZhuyin={false}
        onToggleZhuyin={vi.fn()}
        onCompleteBlitz={vi.fn(() => ({ tokensAwarded: 20, remainingDailyCap: 85 }))}
        onExit={vi.fn()}
        onGoToMarket={vi.fn()}
      />,
    );
    expect(blitz.container.textContent).toContain('45/150');
    blitz.unmount();

    // 6. LogicLabView deep-link skips hub and launches target module immediately
    const logic = render(
      <LogicLabView
        player={createInitialPlayerState('Chloe')}
        initialLang="en"
        initialModuleId="iso-cubes"
        onCompleteModule={vi.fn(() => ({ tokensAwarded: 20, remainingDailyCap: 40 }))}
        onExit={vi.fn()}
        onGoToMarket={vi.fn()}
      />,
    );
    expect(logic.container.textContent).toContain('1 / 5');
    logic.unmount();
  });

  it('guards PackOpeningModal duplicate actions with synchronous re-entry locks, shows Blitz 120 sub-cap banner, and notifies legacy Lv.5 Star Dust gift', () => {
    const sampleItem = COLLECTIBLES[0];
    const onMelt = vi.fn();
    const onSell = vi.fn();
    const onMeltAll = vi.fn();

    // 1. Single-pack Melt + Sell same-tick race blocked
    const single = render(
      <PackOpeningModal
        pull={{
          packId: sampleItem.packId,
          collectible: sampleItem,
          isNew: false,
          newCount: 3,
        }}
        tokensRemaining={100}
        isEquipped={false}
        isShiny={false}
        onClose={vi.fn()}
        onOpenAnother={vi.fn()}
        onEquip={vi.fn()}
        onSellDuplicate={onSell}
        onMeltDuplicate={onMelt}
      />,
    );
    const rippingSingle = screen.queryByText(/Ripping open pack/i);
    if (rippingSingle?.previousElementSibling) {
      fireEvent.click(rippingSingle.previousElementSibling);
    }
    const meltBtn = screen.getByTestId('pack-melt-btn');
    const sellBtn = screen.getByTestId('pack-sell-btn');
    fireEvent.click(meltBtn);
    fireEvent.click(meltBtn);
    fireEvent.click(sellBtn);
    expect(onMelt).toHaveBeenCalledTimes(1);
    expect(onSell).toHaveBeenCalledTimes(0);
    single.unmount();

    // 2. Multi-pack Melt All double-click blocked
    const multi = render(
      <PackOpeningModal
        pull={null}
        multiPull={{
          packId: sampleItem.packId,
          packJustCompleted: false,
          pulls: [
            { collectible: sampleItem, isNew: false, newCount: 2 },
            { collectible: COLLECTIBLES[1], isNew: false, newCount: 2 },
          ],
        }}
        tokensRemaining={100}
        isEquipped={false}
        onClose={vi.fn()}
        onOpenAnother={vi.fn()}
        onEquip={vi.fn()}
        onSellDuplicate={vi.fn()}
        onMeltAllDupes={onMeltAll}
      />,
    );
    const rippingMulti = screen.queryByText(/Opening 2 Packs/i);
    if (rippingMulti?.previousElementSibling) {
      fireEvent.click(rippingMulti.previousElementSibling);
    }
    const meltAllBtn = screen.getByTestId('pack-melt-all-btn');
    fireEvent.click(meltAllBtn);
    fireEvent.click(meltAllBtn);
    expect(onMeltAll).toHaveBeenCalledTimes(1);
    multi.unmount();

    // 3. BlitzView shows Blitz 120 cap reached even when shared Arcade pool is 120/150
    const blitz = render(
      <BlitzView
        subjectId="english"
        activeTier={2}
        equippedCollectibleId={sampleItem.id}
        highScore={100}
        arcadeTokensEarnedToday={120}
        dailyTokensEarnedSoFar={120}
        showZhuyin={false}
        onToggleZhuyin={vi.fn()}
        onCompleteBlitz={vi.fn(() => ({ tokensAwarded: 0, remainingDailyCap: 0 }))}
        onExit={vi.fn()}
        onGoToMarket={vi.fn()}
      />,
    );
    expect(blitz.container.textContent).toContain('Blitz left: 0/120');
    expect(blitz.container.textContent).toContain('Daily Blitz Token cap (120) reached today');
    blitz.unmount();

    // 4. CritterRoomPanel shows +15 Star Dust notice when legacy Lv.5 critter is petted (leveledUp: false)
    const legacyPlayer = createInitialPlayerState('Chloe');
    const buddyId = legacyPlayer.equippedCollectibleId;
    legacyPlayer.critterRoom = {
      themeId: 'strawberry-cafe',
      slots: [buddyId, null, null, null, null, null, null, null],
    };
    legacyPlayer.critterFriendship = { [buddyId]: { xp: 35 } };

    const room = render(
      <CritterRoomPanel
        player={legacyPlayer}
        onUpdateRoomTheme={vi.fn()}
        onPlaceRoomCritter={vi.fn()}
        onPetCritter={() => ({
          ok: true,
          state: legacyPlayer,
          xpGained: 0,
          leveledUp: false,
          newLevel: 5,
          tokensAwarded: 0,
          starDustAwarded: 15,
          treatsRemaining: 3,
          remainingTokenCap: 25,
        })}
      />,
    );
    fireEvent.click(screen.getByTestId(`room-slot-lv5-${buddyId}`).closest('button')!);
    fireEvent.click(screen.getByRole('button', { name: /Pet/i }));
    expect(room.container.textContent).toContain('+15 Star Dust');
    room.unmount();
  });
});
