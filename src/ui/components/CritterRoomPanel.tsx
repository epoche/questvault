import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Camera,
  Check,
  CheckCircle2,
  Coins,
  Cookie,
  Crown,
  Gift,
  Heart,
  HelpCircle,
  Home,
  LayoutGrid,
  Lock,
  Moon,
  Music,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Sun,
  Trash2,
  Volume2,
  Wand2,
  X,
  XCircle,
} from 'lucide-react';
import {
  AMBIENT_SOUND_MODES,
  ambientSoundBox,
  type AmbientSoundMode,
} from '../../core/ambientSound';
import { audioService } from '../../core/audio';
import {
  getCritterFriendshipBattleBonus,
  getDailyRoomStatus,
  getFriendshipProgress,
  LV5_EXCLUSIVE_CHEER_LINES,
  ROOM_TREATS,
  type CritterCareResult,
  type RoomTreatItem,
} from '../../core/critterCare';
import {
  getDailyCritterQuest,
  type ClaimDailyCritterQuestResult,
} from '../../core/critterDailyQuest';
import { buildCritterPopQuiz, type CritterPopQuiz } from '../../core/critterPopQuiz';
import { getLocalDateKey } from '../../core/date';
import {
  CRITTER_ROOM_MAX_DECOR,
  CRITTER_ROOM_SLOT_COUNT,
  getCritterRoomAssignments,
  getCritterRoomLayoutForTheme,
} from '../../core/economy';
import {
  COLLECTIBLES,
  getCollectibleById,
  RARITY_CONFIGS,
  RARITY_ORDER,
} from '../../core/packs';
import { BOUTIQUE_SHOP_DECOR_IDS, BOUTIQUE_SHOP_DECOR_ITEMS } from '../../core/roomCatalog';
import {
  MAX_ROOM_PRESETS_PER_THEME,
  type BuyRoomDecorResult,
  type RoomShopCurrency,
  type SaveRoomPresetResult,
} from '../../core/roomShop';
import type { CritterRoomThemeId, PlayerState, Rarity } from '../../core/types';
import { CollectibleArt } from '../artwork/CollectibleArt';
import {
  CRITTER_ROOM_THEMES,
  CritterRoomBackdrop,
  getRoomDecorImageUrl,
  getRoomSlotPositions,
  getRoomWindowHotspot,
  ROOM_DECOR_ITEMS,
  ROOM_MAGIC_TOYS,
} from '../artwork/CritterRoomArt';
import { resolveVectorParticle, VectorParticleSvg } from '../artwork/SparkleParticles';
import { useDialogA11y } from '../hooks/useDialogA11y';
import { useChildLabels } from '../i18n/ChildLangContext';
import { RubyWord } from './RubyWord';

interface CritterRoomPanelProps {
  player: PlayerState;
  showZhuyin?: boolean;
  onToggleZhuyin?: () => void;
  onUpdateRoomTheme: (themeId: CritterRoomThemeId) => void;
  onPlaceRoomCritter: (slotIndex: number, collectibleId: string | null) => void;
  onToggleRoomDecor?: (decorId: string) => void;
  onToggleCozyLights?: () => void;
  onPetCritter?: (collectibleId: string) => CritterCareResult | null;
  onFeedCritterTreat?: (
    collectibleId: string,
    treatId: RoomTreatItem['id'],
  ) => CritterCareResult | null;
  onAnswerRoomPopQuiz?: (
    collectibleId: string,
    isCorrect: boolean,
  ) => CritterCareResult | null;
  onBuyRoomDecor?: (decorId: string, currency: RoomShopCurrency) => BuyRoomDecorResult;
  onSaveRoomPreset?: (name: string) => SaveRoomPresetResult;
  onApplyRoomPreset?: (themeId: CritterRoomThemeId, presetId: string) => boolean;
  onDeleteRoomPreset?: (themeId: CritterRoomThemeId, presetId: string) => void;
  onClaimDailyCritterQuest?: () => ClaimDailyCritterQuestResult;
}

interface StageParticle {
  id: number;
  emoji: string;
  leftPct: number;
  topPct: number;
  delayMs: number;
}

const CHEER_LINES = [
  'Yay! Ready for a Quest! 一起去冒險吧！',
  'Boba break time! 珍珠奶茶補充能量！',
  'You are a superstar! 你今天超棒的！',
  'Let’s collect more Shiny buddies! 收集更多閃卡吧！',
  'High-five! 擊掌加油，答題一定全對！',
  'Cozy room! 我最喜歡這個祕密基地了！',
];

const PARTY_EMOJIS = ['🎵', '🎶', '✨', '🎉', '💖', '⭐'];
const PICKER_RARITY_RANK: Record<Rarity, number> = {
  common: 0,
  uncommon: 1,
  rare: 2,
  epic: 3,
  legendary: 4,
  chroma: 5,
};
const PICKER_INDEX_BY_ID = new Map<string, number>(
  COLLECTIBLES.map((item, idx) => [item.id, idx]),
);

export const CritterRoomPanel: React.FC<CritterRoomPanelProps> = ({
  player,
  showZhuyin = false,
  onToggleZhuyin,
  onUpdateRoomTheme,
  onPlaceRoomCritter,
  onToggleRoomDecor,
  onToggleCozyLights,
  onPetCritter,
  onFeedCritterTreat,
  onAnswerRoomPopQuiz,
  onBuyRoomDecor,
  onSaveRoomPreset,
  onApplyRoomPreset,
  onDeleteRoomPreset,
  onClaimDailyCritterQuest,
}) => {
  const { isZh, t } = useChildLabels(player.childUiLanguage);
  const activeThemeId: CritterRoomThemeId = player.critterRoom?.themeId ?? 'strawberry-cafe';
  const activeTheme =
    CRITTER_ROOM_THEMES.find((t) => t.id === activeThemeId) ?? CRITTER_ROOM_THEMES[0];
  const activeLayout = useMemo(
    () => getCritterRoomLayoutForTheme(player.critterRoom, activeTheme.id),
    [player.critterRoom, activeTheme.id],
  );
  const activeSlots = activeLayout.slots;
  const activeDecorIds = activeLayout.decorIds ?? [];
  const activeMagicToy = ROOM_MAGIC_TOYS[activeTheme.id];
  const activeRoomSlots = useMemo(
    () => getRoomSlotPositions(activeTheme.id),
    [activeTheme.id],
  );
  const activeWindowHotspot = useMemo(
    () => getRoomWindowHotspot(activeTheme.id),
    [activeTheme.id],
  );

  const themeById = useMemo(
    () => new Map(CRITTER_ROOM_THEMES.map((t) => [t.id, t])),
    [],
  );
  const roomAssignments = useMemo(
    () => getCritterRoomAssignments(player.critterRoom),
    [player.critterRoom],
  );

  const roomOccupancyByTheme = useMemo(() => {
    const map = {} as Record<CritterRoomThemeId, { placed: number; decor: number }>;
    for (const theme of CRITTER_ROOM_THEMES) {
      const layout = getCritterRoomLayoutForTheme(player.critterRoom, theme.id);
      map[theme.id] = {
        placed: layout.slots.filter(Boolean).length,
        decor: layout.decorIds?.length ?? 0,
      };
    }
    return map;
  }, [player.critterRoom]);

  const unlockedRewardSet = useMemo(
    () => new Set(player.unlockedRoomDecorIds ?? []),
    [player.unlockedRoomDecorIds],
  );
  const todayKey = getLocalDateKey();
  const dailyStatus = useMemo(() => getDailyRoomStatus(player, todayKey), [player, todayKey]);
  const dailyCritterQuest = useMemo(
    () => getDailyCritterQuest(player, todayKey),
    [player, todayKey],
  );
  const activePresets = useMemo(
    () => player.roomPresets?.[activeTheme.id] ?? [],
    [player.roomPresets, activeTheme.id],
  );

  const [arrangeMode, setArrangeMode] = useState(false);
  const [pickingSlot, setPickingSlot] = useState<number | null>(null);
  const [pickerUnhousedOnly, setPickerUnhousedOnly] = useState(false);
  const [pickerRarities, setPickerRarities] = useState<Rarity[]>([]);
  const [pickerSearch, setPickerSearch] = useState('');
  const [selectedBuddy, setSelectedBuddy] = useState<{
    slotIndex: number;
    collectibleId: string;
    name: string;
    line: string;
    tick: number;
  } | null>(null);
  const [careNotice, setCareNotice] = useState<string | null>(null);
  const [roomNotice, setRoomNotice] = useState<string | null>(null);
  const [localCozyLights, setLocalCozyLights] = useState(Boolean(player.roomCozyLights));
  const cozyLights = onToggleCozyLights ? Boolean(player.roomCozyLights) : localCozyLights;
  const [partyMode, setPartyMode] = useState(false);
  const [burstParticles, setBurstParticles] = useState<StageParticle[]>([]);
  const [activeQuiz, setActiveQuiz] = useState<CritterPopQuiz | null>(null);
  const [quizSelected, setQuizSelected] = useState<number | null>(null);
  const [quizFeedback, setQuizFeedback] = useState<string | null>(null);
  const [localZhuyin, setLocalZhuyin] = useState(showZhuyin);
  // Wave E5 Room 5.0 UI state
  const [decorTab, setDecorTab] = useState<'owned' | 'boutique'>('owned');
  const [presetsOpen, setPresetsOpen] = useState(false);
  const [presetDraftName, setPresetDraftName] = useState('');
  const [ambientMode, setAmbientMode] = useState<AmbientSoundMode>(() => ambientSoundBox.getMode());
  const [exportingPostcard, setExportingPostcard] = useState(false);

  const pickerDialogRef = useDialogA11y<HTMLDivElement>({
    open: pickingSlot !== null,
    onClose: () => setPickingSlot(null),
  });

  const careLockRef = useRef(false);
  const quizLockRef = useRef(false);
  const shopLockRef = useRef(false);
  const questClaimLockRef = useRef(false);
  const postcardBusyRef = useRef(false);
  const mountedRef = useRef(true);
  const lockTimerRef = useRef<number | null>(null);
  const partyTimerRef = useRef<number | null>(null);
  const roomNoticeTimerRef = useRef<number | null>(null);
  const particleTimersRef = useRef<Set<number>>(new Set());
  const particleIdRef = useRef(1);
  const quizSeedRef = useRef(1);

  useEffect(() => {
    setLocalZhuyin(showZhuyin);
  }, [showZhuyin]);

  useEffect(() => {
    const unsub = ambientSoundBox.subscribeMode((mode) => {
      setAmbientMode(mode);
    });
    return () => {
      unsub();
      ambientSoundBox.stop();
    };
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    const particleTimers = particleTimersRef.current;
    return () => {
      mountedRef.current = false;
      if (lockTimerRef.current !== null) {
        window.clearTimeout(lockTimerRef.current);
        lockTimerRef.current = null;
      }
      if (partyTimerRef.current !== null) {
        window.clearTimeout(partyTimerRef.current);
        partyTimerRef.current = null;
      }
      if (roomNoticeTimerRef.current !== null) {
        window.clearTimeout(roomNoticeTimerRef.current);
        roomNoticeTimerRef.current = null;
      }
      particleTimers.forEach((timerId) => window.clearTimeout(timerId));
      particleTimers.clear();
      audioService.stopSpeech();
    };
  }, []);

  const ownedItems = useMemo(
    () => COLLECTIBLES.filter((c) => (player.vault[c.id] ?? 0) > 0),
    [player.vault],
  );

  const unhousedOwnedCount = useMemo(
    () => ownedItems.filter((item) => !roomAssignments.has(item.id)).length,
    [ownedItems, roomAssignments],
  );

  const togglePickerRarity = (rarity: Rarity) => {
    setPickerRarities((prev) =>
      prev.includes(rarity) ? prev.filter((r) => r !== rarity) : [...prev, rarity],
    );
  };

  const { pickerItems, pickerRarityCounts } = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    const preRarity = ownedItems.filter((item) => {
      if (pickerUnhousedOnly && roomAssignments.has(item.id)) return false;
      if (q) {
        const rarityLabel = RARITY_CONFIGS[item.rarity].label.toLowerCase();
        const zhName = item.lore?.zhName.toLowerCase() ?? '';
        const originTag = item.lore?.originTag.toLowerCase() ?? '';
        if (
          !item.name.toLowerCase().includes(q) &&
          !rarityLabel.includes(q) &&
          !zhName.includes(q) &&
          !originTag.includes(q)
        ) {
          return false;
        }
      }
      return true;
    });

    const counts: Record<Rarity, number> = {
      common: 0,
      uncommon: 0,
      rare: 0,
      epic: 0,
      legendary: 0,
      chroma: 0,
    };
    for (const item of preRarity) {
      counts[item.rarity] += 1;
    }

    const filtered =
      pickerRarities.length > 0
        ? preRarity.filter((item) => pickerRarities.includes(item.rarity))
        : preRarity;

    const getGroup = (id: string) => {
      const assign = roomAssignments.get(id);
      if (!assign) return 0; // Unhoused first
      if (assign.themeId === activeTheme.id) return 1; // Current room second
      return 2; // Living in another room third
    };

    const sorted = [...filtered].sort((a, b) => {
      const groupDiff = getGroup(a.id) - getGroup(b.id);
      if (groupDiff !== 0) return groupDiff;
      const rankDiff = PICKER_RARITY_RANK[b.rarity] - PICKER_RARITY_RANK[a.rarity];
      if (rankDiff !== 0) return rankDiff;
      const shinyDiff = (player.shinyVault?.[b.id] ? 1 : 0) - (player.shinyVault?.[a.id] ? 1 : 0);
      if (shinyDiff !== 0) return shinyDiff;
      return (PICKER_INDEX_BY_ID.get(a.id) ?? 0) - (PICKER_INDEX_BY_ID.get(b.id) ?? 0);
    });

    return { pickerItems: sorted, pickerRarityCounts: counts };
  }, [
    ownedItems,
    pickerUnhousedOnly,
    pickerSearch,
    pickerRarities,
    roomAssignments,
    activeTheme.id,
    player.shinyVault,
  ]);

  const placedCount = activeSlots.filter(Boolean).length;

  const showTimedRoomNotice = (message: string) => {
    setRoomNotice(message);
    if (roomNoticeTimerRef.current !== null) {
      window.clearTimeout(roomNoticeTimerRef.current);
    }
    roomNoticeTimerRef.current = window.setTimeout(() => {
      setRoomNotice(null);
      roomNoticeTimerRef.current = null;
    }, 4200);
  };

  const spawnStageParticles = (
    points: Array<{ emoji: string; leftPct: number; topPct: number; delayMs?: number }>,
  ) => {
    const created: StageParticle[] = points.map((pt) => {
      const nextId = particleIdRef.current;
      particleIdRef.current += 1;
      return {
        id: nextId,
        emoji: pt.emoji,
        leftPct: Math.max(8, Math.min(92, pt.leftPct)),
        topPct: Math.max(12, Math.min(86, pt.topPct)),
        delayMs: pt.delayMs ?? 0,
      };
    });
    const createdIds = new Set(created.map((p) => p.id));
    const maxDelayMs = created.reduce((max, p) => Math.max(max, p.delayMs), 0);
    setBurstParticles((prev) => [...prev, ...created].slice(-24));

    const timerId = window.setTimeout(() => {
      setBurstParticles((prev) => prev.filter((p) => !createdIds.has(p.id)));
      particleTimersRef.current.delete(timerId);
    }, 1450 + maxDelayMs);
    particleTimersRef.current.add(timerId);
  };

  const spawnSlotBurst = (slotIndex: number, emojis: string[]) => {
    const pos = activeRoomSlots[slotIndex];
    if (!pos) return;
    spawnStageParticles(
      emojis.map((emoji, idx) => ({
        emoji,
        leftPct: pos.leftPct + (idx - (emojis.length - 1) / 2) * 5.5,
        topPct: pos.topPct - 8 - (idx % 2) * 5,
        delayMs: idx * 70,
      })),
    );
  };

  const handleSwitchTheme = (themeId: CritterRoomThemeId) => {
    if (themeId !== activeTheme.id) {
      if (roomNoticeTimerRef.current !== null) {
        window.clearTimeout(roomNoticeTimerRef.current);
        roomNoticeTimerRef.current = null;
      }
      particleTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
      particleTimersRef.current.clear();
      audioService.stopSpeech();
      setPickingSlot(null);
      setPickerSearch('');
      setPickerRarities([]);
      setPickerUnhousedOnly(false);
      setSelectedBuddy(null);
      setActiveQuiz(null);
      setQuizSelected(null);
      setQuizFeedback(null);
      setCareNotice(null);
      setRoomNotice(null);
      setBurstParticles([]);
      quizLockRef.current = false;
    }
    onUpdateRoomTheme(themeId);
    audioService.playToken();
  };

  const handleToggleCozyLights = () => {
    const next = !cozyLights;
    if (onToggleCozyLights) {
      onToggleCozyLights();
    } else {
      setLocalCozyLights(next);
    }
    showTimedRoomNotice(
      next
        ? '🌙 夜燈模式開啟！小屋變得暖呼呼的好療癒～'
        : '☀️ 日間明亮模式！陽光灑進小屋囉！',
    );
    audioService.playToken();
  };

  const handleStartParty = () => {
    setPartyMode(true);
    if (partyTimerRef.current !== null) {
      window.clearTimeout(partyTimerRef.current);
    }
    partyTimerRef.current = window.setTimeout(() => {
      setPartyMode(false);
      partyTimerRef.current = null;
    }, 4500);

    const occupiedPositions = activeRoomSlots.filter((pos) => Boolean(activeSlots[pos.slotIndex]));
    if (occupiedPositions.length > 0) {
      spawnStageParticles(
        occupiedPositions.map((pos, idx) => ({
          emoji: PARTY_EMOJIS[idx % PARTY_EMOJIS.length],
          leftPct: pos.leftPct,
          topPct: pos.topPct - 11,
          delayMs: idx * 65,
        })),
      );
    } else {
      spawnStageParticles(
        PARTY_EMOJIS.map((emoji, idx) => ({
          emoji,
          leftPct: 22 + idx * 11,
          topPct: 40 + (idx % 2) * 14,
          delayMs: idx * 60,
        })),
      );
    }
    showTimedRoomNotice('🎉 派對開舞！小屋夥伴都跟著音樂開心搖擺起來啦！');
    audioService.playChest();
  };

  const handleTriggerMagicToy = () => {
    const toy = activeMagicToy;
    const wx = activeWindowHotspot.leftPct;
    const wy = activeWindowHotspot.topPct;
    const spots = [
      { leftPct: wx - 10, topPct: wy - 4 },
      { leftPct: wx, topPct: wy - 10 },
      { leftPct: wx + 10, topPct: wy - 4 },
      { leftPct: wx - 16, topPct: wy + 12 },
      { leftPct: wx - 4, topPct: wy + 10 },
      { leftPct: wx + 8, topPct: wy + 12 },
      { leftPct: Math.max(24, wx - 28), topPct: wy + 18 },
    ];
    spawnStageParticles(
      spots.map((spot, idx) => ({
        emoji: toy.particles[idx % toy.particles.length],
        leftPct: spot.leftPct,
        topPct: spot.topPct,
        delayMs: idx * 65,
      })),
    );
    showTimedRoomNotice(`${toy.emoji} ${toy.cheerLine}`);
    audioService.playCorrect(2);
  };

  const releaseCareLockSoon = () => {
    if (lockTimerRef.current !== null) window.clearTimeout(lockTimerRef.current);
    lockTimerRef.current = window.setTimeout(() => {
      careLockRef.current = false;
      lockTimerRef.current = null;
    }, 220);
  };

  const handleTapPlacedCritter = (slotIndex: number, collectibleId: string) => {
    const item = getCollectibleById(collectibleId);
    const nextTick = (selectedBuddy?.tick ?? 0) + 1;
    const buddyLvl = getFriendshipProgress(player.critterFriendship?.[collectibleId]?.xp ?? 0).level;
    const linePool = buddyLvl >= 5 ? LV5_EXCLUSIVE_CHEER_LINES : CHEER_LINES;
    const line = linePool[(slotIndex + nextTick) % linePool.length];
    setPickingSlot(null);
    setCareNotice(null);
    setActiveQuiz(null);
    setQuizSelected(null);
    setQuizFeedback(null);
    quizLockRef.current = false;
    setSelectedBuddy({
      slotIndex,
      collectibleId,
      name: item?.name ?? collectibleId,
      line,
      tick: nextTick,
    });
    spawnSlotBurst(slotIndex, buddyLvl >= 5 ? ['👑', '💖', '✨'] : ['💖', '✨']);
    audioService.playCorrect(1);
  };

  const handleSelectCritter = (collectibleId: string) => {
    if (pickingSlot === null) return;
    const targetSlot = pickingSlot;
    const prevAssign = roomAssignments.get(collectibleId);
    onPlaceRoomCritter(targetSlot, collectibleId);
    const item = getCollectibleById(collectibleId);
    const displayName = item?.name ?? collectibleId;

    let buddyLine = 'Home sweet home! 搬進這間小屋好開心！';
    if (prevAssign && prevAssign.themeId !== activeTheme.id) {
      const fromTheme = themeById.get(prevAssign.themeId);
      const fromLabel = fromTheme ? `${fromTheme.emoji} ${fromTheme.zhName}` : prevAssign.themeId;
      showTimedRoomNotice(
        `🚚 ${displayName} 已從「${fromLabel}」搬家來到「${activeTheme.emoji} ${activeTheme.zhName}」囉！`,
      );
      buddyLine = 'Moving day! 搬到新小屋好興奮！';
    } else if (prevAssign && prevAssign.themeId === activeTheme.id) {
      buddyLine = 'New spot! 換到這個新位子視野真好！';
    }

    setActiveQuiz(null);
    setQuizSelected(null);
    setQuizFeedback(null);
    setCareNotice(null);
    setSelectedBuddy({
      slotIndex: targetSlot,
      collectibleId,
      name: displayName,
      line: buddyLine,
      tick: (selectedBuddy?.tick ?? 0) + 1,
    });
    setPickingSlot(null);
    spawnSlotBurst(targetSlot, ['🎉', '✨', '💖']);
    audioService.playChest();
  };

  const handlePet = () => {
    if (!selectedBuddy || careLockRef.current || !onPetCritter) return;
    careLockRef.current = true;
    const res = onPetCritter(selectedBuddy.collectibleId);
    if (res && res.ok) {
      spawnSlotBurst(selectedBuddy.slotIndex, res.starDustAwarded ? ['👑', '✨', '💖'] : ['💖', '💛', '✨']);
      const dustText = res.starDustAwarded ? ` 👑 Lv.5 Soulmate Gift: +${res.starDustAwarded} Star Dust!` : '';
      if (res.leveledUp) {
        audioService.playChest();
        setCareNotice(
          `💖 Leveled up to Lv.${res.newLevel}!${res.tokensAwarded > 0 ? ` +${res.tokensAwarded} Bonus Tokens!` : ''}${dustText}`,
        );
      } else if (res.xpGained > 0) {
        if ((res.starDustAwarded ?? 0) > 0) audioService.playChest();
        else audioService.playCorrect(2);
        setCareNotice(`💛 Happy pets! Friendship +${res.xpGained} ♥${dustText}`);
      } else {
        if ((res.starDustAwarded ?? 0) > 0) audioService.playChest();
        else audioService.playToken();
        setCareNotice(
          `✨ ${selectedBuddy.name} purred with joy! Come back tomorrow for +1 ♥ pet XP — or share a Treat / Pop-Quiz now!${dustText}`,
        );
      }
    }
    releaseCareLockSoon();
  };

  const handleFeed = (treat: RoomTreatItem) => {
    if (!selectedBuddy || careLockRef.current || !onFeedCritterTreat) return;
    if (dailyStatus.treatsRemaining <= 0) return;
    careLockRef.current = true;
    const res = onFeedCritterTreat(selectedBuddy.collectibleId, treat.id);
    if (res && res.ok) {
      const burstEmojis = res.starDustAwarded
        ? ['👑', treat.emoji, '💖', '✨']
        : res.favoriteBonus
          ? ['💖', treat.emoji, '⭐', '✨']
          : [treat.emoji, '😋', '✨'];
      spawnSlotBurst(selectedBuddy.slotIndex, burstEmojis);
      const favText = res.favoriteBonus ? ' 💖 Favorite Treat!' : '';
      const dustText = res.starDustAwarded ? ` 👑 Lv.5 Gift: +${res.starDustAwarded} Star Dust!` : '';
      if (res.leveledUp) {
        audioService.playChest();
        setCareNotice(
          `${treat.emoji} Fed ${treat.name}!${favText} Friendship +${res.xpGained} ♥ → Lv.${res.newLevel}!${res.tokensAwarded > 0 ? ` +${res.tokensAwarded} Bonus Tokens!` : ''}${dustText}`,
        );
      } else {
        if ((res.starDustAwarded ?? 0) > 0 || res.favoriteBonus) audioService.playChest();
        else audioService.playCorrect(3);
        setCareNotice(
          `${treat.emoji} ${selectedBuddy.name} loved ${treat.name}!${favText} Friendship +${res.xpGained} ♥${dustText}`,
        );
      }
    }
    releaseCareLockSoon();
  };

  const startPopQuiz = () => {
    if (!selectedBuddy) return;
    quizSeedRef.current += 1;
    const q = buildCritterPopQuiz(
      player,
      Date.now() + quizSeedRef.current * 37,
      selectedBuddy.collectibleId,
    );
    quizLockRef.current = false;
    setActiveQuiz(q);
    setQuizSelected(null);
    setQuizFeedback(null);
    setCareNotice(null);
    audioService.playToken();
  };

  const handleAnswerPopQuiz = (choiceIdx: number) => {
    if (!selectedBuddy || !activeQuiz || quizLockRef.current) return;
    quizLockRef.current = true;
    setQuizSelected(choiceIdx);
    const isCorrect = choiceIdx === activeQuiz.correctIndex;
    const res = onAnswerRoomPopQuiz?.(selectedBuddy.collectibleId, isCorrect) ?? null;

    if (isCorrect) {
      spawnSlotBurst(selectedBuddy.slotIndex, res?.starDustAwarded ? ['👑', '🌟', '🎉'] : ['🌟', '🎉', '💖']);
      audioService.playCorrect(3);
      const xpText =
        res && res.xpGained > 0
          ? `Friendship +${res.xpGained} ♥`
          : `Daily Quiz XP cap (${dailyStatus.quizXpCap}) reached`;
      const tokenText =
        res && res.tokensAwarded > 0
          ? ` +${res.tokensAwarded} Tokens!`
          : ' (Daily 25-Token room quiz cap reached)';
      const lvlText = res?.leveledUp ? ` 🎉 Level Up → Lv.${res.newLevel}!` : '';
      const dustText = res?.starDustAwarded ? ` 👑 Lv.5 Gift: +${res.starDustAwarded} Star Dust!` : '';
      setQuizFeedback(`✅ Correct! ${xpText}${tokenText}${lvlText}${dustText} ${activeQuiz.tip}`);
    } else {
      audioService.playNudge();
      setQuizFeedback(`💡 Good try — remember: ${activeQuiz.tip}`);
    }
  };

  const handleCycleAmbientSound = () => {
    if (audioService.isMuted()) {
      showTimedRoomNotice(
        t('Unmute sound at the top bar to play cozy room music!', '請先取消頂欄靜音，就能開啟小屋暖音盒喔！'),
      );
      return;
    }
    const order: AmbientSoundMode[] = ['off', 'music-box', 'soft-rain', 'cafe-chords'];
    const nextMode = order[(order.indexOf(ambientMode) + 1) % order.length];
    const started = ambientSoundBox.start(nextMode);
    setAmbientMode(started);
    const meta = AMBIENT_SOUND_MODES.find((m) => m.id === started) ?? AMBIENT_SOUND_MODES[0];
    showTimedRoomNotice(
      started === 'off'
        ? t('🔇 Cozy Sound Box paused.', '🔇 小屋暖音盒已關閉。')
        : `${meta.emoji} ${isZh ? `正在播放：${meta.labelZh}` : `Playing: ${meta.labelEn}`}`,
    );
  };

  const handleExportPostcard = async () => {
    if (postcardBusyRef.current) return;
    postcardBusyRef.current = true;
    setExportingPostcard(true);
    try {
      const { exportCritterRoomPostcardPng } = await import('./RoomPostcardExporter');
      const res = await exportCritterRoomPostcardPng({
        themeId: activeTheme.id,
        slots: activeSlots,
        decorIds: activeDecorIds,
        cozyLights,
        displayName: player.displayName,
        todayKey,
        shinyVault: player.shinyVault,
      });
      if (!mountedRef.current) return;
      showTimedRoomNotice(
        res.ok
          ? t(`📸 Postcard saved (${res.filename})!`, `📸 紀念明信片已下載（${res.filename}）！`)
          : t('📸 Could not export postcard in this browser.', '📸 目前環境無法下載明信片圖片。'),
      );
      if (res.ok) audioService.playChest();
    } catch {
      if (mountedRef.current) {
        showTimedRoomNotice(t('📸 Could not export postcard right now.', '📸 明信片匯出失敗，請稍後再試。'));
      }
    } finally {
      postcardBusyRef.current = false;
      if (mountedRef.current) {
        setExportingPostcard(false);
      }
    }
  };

  const handleSavePreset = () => {
    if (!onSaveRoomPreset) return;
    const res = onSaveRoomPreset(presetDraftName);
    if (res.ok && res.preset) {
      setPresetDraftName('');
      showTimedRoomNotice(
        t(`💾 Saved room preset “${res.preset.name}”!`, `💾 已存下佈置快照「${res.preset.name}」！`),
      );
    } else if (res.reason === 'limit-reached') {
      showTimedRoomNotice(
        t(
          `Up to ${MAX_ROOM_PRESETS_PER_THEME} presets per room — delete one first!`,
          `每間小屋最多存 ${MAX_ROOM_PRESETS_PER_THEME} 組快照，先刪除舊的就能存新方案！`,
        ),
      );
    }
  };

  const handleApplyPreset = (presetId: string, presetName: string) => {
    if (!onApplyRoomPreset) return;
    const ok = onApplyRoomPreset(activeTheme.id, presetId);
    if (ok) {
      setSelectedBuddy(null);
      setActiveQuiz(null);
      showTimedRoomNotice(
        t(`✨ Loaded room layout “${presetName}”!`, `✨ 已一鍵套用佈置快照「${presetName}」！`),
      );
    }
  };

  const handleBuyDecor = (decorId: string, currency: RoomShopCurrency) => {
    if (!onBuyRoomDecor || shopLockRef.current) return;
    shopLockRef.current = true;
    try {
      const res = onBuyRoomDecor(decorId, currency);
      const item = ROOM_DECOR_ITEMS.find((d) => d.id === decorId);
      const label = item ? (isZh ? item.zhName : item.name) : decorId;
      if (res.ok) {
        showTimedRoomNotice(
          res.autoPlaced
            ? t(
                `🎉 Bought & placed ${label} in ${activeTheme.name}!`,
                `🎉 成功入手「${label}」，已自動擺進小屋囉！`,
              )
            : t(
                `🎉 Unlocked ${label}! Swap out 1 decor (6/6) to place it.`,
                `🎉 成功解鎖「${label}」！目前擺飾已滿 6 件，收起 1 件就能擺放！`,
              ),
        );
      } else if (res.reason === 'insufficient-funds') {
        audioService.playNudge();
        showTimedRoomNotice(
          currency === 'tokens'
            ? t('Not enough Tokens yet — complete a Quest to earn more!', '代幣還不夠喔！完成一場闖關就能賺代幣！')
            : t('Not enough Star Dust yet — finish a Daily Critter Quest or melt duplicates!', '星塵還不夠喔！完成今日小屋委託或拆解重複卡就能獲得星塵！'),
        );
      }
    } finally {
      shopLockRef.current = false;
    }
  };

  const handleClaimDailyQuest = () => {
    if (!onClaimDailyCritterQuest || questClaimLockRef.current || !dailyCritterQuest.isReady) return;
    questClaimLockRef.current = true;
    try {
      const res = onClaimDailyCritterQuest();
      if (res.ok) {
        spawnStageParticles([
          { emoji: '✨', leftPct: 35, topPct: 45, delayMs: 0 },
          { emoji: '💖', leftPct: 50, topPct: 38, delayMs: 70 },
          { emoji: '⭐', leftPct: 65, topPct: 45, delayMs: 140 },
        ]);
        showTimedRoomNotice(
          res.leveledUp
            ? t(
                `🎁 Daily Wish Complete! +${res.dustAwarded} Star Dust & +${res.xpAwarded} ♥ (Lv.${res.newLevel}!)`,
                `🎁 今日小屋委託完成！獲得 +${res.dustAwarded} 星塵與 +${res.xpAwarded} ♥ 親密度（升到 Lv.${res.newLevel}！）`,
              )
            : t(
                `🎁 Daily Wish Complete! +${res.dustAwarded} Star Dust & +${res.xpAwarded} ♥ Friendship!`,
                `🎁 今日小屋委託完成！獲得 +${res.dustAwarded} 星塵與 +${res.xpAwarded} ♥ 親密度！`,
              ),
        );
      }
    } finally {
      questClaimLockRef.current = false;
    }
  };

  const activeAmbientMeta =
    AMBIENT_SOUND_MODES.find((m) => m.id === ambientMode) ?? AMBIENT_SOUND_MODES[0];

  const activeBuddyFriendship = selectedBuddy
    ? getFriendshipProgress(player.critterFriendship?.[selectedBuddy.collectibleId]?.xp ?? 0)
    : null;
  const activeBuddyBattleBonus = selectedBuddy
    ? getCritterFriendshipBattleBonus(selectedBuddy.collectibleId, player.critterFriendship)
    : null;

  return (
    <div className="space-y-2">
      {/* Streamlined Single-Card Header + 8-Room Switcher (keeps the entire 2.5D diorama + controls above the fold on iPad) */}
      <div className="rounded-3xl border-2 border-[#E5DFD3] bg-white px-3.5 py-2 sm:px-4 space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="font-display text-base sm:text-lg font-extrabold text-[#1C1917] flex items-center gap-1.5 whitespace-nowrap">
              <Home className="h-4.5 w-4.5 text-[#DB2777] shrink-0" />
              <span>{t('My Critter Room', '我的盲盒小屋')}</span>
            </h2>
            <span className="hidden md:inline text-xs font-bold text-[#78716C] truncate">
              · {activeTheme.emoji} {activeTheme.zhName}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF7ED] border border-[#FDBA74] px-2 py-0.5 text-[11px] font-extrabold text-[#C2410C] tabular-nums">
              <Cookie className="h-3 w-3" />
              {t('Treats', '今日點心')} {dailyStatus.treatsRemaining}/{dailyStatus.treatsTotal}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] border border-[#F59E0B] px-2 py-0.5 text-[11px] font-extrabold text-[#B45309] tabular-nums">
              <Coins className="h-3 w-3 text-[#D97706]" />
              {t('Today', '今日代幣')} {dailyStatus.tokensEarnedToday}/{dailyStatus.dailyTokenCap}
            </span>
            <span
              data-testid="room-quiz-xp-badge"
              className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] px-2 py-0.5 text-[11px] font-extrabold text-[#1D4ED8] tabular-nums"
            >
              {t('Quiz XP', '小考親密')} {dailyStatus.quizXpEarnedToday}/{dailyStatus.quizXpCap}
            </span>
            <span className="rounded-full bg-[#FDF2F8] border border-[#F9A8D4] px-2 py-0.5 text-[11px] font-extrabold text-[#BE185D] tabular-nums">
              {t('Buddies', '入住夥伴')} {placedCount}/{CRITTER_ROOM_SLOT_COUNT}
            </span>
          </div>
        </div>

        {/* Sleek Single-Row Horizontal 8-Room Theme Bar */}
        <div className="relative">
          <div className="qv-no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 pr-7">
            {CRITTER_ROOM_THEMES.map((theme) => {
              const isSelected = theme.id === activeTheme.id;
              const stats = roomOccupancyByTheme[theme.id];
              return (
                <button
                  key={theme.id}
                  type="button"
                  title={theme.zhName}
                  onClick={() => handleSwitchTheme(theme.id)}
                  className={`qv-btn shrink-0 inline-flex min-h-[34px] items-center gap-1.5 rounded-2xl border-2 px-2.5 py-0.5 text-left transition-all ${
                    isSelected
                      ? 'border-[#1C1917] shadow-[0_2px_0_#1C1917]'
                      : 'border-[#E5DFD3] bg-[#FAF8F4]'
                  }`}
                  style={isSelected ? { backgroundColor: theme.badgeBg } : undefined}
                >
                  <span className="text-sm shrink-0">{theme.emoji}</span>
                  <span className="font-display text-xs font-extrabold text-[#1C1917] whitespace-nowrap">
                    {isZh ? theme.zhName : theme.name}
                  </span>
                  <span
                    data-testid={`room-theme-count-${theme.id}`}
                    className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums ${
                      stats.placed > 0
                        ? 'bg-[#FDF2F8] border border-[#F9A8D4] text-[#BE185D]'
                        : 'bg-white/80 border border-[#E5DFD3] text-[#78716C]'
                    }`}
                  >
                    {stats.placed}/{CRITTER_ROOM_SLOT_COUNT}
                  </span>
                </button>
              );
            })}
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-7 bg-gradient-to-l from-white via-white/85 to-transparent"
          />
        </div>
      </div>

      {roomNotice && (
        <div
          data-testid="room-interactive-notice"
          className="rounded-2xl border-2 border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2 text-xs sm:text-sm font-extrabold text-[#92400E]"
        >
          {roomNotice}
        </div>
      )}

      {/* Interactive 2.5D Storybook Diorama Stage + Sleek Attached Footer Controls (centered so stage + toolbar fit above the fold on iPad) */}
      <div className="mx-auto w-full max-w-[780px] xl:max-w-[920px] overflow-hidden rounded-3xl border-3 border-[#5C4033] bg-[#FAF7F2] shadow-[0_6px_0_#5C4033]">
        <div className="relative isolate overflow-hidden aspect-[16/9] select-none">
          <CritterRoomBackdrop
            themeId={activeTheme.id}
            decorIds={activeDecorIds}
            cozyLights={cozyLights}
            partyMode={partyMode}
          />

          {/* Clickable Theme-Aligned Window Hotspot (strictly z-[5] below critter slots) */}
          <button
            type="button"
            data-testid="room-window-hotspot"
            onClick={handleTriggerMagicToy}
            aria-label={`${activeMagicToy.zhLabel} (${activeMagicToy.label})`}
            title={`點窗戶試試：${activeMagicToy.zhLabel}`}
            style={{
              left: `${activeWindowHotspot.leftPct}%`,
              top: `${activeWindowHotspot.topPct}%`,
              width: `${activeWindowHotspot.widthPct}%`,
              height: `${activeWindowHotspot.heightPct}%`,
            }}
            className="absolute -translate-x-1/2 -translate-y-1/2 z-[5] rounded-full bg-transparent hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/90 transition-colors cursor-pointer"
          />

          {/* 8 Interactive 2.5D Furniture Slots (1%-resolution Y-depth sorted + perspective scaled) */}
          {activeRoomSlots.map((pos) => {
            const cid = activeSlots[pos.slotIndex] ?? null;
            const item = cid ? getCollectibleById(cid) : null;
            const isShiny = Boolean(cid && (player.vault[cid] ?? 0) > 0 && player.shinyVault?.[cid]);
            const isBouncing = selectedBuddy?.slotIndex === pos.slotIndex;
            const isPickingThis = pickingSlot === pos.slotIndex;
            const buddyLvl = cid
              ? getFriendshipProgress(player.critterFriendship?.[cid]?.xp ?? 0).level
              : 1;
            const isLv5 = buddyLvl >= 5;
            const depthZ = isBouncing ? 110 : cid ? 11 + Math.round(pos.topPct) : 10;

            return (
              <button
                key={pos.slotIndex}
                type="button"
                data-room-slot-index={pos.slotIndex}
                onClick={() => {
                  if (cid && item && !arrangeMode) {
                    handleTapPlacedCritter(pos.slotIndex, cid);
                  } else {
                    setSelectedBuddy(null);
                    setActiveQuiz(null);
                    setPickingSlot(pos.slotIndex);
                    audioService.playToken();
                  }
                }}
                aria-label={
                  item
                    ? `${item.name} in ${pos.label}`
                    : `Place critter in slot ${pos.slotIndex + 1}`
                }
                title={
                  item
                    ? arrangeMode
                      ? `點選更換或移出：${item.name}（${pos.zhLabel}）`
                      : `${item.name} · ${pos.zhLabel}`
                    : `${pos.zhLabel} (${pos.label})`
                }
                style={{
                  left: `${pos.leftPct}%`,
                  top: `${pos.topPct}%`,
                  zIndex: depthZ,
                }}
                className={`group absolute -translate-x-1/2 flex flex-col items-center justify-center min-h-[44px] min-w-[44px] transition-transform duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FEF08A] rounded-full ${
                  isBouncing
                    ? 'scale-[0.86] sm:scale-110 -translate-y-[58%]'
                    : 'scale-[0.72] sm:scale-100 -translate-y-1/2 hover:scale-[0.82] sm:hover:scale-105'
                }`}
              >
                {cid && item ? (
                  <div style={{ transform: `scale(${pos.scale})` }}>
                    <div
                      className={partyMode ? 'qv-critter-party' : 'qv-critter-idle'}
                      style={{ animationDelay: `${(pos.slotIndex % 4) * 0.35}s` }}
                    >
                      <div
                        data-testid={isLv5 ? `room-slot-lv5-${cid}` : undefined}
                        className={`relative flex flex-col items-center rounded-2xl transition-shadow ${
                          arrangeMode
                            ? 'ring-2 ring-dashed ring-[#F59E0B] ring-offset-1 ring-offset-white/60 bg-[#FFFBEB]/25 px-1 pt-0.5'
                            : ''
                        }`}
                      >
                        {isLv5 && (
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute -top-3.5 left-1/2 -translate-x-1/2 z-[3] inline-flex h-5 w-5 items-center justify-center rounded-full border border-[#5C4033] bg-[#F59E0B] text-[10px] shadow-sm"
                          >
                            👑
                          </span>
                        )}
                        {isLv5 && (
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 h-4 w-14 rounded-full bg-[#FDE047]/55 blur-[4px]"
                          />
                        )}
                        <span data-room-critter-art="true" className="inline-flex">
                          <CollectibleArt
                            id={cid}
                            size={62}
                            shiny={isShiny}
                            variant="figurine"
                            ambientMood={cozyLights ? 'night' : 'day'}
                          />
                        </span>
                        {isShiny && (
                          <Sparkles className="pointer-events-none absolute -right-1 top-0 z-[3] h-4 w-4 text-[#F59E0B] fill-[#FDE047] drop-shadow-xs" />
                        )}
                        <span
                          className={`-mt-0.5 relative z-[3] rounded-full border border-[#5C4033]/75 px-1.5 py-0.2 text-[9px] font-extrabold whitespace-nowrap shadow-xs transition-all ${
                            arrangeMode
                              ? 'bg-[#FEF3C7] text-[#92400E] opacity-100'
                              : isLv5
                                ? 'bg-[#FEF08A] text-[#78350F] opacity-100'
                                : isBouncing
                                  ? 'bg-[#FDF2F8] text-[#BE185D] opacity-100'
                                  : cozyLights
                                    ? 'bg-[#FFF8EB]/90 text-[#5C4033] opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
                                    : 'bg-[#FFFDF8]/95 text-[#5C4033] opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
                          }`}
                        >
                          {arrangeMode
                            ? `⇄ ${pos.zhLabel}`
                            : isLv5
                              ? '👑Lv.5'
                              : `♥Lv.${buddyLvl}`}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : arrangeMode || isPickingThis ? (
                  <div
                    className={`inline-flex min-h-[36px] items-center gap-1 rounded-full border-2 px-2.5 py-1 text-[11px] font-extrabold whitespace-nowrap shadow-sm transition-all ${
                      isPickingThis
                        ? 'border-[#1C1917] bg-[#FEF08A] text-[#1C1917] scale-105'
                        : 'border-[#1C1917]/85 bg-[#FFFDF8]/95 text-[#1C1917] hover:bg-[#FEF3C7]'
                    }`}
                  >
                    <Plus className="h-3.5 w-3.5 text-[#DB2777] shrink-0" />
                    <span>{pos.zhLabel}</span>
                  </div>
                ) : (
                  <div className="relative flex items-center justify-center">
                    <span
                      aria-hidden="true"
                      className="qv-room-spot-pulse absolute h-9 w-9 sm:h-10 sm:w-10 rounded-full bg-[#FFFBEB]/45 blur-[2px]"
                    />
                    <span className="relative inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full border-2 border-white/95 bg-[#5C4033]/35 text-white backdrop-blur-[2px] shadow-sm transition-all group-hover:bg-[#DB2777]/85 group-hover:scale-110">
                      <Plus className="h-4 w-4 stroke-[2.8]" />
                    </span>
                    <span className="pointer-events-none absolute -bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-[#5C4033]/85 px-2 py-0.5 text-[9px] font-extrabold text-white whitespace-nowrap opacity-0 transition-opacity group-hover:opacity-100">
                      {pos.zhLabel}
                    </span>
                  </div>
                )}
              </button>
            );
          })}

          {/* Floating Vector Particle Bursts Layer (bespoke warm-ink SVG glyphs) */}
          {burstParticles.length > 0 && (
            <div
              data-testid="room-particle-layer"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-[120] overflow-hidden"
            >
              {burstParticles.map((particle) => {
                const resolved = resolveVectorParticle(particle.emoji);
                return (
                  <span
                    key={particle.id}
                    className="qv-particle-pop absolute -translate-x-1/2 -translate-y-1/2 inline-flex items-center justify-center"
                    style={{
                      left: `${particle.leftPct}%`,
                      top: `${particle.topPct}%`,
                      animationDelay: `${particle.delayMs}ms`,
                    }}
                  >
                    <VectorParticleSvg
                      kind={resolved.kind}
                      fill={resolved.fill}
                      accent={resolved.accent}
                      size={26}
                    />
                  </span>
                );
              })}
            </div>
          )}
        </div>

        {/* Attached Sleek Stage Controls Strip: Cozy Night Lights, Party Dance, Theme Magic Toy, Arrange Mode */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#E5DFD3] bg-[#FFFDF9] px-3 py-2">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              data-testid="room-lights-toggle"
              aria-pressed={cozyLights}
              onClick={handleToggleCozyLights}
              className={`qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold transition-all ${
                cozyLights
                  ? 'border-[#1C1917] bg-[#312E81] text-[#FEF08A] shadow-[0_2px_0_#1C1917]'
                  : 'border-[#E5DFD3] bg-white text-[#1C1917] hover:bg-[#EEF2FF]'
              }`}
            >
              {cozyLights ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5 text-[#4F46E5]" />}
              <span>
                {cozyLights ? t('Daylight', '明亮日光') : t('Night Lights', '夜燈模式')}
              </span>
            </button>

            <button
              type="button"
              data-testid="room-party-btn"
              aria-pressed={partyMode}
              onClick={handleStartParty}
              className={`qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold transition-all ${
                partyMode
                  ? 'border-[#1C1917] bg-[#EC4899] text-white shadow-[0_2px_0_#1C1917]'
                  : 'border-[#F9A8D4] bg-[#FDF2F8] text-[#BE185D] hover:bg-[#FCE7F3]'
              }`}
            >
              <Music className="h-3.5 w-3.5" />
              <span>
                {partyMode ? t('Party Dancing!', '派對熱舞中！') : t('Party Dance', '派對開舞')}
              </span>
            </button>

            <button
              type="button"
              data-testid="room-magic-btn"
              onClick={handleTriggerMagicToy}
              className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-[#FCD34D] bg-[#FFFBEB] px-3 py-1.5 text-xs font-extrabold text-[#B45309] hover:bg-[#FEF3C7]"
            >
              <Wand2 className="h-3.5 w-3.5" />
              <span>
                {activeMagicToy.emoji} {isZh ? activeMagicToy.zhLabel : activeMagicToy.label}
              </span>
            </button>

            <button
              type="button"
              data-testid="room-arrange-toggle"
              aria-pressed={arrangeMode}
              onClick={() => {
                const next = !arrangeMode;
                setArrangeMode(next);
                if (next) {
                  setSelectedBuddy(null);
                  setActiveQuiz(null);
                }
                audioService.playToken();
              }}
              className={`qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold transition-all ${
                arrangeMode
                  ? 'border-[#1C1917] bg-[#F59E0B] text-[#1C1917] shadow-[0_2px_0_#1C1917]'
                  : 'border-[#E5DFD3] bg-white text-[#57534E] hover:border-[#1C1917] hover:text-[#1C1917]'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>
                {arrangeMode ? t('Done Arranging', '完成佈置') : t('Arrange Spots', '佈置夥伴')}
              </span>
            </button>

            <button
              type="button"
              data-testid="room-ambient-sound-btn"
              aria-pressed={ambientMode !== 'off'}
              onClick={handleCycleAmbientSound}
              title={t('Toggle Cozy Sound Box (Music Box / Soft Rain / Café)', '切換小屋暖音盒（音樂盒／暖雨聲／咖啡廳和弦）')}
              className={`qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold transition-all ${
                ambientMode !== 'off'
                  ? 'border-[#4A3426] bg-[#ECFDF5] text-[#047857] shadow-[0_2px_0_#4A3426]'
                  : 'border-[#E5DFD3] bg-white text-[#57534E] hover:border-[#4A3426]'
              }`}
            >
              <span>{activeAmbientMeta.emoji}</span>
              <span>{isZh ? activeAmbientMeta.labelZh : activeAmbientMeta.labelEn}</span>
            </button>

            <button
              type="button"
              data-testid="room-postcard-export-btn"
              disabled={exportingPostcard}
              onClick={handleExportPostcard}
              title={t('Download a Polaroid PNG postcard of your room', '下載目前小屋的繪本拍立得 PNG 明信片')}
              className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-[#BAE6FD] bg-[#F0F9FF] px-3 py-1.5 text-xs font-extrabold text-[#0369A1] hover:bg-[#E0F2FE] disabled:opacity-60"
            >
              <Camera className="h-3.5 w-3.5" />
              <span>
                {exportingPostcard
                  ? t('Saving…', '繪製中…')
                  : t('Postcard', '存明信片')}
              </span>
            </button>

            {onSaveRoomPreset && (
              <button
                type="button"
                data-testid="room-presets-toggle"
                aria-expanded={presetsOpen}
                onClick={() => setPresetsOpen((v) => !v)}
                className={`qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold transition-all ${
                  presetsOpen
                    ? 'border-[#4A3426] bg-[#F5F3FF] text-[#6D28D9]'
                    : 'border-[#E5DFD3] bg-white text-[#57534E] hover:border-[#4A3426]'
                }`}
              >
                <Bookmark className="h-3.5 w-3.5" />
                <span>
                  {t(`Presets (${activePresets.length})`, `佈置快照 (${activePresets.length})`)}
                </span>
              </button>
            )}
          </div>

          <span className="text-[11px] font-bold text-[#78716C]">
            {arrangeMode
              ? '⇄ 點選任意位置或夥伴即可更換／移出'
              : t('✨ Tap window for magic · Lv.5 unlocks 👑', '✨ 點窗戶觸發魔法 · 親密 Lv.5 解鎖 👑')}
          </span>
        </div>

        {/* Expandable Room Layout Presets Bar (max 3 per room) */}
        {presetsOpen && onSaveRoomPreset && (
          <div
            data-testid="room-presets-panel"
            className="border-t border-[#E5DFD3] bg-[#FAF7F2] px-3 py-2.5 space-y-2"
          >
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                data-testid="room-preset-name-input"
                value={presetDraftName}
                onChange={(e) => setPresetDraftName(e.target.value)}
                maxLength={24}
                aria-label={t('Preset name', '佈置快照名稱')}
                placeholder={t('Name this layout (e.g. Cozy Night)...', '幫這組佈置取個名字（例：星星派對）…')}
                className="flex-1 min-w-[180px] min-h-[44px] rounded-xl border-2 border-[#E5DFD3] bg-white px-3 py-1.5 text-base font-bold text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#4A3426] focus:outline-none"
              />
              <button
                type="button"
                data-testid="room-preset-save-btn"
                disabled={activePresets.length >= MAX_ROOM_PRESETS_PER_THEME}
                onClick={handleSavePreset}
                className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-[#4A3426] bg-[#7C3AED] px-3.5 py-1.5 text-xs font-extrabold text-white disabled:opacity-45"
              >
                <Bookmark className="h-3.5 w-3.5" />
                <span>
                  {t(
                    `Save (${activePresets.length}/${MAX_ROOM_PRESETS_PER_THEME})`,
                    `儲存快照 (${activePresets.length}/${MAX_ROOM_PRESETS_PER_THEME})`,
                  )}
                </span>
              </button>
            </div>
            {activePresets.length === 0 ? (
              <p className="text-xs font-semibold text-[#78716C]">
                {t(
                  'No presets saved for this room yet — save up to 3 layouts for 1-tap switching!',
                  '這間小屋還沒有佈置快照，最多可存 3 組隨時一鍵切換！',
                )}
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {activePresets.map((preset) => (
                  <div
                    key={preset.id}
                    data-testid={`room-preset-item-${preset.id}`}
                    className="inline-flex items-center gap-1 rounded-xl border-2 border-[#DDD6FE] bg-white pl-2.5 pr-1 py-1"
                  >
                    <button
                      type="button"
                      data-testid={`room-preset-apply-${preset.id}`}
                      onClick={() => handleApplyPreset(preset.id, preset.name)}
                      className="qv-btn min-h-[44px] px-1 text-xs font-extrabold text-[#4A3426] hover:text-[#6D28D9]"
                    >
                      {preset.cozyLights ? '🌙 ' : '☀️ '}
                      {preset.name}
                    </button>
                    {onDeleteRoomPreset && (
                      <button
                        type="button"
                        aria-label={`Delete preset ${preset.name}`}
                        data-testid={`room-preset-delete-${preset.id}`}
                        onClick={() => onDeleteRoomPreset(activeTheme.id, preset.id)}
                        className="qv-btn inline-flex h-11 w-11 items-center justify-center rounded-lg text-[#DC2626] hover:bg-[#FEF2F2]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Wave E5: Daily Critter Quest Wish Banner */}
      <div
        data-testid="room-daily-critter-quest"
        className={`mx-auto w-full max-w-[780px] xl:max-w-[920px] rounded-2xl border-2 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 ${
          dailyCritterQuest.isClaimed
            ? 'border-[#A7F3D0] bg-[#ECFDF5]'
            : dailyCritterQuest.isReady
              ? 'border-[#F59E0B] bg-[#FFFBEB] shadow-xs'
              : 'border-[#E5DFD3] bg-white'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="h-11 w-11 shrink-0 rounded-xl border border-[#E5DFD3] bg-[#FAF7F2] flex items-center justify-center">
            <CollectibleArt id={dailyCritterQuest.requesterId} size={38} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-full bg-[#FEF3C7] border border-[#FCD34D] px-2 py-0.5 text-[10px] font-extrabold text-[#92400E]">
                <Gift className="h-3 w-3 shrink-0" />
                <span>{t('Daily Buddy Wish', '今日小屋委託')}</span>
              </span>
              <span className="font-display text-xs sm:text-sm font-extrabold text-[#1C1917]">
                {isZh ? dailyCritterQuest.titleZh : dailyCritterQuest.titleEn}
              </span>
            </div>
            <p className="text-xs font-bold text-[#57534E] leading-snug mt-0.5">
              {isZh ? dailyCritterQuest.descZh : dailyCritterQuest.descEn}
            </p>
          </div>
        </div>
        <div className="flex items-center justify-end sm:justify-start gap-2 shrink-0">
          {dailyCritterQuest.isClaimed ? (
            <span
              data-testid="room-daily-quest-claimed"
              className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[#6EE7B7] bg-white px-3 py-1.5 text-xs font-extrabold text-[#047857]"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{t('Claimed Today!', '今日已領取')}</span>
            </span>
          ) : dailyCritterQuest.isReady && onClaimDailyCritterQuest ? (
            <button
              type="button"
              data-testid="room-daily-quest-claim-btn"
              onClick={handleClaimDailyQuest}
              className="qv-arcade-btn inline-flex w-full sm:w-auto justify-center min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-[#4A3426] bg-[#F59E0B] px-3.5 py-1.5 font-display text-xs font-black text-[#1C1917]"
              style={{ borderBottomColor: '#B45309' }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                {t(
                  `Claim +${dailyCritterQuest.rewardDust} Dust & +${dailyCritterQuest.rewardXp} ♥`,
                  `領取 +${dailyCritterQuest.rewardDust} 星塵 & +${dailyCritterQuest.rewardXp} ♥`,
                )}
              </span>
            </button>
          ) : (
            <span className="rounded-xl border border-[#E5DFD3] bg-[#FAF7F2] px-3 py-1.5 text-xs font-extrabold text-[#78716C] tabular-nums">
              {dailyCritterQuest.progress}/{dailyCritterQuest.target} · +{dailyCritterQuest.rewardDust} ✨
            </span>
          )}
        </div>
      </div>

      {/* Interactive Buddy Care & Bilingual Pop-Quiz Card (docked BELOW the 2.5D stage so tapping a critter never shoves the room off-screen) */}
      {selectedBuddy && activeBuddyFriendship && (
        <div
          data-testid="room-buddy-care-card"
          className="mx-auto w-full max-w-[780px] xl:max-w-[920px] rounded-3xl border-2 border-[#5C4033] bg-white p-4 shadow-[0_4px_0_#5C4033] space-y-3"
        >
          <div className="flex flex-wrap items-start justify-between gap-2.5">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display text-base font-extrabold text-[#1C1917]">
                  {activeBuddyFriendship.level >= 5 ? '👑' : '✨'} {selectedBuddy.name}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-extrabold tabular-nums ${
                    activeBuddyFriendship.level >= 5
                      ? 'border-[#D97706] bg-[#FEF08A] text-[#78350F]'
                      : 'border-[#F9A8D4] bg-[#FDF2F8] text-[#BE185D]'
                  }`}
                >
                  {activeBuddyFriendship.level >= 5 ? (
                    <Crown className="h-3.5 w-3.5 text-[#B45309]" />
                  ) : (
                    <Heart className="h-3 w-3 fill-[#EC4899] text-[#EC4899]" />
                  )}
                  Lv.{activeBuddyFriendship.level}
                  {activeBuddyFriendship.isMax
                    ? t(' SOULMATE', ' 摯友滿等')
                    : ` (${activeBuddyFriendship.xp}/${activeBuddyFriendship.nextThreshold})`}
                </span>
                {activeBuddyBattleBonus && activeBuddyBattleBonus.bossAtkBonus > 0 && (
                  <span
                    data-testid="room-lv5-aura-badge"
                    className="inline-flex items-center gap-1 rounded-full border border-[#F59E0B] bg-[#FFFBEB] px-2.5 py-0.5 text-[11px] font-extrabold text-[#92400E]"
                  >
                    ⚔️ +{activeBuddyBattleBonus.bossAtkBonus} {t('Boss ATK', '魔王攻擊')} · +
                    {Math.round((activeBuddyBattleBonus.towerMultiplier - 1) * 100)}% {t('Tower PWR', '塔防威力')}
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm font-bold text-[#57534E] leading-snug">
                “{selectedBuddy.line}”
              </p>
              {/* Friendship progress bar */}
              <div className="h-2 w-44 sm:w-56 overflow-hidden rounded-full bg-[#FCE7F3] border border-[#F9A8D4]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#EC4899] to-[#F59E0B] transition-all"
                  style={{ width: `${activeBuddyFriendship.pct}%` }}
                />
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setPickingSlot(selectedBuddy.slotIndex)}
                className="qv-btn min-h-[44px] rounded-xl border border-[#C7D2FE] bg-[#EEF2FF] px-3.5 py-1.5 text-xs font-extrabold text-[#4338CA]"
              >
                {t('Swap', '更換夥伴')}
              </button>
              <button
                type="button"
                onClick={() => {
                  onPlaceRoomCritter(selectedBuddy.slotIndex, null);
                  setSelectedBuddy(null);
                  setActiveQuiz(null);
                  audioService.playToken();
                }}
                aria-label="Remove critter from slot"
                className="qv-btn inline-flex h-[44px] w-[44px] items-center justify-center rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Care Action Row: Pet, 3 Daily Treats, Pop-Quiz */}
          <div className="flex flex-wrap items-center gap-2">
            {onPetCritter && (
              <button
                type="button"
                onClick={handlePet}
                className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-[#F472B6] bg-[#FDF2F8] px-3.5 py-1.5 text-xs font-extrabold text-[#BE185D]"
              >
                <Heart className="h-3.5 w-3.5 fill-current" />
                <span>{t('Pet', '摸摸頭')}</span>
              </button>
            )}

            {onFeedCritterTreat &&
              ROOM_TREATS.map((treat) => (
                <button
                  key={treat.id}
                  type="button"
                  disabled={dailyStatus.treatsRemaining <= 0}
                  onClick={() => handleFeed(treat)}
                  className="qv-btn inline-flex min-h-[44px] items-center gap-1 rounded-xl border-2 border-[#FDBA74] bg-[#FFF7ED] px-3 py-1.5 text-xs font-extrabold text-[#9A3412] disabled:opacity-45"
                >
                  <span>{treat.emoji}</span>
                  <span>{isZh ? treat.zhName : treat.name}</span>
                </button>
              ))}

            {onAnswerRoomPopQuiz && (
              <button
                type="button"
                onClick={startPopQuiz}
                className="qv-arcade-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-[#1C1917] bg-[#2563EB] px-3.5 py-1.5 font-display text-xs font-extrabold text-white"
                style={{ borderBottomColor: '#1E3A8A' }}
              >
                <HelpCircle className="h-3.5 w-3.5" />
                <span>{t('Pop-Quiz! (+5)', '隨堂小考！(+5)')}</span>
              </button>
            )}
          </div>

          {careNotice && (
            <div className="rounded-xl border border-[#FBCFE8] bg-[#FFF1F5] px-3 py-2 text-xs font-extrabold text-[#9D174D]">
              {careNotice}
            </div>
          )}

          {/* Inline 2-Choice Bilingual Pop-Quiz Bubble */}
          {activeQuiz && (
            <div className="rounded-2xl border-2 border-[#93C5FD] bg-[#EFF6FF] p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold text-white ${
                      activeQuiz.isStorybookTrivia ? 'bg-[#C2410C]' : 'bg-[#2563EB]'
                    }`}
                  >
                    {activeQuiz.isStorybookTrivia
                      ? '🎨 繪本夥伴小百科'
                      : activeQuiz.subject === 'english'
                        ? t('📘 English Pop-Quiz', '📘 英文隨堂小考')
                        : '🏮 中文驚喜小考'}
                  </span>
                  <span className="font-display text-base sm:text-lg font-extrabold text-[#1C1917]">
                    {activeQuiz.subject === 'chinese' && activeQuiz.zhuyin ? (
                      <RubyWord
                        word={activeQuiz.word}
                        zhuyin={activeQuiz.zhuyin}
                        showZhuyin={localZhuyin}
                      />
                    ) : (
                      activeQuiz.word
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => audioService.speak(activeQuiz.speakText, activeQuiz.speakLang)}
                    aria-label="Speak quiz word"
                    className="qv-btn inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#93C5FD] bg-white text-[#1D4ED8]"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>

                {activeQuiz.subject === 'chinese' && (
                  <button
                    type="button"
                    onClick={() => {
                      if (onToggleZhuyin) onToggleZhuyin();
                      else setLocalZhuyin((v) => !v);
                    }}
                    className="qv-btn min-h-[38px] rounded-lg border border-[#BFDBFE] bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#1E40AF]"
                  >
                    注音：{localZhuyin ? '開' : '關'}
                  </button>
                )}
              </div>

              <p className="text-xs font-bold text-[#1E3A8A]">{activeQuiz.prompt}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {activeQuiz.choices.map((choice, idx) => {
                  const answered = quizSelected !== null;
                  const isRight = idx === activeQuiz.correctIndex;
                  const isPicked = idx === quizSelected;
                  const hasZhChoiceAudio =
                    activeQuiz.isStorybookTrivia && activeQuiz.subject === 'english';
                  return (
                    <div key={`${activeQuiz.id}-${idx}`} className="flex items-stretch gap-1.5">
                      <button
                        type="button"
                        disabled={answered}
                        onClick={() => handleAnswerPopQuiz(idx)}
                        className={`qv-btn flex-1 min-h-[44px] rounded-xl border-2 px-3 py-2 text-left text-xs sm:text-sm font-extrabold transition-colors flex items-center justify-between gap-2 ${
                          !answered
                            ? 'border-[#1C1917] bg-white text-[#1C1917] hover:bg-[#FEF3C7]'
                            : isRight
                              ? 'border-[#059669] bg-[#ECFDF5] text-[#047857]'
                              : isPicked
                                ? 'border-[#E11D48] bg-[#FFF1F2] text-[#BE123C]'
                                : 'border-[#E5DFD3] bg-white/60 text-[#78716C]'
                        }`}
                      >
                        <span>{choice}</span>
                        {answered && isRight && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                        {answered && isPicked && !isRight && <XCircle className="h-4 w-4 shrink-0" />}
                      </button>
                      {hasZhChoiceAudio && (
                        <button
                          type="button"
                          onClick={() => audioService.speak(choice, 'zh-TW')}
                          aria-label={`朗讀選項 ${idx + 1}`}
                          title="朗讀這個中文介紹"
                          className="qv-btn inline-flex min-h-[44px] w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#BFDBFE] bg-white text-[#1D4ED8] hover:bg-[#EFF6FF]"
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {quizFeedback && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white border border-[#BFDBFE] px-3 py-2">
                  <span className="text-xs font-extrabold text-[#1C1917]">{quizFeedback}</span>
                  <button
                    type="button"
                    onClick={startPopQuiz}
                    className="qv-btn shrink-0 min-h-[40px] rounded-lg border border-[#1C1917] bg-[#FEF3C7] px-3 py-1 text-xs font-extrabold text-[#92400E]"
                  >
                    {t('Next Question →', '再考一題 →')}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Tap-to-Place Critter Accessible Modal (no off-screen scrolling on iPad) */}
      {pickingSlot !== null && (() => {
        const targetPos = activeRoomSlots[pickingSlot];
        const occupiedId = activeSlots[pickingSlot] ?? null;
        return (
          <div
            ref={pickerDialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={`Choose a Critter for ${activeTheme.name} Spot #${pickingSlot + 1}`}
            tabIndex={-1}
            onClick={() => setPickingSlot(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/55 backdrop-blur-[2px] p-3 sm:p-4 overflow-y-auto"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl rounded-3xl border-3 border-[#1C1917] bg-white p-4 sm:p-5 shadow-[0_8px_0_#1C1917] space-y-3 my-auto"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-display text-base sm:text-lg font-extrabold text-[#1C1917]">
                    {t(
                      `Choose a Critter for ${activeTheme.name} Spot #${pickingSlot + 1}`,
                      `為「${activeTheme.zhName}」位置 #${pickingSlot + 1} 挑選夥伴`,
                    )}
                    {targetPos ? ` · ${targetPos.zhLabel}` : ''}
                  </h3>
                  <p className="text-xs font-semibold text-[#78716C]">
                    {t(
                      'Each critter lives in 1 room at a time. Unhoused buddies appear first — tap a buddy from another room to move them here!',
                      '每隻角色一次只住 1 間小屋。尚未入住的夥伴排在最前面，點選別房夥伴可直接搬家過來！',
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {occupiedId && (
                    <button
                      type="button"
                      data-testid="room-picker-remove-btn"
                      aria-label="Remove critter from slot"
                      onClick={() => {
                        onPlaceRoomCritter(pickingSlot, null);
                        setSelectedBuddy(null);
                        setActiveQuiz(null);
                        setPickingSlot(null);
                        audioService.playToken();
                      }}
                      className="qv-btn inline-flex h-10 shrink-0 items-center gap-1 rounded-xl border-2 border-[#FECACA] bg-[#FEF2F2] px-2.5 text-xs font-extrabold text-[#DC2626] hover:bg-[#FEE2E2]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>移出</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setPickingSlot(null)}
                    className="qv-btn inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#E5DFD3] bg-[#FAF8F4] text-[#57534E]"
                    aria-label="Close critter picker"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {ownedItems.length === 0 ? (
                <div className="rounded-2xl bg-[#FAF8F4] border border-[#E5DFD3] p-4 text-center text-sm font-bold text-[#78716C]">
                  {t(
                    'You haven’t collected any critters yet! Open Mystery Packs in the Market first 🎁',
                    '你還沒有收集到角色喔！快去盲盒市集開一包新卡包吧 🎁',
                  )}
                </div>
              ) : (
                <>
                  {/* Picker Filter Bar: Search + Unhoused-Only Toggle + Multi-Select Rarity Pills */}
                  <div className="space-y-2 rounded-2xl border border-[#E5DFD3] bg-[#FFFDF9] p-2.5">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <div className="relative flex-1 min-w-0">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#78716C]" />
                        <input
                          type="text"
                          data-testid="room-picker-search"
                          value={pickerSearch}
                          onChange={(e) => setPickerSearch(e.target.value)}
                          aria-label={t('Search owned critters for room', '搜尋可入住小屋的已擁有夥伴')}
                          placeholder={t(
                            'Search owned critters by name or rarity...',
                            '搜尋已擁有夥伴的名稱或稀有度…',
                          )}
                          className="w-full min-h-[38px] rounded-xl border-2 border-[#E5DFD3] bg-white pl-8 pr-8 py-1.5 text-base font-bold text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#1C1917] focus:outline-none"
                        />
                        {pickerSearch && (
                          <button
                            type="button"
                            aria-label="Clear room picker search"
                            onClick={() => setPickerSearch('')}
                            className="qv-btn absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#F3EFE7] text-[#57534E]"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        data-testid="room-picker-unhoused-toggle"
                        aria-pressed={pickerUnhousedOnly}
                        onClick={() => setPickerUnhousedOnly((prev) => !prev)}
                        className={`qv-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold transition-all shrink-0 ${
                          pickerUnhousedOnly
                            ? 'border-[#1C1917] bg-[#059669] text-white shadow-[0_2px_0_#1C1917]'
                            : 'border-[#059669] bg-[#ECFDF5] text-[#047857]'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5 stroke-[3]" />
                        <span>
                          {t(`Unhoused Only (${unhousedOwnedCount})`, `只看未入住 (${unhousedOwnedCount})`)}
                        </span>
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-extrabold text-[#78716C]">
                        {t('Rarity:', '稀有度：')}
                      </span>
                      {RARITY_ORDER.map((r) => {
                        const cfg = RARITY_CONFIGS[r];
                        const isSelected = pickerRarities.includes(r);
                        const isChroma = r === 'chroma';
                        const countInPicker = pickerRarityCounts[r];
                        return (
                          <button
                            key={r}
                            type="button"
                            data-testid={`room-picker-rarity-${r}`}
                            aria-pressed={isSelected}
                            onClick={() => togglePickerRarity(r)}
                            className={`qv-btn inline-flex min-h-[30px] items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-extrabold border-2 transition-all ${
                              isSelected
                                ? `border-[#1C1917] text-white ${isChroma ? 'qv-chroma-bg' : ''}`
                                : `border-[#E5DFD3] bg-white text-[#1C1917] ${countInPicker === 0 ? 'opacity-50' : ''}`
                            }`}
                            style={isSelected && !isChroma ? { backgroundColor: cfg.colorHex } : undefined}
                          >
                            {!isSelected && (
                              <span
                                className={`h-2 w-2 rounded-full shrink-0 ${isChroma ? 'qv-chroma-bg' : ''}`}
                                style={!isChroma ? { backgroundColor: cfg.colorHex } : undefined}
                              />
                            )}
                            <span>{cfg.label}</span>
                            <span className={`tabular-nums text-[10px] ${isSelected ? 'text-white/90' : 'text-[#78716C]'}`}>
                              ({countInPicker})
                            </span>
                          </button>
                        );
                      })}
                      {(pickerRarities.length > 0 || pickerUnhousedOnly || pickerSearch) && (
                        <button
                          type="button"
                          data-testid="room-picker-reset"
                          onClick={() => {
                            setPickerRarities([]);
                            setPickerUnhousedOnly(false);
                            setPickerSearch('');
                          }}
                          className="qv-btn inline-flex min-h-[28px] items-center gap-1 rounded-full border border-[#D6D3D1] bg-[#F5F5F4] px-2 py-0.5 text-[10px] font-extrabold text-[#57534E]"
                        >
                          <X className="h-2.5 w-2.5" />
                          <span>{t('Reset', '重設')}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {pickerItems.length === 0 ? (
                    <div className="rounded-2xl bg-[#FAF8F4] border border-[#E5DFD3] p-4 text-center space-y-2">
                      <p className="text-xs sm:text-sm font-bold text-[#78716C]">
                        {t('No owned critters match these filters!', '沒有符合篩選條件的已擁有夥伴喔！')}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setPickerRarities([]);
                          setPickerUnhousedOnly(false);
                          setPickerSearch('');
                        }}
                        className="qv-btn inline-flex min-h-[34px] items-center rounded-xl border border-[#1C1917] bg-white px-3 py-1 text-xs font-extrabold text-[#1C1917]"
                      >
                        {t(`Show All ${ownedItems.length} Owned Critters`, `顯示全部 ${ownedItems.length} 隻夥伴`)}
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2.5 max-h-[52vh] overflow-y-auto pr-1">
                      {pickerItems.map((item) => {
                        const isShiny = Boolean(player.shinyVault?.[item.id]);
                        const assign = roomAssignments.get(item.id);
                        const inThisRoomSlot =
                          assign && assign.themeId === activeTheme.id ? assign.slotIndex : -1;
                        const otherRoomTheme =
                          assign && assign.themeId !== activeTheme.id
                            ? themeById.get(assign.themeId)
                            : undefined;
                        const lvl = getFriendshipProgress(player.critterFriendship?.[item.id]?.xp ?? 0).level;
                        const rarityCfg = RARITY_CONFIGS[item.rarity];
                        const isChroma = item.rarity === 'chroma';

                        return (
                          <button
                            key={item.id}
                            type="button"
                            title={
                              otherRoomTheme
                                ? t(
                                    `Currently in ${otherRoomTheme.name} — tap to move to ${activeTheme.name}`,
                                    `目前住在「${otherRoomTheme.zhName}」— 點一下即可搬來「${activeTheme.zhName}」`,
                                  )
                                : undefined
                            }
                            onClick={() => handleSelectCritter(item.id)}
                            className={`qv-btn rounded-2xl border-2 p-2.5 text-center transition-all ${
                              isShiny
                                ? 'border-[#F59E0B] bg-[#FFFBEB]'
                                : otherRoomTheme
                                  ? 'border-[#FDE68A] bg-[#FFFDF5]'
                                  : 'border-[#E5DFD3] bg-[#FAF8F4]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1 mb-1">
                              <span
                                className={`rounded-full px-1.5 py-0.2 text-[9px] font-extrabold text-white ${
                                  isChroma ? 'qv-chroma-bg' : ''
                                }`}
                                style={!isChroma ? { backgroundColor: rarityCfg.colorHex } : undefined}
                              >
                                {rarityCfg.label}
                              </span>
                              <span className="rounded-full bg-[#FDF2F8] px-1.5 py-0.2 text-[9px] font-extrabold text-[#BE185D]">
                                ♥Lv.{lvl}
                              </span>
                            </div>
                            <div className="mx-auto flex justify-center">
                              <CollectibleArt id={item.id} size={46} shiny={isShiny} variant="figurine" />
                            </div>
                            <p className="mt-1 truncate text-xs font-extrabold text-[#1C1917]">
                              {item.lore?.zhName ?? item.name}
                            </p>
                            <div className="mt-1 flex items-center justify-center">
                              {inThisRoomSlot !== -1 ? (
                                <span className="rounded-full bg-[#EEF2FF] px-2 py-0.5 text-[9px] font-extrabold text-[#4338CA]">
                                  {t(`Here #${inThisRoomSlot + 1}`, `本房 #${inThisRoomSlot + 1}`)}
                                </span>
                              ) : otherRoomTheme ? (
                                <span
                                  data-testid={`picker-resident-badge-${item.id}`}
                                  className="max-w-full truncate rounded-full border border-[#FDBA74] bg-[#FFF7ED] px-1.5 py-0.5 text-[9px] font-extrabold text-[#C2410C]"
                                >
                                  {otherRoomTheme.emoji}{' '}
                                  {isZh ? `住 ${otherRoomTheme.zhName}` : `In ${otherRoomTheme.name}`}
                                </span>
                              ) : (
                                <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[9px] font-extrabold text-[#047857]">
                                  {t('Unhoused', '尚未入住')}
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        );
      })()}

      {/* Furniture & Decor Drawer + Wave E5 Boutique Furniture Workshop (28 Watercolor Props) */}
      <div className="rounded-3xl border-2 border-[#E5DFD3] bg-white p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="room-decor-tab-owned"
              aria-pressed={decorTab === 'owned'}
              onClick={() => setDecorTab('owned')}
              className={`qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 px-3.5 py-1.5 font-display text-xs sm:text-sm font-extrabold transition-colors ${
                decorTab === 'owned'
                  ? 'border-[#4A3426] bg-[#4A3426] text-white'
                  : 'border-[#E5DFD3] bg-[#FAF8F4] text-[#5C4033]'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                {t(
                  `Room Decor Stickers (${ROOM_DECOR_ITEMS.filter((d) => !BOUTIQUE_SHOP_DECOR_IDS.has(d.id) || unlockedRewardSet.has(d.id)).length})`,
                  `小屋繪本擺飾 (${ROOM_DECOR_ITEMS.filter((d) => !BOUTIQUE_SHOP_DECOR_IDS.has(d.id) || unlockedRewardSet.has(d.id)).length})`,
                )}
              </span>
            </button>

            <button
              type="button"
              data-testid="room-decor-tab-boutique"
              aria-pressed={decorTab === 'boutique'}
              onClick={() => setDecorTab('boutique')}
              className={`qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 px-3.5 py-1.5 font-display text-xs sm:text-sm font-extrabold transition-colors ${
                decorTab === 'boutique'
                  ? 'border-[#D97706] bg-[#FEF3C7] text-[#92400E] shadow-[0_2px_0_#D97706]'
                  : 'border-[#FCD34D] bg-[#FFFBEB] text-[#92400E]'
              }`}
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>
                {t(
                  `Boutique Workshop (${BOUTIQUE_SHOP_DECOR_ITEMS.length})`,
                  `精品傢俱工坊 (${BOUTIQUE_SHOP_DECOR_ITEMS.length})`,
                )}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {decorTab === 'boutique' && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFFBEB] border border-[#FCD34D] px-2.5 py-1 text-xs font-extrabold text-[#92400E] tabular-nums">
                <span>🪙 {player.tokens}</span>
                <span className="opacity-40">|</span>
                <span>✨ {player.starDust ?? 0}</span>
              </span>
            )}
            <span className="rounded-full bg-[#EEF2FF] border border-[#C7D2FE] px-2.5 py-1 text-xs font-extrabold text-[#4338CA] tabular-nums">
              {activeDecorIds.length} / {CRITTER_ROOM_MAX_DECOR}
            </span>
          </div>
        </div>

        <p className="text-xs font-semibold text-[#78716C]">
          {decorTab === 'owned'
            ? t(
                `Decorating ${activeTheme.name} · Place up to ${CRITTER_ROOM_MAX_DECOR} watercolor props per room (all ${ROOM_DECOR_ITEMS.length} props work in Day & Night modes!)`,
                `正在佈置「${activeTheme.zhName}」· 每間房最多擺放 ${CRITTER_ROOM_MAX_DECOR} 件透明水彩擺飾（日／夜光影自動融合！）`,
              )
            : t(
                '12 hand-painted watercolor boutique props — unlock permanently with Tokens or Star Dust and use across all 8 rooms!',
                '12 件限定手繪水彩精品傢俱——用代幣或星塵永久解鎖，8 間小屋全部通用！',
              )}
        </p>

        {decorTab === 'owned' ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {ROOM_DECOR_ITEMS.filter(
              (d) => !BOUTIQUE_SHOP_DECOR_IDS.has(d.id) || unlockedRewardSet.has(d.id),
            ).map((decor) => {
              const isPlaced = activeDecorIds.includes(decor.id);
              const isLockedExclusive = Boolean(
                decor.adventureReward && !unlockedRewardSet.has(decor.id),
              );
              const isAtLimit = !isPlaced && activeDecorIds.length >= CRITTER_ROOM_MAX_DECOR;
              const hasCrownUnlock = Boolean(
                decor.adventureReward && unlockedRewardSet.has(decor.id),
              );
              const isBoutiqueOwned = Boolean(
                BOUTIQUE_SHOP_DECOR_IDS.has(decor.id) && unlockedRewardSet.has(decor.id),
              );
              return (
                <button
                  key={decor.id}
                  type="button"
                  disabled={isLockedExclusive || isAtLimit}
                  title={
                    isLockedExclusive
                      ? t('Complete the 7-Day Adventure Map to unlock!', '完成 7 天尋寶地圖即可解鎖！')
                      : decor.zhName
                  }
                  onClick={() => {
                    if (isLockedExclusive) return;
                    onToggleRoomDecor?.(decor.id);
                    audioService.playToken();
                  }}
                  className={`qv-btn min-h-[44px] rounded-2xl border-2 px-2.5 py-1.5 text-left transition-all disabled:opacity-55 ${
                    isLockedExclusive
                      ? 'border-dashed border-[#D6D3D1] bg-[#F5F5F4]'
                      : isPlaced
                        ? 'border-[#1C1917] bg-[#EEF2FF] shadow-[0_2px_0_#1C1917]'
                        : hasCrownUnlock || isBoutiqueOwned
                          ? 'border-[#F59E0B] bg-[#FFFBEB]'
                          : 'border-[#E5DFD3] bg-[#FAF8F4]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                        isLockedExclusive
                          ? 'border-[#E7E5E4] bg-white/70 grayscale opacity-70'
                          : isPlaced
                            ? 'border-[#C7D2FE] bg-white'
                            : 'border-[#EAE2D3] bg-[#FFFDF9]'
                      }`}
                    >
                      <img
                        src={getRoomDecorImageUrl(decor.id)}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        decoding="async"
                        className="h-7 w-7 object-contain drop-shadow-[0_1px_1px_rgba(74,52,38,0.22)]"
                      />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-display text-xs font-extrabold text-[#1C1917] truncate">
                          {isZh ? decor.zhName : decor.name}
                        </span>
                        {isLockedExclusive ? (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-[#E7E5E4] px-1.5 py-0.5 text-[9px] font-extrabold text-[#57534E] shrink-0">
                            <Lock className="h-2.5 w-2.5" />
                            <span>7d</span>
                          </span>
                        ) : isPlaced ? (
                          <span className="rounded-full bg-[#4338CA] px-1.5 py-0.5 text-[9px] font-extrabold text-white shrink-0">
                            {t('ON', '已擺')}
                          </span>
                        ) : hasCrownUnlock ? (
                          <span className="rounded-full bg-[#F59E0B] px-1.5 py-0.5 text-[9px] font-extrabold text-[#1C1917] shrink-0">
                            👑
                          </span>
                        ) : isBoutiqueOwned ? (
                          <span className="rounded-full bg-[#FEF3C7] border border-[#F59E0B] px-1.5 py-0.5 text-[9px] font-extrabold text-[#92400E] shrink-0">
                            ✨
                          </span>
                        ) : null}
                      </div>
                      <p className="text-[10px] font-bold text-[#78716C] truncate">
                        {isLockedExclusive
                          ? t('7-Day Adventure Unlock', '7 天尋寶地圖限定')
                          : isZh
                            ? decor.name
                            : decor.zhName}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div
            data-testid="room-boutique-shop-grid"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5"
          >
            {BOUTIQUE_SHOP_DECOR_ITEMS.map((decor) => {
              const isOwned = unlockedRewardSet.has(decor.id);
              const isPlaced = activeDecorIds.includes(decor.id);
              const isAtLimit = !isPlaced && activeDecorIds.length >= CRITTER_ROOM_MAX_DECOR;
              const costTokens = decor.shopCostTokens ?? 60;
              const costDust = decor.shopCostDust ?? 12;
              const canAffordTokens = player.tokens >= costTokens;
              const canAffordDust = (player.starDust ?? 0) >= costDust;

              return (
                <div
                  key={decor.id}
                  data-testid={`boutique-card-${decor.id}`}
                  className={`rounded-2xl border-2 p-3 flex flex-col justify-between gap-2.5 ${
                    isOwned
                      ? 'border-[#10B981] bg-[#ECFDF5]/60'
                      : 'border-[#E5DFD3] bg-[#FFFDF9]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[#EAE2D3] bg-[#FAF7F2]">
                      <img
                        src={getRoomDecorImageUrl(decor.id)}
                        alt={decor.zhName}
                        loading="lazy"
                        decoding="async"
                        className="h-12 w-12 object-contain drop-shadow-[0_2px_2px_rgba(74,52,38,0.22)]"
                      />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-sm font-extrabold text-[#1C1917] truncate">
                        {isZh ? decor.zhName : decor.name}
                      </p>
                      <p className="text-[11px] font-bold text-[#78716C] truncate">
                        {isZh ? decor.name : decor.zhName}
                      </p>
                    </div>
                  </div>

                  {isOwned ? (
                    <button
                      type="button"
                      disabled={isAtLimit}
                      onClick={() => {
                        onToggleRoomDecor?.(decor.id);
                        audioService.playToken();
                      }}
                      className={`qv-btn min-h-[44px] w-full rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold disabled:opacity-50 ${
                        isPlaced
                          ? 'border-[#4338CA] bg-[#EEF2FF] text-[#3730A3]'
                          : 'border-[#059669] bg-white text-[#047857]'
                      }`}
                    >
                      {isPlaced
                        ? t('✅ Placed in Room (Tap to Hide)', '✅ 已擺進小屋（點選收起）')
                        : isAtLimit
                          ? t('Owned (Room Full 6/6)', '已擁有（擺飾已滿 6/6）')
                          : t('✨ Place in Room', '✨ 立即擺進小屋')}
                    </button>
                  ) : (
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        data-testid={`buy-decor-tokens-${decor.id}`}
                        disabled={!canAffordTokens || !onBuyRoomDecor}
                        onClick={() => handleBuyDecor(decor.id, 'tokens')}
                        className="qv-btn min-h-[44px] rounded-xl border-2 border-[#D97706] bg-[#FEF3C7] px-2 py-1.5 text-xs font-extrabold text-[#92400E] tabular-nums disabled:opacity-45"
                      >
                        🪙 {costTokens}
                      </button>
                      <button
                        type="button"
                        data-testid={`buy-decor-dust-${decor.id}`}
                        disabled={!canAffordDust || !onBuyRoomDecor}
                        onClick={() => handleBuyDecor(decor.id, 'starDust')}
                        className="qv-btn min-h-[44px] rounded-xl border-2 border-[#7C3AED] bg-[#F5F3FF] px-2 py-1.5 text-xs font-extrabold text-[#6D28D9] tabular-nums disabled:opacity-45"
                      >
                        ✨ {costDust} {t('Dust', '星塵')}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
