import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Coins,
  Cookie,
  Crown,
  Heart,
  HelpCircle,
  Home,
  Lock,
  Moon,
  Music,
  Plus,
  Search,
  Sparkles,
  Sun,
  Trash2,
  Volume2,
  Wand2,
  X,
  XCircle,
} from 'lucide-react';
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
import type { CritterRoomThemeId, PlayerState, Rarity } from '../../core/types';
import { CollectibleArt } from '../artwork/CollectibleArt';
import {
  CRITTER_ROOM_THEMES,
  CritterRoomBackdrop,
  ROOM_DECOR_ITEMS,
  ROOM_MAGIC_TOYS,
  ROOM_SLOT_POSITIONS,
} from '../artwork/CritterRoomArt';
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
  'Cozy room! 我最喜歡這個秘密基地了！',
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
}) => {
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

  const careLockRef = useRef(false);
  const quizLockRef = useRef(false);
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
    const particleTimers = particleTimersRef.current;
    return () => {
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
        if (!item.name.toLowerCase().includes(q) && !rarityLabel.includes(q)) return false;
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
    const pos = ROOM_SLOT_POSITIONS[slotIndex];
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

    const occupiedPositions = ROOM_SLOT_POSITIONS.filter((pos) => Boolean(activeSlots[pos.slotIndex]));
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
    const spots = [
      { leftPct: 36, topPct: 28 },
      { leftPct: 50, topPct: 22 },
      { leftPct: 64, topPct: 28 },
      { leftPct: 43, topPct: 42 },
      { leftPct: 57, topPct: 42 },
      { leftPct: 28, topPct: 38 },
      { leftPct: 72, topPct: 38 },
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
          `💛 ${selectedBuddy.name} loved the head pats! (Already earned daily pet XP — try Treats or Pop-Quiz!)${dustText}`,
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
      spawnSlotBurst(selectedBuddy.slotIndex, res.starDustAwarded ? ['👑', treat.emoji, '✨'] : [treat.emoji, '😋', '✨']);
      const dustText = res.starDustAwarded ? ` 👑 Lv.5 Gift: +${res.starDustAwarded} Star Dust!` : '';
      if (res.leveledUp) {
        audioService.playChest();
        setCareNotice(
          `${treat.emoji} Fed ${treat.name}! Friendship +${res.xpGained} ♥ → Lv.${res.newLevel}!${res.tokensAwarded > 0 ? ` +${res.tokensAwarded} Bonus Tokens!` : ''}${dustText}`,
        );
      } else {
        if ((res.starDustAwarded ?? 0) > 0) audioService.playChest();
        else audioService.playCorrect(3);
        setCareNotice(`${treat.emoji} ${selectedBuddy.name} loved ${treat.name}! Friendship +${res.xpGained} ♥${dustText}`);
      }
    }
    releaseCareLockSoon();
  };

  const startPopQuiz = () => {
    if (!selectedBuddy) return;
    quizSeedRef.current += 1;
    const q = buildCritterPopQuiz(player, Date.now() + quizSeedRef.current * 37);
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

  const activeBuddyFriendship = selectedBuddy
    ? getFriendshipProgress(player.critterFriendship?.[selectedBuddy.collectibleId]?.xp ?? 0)
    : null;
  const activeBuddyBattleBonus = selectedBuddy
    ? getCritterFriendshipBattleBonus(selectedBuddy.collectibleId, player.critterFriendship)
    : null;

  return (
    <div className="space-y-3">
      {/* Compact Header + Daily Care Status + Single-Row Horizontal 8-Room Switcher */}
      <div className="rounded-3xl border-2 border-[#E5DFD3] bg-white p-3.5 sm:p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#1C1917] flex items-center gap-2">
              <Home className="h-5 w-5 text-[#DB2777] shrink-0" />
              <span>My Critter Room</span>
            </h2>
            <p className="text-xs font-semibold text-[#57534E]">
              8 cozy rooms · Reach Lv.5 Friendship for a Golden Crown, +15 Star Dust &amp; Arcade battle boosts!
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF7ED] border border-[#FDBA74] px-2.5 py-1 text-xs font-extrabold text-[#C2410C] tabular-nums">
              <Cookie className="h-3.5 w-3.5" />
              Treats {dailyStatus.treatsRemaining}/{dailyStatus.treatsTotal}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] border border-[#F59E0B] px-2.5 py-1 text-xs font-extrabold text-[#B45309] tabular-nums">
              <Coins className="h-3.5 w-3.5 text-[#D97706]" />
              Today {dailyStatus.tokensEarnedToday}/{dailyStatus.dailyTokenCap}
            </span>
            <span
              data-testid="room-quiz-xp-badge"
              className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] px-2.5 py-1 text-xs font-extrabold text-[#1D4ED8] tabular-nums"
            >
              Quiz XP {dailyStatus.quizXpEarnedToday}/{dailyStatus.quizXpCap}
            </span>
            <span className="rounded-full bg-[#FDF2F8] border border-[#F9A8D4] px-2.5 py-1 text-xs font-extrabold text-[#BE185D] tabular-nums">
              Buddies {placedCount}/{CRITTER_ROOM_SLOT_COUNT}
            </span>
          </div>
        </div>

        {/* Sleek Single-Row Horizontal 8-Room Theme Bar (keeps entire room SVG above the fold on iPad!) */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {CRITTER_ROOM_THEMES.map((theme) => {
            const isSelected = theme.id === activeTheme.id;
            const stats = roomOccupancyByTheme[theme.id];
            return (
              <button
                key={theme.id}
                type="button"
                title={theme.zhName}
                onClick={() => handleSwitchTheme(theme.id)}
                className={`qv-btn shrink-0 inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border-2 px-3 py-1.5 text-left transition-all ${
                  isSelected
                    ? 'border-[#1C1917] shadow-[0_3px_0_#1C1917]'
                    : 'border-[#E5DFD3] bg-[#FAF8F4]'
                }`}
                style={isSelected ? { backgroundColor: theme.badgeBg } : undefined}
              >
                <span className="text-base shrink-0">{theme.emoji}</span>
                <span className="font-display text-xs font-extrabold text-[#1C1917] whitespace-nowrap">
                  {theme.name}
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
      </div>

      {/* Interactive Buddy Care & Bilingual Pop-Quiz Card (above the stage so nothing is covered) */}
      {selectedBuddy && activeBuddyFriendship && (
        <div className="rounded-3xl border-2 border-[#1C1917] bg-white p-4 shadow-[0_4px_0_#1C1917] space-y-3">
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
                    ? ' SOULMATE'
                    : ` (${activeBuddyFriendship.xp}/${activeBuddyFriendship.nextThreshold})`}
                </span>
                {activeBuddyBattleBonus && activeBuddyBattleBonus.bossAtkBonus > 0 && (
                  <span
                    data-testid="room-lv5-aura-badge"
                    className="inline-flex items-center gap-1 rounded-full border border-[#F59E0B] bg-[#FFFBEB] px-2.5 py-0.5 text-[11px] font-extrabold text-[#92400E]"
                  >
                    ⚔️ +{activeBuddyBattleBonus.bossAtkBonus} Boss ATK · +
                    {Math.round((activeBuddyBattleBonus.towerMultiplier - 1) * 100)}% Tower PWR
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
                className="qv-btn min-h-[38px] rounded-xl border border-[#C7D2FE] bg-[#EEF2FF] px-3 py-1.5 text-xs font-extrabold text-[#4338CA]"
              >
                Swap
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
                className="qv-btn inline-flex h-[38px] w-[38px] items-center justify-center rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]"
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
                className="qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 border-[#F472B6] bg-[#FDF2F8] px-3 py-1.5 text-xs font-extrabold text-[#BE185D]"
              >
                <Heart className="h-3.5 w-3.5 fill-current" />
                <span>Pet</span>
              </button>
            )}

            {onFeedCritterTreat &&
              ROOM_TREATS.map((treat) => (
                <button
                  key={treat.id}
                  type="button"
                  disabled={dailyStatus.treatsRemaining <= 0}
                  onClick={() => handleFeed(treat)}
                  className="qv-btn inline-flex min-h-[40px] items-center gap-1 rounded-xl border-2 border-[#FDBA74] bg-[#FFF7ED] px-2.5 py-1.5 text-xs font-extrabold text-[#9A3412] disabled:opacity-45"
                >
                  <span>{treat.emoji}</span>
                  <span>{treat.name}</span>
                </button>
              ))}

            {onAnswerRoomPopQuiz && (
              <button
                type="button"
                onClick={startPopQuiz}
                className="qv-arcade-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 border-[#1C1917] bg-[#2563EB] px-3.5 py-1.5 font-display text-xs font-extrabold text-white"
                style={{ borderBottomColor: '#1E3A8A' }}
              >
                <HelpCircle className="h-3.5 w-3.5" />
                <span>Pop-Quiz! (+5)</span>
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
                  <span className="rounded-full bg-[#2563EB] px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                    {activeQuiz.subject === 'english' ? '📘 English Pop-Quiz' : '🏮 中文驚喜小考'}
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
                    className="qv-btn inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#93C5FD] bg-white text-[#1D4ED8]"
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
                    className="qv-btn min-h-[34px] rounded-lg border border-[#BFDBFE] bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#1E40AF]"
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
                  return (
                    <button
                      key={`${activeQuiz.id}-${idx}`}
                      type="button"
                      disabled={answered}
                      onClick={() => handleAnswerPopQuiz(idx)}
                      className={`qv-btn min-h-[44px] rounded-xl border-2 px-3 py-2 text-left text-xs sm:text-sm font-extrabold transition-colors flex items-center justify-between gap-2 ${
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
                  );
                })}
              </div>

              {quizFeedback && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white border border-[#BFDBFE] px-3 py-2">
                  <span className="text-xs font-extrabold text-[#1C1917]">{quizFeedback}</span>
                  <button
                    type="button"
                    onClick={startPopQuiz}
                    className="qv-btn shrink-0 min-h-[34px] rounded-lg border border-[#1C1917] bg-[#FEF3C7] px-2.5 py-1 text-xs font-extrabold text-[#92400E]"
                  >
                    Next Question →
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Room Interactive Controls Bar: Cozy Night Lights, Party Dance, Theme Magic Toy */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#E5DFD3] bg-[#FFFDF9] px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="room-lights-toggle"
            aria-pressed={cozyLights}
            onClick={handleToggleCozyLights}
            className={`qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold transition-all ${
              cozyLights
                ? 'border-[#1C1917] bg-[#312E81] text-[#FEF08A] shadow-[0_2px_0_#1C1917]'
                : 'border-[#E5DFD3] bg-white text-[#1C1917] hover:bg-[#EEF2FF]'
            }`}
          >
            {cozyLights ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5 text-[#4F46E5]" />}
            <span>{cozyLights ? 'Daylight' : 'Night Lights'}</span>
          </button>

          <button
            type="button"
            data-testid="room-party-btn"
            aria-pressed={partyMode}
            onClick={handleStartParty}
            className={`qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold transition-all ${
              partyMode
                ? 'border-[#1C1917] bg-[#EC4899] text-white shadow-[0_2px_0_#1C1917]'
                : 'border-[#F9A8D4] bg-[#FDF2F8] text-[#BE185D] hover:bg-[#FCE7F3]'
            }`}
          >
            <Music className="h-3.5 w-3.5" />
            <span>{partyMode ? 'Party Dancing!' : 'Party Dance'}</span>
          </button>

          <button
            type="button"
            data-testid="room-magic-btn"
            onClick={handleTriggerMagicToy}
            className="qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 border-[#FCD34D] bg-[#FFFBEB] px-3 py-1.5 text-xs font-extrabold text-[#B45309] hover:bg-[#FEF3C7]"
          >
            <Wand2 className="h-3.5 w-3.5" />
            <span>
              {activeMagicToy.emoji} {activeMagicToy.label}
            </span>
          </button>
        </div>

        <span className="text-[11px] font-bold text-[#78716C]">
          ✨ Tap the room window for magic too!
        </span>
      </div>

      {roomNotice && (
        <div
          data-testid="room-interactive-notice"
          className="rounded-2xl border-2 border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2 text-xs sm:text-sm font-extrabold text-[#92400E]"
        >
          {roomNotice}
        </div>
      )}

      {/* Interactive Room Stage */}
      <div className="relative overflow-hidden rounded-3xl border-3 border-[#1C1917] shadow-[0_6px_0_#1C1917] aspect-[16/10] sm:aspect-[16/9] select-none">
        <CritterRoomBackdrop
          themeId={activeTheme.id}
          decorIds={activeDecorIds}
          cozyLights={cozyLights}
          partyMode={partyMode}
        />

        {/* Clickable Center Window Hotspot (strictly z-[5] below z-10 critter slots so slots are never blocked) */}
        <button
          type="button"
          data-testid="room-window-hotspot"
          onClick={handleTriggerMagicToy}
          aria-label={`${activeMagicToy.zhLabel} (${activeMagicToy.label})`}
          title={`點窗戶試試：${activeMagicToy.zhLabel}`}
          style={{ left: '50%', top: '26%', width: '16%', height: '24%' }}
          className="absolute -translate-x-1/2 -translate-y-1/2 z-[5] rounded-full bg-transparent hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/90 transition-colors cursor-pointer"
        />

        {/* 8 Interactive Placement Slots */}
        {ROOM_SLOT_POSITIONS.map((pos) => {
          const cid = activeSlots[pos.slotIndex] ?? null;
          const item = cid ? getCollectibleById(cid) : null;
          const isShiny = Boolean(cid && (player.vault[cid] ?? 0) > 0 && player.shinyVault?.[cid]);
          const isBouncing = selectedBuddy?.slotIndex === pos.slotIndex;
          const isPickingThis = pickingSlot === pos.slotIndex;
          const buddyLvl = cid
            ? getFriendshipProgress(player.critterFriendship?.[cid]?.xp ?? 0).level
            : 1;
          const isLv5 = buddyLvl >= 5;

          return (
            <button
              key={pos.slotIndex}
              type="button"
              onClick={() => {
                if (cid && item) {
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
              style={{
                left: `${pos.leftPct}%`,
                top: `${pos.topPct}%`,
              }}
              className={`absolute -translate-x-1/2 z-10 flex flex-col items-center justify-center transition-transform duration-200 ${
                isBouncing
                  ? 'scale-95 sm:scale-110 -translate-y-[60%]'
                  : 'scale-[0.82] sm:scale-100 -translate-y-1/2 hover:scale-90 sm:hover:scale-105'
              }`}
            >
              {cid && item ? (
                <div
                  className={partyMode ? 'qv-critter-party' : 'qv-critter-idle'}
                  style={{ animationDelay: `${(pos.slotIndex % 4) * 0.35}s` }}
                >
                  <div
                    data-testid={isLv5 ? `room-slot-lv5-${cid}` : undefined}
                    className={`relative rounded-2xl p-1 ${
                      isLv5
                        ? 'bg-gradient-to-b from-[#FEF9C3]/95 to-[#FEF3C7]/90 ring-2 ring-[#D97706] shadow-[0_0_20px_rgba(245,158,11,0.8)]'
                        : isShiny
                          ? 'bg-[#FFFBEB]/90 ring-2 ring-[#F59E0B] shadow-[0_0_16px_rgba(251,191,36,0.7)]'
                          : 'bg-white/60 backdrop-blur-[1px] shadow-[0_4px_10px_rgba(28,25,23,0.12)]'
                    }`}
                  >
                    <CollectibleArt id={cid} size={58} shiny={isShiny} />
                    {isLv5 && (
                      <span
                        aria-hidden="true"
                        className="absolute -left-1.5 -top-2 inline-flex h-5 w-5 items-center justify-center rounded-full border border-[#1C1917] bg-[#F59E0B] text-[10px] shadow-xs"
                      >
                        👑
                      </span>
                    )}
                    {isShiny && (
                      <Sparkles className="absolute -right-1 -top-1 h-4 w-4 text-[#F59E0B] fill-[#FDE047]" />
                    )}
                    <span
                      className={`absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full border border-[#1C1917] px-1.5 py-0.2 text-[9px] font-extrabold whitespace-nowrap ${
                        isLv5 ? 'bg-[#FEF08A] text-[#78350F]' : 'bg-[#FDF2F8] text-[#BE185D]'
                      }`}
                    >
                      {isLv5 ? '👑Lv.5' : `♥Lv.${buddyLvl}`}
                    </span>
                  </div>
                </div>
              ) : (
                <div
                  className={`flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl border-2 border-dashed transition-colors ${
                    isPickingThis
                      ? 'border-[#1C1917] bg-[#FEF3C7] text-[#1C1917]'
                      : 'border-white/90 bg-black/20 text-white hover:bg-black/35'
                  }`}
                >
                  <Plus className="h-5 w-5" />
                </div>
              )}
            </button>
          );
        })}

        {/* Floating Emoji Particle Bursts Layer */}
        {burstParticles.length > 0 && (
          <div
            data-testid="room-particle-layer"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
          >
            {burstParticles.map((particle) => (
              <span
                key={particle.id}
                className="qv-particle-pop absolute -translate-x-1/2 -translate-y-1/2 text-xl sm:text-2xl drop-shadow-[0_2px_2px_rgba(0,0,0,0.25)]"
                style={{
                  left: `${particle.leftPct}%`,
                  top: `${particle.topPct}%`,
                  animationDelay: `${particle.delayMs}ms`,
                }}
              >
                {particle.emoji}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Tap-to-Place Critter Drawer */}
      {pickingSlot !== null && (
        <div className="rounded-3xl border-3 border-[#1C1917] bg-white p-4 sm:p-5 shadow-[0_5px_0_#1C1917] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-extrabold text-[#1C1917]">
                Choose a Critter for {activeTheme.name} Spot #{pickingSlot + 1}
              </h3>
              <p className="text-xs font-semibold text-[#78716C]">
                Each critter lives in 1 room at a time. Unhoused buddies appear first — tap a buddy from another room to move them here!
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPickingSlot(null)}
              className="qv-btn inline-flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#E5DFD3] bg-[#FAF8F4] text-[#57534E]"
              aria-label="Close critter picker"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {ownedItems.length === 0 ? (
            <div className="rounded-2xl bg-[#FAF8F4] border border-[#E5DFD3] p-4 text-center text-sm font-bold text-[#78716C]">
              You haven’t collected any critters yet! Open Mystery Packs in the Market first 🎁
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
                      aria-label="Search owned critters for room"
                      placeholder="Search owned critters by name or rarity..."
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
                    <span>Unhoused Only ({unhousedOwnedCount})</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-extrabold text-[#78716C]">Rarity:</span>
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
                      <span>Reset</span>
                    </button>
                  )}
                </div>
              </div>

              {pickerItems.length === 0 ? (
                <div className="rounded-2xl bg-[#FAF8F4] border border-[#E5DFD3] p-4 text-center space-y-2">
                  <p className="text-xs sm:text-sm font-bold text-[#78716C]">
                    No owned critters match these filters!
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
                    Show All {ownedItems.length} Owned Critters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2.5 max-h-72 overflow-y-auto pr-1">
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
                            ? `Currently in ${otherRoomTheme.name} — tap to move to ${activeTheme.name}`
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
                          <CollectibleArt id={item.id} size={46} shiny={isShiny} />
                        </div>
                        <p className="mt-1 truncate text-xs font-extrabold text-[#1C1917]">
                          {item.name}
                        </p>
                        <div className="mt-1 flex items-center justify-center">
                          {inThisRoomSlot !== -1 ? (
                            <span className="rounded-full bg-[#EEF2FF] px-2 py-0.5 text-[9px] font-extrabold text-[#4338CA]">
                              Here #{inThisRoomSlot + 1}
                            </span>
                          ) : otherRoomTheme ? (
                            <span
                              data-testid={`picker-resident-badge-${item.id}`}
                              className="max-w-full truncate rounded-full border border-[#FDBA74] bg-[#FFF7ED] px-1.5 py-0.5 text-[9px] font-extrabold text-[#C2410C]"
                            >
                              {otherRoomTheme.emoji} In {otherRoomTheme.name}
                            </span>
                          ) : (
                            <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[9px] font-extrabold text-[#047857]">
                              Unhoused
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
      )}

      {/* Furniture & Decor Stickers Drawer (16 items, max 6 active per room) */}
      <div className="rounded-3xl border-2 border-[#E5DFD3] bg-white p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-extrabold text-[#1C1917]">
              ✨ Room Decor Stickers ({ROOM_DECOR_ITEMS.length})
            </h3>
            <p className="text-xs font-semibold text-[#78716C]">
              Decorating {activeTheme.name} · Place up to {CRITTER_ROOM_MAX_DECOR} animated stickers per room (includes 4 Adventure Map exclusives!)
            </p>
          </div>
          <span className="rounded-full bg-[#EEF2FF] border border-[#C7D2FE] px-2.5 py-0.5 text-xs font-extrabold text-[#4338CA] tabular-nums">
            {activeDecorIds.length} / {CRITTER_ROOM_MAX_DECOR}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
          {ROOM_DECOR_ITEMS.map((decor) => {
            const isPlaced = activeDecorIds.includes(decor.id);
            const isLockedExclusive = Boolean(decor.adventureReward && !unlockedRewardSet.has(decor.id));
            const isAtLimit = !isPlaced && activeDecorIds.length >= CRITTER_ROOM_MAX_DECOR;
            const hasCrownUnlock = Boolean(decor.adventureReward && unlockedRewardSet.has(decor.id));
            return (
              <button
                key={decor.id}
                type="button"
                disabled={isLockedExclusive || isAtLimit}
                title={isLockedExclusive ? 'Complete the 7-Day Adventure Map to unlock!' : decor.zhName}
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
                      : hasCrownUnlock
                        ? 'border-[#F59E0B] bg-[#FFFBEB]'
                        : 'border-[#E5DFD3] bg-[#FAF8F4]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="flex items-center gap-1.5 min-w-0">
                    <span className="text-base shrink-0">{decor.emoji}</span>
                    <span className="font-display text-xs font-extrabold text-[#1C1917] truncate">
                      {decor.name}
                    </span>
                  </span>
                  {isLockedExclusive ? (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-[#E7E5E4] px-1.5 py-0.5 text-[9px] font-extrabold text-[#57534E] shrink-0">
                      <Lock className="h-2.5 w-2.5" />
                      <span>7d</span>
                    </span>
                  ) : isPlaced ? (
                    <span className="rounded-full bg-[#4338CA] px-1.5 py-0.5 text-[9px] font-extrabold text-white shrink-0">
                      ON
                    </span>
                  ) : hasCrownUnlock ? (
                    <span className="rounded-full bg-[#F59E0B] px-1.5 py-0.5 text-[9px] font-extrabold text-[#1C1917] shrink-0">
                      👑
                    </span>
                  ) : null}
                </div>
                <p className="text-[10px] font-bold text-[#78716C] truncate">
                  {isLockedExclusive ? '7-Day Adventure Unlock' : decor.zhName}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
