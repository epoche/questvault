import {
  COLLECTIBLES,
  getCollectibleById,
  getCollectiblesByPack,
  getPackById,
  RARITY_CONFIGS,
  RARITY_ORDER,
} from './packs';
import type { Collectible, PackId, PlayerState, Rarity } from './types';

export const SHINY_CRAFT_COPIES_REQUIRED = 3;
export const FUSE_COPIES_REQUIRED = 5;
export const MAX_FAVORITE_COLLECTIBLES = 6;

export const STAR_DUST_MELT_VALUE: Record<Rarity, number> = {
  common: 1,
  uncommon: 2,
  rare: 5,
  epic: 12,
  legendary: 25,
  chroma: 60,
};

export const STAR_DUST_WISH_COST: Record<Rarity, number> = {
  common: 10,
  uncommon: 15,
  rare: 25,
  epic: 50,
  legendary: 95,
  chroma: 100,
};

export const FUSE_NEXT_RARITY: Partial<Record<Rarity, Rarity>> = {
  common: 'uncommon',
  uncommon: 'rare',
  rare: 'epic',
  epic: 'legendary',
};

export const PACK_SOFT_PITY_START = 10;
export const PACK_EPIC_PITY_THRESHOLD = 15;
export const PACK_LEGENDARY_PITY_THRESHOLD = 35;
export const PACK_MULTI_OPEN_COUNT = 5;

function isHighRarityTier(rarity: Rarity): boolean {
  return rarity === 'epic' || rarity === 'legendary' || rarity === 'chroma';
}

function isLegendaryOrChroma(rarity: Rarity): boolean {
  return rarity === 'legendary' || rarity === 'chroma';
}

function drawRarityWithPity(
  roll: number,
  epicPityCount: number,
  legendaryPityCount: number,
): { rarity: Rarity; pityTriggered: boolean } {
  const clamped = Math.min(0.999999, Math.max(0, roll));

  // Hard Legendary+ guarantee at 35 consecutive non-Legendary/Chroma pulls
  if (
    legendaryPityCount >= PACK_LEGENDARY_PITY_THRESHOLD ||
    epicPityCount >= PACK_LEGENDARY_PITY_THRESHOLD
  ) {
    const legPool: Rarity[] = ['legendary', 'chroma'];
    const totalW = legPool.reduce((s, r) => s + RARITY_CONFIGS[r].weight, 0);
    let cursor = clamped * totalW;
    for (const r of legPool) {
      cursor -= RARITY_CONFIGS[r].weight;
      if (cursor < 0) return { rarity: r, pityTriggered: true };
    }
    return { rarity: 'legendary', pityTriggered: true };
  }

  // Hard Epic+ guarantee at 15 consecutive non-Epic+ pulls
  if (epicPityCount >= PACK_EPIC_PITY_THRESHOLD) {
    const epicPool: Rarity[] = ['epic', 'legendary', 'chroma'];
    const totalW = epicPool.reduce((s, r) => s + RARITY_CONFIGS[r].weight, 0);
    let cursor = clamped * totalW;
    for (const r of epicPool) {
      cursor -= RARITY_CONFIGS[r].weight;
      if (cursor < 0) return { rarity: r, pityTriggered: true };
    }
    return { rarity: 'epic', pityTriggered: true };
  }

  // Soft Pity boost (2x Epic+/Legendary+/Chroma odds) starting at 10 pulls
  const boostMult = epicPityCount >= PACK_SOFT_PITY_START ? 2 : 1;
  const weights = RARITY_ORDER.map((r) => ({
    r,
    w: isHighRarityTier(r) ? RARITY_CONFIGS[r].weight * boostMult : RARITY_CONFIGS[r].weight,
  }));
  const totalWeight = weights.reduce((sum, x) => sum + x.w, 0);
  let cursor = clamped * totalWeight;
  for (const entry of weights) {
    cursor -= entry.w;
    if (cursor < 0) {
      return { rarity: entry.r, pityTriggered: boostMult > 1 && isHighRarityTier(entry.r) };
    }
  }
  return { rarity: 'common', pityTriggered: false };
}

export type OpenPackResult =
  | {
      ok: true;
      state: PlayerState;
      collectible: Collectible;
      isNew: boolean;
      newCount: number;
      pityTriggered?: boolean;
      packJustCompleted?: boolean;
    }
  | {
      ok: false;
      reason: 'unknown_pack' | 'insufficient_tokens' | 'empty_pack';
    };

export function openMysteryPack(
  state: PlayerState,
  packId: PackId,
  rng: () => number = Math.random,
): OpenPackResult {
  const pack = getPackById(packId);
  if (!pack) {
    return { ok: false, reason: 'unknown_pack' };
  }
  if (state.tokens < pack.cost) {
    return { ok: false, reason: 'insufficient_tokens' };
  }

  const pool = getCollectiblesByPack(packId);
  if (pool.length === 0) {
    return { ok: false, reason: 'empty_pack' };
  }

  const wasPackCompleteBefore = pool.every((item) => (state.vault[item.id] ?? 0) > 0);
  const prevPity = Number.isFinite(state.packPityCounter)
    ? Math.max(0, Math.floor(state.packPityCounter ?? 0))
    : 0;
  const prevLegPity = Number.isFinite(state.packLegendaryPityCounter)
    ? Math.max(0, Math.floor(state.packLegendaryPityCounter ?? 0))
    : prevPity;

  const isFirstPull = Object.keys(state.vault).length <= 1;
  const { rarity, pityTriggered } = drawRarityWithPity(rng(), prevPity, prevLegPity);
  const byRarity = pool.filter((item) => item.rarity === rarity);
  const unownedByRarity = byRarity.filter((item) => (state.vault[item.id] ?? 0) === 0);
  const unownedInPack = pool.filter((item) => (state.vault[item.id] ?? 0) === 0);

  const pickPool = isFirstPull
    ? unownedByRarity.length > 0
      ? unownedByRarity
      : unownedInPack.length > 0
        ? unownedInPack
        : pool
    : byRarity.length > 0
      ? byRarity
      : pool;
  const pickIdx = Math.min(
    pickPool.length - 1,
    Math.floor(Math.max(0, Math.min(0.999999, rng())) * pickPool.length),
  );
  const collectible = pickPool[pickIdx];

  const prevCount = state.vault[collectible.id] ?? 0;
  const newCount = prevCount + 1;
  const nextVault = {
    ...state.vault,
    [collectible.id]: newCount,
  };
  const isPackCompleteAfter = pool.every((item) => (nextVault[item.id] ?? 0) > 0);
  const nextPity = isHighRarityTier(collectible.rarity) ? 0 : Math.min(99, prevPity + 1);
  const nextLegPity = isLegendaryOrChroma(collectible.rarity)
    ? 0
    : Math.min(99, prevLegPity + 1);

  return {
    ok: true,
    collectible,
    isNew: prevCount === 0,
    newCount,
    pityTriggered,
    packJustCompleted: !wasPackCompleteBefore && isPackCompleteAfter,
    state: {
      ...state,
      tokens: state.tokens - pack.cost,
      packPityCounter: nextPity,
      packLegendaryPityCounter: nextLegPity,
      vault: nextVault,
    },
  };
}

export interface MultiPackPullEntry {
  collectible: Collectible;
  isNew: boolean;
  newCount: number;
  pityTriggered?: boolean;
}

export type OpenMultiPackResult =
  | {
      ok: true;
      state: PlayerState;
      packId: PackId;
      pulls: MultiPackPullEntry[];
      packJustCompleted: boolean;
    }
  | {
      ok: false;
      reason: 'unknown_pack' | 'insufficient_tokens' | 'empty_pack';
    };

/**
 * Opens `count` (default 5) Mystery Packs in a single burst, preserving soft pity & first-pull logic.
 */
export function openMysteryPackMulti(
  state: PlayerState,
  packId: PackId,
  count = PACK_MULTI_OPEN_COUNT,
  rng: () => number = Math.random,
): OpenMultiPackResult {
  const pack = getPackById(packId);
  if (!pack) return { ok: false, reason: 'unknown_pack' };
  const safeCount = Math.max(1, Math.min(10, Math.floor(count)));
  if (state.tokens < pack.cost * safeCount) {
    return { ok: false, reason: 'insufficient_tokens' };
  }
  const pool = getCollectiblesByPack(packId);
  if (pool.length === 0) return { ok: false, reason: 'empty_pack' };

  let curState = state;
  const pulls: MultiPackPullEntry[] = [];
  let packJustCompleted = false;

  for (let i = 0; i < safeCount; i += 1) {
    const res = openMysteryPack(curState, packId, rng);
    if (!res.ok) return res;
    curState = res.state;
    if (res.packJustCompleted) packJustCompleted = true;
    pulls.push({
      collectible: res.collectible,
      isNew: res.isNew,
      newCount: res.newCount,
      pityTriggered: res.pityTriggered,
    });
  }

  return {
    ok: true,
    state: curState,
    packId,
    pulls,
    packJustCompleted,
  };
}

export function getPackCompletionReward(packId: PackId): { tokens: number; starDust: number } {
  const pack = getPackById(packId);
  if (pack && pack.cost > 25) {
    return { tokens: 50, starDust: 25 };
  }
  if (pack && pack.cost < 25) {
    return { tokens: 30, starDust: 15 };
  }
  return { tokens: 40, starDust: 20 };
}

export type ClaimPackCompletionResult =
  | { ok: true; state: PlayerState; tokensAwarded: number; starDustAwarded: number }
  | { ok: false; reason: 'unknown_pack' | 'incomplete' | 'already_claimed' };

/**
 * Awards a one-time celebration reward (+Tokens & +Star Dust) whenever a child completes
 * all critters inside any Mystery Pack.
 */
export function claimPackCompletionReward(
  state: PlayerState,
  packId: PackId,
): ClaimPackCompletionResult {
  const pack = getPackById(packId);
  if (!pack) return { ok: false, reason: 'unknown_pack' };
  const claimed = state.claimedPackCompletionIds ?? [];
  if (claimed.includes(packId)) {
    return { ok: false, reason: 'already_claimed' };
  }
  const items = getCollectiblesByPack(packId);
  if (items.length === 0 || !items.every((item) => (state.vault[item.id] ?? 0) > 0)) {
    return { ok: false, reason: 'incomplete' };
  }
  const reward = getPackCompletionReward(packId);
  return {
    ok: true,
    tokensAwarded: reward.tokens,
    starDustAwarded: reward.starDust,
    state: {
      ...state,
      tokens: state.tokens + reward.tokens,
      starDust: (state.starDust ?? 0) + reward.starDust,
      claimedPackCompletionIds: [...claimed, packId],
    },
  };
}

export type SellDuplicateResult =
  | { ok: true; state: PlayerState; tokensRefunded: number }
  | { ok: false; reason: 'not_found' | 'cannot_sell_last_copy' };

export function sellDuplicateCollectible(
  state: PlayerState,
  collectibleId: string,
): SellDuplicateResult {
  const collectible = getCollectibleById(collectibleId);
  if (!collectible) {
    return { ok: false, reason: 'not_found' };
  }

  const count = state.vault[collectibleId] ?? 0;
  if (count <= 1) {
    return { ok: false, reason: 'cannot_sell_last_copy' };
  }

  const tokensRefunded = RARITY_CONFIGS[collectible.rarity].resaleTokens;
  return {
    ok: true,
    tokensRefunded,
    state: {
      ...state,
      tokens: state.tokens + tokensRefunded,
      vault: {
        ...state.vault,
        [collectibleId]: count - 1,
      },
    },
  };
}

export type CraftShinyResult =
  | { ok: true; state: PlayerState; collectible: Collectible }
  | { ok: false; reason: 'not_found' | 'already_shiny' | 'insufficient_copies' };

/**
 * 3-to-1 Shiny Foil crafting: requires at least 3 copies in Vault,
 * consumes 2 extra copies (leaving >= 1 copy so ownership/avatar stays intact)
 * and permanently unlocks the Shiny Foil version.
 */
export function craftShinyCollectible(
  state: PlayerState,
  collectibleId: string,
): CraftShinyResult {
  const collectible = getCollectibleById(collectibleId);
  if (!collectible) {
    return { ok: false, reason: 'not_found' };
  }
  if (state.shinyVault?.[collectibleId]) {
    return { ok: false, reason: 'already_shiny' };
  }
  const count = state.vault[collectibleId] ?? 0;
  if (count < SHINY_CRAFT_COPIES_REQUIRED) {
    return { ok: false, reason: 'insufficient_copies' };
  }

  return {
    ok: true,
    collectible,
    state: {
      ...state,
      vault: {
        ...state.vault,
        [collectibleId]: count - (SHINY_CRAFT_COPIES_REQUIRED - 1),
      },
      shinyVault: {
        ...state.shinyVault,
        [collectibleId]: true,
      },
    },
  };
}

export function equipCollectibleAvatar(
  state: PlayerState,
  collectibleId: string,
): PlayerState {
  if ((state.vault[collectibleId] ?? 0) < 1) {
    return state;
  }
  return {
    ...state,
    equippedCollectibleId: collectibleId,
  };
}

export function getExtraDuplicateCountByRarity(state: PlayerState, rarity: Rarity): number {
  let extras = 0;
  for (const item of COLLECTIBLES) {
    if (item.rarity !== rarity) continue;
    const count = state.vault[item.id] ?? 0;
    if (count > 1) {
      extras += count - 1;
    }
  }
  return extras;
}

export type MeltStarDustResult =
  | { ok: true; state: PlayerState; dustGained: number; collectible: Collectible }
  | { ok: false; reason: 'not_found' | 'cannot_melt_last_copy' };

/**
 * Computes Star Dust gained from melting 1 duplicate collectible.
 * Mini Packs (cost < 25) scale Rare+ Star Dust proportionally to pack cost (0.8x) to prevent
 * Mini Pack Star Dust arbitrage while keeping Standard (25) & Deluxe (30) packs at full value.
 */
export function getMeltStarDustValue(collectible: Collectible): number {
  const base = STAR_DUST_MELT_VALUE[collectible.rarity];
  const pack = getPackById(collectible.packId);
  if (pack && pack.cost < 25 && base >= 5) {
    return Math.max(1, Math.round(base * (pack.cost / 25)));
  }
  return base;
}

/**
 * Checks whether the player already owns 100% of collectibles in the target rarity tier for 5->1 fusion.
 */
export function isTargetRarityFullyOwned(state: PlayerState, sourceRarity: Rarity): boolean {
  const targetRarity = FUSE_NEXT_RARITY[sourceRarity];
  if (!targetRarity) return false;
  const targetAll = COLLECTIBLES.filter((c) => c.rarity === targetRarity);
  return targetAll.length > 0 && targetAll.every((c) => (state.vault[c.id] ?? 0) > 0);
}

/**
 * Melts 1 extra duplicate copy into Star Dust (always preserving >= 1 copy in Vault).
 */
export function meltDuplicateForStarDust(
  state: PlayerState,
  collectibleId: string,
): MeltStarDustResult {
  const collectible = getCollectibleById(collectibleId);
  if (!collectible) {
    return { ok: false, reason: 'not_found' };
  }
  const count = state.vault[collectibleId] ?? 0;
  if (count <= 1) {
    return { ok: false, reason: 'cannot_melt_last_copy' };
  }
  const dustGained = getMeltStarDustValue(collectible);
  return {
    ok: true,
    dustGained,
    collectible,
    state: {
      ...state,
      starDust: (state.starDust ?? 0) + dustGained,
      vault: {
        ...state.vault,
        [collectibleId]: count - 1,
      },
    },
  };
}

export type WishUnlockResult =
  | { ok: true; state: PlayerState; collectible: Collectible; dustSpent: number }
  | { ok: false; reason: 'not_found' | 'already_owned' | 'insufficient_dust' };

/**
 * Star Dust Wish Pool pity system: spend Star Dust to directly unlock ANY unowned
 * collectible (including Chroma!).
 */
export function wishUnlockWithStarDust(
  state: PlayerState,
  collectibleId: string,
): WishUnlockResult {
  const collectible = getCollectibleById(collectibleId);
  if (!collectible) {
    return { ok: false, reason: 'not_found' };
  }
  if ((state.vault[collectibleId] ?? 0) > 0) {
    return { ok: false, reason: 'already_owned' };
  }
  const cost = STAR_DUST_WISH_COST[collectible.rarity];
  const currentDust = state.starDust ?? 0;
  if (currentDust < cost) {
    return { ok: false, reason: 'insufficient_dust' };
  }
  return {
    ok: true,
    collectible,
    dustSpent: cost,
    state: {
      ...state,
      starDust: currentDust - cost,
      vault: {
        ...state.vault,
        [collectibleId]: 1,
      },
    },
  };
}

export type FuseFiveResult =
  | {
      ok: true;
      state: PlayerState;
      awarded: Collectible;
      isNew: boolean;
      targetRarity: Rarity;
    }
  | { ok: false; reason: 'unsupported_rarity' | 'insufficient_duplicates' | 'empty_target_pool' };

/**
 * 5-to-1 Same-Rarity Fuse Upgrader: fuses any 5 extra duplicate copies of `sourceRarity`
 * (always keeping >= 1 copy of every owned card!) into 1 random collectible of the next
 * higher rarity (preferring unowned collectibles first!).
 */
export function fuseFiveDuplicatesUp(
  state: PlayerState,
  sourceRarity: Rarity,
  rng: () => number = Math.random,
): FuseFiveResult {
  const targetRarity = FUSE_NEXT_RARITY[sourceRarity];
  if (!targetRarity) {
    return { ok: false, reason: 'unsupported_rarity' };
  }

  const extraCount = getExtraDuplicateCountByRarity(state, sourceRarity);
  if (extraCount < FUSE_COPIES_REQUIRED) {
    return { ok: false, reason: 'insufficient_duplicates' };
  }

  const targetAll = COLLECTIBLES.filter((c) => c.rarity === targetRarity);
  if (targetAll.length === 0) {
    return { ok: false, reason: 'empty_target_pool' };
  }

  // Deduct 5 extra copies from cards with the highest surplus first, never dropping any card below 1
  const nextVault: Record<string, number> = { ...state.vault };
  const surplusEntries = COLLECTIBLES.filter(
    (c) => c.rarity === sourceRarity && (nextVault[c.id] ?? 0) > 1,
  )
    .map((c) => ({ id: c.id, extra: (nextVault[c.id] ?? 0) - 1 }))
    .sort((a, b) => b.extra - a.extra || a.id.localeCompare(b.id));

  let remainingToConsume = FUSE_COPIES_REQUIRED;
  for (const entry of surplusEntries) {
    if (remainingToConsume <= 0) break;
    const take = Math.min(entry.extra, remainingToConsume);
    nextVault[entry.id] = (nextVault[entry.id] ?? 1) - take;
    remainingToConsume -= take;
  }

  const unownedTargets = targetAll.filter((c) => (nextVault[c.id] ?? 0) === 0);
  const pickPool = unownedTargets.length > 0 ? unownedTargets : targetAll;
  const pickIdx = Math.min(
    pickPool.length - 1,
    Math.floor(Math.max(0, Math.min(0.999999, rng())) * pickPool.length),
  );
  const awarded = pickPool[pickIdx];
  const prevCount = nextVault[awarded.id] ?? 0;
  nextVault[awarded.id] = prevCount + 1;

  return {
    ok: true,
    awarded,
    isNew: prevCount === 0,
    targetRarity,
    state: {
      ...state,
      vault: nextVault,
    },
  };
}

export type ToggleFavoriteResult =
  | { ok: true; state: PlayerState; pinned: boolean }
  | { ok: false; reason: 'not_owned' | 'shelf_full' };

/**
 * Vault 6-Slot Favorite Showcase Shelf: pins/unpins up to 6 owned collectibles.
 */
export function toggleFavoriteCollectible(
  state: PlayerState,
  collectibleId: string,
): ToggleFavoriteResult {
  const prev = state.favoriteCollectibleIds ?? [];
  if (prev.includes(collectibleId)) {
    return {
      ok: true,
      pinned: false,
      state: {
        ...state,
        favoriteCollectibleIds: prev.filter((id) => id !== collectibleId),
      },
    };
  }
  if ((state.vault[collectibleId] ?? 0) < 1) {
    return { ok: false, reason: 'not_owned' };
  }
  if (prev.length >= MAX_FAVORITE_COLLECTIBLES) {
    return { ok: false, reason: 'shelf_full' };
  }
  return {
    ok: true,
    pinned: true,
    state: {
      ...state,
      favoriteCollectibleIds: [...prev, collectibleId],
    },
  };
}

export function setPinnedWishlistPack(
  state: PlayerState,
  packId: PackId | undefined,
): PlayerState {
  if (!packId) {
    const next = { ...state };
    delete next.pinnedWishlistPackId;
    return next;
  }
  if (!getPackById(packId)) return state;
  return {
    ...state,
    pinnedWishlistPackId: packId,
  };
}
