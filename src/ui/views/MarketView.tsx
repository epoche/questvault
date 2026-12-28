import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  BookOpen,
  Check,
  Coins,
  Crown,
  Eye,
  Gift,
  Info,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import {
  getPackCompletionReward,
  PACK_EPIC_PITY_THRESHOLD,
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
import type { PackCategory, PackId, PlayerState } from '../../core/types';
import { PackEnvelopeArt } from '../artwork/CollectibleArt';
import { CollectibleArtWindow, getVaultCollectorCardStyle } from '../components/CollectibleCardFrame';
import { useDialogA11y } from '../hooks/useDialogA11y';

type MarketSortMode = 'default' | 'closest' | 'price';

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
  const [showOdds, setShowOdds] = useState(false);
  const [category, setCategory] = useState<'all' | PackCategory>('all');
  const [sortMode, setSortMode] = useState<MarketSortMode>('default');
  const [previewPackId, setPreviewPackId] = useState<PackId | null>(null);
  const [claimBanner, setClaimBanner] = useState<string | null>(null);

  const previewDialogRef = useDialogA11y<HTMLDivElement>({
    open: Boolean(previewPackId),
    onClose: () => setPreviewPackId(null),
  });

  const minPackCost = Math.min(...MYSTERY_PACKS.map((p) => p.cost));
  const canAffordAny = player.tokens >= minPackCost;
  const pinnedPack = player.pinnedWishlistPackId ? getPackById(player.pinnedWishlistPackId) : undefined;
  const claimedSet = useMemo(
    () => new Set<string>(player.claimedPackCompletionIds ?? []),
    [player.claimedPackCompletionIds],
  );
  const rawPity = player.packPityCounter ?? 0;
  const pityCount = Number.isFinite(rawPity) ? Math.max(0, Math.floor(rawPity)) : 0;

  const visiblePacks = useMemo(() => {
    const filtered =
      category === 'all'
        ? MYSTERY_PACKS
        : MYSTERY_PACKS.filter((p) => p.category === category);
    if (sortMode === 'default') return filtered;
    return [...filtered].sort((a, b) => {
      if (sortMode === 'price') {
        return a.cost - b.cost;
      }
      // Closest to complete: prioritize uncompleted packs with highest completion ratio!
      const itemsA = getCollectiblesByPack(a.id);
      const itemsB = getCollectiblesByPack(b.id);
      const ownedA = itemsA.filter((i) => (player.vault[i.id] ?? 0) > 0).length;
      const ownedB = itemsB.filter((i) => (player.vault[i.id] ?? 0) > 0).length;
      const doneA = ownedA >= itemsA.length ? 1 : 0;
      const doneB = ownedB >= itemsB.length ? 1 : 0;
      if (doneA !== doneB) return doneA - doneB;
      const ratioA = ownedA / Math.max(1, itemsA.length);
      const ratioB = ownedB / Math.max(1, itemsB.length);
      if (ratioB !== ratioA) return ratioB - ratioA;
      return ownedB - ownedA;
    });
  }, [category, player.vault, sortMode]);

  const completedPackCount = MYSTERY_PACKS.filter((pack) => {
    const items = getCollectiblesByPack(pack.id);
    return items.every((item) => (player.vault[item.id] ?? 0) > 0);
  }).length;

  const previewPack = previewPackId ? getPackById(previewPackId) : undefined;
  const previewItems = previewPack ? getCollectiblesByPack(previewPack.id) : [];
  const previewOwnedCount = previewItems.filter((i) => (player.vault[i.id] ?? 0) > 0).length;

  const pityProgressPct = Math.min(
    100,
    Math.round((pityCount / Math.max(1, PACK_EPIC_PITY_THRESHOLD)) * 100),
  );

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border-2 border-[#E7DEC9] bg-gradient-to-br from-[#FFFDF7] via-[#FFF9EC] to-[#FFF2D9] px-4 py-3.5 sm:px-5 sm:py-4 shadow-[0_3px_0_rgba(28,25,23,0.06)] flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1C1917]">
            Pack Market · {MYSTERY_PACKS.length} Themes
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            {completedPackCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] border border-[#F59E0B] px-2.5 py-0.5 text-xs font-extrabold text-[#B45309] tabular-nums">
                <Crown className="h-3.5 w-3.5 text-[#D97706]" />
                {completedPackCount}/{MYSTERY_PACKS.length} Packs Completed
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
                  ? 'Next Pull: Guaranteed Epic+!'
                  : pityCount >= PACK_SOFT_PITY_START
                    ? `2× Epic+ Boost Active (${pityCount}/${PACK_EPIC_PITY_THRESHOLD})`
                    : `Lucky Boost: ${pityCount}/${PACK_EPIC_PITY_THRESHOLD} to Epic+`}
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
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowOdds((v) => !v)}
            className="qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border-2 border-[#E5DAC2] bg-white/95 px-3.5 py-2 text-xs font-extrabold text-[#57534E] shadow-[0_2px_0_rgba(28,25,23,0.05)]"
          >
            <Info className="h-3.5 w-3.5" />
            <span>{showOdds ? 'Hide Odds' : 'Drop Rates'}</span>
          </button>
        </div>
      </div>

      {claimBanner && (
        <div className="flex items-center justify-between gap-2 rounded-2xl border-2 border-[#059669] bg-[#ECFDF5] px-4 py-2.5 text-xs sm:text-sm font-extrabold text-[#047857]">
          <span>{claimBanner}</span>
          <button
            type="button"
            aria-label="Dismiss reward message"
            onClick={() => setClaimBanner(null)}
            className="qv-btn inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#047857]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* ⭐ Pinned Wishlist Pack Goal Banner */}
      {pinnedPack && (() => {
        const remaining = Math.max(0, pinnedPack.cost - player.tokens);
        const pct = Math.max(0, Math.min(100, Math.round((player.tokens / Math.max(1, pinnedPack.cost)) * 100)));
        const ready = remaining === 0;
        return (
          <div className="rounded-3xl border-2 border-[#F59E0B] bg-gradient-to-r from-[#FFFBEB] to-[#FEF3C7] p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-3 min-w-0">
              <PackEnvelopeArt packId={pinnedPack.id} size={46} />
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#B45309]">
                  <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#D97706]" />
                  <span>Wishlist Goal</span>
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
                      ? '🎉 Ready to open!'
                      : `${remaining} more Tokens (${player.tokens}/${pinnedPack.cost})`}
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
                  <span>Open Now · {pinnedPack.cost}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onGoToQuests}
                  className="qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#2563EB] px-3.5 py-2 text-xs font-extrabold text-white"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Earn Tokens</span>
                </button>
              )}
              {onToggleWishlistPack && (
                <button
                  type="button"
                  aria-label="Unpin wishlist pack"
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

      {/* Boutique Counter Category Ribbon + Sort Bar */}
      <div className="rounded-2xl border border-[#E7E2D8] bg-[#FFFDF9] p-2.5 space-y-2 shadow-[0_2px_0_rgba(28,25,23,0.04)]">
        <div className="relative">
          <div className="qv-no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 pr-8">
            {PACK_CATEGORIES.map((cat) => {
              const active = category === cat.id;
              const isStorybookTab = cat.id === 'storybook';
              return (
                <button
                  key={cat.id}
                  type="button"
                  data-testid={isStorybookTab ? 'market-category-storybook' : undefined}
                  onClick={() => setCategory(cat.id)}
                  className={`qv-btn shrink-0 min-h-[38px] rounded-2xl border-2 px-3 py-1 text-xs font-extrabold whitespace-nowrap transition-colors ${
                    active
                      ? isStorybookTab
                        ? 'border-[#5C4033] bg-[#5C4033] text-[#FEF3C7] shadow-[0_2px_0_#3F2A1D]'
                        : 'border-[#1C1917] bg-[#1C1917] text-white shadow-[0_2px_0_#1C1917]'
                      : isStorybookTab
                        ? 'border-[#E5C185] bg-gradient-to-r from-[#FFFBEB] to-[#FEF3C7] text-[#92400E]'
                        : 'border-[#E7E2D8] bg-white text-[#57534E]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[#FFFDF9] via-[#FFFDF9]/85 to-transparent"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EFEAE0] pt-2">
          <span className="text-xs font-extrabold text-[#78716C] tabular-nums">
            Showing {visiblePacks.length} {visiblePacks.length === 1 ? 'theme pack' : 'theme packs'}
          </span>
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#78716C]">
              <ArrowUpDown className="h-3.5 w-3.5" />
              <span>Sort:</span>
            </span>
            {(
              [
                { id: 'default', label: 'Default', testId: 'market-sort-default' },
                { id: 'closest', label: 'Almost Complete', testId: 'market-sort-closest' },
                { id: 'price', label: 'Price ↑', testId: 'market-sort-price' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                data-testid={opt.testId}
                aria-pressed={sortMode === opt.id}
                onClick={() => setSortMode(opt.id)}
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

      {showOdds && (
        <div className="qv-surface rounded-2xl p-4 space-y-2.5">
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
            {RARITY_ORDER.map((r) => {
              const cfg = RARITY_CONFIGS[r];
              const isChroma = r === 'chroma';
              return (
                <div key={r} className="rounded-xl px-2.5 py-2 text-center" style={{ backgroundColor: cfg.bgTintHex }}>
                  <span
                    className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-extrabold text-white ${isChroma ? 'qv-chroma-bg' : ''}`}
                    style={!isChroma ? { backgroundColor: cfg.colorHex } : undefined}
                  >
                    {cfg.label}
                  </span>
                  <div className="mt-1 font-display text-sm font-extrabold tabular-nums">{cfg.weight}%</div>
                  <div className="text-[11px] font-semibold text-[#57534E] tabular-nums">Sell +{cfg.resaleTokens}</div>
                </div>
              );
            })}
          </div>
          <p className="text-xs font-semibold text-[#57534E] text-center">
            ✨ Lucky Boost: 2× Epic+ odds after {PACK_SOFT_PITY_START} pulls · Guaranteed Epic+ at {PACK_EPIC_PITY_THRESHOLD} pulls!
          </p>
        </div>
      )}

      {!canAffordAny && (
        <div className="rounded-3xl border-2 border-[#E7E2D8] bg-[#F3EFE7] p-4 flex flex-wrap items-center justify-between gap-3">
          <span className="font-display text-base font-extrabold tabular-nums">
            Need {minPackCost - player.tokens} more Tokens for a Mini Pack!
          </span>
          <button
            type="button"
            onClick={onGoToQuests}
            className="qv-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#2563EB] px-4 py-2 text-sm font-extrabold text-white"
          >
            <BookOpen className="h-4 w-4" />
            <span>Play Quests</span>
          </button>
        </div>
      )}

      {(() => {
        const splitStorybookShowcase = category === 'all' && sortMode === 'default';
        const storybookPacks = splitStorybookShowcase
          ? visiblePacks.filter((p) => p.category === 'storybook')
          : [];
        const mainGridPacks = splitStorybookShowcase
          ? visiblePacks.filter((p) => p.category !== 'storybook')
          : visiblePacks;

        const renderPackCard = (pack: (typeof MYSTERY_PACKS)[number]) => {
          const items = getCollectiblesByPack(pack.id);
          const ownedCount = items.filter((item) => (player.vault[item.id] ?? 0) > 0).length;
          const isComplete = ownedCount === items.length;
          const isClaimed = claimedSet.has(pack.id);
          const canClaimBonus = isComplete && !isClaimed && Boolean(onClaimPackCompletion);
          const setReward = getPackCompletionReward(pack.id);
          const isPinned = player.pinnedWishlistPackId === pack.id;
          const isStorybook = pack.category === 'storybook';
          const canAffordPack = player.tokens >= pack.cost;
          const canAffordMulti = Boolean(onOpenPackMulti) && player.tokens >= pack.cost * PACK_MULTI_OPEN_COUNT;
          const sizeBadge = pack.editionTag
            ? { label: pack.editionTag, cls: 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B]' }
            : pack.cost < PACK_COST
              ? { label: `Mini · ${items.length}`, cls: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]' }
              : pack.cost > PACK_COST
                ? { label: `Deluxe · ${items.length}`, cls: 'bg-[#FAF5FF] text-[#7C3AED] border-[#DDD6FE]' }
                : items.length !== 8
                  ? { label: `${items.length} Cards`, cls: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]' }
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
                  {ownedCount}/{items.length}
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
                    <span>Preview</span>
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
                <h2 className="font-display text-xl font-extrabold text-[#1C1917]">
                  {pack.name}
                </h2>
                <p className="mt-0.5 text-xs font-medium text-[#57534E] line-clamp-2">
                  {pack.subtitle}
                </p>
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
                          `🎉 ${pack.name} Complete Bonus claimed! +${res.tokensAwarded} Tokens & +${res.starDustAwarded} Star Dust!`,
                        );
                      }
                    }}
                    className="qv-arcade-btn inline-flex min-h-[42px] w-full items-center justify-center gap-1 rounded-2xl border-2 border-[#1C1917] bg-[#F59E0B] px-2.5 py-2 font-display text-xs font-extrabold text-[#1C1917] tabular-nums whitespace-nowrap"
                    style={{ borderBottomColor: '#B45309' }}
                  >
                    <Gift className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      Claim Set Bonus · +{setReward.tokens}🪙 +{setReward.starDust}✨
                    </span>
                  </button>
                )}

                {isComplete && isClaimed && (
                  <div className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] px-2.5 py-0.5 text-[11px] font-extrabold text-[#047857]">
                    <Check className="h-3 w-3" />
                    <span>Set Bonus Claimed</span>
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
                    style={canAffordPack ? { backgroundColor: pack.accentHex, borderBottomColor: '#1C1917' } : undefined}
                  >
                    <Coins className="h-4 w-4" />
                    <span>Open · {pack.cost}</span>
                  </button>

                  {onOpenPackMulti && (
                    <button
                      type="button"
                      data-testid={`open-pack-multi-${pack.id}`}
                      disabled={!canAffordMulti}
                      onClick={() => onOpenPackMulti(pack.id)}
                      title={`Open ${PACK_MULTI_OPEN_COUNT} packs (${pack.cost * PACK_MULTI_OPEN_COUNT} Tokens)`}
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
          <div className="space-y-6">
            {storybookPacks.length > 0 && (
              <section
                aria-label="繪本典藏系列"
                data-testid="market-storybook-showcase"
                className="rounded-3xl border-2 border-[#E5C185] bg-gradient-to-br from-[#FFFDF7] via-[#FEF7E7] to-[#FDF2D6] p-4 sm:p-5 space-y-4 shadow-[0_3px_0_rgba(92,64,51,0.08)]"
              >
                <div className="space-y-0.5">
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E5C185] bg-white/90 px-2.5 py-0.5 text-[11px] font-extrabold text-[#92400E]">
                    <Sparkles className="h-3.5 w-3.5 text-[#D97706]" />
                    <span>NEW · 與 2.5D 小屋 100% 同畫風 · {storybookPacks.length} 大主題</span>
                  </div>
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#3F2A1D]">
                    🎨 繪本典藏系列 · 全幅水彩收藏卡
                  </h2>
                  <p className="text-xs font-bold text-[#786557]">
                    一卡三享：全幅水彩閃卡 ＋ 3D 翻面聽雙語小百科 ＋ 去背水彩小屋夥伴！
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {storybookPacks.map(renderPackCard)}
                </div>
              </section>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {mainGridPacks.map(renderPackCard)}
            </div>
          </div>
        );
      })()}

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
                  {previewPack.subtitle} · Collected {previewOwnedCount}/{previewItems.length}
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
                <span>Open ×1 ({previewPack.cost})</span>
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
                  <span>Open ×{PACK_MULTI_OPEN_COUNT} ({previewPack.cost * PACK_MULTI_OPEN_COUNT})</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

