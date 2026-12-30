// @vitest-environment happy-dom
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MotionConfig, MotionGlobalConfig } from 'motion/react';
import { ambientSoundBox } from '../../src/core/ambientSound';
import { audioService } from '../../src/core/audio';
import { petCritter } from '../../src/core/critterCare';
import { claimDailyCritterQuestReward, getDailyCritterQuest } from '../../src/core/critterDailyQuest';
import { getLocalDateKey } from '../../src/core/date';
import { createInitialPlayerState, placeCritterInRoomSlot } from '../../src/core/economy';
import { BOUTIQUE_SHOP_DECOR_ITEMS } from '../../src/core/roomCatalog';
import {
  applyRoomLayoutPreset,
  buyRoomDecorItem,
  deleteRoomLayoutPreset,
  saveRoomLayoutPreset,
} from '../../src/core/roomShop';
import type { PlayerState } from '../../src/core/types';
import { CritterRoomPanel } from '../../src/ui/components/CritterRoomPanel';

let prevSkipAnimations: boolean | undefined;

beforeAll(() => {
  prevSkipAnimations = MotionGlobalConfig.skipAnimations;
  MotionGlobalConfig.skipAnimations = true;
});

afterEach(() => {
  ambientSoundBox.stop();
  audioService.setMuted(false);
  cleanup();
});

afterAll(() => {
  MotionGlobalConfig.skipAnimations = prevSkipAnimations;
});

describe('Wave E5 — Critter Room 5.0 UI (Boutique Shop, Presets, Daily Quest, Sound Box & Postcard)', () => {
  it('switches to Boutique Workshop tab, purchases a watercolor prop with Tokens, and renders layout presets & Daily Quest banner', () => {
    const todayKey = getLocalDateKey();
    let player: PlayerState = {
      ...createInitialPlayerState('Mia'),
      tokens: 200,
      starDust: 30,
      vault: { 'critter-sprout-bunny': 1 },
    };
    player = placeCritterInRoomSlot(player, 0, 'critter-sprout-bunny');

    // Fulfill today's daily critter quest regardless of which of the 3 deterministic kinds today picks
    const todayQuest = getDailyCritterQuest(player, todayKey);
    if (todayQuest.kind === 'care_buddy') {
      player = petCritter(player, 'critter-sprout-bunny', todayKey).state;
    } else if (todayQuest.kind === 'quest_run') {
      player = {
        ...player,
        dailyQuest: { dateKey: todayKey, completedSubjects: ['english'], rewardClaimed: false },
      };
    } else {
      player = {
        ...player,
        roomDailyActivity: {
          dateKey: todayKey,
          treatsUsed: 0,
          tokensEarned: 5,
          quizzesCorrect: 1,
          quizXpEarned: 3,
        },
      };
    }

    const onBuy = vi.fn((decorId, currency) => {
      const res = buyRoomDecorItem(player, decorId, currency);
      if (res.ok) player = res.state;
      return res;
    });
    const onSavePreset = vi.fn((name) => {
      const res = saveRoomLayoutPreset(player, name, 12345);
      if (res.ok) player = res.state;
      return res;
    });
    const onApplyPreset = vi.fn((themeId, presetId) => {
      const res = applyRoomLayoutPreset(player, themeId, presetId);
      if (res.ok) player = res.state;
      return res.ok;
    });
    const onDeletePreset = vi.fn((themeId, presetId) => {
      player = deleteRoomLayoutPreset(player, themeId, presetId);
    });
    const onClaimQuest = vi.fn(() => {
      const res = claimDailyCritterQuestReward(player, todayKey);
      if (res.ok) player = res.state;
      return res;
    });

    const renderPanel = (state: PlayerState) => (
      <MotionConfig reducedMotion="always">
        <CritterRoomPanel
          player={state}
          onUpdateRoomTheme={vi.fn()}
          onPlaceRoomCritter={vi.fn()}
          onToggleRoomDecor={vi.fn()}
          onBuyRoomDecor={onBuy}
          onSaveRoomPreset={onSavePreset}
          onApplyRoomPreset={onApplyPreset}
          onDeleteRoomPreset={onDeletePreset}
          onClaimDailyCritterQuest={onClaimQuest}
        />
      </MotionConfig>
    );

    const { rerender } = render(renderPanel(player));

    // 1. Daily Critter Quest Banner is ready -> claim awards Star Dust & XP
    expect(screen.getByTestId('room-daily-critter-quest')).toBeTruthy();
    fireEvent.click(screen.getByTestId('room-daily-quest-claim-btn'));
    expect(onClaimQuest).toHaveBeenCalledTimes(1);
    rerender(renderPanel(player));
    expect(screen.getByTestId('room-daily-quest-claimed')).toBeTruthy();

    // 2. Boutique Furniture Workshop tab displays all 12 watercolor props & buys first prop with Tokens
    fireEvent.click(screen.getByTestId('room-decor-tab-boutique'));
    expect(screen.getByTestId('room-boutique-shop-grid')).toBeTruthy();
    const firstBoutique = BOUTIQUE_SHOP_DECOR_ITEMS[0];
    fireEvent.click(screen.getByTestId(`buy-decor-tokens-${firstBoutique.id}`));
    expect(onBuy).toHaveBeenCalledWith(firstBoutique.id, 'tokens');
    rerender(renderPanel(player));
    expect(player.unlockedRoomDecorIds).toContain(firstBoutique.id);

    // 3. Layout Presets panel opens, saves a named preset, applies it, and deletes it
    fireEvent.click(screen.getByTestId('room-presets-toggle'));
    expect(screen.getByTestId('room-presets-panel')).toBeTruthy();
    fireEvent.change(screen.getByTestId('room-preset-name-input'), {
      target: { value: '星星咖啡廳' },
    });
    fireEvent.click(screen.getByTestId('room-preset-save-btn'));
    expect(onSavePreset).toHaveBeenCalledWith('星星咖啡廳');
    rerender(renderPanel(player));

    const savedPreset = player.roomPresets?.['strawberry-cafe']?.[0];
    expect(savedPreset).toBeDefined();
    fireEvent.click(screen.getByTestId(`room-preset-apply-${savedPreset!.id}`));
    expect(onApplyPreset).toHaveBeenCalledWith('strawberry-cafe', savedPreset!.id);
    fireEvent.click(screen.getByTestId(`room-preset-delete-${savedPreset!.id}`));
    expect(onDeletePreset).toHaveBeenCalledWith('strawberry-cafe', savedPreset!.id);

    // 4. Ambient Sound Box button & Postcard Export button are mounted and interactive
    expect(screen.getByTestId('room-ambient-sound-btn')).toBeTruthy();
    expect(screen.getByTestId('room-postcard-export-btn')).toBeTruthy();
    audioService.setMuted(true);
    fireEvent.click(screen.getByTestId('room-ambient-sound-btn'));
    expect(ambientSoundBox.getMode()).toBe('off');
  });
});
