import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpDown,
  BookOpen,
  Check,
  Coins,
  Crown,
  Eye,
  EyeOff,
  Gift,
  Info,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import {
  getPackCompletionReward,
  PACK_EPIC_PITY_THRESHOLD,
  PACK_LEGENDARY_PITY_THRESHOLD,
  PACK_MULTI_OPEN_COUNT,
  PACK_SOFT_PITY_START,
} from '../../core/economy';
import {
  getCollectiblesByPack,
  getPackById,
  MYSTERY_PACKS,
  PACK_CATEGORIES,
  PACK_COST,
  RARITY_CONFIGS,
  RARITY_ORDER,
} from '../../core/packs';
import type { MysteryPack, PackCategory, PackId, PlayerState } from '../../core/types';
import { getClassicPackZhAlias } from '../../core/packSearchAliases';
import { PackEnvelopeArt } from '../artwork/CollectibleArt';
import { CollectibleArtWindow, getVaultCollectorCardStyle } from '../components/CollectibleCardFrame';
import { useDialogA11y } from '../hooks/useDialogA11y';
import { useChildLabels } from '../i18n/ChildLangContext';

type MarketWing = 'storybook' | 'classic';
type ClassicCategoryFilter = 'all' | Exclude<PackCategory, 'storybook'>;
type MarketSortMode = 'default' | 'closest' | 'price';

const MARKET_PAGE_SIZE = 12;

const STORYBOOK_WING_PACKS: MysteryPack[] = MYSTERY_PACKS.filter((p) => p.category === 'storybook');
const CLASSIC_WING_PACKS: MysteryPack[] = MYSTERY_PACKS.filter((p) => p.category !== 'storybook');
const MIN_PACK_COST = Math.min(...MYSTERY_PACKS.map((p) => p.cost));
const MIN_STORYBOOK_COST = Math.min(...STORYBOOK_WING_PACKS.map((p) => p.cost));
const CLASSIC_MIN_COST = Math.min(...CLASSIC_WING_PACKS.map((p) => p.cost));
const CLASSIC_MAX_COST = Math.max(...CLASSIC_WING_PACKS.map((p) => p.cost));
const CLASSIC_CATEGORIES: { id: Exclude<PackCategory, 'storybook'>; label: string }[] =
  PACK_CATEGORIES.filter(
    (c): c is { id: Exclude<PackCategory, 'storybook'>; label: string } =>
      c.id !== 'all' && c.id !== 'storybook',
  );
const CATEGORY_LABEL_BY_ID = new Map<string, string>(
  PACK_CATEGORIES.map((c) => [c.id, c.label]),
);

const PACK_SEARCH_HAYSTACK = new Map<PackId, string>(
  MYSTERY_PACKS.map((pack) => {
    const items = getCollectiblesByPack(pack.id);
    const parts: string[] = [
      pack.name,
      pack.subtitle,
      pack.editionTag ?? '',
      pack.category,
      CATEGORY_LABEL_BY_ID.get(pack.category) ?? '',
      getClassicPackZhAlias(pack.id),
    ];
    for (const item of items) {
      parts.push(
        item.name,
        item.tagline,
        item.lore?.zhName ?? '',
        item.lore?.originTag ?? '',
        item.lore?.elementLabel ?? '',
      );
    }
    return [pack.id, parts.join(' ').toLowerCase()];
  }),
);

interface MarketViewProps {
  player: PlayerState;
  onOpenPack: (packId: PackId) => void;
  onOpenPackMulti?: (packId: PackId) => void;
  onClaimPackCompletion?: (
    packId: PackId,
  ) => { tokensAwarded: number; starDustAwarded: number } | null;
  onGoToQuests: () => void;
  onToggleWishlistPack?: (packId: PackId) => void;
}

export const MarketView: React.FC<MarketViewProps> = ({
  player,
  onOpenPack,
  onOpenPackMulti,
  onClaimPackCompletion,
  onGoToQuests,
  onToggleWishlistPack,
}) => {
  const { isZh, t } = useChildLabels(player.childUiLanguage);
  const [showOdds, setShowOdds] = useState(false);
  const [wing, setWing] = useState<MarketWing>('storybook');
  const [classicCategory, setClassicCategory] = useState<ClassicCategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [hideCompleted, setHideCompleted] = useState(false);
  const [affordableOnly, setAffordableOnly] = useState(false);
  const [sortMode, setSortMode] = useState<MarketSortMode>('default');
  const [visibleLimit, setVisibleLimit] = useState(MARKET_PAGE_SIZE);
  const [previewPackId, setPreviewPackId] = useState<PackId | null>(null);
  const [claimBanner, setClaimBanner] = useState<string | null>(null);

  const previewDialogRef = useDialogA11y<HTMLDivElement>({
    open: Boolean(previewPackId),
    onClose: () => setPreviewPackId(null),
  });

  const hasClaimHandler = Boolean(onClaimPackCompletion);
  const canAffordAny = player.tokens >= MIN_PACK_COST;
  const pinnedPack = player.pinnedWishlistPackId
    ? getPackById(player.pinnedWishlistPackId)
    : undefined;
  const claimedSet = useMemo(
    () => new Set<string>(player.claimedPackCompletionIds ?? []),
    [player.claimedPackCompletionIds],
  );
  const rawPity = player.packPityCounter ?? 0;
  const pityCount = Number.isFinite(rawPity) ? Math.max(0, Math.floor(rawPity)) : 0;
  const rawLegPity = player.packLegendaryPityCounter ?? 0;
  const legendaryPityCount = Number.isFinite(rawLegPity) ? Math.max(0, Math.floor(rawLegPity)) : 0;

  const packStatsById = useMemo(() => {
    const map = new Map<
      PackId,
      { ownedCount: number; totalCount: number; isComplete: boolean; canClaimBonus: boolean }
    >();
    for (const pack of MYSTERY_PACKS) {
      const items = getCollectiblesByPack(pack.id);
      const ownedCount = items.filter((item) => (player.vault[item.id] ?? 0) > 0).length;
      const isComplete = ownedCount === items.length;
      const canClaimBonus = hasClaimHandler && isComplete && !claimedSet.has(pack.id);
      map.set(pack.id, { ownedCount, totalCount: items.length, isComplete, canClaimBonus });
    }
    return map;
  }, [player.vault, claimedSet, hasClaimHandler]);

  const { completedPackCount, storybookUnclaimedCount, classicUnclaimedCount } = useMemo(() => {
    let completed = 0;
    let sbUnclaimed = 0;
    let clUnclaimed = 0;
    for (const pack of MYSTERY_PACKS) {
      const stat = packStatsById.get(pack.id);
      if (!stat) continue;
      if (stat.isComplete) completed += 1;
      if (stat.canClaimBonus) {
        if (pack.category === 'storybook') sbUnclaimed += 1;
        else clUnclaimed += 1;
      }
    }
    return {
      completedPackCount: completed,
      storybookUnclaimedCount: sbUnclaimed,
      classicUnclaimedCount: clUnclaimed,
    };
  }, [packStatsById]);

  const classicCategoryCounts = useMemo(() => {
    const counts = new Map<ClassicCategoryFilter, number>();
    counts.set('all', CLASSIC_WING_PACKS.length);
    for (const pack of CLASSIC_WING_PACKS) {
      const cat = pack.category as Exclude<PackCategory, 'storybook'>;
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    }
    return counts;
  }, []);

  const trimmedQuery = searchQuery.trim();
  const isSearching = trimmedQuery.length > 0;

  const filteredPacks = useMemo(() => {
    let base: MysteryPack[];
    if (isSearching) {
      // Cross-wing instant search: Storybook packs first, then Classic packs
      const tokens = trimmedQuery.toLowerCase().split(/\s+/).filter(Boolean);
      base = [...STORYBOOK_WING_PACKS, ...CLASSIC_WING_PACKS].filter((pack) => {
        const hay = PACK_SEARCH_HAYSTACK.get(pack.id) ?? '';
        return tokens.every((tok) => hay.includes(tok));
      });
    } else if (wing === 'storybook') {
      base = STORYBOOK_WING_PACKS;
    } else if (classicCategory === 'all') {
      base = CLASSIC_WING_PACKS;
    } else {
      base = CLASSIC_WING_PACKS.filter((p) => p.category === classicCategory);
    }

    const filtered = base.filter((pack) => {
      if (hideCompleted && packStatsById.get(pack.id)?.isComplete) return false;
      if (affordableOnly && player.tokens < pack.cost) return false;
      return true;
    });

    if (sortMode === 'default') return filtered;

    return [...filtered].sort((a, b) => {
      if (sortMode === 'price') {
        return a.cost - b.cost;
      }
      // Almost Complete: prioritize uncompleted packs with highest completion ratio
      const statA = packStatsById.get(a.id);
      const statB = packStatsById.get(b.id);
      const ownedA = statA?.ownedCount ?? 0;
      const ownedB = statB?.ownedCount ?? 0;
      const totalA = statA?.totalCount ?? 1;
      const totalB = statB?.totalCount ?? 1;
      const doneA = ownedA >= totalA ? 1 : 0;
      const doneB = ownedB >= totalB ? 1 : 0;
      if (doneA !== doneB) return doneA - doneB;
      const ratioA = ownedA / Math.max(1, totalA);
      const ratioB = ownedB / Math.max(1, totalB);
      if (ratioB !== ratioA) return ratioB - ratioA;
      return ownedB - ownedA;
    });
  }, [
    affordableOnly,
    classicCategory,
    hideCompleted,
    isSearching,
    packStatsById,
    player.tokens,
    sortMode,
    trimmedQuery,
    wing,
  ]);

  const displayedPacks = filteredPacks.slice(0, visibleLimit);
  const remainingCount = Math.max(0, filteredPacks.length - displayedPacks.length);

  const handleSelectWing = (nextWing: MarketWing) => {
    setWing(nextWing);
    setSearchQuery('');
    setVisibleLimit(MARKET_PAGE_SIZE);
  };

  const handleSelectClassicCategory = (nextCat: ClassicCategoryFilter) => {
    setClassicCategory(nextCat);
    setVisibleLimit(MARKET_PAGE_SIZE);
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setVisibleLimit(MARKET_PAGE_SIZE);
  };

  const handleToggleHideCompleted = () => {
    setHideCompleted((prev) => !prev);
    setVisibleLimit(MARKET_PAGE_SIZE);
  };

  const handleToggleAffordable = () => {
    setAffordableOnly((prev) => !prev);
    setVisibleLimit(MARKET_PAGE_SIZE);
  };

  const handleSortChange = (nextSort: MarketSortMode) => {
    setSortMode(nextSort);
    setVisibleLimit(MARKET_PAGE_SIZE);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setHideCompleted(false);
    setAffordableOnly(false);
    setSortMode('default');
    setClassicCategory('all');
    setVisibleLimit(MARKET_PAGE_SIZE);
  };

  const previewPack = previewPackId ? getPackById(previewPackId) : undefined;
  const previewItems = previewPack ? getCollectiblesByPack(previewPack.id) : [];
  const previewOwnedCount = previewItems.filter((i) => (player.vault[i.id] ?? 0) > 0).length;

  const pityProgressPct = Math.min(
    100,
    Math.round((pityCount / Math.max(1, PACK_EPIC_PITY_THRESHOLD)) * 100),
  );

  const hasActiveQuickFilter = isSearching || hideCompleted || affordableOnly;

  const renderPackCard = (pack: MysteryPack) => {
    const stat = packStatsById.get(pack.id);
    const ownedCount = stat?.ownedCount ?? 0;
    const totalCount = stat?.totalCount ?? getCollectiblesByPack(pack.id).length;
    const isComplete = stat?.isComplete ?? false;
    const isClaimed = claimedSet.has(pack.id);
    const canClaimBonus = Boolean(stat?.canClaimBonus && onClaimPackCompletion);
    const setReward = getPackCompletionReward(pack.id);
    const isPinned = player.pinnedWishlistPackId === pack.id;
    const isStorybook = pack.category === 'storybook';
    const canAffordPack = player.tokens >= pack.cost;
    const canAffordMulti =
      Boolean(onOpenPackMulti) && player.tokens >= pack.cost * PACK_MULTI_OPEN_COUNT;
    const sizeBadge = pack.editionTag
      ? { label: pack.editionTag, cls: 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B]' }
      : pack.cost < PACK_COST
        ? { label: `Mini · ${totalCount}`, cls: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]' }
        : pack.cost > PACK_COST
          ? { label: `Deluxe · ${totalCount}`, cls: 'bg-[#FAF5FF] text-[#7C3AED] border-[#DDD6FE]' }
          : totalCount !== 8
            ? { label: `${totalCount} Cards`, cls: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]' }
            : null;

    return (
      <div
        key={pack.id}
        data-testid={`market-pack-card-${pack.id}`}
        className={`group qv-surface qv-hover-lift rounded-3xl p-4 sm:p-5 flex flex-col items-center text-center justify-between gap-3 ${
          isPinned
            ? 'ring-2 ring-[#F59E0B] bg-[#FFFDF7]'
            : isComplete
              ? 'ring-2 ring-[#F59E0B]'
              : isStorybook
                ? 'border-2 border-[#E5C185] bg-gradient-to-b from-[#FFFDF8] to-[#FDF6E9]'
                : ''
        }`}
      >
        <div className="w-full flex items-center justify-between gap-1 text-xs font-extrabold text-[#57534E] tabular-nums">
          <span
            className={
              isComplete
                ? 'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[#B45309]'
                : 'shrink-0 whitespace-nowrap'
            }
          >
            {isComplete && <Crown className="h-3.5 w-3.5 text-[#D97706]" />}
            {ownedCount}/{totalCount}
          </span>
          <div className="flex items-center gap-1 shrink-0">
            {sizeBadge && (
              <span
                className={`whitespace-nowrap shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${sizeBadge.cls}`}
              >
                {sizeBadge.label}
              </span>
            )}
            <button
              type="button"
              data-testid={`pack-preview-${pack.id}`}
              onClick={() => setPreviewPackId(pack.id)}
              aria-label={`Preview critters inside ${pack.name}`}
              className="qv-btn inline-flex min-h-[34px] shrink-0 whitespace-nowrap items-center gap-1 rounded-full border border-[#E7E2D8] bg-white px-2 py-0.5 text-[11px] font-extrabold text-[#57534E] hover:border-[#1C1917] hover:text-[#1C1917]"
            >
              <Eye className="h-3 w-3" />
              <span>{t('Preview', '預覽')}</span>
            </button>
            {onToggleWishlistPack && (
              <button
                type="button"
                onClick={() => onToggleWishlistPack(pack.id)}
                aria-label={isPinned ? `Unpin ${pack.name} wishlist` : `Pin ${pack.name} as wishlist`}
                className={`qv-btn inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-extrabold transition-colors ${
                  isPinned
                    ? 'border-[#D97706] bg-[#FEF3C7] text-[#92400E]'
                    : 'border-[#E7E2D8] bg-white text-[#78716C] hover:border-[#F59E0B] hover:text-[#B45309]'
                }`}
              >
                <Star className={`h-3 w-3 ${isPinned ? 'fill-[#F59E0B] text-[#D97706]' : ''}`} />
              </button>
            )}
          </div>
        </div>

        {/* Boutique Collector Shelf Showcase */}
        <div
          style={{
            background: `linear-gradient(180deg, ${pack.surfaceHex} 0%, #FFFDF9 76%, #EFE5D3 100%)`,
          }}
          className="relative w-full rounded-2xl border border-[#EAE2D3] pt-4 pb-3 px-3 flex flex-col items-center justify-end min-h-[184px] overflow-hidden"
        >
          <button
            type="button"
            onClick={() => setPreviewPackId(pack.id)}
            aria-label={`Inspect ${pack.name} critters`}
            className="qv-pack-shelf-tilt relative z-[2] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-2xl"
          >
            <PackEnvelopeArt packId={pack.id} size={116} foilSheen />
          </button>
          {/* Warm wooden boutique shelf ledge */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-3 bg-gradient-to-b from-[#E7D8BE] to-[#D6C19F] border-t border-[#CEB692]"
          />
        </div>

        <div>
          <h2 className="font-display text-xl font-extrabold text-[#1C1917]">{pack.name}</h2>
          <p className="mt-0.5 text-xs font-medium text-[#57534E] line-clamp-2">{pack.subtitle}</p>
        </div>

        <div className="w-full space-y-2">
          {canClaimBonus && (
            <button
              type="button"
              data-testid={`claim-pack-bonus-${pack.id}`}
              onClick={() => {
                const res = onClaimPackCompletion?.(pack.id);
                if (res) {
                  setClaimBanner(
                    t(
                      `🎉 ${pack.name} Complete Bonus claimed! +${res.tokensAwarded} Tokens & +${res.starDustAwarded} Star Dust!`,
                      `🎉 已領取「${pack.name}」集齊大獎！獲得 +${res.tokensAwarded} 代幣與 +${res.starDustAwarded} 星塵！`,
                    ),
                  );
                }
              }}
              className="qv-arcade-btn inline-flex min-h-[42px] w-full items-center justify-center gap-1 rounded-2xl border-2 border-[#1C1917] bg-[#F59E0B] px-2.5 py-2 font-display text-xs font-extrabold text-[#1C1917] tabular-nums whitespace-nowrap"
              style={{ borderBottomColor: '#B45309' }}
            >
              <Gift className="h-3.5 w-3.5 shrink-0" />
              <span>
                {t('Claim Set Bonus', '領取集齊大獎')} · +{setReward.tokens}🪙 +{setReward.starDust}✨
              </span>
            </button>
          )}

          {isComplete && isClaimed && (
            <div className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] px-2.5 py-0.5 text-[11px] font-extrabold text-[#047857]">
              <Check className="h-3 w-3" />
              <span>{t('Set Bonus Claimed', '已領集齊大獎')}</span>
            </div>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!canAffordPack}
              onClick={() => onOpenPack(pack.id)}
              className={`qv-arcade-btn flex-1 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border-2 px-3 py-2.5 font-display text-base font-extrabold tabular-nums ${
                canAffordPack
                  ? 'border-[#1C1917] text-white'
                  : 'border-[#D8D0C1] bg-[#F3EFE7] text-[#A8A29E] cursor-not-allowed'
              }`}
              style={
                canAffordPack
                  ? { backgroundColor: pack.accentHex, borderBottomColor: '#1C1917' }
                  : undefined
              }
            >
              <Coins className="h-4 w-4" />
              <span>
                {t('Open', '開盒')} · {pack.cost}
              </span>
            </button>

            {onOpenPackMulti && (
              <button
                type="button"
                data-testid={`open-pack-multi-${pack.id}`}
                disabled={!canAffordMulti}
                onClick={() => onOpenPackMulti(pack.id)}
                title={t(
                  `Open ${PACK_MULTI_OPEN_COUNT} packs (${pack.cost * PACK_MULTI_OPEN_COUNT} Tokens)`,
                  `${PACK_MULTI_OPEN_COUNT} 連抽（${pack.cost * PACK_MULTI_OPEN_COUNT} 代幣）`,
                )}
                className={`qv-arcade-btn inline-flex min-h-[44px] items-center justify-center rounded-2xl border-2 px-3 py-2.5 font-display text-sm font-extrabold tabular-nums ${
                  canAffordMulti
                    ? 'border-[#1C1917] bg-[#7C3AED] text-white'
                    : 'border-[#D8D0C1] bg-[#F3EFE7] text-[#A8A29E] cursor-not-allowed'
                }`}
                style={canAffordMulti ? { borderBottomColor: '#4C1D95' } : undefined}
              >
                ×{PACK_MULTI_OPEN_COUNT}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Compact Boutique Market Header */}
      <div className="rounded-3xl border-2 border-[#E7DEC9] bg-gradient-to-br from-[#FFFDF7] via-[#FFF9EC] to-[#FFF2D9] px-4 py-3 sm:px-5 sm:py-3.5 shadow-[0_3px_0_rgba(28,25,23,0.06)] flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0 flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#1C1917]">
            {t(`Pack Market · ${MYSTERY_PACKS.length} Themes`, `盲盒市集 · ${MYSTERY_PACKS.length} 大主題`)}
          </h1>
          <div className="flex flex-wrap items-center gap-1.5">
            {completedPackCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] border border-[#F59E0B] px-2.5 py-0.5 text-xs font-extrabold text-[#B45309] tabular-nums">
                <Crown className="h-3.5 w-3.5 text-[#D97706]" />
                {completedPackCount}/{MYSTERY_PACKS.length} 已集齊
              </span>
            )}
            <span
              data-testid="market-pity-badge"
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-extrabold tabular-nums ${
                pityCount >= PACK_SOFT_PITY_START
                  ? 'border-[#D97706] bg-[#FEF08A] text-[#78350F]'
                  : 'border-[#DDD6FE] bg-white/90 text-[#6D28D9]'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>
                {pityCount >= PACK_EPIC_PITY_THRESHOLD
                  ? t('Next Pull: Guaranteed Epic+!', '下一抽：必出史詩 Epic+！')
                  : pityCount >= PACK_SOFT_PITY_START
                    ? t(
                        `2× Epic+ Boost Active (${pityCount}/${PACK_EPIC_PITY_THRESHOLD})`,
                        `2× 史詩機率加倍中 (${pityCount}/${PACK_EPIC_PITY_THRESHOLD})`,
                      )
                    : t(
                        `Lucky Boost: ${pityCount}/${PACK_EPIC_PITY_THRESHOLD} to Epic+`,
                        `幸運保底：${pityCount}/${PACK_EPIC_PITY_THRESHOLD} 必出 Epic+`,
                      )}
              </span>
              <span
                aria-hidden="true"
                className="hidden sm:inline-block h-1.5 w-12 overflow-hidden rounded-full bg-[#E7E2D8]/80"
              >
                <span
                  className="block h-full rounded-full transition-all"
                  style={{
                    width: `${pityProgressPct}%`,
                    backgroundColor: pityCount >= PACK_SOFT_PITY_START ? '#D97706' : '#7C3AED',
                  }}
                />
              </span>
            </span>
            <span
              data-testid="market-legendary-pity-badge"
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-extrabold tabular-nums ${
                legendaryPityCount >= PACK_LEGENDARY_PITY_THRESHOLD - 5
                  ? 'border-[#F59E0B] bg-[#FEF3C7] text-[#92400E]'
                  : 'border-[#FDE68A] bg-white/90 text-[#B45309]'
              }`}
            >
              <Crown className="h-3.5 w-3.5 shrink-0 text-[#D97706]" />
              <span>
                {legendaryPityCount >= PACK_LEGENDARY_PITY_THRESHOLD
                  ? t('Next Pull: Guaranteed Legendary+!', '下一抽：必出傳說 Legendary+！')
                  : t(
                      `Legendary+: ${legendaryPityCount}/${PACK_LEGENDARY_PITY_THRESHOLD}`,
                      `傳說保底：${legendaryPityCount}/${PACK_LEGENDARY_PITY_THRESHOLD}`,
                    )}
              </span>
              <span
                aria-hidden="true"
                className="hidden sm:inline-block h-1.5 w-12 overflow-hidden rounded-full bg-[#FDE68A]/70"
              >
                <span
                  className="block h-full rounded-full bg-[#D97706] transition-all"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round((legendaryPityCount / Math.max(1, PACK_LEGENDARY_PITY_THRESHOLD)) * 100),
                    )}%`,
                  }}
                />
              </span>
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowOdds((v) => !v)}
            className="qv-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-2xl border-2 border-[#E5DAC2] bg-white/95 px-3 py-1.5 text-xs font-extrabold text-[#57534E] shadow-[0_2px_0_rgba(28,25,23,0.05)]"
          >
            <Info className="h-3.5 w-3.5" />
            <span>{showOdds ? t('Hide Odds', '收合機率') : t('Drop Rates', '查看機率')}</span>
          </button>
        </div>
      </div>

      {showOdds && (
        <div className="qv-surface rounded-2xl p-4 space-y-2.5">
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
            {RARITY_ORDER.map((r) => {
              const cfg = RARITY_CONFIGS[r];
              const isChroma = r === 'chroma';
              return (
                <div
                  key={r}
                  className="rounded-xl px-2.5 py-2 text-center"
                  style={{ backgroundColor: cfg.bgTintHex }}
                >
                  <span
                    className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-extrabold text-white ${isChroma ? 'qv-chroma-bg' : ''}`}
                    style={!isChroma ? { backgroundColor: cfg.colorHex } : undefined}
                  >
                    {cfg.label}
                  </span>
                  <div className="mt-1 font-display text-sm font-extrabold tabular-nums">
                    {cfg.weight}%
                  </div>
                  <div className="text-[11px] font-semibold text-[#57534E] tabular-nums">
                    {t('Sell', '換幣')} +{cfg.resaleTokens}
                  </div>
                </div>
              );
            })}
          </div>
          <p className="text-xs font-semibold text-[#57534E] text-center">
            {t(
              `✨ Lucky Boost: 2× Epic+ odds after ${PACK_SOFT_PITY_START} pulls · Guaranteed Epic+ at ${PACK_EPIC_PITY_THRESHOLD} pulls!`,
              `✨ 幸運保底：滿 ${PACK_SOFT_PITY_START} 抽後 Epic+ 機率加倍，第 ${PACK_EPIC_PITY_THRESHOLD} 抽必出史詩 Epic+！`,
            )}
          </p>
        </div>
      )}

      {claimBanner && (
        <div className="flex items-center justify-between gap-2 rounded-2xl border-2 border-[#059669] bg-[#ECFDF5] px-4 py-2.5 text-xs sm:text-sm font-extrabold text-[#047857]">
          <span>{claimBanner}</span>
          <button
            type="button"
            aria-label={t('Dismiss reward message', '關閉獎勵訊息')}
            onClick={() => setClaimBanner(null)}
            className="qv-btn inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#047857]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* ⭐ Pinned Wishlist Pack Goal Banner */}
      {pinnedPack &&
        (() => {
          const remaining = Math.max(0, pinnedPack.cost - player.tokens);
          const pct = Math.max(
            0,
            Math.min(100, Math.round((player.tokens / Math.max(1, pinnedPack.cost)) * 100)),
          );
          const ready = remaining === 0;
          return (
            <div className="rounded-3xl border-2 border-[#F59E0B] bg-gradient-to-r from-[#FFFBEB] to-[#FEF3C7] p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
              <div className="flex items-center gap-3 min-w-0">
                <PackEnvelopeArt packId={pinnedPack.id} size={46} />
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#B45309]">
                    <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#D97706]" />
                    <span>{t('Wishlist Goal', '願望卡包目標')}</span>
                  </div>
                  <div className="font-display text-base sm:text-lg font-extrabold text-[#1C1917] truncate">
                    {pinnedPack.name}
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <div className="h-2.5 w-32 sm:w-44 overflow-hidden rounded-full bg-white/90 border border-[#FCD34D]">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${pct}%`, backgroundColor: ready ? '#059669' : '#F59E0B' }}
                      />
                    </div>
                    <span className="text-xs font-extrabold text-[#92400E] tabular-nums">
                      {ready
                        ? t('🎉 Ready to open!', '🎉 代幣夠開盒囉！')
                        : t(
                            `${remaining} more Tokens (${player.tokens}/${pinnedPack.cost})`,
                            `還差 ${remaining} 代幣 (${player.tokens}/${pinnedPack.cost})`,
                          )}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {ready ? (
                  <button
                    type="button"
                    onClick={() => onOpenPack(pinnedPack.id)}
                    className="qv-arcade-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#059669] px-4 py-2 font-display text-xs sm:text-sm font-extrabold text-white"
                    style={{ borderBottomColor: '#065F46' }}
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>
                      {t('Open Now', '立即開盒')} · {pinnedPack.cost}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onGoToQuests}
                    className="qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#2563EB] px-3.5 py-2 text-xs font-extrabold text-white"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>{t('Earn Tokens', '去做任務賺幣')}</span>
                  </button>
                )}
                {onToggleWishlistPack && (
                  <button
                    type="button"
                    aria-label={t('Unpin wishlist pack', '取消願望卡包')}
                    onClick={() => onToggleWishlistPack(pinnedPack.id)}
                    className="qv-btn inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#FCD34D] bg-white text-[#92400E]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })()}

      {/* Two-Wing Primary Boutique Switcher: 🎨 繪本典藏館 ⇄ ✨ 經典盲盒館 */}
      <div
        role="tablist"
        aria-label="盲盒市集雙館切換"
        className="grid grid-cols-2 gap-2.5 sm:gap-3"
      >
        <button
          type="button"
          role="tab"
          aria-selected={!isSearching && wing === 'storybook'}
          data-testid="market-wing-storybook"
          onClick={() => handleSelectWing('storybook')}
          className={`qv-btn relative flex items-center justify-between gap-2 rounded-2xl border-2 px-3.5 py-2.5 sm:px-4 sm:py-3 text-left transition-all ${
            !isSearching && wing === 'storybook'
              ? 'border-[#5C4033] bg-gradient-to-r from-[#5C4033] to-[#784F3B] text-[#FFFDF7] shadow-[0_3px_0_#3F2A1D]'
              : 'border-[#E5C185] bg-gradient-to-r from-[#FFFDF7] to-[#FEF5E2] text-[#5C4033] hover:border-[#C28E4E]'
          }`}
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-display text-sm sm:text-base font-extrabold whitespace-nowrap">
                🎨 繪本典藏館
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold tabular-nums whitespace-nowrap ${
                  !isSearching && wing === 'storybook'
                    ? 'bg-[#FDE68A] text-[#5C4033]'
                    : 'bg-[#FEF3C7] text-[#92400E]'
                }`}
              >
                {STORYBOOK_WING_PACKS.length} 主題
              </span>
              {storybookUnclaimedCount > 0 && (
                <span
                  data-testid="market-wing-storybook-bonus-dot"
                  className="rounded-full bg-[#F59E0B] px-1.5 py-0.5 text-[10px] font-extrabold text-[#1C1917] tabular-nums whitespace-nowrap"
                >
                  🎁 {storybookUnclaimedCount}
                </span>
              )}
            </div>
            <div
              className={`mt-0.5 text-[11px] font-bold truncate hidden sm:block ${
                !isSearching && wing === 'storybook' ? 'text-[#FDE68A]/95' : 'text-[#8C6D55]'
              }`}
            >
              全幅水彩閃卡・3D 雙語百科・與小屋 100% 同畫風
            </div>
          </div>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={!isSearching && wing === 'classic'}
          data-testid="market-wing-classic"
          onClick={() => handleSelectWing('classic')}
          className={`qv-btn relative flex items-center justify-between gap-2 rounded-2xl border-2 px-3.5 py-2.5 sm:px-4 sm:py-3 text-left transition-all ${
            !isSearching && wing === 'classic'
              ? 'border-[#1C1917] bg-gradient-to-r from-[#1C1917] to-[#374151] text-white shadow-[0_3px_0_#111827]'
              : 'border-[#E7E2D8] bg-white text-[#1C1917] hover:border-[#A8A29E]'
          }`}
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-display text-sm sm:text-base font-extrabold whitespace-nowrap">
                ✨ 經典盲盒館
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold tabular-nums whitespace-nowrap ${
                  !isSearching && wing === 'classic'
                    ? 'bg-white/20 text-white'
                    : 'bg-[#F3EFE7] text-[#57534E]'
                }`}
              >
                {CLASSIC_WING_PACKS.length} 主題
              </span>
              {classicUnclaimedCount > 0 && (
                <span
                  data-testid="market-wing-classic-bonus-dot"
                  className="rounded-full bg-[#F59E0B] px-1.5 py-0.5 text-[10px] font-extrabold text-[#1C1917] tabular-nums whitespace-nowrap"
                >
                  🎁 {classicUnclaimedCount}
                </span>
              )}
            </div>
            <div
              className={`mt-0.5 text-[11px] font-bold truncate hidden sm:block ${
                !isSearching && wing === 'classic' ? 'text-white/80' : 'text-[#78716C]'
              }`}
            >
              {CLASSIC_CATEGORIES.length} 大經典分類・{CLASSIC_MIN_COST}～{CLASSIC_MAX_COST} 代幣輕鬆收藏
            </div>
          </div>
        </button>
      </div>

      {/* Unified Search + Quick Filters + Classic Sub-Categories + Sort Bar */}
      <div className="rounded-2xl border border-[#E7E2D8] bg-[#FFFDF9] p-2.5 sm:p-3 space-y-2.5 shadow-[0_2px_0_rgba(28,25,23,0.04)]">
        {/* Search Input + Quick Filter Pills */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]"
            />
            <input
              type="text"
              data-testid="market-search-input"
              aria-label={t('Search mystery packs or characters', '搜尋盲盒卡包或裡面的角色')}
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder={t(
                'Search packs or critters (e.g., Boba, Cat, Matcha, Unicorn, 珍奶…)',
                '搜尋卡包或角色（例如：珍奶、貓、抹茶、獨角獸、Origami…）',
              )}
              className="w-full min-h-[44px] rounded-xl border border-[#E2DACB] bg-white pl-9 pr-11 py-1.5 text-base font-bold text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#5C4033] focus:outline-none focus:ring-2 focus:ring-[#F59E0B]/25"
            />
            {searchQuery.length > 0 && (
              <button
                type="button"
                data-testid="market-search-clear"
                aria-label={t('Clear search', '清除搜尋')}
                onClick={() => handleSearchChange('')}
                className="qv-btn absolute right-1 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#78716C] hover:bg-[#F3EFE7] hover:text-[#1C1917]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              data-testid="market-filter-hide-completed"
              aria-pressed={hideCompleted}
              onClick={handleToggleHideCompleted}
              className={`qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 px-3 py-1 text-xs font-extrabold whitespace-nowrap transition-colors ${
                hideCompleted
                  ? 'border-[#047857] bg-[#059669] text-white'
                  : 'border-[#E7E2D8] bg-white text-[#57534E] hover:border-[#A8A29E]'
              }`}
            >
              <EyeOff className="h-3.5 w-3.5" />
              <span>{t('Hide Complete', '隱藏已集齊')}</span>
            </button>

            <button
              type="button"
              data-testid="market-filter-affordable"
              aria-pressed={affordableOnly}
              onClick={handleToggleAffordable}
              className={`qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 px-3 py-1 text-xs font-extrabold whitespace-nowrap transition-colors ${
                affordableOnly
                  ? 'border-[#B45309] bg-[#F59E0B] text-[#1C1917]'
                  : 'border-[#E7E2D8] bg-white text-[#57534E] hover:border-[#A8A29E]'
              }`}
            >
              <Coins className="h-3.5 w-3.5" />
              <span>{t('Can Afford', '只看買得起')}</span>
            </button>
          </div>
        </div>

        {/* Classic Wing Sub-Category Ribbon (hidden while searching across both wings) */}
        {!isSearching && wing === 'classic' && (
          <div className="relative border-t border-[#EFEAE0] pt-2">
            <div className="qv-no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 pr-8">
              <button
                type="button"
                data-testid="market-classic-cat-all"
                aria-pressed={classicCategory === 'all'}
                onClick={() => handleSelectClassicCategory('all')}
                className={`qv-btn shrink-0 min-h-[36px] rounded-2xl border-2 px-3 py-1 text-xs font-extrabold whitespace-nowrap tabular-nums transition-colors ${
                  classicCategory === 'all'
                    ? 'border-[#1C1917] bg-[#1C1917] text-white shadow-[0_2px_0_#1C1917]'
                    : 'border-[#E7E2D8] bg-white text-[#57534E]'
                }`}
              >
                {t('All', '全部')} {classicCategoryCounts.get('all') ?? CLASSIC_WING_PACKS.length}
              </button>
              {CLASSIC_CATEGORIES.map((cat) => {
                const active = classicCategory === cat.id;
                const count = classicCategoryCounts.get(cat.id) ?? 0;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    data-testid={`market-classic-cat-${cat.id}`}
                    aria-pressed={active}
                    onClick={() => handleSelectClassicCategory(cat.id)}
                    className={`qv-btn shrink-0 min-h-[36px] rounded-2xl border-2 px-3 py-1 text-xs font-extrabold whitespace-nowrap tabular-nums transition-colors ${
                      active
                        ? 'border-[#1C1917] bg-[#1C1917] text-white shadow-[0_2px_0_#1C1917]'
                        : 'border-[#E7E2D8] bg-white text-[#57534E]'
                    }`}
                  >
                    {cat.label} ({count})
                  </button>
                );
              })}
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 top-2 w-8 bg-gradient-to-l from-[#FFFDF9] via-[#FFFDF9]/85 to-transparent"
            />
          </div>
        )}

        {/* Summary + Sort Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EFEAE0] pt-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold text-[#78716C] tabular-nums">
            {isSearching ? (
              <span
                data-testid="market-search-status"
                className="inline-flex items-center gap-1 rounded-full bg-[#EEF2FF] border border-[#C7D2FE] px-2.5 py-0.5 text-[#3730A3]"
              >
                跨雙館搜尋「{trimmedQuery}」· 找到 {filteredPacks.length} 包
              </span>
            ) : (
              <span data-testid="market-pack-count">
                {isZh
                  ? `顯示 ${displayedPacks.length}${remainingCount > 0 ? ` / ${filteredPacks.length}` : ''} 包主題卡包`
                  : `Showing ${displayedPacks.length}${remainingCount > 0 ? ` / ${filteredPacks.length}` : ''} ${filteredPacks.length === 1 ? 'theme pack' : 'theme packs'}`}
              </span>
            )}
            {hasActiveQuickFilter && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="qv-btn inline-flex items-center gap-1 text-[11px] font-extrabold text-[#B45309] underline decoration-dotted underline-offset-2 hover:text-[#92400E]"
              >
                <RotateCcw className="h-3 w-3" />
                <span>重設</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#78716C]">
              <ArrowUpDown className="h-3.5 w-3.5" />
              <span>{t('Sort:', '排序：')}</span>
            </span>
            {(
              [
                { id: 'default', label: t('Default', '預設'), testId: 'market-sort-default' },
                { id: 'closest', label: t('Almost Complete', '快集齊優先'), testId: 'market-sort-closest' },
                { id: 'price', label: t('Price ↑', '價格由低到高'), testId: 'market-sort-price' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                data-testid={opt.testId}
                aria-pressed={sortMode === opt.id}
                onClick={() => handleSortChange(opt.id)}
                className={`qv-btn min-h-[34px] rounded-xl border px-2.5 py-1 text-xs font-extrabold transition-colors ${
                  sortMode === opt.id
                    ? 'border-[#1C1917] bg-[#1C1917] text-white'
                    : 'border-[#E7E2D8] bg-white text-[#57534E]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Token Affordability Nudges */}
      {!canAffordAny ? (
        <div className="rounded-3xl border-2 border-[#E7E2D8] bg-[#F3EFE7] p-4 flex flex-wrap items-center justify-between gap-3">
          <span className="font-display text-base font-extrabold tabular-nums">
            {t(
              `Need ${MIN_PACK_COST - player.tokens} more Tokens for a Mini Pack!`,
              `再存 ${MIN_PACK_COST - player.tokens} 代幣就能抽迷你盲盒囉！`,
            )}
          </span>
          <button
            type="button"
            onClick={onGoToQuests}
            className="qv-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#2563EB] px-4 py-2 text-sm font-extrabold text-white"
          >
            <BookOpen className="h-4 w-4" />
            <span>{t('Play Quests', '去做任務賺幣')}</span>
          </button>
        </div>
      ) : (
        !isSearching &&
        wing === 'storybook' &&
        player.tokens < MIN_STORYBOOK_COST && (
          <div className="rounded-2xl border border-[#E5C185] bg-[#FFFBEB] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-extrabold text-[#92400E]">
            <span className="tabular-nums">
              ✨ 再存 {MIN_STORYBOOK_COST - player.tokens} 代幣就能開繪本典藏包！也可以先逛 {CLASSIC_MIN_COST}～{CLASSIC_MAX_COST} 代幣的經典盲盒館喔
            </span>
            <button
              type="button"
              onClick={() => handleSelectWing('classic')}
              className="qv-btn inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-[#D97706] bg-white px-3 py-1 text-xs font-extrabold text-[#92400E] hover:bg-[#FEF3C7]"
            >
              <span>逛經典盲盒館</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )
      )}

      {/* Main Content Area: Empty State vs Storybook Showcase vs Classic/Search Paginated Grid */}
      {displayedPacks.length === 0 ? (
        <div
          data-testid="market-empty-state"
          className="rounded-3xl border-2 border-dashed border-[#DFD6C5] bg-[#FFFDF9] px-6 py-10 text-center space-y-3"
        >
          <div className="text-3xl" aria-hidden="true">
            🔍
          </div>
          <div className="font-display text-lg font-extrabold text-[#1C1917]">
            找不到符合條件的盲盒卡包
          </div>
          <p className="text-xs sm:text-sm font-semibold text-[#78716C]">
            試試看換個關鍵字，或取消「隱藏已集齊 / 只看買得起」篩選喔！
          </p>
          <button
            type="button"
            data-testid="market-reset-filters"
            onClick={handleResetFilters}
            className="qv-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#5C4033] px-4 py-2 text-xs sm:text-sm font-extrabold text-[#FEF3C7]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>重設搜尋與篩選</span>
          </button>
        </div>
      ) : !isSearching && wing === 'storybook' ? (
        <div className="space-y-4">
          <section
            aria-label="繪本典藏系列"
            data-testid="market-storybook-showcase"
            className="rounded-3xl border-2 border-[#E5C185] bg-gradient-to-br from-[#FFFDF7] via-[#FEF7E7] to-[#FDF2D6] p-4 sm:p-5 space-y-4 shadow-[0_3px_0_rgba(92,64,51,0.08)]"
          >
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div className="space-y-0.5">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E5C185] bg-white/90 px-2.5 py-0.5 text-[11px] font-extrabold text-[#92400E]">
                  <Sparkles className="h-3.5 w-3.5 text-[#D97706]" />
                  <span>與 2.5D 小屋 100% 同畫風 · {STORYBOOK_WING_PACKS.length} 大主題</span>
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#3F2A1D]">
                  🎨 繪本典藏系列 · 全幅水彩收藏卡
                </h2>
                <p className="text-xs font-bold text-[#786557]">
                  一卡三享：全幅水彩閃卡 ＋ 3D 翻面聽雙語小百科 ＋ 去背水彩小屋夥伴！
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {displayedPacks.map(renderPackCard)}
            </div>
          </section>

          {remainingCount > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                data-testid="market-load-more"
                onClick={() => setVisibleLimit((prev) => prev + MARKET_PAGE_SIZE)}
                className="qv-arcade-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#5C4033] px-5 py-2 font-display text-sm font-extrabold text-[#FEF3C7]"
                style={{ borderBottomColor: '#3F2A1D' }}
              >
                <span>
                  顯示更多 (+{Math.min(MARKET_PAGE_SIZE, remainingCount)}，還有 {remainingCount} 包)
                </span>
              </button>
              <button
                type="button"
                data-testid="market-show-all"
                onClick={() => setVisibleLimit(filteredPacks.length)}
                className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#E5DFD3] bg-white px-4 py-2 text-xs font-extrabold text-[#57534E]"
              >
                <span>展開全部 ({filteredPacks.length})</span>
              </button>
            </div>
          )}

          {/* Friendly Cross-Wing Discovery Footer */}
          <div className="rounded-2xl border border-[#E7E2D8] bg-[#FFFDF9] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="font-display text-sm sm:text-base font-extrabold text-[#1C1917]">
                ✨ 想逛更多主題嗎？經典盲盒館還有 {CLASSIC_WING_PACKS.length} 包！
              </div>
              <p className="text-xs font-semibold text-[#78716C]">
                包含節慶限定、可愛動物咖啡廳、甜點軟糖、恐龍宇宙與奇幻精靈（{CLASSIC_MIN_COST}～{CLASSIC_MAX_COST} 代幣）
              </p>
            </div>
            <button
              type="button"
              data-testid="market-jump-to-classic"
              onClick={() => handleSelectWing('classic')}
              className="qv-btn inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#1C1917] px-4 py-2 text-xs sm:text-sm font-extrabold text-white"
            >
              <span>逛經典盲盒館 ({CLASSIC_WING_PACKS.length})</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {displayedPacks.map(renderPackCard)}
          </div>

          {remainingCount > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                data-testid="market-load-more"
                onClick={() => setVisibleLimit((prev) => prev + MARKET_PAGE_SIZE)}
                className="qv-arcade-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#2563EB] px-5 py-2 font-display text-sm font-extrabold text-white"
                style={{ borderBottomColor: '#1E3A8A' }}
              >
                <span>
                  顯示更多 (+{Math.min(MARKET_PAGE_SIZE, remainingCount)}，還有 {remainingCount} 包)
                </span>
              </button>
              <button
                type="button"
                data-testid="market-show-all"
                onClick={() => setVisibleLimit(filteredPacks.length)}
                className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#E5DFD3] bg-white px-4 py-2 text-xs font-extrabold text-[#57534E]"
              >
                <span>展開全部 ({filteredPacks.length})</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Pack Preview Modal */}
      {previewPack && (
        <div
          ref={previewDialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={`${previewPack.name} Preview`}
          tabIndex={-1}
          data-testid="market-pack-preview-modal"
          onClick={() => setPreviewPackId(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/60 backdrop-blur-xs p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl rounded-3xl border-2 border-[#1C1917] bg-[#FAF7F2] p-5 sm:p-6 shadow-2xl space-y-4 my-auto"
          >
            <button
              type="button"
              onClick={() => setPreviewPackId(null)}
              aria-label="Close pack preview"
              className="qv-btn absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E5DFD3] bg-white text-[#57534E]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3 pr-10">
              <PackEnvelopeArt packId={previewPack.id} size={58} />
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#1C1917]">
                  {previewPack.name}
                </h2>
                <p className="text-xs font-semibold text-[#57534E]">
                  {previewPack.subtitle} · {t('Collected', '已收集')} {previewOwnedCount}/{previewItems.length}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-h-[55vh] overflow-y-auto pr-1">
              {previewItems.map((item) => {
                const owned = (player.vault[item.id] ?? 0) > 0;
                const isShiny = Boolean(player.shinyVault?.[item.id]);
                const rCfg = RARITY_CONFIGS[item.rarity];
                const itemChroma = item.rarity === 'chroma';
                const previewCardStyle = getVaultCollectorCardStyle(item.rarity, owned, isShiny);
                return (
                  <div
                    key={item.id}
                    style={
                      owned
                        ? {
                            borderColor: previewCardStyle.borderColor,
                            background: previewCardStyle.background,
                          }
                        : undefined
                    }
                    className={`rounded-2xl border-2 p-2.5 flex flex-col items-center text-center gap-1.5 ${
                      owned ? '' : 'border-dashed border-[#D8D0C1] bg-[#F3EFE7]/70'
                    }`}
                  >
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold text-white ${
                        itemChroma ? 'qv-chroma-bg' : ''
                      }`}
                      style={!itemChroma ? { backgroundColor: rCfg.colorHex } : undefined}
                    >
                      {rCfg.label} · {rCfg.weight}%
                    </span>
                    <CollectibleArtWindow
                      collectibleId={item.id}
                      rarity={item.rarity}
                      size={60}
                      owned={owned}
                      shiny={isShiny}
                      portrait={item.artStyle === 'storybook'}
                    />
                    <div className="font-display text-xs font-extrabold text-[#1C1917] leading-tight">
                      {owned ? (item.lore?.zhName ?? item.name) : '???'}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={player.tokens < previewPack.cost}
                onClick={() => {
                  const id = previewPack.id;
                  setPreviewPackId(null);
                  onOpenPack(id);
                }}
                className={`qv-arcade-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 px-4 py-2 font-display text-sm font-extrabold tabular-nums ${
                  player.tokens >= previewPack.cost
                    ? 'border-[#1C1917] text-white'
                    : 'border-[#D8D0C1] bg-[#F3EFE7] text-[#A8A29E] cursor-not-allowed'
                }`}
                style={
                  player.tokens >= previewPack.cost
                    ? { backgroundColor: previewPack.accentHex, borderBottomColor: '#1C1917' }
                    : undefined
                }
              >
                <Coins className="h-4 w-4" />
                <span>{t(`Open ×1 (${previewPack.cost})`, `單抽 ×1 (${previewPack.cost})`)}</span>
              </button>
              {onOpenPackMulti && (
                <button
                  type="button"
                  disabled={player.tokens < previewPack.cost * PACK_MULTI_OPEN_COUNT}
                  onClick={() => {
                    const id = previewPack.id;
                    setPreviewPackId(null);
                    onOpenPackMulti(id);
                  }}
                  className={`qv-arcade-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 px-4 py-2 font-display text-sm font-extrabold tabular-nums ${
                    player.tokens >= previewPack.cost * PACK_MULTI_OPEN_COUNT
                      ? 'border-[#1C1917] bg-[#7C3AED] text-white'
                      : 'border-[#D8D0C1] bg-[#F3EFE7] text-[#A8A29E] cursor-not-allowed'
                  }`}
                  style={
                    player.tokens >= previewPack.cost * PACK_MULTI_OPEN_COUNT
                      ? { borderBottomColor: '#4C1D95' }
                      : undefined
                  }
                >
                  <span>
                    {t(
                      `Open ×${PACK_MULTI_OPEN_COUNT} (${previewPack.cost * PACK_MULTI_OPEN_COUNT})`,
                      `${PACK_MULTI_OPEN_COUNT} 連抽 (${previewPack.cost * PACK_MULTI_OPEN_COUNT})`,
                    )}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
