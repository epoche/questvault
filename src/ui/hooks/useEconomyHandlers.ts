import { useCallback, useRef, useState } from 'react';
import { claimAchievementReward } from '../../core/achievements';
import { applyAdventureMakeupStamp, claimAdventureMilestone } from '../../core/adventureMap';
import { audioService } from '../../core/audio';
import {
  feedCritterTreat,
  petCritter,
  recordCritterPopQuizResult,
  setRoomCozyLights,
  type RoomTreatItem,
} from '../../core/critterCare';
import {
  claimDailyCritterQuestReward,
  type ClaimDailyCritterQuestResult,
} from '../../core/critterDailyQuest';
import { getLocalDateKey } from '../../core/date';
import {
  applyRoomLayoutPreset,
  buyRoomDecorItem,
  deleteRoomLayoutPreset,
  saveRoomLayoutPreset,
  type BuyRoomDecorResult,
  type RoomShopCurrency,
  type SaveRoomPresetResult,
} from '../../core/roomShop';
import {
  claimDailyTriSubjectReward,
  claimPackCompletionReward,
  craftShinyCollectible,
  equipCollectibleAvatar,
  fuseFiveDuplicatesUp,
  meltDuplicateForStarDust,
  openMysteryPack,
  openMysteryPackMulti,
  PACK_MULTI_OPEN_COUNT,
  placeCritterInRoomSlot,
  sellDuplicateCollectible,
  setPinnedWishlistPack,
  toggleCritterRoomDecor,
  toggleFavoriteCollectible,
  updateCritterRoomTheme,
  wishUnlockWithStarDust,
} from '../../core/economy';
import { getPackById } from '../../core/packs';
import type {
  Collectible,
  CritterRoomThemeId,
  PackId,
  PlayerState,
  Rarity,
} from '../../core/types';
import type { PendingPackOpenRequest } from '../components/ConfirmOpenPackModal';
import type { MultiPackPullViewData, PackPullViewData } from '../components/PackOpeningModal';

export interface UseEconomyHandlersArgs {
  playerRef: React.MutableRefObject<PlayerState>;
  commitPlayer: (updater: (prev: PlayerState) => PlayerState) => PlayerState;
}

export function useEconomyHandlers({ playerRef, commitPlayer }: UseEconomyHandlersArgs) {
  const [activePull, setActivePull] = useState<PackPullViewData | null>(null);
  const [activeMultiPull, setActiveMultiPull] = useState<MultiPackPullViewData | null>(null);
  const [pendingPackOpen, setPendingPackOpen] = useState<PendingPackOpenRequest | null>(null);
  const pendingPackOpenRef = useRef<PendingPackOpenRequest | null>(null);

  const setPendingPackOpenSynced = useCallback((next: PendingPackOpenRequest | null) => {
    pendingPackOpenRef.current = next;
    setPendingPackOpen(next);
  }, []);

  const closePackModals = useCallback(() => {
    setPendingPackOpenSynced(null);
    setActivePull(null);
    setActiveMultiPull(null);
  }, [setPendingPackOpenSynced]);

  const executeOpenPack = useCallback(
    (packId: PackId) => {
      const result = openMysteryPack(playerRef.current, packId);
      if (!result.ok) return;
      commitPlayer(() => result.state);
      setActiveMultiPull(null);
      setActivePull({
        packId,
        collectible: result.collectible,
        isNew: result.isNew,
        newCount: result.newCount,
        pityTriggered: result.pityTriggered,
        packJustCompleted: result.packJustCompleted,
      });
    },
    [commitPlayer, playerRef],
  );

  const executeOpenPackMulti = useCallback(
    (packId: PackId) => {
      const result = openMysteryPackMulti(playerRef.current, packId);
      if (!result.ok) return;
      commitPlayer(() => result.state);
      setActivePull(null);
      setActiveMultiPull({
        packId: result.packId,
        pulls: result.pulls,
        packJustCompleted: result.packJustCompleted,
      });
    },
    [commitPlayer, playerRef],
  );

  const requestOpenPack = useCallback(
    (packId: PackId) => {
      const pack = getPackById(packId);
      if (!pack || playerRef.current.tokens < pack.cost) return;
      audioService.stopSpeech();
      setPendingPackOpenSynced({ packId, count: 1 });
    },
    [playerRef, setPendingPackOpenSynced],
  );

  const requestOpenPackMulti = useCallback(
    (packId: PackId) => {
      const pack = getPackById(packId);
      if (!pack || playerRef.current.tokens < pack.cost * PACK_MULTI_OPEN_COUNT) return;
      audioService.stopSpeech();
      setPendingPackOpenSynced({ packId, count: PACK_MULTI_OPEN_COUNT });
    },
    [playerRef, setPendingPackOpenSynced],
  );

  const handleConfirmOpenPack = useCallback(
    (req: PendingPackOpenRequest) => {
      if (pendingPackOpenRef.current !== req) return;
      setPendingPackOpenSynced(null);
      if (req.count > 1) {
        executeOpenPackMulti(req.packId);
      } else {
        executeOpenPack(req.packId);
      }
    },
    [executeOpenPack, executeOpenPackMulti, setPendingPackOpenSynced],
  );

  const handleClaimPackCompletion = useCallback(
    (packId: PackId): { tokensAwarded: number; starDustAwarded: number } | null => {
      const res = claimPackCompletionReward(playerRef.current, packId);
      if (!res.ok) return null;
      commitPlayer(() => res.state);
      audioService.playChest();
      return { tokensAwarded: res.tokensAwarded, starDustAwarded: res.starDustAwarded };
    },
    [commitPlayer, playerRef],
  );

  const handleEquipAvatar = useCallback(
    (collectibleId: string) => {
      commitPlayer((prev) => equipCollectibleAvatar(prev, collectibleId));
      audioService.playToken();
    },
    [commitPlayer],
  );

  const handleSellDuplicate = useCallback(
    (collectibleId: string) => {
      const res = sellDuplicateCollectible(playerRef.current, collectibleId);
      if (!res.ok) return;
      commitPlayer(() => res.state);
      audioService.playToken();
    },
    [commitPlayer, playerRef],
  );

  const handleCraftShiny = useCallback(
    (collectibleId: string) => {
      const res = craftShinyCollectible(playerRef.current, collectibleId);
      if (!res.ok) return;
      commitPlayer(() => res.state);
      audioService.playChest();
    },
    [commitPlayer, playerRef],
  );

  const handleMeltForStarDust = useCallback(
    (collectibleId: string) => {
      const res = meltDuplicateForStarDust(playerRef.current, collectibleId);
      if (!res.ok) return;
      commitPlayer(() => res.state);
      audioService.playToken();
    },
    [commitPlayer, playerRef],
  );

  const handleMeltAllDupes = useCallback(
    (collectibleIds: string[]) => {
      let meltedAny = false;
      commitPlayer((prev) => {
        let cur = prev;
        for (const id of collectibleIds) {
          const res = meltDuplicateForStarDust(cur, id);
          if (res.ok) {
            cur = res.state;
            meltedAny = true;
          }
        }
        return cur;
      });
      if (meltedAny) audioService.playToken();
    },
    [commitPlayer],
  );

  const handleWishUnlock = useCallback(
    (collectibleId: string): boolean => {
      const res = wishUnlockWithStarDust(playerRef.current, collectibleId);
      if (!res.ok) return false;
      commitPlayer(() => res.state);
      audioService.playPackReveal(res.collectible.rarity);
      return true;
    },
    [commitPlayer, playerRef],
  );

  const handleFuseFiveUp = useCallback(
    (sourceRarity: Rarity): { awarded: Collectible; isNew: boolean } | null => {
      const res = fuseFiveDuplicatesUp(playerRef.current, sourceRarity);
      if (!res.ok) return null;
      commitPlayer(() => res.state);
      audioService.playPackReveal(res.awarded.rarity);
      return { awarded: res.awarded, isNew: res.isNew };
    },
    [commitPlayer, playerRef],
  );

  const handleToggleFavorite = useCallback(
    (collectibleId: string) => {
      const res = toggleFavoriteCollectible(playerRef.current, collectibleId);
      if (!res.ok) return;
      commitPlayer(() => res.state);
      audioService.playToken();
    },
    [commitPlayer, playerRef],
  );

  const handleToggleWishlistPack = useCallback(
    (packId: PackId) => {
      commitPlayer((prev) =>
        setPinnedWishlistPack(prev, prev.pinnedWishlistPackId === packId ? undefined : packId),
      );
      audioService.playToken();
    },
    [commitPlayer],
  );

  const handleClearWishlistPack = useCallback(() => {
    commitPlayer((prev) => setPinnedWishlistPack(prev, undefined));
    audioService.playToken();
  }, [commitPlayer]);

  const handleClaimDailyQuest = useCallback(() => {
    const res = claimDailyTriSubjectReward(playerRef.current, getLocalDateKey());
    if (!res.ok) return;
    commitPlayer(() => res.state);
    audioService.playChest();
  }, [commitPlayer, playerRef]);

  const handleUpdateRoomTheme = useCallback(
    (themeId: CritterRoomThemeId) => {
      commitPlayer((prev) => updateCritterRoomTheme(prev, themeId));
    },
    [commitPlayer],
  );

  const handlePlaceRoomCritter = useCallback(
    (slotIndex: number, collectibleId: string | null) => {
      commitPlayer((prev) => placeCritterInRoomSlot(prev, slotIndex, collectibleId));
    },
    [commitPlayer],
  );

  const handleToggleRoomDecor = useCallback(
    (decorId: string) => {
      commitPlayer((prev) => toggleCritterRoomDecor(prev, decorId));
    },
    [commitPlayer],
  );

  const handleToggleCozyLights = useCallback(() => {
    commitPlayer((prev) => setRoomCozyLights(prev, !prev.roomCozyLights));
  }, [commitPlayer]);

  const handlePetCritter = useCallback(
    (collectibleId: string) => {
      const res = petCritter(playerRef.current, collectibleId, getLocalDateKey());
      if (res.ok) commitPlayer(() => res.state);
      return res;
    },
    [commitPlayer, playerRef],
  );

  const handleFeedCritterTreat = useCallback(
    (collectibleId: string, treatId: RoomTreatItem['id']) => {
      const res = feedCritterTreat(playerRef.current, collectibleId, treatId, getLocalDateKey());
      if (res.ok) commitPlayer(() => res.state);
      return res;
    },
    [commitPlayer, playerRef],
  );

  const handleAnswerRoomPopQuiz = useCallback(
    (collectibleId: string, isCorrect: boolean) => {
      const res = recordCritterPopQuizResult(
        playerRef.current,
        collectibleId,
        isCorrect,
        getLocalDateKey(),
      );
      if (res.ok) commitPlayer(() => res.state);
      return res;
    },
    [commitPlayer, playerRef],
  );

  const handleClaimAdventureMilestone = useCallback(
    (days: 3 | 5 | 7) => {
      const res = claimAdventureMilestone(playerRef.current, days, getLocalDateKey());
      if (res.tokensAwarded <= 0) {
        return { tokensAwarded: 0, unlockedDecorId: null };
      }
      commitPlayer(() => res.state);
      audioService.playChest();
      return { tokensAwarded: res.tokensAwarded, unlockedDecorId: res.unlockedDecorId };
    },
    [commitPlayer, playerRef],
  );

  const handleApplyAdventureMakeup = useCallback(
    (targetDateKey: string) => {
      const res = applyAdventureMakeupStamp(playerRef.current, targetDateKey, getLocalDateKey());
      if (!res.applied) return false;
      commitPlayer(() => res.state);
      audioService.playToken();
      return true;
    },
    [commitPlayer, playerRef],
  );

  const handleClaimAchievement = useCallback(
    (achievementId: string): boolean => {
      const res = claimAchievementReward(playerRef.current, achievementId);
      if (!res.ok) return false;
      commitPlayer(() => res.state);
      audioService.playChest();
      return true;
    },
    [commitPlayer, playerRef],
  );

  const handleBuyRoomDecor = useCallback(
    (decorId: string, currency: RoomShopCurrency): BuyRoomDecorResult => {
      const res = buyRoomDecorItem(playerRef.current, decorId, currency);
      if (res.ok) {
        commitPlayer(() => res.state);
        audioService.playChest();
      }
      return res;
    },
    [commitPlayer, playerRef],
  );

  const handleSaveRoomPreset = useCallback(
    (name: string): SaveRoomPresetResult => {
      const res = saveRoomLayoutPreset(playerRef.current, name);
      if (res.ok) {
        commitPlayer(() => res.state);
        audioService.playToken();
      }
      return res;
    },
    [commitPlayer, playerRef],
  );

  const handleApplyRoomPreset = useCallback(
    (themeId: CritterRoomThemeId, presetId: string): boolean => {
      const res = applyRoomLayoutPreset(playerRef.current, themeId, presetId);
      if (!res.ok) return false;
      commitPlayer(() => res.state);
      audioService.playChest();
      return true;
    },
    [commitPlayer, playerRef],
  );

  const handleDeleteRoomPreset = useCallback(
    (themeId: CritterRoomThemeId, presetId: string) => {
      commitPlayer((prev) => deleteRoomLayoutPreset(prev, themeId, presetId));
      audioService.playToken();
    },
    [commitPlayer],
  );

  const handleClaimDailyCritterQuest = useCallback((): ClaimDailyCritterQuestResult => {
    const res = claimDailyCritterQuestReward(playerRef.current, getLocalDateKey());
    if (res.ok) {
      commitPlayer(() => res.state);
      audioService.playChest();
    }
    return res;
  }, [commitPlayer, playerRef]);

  return {
    activePull,
    activeMultiPull,
    pendingPackOpen,
    setPendingPackOpenSynced,
    closePackModals,
    requestOpenPack,
    requestOpenPackMulti,
    handleConfirmOpenPack,
    handleClaimPackCompletion,
    handleEquipAvatar,
    handleSellDuplicate,
    handleCraftShiny,
    handleMeltForStarDust,
    handleMeltAllDupes,
    handleWishUnlock,
    handleFuseFiveUp,
    handleToggleFavorite,
    handleToggleWishlistPack,
    handleClearWishlistPack,
    handleClaimDailyQuest,
    handleUpdateRoomTheme,
    handlePlaceRoomCritter,
    handleToggleRoomDecor,
    handleToggleCozyLights,
    handlePetCritter,
    handleFeedCritterTreat,
    handleAnswerRoomPopQuiz,
    handleBuyRoomDecor,
    handleSaveRoomPreset,
    handleApplyRoomPreset,
    handleDeleteRoomPreset,
    handleClaimDailyCritterQuest,
    handleClaimAdventureMilestone,
    handleApplyAdventureMakeup,
    handleClaimAchievement,
  };
}
