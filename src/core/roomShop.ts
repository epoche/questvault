import {
  CRITTER_ROOM_MAX_DECOR,
  CRITTER_ROOM_SLOT_COUNT,
  getCritterRoomLayoutForTheme,
  placeCritterInRoomSlot,
  toggleCritterRoomDecor,
  updateCritterRoomTheme,
} from './economyRoom';
import { getCollectibleById } from './packs';
import {
  BOUTIQUE_SHOP_DECOR_IDS,
  LOCKED_BY_DEFAULT_DECOR_IDS,
  ROOM_DECOR_ITEMS,
  VALID_CRITTER_ROOM_THEME_IDS,
  VALID_ROOM_DECOR_IDS,
} from './roomCatalog';
import type { CritterRoomThemeId, PlayerState, RoomLayoutPreset } from './types';

export const MAX_ROOM_PRESETS_PER_THEME = 3;

export type RoomShopCurrency = 'tokens' | 'starDust';

export interface BuyRoomDecorResult {
  ok: boolean;
  state: PlayerState;
  autoPlaced: boolean;
  reason?: 'invalid' | 'already-owned' | 'insufficient-funds';
}

/**
 * Purchases one of the 12 Wave E5 Boutique Workshop transparent watercolor room props
 * using either Tokens or Star Dust. Prevents double-spending and auto-places the new prop
 * into the active room if there is an open decor slot (< 6).
 */
export function buyRoomDecorItem(
  state: PlayerState,
  decorId: string,
  currency: RoomShopCurrency,
): BuyRoomDecorResult {
  if (!BOUTIQUE_SHOP_DECOR_IDS.has(decorId)) {
    return { ok: false, state, autoPlaced: false, reason: 'invalid' };
  }
  const item = ROOM_DECOR_ITEMS.find((d) => d.id === decorId);
  if (!item || typeof item.shopCostTokens !== 'number' || typeof item.shopCostDust !== 'number') {
    return { ok: false, state, autoPlaced: false, reason: 'invalid' };
  }
  const prevUnlocked = state.unlockedRoomDecorIds ?? [];
  if (prevUnlocked.includes(decorId)) {
    return { ok: false, state, autoPlaced: false, reason: 'already-owned' };
  }

  let nextTokens = state.tokens;
  let nextDust = state.starDust ?? 0;

  if (currency === 'tokens') {
    if (nextTokens < item.shopCostTokens) {
      return { ok: false, state, autoPlaced: false, reason: 'insufficient-funds' };
    }
    nextTokens -= item.shopCostTokens;
  } else {
    if (nextDust < item.shopCostDust) {
      return { ok: false, state, autoPlaced: false, reason: 'insufficient-funds' };
    }
    nextDust -= item.shopCostDust;
  }

  let nextState: PlayerState = {
    ...state,
    tokens: nextTokens,
    starDust: nextDust,
    unlockedRoomDecorIds: [...prevUnlocked, decorId],
  };

  // Auto-place into current room when under the 6-item display cap
  const activeTheme: CritterRoomThemeId =
    nextState.critterRoom?.themeId && VALID_CRITTER_ROOM_THEME_IDS.has(nextState.critterRoom.themeId)
      ? nextState.critterRoom.themeId
      : 'strawberry-cafe';
  const currentLayout = getCritterRoomLayoutForTheme(nextState.critterRoom, activeTheme);
  let autoPlaced = false;
  if ((currentLayout.decorIds?.length ?? 0) < CRITTER_ROOM_MAX_DECOR) {
    nextState = toggleCritterRoomDecor(nextState, decorId);
    const updatedLayout = getCritterRoomLayoutForTheme(nextState.critterRoom, activeTheme);
    autoPlaced = Boolean(updatedLayout.decorIds?.includes(decorId));
  }

  return { ok: true, state: nextState, autoPlaced };
}

export interface SaveRoomPresetResult {
  ok: boolean;
  state: PlayerState;
  preset?: RoomLayoutPreset;
  reason?: 'limit-reached';
}

/**
 * Captures the current room's 8 buddy slots, active decor props, and night-lights mode
 * as a quick-load snapshot (up to 3 presets per room theme).
 */
export function saveRoomLayoutPreset(
  state: PlayerState,
  rawName: string,
  nowMs: number = Date.now(),
): SaveRoomPresetResult {
  const themeId: CritterRoomThemeId =
    state.critterRoom?.themeId && VALID_CRITTER_ROOM_THEME_IDS.has(state.critterRoom.themeId)
      ? state.critterRoom.themeId
      : 'strawberry-cafe';
  const existing = state.roomPresets?.[themeId] ?? [];
  if (existing.length >= MAX_ROOM_PRESETS_PER_THEME) {
    return { ok: false, state, reason: 'limit-reached' };
  }

  const layout = getCritterRoomLayoutForTheme(state.critterRoom, themeId);
  const trimmed = rawName.trim().replace(/\s+/g, ' ').slice(0, 24);
  const name = trimmed.length > 0 ? trimmed : `佈置方案 #${existing.length + 1}`;

  const safeNow = Number.isFinite(nowMs) && nowMs > 0 ? Math.floor(nowMs) : Date.now();
  let id = `preset-${themeId}-${safeNow}`;
  let suffix = 1;
  while (existing.some((p) => p.id === id)) {
    id = `preset-${themeId}-${safeNow}-${suffix}`;
    suffix += 1;
  }

  const preset: RoomLayoutPreset = {
    id,
    name,
    slots: layout.slots.slice(0, CRITTER_ROOM_SLOT_COUNT),
    decorIds: [...(layout.decorIds ?? [])].slice(0, CRITTER_ROOM_MAX_DECOR),
    cozyLights: Boolean(state.roomCozyLights),
    savedAt: safeNow,
  };

  return {
    ok: true,
    preset,
    state: {
      ...state,
      roomPresets: {
        ...(state.roomPresets ?? {}),
        [themeId]: [...existing, preset],
      },
    },
  };
}

/**
 * Restores a saved room layout preset onto its room theme while strictly enforcing:
 * 1) Every placed critter is owned & valid in vault
 * 2) Global 1-species-per-room uniqueness (automatically vacates moved critters from other rooms)
 * 3) Every restored decor prop is unlocked & capped at CRITTER_ROOM_MAX_DECOR
 */
export function applyRoomLayoutPreset(
  state: PlayerState,
  themeId: CritterRoomThemeId,
  presetId: string,
): { ok: boolean; state: PlayerState } {
  if (!VALID_CRITTER_ROOM_THEME_IDS.has(themeId)) {
    return { ok: false, state };
  }
  const preset = (state.roomPresets?.[themeId] ?? []).find((p) => p.id === presetId);
  if (!preset) {
    return { ok: false, state };
  }

  let next = updateCritterRoomTheme(state, themeId);

  // Clear all 8 slots in this theme first so reordering never leaves stale critters behind
  for (let i = 0; i < CRITTER_ROOM_SLOT_COUNT; i += 1) {
    next = placeCritterInRoomSlot(next, i, null);
  }

  // Place each owned valid critter using placeCritterInRoomSlot (enforces strict 1-room-per-species!)
  const placedHere = new Set<string>();
  for (let i = 0; i < CRITTER_ROOM_SLOT_COUNT; i += 1) {
    const cid = preset.slots[i];
    if (
      typeof cid === 'string' &&
      !placedHere.has(cid) &&
      (next.vault[cid] ?? 0) > 0 &&
      Boolean(getCollectibleById(cid))
    ) {
      placedHere.add(cid);
      next = placeCritterInRoomSlot(next, i, cid);
    }
  }

  // Restore valid unlocked decor props
  const unlockedSet = new Set(next.unlockedRoomDecorIds ?? []);
  const targetDecor = Array.from(
    new Set(
      preset.decorIds.filter(
        (id) =>
          VALID_ROOM_DECOR_IDS.has(id) &&
          (!LOCKED_BY_DEFAULT_DECOR_IDS.has(id) || unlockedSet.has(id)),
      ),
    ),
  ).slice(0, CRITTER_ROOM_MAX_DECOR);

  const curLayout = getCritterRoomLayoutForTheme(next.critterRoom, themeId);
  const nextRooms = {
    ...(next.critterRoom?.rooms ?? {}),
    [themeId]: {
      slots: [...curLayout.slots],
      ...(targetDecor.length > 0 ? { decorIds: targetDecor } : {}),
    },
  };

  next = {
    ...next,
    roomCozyLights: Boolean(preset.cozyLights),
    critterRoom: {
      themeId,
      slots: [...curLayout.slots],
      ...(targetDecor.length > 0 ? { decorIds: targetDecor } : {}),
      rooms: nextRooms,
    },
  };

  return { ok: true, state: next };
}

export function deleteRoomLayoutPreset(
  state: PlayerState,
  themeId: CritterRoomThemeId,
  presetId: string,
): PlayerState {
  const existing = state.roomPresets?.[themeId];
  if (!existing || !existing.some((p) => p.id === presetId)) {
    return state;
  }
  const filtered = existing.filter((p) => p.id !== presetId);
  const nextPresets: Partial<Record<CritterRoomThemeId, RoomLayoutPreset[]>> = {
    ...(state.roomPresets ?? {}),
  };
  if (filtered.length > 0) {
    nextPresets[themeId] = filtered;
  } else {
    delete nextPresets[themeId];
  }

  if (Object.keys(nextPresets).length === 0) {
    const rest = { ...state };
    delete rest.roomPresets;
    return rest;
  }
  return {
    ...state,
    roomPresets: nextPresets,
  };
}
