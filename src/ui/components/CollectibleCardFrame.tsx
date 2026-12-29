import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotionConfig } from 'motion/react';
import { BookOpen, MapPin, RotateCw, Sparkles, Volume2 } from 'lucide-react';
import { audioService } from '../../core/audio';
import { getCollectibleById, RARITY_CONFIGS } from '../../core/packs';
import type { Collectible, Rarity } from '../../core/types';
import { CollectibleArt } from '../artwork/CollectibleArt';
import { RubySentence } from './RubySentence';
import { RubyWord } from './RubyWord';

export interface RarityCardVisualSpec {
  stars: number;
  bezelGradient: string;
  innerSurfaceBg: string;
  artWindowBg: string;
  filigreeColor: string;
  nameplateBg: string;
  nameplateText: string;
  hasHoloSheen: boolean;
  isPrismSheen: boolean;
  cornerAccents: boolean;
}

export const RARITY_CARD_VISUALS: Record<Rarity, RarityCardVisualSpec> = {
  common: {
    stars: 1,
    bezelGradient: 'linear-gradient(145deg, #F1F5F9 0%, #CBD5E1 55%, #E2E8F0 100%)',
    innerSurfaceBg: 'linear-gradient(180deg, #FFFFFF 0%, #F8FAFC 100%)',
    artWindowBg: 'radial-gradient(circle at 50% 38%, #FFFFFF 0%, #F1F5F9 72%, #E2E8F0 100%)',
    filigreeColor: '#CBD5E1',
    nameplateBg: '#F8FAFC',
    nameplateText: '#334155',
    hasHoloSheen: false,
    isPrismSheen: false,
    cornerAccents: false,
  },
  uncommon: {
    stars: 2,
    bezelGradient: 'linear-gradient(145deg, #D1FAE5 0%, #34D399 48%, #059669 100%)',
    innerSurfaceBg: 'linear-gradient(180deg, #FFFFFF 0%, #ECFDF5 100%)',
    artWindowBg: 'radial-gradient(circle at 50% 36%, #FFFFFF 0%, #ECFDF5 64%, #A7F3D0 100%)',
    filigreeColor: '#34D399',
    nameplateBg: '#ECFDF5',
    nameplateText: '#065F46',
    hasHoloSheen: false,
    isPrismSheen: false,
    cornerAccents: true,
  },
  rare: {
    stars: 3,
    bezelGradient: 'linear-gradient(145deg, #DBEAFE 0%, #60A5FA 46%, #2563EB 100%)',
    innerSurfaceBg: 'linear-gradient(180deg, #FFFFFF 0%, #EFF6FF 100%)',
    artWindowBg: 'radial-gradient(circle at 50% 34%, #FFFFFF 0%, #DBEAFE 62%, #93C5FD 100%)',
    filigreeColor: '#60A5FA',
    nameplateBg: '#EFF6FF',
    nameplateText: '#1E40AF',
    hasHoloSheen: false,
    isPrismSheen: false,
    cornerAccents: true,
  },
  epic: {
    stars: 4,
    bezelGradient: 'linear-gradient(145deg, #F5D0FE 0%, #A78BFA 45%, #7C3AED 100%)',
    innerSurfaceBg: 'linear-gradient(180deg, #FDFBFF 0%, #F5F3FF 100%)',
    artWindowBg:
      'radial-gradient(circle at 50% 34%, #FFFFFF 0%, #EDE9FE 56%, #DDD6FE 86%, #C4B5FD 100%)',
    filigreeColor: '#A78BFA',
    nameplateBg: '#F5F3FF',
    nameplateText: '#5B21B6',
    hasHoloSheen: true,
    isPrismSheen: false,
    cornerAccents: true,
  },
  legendary: {
    stars: 5,
    bezelGradient: 'linear-gradient(135deg, #FEF08A 0%, #F59E0B 42%, #FFFBEB 64%, #D97706 100%)',
    innerSurfaceBg: 'linear-gradient(180deg, #FFFDF7 0%, #FEF3C7 100%)',
    artWindowBg:
      'radial-gradient(circle at 50% 34%, #FFFFFF 0%, #FEF9C3 52%, #FDE68A 82%, #FCD34D 100%)',
    filigreeColor: '#F59E0B',
    nameplateBg: '#FFFBEB',
    nameplateText: '#92400E',
    hasHoloSheen: true,
    isPrismSheen: false,
    cornerAccents: true,
  },
  chroma: {
    stars: 5,
    bezelGradient:
      'linear-gradient(135deg, #F472B6 0%, #FDE047 28%, #67E8F9 56%, #C084FC 82%, #EC4899 100%)',
    innerSurfaceBg:
      'linear-gradient(160deg, #FDF2F8 0%, #F5F3FF 48%, #ECFEFF 100%)',
    artWindowBg:
      'radial-gradient(circle at 38% 30%, #FFFFFF 0%, #FCE7F3 38%, #E0E7FF 72%, #CFFAFE 100%)',
    filigreeColor: '#EC4899',
    nameplateBg: '#FDF2F8',
    nameplateText: '#9D174D',
    hasHoloSheen: true,
    isPrismSheen: true,
    cornerAccents: true,
  },
};

/**
 * Framed artwork window showing either a full-bleed Storybook watercolor collector card
 * (when owned) or a frameless collectible figurine standing inside a starry pastel backdrop.
 * Used both inside VaultView collection cards and MarketView pack previews.
 */
export const CollectibleArtWindow: React.FC<{
  collectibleId: string;
  rarity: Rarity;
  size?: number;
  owned?: boolean;
  shiny?: boolean;
  /** Renders owned Storybook Edition collectibles in 3:4 portrait Full-Art card ratio. */
  portrait?: boolean;
  className?: string;
}> = ({
  collectibleId,
  rarity,
  size = 88,
  owned = true,
  shiny = false,
  portrait = false,
  className = '',
}) => {
  const item = getCollectibleById(collectibleId);
  const isStorybookCard = item?.artStyle === 'storybook';
  const isStorybookFullArt = Boolean(
    owned && isStorybookCard && item?.cardArtPath,
  );
  const spec = RARITY_CARD_VISUALS[rarity];
  const showShiny = owned && shiny;
  const showHolo = owned && (spec.hasHoloSheen || showShiny);
  const usePrism = owned && (spec.isPrismSheen || showShiny);
  const framePad = size >= 96 ? 10 : 6;
  const boxWidth = size + framePad * 2;
  const boxHeight = isStorybookCard && portrait ? Math.round(boxWidth * (4 / 3)) : boxWidth;

  return (
    <div
      data-card-rarity={rarity}
      data-card-shiny={showShiny ? 'true' : 'false'}
      data-card-art-style={item?.artStyle === 'storybook' ? 'storybook' : 'classic'}
      style={{
        width: boxWidth,
        height: boxHeight,
        background: owned
          ? showShiny
            ? 'linear-gradient(135deg, #FEF08A 0%, #F59E0B 45%, #F472B6 75%, #FDE047 100%)'
            : spec.bezelGradient
          : '#E7E2D8',
      }}
      className={`relative inline-flex items-center justify-center rounded-[20px] p-[2.5px] shrink-0 select-none ${
        owned && rarity === 'chroma' ? 'qv-chroma-bg' : ''
      } ${className}`}
    >
      <div
        style={{
          background: owned ? spec.artWindowBg : '#EFECE4',
        }}
        className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-[17px]"
      >
        {isStorybookFullArt && item?.cardArtPath ? (
          <>
            <img
              src={item.cardArtPath}
              alt={item.lore?.zhName ?? item.name}
              draggable={false}
              className="h-full w-full object-cover object-[50%_32%]"
            />
            {/* Delicate collector inner frame line */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-[4px] rounded-[13px] border border-white/60"
            />
            {item.lore && size >= 76 && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-1.5 right-1.5 inline-flex items-center gap-0.5 rounded-full bg-[#3F2A1D]/78 px-1.5 py-0.5 text-[9px] font-extrabold text-[#FFFDF7] backdrop-blur-xs"
              >
                <span>{item.lore.elementEmoji}</span>
                <span>{item.lore.cardNumber}</span>
              </span>
            )}
          </>
        ) : (
          <>
            {/* Subtle decorative inner filigree hairline & starlight dots on Uncommon+ owned cards */}
            {owned && spec.cornerAccents && (
              <svg
                viewBox="0 0 100 100"
                className="pointer-events-none absolute inset-0 h-full w-full"
                aria-hidden="true"
              >
                <rect
                  x="4"
                  y="4"
                  width="92"
                  height="92"
                  rx="14"
                  fill="none"
                  stroke={showShiny ? '#F59E0B' : spec.filigreeColor}
                  strokeWidth="1.2"
                  strokeOpacity="0.55"
                />
                <polygon points="12,8 13.5,11 16.5,12.5 13.5,14 12,17 10.5,14 7.5,12.5 10.5,11" fill="#FFFFFF" opacity="0.88" />
                <polygon points="88,83 89.3,85.6 92,87 89.3,88.4 88,91 86.7,88.4 84,87 86.7,85.6" fill="#FFFFFF" opacity="0.88" />
                {(rarity === 'legendary' || rarity === 'chroma' || showShiny) && (
                  <>
                    <circle cx="84" cy="16" r="2" fill="#FEF08A" opacity="0.9" />
                    <circle cx="17" cy="84" r="1.8" fill="#FFFFFF" opacity="0.85" />
                    <circle cx="50" cy="11" r="1.4" fill="#FEF08A" opacity="0.85" />
                  </>
                )}
              </svg>
            )}

            <CollectibleArt
              id={collectibleId}
              size={size}
              silhouette={!owned}
              shiny={showShiny}
              variant="figurine"
              className="relative z-[1]"
            />
          </>
        )}

        {/* Diagonal GPU holographic foil sweep */}
        {showHolo && (
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 z-[2] overflow-hidden rounded-[17px] qv-holo-sheen ${
              usePrism ? 'qv-holo-sheen-prism' : ''
            }`}
          />
        )}
      </div>
    </div>
  );
};

export interface CollectibleCardFrameProps {
  collectible: Collectible;
  /** 'hero' for single pack reveal with interactive 3D tilt; 'compact' for 5-pack burst grid. */
  variant?: 'hero' | 'compact';
  shiny?: boolean;
  isNew?: boolean;
  count?: number;
  pityTriggered?: boolean;
  /** Optional interactive pointer tilt (defaults to true for hero variant, respects reduced motion). */
  interactiveTilt?: boolean;
  /** Enables 3D tap-to-flip to the bilingual Storybook Lore back (defaults to true for hero Storybook cards). */
  flippable?: boolean;
  /** Displays Taiwan MOE Zhuyin ruby annotations on the Storybook card back. */
  showZhuyin?: boolean;
  /** Optional callback to toggle global Zhuyin right from the Storybook card back. */
  onToggleZhuyin?: () => void;
  /** Optional token/entry reference that resets flip state even when the same collectible ID is pulled back-to-back. */
  resetKey?: unknown;
  /** Optional click handler for compact cards (e.g. opening the full inspect modal from a 5-pack burst). */
  onInspect?: () => void;
  className?: string;
}

/**
 * Physical 6-tier collectible foil card (Common -> Chroma + Shiny Gold Overdrive).
 * Supports both Classic SVG Figurine foil cards and Storybook Edition Full-Art watercolor
 * collector cards with interactive 3D tap-to-flip bilingual lore & audio narration.
 */
export const CollectibleCardFrame: React.FC<CollectibleCardFrameProps> = ({
  collectible,
  variant = 'hero',
  shiny = false,
  isNew,
  count,
  pityTriggered = false,
  interactiveTilt,
  flippable,
  showZhuyin = false,
  onToggleZhuyin,
  resetKey,
  onInspect,
  className = '',
}) => {
  const prefersReduced = Boolean(useReducedMotionConfig());
  const rCfg = RARITY_CONFIGS[collectible.rarity];
  const spec = RARITY_CARD_VISUALS[collectible.rarity];
  const isChroma = collectible.rarity === 'chroma';
  const isHero = variant === 'hero';
  const isStorybook = collectible.artStyle === 'storybook' && Boolean(collectible.cardArtPath);
  const lore = collectible.lore;
  const canFlip = Boolean(isStorybook && isHero && lore && (flippable ?? true));

  const [flipState, setFlipState] = useState<{
    id: string;
    resetKey: unknown;
    flipped: boolean;
    toggled: boolean;
  }>({
    id: collectible.id,
    resetKey,
    flipped: false,
    toggled: false,
  });
  const isSameFlipSession = flipState.id === collectible.id && flipState.resetKey === resetKey;
  const isFlipped = canFlip && isSameFlipSession ? flipState.flipped : false;
  const hasToggledFlip = canFlip && isSameFlipSession ? flipState.toggled : false;

  const enableTilt = (interactiveTilt ?? isHero) && !prefersReduced && !isFlipped;
  const showHolo = spec.hasHoloSheen || shiny;
  const usePrism = spec.isPrismSheen || shiny;

  useEffect(() => {
    if (!isFlipped) {
      audioService.stopSpeech();
    }
  }, [isFlipped, collectible.id, resetKey]);

  useEffect(() => {
    return () => {
      audioService.stopSpeech();
    };
  }, []);

  const cardRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState<{ rx: number; ry: number; glareX: number; glareY: number; active: boolean }>({
    rx: 0,
    ry: 0,
    glareX: 50,
    glareY: 50,
    active: false,
  });

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!enableTilt || e.pointerType === 'touch') return;
      const el = cardRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      const clampedX = Math.max(0, Math.min(1, px));
      const clampedY = Math.max(0, Math.min(1, py));
      setTilt({
        rx: (0.5 - clampedY) * 14,
        ry: (clampedX - 0.5) * 16,
        glareX: Math.round(clampedX * 100),
        glareY: Math.round(clampedY * 100),
        active: true,
      });
    },
    [enableTilt],
  );

  const handlePointerLeave = useCallback(() => {
    if (!enableTilt) return;
    setTilt({ rx: 0, ry: 0, glareX: 50, glareY: 50, active: false });
  }, [enableTilt]);

  const toggleFlip = useCallback(() => {
    if (!canFlip) return;
    setTilt({ rx: 0, ry: 0, glareX: 50, glareY: 50, active: false });
    setFlipState((prev) => ({
      id: collectible.id,
      resetKey,
      flipped: prev.id === collectible.id && prev.resetKey === resetKey ? !prev.flipped : true,
      toggled: true,
    }));
  }, [canFlip, collectible.id, resetKey]);

  const starLabel = isChroma ? '✦ ✦ ✦' : '★'.repeat(spec.stars);

  // ═══════════════════ STORYBOOK EDITION FULL-ART CARD ═══════════════════
  if (isStorybook && collectible.cardArtPath) {
    const bezelStyle = {
      background: shiny
        ? 'linear-gradient(135deg, #FEF08A 0%, #F59E0B 38%, #F472B6 70%, #FDE047 100%)'
        : spec.bezelGradient,
      transform: enableTilt
        ? `rotateX(${tilt.rx.toFixed(1)}deg) rotateY(${tilt.ry.toFixed(1)}deg)`
        : undefined,
      transition: tilt.active
        ? 'transform 80ms linear'
        : 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)',
    };

    if (!isHero) {
      const compactBody = (
        <div
          data-card-rarity={collectible.rarity}
          data-card-shiny={shiny ? 'true' : 'false'}
          data-card-art-style="storybook"
          style={bezelStyle}
          className={`relative overflow-hidden border-2 border-[#5C4033] shadow-[0_5px_0_rgba(92,64,51,0.85),0_12px_20px_-10px_rgba(92,64,51,0.35)] w-full rounded-2xl p-[3.5px] ${
            isChroma ? 'qv-chroma-bg' : ''
          }`}
        >
          <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[12px] border border-white/80 bg-[#FFFDF7] flex flex-col justify-between">
            <img
              src={collectible.cardArtPath}
              alt={lore?.zhName ?? collectible.name}
              draggable={false}
              className="absolute inset-0 h-full w-full object-cover object-[50%_35%]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-[3px] rounded-[9px] border border-white/55"
            />
            <div className="relative z-[2] flex items-center justify-between gap-1 p-1.5">
              <span
                className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-white shadow-xs ${
                  isChroma ? 'qv-chroma-bg' : ''
                }`}
                style={!isChroma ? { backgroundColor: rCfg.colorHex } : undefined}
              >
                {rCfg.label}
              </span>
              {isNew !== undefined ? (
                isNew ? (
                  <span className="rounded-full bg-[#DCFCE7] border border-[#86EFAC] px-1.5 py-0.5 text-[9px] font-extrabold text-[#047857]">
                    NEW
                  </span>
                ) : count !== undefined ? (
                  <span className="rounded-full bg-white/90 border border-[#E7E2D8] px-1.5 py-0.5 text-[9px] font-extrabold text-[#57534E] tabular-nums">
                    ×{count}
                  </span>
                ) : null
              ) : null}
            </div>

            <div className="relative z-[2] m-1.5 mt-auto rounded-xl border border-[#E7DCC8] bg-[#FFFDF8]/90 px-1.5 py-1 text-center backdrop-blur-xs">
              <div className="font-display text-[11px] font-extrabold text-[#3F2A1D] leading-tight truncate">
                {shiny ? `✨ ${lore?.zhName ?? collectible.name}` : (lore?.zhName ?? collectible.name)}
              </div>
              <div className="flex items-center justify-center gap-1 mt-0.5">
                <span
                  style={{ color: shiny ? '#B45309' : spec.nameplateText }}
                  className="text-[9px] font-extrabold tracking-widest"
                  aria-hidden="true"
                >
                  {starLabel}
                </span>
                {pityTriggered && (
                  <span className="rounded-full bg-[#FEF08A] px-1 text-[8px] font-extrabold text-[#78350F]">
                    ✨ LUCKY
                  </span>
                )}
              </div>
            </div>

            {showHolo && (
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 z-[3] overflow-hidden qv-holo-sheen ${
                  usePrism ? 'qv-holo-sheen-prism' : ''
                }`}
              />
            )}
          </div>
        </div>
      );

      if (onInspect) {
        return (
          <button
            type="button"
            onClick={onInspect}
            aria-label={`鑑賞 ${lore?.zhName ?? collectible.name} 繪本卡與雙語故事`}
            className={`inline-flex w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706] rounded-2xl transition-transform hover:-translate-y-0.5 ${className}`}
          >
            {compactBody}
          </button>
        );
      }
      return <div className={`inline-flex w-full ${className}`}>{compactBody}</div>;
    }

    // ── HERO STORYBOOK FULL-ART CARD WITH 3D TAP-TO-FLIP BILINGUAL LORE BACK ──
    return (
      <div
        style={{ perspective: '920px' }}
        className={`inline-flex ${className}`}
      >
        <div
          ref={cardRef}
          data-testid="pack-hero-card-frame"
          data-card-rarity={collectible.rarity}
          data-card-shiny={shiny ? 'true' : 'false'}
          data-card-art-style="storybook"
          data-card-face={isFlipped ? 'back' : 'front'}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          style={bezelStyle}
          className={`relative overflow-hidden border-2 border-[#5C4033] shadow-[0_7px_0_rgba(92,64,51,0.88),0_18px_32px_-12px_rgba(92,64,51,0.38)] w-[276px] sm:w-[304px] rounded-[26px] p-[5px] ${
            isChroma ? 'qv-chroma-bg' : ''
          }`}
        >
          {!isFlipped ? (
              <motion.div
                key="front"
                initial={prefersReduced || !hasToggledFlip ? false : { rotateY: -78, opacity: 0.78 }}
                animate={{ rotateY: 0, opacity: 1 }}
                transition={{ duration: prefersReduced ? 0.08 : 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="relative h-[388px] sm:h-[420px] w-full overflow-hidden rounded-[20px] border border-white/85 bg-[#FFFDF7]"
              >
                {canFlip ? (
                  <button
                    type="button"
                    data-testid="storybook-card-flip-btn"
                    onClick={toggleFlip}
                    aria-label={`點選翻看「${lore?.zhName ?? collectible.name}」的雙語由來故事`}
                    className="group relative flex h-full w-full flex-col justify-between text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FEF08A]"
                  >
                    <img
                      src={collectible.cardArtPath}
                      alt={lore?.zhName ?? collectible.name}
                      draggable={false}
                      className="absolute inset-0 h-full w-full object-cover object-[50%_34%]"
                    />
                    {/* Warm ivory full-art collector inner hairline */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-[6px] rounded-[15px] border border-white/60"
                    />
                    {/* Top floating rarity + element glass badges */}
                    <div className="relative z-[2] flex w-full items-center justify-between gap-1.5 p-2.5">
                      <span
                        className={`inline-flex items-center gap-0.5 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white shadow-sm ${
                          isChroma ? 'qv-chroma-bg' : ''
                        }`}
                        style={!isChroma ? { backgroundColor: rCfg.colorHex } : undefined}
                      >
                        <Sparkles className="h-2.5 w-2.5" />
                        {rCfg.label}
                      </span>
                      <div className="flex items-center gap-1">
                        {shiny && (
                          <span className="rounded-full border border-[#D97706] bg-[#FEF08A]/95 px-2 py-0.5 text-[9px] font-extrabold text-[#92400E] shadow-xs">
                            ✨ SHINY
                          </span>
                        )}
                        {lore && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#E7DCC8] bg-[#FFFDF8]/90 px-2 py-0.5 text-[10px] font-extrabold text-[#5C4033] backdrop-blur-xs shadow-xs">
                            <span>{lore.elementEmoji}</span>
                            <span>{lore.elementLabel}</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Bottom translucent frosted collector nameplate (minimal footprint) */}
                    <div className="relative z-[2] m-2.5 mt-auto rounded-2xl border border-white/85 bg-[#FFFDF8]/88 px-3 py-2 backdrop-blur-md shadow-[0_4px_14px_rgba(92,64,51,0.16)]">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h2 className="font-display text-base sm:text-[17px] font-extrabold text-[#3F2A1D] leading-tight truncate">
                            {shiny ? `✨ ${lore?.zhName ?? collectible.name}` : (lore?.zhName ?? collectible.name)}
                          </h2>
                          {lore && (
                            <div className="text-[11px] font-bold text-[#786557] leading-tight truncate mt-0.5">
                              {collectible.name}
                            </div>
                          )}
                        </div>
                        {lore && (
                          <span className="shrink-0 rounded-lg bg-[#5C4033]/10 px-1.5 py-0.5 text-[10px] font-extrabold text-[#5C4033] tabular-nums">
                            {lore.cardNumber}
                          </span>
                        )}
                      </div>
                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        <span
                          style={{ color: shiny ? '#B45309' : spec.nameplateText }}
                          className="text-[10px] font-extrabold tracking-widest"
                          aria-hidden="true"
                        >
                          {starLabel}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#D9B88C] bg-[#FEF3C7]/90 px-2 py-0.5 text-[10px] font-extrabold text-[#78350F] transition-transform group-hover:scale-105">
                          <RotateCw className="h-2.5 w-2.5" />
                          <span>點卡翻看故事</span>
                        </span>
                      </div>
                    </div>

                    {/* Pointer specular glare + GPU holo sheen */}
                    {enableTilt && tilt.active && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 z-[3]"
                        style={{
                          background: `radial-gradient(circle at ${tilt.glareX}% ${tilt.glareY}%, rgba(255,255,255,0.44) 0%, rgba(255,255,255,0.12) 32%, rgba(255,255,255,0) 62%)`,
                        }}
                      />
                    )}
                    {showHolo && (
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute inset-0 z-[3] overflow-hidden qv-holo-sheen ${
                          usePrism ? 'qv-holo-sheen-prism' : ''
                        }`}
                      />
                    )}
                  </button>
                ) : (
                  <div className="relative flex h-full w-full flex-col justify-between">
                    <img
                      src={collectible.cardArtPath}
                      alt={lore?.zhName ?? collectible.name}
                      draggable={false}
                      className="absolute inset-0 h-full w-full object-cover object-[50%_34%]"
                    />
                    <div className="relative z-[2] m-2.5 mt-auto rounded-2xl border border-white/85 bg-[#FFFDF8]/88 px-3 py-2 backdrop-blur-md">
                      <h2 className="font-display text-base font-extrabold text-[#3F2A1D] truncate">
                        {lore?.zhName ?? collectible.name}
                      </h2>
                    </div>
                  </div>
                )}
              </motion.div>
            ) : (
              /* ── STORYBOOK BILINGUAL LORE & AUDIO CARD BACK ── */
              <motion.div
                key="back"
                data-testid="storybook-card-lore-back"
                initial={prefersReduced ? false : { rotateY: 78, opacity: 0.78 }}
                animate={{ rotateY: 0, opacity: 1 }}
                transition={{ duration: prefersReduced ? 0.08 : 0.24, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  background: 'linear-gradient(180deg, #FFFDF7 0%, #FCF3E1 100%)',
                }}
                className="relative flex h-[388px] sm:h-[420px] w-full flex-col justify-between overflow-hidden rounded-[20px] border border-[#E5D3B3] p-2.5 sm:p-3 text-left"
              >
                {/* Decorative inner storybook parchment frame */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[5px] rounded-[15px] border border-[#D9B88C]/65"
                />

                {lore && (
                  <>
                    {/* Top Collector Meta Bar */}
                    <div className="relative z-[1] flex items-center justify-between gap-1.5 border-b border-[#EBDCC3] pb-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#5C4033] px-2 py-0.5 text-[10px] font-extrabold text-[#FFFDF7] tabular-nums">
                        <BookOpen className="h-2.5 w-2.5 text-[#FDE68A]" />
                        <span>{lore.cardNumber}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#E5D3B3] bg-white/90 px-2 py-0.5 text-[10px] font-extrabold text-[#78350F] truncate">
                        <MapPin className="h-2.5 w-2.5 shrink-0 text-[#C2410C]" />
                        <span className="truncate">{lore.originTag}</span>
                      </span>
                    </div>

                    {/* Title + Scrollable Bilingual Lore Stories */}
                    <div className="relative z-[1] flex-1 overflow-y-auto py-1.5 space-y-2 pr-0.5">
                      <div className="flex items-center gap-2">
                        {collectible.figurineArtPath && (
                          <img
                            src={collectible.figurineArtPath}
                            alt=""
                            aria-hidden="true"
                            className="h-9 w-9 shrink-0 rounded-xl border border-[#E5D3B3] bg-[#FFFDF8] object-contain p-0.5"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <h2 className="font-display text-base font-extrabold text-[#3F2A1D] leading-snug">
                            <RubyWord
                              word={lore.zhName}
                              zhuyin={lore.zhNameZhuyin}
                              showZhuyin={showZhuyin}
                              className="flex-wrap !gap-x-0.5 !gap-y-1"
                              zhuyinClassName="text-[#B45309] !text-[11px]"
                            />
                          </h2>
                          <div className="text-xs font-bold text-[#786557] leading-tight truncate mt-0.5">
                            {collectible.name}
                          </div>
                        </div>
                      </div>

                      {/* Traditional Chinese Origin Story + zh-TW TTS */}
                      <div className="rounded-2xl border border-[#EADBC0] bg-white/85 p-2.5 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-[#92400E]">
                            {lore.elementEmoji} 繪本小百科
                          </span>
                          <button
                            type="button"
                            data-testid="storybook-speak-zh-btn"
                            onClick={() => audioService.speak(lore.zh, 'zh-TW')}
                            aria-label="國語朗讀繪本小百科"
                            className="qv-btn inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-full border border-[#F59E0B] bg-[#FEF3C7] px-3 py-1 text-xs font-extrabold text-[#92400E]"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                            <span>國語</span>
                          </button>
                        </div>
                        <p className="text-sm font-bold text-[#3F2A1D] leading-relaxed">
                          <RubySentence
                            text={lore.zh}
                            zhuyin={lore.zhZhuyin}
                            showZhuyin={showZhuyin}
                            className="gap-y-1.5"
                            zhuyinClassName="text-[#B45309] !text-[11px]"
                          />
                        </p>
                      </div>

                      {/* English Fun Fact + en-US TTS */}
                      <div className="rounded-2xl border border-[#E2E8F0] bg-[#FAF8F5]/95 p-2.5 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-[#1E40AF]">
                            ✨ Story & Origin
                          </span>
                          <button
                            type="button"
                            data-testid="storybook-speak-en-btn"
                            onClick={() => audioService.speak(lore.en, 'en-US')}
                            aria-label="Listen to English story"
                            className="qv-btn inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-full border border-[#93C5FD] bg-[#EFF6FF] px-3 py-1 text-xs font-extrabold text-[#1D4ED8]"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                            <span>English</span>
                          </button>
                        </div>
                        <p className="text-[13px] font-semibold text-[#57534E] leading-relaxed">
                          {lore.en}
                        </p>
                      </div>
                    </div>

                    {/* Footer Controls: Zhuyin Toggle + Flip Back to Front */}
                    <div className="relative z-[1] flex items-center justify-between gap-2 border-t border-[#EBDCC3] pt-2">
                      {onToggleZhuyin ? (
                        <button
                          type="button"
                          data-testid="storybook-card-zhuyin-toggle"
                          aria-pressed={showZhuyin}
                          onClick={onToggleZhuyin}
                          className={`qv-btn inline-flex min-h-[44px] items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-extrabold ${
                            showZhuyin
                              ? 'border-[#D97706] bg-[#FEF3C7] text-[#92400E]'
                              : 'border-[#E5D3B3] bg-white text-[#78716C]'
                          }`}
                        >
                          <span>注音：{showZhuyin ? '開' : '關'}</span>
                        </button>
                      ) : (
                        <span className="text-xs font-extrabold text-[#92400E]">
                          {starLabel}
                        </span>
                      )}

                      <button
                        type="button"
                        data-testid="storybook-card-flip-front-btn"
                        onClick={toggleFlip}
                        className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-[#5C4033] bg-[#5C4033] px-3.5 py-1.5 text-xs font-extrabold text-[#FFFDF7]"
                      >
                        <RotateCw className="h-3.5 w-3.5" />
                        <span>翻回畫作</span>
                      </button>
                    </div>
                  </>
                )}
              </motion.div>
            )}
        </div>
      </div>
    );
  }

  // ═══════════════════ CLASSIC 6-TIER SVG FOIL CARD ═══════════════════
  return (
    <div
      style={enableTilt ? { perspective: '760px' } : undefined}
      className={`inline-flex ${isHero ? '' : 'w-full'} ${className}`}
    >
      <div
        ref={cardRef}
        data-testid={isHero ? 'pack-hero-card-frame' : undefined}
        data-card-rarity={collectible.rarity}
        data-card-shiny={shiny ? 'true' : 'false'}
        data-card-art-style="classic"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={{
          background: shiny
            ? 'linear-gradient(135deg, #FEF08A 0%, #F59E0B 38%, #F472B6 70%, #FDE047 100%)'
            : spec.bezelGradient,
          transform: enableTilt
            ? `rotateX(${tilt.rx.toFixed(1)}deg) rotateY(${tilt.ry.toFixed(1)}deg)`
            : undefined,
          transition: tilt.active
            ? 'transform 80ms linear'
            : 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className={`relative overflow-hidden border-2 border-[#1C1917] shadow-[0_6px_0_rgba(28,25,23,0.88),0_16px_28px_-12px_rgba(28,25,23,0.35)] ${
          isHero ? 'w-[224px] sm:w-[244px] rounded-[26px] p-[5px]' : 'w-full rounded-2xl p-[3.5px]'
        } ${isChroma ? 'qv-chroma-bg' : ''}`}
      >
        {/* Inner physical card stock */}
        <div
          style={{ background: spec.innerSurfaceBg }}
          className={`relative flex flex-col items-center justify-between overflow-hidden border border-white/80 ${
            isHero ? 'rounded-[20px] p-3 gap-2' : 'rounded-[12px] p-2 gap-1.5 h-full'
          }`}
        >
          {/* Top header badges (Rarity pill + NEW/×count/Shiny) */}
          <div className="relative z-[2] w-full flex flex-wrap items-center justify-between gap-1">
            <span
              className={`inline-flex items-center gap-0.5 rounded-full font-extrabold uppercase tracking-wide text-white ${
                isHero ? 'px-2.5 py-0.5 text-[10px]' : 'px-1.5 py-0.5 text-[9px]'
              } ${isChroma ? 'qv-chroma-bg' : ''}`}
              style={!isChroma ? { backgroundColor: rCfg.colorHex } : undefined}
            >
              {isHero && <Sparkles className="h-2.5 w-2.5" />}
              {rCfg.label}
            </span>

            {isNew !== undefined ? (
              isNew ? (
                <span className="rounded-full bg-[#DCFCE7] border border-[#86EFAC] px-1.5 py-0.5 text-[9px] font-extrabold text-[#047857]">
                  NEW
                </span>
              ) : count !== undefined ? (
                <span className="rounded-full bg-white/90 border border-[#E7E2D8] px-1.5 py-0.5 text-[9px] font-extrabold text-[#57534E] tabular-nums">
                  ×{count}
                </span>
              ) : null
            ) : shiny ? (
              <span className="rounded-full bg-[#FEF08A] border border-[#D97706] px-1.5 py-0.5 text-[9px] font-extrabold text-[#92400E]">
                ✨ SHINY
              </span>
            ) : null}
          </div>

          {/* Center Starry Foil Art Window with Frameless Figurine Mascot */}
          <div
            style={{ background: spec.artWindowBg }}
            className={`relative z-[2] w-full flex items-center justify-center overflow-hidden border ${
              isHero ? 'h-[146px] sm:h-[158px] rounded-2xl' : 'h-[82px] rounded-xl'
            }`}
          >
            {/* Filigree inner frame & corner stars */}
            <svg
              viewBox="0 0 120 120"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              {spec.cornerAccents && (
                <rect
                  x="4"
                  y="4"
                  width="112"
                  height="112"
                  rx="12"
                  fill="none"
                  stroke={shiny ? '#F59E0B' : spec.filigreeColor}
                  strokeWidth="1.5"
                  strokeOpacity="0.58"
                />
              )}
              {(collectible.rarity !== 'common' || shiny) && (
                <g fill="#FFFFFF" opacity="0.88">
                  <polygon points="16,14 17.8,18 22,19.8 17.8,21.6 16,25.6 14.2,21.6 10,19.8 14.2,18" />
                  <polygon points="104,94 105.5,97.5 109,99 105.5,100.5 104,104 102.5,100.5 99,99 102.5,97.5" />
                </g>
              )}
              {(collectible.rarity === 'legendary' || isChroma || shiny) && (
                <g fill="#FEF08A" opacity="0.9">
                  <circle cx="101" cy="20" r="2.2" />
                  <circle cx="19" cy="100" r="2" />
                  <circle cx="60" cy="12" r="1.6" />
                </g>
              )}
            </svg>

            <CollectibleArt
              id={collectible.id}
              size={isHero ? 124 : 68}
              shiny={shiny}
              variant="figurine"
              className="relative z-[1]"
            />
          </div>

          {/* Engraved Collector Nameplate + Rarity Stars */}
          <div
            style={{
              backgroundColor: spec.nameplateBg,
              borderColor: shiny ? '#F59E0B' : spec.filigreeColor,
            }}
            className={`relative z-[2] w-full rounded-xl border text-center ${
              isHero ? 'px-2.5 py-1.5' : 'px-1.5 py-1'
            }`}
          >
            {isHero ? (
              <h2 className="font-display text-base sm:text-lg font-extrabold text-[#1C1917] leading-tight truncate">
                {shiny ? `✨ ${collectible.name}` : collectible.name}
              </h2>
            ) : (
              <div className="font-display text-[11px] font-extrabold text-[#1C1917] leading-tight line-clamp-2 min-h-[1.75rem] flex items-center justify-center">
                {shiny ? `✨ ${collectible.name}` : collectible.name}
              </div>
            )}
            <div
              style={{ color: shiny ? '#B45309' : spec.nameplateText }}
              className={`font-extrabold tracking-widest ${
                isHero ? 'text-[10px] mt-0.5' : 'text-[9px]'
              }`}
              aria-hidden="true"
            >
              {starLabel}
            </div>
          </div>

          {pityTriggered && !isHero && (
            <span className="relative z-[2] rounded-full bg-[#FEF08A] border border-[#D97706] px-1.5 py-0.5 text-[9px] font-extrabold text-[#78350F]">
              ✨ LUCKY
            </span>
          )}

          {/* Pointer-reactive specular glare highlight on Hero card */}
          {enableTilt && tilt.active && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-[3]"
              style={{
                background: `radial-gradient(circle at ${tilt.glareX}% ${tilt.glareY}%, rgba(255,255,255,0.48) 0%, rgba(255,255,255,0.12) 32%, rgba(255,255,255,0) 62%)`,
              }}
            />
          )}

          {/* Continuous GPU holographic foil sweep for Epic+, Legendary, Chroma & Shiny */}
          {showHolo && (
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 z-[3] overflow-hidden qv-holo-sheen ${
                usePrism ? 'qv-holo-sheen-prism' : ''
              }`}
            />
          )}
        </div>
      </div>
    </div>
  );
};

/**
 * Returns Vault card outer styling harmonized with the 6-tier collector card system
 * while preserving readable light surfaces and crisp contrast for action buttons.
 */
export function getVaultCollectorCardStyle(
  rarity: Rarity,
  owned: boolean,
  shiny: boolean,
): { borderColor: string; background: string } {
  if (!owned) {
    return {
      borderColor: '#E2DDD2',
      background: '#F7F4ED',
    };
  }
  if (shiny) {
    return {
      borderColor: '#F59E0B',
      background: 'linear-gradient(180deg, #FFFDF5 0%, #FEF9C3 100%)',
    };
  }
  switch (rarity) {
    case 'chroma':
      return {
        borderColor: '#DB2777',
        background: 'linear-gradient(160deg, #FFFFFF 0%, #FDF2F8 55%, #F5F3FF 100%)',
      };
    case 'legendary':
      return {
        borderColor: '#F59E0B',
        background: 'linear-gradient(180deg, #FFFFFF 0%, #FFFBEB 100%)',
      };
    case 'epic':
      return {
        borderColor: '#8B5CF6',
        background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF5FF 100%)',
      };
    case 'rare':
      return {
        borderColor: '#60A5FA',
        background: 'linear-gradient(180deg, #FFFFFF 0%, #F0F7FF 100%)',
      };
    case 'uncommon':
      return {
        borderColor: '#34D399',
        background: 'linear-gradient(180deg, #FFFFFF 0%, #F0FDF4 100%)',
      };
    case 'common':
    default:
      return {
        borderColor: '#E7E2D8',
        background: '#FFFFFF',
      };
  }
}
