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

export const VALID_PACK_TEXTURE_CATEGORIES: readonly PackCategory[] = [
  'food',
  'pets',
  'squishy',
  'classic',
  'nature',
  'adventure',
  'holidays',
  'arts',
] as const;

export const EXTRA_CLASSIC_PACK_TEXTURES = [
  'holidays-spooky',
  'holidays-lunar',
  'holidays-spring',
  'food-savory',
] as const;

export const ALL_CLASSIC_PACK_TEXTURES = [
  ...VALID_PACK_TEXTURE_CATEGORIES,
  ...EXTRA_CLASSIC_PACK_TEXTURES,
] as const;

export const PACK_SPECIFIC_FOIL_OVERRIDES: Partial<Record<PackId, string>> = {
  halloween: './art/packs/holidays-spooky.webp',
  thanksgiving: './art/packs/holidays-spooky.webp',
  lunar: './art/packs/holidays-lunar.webp',
  midautumn: './art/packs/holidays-lunar.webp',
  dragonboat: './art/packs/holidays-lunar.webp',
  easter: './art/packs/holidays-spring.webp',
  valentine: './art/packs/holidays-spring.webp',
  sushi: './art/packs/food-savory.webp',
  nightmarket: './art/packs/food-savory.webp',
};

export function getPackTextureUrl(category: PackCategory): string {
  const safeCategory: PackCategory = VALID_PACK_TEXTURE_CATEGORIES.includes(category)
    ? category
    : 'classic';
  return `./art/packs/${safeCategory}.webp`;
}

/** Resolves a pack's WebP foil artwork, preferring bespoke per-pack covers and seasonal/savory sub-foils. */
export function getPackCoverUrl(packId: PackId, category: PackCategory): string {
  const customCover = getPackById(packId)?.coverArtPath;
  if (customCover) return customCover;
  const subFoil = PACK_SPECIFIC_FOIL_OVERRIDES[packId];
  if (subFoil) return subFoil;
  return getPackTextureUrl(category);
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
      <path d={darkSegments.join(' ')} stroke="#5C4033" strokeOpacity="0.16" strokeWidth="1" fill="none" />
      <path d={lightSegments.join(' ')} stroke="#FFFDF8" strokeOpacity="0.52" strokeWidth="0.9" fill="none" />
    </g>
  );
};
