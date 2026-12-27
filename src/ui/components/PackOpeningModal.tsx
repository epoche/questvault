import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, Coins, Crown, RefreshCw, Sparkles, UserCheck, Wand2, X } from 'lucide-react';
import { audioService } from '../../core/audio';
import {
  getMeltStarDustValue,
  PACK_MULTI_OPEN_COUNT,
  SHINY_CRAFT_COPIES_REQUIRED,
  type MultiPackPullEntry,
} from '../../core/economy';
import { getPackById, PACK_COST, RARITY_CONFIGS, RARITY_ORDER } from '../../core/packs';
import type { Collectible, PackId, Rarity } from '../../core/types';
import { CollectibleArt, PackEnvelopeArt } from '../artwork/CollectibleArt';
import { useDialogA11y } from '../hooks/useDialogA11y';

export interface PackPullViewData {
  packId: PackId;
  collectible: Collectible;
  isNew: boolean;
  newCount: number;
  pityTriggered?: boolean;
  packJustCompleted?: boolean;
}

export interface MultiPackPullViewData {
  packId: PackId;
  pulls: MultiPackPullEntry[];
  packJustCompleted: boolean;
}

interface PackOpeningModalProps {
  pull: PackPullViewData | null;
  multiPull?: MultiPackPullViewData | null;
  tokensRemaining: number;
  isEquipped: boolean;
  isShiny?: boolean;
  onClose: () => void;
  onOpenAnother: (packId: PackId) => void;
  onOpenMulti?: (packId: PackId) => void;
  onEquip: (collectibleId: string) => void;
  onSellDuplicate: (collectibleId: string) => void;
  onMeltDuplicate?: (collectibleId: string) => void;
  onCraftShiny?: (collectibleId: string) => void;
  onMeltAllDupes?: (collectibleIds: string[]) => void;
}

function getHighestRarity(pulls: MultiPackPullEntry[]): Rarity {
  let bestIdx = 0;
  for (const p of pulls) {
    const idx = RARITY_ORDER.indexOf(p.collectible.rarity);
    if (idx > bestIdx) bestIdx = idx;
  }
  return RARITY_ORDER[bestIdx] ?? 'common';
}

export const PackOpeningModal: React.FC<PackOpeningModalProps> = ({
  pull,
  multiPull = null,
  tokensRemaining,
  isEquipped,
  isShiny = false,
  onClose,
  onOpenAnother,
  onOpenMulti,
  onEquip,
  onSellDuplicate,
  onMeltDuplicate,
  onCraftShiny,
  onMeltAllDupes,
}) => {
  const prefersReduced = useReducedMotion();
  const [phase, setPhase] = useState<'shaking' | 'revealed'>('shaking');
  const [dupAction, setDupAction] = useState<'none' | 'sold' | 'melted' | 'crafted'>('none');
  const [meltedAllMulti, setMeltedAllMulti] = useState(false);
  const timerRef = React.useRef<number | null>(null);
  const revealedRef = React.useRef(false);
  const dupActionLockRef = React.useRef(false);
  const meltedAllLockRef = React.useRef(false);

  const activePackId = pull?.packId ?? multiPull?.packId ?? null;
  const activeRarity: Rarity = useMemo(() => {
    if (pull) return pull.collectible.rarity;
    if (multiPull && multiPull.pulls.length > 0) return getHighestRarity(multiPull.pulls);
    return 'common';
  }, [multiPull, pull]);

  const isDramaticRarity = activeRarity === 'legendary' || activeRarity === 'chroma';

  const revealNow = React.useCallback((rarity: Rarity) => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (revealedRef.current) return;
    revealedRef.current = true;
    setPhase('revealed');
    audioService.playPackReveal(rarity);
  }, []);

  useEffect(() => {
    if (!pull && !multiPull) {
      revealedRef.current = false;
      dupActionLockRef.current = false;
      meltedAllLockRef.current = false;
      return;
    }
    revealedRef.current = false;
    dupActionLockRef.current = false;
    meltedAllLockRef.current = false;
    setDupAction('none');
    setMeltedAllMulti(false);

    if (prefersReduced) {
      revealedRef.current = true;
      setPhase('revealed');
      audioService.playPackReveal(activeRarity);
      return;
    }

    setPhase('shaking');
    audioService.playPackShake();

    const shakeDurationMs = isDramaticRarity ? 850 : 520;
    timerRef.current = window.setTimeout(() => {
      revealNow(activeRarity);
    }, shakeDurationMs);

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [activeRarity, isDramaticRarity, multiPull, prefersReduced, pull, revealNow]);

  const isOpen = Boolean(pull || multiPull);
  const dialogRef = useDialogA11y<HTMLDivElement>({
    open: isOpen,
    onClose,
    canClose: phase === 'revealed',
  });

  const rarityInfo = RARITY_CONFIGS[activeRarity];
  const packCost = activePackId ? (getPackById(activePackId)?.cost ?? PACK_COST) : PACK_COST;
  const multiCost = packCost * PACK_MULTI_OPEN_COUNT;
  const isHighRarity =
    activeRarity === 'epic' || activeRarity === 'legendary' || activeRarity === 'chroma';
  const isChroma = activeRarity === 'chroma';

  const effectiveShiny = isShiny || dupAction === 'crafted';
  const singleMeltDust = pull ? getMeltStarDustValue(pull.collectible) : 0;
  const canCraftSingleShiny = Boolean(
    pull &&
      !pull.isNew &&
      dupAction === 'none' &&
      !effectiveShiny &&
      pull.newCount >= SHINY_CRAFT_COPIES_REQUIRED &&
      onCraftShiny,
  );

  const multiDupeEntries = useMemo(
    () => (multiPull ? multiPull.pulls.filter((p) => !p.isNew) : []),
    [multiPull],
  );
  const multiTotalMeltDust = useMemo(
    () => multiDupeEntries.reduce((sum, p) => sum + getMeltStarDustValue(p.collectible), 0),
    [multiDupeEntries],
  );

  return (
    <AnimatePresence>
      {isOpen && activePackId && (
        <motion.div
          ref={dialogRef}
          key="pack-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Mystery Pack Reveal"
          tabIndex={-1}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/65 backdrop-blur-xs p-4 overflow-y-auto"
          onClick={() => {
            if (phase === 'revealed') onClose();
          }}
        >
          <motion.div
            key="pack-stage"
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className={`relative w-full ${
              multiPull ? 'max-w-2xl' : 'max-w-md'
            } rounded-3xl border-2 border-[#1C1917] bg-[#FAF7F2] p-5 sm:p-6 text-center shadow-2xl overflow-hidden my-auto`}
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close reveal"
              className="qv-btn absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E5DFD3] bg-white text-[#57534E] hover:text-[#1C1917]"
            >
              <X className="h-4 w-4" />
            </button>

            {phase === 'shaking' ? (
              <div className="py-10 flex flex-col items-center">
                <motion.div
                  animate={{
                    rotate: isDramaticRarity
                      ? [0, -9, 9, -12, 12, -14, 14, 0]
                      : [0, -7, 7, -9, 9, 0],
                    scale: isDramaticRarity
                      ? [1, 1.05, 1.08, 1.12, 1.16, 1.22]
                      : [1, 1.04, 1.06, 1.09, 1.12, 1.16],
                  }}
                  transition={{ duration: isDramaticRarity ? 0.82 : 0.5, ease: 'easeInOut' }}
                  onClick={() => revealNow(activeRarity)}
                  className="cursor-pointer relative"
                >
                  {isDramaticRarity && (
                    <div
                      className={`pointer-events-none absolute -inset-4 rounded-full blur-xl opacity-55 ${
                        isChroma ? 'qv-chroma-bg' : 'bg-[#F59E0B]'
                      }`}
                    />
                  )}
                  <PackEnvelopeArt packId={activePackId} size={142} />
                </motion.div>
                <p className="mt-5 font-display text-xl font-extrabold text-[#1C1917]">
                  {isDramaticRarity
                    ? '✨ Something ULTRA RARE is glowing...'
                    : multiPull
                      ? `Opening ${multiPull.pulls.length} Packs...`
                      : 'Ripping open pack...'}
                </p>
              </div>
            ) : multiPull ? (
              /* ═══════════ 5-PACK MULTI-OPEN REVEAL ═══════════ */
              <div className="pt-2 space-y-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-[#1C1917] px-3 py-1 text-xs font-extrabold text-white">
                    <Sparkles className="h-3.5 w-3.5 text-[#F59E0B]" />
                    <span>{multiPull.pulls.length}-Pack Burst Reveal!</span>
                  </div>
                  <h2 className="font-display text-2xl font-extrabold text-[#1C1917]">
                    {getPackById(multiPull.packId)?.name ?? 'Mystery Pack'}
                  </h2>
                  {multiPull.packJustCompleted && (
                    <div className="mx-auto inline-flex items-center gap-1.5 rounded-full border-2 border-[#D97706] bg-[#FEF3C7] px-3.5 py-1 text-xs font-extrabold text-[#92400E]">
                      <Crown className="h-4 w-4 text-[#D97706]" />
                      <span>Pack Complete! Claim your Set Bonus in the Market!</span>
                    </div>
                  )}
                </div>

                <div
                  data-testid="multi-pack-grid"
                  className="grid grid-cols-2 sm:grid-cols-5 gap-2.5"
                >
                  {multiPull.pulls.map((entry, idx) => {
                    const rCfg = RARITY_CONFIGS[entry.collectible.rarity];
                    const itemChroma = entry.collectible.rarity === 'chroma';
                    return (
                      <div
                        key={`${entry.collectible.id}-${idx}`}
                        className="rounded-2xl border-2 p-2.5 flex flex-col items-center justify-between gap-1.5 bg-white"
                        style={{
                          borderColor: itemChroma ? '#C026D3' : rCfg.colorHex,
                          backgroundColor: rCfg.bgTintHex,
                        }}
                      >
                        <div className="flex flex-wrap items-center justify-center gap-1">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold text-white ${
                              itemChroma ? 'qv-chroma-bg' : ''
                            }`}
                            style={!itemChroma ? { backgroundColor: rCfg.colorHex } : undefined}
                          >
                            {rCfg.label}
                          </span>
                          {entry.isNew ? (
                            <span className="rounded-full bg-[#DCFCE7] px-1.5 py-0.5 text-[10px] font-extrabold text-[#047857]">
                              NEW
                            </span>
                          ) : (
                            <span className="rounded-full bg-white/90 px-1.5 py-0.5 text-[10px] font-bold text-[#57534E] tabular-nums">
                              ×{entry.newCount}
                            </span>
                          )}
                        </div>
                        <div className="rounded-xl bg-white p-1">
                          <CollectibleArt id={entry.collectible.id} size={74} />
                        </div>
                        <div className="font-display text-xs font-extrabold text-[#1C1917] leading-tight line-clamp-2">
                          {entry.collectible.name}
                        </div>
                        {entry.pityTriggered && (
                          <span className="rounded-full bg-[#FEF08A] px-1.5 py-0.5 text-[9px] font-extrabold text-[#78350F]">
                            ✨ LUCKY
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center gap-2.5 pt-1">
                  {multiDupeEntries.length > 0 && onMeltAllDupes && (
                    <button
                      type="button"
                      data-testid="pack-melt-all-btn"
                      disabled={meltedAllMulti}
                      onClick={() => {
                        if (meltedAllLockRef.current || meltedAllMulti) return;
                        meltedAllLockRef.current = true;
                        onMeltAllDupes(multiDupeEntries.map((p) => p.collectible.id));
                        setMeltedAllMulti(true);
                      }}
                      className={`qv-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border-2 px-4 py-2 text-sm font-extrabold tabular-nums ${
                        meltedAllMulti
                          ? 'border-[#059669] bg-[#ECFDF5] text-[#047857]'
                          : 'border-[#1C1917] bg-[#F5F3FF] text-[#6D28D9]'
                      }`}
                    >
                      <Wand2 className="h-4 w-4" />
                      <span>
                        {meltedAllMulti
                          ? `Melted +${multiTotalMeltDust} Dust!`
                          : `Melt ${multiDupeEntries.length} Dupes (+${multiTotalMeltDust} ✨)`}
                      </span>
                    </button>
                  )}

                  {onOpenMulti && tokensRemaining >= multiCost && (
                    <button
                      type="button"
                      onClick={() => onOpenMulti(multiPull.packId)}
                      className="qv-arcade-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#7C3AED] px-5 py-2 font-display text-sm font-extrabold text-white tabular-nums"
                      style={{ borderBottomColor: '#4C1D95' }}
                    >
                      <RefreshCw className="h-4 w-4" />
                      <span>Open ×{PACK_MULTI_OPEN_COUNT} Again ({multiCost})</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onClose}
                    className="qv-btn inline-flex min-h-[44px] items-center justify-center rounded-2xl border-2 border-[#1C1917] bg-[#1C1917] px-5 py-2 font-display text-sm font-extrabold text-white"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              /* ═══════════ SINGLE PACK REVEAL ═══════════ */
              pull && (
                <div className="pt-2 flex flex-col items-center">
                  {/* Soft rarity burst ring behind Collectible */}
                  <div className="relative flex items-center justify-center my-2">
                    {!prefersReduced && isHighRarity && (
                      <motion.div
                        initial={{ scale: 0.5, opacity: 0.9 }}
                        animate={{ scale: 1.45, opacity: 0 }}
                        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                        className={`pointer-events-none absolute h-36 w-36 rounded-full ${
                          isChroma ? 'qv-chroma-bg' : ''
                        }`}
                        style={!isChroma ? { backgroundColor: rarityInfo.colorHex } : undefined}
                      />
                    )}

                    <motion.div
                      initial={prefersReduced ? { opacity: 0 } : { scale: 0.55, y: 18, opacity: 0 }}
                      animate={{ scale: 1, y: 0, opacity: 1 }}
                      transition={{ type: 'spring', stiffness: 360, damping: 22 }}
                      className={`rounded-3xl p-1.5 ${isChroma ? 'qv-chroma-bg' : ''}`}
                      style={
                        !isChroma
                          ? {
                              backgroundColor: rarityInfo.bgTintHex,
                              border: `2.5px solid ${rarityInfo.colorHex}`,
                            }
                          : undefined
                      }
                    >
                      <div className="rounded-[20px] bg-white p-2">
                        <CollectibleArt id={pull.collectible.id} size={136} shiny={effectiveShiny} />
                      </div>
                    </motion.div>
                  </div>

                  {/* Rarity + New/Duplicate/Lucky pills */}
                  <motion.div
                    initial={prefersReduced ? { opacity: 0 } : { y: 8, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: prefersReduced ? 0 : 0.14, duration: 0.25 }}
                    className="mt-3 flex flex-wrap items-center justify-center gap-2"
                  >
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-white ${
                        isChroma ? 'qv-chroma-bg' : ''
                      }`}
                      style={!isChroma ? { backgroundColor: rarityInfo.colorHex } : undefined}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      {rarityInfo.label}
                    </span>

                    {pull.pityTriggered && (
                      <span className="inline-flex items-center rounded-full border border-[#D97706] bg-[#FEF08A] px-2.5 py-1 text-xs font-extrabold text-[#78350F]">
                        ✨ LUCKY BOOST!
                      </span>
                    )}

                    {pull.isNew ? (
                      <span className="inline-flex items-center rounded-full bg-[#DCFCE7] px-3 py-1 text-xs font-extrabold text-[#047857]">
                        NEW IN VAULT
                      </span>
                    ) : (
                      <>
                        <span className="inline-flex items-center rounded-full bg-[#F3EFE7] px-3 py-1 text-xs font-bold text-[#57534E] tabular-nums">
                          Owned ×
                          {dupAction === 'sold' || dupAction === 'melted'
                            ? Math.max(1, pull.newCount - 1)
                            : dupAction === 'crafted'
                              ? Math.max(1, pull.newCount - 2)
                              : pull.newCount}
                        </span>
                        {effectiveShiny ? (
                          <span
                            data-testid="pack-already-shiny-badge"
                            className="inline-flex items-center rounded-full bg-[#FEF3C7] border border-[#F59E0B] px-2.5 py-1 text-[11px] font-extrabold text-[#92400E]"
                          >
                            ✨ {dupAction === 'crafted' ? 'Shiny Foil Crafted!' : 'Already Shiny!'}
                          </span>
                        ) : (
                          dupAction === 'none' && (
                            <span className="inline-flex items-center rounded-full bg-[#FEF3C7] px-2.5 py-1 text-[11px] font-extrabold text-[#B45309] tabular-nums">
                              {pull.newCount >= SHINY_CRAFT_COPIES_REQUIRED
                                ? '✨ Ready for Shiny!'
                                : `${pull.newCount}/${SHINY_CRAFT_COPIES_REQUIRED} toward ✨ Shiny`}
                            </span>
                          )
                        )}
                      </>
                    )}
                  </motion.div>

                  {pull.packJustCompleted && (
                    <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border-2 border-[#D97706] bg-[#FEF3C7] px-3 py-1 text-xs font-extrabold text-[#92400E]">
                      <Crown className="h-3.5 w-3.5 text-[#D97706]" />
                      <span>Pack Complete! Claim Set Bonus in Market!</span>
                    </div>
                  )}

                  <motion.h2
                    initial={prefersReduced ? { opacity: 0 } : { y: 8, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: prefersReduced ? 0 : 0.18, duration: 0.25 }}
                    className="mt-3 font-display text-3xl font-extrabold text-[#1C1917]"
                  >
                    {effectiveShiny ? `✨ ${pull.collectible.name}` : pull.collectible.name}
                  </motion.h2>

                  <p className="mt-1 max-w-xs text-sm text-[#57534E]">
                    {pull.collectible.tagline}
                  </p>

                  {/* Immediate interactive actions */}
                  <div className="mt-5 flex w-full flex-col gap-2.5">
                    {canCraftSingleShiny && (
                      <button
                        type="button"
                        data-testid="pack-craft-shiny-btn"
                        onClick={() => {
                          if (dupActionLockRef.current) return;
                          dupActionLockRef.current = true;
                          onCraftShiny?.(pull.collectible.id);
                          setDupAction('crafted');
                        }}
                        className="qv-arcade-btn inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-gradient-to-r from-[#FEF08A] to-[#FDE047] px-4 py-2.5 font-display text-sm font-extrabold text-[#1C1917]"
                        style={{ borderBottomColor: '#B45309' }}
                      >
                        <Sparkles className="h-4 w-4 text-[#B45309]" />
                        <span>Craft ✨ Shiny Foil Now (3→1)!</span>
                      </button>
                    )}

                    {!pull.isNew && dupAction === 'none' ? (
                      <div className="grid grid-cols-2 gap-2">
                        {onMeltDuplicate && (
                          <button
                            type="button"
                            data-testid="pack-melt-btn"
                            onClick={() => {
                              if (dupActionLockRef.current) return;
                              dupActionLockRef.current = true;
                              onMeltDuplicate(pull.collectible.id);
                              setDupAction('melted');
                            }}
                            className="qv-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#F5F3FF] px-3 py-2 text-sm font-extrabold text-[#6D28D9] tabular-nums"
                          >
                            <Wand2 className="h-4 w-4 text-[#7C3AED]" />
                            <span>Melt +{singleMeltDust} ✨</span>
                          </button>
                        )}

                        <button
                          type="button"
                          data-testid="pack-sell-btn"
                          onClick={() => {
                            if (dupActionLockRef.current) return;
                            dupActionLockRef.current = true;
                            onSellDuplicate(pull.collectible.id);
                            setDupAction('sold');
                          }}
                          className="qv-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#FEF3C7] px-3 py-2 text-sm font-extrabold text-[#1C1917] tabular-nums"
                        >
                          <Coins className="h-4 w-4 text-[#D97706]" />
                          <span>Sell +{rarityInfo.resaleTokens}</span>
                        </button>

                        <button
                          type="button"
                          disabled={isEquipped}
                          onClick={() => onEquip(pull.collectible.id)}
                          className={`qv-btn inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-2xl border-2 px-3 py-2 text-xs sm:text-sm font-bold ${
                            isEquipped
                              ? 'border-[#059669] bg-[#ECFDF5] text-[#047857]'
                              : 'border-[#1C1917] bg-white text-[#1C1917]'
                          } ${!onMeltDuplicate ? 'col-span-2' : ''}`}
                        >
                          {isEquipped ? <Check className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
                          <span>{isEquipped ? 'Equipped' : 'Set Avatar'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={onClose}
                          className="qv-btn inline-flex min-h-[42px] items-center justify-center rounded-2xl border border-[#E5DFD3] bg-white px-3 py-2 text-xs font-bold text-[#57534E] hover:border-[#1C1917] hover:text-[#1C1917]"
                        >
                          Keep &amp; Done
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          disabled={isEquipped}
                          onClick={() => onEquip(pull.collectible.id)}
                          className={`qv-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border-2 px-3 py-2 text-sm font-bold ${
                            isEquipped
                              ? 'border-[#059669] bg-[#ECFDF5] text-[#047857]'
                              : 'border-[#1C1917] bg-white text-[#1C1917]'
                          }`}
                        >
                          {isEquipped ? <Check className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
                          <span>{isEquipped ? 'Equipped' : 'Set Avatar'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={onClose}
                          className="qv-btn inline-flex min-h-[44px] items-center justify-center rounded-2xl border-2 border-[#E5DFD3] bg-white px-3 py-2 text-sm font-bold text-[#57534E]"
                        >
                          Done
                        </button>
                      </div>
                    )}

                    {tokensRemaining >= packCost ? (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenAnother(pull.packId)}
                          className="qv-btn flex-1 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border-2 border-[#1C1917] bg-[#2563EB] px-4 py-2.5 font-display text-sm sm:text-base font-extrabold text-white tabular-nums"
                        >
                          <RefreshCw className="h-4 w-4" />
                          <span>Open Again ({packCost})</span>
                        </button>
                        {onOpenMulti && tokensRemaining >= multiCost && (
                          <button
                            type="button"
                            onClick={() => onOpenMulti(pull.packId)}
                            className="qv-btn inline-flex min-h-[48px] items-center justify-center gap-1 rounded-2xl border-2 border-[#1C1917] bg-[#7C3AED] px-3.5 py-2.5 font-display text-sm font-extrabold text-white tabular-nums"
                          >
                            <span>×{PACK_MULTI_OPEN_COUNT}</span>
                          </button>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={onClose}
                        className="qv-btn w-full min-h-[48px] rounded-2xl border-2 border-[#1C1917] bg-[#1C1917] px-4 py-2.5 font-display text-base font-extrabold text-white"
                      >
                        Back to Market
                      </button>
                    )}
                  </div>
                </div>
              )
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

