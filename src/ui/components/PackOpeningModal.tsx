import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotionConfig } from 'motion/react';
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
import { PackEnvelopeArt } from '../artwork/CollectibleArt';
import { CelebrationBurstLayer } from '../artwork/SparkleParticles';
import { useDialogA11y } from '../hooks/useDialogA11y';
import { useSafeTimers } from '../hooks/useSafeTimers';
import { useChildLabels } from '../i18n/ChildLangContext';
import { CollectibleCardFrame } from './CollectibleCardFrame';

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
  showZhuyin?: boolean;
  /** True while ConfirmOpenPackModal is stacked on top of this reveal dialog. */
  confirmDialogOpen?: boolean;
  onToggleZhuyin?: () => void;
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

/** Organic shrinking wave delays (in seconds) for 5-pack card reveal — reads as a wave, not a metronome. */
const MULTI_CARD_WAVE_DELAYS = [0, 0.065, 0.12, 0.165, 0.2] as const;

const SEAM_GLOW_BY_RARITY: Record<Rarity, string> = {
  common: '#E2E8F0',
  uncommon: '#34D399',
  rare: '#60A5FA',
  epic: '#A78BFA',
  legendary: '#F59E0B',
  chroma: '#EC4899',
};

export const PackOpeningModal: React.FC<PackOpeningModalProps> = ({
  pull,
  multiPull = null,
  tokensRemaining,
  isEquipped,
  isShiny = false,
  showZhuyin = false,
  confirmDialogOpen = false,
  onToggleZhuyin,
  onClose,
  onOpenAnother,
  onOpenMulti,
  onEquip,
  onSellDuplicate,
  onMeltDuplicate,
  onCraftShiny,
  onMeltAllDupes,
}) => {
  const { t } = useChildLabels();
  const prefersReduced = Boolean(useReducedMotionConfig());
  const { clearAll, scheduleTimeout } = useSafeTimers({ stopSpeechOnUnmount: true });
  const activeEntry: PackPullViewData | MultiPackPullViewData | null = pull ?? multiPull;
  const [phaseState, setPhaseState] = useState<{
    entry: PackPullViewData | MultiPackPullViewData | null;
    phase: 'shaking' | 'tearing' | 'revealed';
  }>({ entry: null, phase: 'shaking' });
  const [dupActionState, setDupActionState] = useState<{
    entry: PackPullViewData | MultiPackPullViewData | null;
    action: 'none' | 'sold' | 'melted' | 'crafted';
  }>({ entry: null, action: 'none' });
  const [meltedAllState, setMeltedAllState] = useState<{
    entry: PackPullViewData | MultiPackPullViewData | null;
    melted: boolean;
  }>({ entry: null, melted: false });
  const [inspectedMultiState, setInspectedMultiState] = useState<{
    entry: PackPullViewData | MultiPackPullViewData | null;
    collectible: Collectible | null;
  }>({ entry: null, collectible: null });
  const revealedRef = React.useRef(false);
  const dupActionLockRef = React.useRef(false);
  const meltedAllLockRef = React.useRef(false);
  const openLockRef = React.useRef(false);

  const phase: 'shaking' | 'tearing' | 'revealed' =
    phaseState.entry === activeEntry
      ? phaseState.phase
      : prefersReduced
        ? 'revealed'
        : 'shaking';
  const dupAction: 'none' | 'sold' | 'melted' | 'crafted' =
    dupActionState.entry === activeEntry ? dupActionState.action : 'none';
  const meltedAllMulti: boolean =
    meltedAllState.entry === activeEntry ? meltedAllState.melted : false;
  const inspectedMultiCard: Collectible | null =
    inspectedMultiState.entry === activeEntry ? inspectedMultiState.collectible : null;

  const activePackId = pull?.packId ?? multiPull?.packId ?? null;
  const activeRarity: Rarity = useMemo(() => {
    if (pull) return pull.collectible.rarity;
    if (multiPull && multiPull.pulls.length > 0) return getHighestRarity(multiPull.pulls);
    return 'common';
  }, [multiPull, pull]);

  const isDramaticRarity = activeRarity === 'legendary' || activeRarity === 'chroma';

  const revealNow = React.useCallback(
    (rarity: Rarity, entry: PackPullViewData | MultiPackPullViewData | null) => {
      clearAll();
      if (revealedRef.current) return;
      revealedRef.current = true;
      setPhaseState({ entry, phase: 'revealed' });
      audioService.playPackReveal(rarity);
    },
    [clearAll],
  );

  useEffect(() => {
    clearAll();
    audioService.stopSpeech();
    revealedRef.current = false;
    dupActionLockRef.current = false;
    meltedAllLockRef.current = false;
    openLockRef.current = false;

    if (!activeEntry) {
      setPhaseState({ entry: null, phase: 'shaking' });
      return;
    }

    if (prefersReduced) {
      revealedRef.current = true;
      setPhaseState({ entry: activeEntry, phase: 'revealed' });
      audioService.playPackReveal(activeRarity);
      return;
    }

    setPhaseState({ entry: activeEntry, phase: 'shaking' });
    audioService.playPackShake();

    const shakeDurationMs = isDramaticRarity ? 560 : 380;
    const tearDurationMs = 280;

    scheduleTimeout(() => {
      if (revealedRef.current) return;
      setPhaseState({ entry: activeEntry, phase: 'tearing' });
      audioService.playPackTear();
      scheduleTimeout(() => {
        revealNow(activeRarity, activeEntry);
      }, tearDurationMs);
    }, shakeDurationMs);

    return () => {
      clearAll();
    };
  }, [activeEntry, activeRarity, clearAll, isDramaticRarity, prefersReduced, revealNow, scheduleTimeout]);

  useEffect(() => {
    if (!confirmDialogOpen) {
      openLockRef.current = false;
    }
  }, [confirmDialogOpen]);

  const handleClose = React.useCallback(() => {
    audioService.stopSpeech();
    onClose();
  }, [onClose]);

  const isOpen = Boolean(pull || multiPull);
  const dialogRef = useDialogA11y<HTMLDivElement>({
    open: isOpen,
    onClose: handleClose,
    canClose: phase === 'revealed' && !confirmDialogOpen,
    suspended: confirmDialogOpen,
  });

  const rarityInfo = RARITY_CONFIGS[activeRarity];
  const seamGlowHex = SEAM_GLOW_BY_RARITY[activeRarity];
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

  const isOpeningStage = phase === 'shaking' || phase === 'tearing';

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
            if (phase === 'revealed' && !confirmDialogOpen) handleClose();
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
              multiPull ? 'max-w-3xl' : 'max-w-md'
            } rounded-3xl border-2 border-[#1C1917] bg-[#FAF7F2] p-5 sm:p-6 text-center shadow-2xl overflow-hidden my-auto`}
          >
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close reveal"
              className="qv-btn absolute right-3.5 top-3.5 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#E5DFD3] bg-white text-[#57534E] hover:text-[#1C1917]"
            >
              <X className="h-4 w-4" />
            </button>

            {isOpeningStage ? (
              <div
                data-testid="pack-opening-stage"
                data-opening-phase={phase}
                className="py-9 flex flex-col items-center"
              >
                {/* Keep pack stage as immediate previousElementSibling of the status <p> for instant tap-to-reveal */}
                <motion.div
                  role="button"
                  tabIndex={0}
                  aria-label="Tap or press Enter to reveal mystery pack"
                  animate={
                    phase === 'tearing'
                      ? { rotate: 0, scale: 1.1 }
                      : {
                          rotate: isDramaticRarity
                            ? [0, -8, 8, -11, 11, -13, 13, 0]
                            : [0, -6, 6, -8, 8, 0],
                          scale: isDramaticRarity
                            ? [1, 1.04, 1.07, 1.11, 1.15]
                            : [1, 1.03, 1.06, 1.09],
                        }
                  }
                  transition={{
                    duration: phase === 'tearing' ? 0.24 : isDramaticRarity ? 0.54 : 0.36,
                    ease: 'easeInOut',
                  }}
                  onClick={() => revealNow(activeRarity, activeEntry)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      revealNow(activeRarity, activeEntry);
                    }
                  }}
                  className="cursor-pointer relative flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706] rounded-3xl"
                >
                  {/* Ambient rarity glow behind the foil pouch */}
                  {(isHighRarity || phase === 'tearing') && (
                    <motion.div
                      initial={{ scale: 0.72, opacity: 0.35 }}
                      animate={
                        phase === 'tearing'
                          ? { scale: 1.65, opacity: 0.85 }
                          : { scale: [0.9, 1.16, 0.96], opacity: [0.35, 0.62, 0.45] }
                      }
                      transition={{ duration: phase === 'tearing' ? 0.26 : 0.45, ease: [0.22, 1, 0.36, 1] }}
                      className={`pointer-events-none absolute -inset-5 rounded-full blur-xl ${
                        isChroma ? 'qv-chroma-bg' : ''
                      }`}
                      style={!isChroma ? { backgroundColor: seamGlowHex } : undefined}
                    />
                  )}

                  {/* Burst ring shooting out of the top foil tear seam during Stage 2 */}
                  {phase === 'tearing' && (
                    <motion.div
                      initial={{ scale: 0.35, opacity: 0.95 }}
                      animate={{ scale: 1.8, opacity: 0 }}
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      className="pointer-events-none absolute -top-2 h-24 w-24 rounded-full border-4"
                      style={{ borderColor: seamGlowHex }}
                    />
                  )}

                  <PackEnvelopeArt
                    packId={activePackId}
                    size={146}
                    torn={phase === 'tearing'}
                    seamGlowColor={isHighRarity || phase === 'tearing' ? seamGlowHex : '#FEF08A'}
                    foilSheen
                  />
                </motion.div>

                <p className="mt-5 font-display text-xl font-extrabold text-[#1C1917]">
                  {isDramaticRarity
                    ? t('✨ Something ULTRA RARE is glowing...', '✨ 耀眼金光閃現！超稀有大獎即將登場…')
                    : multiPull
                      ? t(`Opening ${multiPull.pulls.length} Packs...`, `正在拆開 ${multiPull.pulls.length} 包盲盒…`)
                      : t('Ripping open pack...', '正在撕開神秘卡包…')}
                </p>
                <span className="mt-1 text-xs font-bold text-[#78716C]">
                  {t('Tap the pack to reveal right away', '點一下卡包可立刻揭曉')}
                </span>
              </div>
            ) : multiPull ? (
              /* ═══════════ 5-PACK MULTI-OPEN WAVE REVEAL ═══════════ */
              <div className="pt-2 space-y-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-[#1C1917] px-3 py-1 text-xs font-extrabold text-white">
                    <Sparkles className="h-3.5 w-3.5 text-[#F59E0B]" />
                    <span>
                      {t(`${multiPull.pulls.length}-Pack Burst Reveal!`, `${multiPull.pulls.length} 連抽驚喜大開盒！`)}
                    </span>
                  </div>
                  <h2 className="font-display text-2xl font-extrabold text-[#1C1917]">
                    {getPackById(multiPull.packId)?.name ?? t('Mystery Pack', '神秘盲盒')}
                  </h2>
                  {multiPull.packJustCompleted && (
                    <div className="mx-auto inline-flex items-center gap-1.5 rounded-full border-2 border-[#D97706] bg-[#FEF3C7] px-3.5 py-1 text-xs font-extrabold text-[#92400E]">
                      <Crown className="h-4 w-4 text-[#D97706]" />
                      <span>
                        {t(
                          'Pack Complete! Claim your Set Bonus in the Market!',
                          '整包集齊啦！快回盲盒市集領取集齊大獎！',
                        )}
                      </span>
                    </div>
                  )}
                </div>

                {inspectedMultiCard ? (
                  <div className="flex flex-col items-center gap-3 py-1">
                    <CollectibleCardFrame
                      collectible={inspectedMultiCard}
                      variant="hero"
                      flippable
                      showZhuyin={showZhuyin}
                      onToggleZhuyin={onToggleZhuyin}
                      resetKey={activeEntry}
                    />
                    <button
                      type="button"
                      data-testid="multi-inspect-back-btn"
                      onClick={() => {
                        audioService.stopSpeech();
                        setInspectedMultiState({ entry: activeEntry, collectible: null });
                      }}
                      className="qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border-2 border-[#5C4033] bg-white px-4 py-1.5 text-xs font-extrabold text-[#3F2A1D]"
                    >
                      <span>← 回到 {multiPull.pulls.length} 連抽總覽</span>
                    </button>
                  </div>
                ) : (
                  <div
                    data-testid="multi-pack-grid"
                    className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 items-stretch"
                    style={{ perspective: '900px' }}
                  >
                    {multiPull.pulls.map((entry, idx) => {
                      const waveDelay = prefersReduced
                        ? 0
                        : (MULTI_CARD_WAVE_DELAYS[idx] ?? 0.2);
                      const isStorybookEntry =
                        entry.collectible.artStyle === 'storybook' && Boolean(entry.collectible.lore);
                      return (
                        <motion.div
                          key={`${entry.collectible.id}-${idx}`}
                          initial={
                            prefersReduced
                              ? { opacity: 0 }
                              : { opacity: 0, rotateY: 64, scale: 0.86, y: 14 }
                          }
                          animate={{ opacity: 1, rotateY: 0, scale: 1, y: 0 }}
                          transition={{
                            delay: waveDelay,
                            duration: prefersReduced ? 0.12 : 0.34,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="flex"
                        >
                          <CollectibleCardFrame
                            collectible={entry.collectible}
                            variant="compact"
                            isNew={entry.isNew}
                            count={entry.newCount}
                            pityTriggered={entry.pityTriggered}
                            interactiveTilt={false}
                            onInspect={
                              isStorybookEntry
                                ? () =>
                                    setInspectedMultiState({
                                      entry: activeEntry,
                                      collectible: entry.collectible,
                                    })
                                : undefined
                            }
                          />
                        </motion.div>
                      );
                    })}
                  </div>
                )}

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
                        setMeltedAllState({ entry: activeEntry, melted: true });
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
                          ? t(`Melted +${multiTotalMeltDust} Dust!`, `已分解 +${multiTotalMeltDust} 星塵！`)
                          : t(
                              `Melt ${multiDupeEntries.length} Dupes (+${multiTotalMeltDust} ✨)`,
                              `一鍵分解 ${multiDupeEntries.length} 張重複 (+${multiTotalMeltDust} ✨)`,
                            )}
                      </span>
                    </button>
                  )}

                  {onOpenMulti && tokensRemaining >= multiCost && (
                    <button
                      type="button"
                      onClick={() => {
                        if (openLockRef.current) return;
                        openLockRef.current = true;
                        audioService.stopSpeech();
                        onOpenMulti(multiPull.packId);
                      }}
                      className="qv-arcade-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#7C3AED] px-5 py-2 font-display text-sm font-extrabold text-white tabular-nums"
                      style={{ borderBottomColor: '#4C1D95' }}
                    >
                      <RefreshCw className="h-4 w-4" />
                      <span>
                        {t(
                          `Open ×${PACK_MULTI_OPEN_COUNT} Again (${multiCost})`,
                          `再來 ${PACK_MULTI_OPEN_COUNT} 連抽 (${multiCost})`,
                        )}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleClose}
                    className="qv-btn inline-flex min-h-[44px] items-center justify-center rounded-2xl border-2 border-[#1C1917] bg-[#1C1917] px-5 py-2 font-display text-sm font-extrabold text-white"
                  >
                    {t('Done', '收進圖鑑')}
                  </button>
                </div>
              </div>
            ) : (
              /* ═══════════ SINGLE PACK 3D CARD FLIP REVEAL ═══════════ */
              pull && (
                <div className="pt-1 flex flex-col items-center">
                  {/* Soft rarity light burst behind physical Collector Card */}
                  <div
                    className="relative flex items-center justify-center my-1.5"
                    style={{ perspective: '920px' }}
                  >
                    {!prefersReduced && isHighRarity && (
                      <motion.div
                        initial={{ scale: 0.45, opacity: 0.92 }}
                        animate={{ scale: 1.65, opacity: 0 }}
                        transition={{ duration: 0.68, ease: [0.22, 1, 0.36, 1] }}
                        className={`pointer-events-none absolute h-44 w-44 rounded-full ${
                          isChroma ? 'qv-chroma-bg' : ''
                        }`}
                        style={!isChroma ? { backgroundColor: rarityInfo.colorHex } : undefined}
                      />
                    )}

                    <motion.div
                      className="relative z-10"
                      initial={
                        prefersReduced
                          ? { opacity: 0 }
                          : { rotateY: 82, scale: 0.76, y: 20, opacity: 0 }
                      }
                      animate={{ rotateY: 0, scale: 1, y: 0, opacity: 1 }}
                      transition={
                        prefersReduced
                          ? { duration: 0.14 }
                          : { type: 'spring', stiffness: 310, damping: 22 }
                      }
                    >
                      <CollectibleCardFrame
                        collectible={pull.collectible}
                        variant="hero"
                        shiny={effectiveShiny}
                        flippable
                        showZhuyin={showZhuyin}
                        onToggleZhuyin={onToggleZhuyin}
                        resetKey={activeEntry}
                      />
                    </motion.div>

                    {!prefersReduced && (activeRarity === 'rare' || isHighRarity) && (
                      <CelebrationBurstLayer
                        rarity={activeRarity}
                        cardVariant={pull.collectible.artStyle === 'storybook' ? 'storybook' : 'classic'}
                      />
                    )}
                  </div>

                  {/* Status + New/Duplicate/Lucky pills */}
                  <motion.div
                    initial={prefersReduced ? { opacity: 0 } : { y: 8, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: prefersReduced ? 0 : 0.1, duration: 0.22 }}
                    className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5"
                  >
                    {pull.pityTriggered && (
                      <span className="inline-flex items-center rounded-full border border-[#D97706] bg-[#FEF08A] px-2.5 py-0.5 text-xs font-extrabold text-[#78350F]">
                        {t('✨ LUCKY BOOST!', '✨ 幸運保底發動！')}
                      </span>
                    )}

                    {pull.isNew ? (
                      <span className="inline-flex items-center rounded-full bg-[#DCFCE7] px-3 py-0.5 text-xs font-extrabold text-[#047857]">
                        {t('NEW IN VAULT', '全新入庫！')}
                      </span>
                    ) : (
                      <>
                        <span className="inline-flex items-center rounded-full bg-[#F3EFE7] px-3 py-0.5 text-xs font-bold text-[#57534E] tabular-nums">
                          {t('Owned ×', '已擁有 ×')}
                          {dupAction === 'sold' || dupAction === 'melted'
                            ? Math.max(1, pull.newCount - 1)
                            : dupAction === 'crafted'
                              ? Math.max(1, pull.newCount - 2)
                              : pull.newCount}
                        </span>
                        {effectiveShiny ? (
                          <span
                            data-testid="pack-already-shiny-badge"
                            className="inline-flex items-center rounded-full bg-[#FEF3C7] border border-[#F59E0B] px-2.5 py-0.5 text-[11px] font-extrabold text-[#92400E]"
                          >
                            ✨{' '}
                            {dupAction === 'crafted'
                              ? t('Shiny Foil Crafted!', '閃卡合成成功！')
                              : t('Already Shiny!', '已升級閃卡！')}
                          </span>
                        ) : (
                          dupAction === 'none' && (
                            <span className="inline-flex items-center rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[11px] font-extrabold text-[#B45309] tabular-nums">
                              {pull.newCount >= SHINY_CRAFT_COPIES_REQUIRED
                                ? t('✨ Ready for Shiny!', '✨ 可 3→1 合成閃卡！')
                                : t(
                                    `${pull.newCount}/${SHINY_CRAFT_COPIES_REQUIRED} toward ✨ Shiny`,
                                    `${pull.newCount}/${SHINY_CRAFT_COPIES_REQUIRED} 張合成閃卡`,
                                  )}
                            </span>
                          )
                        )}
                      </>
                    )}
                  </motion.div>

                  {pull.packJustCompleted && (
                    <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border-2 border-[#D97706] bg-[#FEF3C7] px-3 py-1 text-xs font-extrabold text-[#92400E]">
                      <Crown className="h-3.5 w-3.5 text-[#D97706]" />
                      <span>
                        {t(
                          'Pack Complete! Claim Set Bonus in Market!',
                          '整包集齊！快回市集領取集齊大獎！',
                        )}
                      </span>
                    </div>
                  )}

                  <p className="mt-2 max-w-xs text-xs sm:text-sm font-medium text-[#57534E]">
                    {pull.collectible.tagline}
                  </p>

                  {/* Immediate interactive actions (never delayed or blocked by choreography) */}
                  <div className="mt-4 flex w-full flex-col gap-2">
                    {canCraftSingleShiny && (
                      <button
                        type="button"
                        data-testid="pack-craft-shiny-btn"
                        onClick={() => {
                          if (dupActionLockRef.current) return;
                          dupActionLockRef.current = true;
                          onCraftShiny?.(pull.collectible.id);
                          setDupActionState({ entry: activeEntry, action: 'crafted' });
                        }}
                        className="qv-arcade-btn inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-gradient-to-r from-[#FEF08A] to-[#FDE047] px-4 py-2 font-display text-sm font-extrabold text-[#1C1917]"
                        style={{ borderBottomColor: '#B45309' }}
                      >
                        <Sparkles className="h-4 w-4 text-[#B45309]" />
                        <span>{t('Craft ✨ Shiny Foil Now (3→1)!', '立即 3→1 合成閃卡！')}</span>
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
                              setDupActionState({ entry: activeEntry, action: 'melted' });
                            }}
                            className="qv-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#F5F3FF] px-3 py-2 text-sm font-extrabold text-[#6D28D9] tabular-nums"
                          >
                            <Wand2 className="h-4 w-4 text-[#7C3AED]" />
                            <span>{t(`Melt +${singleMeltDust} ✨`, `分解 +${singleMeltDust} ✨`)}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          data-testid="pack-sell-btn"
                          onClick={() => {
                            if (dupActionLockRef.current) return;
                            dupActionLockRef.current = true;
                            onSellDuplicate(pull.collectible.id);
                            setDupActionState({ entry: activeEntry, action: 'sold' });
                          }}
                          className="qv-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#FEF3C7] px-3 py-2 text-sm font-extrabold text-[#1C1917] tabular-nums"
                        >
                          <Coins className="h-4 w-4 text-[#D97706]" />
                          <span>{t(`Sell +${rarityInfo.resaleTokens}`, `換幣 +${rarityInfo.resaleTokens}`)}</span>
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
                          <span>
                            {isEquipped ? t('Equipped', '目前頭像') : t('Set Avatar', '設為頭像')}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={handleClose}
                          className="qv-btn inline-flex min-h-[42px] items-center justify-center rounded-2xl border border-[#E5DFD3] bg-white px-3 py-2 text-xs font-bold text-[#57534E] hover:border-[#1C1917] hover:text-[#1C1917]"
                        >
                          {t('Keep & Done', '收進圖鑑')}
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
                          <span>
                            {isEquipped ? t('Equipped', '目前頭像') : t('Set Avatar', '設為頭像')}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={handleClose}
                          className="qv-btn inline-flex min-h-[44px] items-center justify-center rounded-2xl border-2 border-[#E5DFD3] bg-white px-3 py-2 text-sm font-bold text-[#57534E]"
                        >
                          {t('Done', '收進圖鑑')}
                        </button>
                      </div>
                    )}

                    {tokensRemaining >= packCost ? (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (openLockRef.current) return;
                            openLockRef.current = true;
                            audioService.stopSpeech();
                            onOpenAnother(pull.packId);
                          }}
                          className="qv-btn flex-1 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border-2 border-[#1C1917] bg-[#2563EB] px-4 py-2.5 font-display text-sm sm:text-base font-extrabold text-white tabular-nums"
                        >
                          <RefreshCw className="h-4 w-4" />
                          <span>{t(`Open Again (${packCost})`, `再開一包 (${packCost})`)}</span>
                        </button>
                        {onOpenMulti && tokensRemaining >= multiCost && (
                          <button
                            type="button"
                            onClick={() => {
                              if (openLockRef.current) return;
                              openLockRef.current = true;
                              audioService.stopSpeech();
                              onOpenMulti(pull.packId);
                            }}
                            className="qv-btn inline-flex min-h-[48px] items-center justify-center gap-1 rounded-2xl border-2 border-[#1C1917] bg-[#7C3AED] px-3.5 py-2.5 font-display text-sm font-extrabold text-white tabular-nums"
                          >
                            <span>×{PACK_MULTI_OPEN_COUNT}</span>
                          </button>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={handleClose}
                        className="qv-btn w-full min-h-[48px] rounded-2xl border-2 border-[#1C1917] bg-[#1C1917] px-4 py-2.5 font-display text-base font-extrabold text-white"
                      >
                        {t('Back to Market', '回到盲盒市集')}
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


