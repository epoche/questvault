import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Coins,
  Crown,
  Dices,
  Home,
  Lock,
  Search,
  Sparkles,
  Star,
  Trophy,
  UserCheck,
  Wand2,
  X,
} from 'lucide-react';
import { getClaimableAchievementCount } from '../../core/achievements';
import {
  FUSE_COPIES_REQUIRED,
  FUSE_NEXT_RARITY,
  getCritterRoomAssignments,
  getExtraDuplicateCountByRarity,
  getMeltStarDustValue,
  isTargetRarityFullyOwned,
  MAX_FAVORITE_COLLECTIBLES,
  SHINY_CRAFT_COPIES_REQUIRED,
  STAR_DUST_WISH_COST,
} from '../../core/economy';
import {
  COLLECTIBLES,
  getCollectibleById,
  getCollectiblesByPack,
  MYSTERY_PACKS,
  PACK_CATEGORIES,
  RARITY_CONFIGS,
  RARITY_ORDER,
} from '../../core/packs';
import { CRITTER_ROOM_THEMES } from '../../core/roomCatalog';
import { getClassicPackZhAlias } from '../../core/packSearchAliases';
import type {
  Collectible,
  CritterRoomThemeId,
  PackCategory,
  PackId,
  PlayerState,
  Rarity,
} from '../../core/types';
import type { CritterCareResult, RoomTreatItem } from '../../core/critterCare';
import type { ClaimDailyCritterQuestResult } from '../../core/critterDailyQuest';
import type {
  BuyRoomDecorResult,
  RoomShopCurrency,
  SaveRoomPresetResult,
} from '../../core/roomShop';
import { AchievementWall } from '../components/AchievementWall';
import {
  CollectibleArtWindow,
  getVaultCollectorCardStyle,
  RARITY_CARD_VISUALS,
} from '../components/CollectibleCardFrame';
import { CritterRoomPanel } from '../components/CritterRoomPanel';
import { StorybookCardInspectModal } from '../components/StorybookCardInspectModal';
import { useChildLabels } from '../i18n/ChildLangContext';

interface VaultViewProps {
  player: PlayerState;
  showZhuyin?: boolean;
  onToggleZhuyin?: () => void;
  onEquipAvatar: (collectibleId: string) => void;
  onSellDuplicate: (collectibleId: string) => void;
  onCraftShiny: (collectibleId: string) => void;
  onMeltForStarDust: (collectibleId: string) => void;
  onWishUnlock: (collectibleId: string) => boolean;
  onFuseFiveUp: (sourceRarity: Rarity) => { awarded: Collectible; isNew: boolean } | null;
  onToggleFavorite: (collectibleId: string) => void;
  onClaimAchievement?: (achievementId: string) => boolean;
  onUpdateRoomTheme?: (themeId: CritterRoomThemeId) => void;
  onPlaceRoomCritter?: (slotIndex: number, collectibleId: string | null) => void;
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

type PackFilter = 'all' | 'owned' | 'shiny' | 'unowned' | 'favorites' | 'craftable' | PackId;
type VaultSortMode = 'default' | 'rarity-desc' | 'count-desc';

const VAULT_PAGE_SIZE = 24;
const FUSE_SOURCE_RARITIES: Rarity[] = ['common', 'uncommon', 'rare', 'epic'];
const RARITY_RANK: Record<Rarity, number> = {
  common: 0,
  uncommon: 1,
  rare: 2,
  epic: 3,
  legendary: 4,
  chroma: 5,
};
const COLLECTIBLE_INDEX_BY_ID = new Map<string, number>(
  COLLECTIBLES.map((item, idx) => [item.id, idx]),
);

export const VaultView: React.FC<VaultViewProps> = ({
  player,
  showZhuyin,
  onToggleZhuyin,
  onEquipAvatar,
  onSellDuplicate,
  onCraftShiny,
  onMeltForStarDust,
  onWishUnlock,
  onFuseFiveUp,
  onToggleFavorite,
  onClaimAchievement,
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
  const [vaultSection, setVaultSection] = useState<'collection' | 'room' | 'achievements'>('collection');
  const [categoryFilter, setCategoryFilter] = useState<'all' | PackCategory>('all');
  const [filter, setFilter] = useState<PackFilter>('all');
  const [ownedOnly, setOwnedOnly] = useState(false);
  const [selectedRarities, setSelectedRarities] = useState<Rarity[]>([]);
  const [sortMode, setSortMode] = useState<VaultSortMode>('default');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleLimit, setVisibleLimit] = useState(VAULT_PAGE_SIZE);
  const [studioOpen, setStudioOpen] = useState(false);
  const [studioBanner, setStudioBanner] = useState<string | null>(null);
  const [pendingFuseWarning, setPendingFuseWarning] = useState<Rarity | null>(null);
  const [inspectedStorybookId, setInspectedStorybookId] = useState<string | null>(null);
  const claimableAchievements = getClaimableAchievementCount(player);

  useEffect(() => {
    setVisibleLimit(VAULT_PAGE_SIZE);
  }, [categoryFilter, filter, ownedOnly, selectedRarities, sortMode, searchQuery]);

  const starDust = player.starDust ?? 0;
  const favoriteIds = player.favoriteCollectibleIds ?? [];
  const favoriteItems = favoriteIds
    .map((id) => getCollectibleById(id))
    .filter((c): c is Collectible => Boolean(c && (player.vault[c.id] ?? 0) > 0));

  const packNameById = useMemo(
    () => new Map(MYSTERY_PACKS.map((p) => [p.id, p.name.toLowerCase()])),
    [],
  );
  const themeById = useMemo(
    () => new Map(CRITTER_ROOM_THEMES.map((t) => [t.id, t])),
    [],
  );
  const roomAssignments = useMemo(
    () => getCritterRoomAssignments(player.critterRoom),
    [player.critterRoom],
  );

  const toggleRarityFilter = (rarity: Rarity) => {
    setSelectedRarities((prev) =>
      prev.includes(rarity) ? prev.filter((r) => r !== rarity) : [...prev, rarity],
    );
  };

  const categoryPacks =
    categoryFilter === 'all'
      ? MYSTERY_PACKS
      : MYSTERY_PACKS.filter((p) => p.category === categoryFilter);

  const craftableCount = COLLECTIBLES.filter(
    (item) =>
      (player.vault[item.id] ?? 0) >= SHINY_CRAFT_COPIES_REQUIRED &&
      !player.shinyVault?.[item.id],
  ).length;

  const readyFuseCount = FUSE_SOURCE_RARITIES.filter(
    (r) => getExtraDuplicateCountByRarity(player, r) >= FUSE_COPIES_REQUIRED,
  ).length;

  const rawCategoryItems =
    filter === 'shiny'
      ? COLLECTIBLES.filter((item) => Boolean(player.shinyVault?.[item.id]))
      : filter === 'owned'
        ? COLLECTIBLES.filter((item) => (player.vault[item.id] ?? 0) > 0)
        : filter === 'unowned'
          ? COLLECTIBLES.filter((item) => (player.vault[item.id] ?? 0) === 0)
          : filter === 'favorites'
            ? COLLECTIBLES.filter((item) => favoriteIds.includes(item.id) && (player.vault[item.id] ?? 0) > 0)
            : filter === 'craftable'
              ? COLLECTIBLES.filter(
                  (item) =>
                    (player.vault[item.id] ?? 0) >= SHINY_CRAFT_COPIES_REQUIRED &&
                    !player.shinyVault?.[item.id],
                )
              : filter === 'all'
                ? categoryFilter === 'all'
                  ? COLLECTIBLES
                  : COLLECTIBLES.filter((item) => categoryPacks.some((p) => p.id === item.packId))
                : COLLECTIBLES.filter((item) => item.packId === filter);

  const baseItems =
    ownedOnly && filter !== 'unowned'
      ? rawCategoryItems.filter((item) => (player.vault[item.id] ?? 0) > 0)
      : rawCategoryItems;

  const trimmedQuery = searchQuery.trim().toLowerCase();
  const searchedItems = trimmedQuery
    ? baseItems.filter((item) => {
        const packName = packNameById.get(item.packId) ?? '';
        const packZhAlias = getClassicPackZhAlias(item.packId).toLowerCase();
        const rarityLabel = RARITY_CONFIGS[item.rarity].label.toLowerCase();
        const zhName = item.lore?.zhName.toLowerCase() ?? '';
        const originTag = item.lore?.originTag.toLowerCase() ?? '';
        return (
          item.name.toLowerCase().includes(trimmedQuery) ||
          zhName.includes(trimmedQuery) ||
          originTag.includes(trimmedQuery) ||
          packName.includes(trimmedQuery) ||
          packZhAlias.includes(trimmedQuery) ||
          rarityLabel.includes(trimmedQuery) ||
          item.tagline.toLowerCase().includes(trimmedQuery)
        );
      })
    : baseItems;

  const rarityCounts: Record<Rarity, number> = {
    common: 0,
    uncommon: 0,
    rare: 0,
    epic: 0,
    legendary: 0,
    chroma: 0,
  };
  for (const item of searchedItems) {
    rarityCounts[item.rarity] += 1;
  }

  const rarityFilteredItems =
    selectedRarities.length > 0
      ? searchedItems.filter((item) => selectedRarities.includes(item.rarity))
      : searchedItems;

  const visibleItems =
    sortMode === 'default'
      ? rarityFilteredItems
      : [...rarityFilteredItems].sort((a, b) => {
          if (sortMode === 'rarity-desc') {
            const rankDiff = RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity];
            if (rankDiff !== 0) return rankDiff;
            const ownedDiff =
              ((player.vault[b.id] ?? 0) > 0 ? 1 : 0) - ((player.vault[a.id] ?? 0) > 0 ? 1 : 0);
            if (ownedDiff !== 0) return ownedDiff;
            const shinyDiff =
              (player.shinyVault?.[b.id] ? 1 : 0) - (player.shinyVault?.[a.id] ? 1 : 0);
            if (shinyDiff !== 0) return shinyDiff;
          } else {
            const countDiff = (player.vault[b.id] ?? 0) - (player.vault[a.id] ?? 0);
            if (countDiff !== 0) return countDiff;
            const rankDiff = RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity];
            if (rankDiff !== 0) return rankDiff;
          }
          return (COLLECTIBLE_INDEX_BY_ID.get(a.id) ?? 0) - (COLLECTIBLE_INDEX_BY_ID.get(b.id) ?? 0);
        });

  const pagedItems = visibleItems.slice(0, visibleLimit);
  const remainingCount = Math.max(0, visibleItems.length - pagedItems.length);

  const totalDiscovered = COLLECTIBLES.filter((c) => (player.vault[c.id] ?? 0) > 0).length;
  const totalShiny = COLLECTIBLES.filter((c) => Boolean(player.shinyVault?.[c.id])).length;
  const isSpecialFilter =
    filter === 'shiny' ||
    filter === 'owned' ||
    filter === 'unowned' ||
    filter === 'favorites' ||
    filter === 'craftable';
  const showPackSubPills = categoryFilter !== 'all' && !isSpecialFilter;

  const handleFuseClick = (sourceRarity: Rarity) => {
    if (isTargetRarityFullyOwned(player, sourceRarity) && pendingFuseWarning !== sourceRarity) {
      setPendingFuseWarning(sourceRarity);
      return;
    }
    setPendingFuseWarning(null);
    const res = onFuseFiveUp(sourceRarity);
    if (!res) return;
    const rarityLabel = RARITY_CONFIGS[res.awarded.rarity].label;
    setStudioOpen(true);
    setStudioBanner(
      res.isNew
        ? t(
            `🎉 Fused 5→1! NEW ${rarityLabel} unlocked: ${res.awarded.name}!`,
            `🎉 5→1 進階融合成功！解鎖全新 ${rarityLabel}：${res.awarded.lore?.zhName ?? res.awarded.name}！`,
          )
        : t(
            `🎉 Fused 5→1! Received ${rarityLabel}: ${res.awarded.name}!`,
            `🎉 5→1 進階融合成功！獲得 ${rarityLabel}：${res.awarded.lore?.zhName ?? res.awarded.name}！`,
          ),
    );
  };

  const handleWishClick = (item: Collectible) => {
    const ok = onWishUnlock(item.id);
    if (!ok) return;
    setStudioOpen(true);
    setStudioBanner(
      t(
        `✨ Star Dust Wish granted! Unlocked ${item.name} (${RARITY_CONFIGS[item.rarity].label})!`,
        `✨ 星塵許願成功！已解鎖 ${item.lore?.zhName ?? item.name}（${RARITY_CONFIGS[item.rarity].label}）！`,
      ),
    );
  };

  return (
    <div className="space-y-3.5">
      {/* Header & Stats — Hardcover Collector Binder Spine */}
      <div className="rounded-3xl border-2 border-[#E5D9C3] bg-gradient-to-r from-[#FFFDF8] via-[#FAF4E8] to-[#FFFDF8] px-4 py-3 shadow-[0_3px_0_rgba(28,25,23,0.06)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1C1917]">
            {t('Vault', '收藏圖鑑 Vault')}
          </h1>
          <span className="rounded-full border border-[#E5D9C3] bg-white px-3 py-1 text-sm font-extrabold text-[#57534E] tabular-nums">
            {totalDiscovered} / {COLLECTIBLES.length}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] border border-[#F59E0B] px-3 py-1 text-xs font-extrabold text-[#B45309] tabular-nums">
            <Sparkles className="h-3.5 w-3.5 text-[#D97706]" />
            {totalShiny} {t('Shiny', '閃卡')}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#F5F3FF] border border-[#8B5CF6] px-3 py-1 text-xs font-extrabold text-[#6D28D9] tabular-nums">
            <Wand2 className="h-3.5 w-3.5 text-[#7C3AED]" />
            {starDust} {t('Star Dust', '星塵')}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setVaultSection('collection')}
            className={`qv-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border-2 px-3.5 py-1.5 font-display text-xs sm:text-sm font-extrabold ${
              vaultSection === 'collection'
                ? 'border-[#1C1917] bg-[#1C1917] text-white'
                : 'border-[#E5DFD3] bg-white text-[#57534E]'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            <span>{t('Collection', '圖鑑收藏')}</span>
          </button>
          <button
            type="button"
            onClick={() => setVaultSection('room')}
            className={`qv-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border-2 px-3.5 py-1.5 font-display text-xs sm:text-sm font-extrabold ${
              vaultSection === 'room'
                ? 'border-[#1C1917] bg-[#DB2777] text-white'
                : 'border-[#E5DFD3] bg-white text-[#57534E]'
            }`}
          >
            <Home className="h-4 w-4" />
            <span>{t('Critter Room', '盲盒小屋')}</span>
          </button>
          <button
            type="button"
            onClick={() => setVaultSection('achievements')}
            className={`qv-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border-2 px-3.5 py-1.5 font-display text-xs sm:text-sm font-extrabold ${
              vaultSection === 'achievements'
                ? 'border-[#1C1917] bg-[#F59E0B] text-[#1C1917]'
                : 'border-[#E5DFD3] bg-white text-[#57534E]'
            }`}
          >
            <Trophy className="h-4 w-4" />
            <span>{t('Achievements', '成就牆')}</span>
            {claimableAchievements > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#E11D48] px-1.5 text-[11px] font-extrabold text-white tabular-nums">
                {claimableAchievements}
              </span>
            )}
          </button>
        </div>
      </div>

      {vaultSection === 'achievements' ? (
        <AchievementWall
          player={player}
          onClaimAchievement={(id) => onClaimAchievement?.(id) ?? false}
        />
      ) : vaultSection === 'room' ? (
        <CritterRoomPanel
          player={player}
          showZhuyin={showZhuyin}
          onToggleZhuyin={onToggleZhuyin}
          onUpdateRoomTheme={(themeId) => onUpdateRoomTheme?.(themeId)}
          onPlaceRoomCritter={(slotIdx, cid) => onPlaceRoomCritter?.(slotIdx, cid)}
          onToggleRoomDecor={(decorId) => onToggleRoomDecor?.(decorId)}
          onToggleCozyLights={onToggleCozyLights}
          onPetCritter={onPetCritter}
          onFeedCritterTreat={onFeedCritterTreat}
          onAnswerRoomPopQuiz={onAnswerRoomPopQuiz}
          onBuyRoomDecor={onBuyRoomDecor}
          onSaveRoomPreset={onSaveRoomPreset}
          onApplyRoomPreset={onApplyRoomPreset}
          onDeleteRoomPreset={onDeleteRoomPreset}
          onClaimDailyCritterQuest={onClaimDailyCritterQuest}
        />
      ) : (
        <>
          {/* 🔍 Formless Live Vault Search + Owned-Only Toggle + Duplicate Studio Pill */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label={t('Search Vault collectibles', '搜尋圖鑑中的盲盒角色')}
                placeholder={t(
                  'Search critters, themes, or rarity (e.g. Fox, 恐龍, 甜點, Chroma)...',
                  '搜尋角色、主題或稀有度（例如：珍奶、恐龍、甜點、Chroma）…',
                )}
                className="w-full min-h-[44px] rounded-2xl border-2 border-[#E5DFD3] bg-white pl-10 pr-11 py-2 text-base font-bold text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#1C1917] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label={t('Clear Vault search', '清除圖鑑搜尋')}
                  onClick={() => setSearchQuery('')}
                  className="qv-btn absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#F3EFE7] text-[#57534E]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                data-testid="vault-owned-only-toggle"
                aria-pressed={ownedOnly}
                onClick={() => {
                  const next = !ownedOnly;
                  setOwnedOnly(next);
                  if (next && filter === 'unowned') {
                    setFilter('all');
                  }
                }}
                className={`qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 px-3.5 py-2 font-display text-xs sm:text-sm font-extrabold transition-all ${
                  ownedOnly
                    ? 'border-[#1C1917] bg-[#059669] text-white shadow-[0_3px_0_#1C1917]'
                    : 'border-[#059669] bg-[#ECFDF5] text-[#047857]'
                }`}
              >
                <Check className="h-4 w-4 stroke-[3]" />
                <span>{t(`Owned Only (${totalDiscovered})`, `只看已擁有 (${totalDiscovered})`)}</span>
              </button>

              <button
                type="button"
                data-testid="vault-studio-toggle"
                aria-expanded={studioOpen}
                onClick={() => setStudioOpen((v) => !v)}
                className={`qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 px-3.5 py-2 font-display text-xs sm:text-sm font-extrabold transition-all ${
                  studioOpen
                    ? 'border-[#1C1917] bg-[#7C3AED] text-white'
                    : 'border-[#DDD6FE] bg-[#FAF5FF] text-[#6D28D9]'
                }`}
              >
                <Dices className="h-4 w-4" />
                <span>{t('Fuse Studio', '融合工坊')}</span>
                {readyFuseCount > 0 && (
                  <span className="rounded-full bg-[#F59E0B] px-1.5 py-0.5 text-[10px] font-extrabold text-[#1C1917] tabular-nums">
                    {readyFuseCount}
                  </span>
                )}
                {studioOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              </button>

              <span className="text-xs font-extrabold text-[#78716C] tabular-nums">
                {visibleItems.length} / {COLLECTIBLES.length}
              </span>
            </div>
          </div>

          {/* Single-Row Scrollable Category + Quick Filter Strip with Subtle Fade Cue */}
          <div className="relative">
            <div className="qv-no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1 pr-9">
              {PACK_CATEGORIES.map((cat) => {
                const isStorybookTab = cat.id === 'storybook';
                const active = categoryFilter === cat.id && !isSpecialFilter;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    data-testid={isStorybookTab ? 'vault-category-storybook' : undefined}
                    onClick={() => {
                      setCategoryFilter(cat.id);
                      setFilter('all');
                    }}
                    className={`qv-btn shrink-0 min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-extrabold border whitespace-nowrap ${
                      active
                        ? isStorybookTab
                          ? 'border-[#5C4033] bg-[#5C4033] text-[#FEF3C7]'
                          : 'border-[#1C1917] bg-[#1C1917] text-white'
                        : isStorybookTab
                          ? 'border-[#E5C185] bg-gradient-to-r from-[#FFFBEB] to-[#FEF3C7] text-[#92400E]'
                          : 'border-[#E5DFD3] bg-white text-[#57534E]'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  setOwnedOnly(false);
                  setFilter('unowned');
                }}
                className={`qv-btn shrink-0 inline-flex min-h-[38px] items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-extrabold border whitespace-nowrap ${
                  filter === 'unowned'
                    ? 'border-[#7C3AED] bg-[#F5F3FF] text-[#6D28D9]'
                    : 'border-[#E5DFD3] bg-white text-[#6D28D9]'
                }`}
              >
                <Wand2 className="h-3.5 w-3.5" />
                <span>
                  {t(
                    `Wish List (${COLLECTIBLES.length - totalDiscovered})`,
                    `星塵許願池 (${COLLECTIBLES.length - totalDiscovered})`,
                  )}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setFilter('shiny')}
                className={`qv-btn shrink-0 inline-flex min-h-[38px] items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-extrabold border whitespace-nowrap ${
                  filter === 'shiny'
                    ? 'border-[#D97706] bg-[#FEF3C7] text-[#92400E]'
                    : 'border-[#E5DFD3] bg-white text-[#B45309]'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{t(`Shiny (${totalShiny})`, `閃卡 (${totalShiny})`)}</span>
              </button>
              <button
                type="button"
                onClick={() => setFilter('favorites')}
                className={`qv-btn shrink-0 inline-flex min-h-[38px] items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-extrabold border whitespace-nowrap ${
                  filter === 'favorites'
                    ? 'border-[#DB2777] bg-[#FDF2F8] text-[#BE185D]'
                    : 'border-[#E5DFD3] bg-white text-[#BE185D]'
                }`}
              >
                <Star className="h-3.5 w-3.5" />
                <span>{t(`Favorites (${favoriteItems.length})`, `我的最愛 (${favoriteItems.length})`)}</span>
              </button>
              <button
                type="button"
                onClick={() => setFilter('craftable')}
                className={`qv-btn shrink-0 inline-flex min-h-[38px] items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-extrabold border whitespace-nowrap ${
                  filter === 'craftable'
                    ? 'border-[#EA580C] bg-[#FFF7ED] text-[#C2410C]'
                    : 'border-[#E5DFD3] bg-white text-[#C2410C]'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{t(`Craft 3→1 (${craftableCount})`, `合成閃卡 3→1 (${craftableCount})`)}</span>
              </button>
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-9 bg-gradient-to-l from-[#FAF7F2] via-[#FAF7F2]/85 to-transparent"
            />
          </div>

          {/* Compact Multi-Select Colored Rarity Filter Pills + Sort Switcher (fits 1 single row at 1024px iPad) */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2 rounded-2xl border border-[#E5D9C3] bg-[#FFFDF9] px-2.5 py-2 shadow-[0_2px_0_rgba(28,25,23,0.04)]">
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[11px] font-extrabold text-[#78716C] mr-0.5">
                {t('Rarity:', '稀有度：')}
              </span>
              {RARITY_ORDER.map((r) => {
                const cfg = RARITY_CONFIGS[r];
                const isSelected = selectedRarities.includes(r);
                const isChroma = r === 'chroma';
                const countInPool = rarityCounts[r];
                return (
                  <button
                    key={r}
                    type="button"
                    data-testid={`vault-rarity-filter-${r}`}
                    aria-pressed={isSelected}
                    onClick={() => toggleRarityFilter(r)}
                    className={`qv-btn inline-flex min-h-[34px] items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-extrabold border-2 whitespace-nowrap transition-all ${
                      isSelected
                        ? `border-[#1C1917] text-white shadow-[0_2px_0_#1C1917] ${isChroma ? 'qv-chroma-bg' : ''}`
                        : `border-[#E5DFD3] bg-white text-[#1C1917] ${countInPool === 0 ? 'opacity-55' : ''}`
                    }`}
                    style={isSelected && !isChroma ? { backgroundColor: cfg.colorHex } : undefined}
                  >
                    {isSelected ? (
                      <Check className="h-3 w-3 stroke-[3]" />
                    ) : (
                      <span
                        className={`h-2 w-2 rounded-full shrink-0 ${isChroma ? 'qv-chroma-bg' : ''}`}
                        style={!isChroma ? { backgroundColor: cfg.colorHex } : undefined}
                      />
                    )}
                    <span>{cfg.label}</span>
                    <span className={`tabular-nums text-[10px] ${isSelected ? 'text-white/90' : 'text-[#78716C]'}`}>
                      ({countInPool})
                    </span>
                  </button>
                );
              })}
              {selectedRarities.length > 0 && (
                <button
                  type="button"
                  data-testid="vault-rarity-clear"
                  onClick={() => setSelectedRarities([])}
                  className="qv-btn inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[#D6D3D1] bg-[#F5F5F4] px-2 py-0.5 text-[11px] font-extrabold text-[#57534E] whitespace-nowrap"
                >
                  <X className="h-3 w-3" />
                  <span>{t('Clear', '清除')}</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1 shrink-0">
              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#78716C]">
                <ArrowUpDown className="h-3 w-3" />
                <span>{t('Sort:', '排序：')}</span>
              </span>
              {(
                [
                  { id: 'default', label: t('Default', '預設'), testId: 'vault-sort-default' },
                  { id: 'rarity-desc', label: t('Rarity ↓', '稀有度↓'), testId: 'vault-sort-rarity' },
                  { id: 'count-desc', label: t('Count ↓', '數量↓'), testId: 'vault-sort-count' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={opt.testId}
                  aria-pressed={sortMode === opt.id}
                  onClick={() => setSortMode(opt.id)}
                  className={`qv-btn min-h-[34px] rounded-xl border px-2 py-0.5 text-[11px] font-extrabold whitespace-nowrap transition-colors ${
                    sortMode === opt.id
                      ? 'border-[#1C1917] bg-[#1C1917] text-white'
                      : 'border-[#E5DFD3] bg-white text-[#57534E]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* ⭐ My Favorite 6-Slot Showcase Shelf — Warm Hardcover Collector Binder Pocket */}
          {favoriteItems.length === 0 ? (
            <div className="rounded-2xl border-2 border-[#E5D9C3] bg-gradient-to-r from-[#FFFDF9] via-[#FAF4E8] to-[#FFFDF9] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 shadow-[0_2px_0_rgba(28,25,23,0.04)]">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#57534E]">
                <Star className="h-4 w-4 text-[#F59E0B] fill-[#F59E0B] shrink-0" />
                <span>
                  {t(
                    `My Favorite Shelf (0/${MAX_FAVORITE_COLLECTIBLES})`,
                    `我的最愛展示架 (0/${MAX_FAVORITE_COLLECTIBLES})`,
                  )}
                </span>
                <span className="text-[#78716C] font-semibold">
                  {t(
                    '— Tap ★ on any owned card to showcase your Top 6!',
                    '— 點選已擁有卡片右上角的 ★ 釘選你的前 6 名最愛！',
                  )}
                </span>
              </div>
            </div>
          ) : (
            <section className="rounded-3xl border-2 border-[#E5D9C3] bg-gradient-to-b from-[#FFFDF9] to-[#F7F1E4] p-3.5 sm:p-4 space-y-2.5 shadow-[0_3px_0_rgba(28,25,23,0.06)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Star className="h-4 w-4 text-[#F59E0B] fill-[#F59E0B]" />
                  <h2 className="font-display text-base font-extrabold text-[#1C1917]">
                    {t('My Favorite Shelf', '我的最愛展示架')}
                  </h2>
                  <span className="rounded-full bg-[#FEF3C7] border border-[#F59E0B]/40 px-2.5 py-0.5 text-xs font-extrabold text-[#92400E] tabular-nums">
                    {favoriteItems.length} / {MAX_FAVORITE_COLLECTIBLES}
                  </span>
                </div>
                <p className="text-xs font-semibold text-[#78716C]">
                  {t('Tap a buddy to equip avatar, or × to unpin.', '點選角色設為頭像，或點 × 取消釘選。')}
                </p>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {Array.from({ length: MAX_FAVORITE_COLLECTIBLES }, (_, idx) => {
                  const fav = favoriteItems[idx];
                  if (!fav) {
                    return (
                      <div
                        key={`empty-${idx}`}
                        className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#DDD1BC] bg-[#FFFDF8]/75 py-3 px-2 text-center min-h-[96px]"
                      >
                        <Star className="h-4 w-4 text-[#D6C8B0]" />
                        <span className="mt-1 text-[11px] font-bold text-[#A8A29E]">
                          {t(`Slot ${idx + 1}`, `展示位 ${idx + 1}`)}
                        </span>
                      </div>
                    );
                  }
                  const isShiny = Boolean(player.shinyVault?.[fav.id]);
                  const favStyle = getVaultCollectorCardStyle(fav.rarity, true, isShiny);
                  return (
                    <div
                      key={fav.id}
                      style={{
                        borderColor: favStyle.borderColor,
                        background: favStyle.background,
                      }}
                      className="relative flex flex-col items-center justify-center rounded-2xl border-2 p-2 text-center min-h-[100px]"
                    >
                      <button
                        type="button"
                        aria-label={`Remove ${fav.name} from favorites`}
                        onClick={() => onToggleFavorite(fav.id)}
                        className="qv-btn absolute right-0.5 top-0.5 z-[3] inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#F3EFE7]/90 text-[#57534E] hover:bg-[#FEE2E2] hover:text-[#DC2626]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEquipAvatar(fav.id)}
                        title={`Equip ${fav.lore?.zhName ?? fav.name}`}
                        className="flex flex-col items-center"
                      >
                        <CollectibleArtWindow
                          collectibleId={fav.id}
                          rarity={fav.rarity}
                          size={44}
                          owned
                          shiny={isShiny}
                        />
                        <span className="mt-1 text-[11px] font-extrabold text-[#1C1917] line-clamp-1">
                          {fav.lore?.zhName ?? fav.name}
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* ✨ Collapsible Duplicate Crafting Studio: Star Dust Wish Pool + 5-to-1 Fuse Upgrader */}
          {studioOpen && (
            <section
              data-testid="vault-studio-panel"
              className="qv-surface rounded-3xl p-4 sm:p-5 space-y-3 bg-gradient-to-br from-[#FAF5FF] to-[#FFFDF9] border-2 border-[#DDD6FE]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Dices className="h-5 w-5 text-[#7C3AED]" />
                  <h2 className="font-display text-base sm:text-lg font-extrabold text-[#1C1917]">
                    {t('Duplicate Studio · 5→1 Fuse & Star Dust Wish', '重複卡工坊 · 5→1 進階融合＆星塵許願')}
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#7C3AED] px-3 py-1 text-xs font-extrabold text-white tabular-nums">
                  <Wand2 className="h-3.5 w-3.5" />
                  {starDust} {t('Star Dust', '星塵')}
                </span>
              </div>

              <p className="text-xs font-semibold text-[#57534E]">
                {isZh ? (
                  <>
                    收集 <strong>5 張同稀有度多餘重複卡</strong>即可 5→1 融合升級為更高一階角色，或將重複卡分解成<strong>星塵</strong>，直接許願解鎖任何還沒抽到的卡片（連 Chroma 也能許願！）。
                  </>
                ) : (
                  <>
                    Fuse <strong>5 extra duplicates</strong> of the same rarity into 1 higher-rarity card, or melt duplicates into <strong>Star Dust</strong> to unlock ANY unowned card (even Chroma)!
                  </>
                )}
              </p>

              {studioBanner && (
                <div className="flex items-center justify-between gap-2 rounded-2xl border-2 border-[#7C3AED] bg-white px-3.5 py-2 text-xs sm:text-sm font-extrabold text-[#5B21B6]">
                  <span>{studioBanner}</span>
                  <button
                    type="button"
                    onClick={() => setStudioBanner(null)}
                    aria-label={t('Dismiss banner', '關閉訊息')}
                    className="qv-btn inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#7C3AED]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

              {pendingFuseWarning && (
                <div
                  data-testid="vault-fuse-duplicate-warning"
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#D97706] bg-[#FEF3C7] px-3.5 py-2.5 text-xs font-extrabold text-[#92400E]"
                >
                  <span>
                    {t(
                      `⚠️ You already own every ${RARITY_CONFIGS[FUSE_NEXT_RARITY[pendingFuseWarning]!].label} critter! Fusing will only yield a duplicate — melting for Star Dust gives better value. Tap the button again to fuse anyway.`,
                      `⚠️ 你已經集齊所有 ${RARITY_CONFIGS[FUSE_NEXT_RARITY[pendingFuseWarning]!].label} 角色了！融合只會得到重複卡，分解換星塵更划算喔。若仍要融合，請再點一次按鈕。`,
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPendingFuseWarning(null)}
                    className="qv-btn inline-flex min-h-[34px] items-center rounded-xl border border-[#D97706] bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#92400E]"
                  >
                    {t('Cancel', '取消')}
                  </button>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {FUSE_SOURCE_RARITIES.map((srcRarity) => {
                  const nextRarity = FUSE_NEXT_RARITY[srcRarity]!;
                  const extras = getExtraDuplicateCountByRarity(player, srcRarity);
                  const ready = extras >= FUSE_COPIES_REQUIRED;
                  const targetFull = isTargetRarityFullyOwned(player, srcRarity);
                  const isArmed = pendingFuseWarning === srcRarity;
                  const srcCfg = RARITY_CONFIGS[srcRarity];
                  const dstCfg = RARITY_CONFIGS[nextRarity];
                  return (
                    <button
                      key={srcRarity}
                      type="button"
                      disabled={!ready}
                      onClick={() => handleFuseClick(srcRarity)}
                      className={`qv-btn flex min-h-[56px] flex-col items-center justify-center rounded-2xl border-2 px-2.5 py-2 text-center transition-colors ${
                        isArmed
                          ? 'border-[#D97706] bg-[#FEF3C7] cursor-pointer shadow-xs'
                          : ready
                            ? 'border-[#1C1917] bg-white hover:bg-[#F5F3FF] cursor-pointer shadow-xs'
                            : 'border-[#E5DFD3] bg-[#F7F4ED] opacity-70 cursor-not-allowed'
                      }`}
                    >
                      <span className="text-[11px] font-extrabold text-[#1C1917]">
                        5 {srcCfg.label} →{' '}
                        <span style={{ color: dstCfg.colorHex }}>{dstCfg.label}</span>
                      </span>
                      <span
                        className={`mt-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold tabular-nums ${
                          isArmed
                            ? 'bg-[#D97706] text-white'
                            : ready
                              ? targetFull
                                ? 'bg-[#FEF3C7] text-[#92400E]'
                                : 'bg-[#7C3AED] text-white'
                              : 'bg-[#E5DFD3] text-[#57534E]'
                        }`}
                      >
                        {isArmed
                          ? t('Tap Again to Confirm', '再點一次確認融合')
                          : ready
                            ? targetFull
                              ? t(`All Owned (${extras})`, `已全擁有 (${extras})`)
                              : t(`Fuse Now! (${extras})`, `立即融合！(${extras})`)
                            : t(`${extras}/${FUSE_COPIES_REQUIRED} extras`, `${extras}/${FUSE_COPIES_REQUIRED} 張多餘`)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Category-scoped pack sub-pills */}
          {showPackSubPills && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setFilter('all')}
                className={`qv-btn shrink-0 min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-extrabold border ${
                  filter === 'all'
                    ? 'border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8]'
                    : 'border-[#E5DFD3] bg-white text-[#57534E]'
                }`}
              >
                {t('All Shown', '全部顯示')}
              </button>
              {categoryPacks.map((pack) => {
                const packItems = getCollectiblesByPack(pack.id);
                const ownedInPack = packItems.filter((i) => (player.vault[i.id] ?? 0) > 0).length;
                const complete = ownedInPack === packItems.length;
                return (
                  <button
                    key={pack.id}
                    type="button"
                    onClick={() => setFilter(pack.id)}
                    className={`qv-btn shrink-0 inline-flex min-h-[36px] items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-extrabold border ${
                      filter === pack.id
                        ? 'border-[#1C1917] bg-[#1C1917] text-white'
                        : 'border-[#E5DFD3] bg-white text-[#57534E]'
                    }`}
                  >
                    {complete && <Crown className="h-3 w-3 text-[#F59E0B]" />}
                    <span>{pack.name.replace(' Pack', '')}</span>
                    <span className="opacity-70 tabular-nums">{ownedInPack}/{packItems.length}</span>
                  </button>
                );
              })}
            </div>
          )}

          {visibleItems.length === 0 ? (
            <div className="qv-surface rounded-3xl p-8 text-center space-y-2.5">
              <Sparkles className="mx-auto h-8 w-8 text-[#D97706]" />
              <h2 className="font-display text-lg font-extrabold text-[#1C1917]">
                {selectedRarities.length > 0 && searchedItems.length > 0
                  ? t('No critters match these rarity filters yet!', '目前沒有符合這些稀有度條件的角色喔！')
                  : trimmedQuery
                    ? t(`No critters found for "${searchQuery.trim()}"`, `找不到符合「${searchQuery.trim()}」的角色`)
                    : filter === 'unowned'
                      ? t('Amazing! You collected every single character!', '太強了！全圖鑑角色你都集齊了！')
                      : filter === 'favorites'
                        ? t('No Favorite Critters Pinned Yet!', '還沒有釘選最愛角色喔！')
                        : filter === 'craftable'
                          ? t('No 3→1 Shiny Crafts Ready Yet', '目前沒有可以 3→1 合成閃卡的角色')
                          : filter === 'shiny'
                            ? t('No Shiny Foils Crafted Yet!', '還沒有合成過閃卡喔！')
                            : ownedOnly || filter === 'owned'
                              ? t('No owned critters in this category yet!', '這個分類還沒有已擁有的角色喔！')
                              : t('No matching critters found', '找不到符合條件的角色')}
              </h2>
              <p className="text-sm font-medium text-[#57534E]">
                {selectedRarities.length > 0 && searchedItems.length > 0
                  ? t(
                      'Try clearing a rarity pill or resetting your filters to browse all critters.',
                      '試著取消幾個稀有度篩選，或重設篩選來瀏覽全部圖鑑。',
                    )
                  : trimmedQuery
                    ? t(
                        'Try another keyword or reset your search to see the full Vault.',
                        '換個關鍵字試試看，或重設搜尋瀏覽完整圖鑑。',
                      )
                    : filter === 'unowned'
                      ? t('Your entire QuestVault collection is 100% complete!', '你的 QuestVault 全系列收藏已達 100%！')
                      : filter === 'favorites'
                        ? t(
                            'Tap the ★ star on any owned card to pin it to your Favorite Shelf.',
                            '點選已擁有卡片上的 ★ 星星，就能釘選到最愛展示架喔！',
                          )
                        : filter === 'craftable'
                          ? t(
                              'Collect 3 copies of the same critter to craft a gleaming Shiny Foil (3 → 1)!',
                              '集滿 3 張相同角色就能 3 → 1 合成閃亮亮的閃卡！',
                            )
                          : filter === 'shiny'
                            ? t(
                                'Collect 3 copies of any character to craft its gleaming Shiny Foil edition (3 → 1).',
                                '任一角色集滿 3 張即可合成專屬閃卡版本（3 → 1）。',
                              )
                            : ownedOnly || filter === 'owned'
                              ? t(
                                  'Turn off "Owned Only" to view the full catalog, or open Packs in the Market!',
                                  '關閉「只看已擁有」可瀏覽完整目錄，或去盲盒市集開新卡包！',
                                )
                              : t('Reset filters to browse your entire Vault collection.', '重設篩選即可瀏覽所有收藏角色。')}
              </p>
              {(trimmedQuery || isSpecialFilter || ownedOnly || selectedRarities.length > 0) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setOwnedOnly(false);
                    setSelectedRarities([]);
                    setFilter('all');
                    setCategoryFilter('all');
                  }}
                  className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-white px-4 py-2 text-xs font-extrabold text-[#1C1917]"
                >
                  <span>
                    {t(`Show All ${COLLECTIBLES.length} Critters`, `顯示全部 ${COLLECTIBLES.length} 隻角色`)}
                  </span>
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
                {pagedItems.map((item) => {
                  const count = player.vault[item.id] ?? 0;
                  const owned = count > 0;
                  const isShiny = Boolean(player.shinyVault?.[item.id]);
                  const canCraftShiny = owned && !isShiny && count >= SHINY_CRAFT_COPIES_REQUIRED;
                  const equipped = player.equippedCollectibleId === item.id;
                  const isFavorite = favoriteIds.includes(item.id);
                  const canPinMore = isFavorite || favoriteIds.length < MAX_FAVORITE_COLLECTIBLES;
                  const rarity = RARITY_CONFIGS[item.rarity];
                  const isChroma = item.rarity === 'chroma';
                  const meltDust = getMeltStarDustValue(item);
                  const wishCost = STAR_DUST_WISH_COST[item.rarity];
                  const canWish = !owned && starDust >= wishCost;
                  const roomAssign = owned ? roomAssignments.get(item.id) : undefined;
                  const residentTheme = roomAssign ? themeById.get(roomAssign.themeId) : undefined;
                  const cardTheme = getVaultCollectorCardStyle(item.rarity, owned, isShiny);
                  const cardVisual = RARITY_CARD_VISUALS[item.rarity];

                  return (
                    <div
                      key={item.id}
                      data-testid={`vault-card-${item.id}`}
                      style={{
                        borderColor: cardTheme.borderColor,
                        background: cardTheme.background,
                      }}
                      className={`qv-surface rounded-3xl border-2 p-3.5 sm:p-4 flex flex-col items-center text-center justify-between gap-2.5 ${
                        !owned ? 'opacity-90' : isShiny ? 'ring-2 ring-[#F59E0B]' : ''
                      }`}
                    >
                      <div className="w-full flex items-center justify-between gap-1">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold text-white ${
                            isChroma ? 'qv-chroma-bg' : ''
                          }`}
                          style={!isChroma ? { backgroundColor: rarity.colorHex } : undefined}
                        >
                          {rarity.label}
                        </span>
                        {owned ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={!canPinMore}
                              onClick={() => onToggleFavorite(item.id)}
                              aria-label={isFavorite ? `Unpin ${item.name} from favorites` : `Pin ${item.name} to favorites`}
                              title={
                                isFavorite
                                  ? t('Pinned on Favorite Shelf', '已釘選在最愛展示架')
                                  : canPinMore
                                    ? t('Pin to Favorite Shelf', '釘選到最愛展示架')
                                    : t('Favorite Shelf full (6/6)', '最愛展示架已滿 (6/6)')
                              }
                              className={`qv-btn inline-flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${
                                isFavorite
                                  ? 'border-[#F59E0B] bg-[#FEF3C7] text-[#D97706]'
                                  : canPinMore
                                    ? 'border-[#E5DFD3] bg-white text-[#A8A29E] hover:text-[#D97706]'
                                    : 'border-[#E5DFD3] bg-[#F3EFE7] text-[#D6CFC2] cursor-not-allowed'
                              }`}
                            >
                              <Star className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
                            </button>
                            <span className="inline-flex items-center gap-0.5 text-xs font-extrabold text-[#57534E] tabular-nums">
                              {isShiny && <Sparkles className="h-3.5 w-3.5 text-[#D97706]" />}
                              ×{count}
                            </span>
                          </div>
                        ) : (
                          <Lock className="h-3.5 w-3.5 text-[#A8A29E]" />
                        )}
                      </div>

                      {owned && item.artStyle === 'storybook' && item.lore ? (
                        <button
                          type="button"
                          data-testid={`vault-inspect-art-${item.id}`}
                          onClick={() => setInspectedStorybookId(item.id)}
                          aria-label={`鑑賞 ${item.lore.zhName} 繪本典藏卡`}
                          className="cursor-pointer rounded-[22px] transition-transform hover:scale-[1.03] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706]"
                        >
                          <CollectibleArtWindow
                            collectibleId={item.id}
                            rarity={item.rarity}
                            size={86}
                            owned={owned}
                            shiny={isShiny}
                            portrait
                          />
                        </button>
                      ) : (
                        <CollectibleArtWindow
                          collectibleId={item.id}
                          rarity={item.rarity}
                          size={86}
                          owned={owned}
                          shiny={isShiny}
                          portrait={item.artStyle === 'storybook'}
                        />
                      )}

                      <div className="w-full space-y-1">
                        <h3 className="font-display text-base font-extrabold text-[#1C1917] leading-tight">
                          {owned
                            ? isShiny
                              ? `✨ ${item.lore?.zhName ?? item.name}`
                              : (item.lore?.zhName ?? item.name)
                            : '???'}
                        </h3>
                        {owned && item.lore && (
                          <div className="text-[11px] font-bold text-[#786557] leading-tight truncate">
                            {item.name}
                          </div>
                        )}
                        {owned && (
                          <div
                            aria-hidden="true"
                            style={{ color: isShiny ? '#B45309' : cardVisual.nameplateText }}
                            className="text-[10px] font-extrabold tracking-widest opacity-80"
                          >
                            {isChroma ? '✦ ✦ ✦' : '★'.repeat(cardVisual.stars)}
                          </div>
                        )}
                        {residentTheme && (
                          <div className="flex justify-center">
                            <span
                              data-testid={`vault-room-badge-${item.id}`}
                              className="inline-flex max-w-full items-center gap-1 rounded-full border border-[#F9A8D4] bg-[#FDF2F8] px-2 py-0.5 text-[10px] font-extrabold text-[#BE185D]"
                            >
                              <Home className="h-2.5 w-2.5 shrink-0" />
                              <span className="truncate">
                                {residentTheme.emoji} {isZh ? residentTheme.zhName : residentTheme.name}
                              </span>
                            </span>
                          </div>
                        )}
                        <p className="text-xs text-[#57534E] leading-snug min-h-[2rem]">
                          {owned
                            ? item.tagline
                            : t(
                                `Found in ${MYSTERY_PACKS.find((p) => p.id === item.packId)?.name}`,
                                `出沒於「${MYSTERY_PACKS.find((p) => p.id === item.packId)?.name}」`,
                              )}
                        </p>
                      </div>

                      {owned ? (
                        <div className="w-full flex flex-col gap-1.5">
                          {item.artStyle === 'storybook' && item.lore && (
                            <button
                              type="button"
                              data-testid={`vault-storybook-flip-${item.id}`}
                              onClick={() => setInspectedStorybookId(item.id)}
                              className="qv-btn inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border-2 border-[#5C4033] bg-gradient-to-r from-[#FFFBEB] to-[#FEF3C7] px-3 py-1.5 text-xs font-extrabold text-[#78350F]"
                            >
                              <BookOpen className="h-3.5 w-3.5 text-[#B45309]" />
                              <span>翻看雙語故事</span>
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={equipped}
                            onClick={() => onEquipAvatar(item.id)}
                            className={`qv-btn inline-flex min-h-[40px] w-full items-center justify-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-extrabold ${
                              equipped
                                ? 'border-[#059669] bg-[#ECFDF5] text-[#047857]'
                                : 'border-[#1C1917] bg-white text-[#1C1917]'
                            }`}
                          >
                            {equipped ? <Check className="h-3.5 w-3.5" /> : <UserCheck className="h-3.5 w-3.5" />}
                            <span>
                              {equipped ? t('Equipped', '目前頭像') : t('Equip Avatar', '設為頭像')}
                            </span>
                          </button>

                          {canCraftShiny && (
                            <button
                              type="button"
                              onClick={() => onCraftShiny(item.id)}
                              className="qv-btn inline-flex min-h-[40px] w-full items-center justify-center gap-1 rounded-xl border-2 border-[#D97706] bg-gradient-to-r from-[#FEF08A] to-[#FDE047] px-3 py-1.5 text-xs font-extrabold text-[#78350F]"
                            >
                              <Sparkles className="h-3.5 w-3.5 text-[#B45309]" />
                              <span>{t('Craft Shiny (3→1)', '合成閃卡 (3→1)')}</span>
                            </button>
                          )}

                          {count > 1 && (
                            <div className="grid grid-cols-2 gap-1.5">
                              <button
                                type="button"
                                onClick={() => onSellDuplicate(item.id)}
                                className="qv-btn inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl border border-[#F59E0B] bg-[#FEF3C7] px-2 py-1.5 text-[11px] font-extrabold text-[#92400E] tabular-nums"
                              >
                                <Coins className="h-3 w-3 text-[#D97706] shrink-0" />
                                <span>+{rarity.resaleTokens}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onMeltForStarDust(item.id)}
                                className="qv-btn inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl border border-[#8B5CF6] bg-[#F5F3FF] px-2 py-1.5 text-[11px] font-extrabold text-[#6D28D9] tabular-nums"
                              >
                                <Wand2 className="h-3 w-3 text-[#7C3AED] shrink-0" />
                                <span>
                                  +{meltDust} {t('Dust', '星塵')}
                                </span>
                              </button>
                            </div>
                          )}
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={!canWish}
                          onClick={() => handleWishClick(item)}
                          className={`qv-btn inline-flex min-h-[40px] w-full items-center justify-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-extrabold tabular-nums transition-colors ${
                            canWish
                              ? 'border-[#1C1917] bg-[#7C3AED] text-white'
                              : 'border-[#DDD5C7] bg-[#ECE7DC] text-[#78716C] cursor-not-allowed'
                          }`}
                        >
                          <Wand2 className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            {canWish
                              ? t(`Wish · ${wishCost} Dust`, `許願解鎖 · ${wishCost} 星塵`)
                              : t(`Wish (${wishCost} Dust)`, `許願 (${wishCost} 星塵)`)}
                          </span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {remainingCount > 0 && (
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                  <button
                    type="button"
                    data-testid="vault-load-more"
                    onClick={() => setVisibleLimit((prev) => prev + VAULT_PAGE_SIZE)}
                    className="qv-arcade-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#2563EB] px-5 py-2 font-display text-sm font-extrabold text-white"
                    style={{ borderBottomColor: '#1E3A8A' }}
                  >
                    <span>
                      {t(
                        `Show More (+${Math.min(VAULT_PAGE_SIZE, remainingCount)} of ${remainingCount} left)`,
                        `顯示更多 (+${Math.min(VAULT_PAGE_SIZE, remainingCount)}，還有 ${remainingCount} 隻)`,
                      )}
                    </span>
                  </button>
                  <button
                    type="button"
                    data-testid="vault-show-all"
                    onClick={() => setVisibleLimit(visibleItems.length)}
                    className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#E5DFD3] bg-white px-4 py-2 text-xs font-extrabold text-[#57534E]"
                  >
                    <span>{t(`Show All (${visibleItems.length})`, `展開全部 (${visibleItems.length})`)}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {(() => {
        const inspectedItem = inspectedStorybookId ? getCollectibleById(inspectedStorybookId) : undefined;
        const inspectedCount = inspectedItem ? (player.vault[inspectedItem.id] ?? 0) : 0;
        const isValidOwned = Boolean(inspectedItem && inspectedCount > 0);
        const isFav = inspectedItem ? favoriteIds.includes(inspectedItem.id) : false;
        return (
          <StorybookCardInspectModal
            collectible={isValidOwned ? (inspectedItem ?? null) : null}
            count={inspectedCount}
            isShiny={Boolean(inspectedItem && player.shinyVault?.[inspectedItem.id])}
            isEquipped={Boolean(inspectedItem && player.equippedCollectibleId === inspectedItem.id)}
            isFavorite={isFav}
            canPinMore={isFav || favoriteIds.length < MAX_FAVORITE_COLLECTIBLES}
            showZhuyin={Boolean(showZhuyin)}
            onToggleZhuyin={onToggleZhuyin}
            onEquipAvatar={onEquipAvatar}
            onToggleFavorite={onToggleFavorite}
            onClose={() => setInspectedStorybookId(null)}
          />
        );
      })()}
    </div>
  );
};
