import React from 'react';
import { getPackById, PACK_COST } from '../../core/packs';
import type { PackCategory, PackId } from '../../core/types';

export type PackFoilTier = 'mini' | 'standard' | 'deluxe';

export interface PackTierSpec {
  tier: PackFoilTier;
  vbWidth: number;
  vbHeight: number;
  aspectRatio: number;
  sealHeight: number;
  badgeLabel: string;
  crimpKind: 'silver' | 'gold' | 'prism';
  emblemCx: number;
  emblemCy: number;
  emblemSize: number;
}

export const PACK_TIER_SPECS: Record<PackFoilTier, PackTierSpec> = {
  mini: {
    tier: 'mini',
    vbWidth: 120,
    vbHeight: 130,
    aspectRatio: 130 / 120,
    sealHeight: 17,
    badgeLabel: 'MINI PACK',
    crimpKind: 'silver',
    emblemCx: 60,
    emblemCy: 61,
    emblemSize: 58,
  },
  standard: {
    tier: 'standard',
    vbWidth: 120,
    vbHeight: 148,
    aspectRatio: 148 / 120,
    sealHeight: 18,
    badgeLabel: 'STANDARD',
    crimpKind: 'gold',
    emblemCx: 60,
    emblemCy: 70,
    emblemSize: 64,
  },
  deluxe: {
    tier: 'deluxe',
    vbWidth: 124,
    vbHeight: 158,
    aspectRatio: 158 / 124,
    sealHeight: 19,
    badgeLabel: 'DELUXE',
    crimpKind: 'prism',
    emblemCx: 62,
    emblemCy: 74,
    emblemSize: 66,
  },
};

export function getPackFoilTier(packId: PackId): PackFoilTier {
  const cost = getPackById(packId)?.cost ?? PACK_COST;
  if (cost < PACK_COST) return 'mini';
  if (cost > PACK_COST) return 'deluxe';
  return 'standard';
}

/** Generates a crisp serrated foil pouch top-edge zig-zag path between xStart and xEnd. */
export function buildTopSerratedPath(
  xStart: number,
  xEnd: number,
  yPeak: number,
  yValley: number,
  yBottom: number,
  teeth = 16,
): string {
  const step = (xEnd - xStart) / teeth;
  const pts: string[] = [`M ${xStart} ${yBottom}`, `L ${xStart} ${yValley}`];
  for (let i = 0; i < teeth; i += 1) {
    const midX = (xStart + (i + 0.5) * step).toFixed(1);
    const nextX = (xStart + (i + 1) * step).toFixed(1);
    pts.push(`L ${midX} ${yPeak}`);
    pts.push(`L ${nextX} ${yValley}`);
  }
  pts.push(`L ${xEnd} ${yBottom}`, 'Z');
  return pts.join(' ');
}

/** Generates a crisp serrated foil pouch bottom-edge zig-zag path. */
export function buildBottomSerratedPath(
  xStart: number,
  xEnd: number,
  yTop: number,
  yValley: number,
  yPeak: number,
  teeth = 16,
): string {
  const step = (xEnd - xStart) / teeth;
  const pts: string[] = [`M ${xStart} ${yTop}`, `L ${xEnd} ${yTop}`, `L ${xEnd} ${yValley}`];
  for (let i = teeth - 1; i >= 0; i -= 1) {
    const midX = (xStart + (i + 0.5) * step).toFixed(1);
    const prevX = (xStart + i * step).toFixed(1);
    pts.push(`L ${midX} ${yPeak}`);
    pts.push(`L ${prevX} ${yValley}`);
  }
  pts.push('Z');
  return pts.join(' ');
}

/** Renders vertical embossed foil crimp flutes across a seal strip using only 2 SVG paths for minimal DOM overhead. */
export const FoilCrimpFlutes: React.FC<{
  xStart: number;
  xEnd: number;
  y1: number;
  y2: number;
  count?: number;
}> = ({ xStart, xEnd, y1, y2, count = 16 }) => {
  const step = (xEnd - xStart) / count;
  const darkSegments: string[] = [];
  const lightSegments: string[] = [];
  const y1s = y1.toFixed(1);
  const y2s = y2.toFixed(1);
  for (let i = 1; i < count; i += 1) {
    const x = xStart + i * step;
    darkSegments.push(`M${x.toFixed(1)} ${y1s}V${y2s}`);
    lightSegments.push(`M${(x + 1.1).toFixed(1)} ${y1s}V${y2s}`);
  }
  return (
    <g>
      <path d={darkSegments.join(' ')} stroke="#1C1917" strokeOpacity="0.16" strokeWidth="1.05" fill="none" />
      <path d={lightSegments.join(' ')} stroke="#FFFFFF" strokeOpacity="0.48" strokeWidth="0.9" fill="none" />
    </g>
  );
};

/** Renders subtle translucent category-specific surface artwork across the foil pouch body. */
export const PackCategoryPattern: React.FC<{
  category: PackCategory;
  w: number;
  h: number;
  tint: string;
}> = ({ category, w, h, tint }) => {
  switch (category) {
    case 'food':
      return (
        <g fill="#FFFFFF" opacity="0.28">
          <circle cx="24" cy="36" r="7" fill="none" stroke="#FFFFFF" strokeWidth="1.6" />
          <circle cx="21.5" cy="33.5" r="1.6" />
          <circle cx={w - 22} cy="40" r="9" fill="none" stroke="#FFFFFF" strokeWidth="1.6" />
          <circle cx={w - 25} cy="37" r="2" />
          <circle cx="22" cy={h - 46} r="8" fill="none" stroke="#FFFFFF" strokeWidth="1.5" />
          <circle cx={w - 23} cy={h - 42} r="6.5" fill="none" stroke="#FFFFFF" strokeWidth="1.5" />
          <circle cx="34" cy="29" r="2.2" />
          <circle cx={w - 32} cy={h - 32} r="2.4" />
          <circle cx="28" cy={h * 0.56} r="2.5" />
          <circle cx={w - 19} cy={h * 0.54} r="2.2" />
        </g>
      );
    case 'nature':
      return (
        <g fill="none" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" opacity="0.34">
          <path d={`M 16 ${h - 32} Q 26 ${h - 52} 22 ${h - 72}`} />
          <path d={`M 22 ${h - 54} Q 30 ${h - 58} 31 ${h - 48} Q 24 ${h - 46} 22 ${h - 54} Z`} fill="#FFFFFF" opacity="0.55" />
          <path d={`M 23 ${h - 68} Q 15 ${h - 74} 17 ${h - 62} Q 22 ${h - 60} 23 ${h - 68} Z`} fill="#FFFFFF" opacity="0.55" />
          <path d={`M ${w - 16} ${h - 32} Q ${w - 26} ${h - 52} ${w - 22} ${h - 72}`} />
          <path d={`M ${w - 22} ${h - 54} Q ${w - 30} ${h - 58} ${w - 31} ${h - 48} Q ${w - 24} ${h - 46} ${w - 22} ${h - 54} Z`} fill="#FFFFFF" opacity="0.55" />
          <path d={`M ${w - 23} ${h - 68} Q ${w - 15} ${h - 74} ${w - 17} ${h - 62} Q ${w - 22} ${h - 60} ${w - 23} ${h - 68} Z`} fill="#FFFFFF" opacity="0.55" />
          <circle cx="26" cy="34" r="2" fill="#FFFFFF" stroke="none" />
          <circle cx={w - 26} cy="34" r="2" fill="#FFFFFF" stroke="none" />
        </g>
      );
    case 'adventure':
      return (
        <g stroke="#FEF08A" strokeWidth="1.1" opacity="0.46">
          <line x1="20" y1="34" x2="34" y2="28" strokeDasharray="2 2" />
          <line x1="34" y1="28" x2="27" y2="44" strokeDasharray="2 2" />
          <line x1={w - 22} y1="32" x2={w - 34} y2="44" strokeDasharray="2 2" />
          <line x1="20" y1={h - 44} x2="32" y2={h - 32} strokeDasharray="2 2" />
          <line x1={w - 20} y1={h - 46} x2={w - 32} y2={h - 34} strokeDasharray="2 2" />
          <g fill="#FEF08A" stroke="none">
            <circle cx="20" cy="34" r="2" />
            <circle cx="34" cy="28" r="1.7" />
            <circle cx="27" cy="44" r="1.4" />
            <circle cx={w - 22} cy="32" r="2" />
            <circle cx={w - 34} cy="44" r="1.5" />
            <circle cx="20" cy={h - 44} r="1.8" />
            <circle cx={w - 20} cy={h - 46} r="1.8" />
          </g>
        </g>
      );
    case 'arts':
      return (
        <g fill="none" stroke="#FFFFFF" strokeWidth="1.3" opacity="0.34">
          <polygon points="24,29 29,36 24,43 19,36" fill="#FFFFFF" fillOpacity="0.24" />
          <polygon points={`${w - 24},31 ${w - 19},38 ${w - 24},45 ${w - 29},38`} fill="#FFFFFF" fillOpacity="0.24" />
          <polygon points={`23,${h - 48} 28,${h - 41} 23,${h - 34} 18,${h - 41}`} fill="#FFFFFF" fillOpacity="0.2" />
          <polygon points={`${w - 23},${h - 46} ${w - 18},${h - 39} ${w - 23},${h - 32} ${w - 28},${h - 39}`} fill="#FFFFFF" fillOpacity="0.2" />
        </g>
      );
    case 'holidays':
      return (
        <g fill="#FEF08A" opacity="0.42">
          <polygon points="24,28 25.6,32.5 30,34 25.6,35.5 24,40 22.4,35.5 18,34 22.4,32.5" />
          <polygon points={`${w - 24},30 ${w - 22.4},34.5 ${w - 18},36 ${w - 22.4},37.5 ${w - 24},42 ${w - 25.6},37.5 ${w - 30},36 ${w - 25.6},34.5`} />
          <circle cx="22" cy={h - 42} r="3" fill="#FFFFFF" opacity="0.65" />
          <circle cx={w - 22} cy={h - 42} r="3" fill="#FFFFFF" opacity="0.65" />
          <circle cx="32" cy={h - 32} r="1.8" />
          <circle cx={w - 32} cy={h - 32} r="1.8" />
        </g>
      );
    case 'pets':
      return (
        <g fill="#FFFFFF" opacity="0.3">
          <circle cx="23" cy="38" r="3.4" />
          <circle cx="19" cy="33" r="1.5" />
          <circle cx="23" cy="31.5" r="1.5" />
          <circle cx="27" cy="33" r="1.5" />
          <circle cx={w - 23} cy="40" r="3.4" />
          <circle cx={w - 27} cy="35" r="1.5" />
          <circle cx={w - 23} cy="33.5" r="1.5" />
          <circle cx={w - 19} cy="35" r="1.5" />
          <circle cx="23" cy={h - 40} r="2.6" />
          <circle cx={w - 23} cy={h - 40} r="2.6" />
        </g>
      );
    case 'squishy':
      return (
        <g fill="#FFFFFF" opacity="0.34">
          <path d="M 16 40 Q 20 33 26 36 Q 31 32 35 39 Q 25 43 16 40 Z" />
          <path d={`M ${w - 36} 42 Q ${w - 31} 35 ${w - 25} 38 Q ${w - 20} 34 ${w - 16} 41 Q ${w - 26} 45 ${w - 36} 42 Z`} />
          <polygon points={`24,${h - 48} 25.5,${h - 44} 29.5,${h - 42.5} 25.5,${h - 41} 24,${h - 37} 22.5,${h - 41} 18.5,${h - 42.5} 22.5,${h - 44}`} />
          <polygon points={`${w - 24},${h - 46} ${w - 22.5},${h - 42} ${w - 18.5},${h - 40.5} ${w - 22.5},${h - 39} ${w - 24},${h - 35} ${w - 25.5},${h - 39} ${w - 29.5},${h - 40.5} ${w - 25.5},${h - 42}`} />
        </g>
      );
    case 'classic':
    default:
      return (
        <g opacity="0.28">
          <g stroke={tint} strokeWidth="1.4" strokeLinecap="round">
            <line x1="20" y1="30" x2="32" y2="42" />
            <line x1={w - 20} y1="30" x2={w - 32} y2="42" />
            <line x1="20" y1={h - 34} x2="32" y2={h - 46} />
            <line x1={w - 20} y1={h - 34} x2={w - 32} y2={h - 46} />
          </g>
          <g fill="#FFFFFF">
            <polygon points="24,30 25.4,34 29.4,35.4 25.4,36.8 24,40.8 22.6,36.8 18.6,35.4 22.6,34" />
            <polygon points={`${w - 24},30 ${w - 22.6},34 ${w - 18.6},35.4 ${w - 22.6},36.8 ${w - 24},40.8 ${w - 25.4},36.8 ${w - 29.4},35.4 ${w - 25.4},34`} />
            <circle cx="24" cy={h - 40} r="2.2" />
            <circle cx={w - 24} cy={h - 40} r="2.2" />
          </g>
        </g>
      );
  }
};
