import React, { useCallback, useRef, useState } from 'react';
import { useReducedMotionConfig } from 'motion/react';
import { Sparkles } from 'lucide-react';
import { RARITY_CONFIGS } from '../../core/packs';
import type { Collectible, Rarity } from '../../core/types';
import { CollectibleArt } from '../artwork/CollectibleArt';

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
 * Framed artwork window showing a frameless collectible figurine standing inside a
 * starry pastel rarity backdrop with subtle decorative corner filigree & optional holo sheen.
 * Used both inside VaultView collection cards and MarketView pack previews.
 */
export const CollectibleArtWindow: React.FC<{
  collectibleId: string;
  rarity: Rarity;
  size?: number;
  owned?: boolean;
  shiny?: boolean;
  className?: string;
}> = ({ collectibleId, rarity, size = 88, owned = true, shiny = false, className = '' }) => {
  const spec = RARITY_CARD_VISUALS[rarity];
  const showShiny = owned && shiny;
  const showHolo = owned && (spec.hasHoloSheen || showShiny);
  const usePrism = owned && (spec.isPrismSheen || showShiny);
  const framePad = size >= 96 ? 10 : 6;
  const boxSize = size + framePad * 2;

  return (
    <div
      data-card-rarity={rarity}
      data-card-shiny={showShiny ? 'true' : 'false'}
      style={{
        width: boxSize,
        height: boxSize,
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
  className?: string;
}

/**
 * Physical 6-tier collectible foil card (Common -> Chroma + Shiny Gold Overdrive).
 * Renders outer metallic/holographic bezel, filigree starlight window, frameless figurine
 * mascot, engraved bottom nameplate with rarity stars, and optional interactive 3D tilt.
 */
export const CollectibleCardFrame: React.FC<CollectibleCardFrameProps> = ({
  collectible,
  variant = 'hero',
  shiny = false,
  isNew,
  count,
  pityTriggered = false,
  interactiveTilt,
  className = '',
}) => {
  const prefersReduced = Boolean(useReducedMotionConfig());
  const rCfg = RARITY_CONFIGS[collectible.rarity];
  const spec = RARITY_CARD_VISUALS[collectible.rarity];
  const isChroma = collectible.rarity === 'chroma';
  const isHero = variant === 'hero';
  const enableTilt = (interactiveTilt ?? isHero) && !prefersReduced;
  const showHolo = spec.hasHoloSheen || shiny;
  const usePrism = spec.isPrismSheen || shiny;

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

  const starLabel = isChroma ? '✦ ✦ ✦' : '★'.repeat(spec.stars);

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
