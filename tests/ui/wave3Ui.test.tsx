// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MotionConfig } from 'motion/react';
import { audioService } from '../../src/core/audio';
import { ROOM_TREATS } from '../../src/core/critterCare';
import { createInitialPlayerState } from '../../src/core/economy';
import { COLLECTIBLES, getCollectiblesByPack, MYSTERY_PACKS, PACK_COST } from '../../src/core/packs';
import { CollectibleArt, PackEnvelopeArt } from '../../src/ui/artwork/CollectibleArt';
import {
  CritterRoomBackdrop,
  getRoomDecorImageUrl,
  ROOM_DECOR_ITEMS,
  ROOM_MAGIC_TOYS,
} from '../../src/ui/artwork/CritterRoomArt';
import { getPackCoverUrl, VALID_PACK_TEXTURE_CATEGORIES } from '../../src/ui/artwork/packFoilDetails';
import {
  hasMappedParticleToken,
  resolveVectorParticle,
  VectorParticleSvg,
  type VectorParticleKind,
} from '../../src/ui/artwork/SparkleParticles';
import { CollectibleCardFrame } from '../../src/ui/components/CollectibleCardFrame';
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
  vi.useRealTimers();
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
    // Unclaimed bonus in Classic wing surfaces badge on Classic wing tab even while Storybook wing is active
    expect(screen.getByTestId('market-wing-classic-bonus-dot')).toBeTruthy();
    fireEvent.click(screen.getByTestId('market-wing-classic'));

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

  it('Phase 2: renders Mini/Standard/Deluxe 3D foil pouches with globally unique SVG useId defs and transform-free tear animations', () => {
    const miniPack = MYSTERY_PACKS.find((p) => p.cost < PACK_COST)!;
    const standardPack = MYSTERY_PACKS.find((p) => p.cost === PACK_COST)!;
    const deluxePack = MYSTERY_PACKS.find((p) => p.cost > PACK_COST)!;

    const { container } = render(
      <div>
        <PackEnvelopeArt packId={miniPack.id} size={116} foilSheen />
        <PackEnvelopeArt packId={miniPack.id} size={116} torn seamGlowColor="#34D399" />
        <PackEnvelopeArt packId={standardPack.id} size={116} foilSheen />
        <PackEnvelopeArt packId={deluxePack.id} size={116} torn seamGlowColor="#EC4899" foilSheen />
      </div>,
    );

    const tierEls = Array.from(container.querySelectorAll('[data-pack-tier]'));
    expect(tierEls.map((el) => el.getAttribute('data-pack-tier'))).toEqual([
      'mini',
      'mini',
      'standard',
      'deluxe',
    ]);

    // Every <linearGradient> / <clipPath> id across concurrent instances must be globally unique
    const svgIds = Array.from(container.querySelectorAll('svg [id]')).map((el) =>
      el.getAttribute('id'),
    );
    expect(svgIds.length).toBeGreaterThanOrEqual(20);
    expect(new Set(svgIds).size).toBe(svgIds.length);

    // Tear-off strip & body recoil groups must NEVER combine SVG transform with CSS animation class
    const tearGroups = Array.from(container.querySelectorAll('.qv-pack-tear-strip'));
    const recoilGroups = Array.from(container.querySelectorAll('.qv-pack-body-recoil'));
    expect(tearGroups.length).toBe(2);
    expect(recoilGroups.length).toBe(2);
    for (const g of [...tearGroups, ...recoilGroups]) {
      expect(g.getAttribute('transform')).toBeNull();
    }
  });

  it('Phase 2: runs 3-stage pack tear ritual (shaking -> tearing -> revealed), supports mid-tear skip, and cleans up timers on unmount', () => {
    vi.useFakeTimers();
    const shakeSpy = vi.spyOn(audioService, 'playPackShake').mockImplementation(() => {});
    const tearSpy = vi.spyOn(audioService, 'playPackTear').mockImplementation(() => {});
    const revealSpy = vi.spyOn(audioService, 'playPackReveal').mockImplementation(() => {});

    const sample = COLLECTIBLES.find((c) => c.rarity === 'rare')!;
    const { rerender, unmount } = render(
      <PackOpeningModal
        pull={{ packId: sample.packId, collectible: sample, isNew: true, newCount: 1 }}
        tokensRemaining={100}
        isEquipped={false}
        onClose={vi.fn()}
        onOpenAnother={vi.fn()}
        onEquip={vi.fn()}
        onSellDuplicate={vi.fn()}
      />,
    );

    // Stage 1: shaking
    expect(screen.getByTestId('pack-opening-stage').getAttribute('data-opening-phase')).toBe(
      'shaking',
    );
    expect(shakeSpy).toHaveBeenCalledTimes(1);
    expect(tearSpy).toHaveBeenCalledTimes(0);

    // Stage 2: tearing (380ms -> foil tear strip rips off + playPackTear SFX)
    act(() => {
      vi.advanceTimersByTime(390);
    });
    expect(screen.getByTestId('pack-opening-stage').getAttribute('data-opening-phase')).toBe(
      'tearing',
    );
    expect(tearSpy).toHaveBeenCalledTimes(1);
    expect(document.querySelectorAll('.qv-pack-tear-strip').length).toBe(1);

    // Stage 3: revealed (after +280ms -> hero 6-tier Collector Card + single semantic <h2>)
    act(() => {
      vi.advanceTimersByTime(290);
    });
    expect(revealSpy).toHaveBeenCalledWith('rare');
    const heroCard = screen.getByTestId('pack-hero-card-frame');
    expect(heroCard.getAttribute('data-card-rarity')).toBe('rare');
    const headings = document.querySelectorAll('[role="dialog"] h2');
    expect(headings.length).toBe(1);
    expect(headings[0].textContent).toContain(sample.name);

    // Unmount mid-shake on a fresh pull must cancel pending tear/reveal timers cleanly
    const chromaItem = COLLECTIBLES.find((c) => c.rarity === 'chroma')!;
    rerender(
      <PackOpeningModal
        pull={{ packId: chromaItem.packId, collectible: chromaItem, isNew: true, newCount: 1 }}
        tokensRemaining={100}
        isEquipped={false}
        onClose={vi.fn()}
        onOpenAnother={vi.fn()}
        onEquip={vi.fn()}
        onSellDuplicate={vi.fn()}
      />,
    );
    expect(screen.getByTestId('pack-opening-stage').getAttribute('data-opening-phase')).toBe(
      'shaking',
    );
    unmount();
    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(tearSpy).toHaveBeenCalledTimes(1);
    expect(revealSpy).toHaveBeenCalledTimes(1);

    shakeSpy.mockRestore();
    tearSpy.mockRestore();
    revealSpy.mockRestore();
  });

  it('Phase 2: renders 6-tier CollectibleCardFrame with selective GPU holo sheen (Epic+/Chroma/Shiny) and Vault collector windows', () => {
    const commonItem = COLLECTIBLES.find((c) => c.rarity === 'common')!;
    const epicItem = COLLECTIBLES.find((c) => c.rarity === 'epic')!;
    const chromaItem = COLLECTIBLES.find((c) => c.rarity === 'chroma')!;

    const { container: commonBox } = render(
      <CollectibleCardFrame collectible={commonItem} variant="hero" />,
    );
    expect(commonBox.querySelector('.qv-holo-sheen')).toBeNull();

    const { container: shinyCommonBox } = render(
      <CollectibleCardFrame collectible={commonItem} variant="hero" shiny />,
    );
    expect(shinyCommonBox.querySelector('.qv-holo-sheen-prism')).toBeTruthy();

    const { container: epicBox } = render(
      <CollectibleCardFrame collectible={epicItem} variant="hero" />,
    );
    expect(epicBox.querySelector('.qv-holo-sheen')).toBeTruthy();
    expect(epicBox.querySelector('.qv-holo-sheen-prism')).toBeNull();

    const { container: chromaBox } = render(
      <CollectibleCardFrame collectible={chromaItem} variant="hero" />,
    );
    expect(chromaBox.querySelector('.qv-holo-sheen-prism')).toBeTruthy();
  });

  it('Phase 2 audit regressions: falls back safely on unknown packId, guards Open Again / Open x5 Again against double-click, and never flashes stale revealed state on 2nd pull', () => {
    vi.useFakeTimers();

    // 1. Unknown/legacy packId must render cleanly without throwing TypeError
    const { container: unknownWrap, unmount: unmountUnknown } = render(
      <PackEnvelopeArt packId={'legacy-unknown-pack' as unknown as typeof MYSTERY_PACKS[number]['id']} size={116} />,
    );
    expect(unknownWrap.querySelector('[data-pack-tier="standard"]')).toBeTruthy();
    unmountUnknown();

    // 2. Synchronous re-entry lock on Open Again + ×5 + Open ×5 Again, AND zero stale revealed state on 2nd pull
    const firstItem = COLLECTIBLES[0];
    const secondItem = COLLECTIBLES[1];
    const onOpenAnother = vi.fn();
    const onOpenMulti = vi.fn();

    const { rerender } = render(
      <PackOpeningModal
        pull={{ packId: firstItem.packId, collectible: firstItem, isNew: false, newCount: 2 }}
        tokensRemaining={500}
        isEquipped={false}
        onClose={vi.fn()}
        onOpenAnother={onOpenAnother}
        onOpenMulti={onOpenMulti}
        onEquip={vi.fn()}
        onSellDuplicate={vi.fn()}
        onMeltDuplicate={vi.fn()}
      />,
    );

    // Reveal first pull
    act(() => {
      vi.advanceTimersByTime(700);
    });
    expect(screen.getByTestId('pack-hero-card-frame')).toBeTruthy();

    // Same-tick double-click on Open Again (25) must invoke callback strictly once
    const openAgainBtn = screen.getByRole('button', { name: /Open Again/i });
    fireEvent.click(openAgainBtn);
    fireEvent.click(openAgainBtn);
    expect(onOpenAnother).toHaveBeenCalledTimes(1);

    // Transitioning to a fresh 2nd pull must immediately enter 'shaking' (no revealed card visible)
    rerender(
      <PackOpeningModal
        pull={{ packId: secondItem.packId, collectible: secondItem, isNew: true, newCount: 1 }}
        tokensRemaining={475}
        isEquipped={false}
        onClose={vi.fn()}
        onOpenAnother={onOpenAnother}
        onOpenMulti={onOpenMulti}
        onEquip={vi.fn()}
        onSellDuplicate={vi.fn()}
      />,
    );
    expect(screen.queryByTestId('pack-hero-card-frame')).toBeNull();
    expect(screen.getByTestId('pack-opening-stage').getAttribute('data-opening-phase')).toBe(
      'shaking',
    );

    // 5-pack Open ×5 Again must also be guarded by synchronous re-entry lock
    const packItems = getCollectiblesByPack(firstItem.packId);
    rerender(
      <PackOpeningModal
        pull={null}
        multiPull={{
          packId: firstItem.packId,
          packJustCompleted: false,
          pulls: packItems.slice(0, 5).map((c) => ({ collectible: c, isNew: true, newCount: 1 })),
        }}
        tokensRemaining={500}
        isEquipped={false}
        onClose={vi.fn()}
        onOpenAnother={onOpenAnother}
        onOpenMulti={onOpenMulti}
        onEquip={vi.fn()}
        onSellDuplicate={vi.fn()}
      />,
    );
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    const openMultiAgainBtn = screen.getByRole('button', { name: /Open ×5 Again/i });
    fireEvent.click(openMultiAgainBtn);
    fireEvent.click(openMultiAgainBtn);
    expect(onOpenMulti).toHaveBeenCalledTimes(1);
  });

  it('Phase 3 SparkleParticles: maps every Room magic toy, treat, party, and care token to warm-ink SVG particles with zero static SVG ids', () => {
    const allTokens = new Set<string>([
      '🎵',
      '🎶',
      '✨',
      '🎉',
      '💖',
      '⭐',
      '👑',
      '💛',
      '😋',
      '🌟',
      ...ROOM_TREATS.map((t) => t.emoji),
      ...Object.values(ROOM_MAGIC_TOYS).flatMap((toy) => [...toy.particles]),
    ]);

    for (const token of allTokens) {
      expect(hasMappedParticleToken(token)).toBe(true);
      const style = resolveVectorParticle(token);
      expect(style.kind).toBeTruthy();
      expect(style.fill).toMatch(/^#[0-9A-F]{6}$/i);
    }

    // Unknown token safely falls back to sparkle
    expect(resolveVectorParticle('🛸').kind).toBe('sparkle');

    // Every one of the 14 VectorParticleKind glyphs renders cleanly with zero static `id` attributes
    const allKinds: VectorParticleKind[] = [
      'sparkle',
      'star',
      'heart',
      'note',
      'petal',
      'bubble',
      'snowflake',
      'leaf',
      'crown',
      'rainbow',
      'berry',
      'moon',
      'gem',
      'cloud',
    ];
    for (const kind of allKinds) {
      const { container, unmount } = render(<VectorParticleSvg kind={kind} size={24} />);
      const svg = container.querySelector(`svg[data-particle-kind="${kind}"]`);
      expect(svg).toBeTruthy();
      expect(container.querySelector('[id]')).toBeNull();
      unmount();
    }
  });

  it('Phase 3 CritterRoomPanel & PackOpeningModal render bespoke vector particles for room magic and Rare+ reveals (and respect reduced motion)', () => {
    vi.useFakeTimers();

    // 1. CritterRoomPanel magic button spawns bespoke <svg data-particle-kind> particles instead of raw emoji text
    const player = createInitialPlayerState();
    const { unmount: unmountRoom } = render(
      <CritterRoomPanel
        player={player}
        onUpdateRoomTheme={vi.fn()}
        onPlaceRoomCritter={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByTestId('room-magic-btn'));
    const layer = screen.getByTestId('room-particle-layer');
    const svgs = layer.querySelectorAll('svg[data-particle-kind]');
    expect(svgs.length).toBeGreaterThanOrEqual(5);
    expect(layer.textContent?.trim()).toBe('');
    unmountRoom();

    // 2. PackOpeningModal renders CelebrationBurstLayer for Rare and Chroma, omits for Common and reduced motion
    const commonItem = COLLECTIBLES.find((c) => c.rarity === 'common')!;
    const rareItem = COLLECTIBLES.find((c) => c.rarity === 'rare')!;
    const chromaItem = COLLECTIBLES.find((c) => c.rarity === 'chroma')!;

    const { container, rerender, unmount: unmountModal } = render(
      <PackOpeningModal
        pull={{ packId: commonItem.packId, collectible: commonItem, isNew: true, newCount: 1 }}
        tokensRemaining={100}
        isEquipped={false}
        onClose={vi.fn()}
        onOpenAnother={vi.fn()}
        onEquip={vi.fn()}
        onSellDuplicate={vi.fn()}
      />,
    );
    act(() => {
      vi.advanceTimersByTime(700);
    });
    expect(container.querySelector('[data-burst-rarity]')).toBeNull();

    rerender(
      <PackOpeningModal
        pull={{ packId: rareItem.packId, collectible: rareItem, isNew: true, newCount: 1 }}
        tokensRemaining={100}
        isEquipped={false}
        onClose={vi.fn()}
        onOpenAnother={vi.fn()}
        onEquip={vi.fn()}
        onSellDuplicate={vi.fn()}
      />,
    );
    act(() => {
      vi.advanceTimersByTime(700);
    });
    const rareBurst = container.querySelector('[data-burst-rarity="rare"]');
    expect(rareBurst).toBeTruthy();
    expect(rareBurst?.querySelectorAll('svg[data-particle-kind]').length).toBe(6);

    rerender(
      <PackOpeningModal
        pull={{ packId: chromaItem.packId, collectible: chromaItem, isNew: true, newCount: 1 }}
        tokensRemaining={100}
        isEquipped={false}
        onClose={vi.fn()}
        onOpenAnother={vi.fn()}
        onEquip={vi.fn()}
        onSellDuplicate={vi.fn()}
      />,
    );
    act(() => {
      vi.advanceTimersByTime(900);
    });
    const chromaBurst = container.querySelector('[data-burst-rarity="chroma"]');
    expect(chromaBurst).toBeTruthy();
    expect(chromaBurst?.querySelectorAll('svg[data-particle-kind]').length).toBe(10);
    unmountModal();

    // Reduced motion immediately reveals Chroma card (no shake/tear delay) AND suppresses radial burst
    const { container: reducedContainer } = render(
      <MotionConfig reducedMotion="always">
        <PackOpeningModal
          pull={{ packId: chromaItem.packId, collectible: chromaItem, isNew: true, newCount: 1 }}
          tokensRemaining={100}
          isEquipped={false}
          onClose={vi.fn()}
          onOpenAnother={vi.fn()}
          onEquip={vi.fn()}
          onSellDuplicate={vi.fn()}
        />
      </MotionConfig>,
    );
    expect(reducedContainer.querySelector('[data-testid="pack-hero-card-frame"]')).toBeTruthy();
    expect(reducedContainer.querySelector('[data-burst-rarity]')).toBeNull();
  });

  it('Storybook Harmony: renders all 16 watercolor room decor WebPs, day/night acrylic standee ambientMood, and all 8 watercolor pack textures with isolated SVG IDs', () => {
    // 1. All 16 ROOM_DECOR_ITEMS render transparent watercolor WebP <image> nodes cleanly
    const allDecorIds = ROOM_DECOR_ITEMS.map((d) => d.id);
    expect(allDecorIds.length).toBeGreaterThanOrEqual(16);
    const { container: roomDay, rerender: rerenderRoom, unmount: unmountRoom } = render(
      <CritterRoomBackdrop themeId="strawberry-cafe" decorIds={allDecorIds} cozyLights={false} />,
    );
    for (const id of allDecorIds) {
      const prop = roomDay.querySelector(`[data-decor-prop="${id}"]`);
      expect(prop).toBeTruthy();
      const img = prop?.querySelector('image');
      expect(img?.getAttribute('href')).toBe(getRoomDecorImageUrl(id));
    }
    // Switching to cozyLights=true updates night lighting without dropping any decor props
    rerenderRoom(
      <CritterRoomBackdrop themeId="strawberry-cafe" decorIds={allDecorIds} cozyLights={true} />,
    );
    expect(roomDay.querySelectorAll('[data-decor-prop]').length).toBe(allDecorIds.length);
    unmountRoom();

    // 2. CollectibleArt variant='figurine' propagates ambientMood ('day' vs 'night')
    const sampleCid = COLLECTIBLES[0].id;
    const { container: standeeWrap, rerender: rerenderStandee, unmount: unmountStandee } = render(
      <CollectibleArt id={sampleCid} size={62} variant="figurine" ambientMood="day" />,
    );
    expect(standeeWrap.querySelector('[data-variant="figurine"]')?.getAttribute('data-ambient-mood')).toBe('day');
    rerenderStandee(
      <CollectibleArt id={sampleCid} size={62} variant="figurine" ambientMood="night" />,
    );
    expect(standeeWrap.querySelector('[data-variant="figurine"]')?.getAttribute('data-ambient-mood')).toBe('night');
    unmountStandee();

    // 3. Every PackCategory maps to a watercolor WebP texture & dual PackEnvelopeArt instances isolate all SVG IDs
    for (const cat of VALID_PACK_TEXTURE_CATEGORIES) {
      const samplePack = MYSTERY_PACKS.find((p) => p.category === cat);
      expect(samplePack).toBeTruthy();
      const { container: packWrap, unmount: unmountPack } = render(
        <PackEnvelopeArt packId={samplePack!.id} size={116} />,
      );
      expect(packWrap.querySelector(`[data-pack-texture="${cat}"]`)).toBeTruthy();
      const texImg = packWrap.querySelector('image');
      expect(texImg?.getAttribute('href')).toBe(getPackCoverUrl(samplePack!.id, cat));
      unmountPack();
    }

    // Concurrent dual-instance ID uniqueness across 2 watercolor PackEnvelopeArt pouches
    const { container: dualWrap } = render(
      <div>
        <PackEnvelopeArt packId="critter" size={116} />
        <PackEnvelopeArt packId="boba" size={116} />
      </div>,
    );
    const ids = Array.from(dualWrap.querySelectorAll('[id]')).map((el) => el.getAttribute('id'));
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
