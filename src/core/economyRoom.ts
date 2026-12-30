import { getCollectibleById } from './packs';
import {
  ADVENTURE_EXCLUSIVE_DECOR_IDS,
  CRITTER_ROOM_MAX_DECOR,
  CRITTER_ROOM_THEMES,
  VALID_CRITTER_ROOM_THEME_IDS,
  VALID_ROOM_DECOR_IDS,
} from './roomCatalog';
import type {
  CritterRoomLayout,
  CritterRoomState,
  CritterRoomThemeId,
  PlayerState,
} from './types';

export { CRITTER_ROOM_MAX_DECOR };
export const CRITTER_ROOM_SLOT_COUNT = 8;

function normalizeRoomSlots(raw?: readonly (string | null)[]): (string | null)[] {
  return Array.from({ length: CRITTER_ROOM_SLOT_COUNT }, (_, idx) => {
    const val = raw?.[idx];
    return typeof val === 'string' && val.length > 0 ? val : null;
  });
}

function normalizeRoomDecor(raw?: readonly string[]): string[] {
  return Array.from(
    new Set((raw ?? []).filter((id) => VALID_ROOM_DECOR_IDS.has(id))),
  ).slice(0, CRITTER_ROOM_MAX_DECOR);
}

function toStoredRoomLayout(slots: (string | null)[], decorIds: string[]): CritterRoomLayout {
  return {
    slots,
    ...(decorIds.length > 0 ? { decorIds } : {}),
  };
}

/**
 * Returns the normalized 8-slot + decor layout for a specific room theme.
 * Falls back gracefully to legacy top-level slots/decorIds when the theme matches the active room.
 */
export function getCritterRoomLayoutForTheme(
  room: CritterRoomState | undefined,
  themeId: CritterRoomThemeId,
): CritterRoomLayout {
  const perTheme = room?.rooms?.[themeId];
  if (perTheme) {
    return toStoredRoomLayout(
      normalizeRoomSlots(perTheme.slots),
      normalizeRoomDecor(perTheme.decorIds),
    );
  }
  if (room && room.themeId === themeId) {
    return toStoredRoomLayout(
      normalizeRoomSlots(room.slots),
      normalizeRoomDecor(room.decorIds),
    );
  }
  return { slots: Array<string | null>(CRITTER_ROOM_SLOT_COUNT).fill(null) };
}

function cloneSavedRooms(
  room: CritterRoomState | undefined,
): Partial<Record<CritterRoomThemeId, CritterRoomLayout>> {
  const next: Partial<Record<CritterRoomThemeId, CritterRoomLayout>> = {};
  if (room?.rooms) {
    for (const [key, layout] of Object.entries(room.rooms)) {
      if (VALID_CRITTER_ROOM_THEME_IDS.has(key as CritterRoomThemeId) && layout) {
        next[key as CritterRoomThemeId] = toStoredRoomLayout(
          normalizeRoomSlots(layout.slots),
          normalizeRoomDecor(layout.decorIds),
        );
      }
    }
  }
  if (room && VALID_CRITTER_ROOM_THEME_IDS.has(room.themeId) && !next[room.themeId]) {
    next[room.themeId] = toStoredRoomLayout(
      normalizeRoomSlots(room.slots),
      normalizeRoomDecor(room.decorIds),
    );
  }
  return next;
}

export interface CritterRoomAssignment {
  themeId: CritterRoomThemeId;
  slotIndex: number;
}

/**
 * Maps each placed collectibleId to its single room + slot across all 8 Critter Rooms.
 * Active room is scanned first so any legacy duplicate resolves deterministically.
 */
export function getCritterRoomAssignments(
  room: CritterRoomState | undefined,
): Map<string, CritterRoomAssignment> {
  const map = new Map<string, CritterRoomAssignment>();
  if (!room) return map;

  const activeTheme: CritterRoomThemeId = VALID_CRITTER_ROOM_THEME_IDS.has(room.themeId)
    ? room.themeId
    : 'strawberry-cafe';
  const orderedThemes: CritterRoomThemeId[] = [
    activeTheme,
    ...CRITTER_ROOM_THEMES.map((t) => t.id).filter((id) => id !== activeTheme),
  ];

  for (const themeId of orderedThemes) {
    const layout = getCritterRoomLayoutForTheme(room, themeId);
    for (let slotIndex = 0; slotIndex < layout.slots.length; slotIndex += 1) {
      const cid = layout.slots[slotIndex];
      if (cid && !map.has(cid)) {
        map.set(cid, { themeId, slotIndex });
      }
    }
  }
  return map;
}

/**
 * Enforces strict global room uniqueness across all 8 room themes and strips unowned or locked decor.
 * Used during cross-device state merges so no collectible ever resides in two rooms simultaneously.
 */
export function normalizeAndDedupeCritterRoom(
  room: CritterRoomState | undefined,
  vault: Record<string, number>,
  unlockedDecorIds?: readonly string[],
): CritterRoomState | undefined {
  if (!room) return undefined;
  const activeTheme: CritterRoomThemeId = VALID_CRITTER_ROOM_THEME_IDS.has(room.themeId)
    ? room.themeId
    : 'strawberry-cafe';
  const unlockedSet = new Set(unlockedDecorIds ?? []);
  const orderedThemes: CritterRoomThemeId[] = [
    activeTheme,
    ...CRITTER_ROOM_THEMES.map((t) => t.id).filter((id) => id !== activeTheme),
  ];
  const rawRooms = cloneSavedRooms(room);
  const seenCollectibles = new Set<string>();
  const cleanedRooms: Partial<Record<CritterRoomThemeId, CritterRoomLayout>> = {};

  for (const themeId of orderedThemes) {
    const existing = rawRooms[themeId];
    if (!existing && themeId !== activeTheme) continue;
    const baseLayout = existing ?? getCritterRoomLayoutForTheme(room, themeId);
    const cleanedSlots = baseLayout.slots.map((cid) => {
      if (!cid || (vault[cid] ?? 0) < 1 || !getCollectibleById(cid)) return null;
      if (seenCollectibles.has(cid)) return null;
      seenCollectibles.add(cid);
      return cid;
    });
    const cleanedDecor = normalizeRoomDecor(baseLayout.decorIds).filter(
      (decorId) => !ADVENTURE_EXCLUSIVE_DECOR_IDS.has(decorId) || unlockedSet.has(decorId),
    );
    cleanedRooms[themeId] = toStoredRoomLayout(cleanedSlots, cleanedDecor);
  }

  const activeLayout = cleanedRooms[activeTheme] ?? {
    slots: Array<string | null>(CRITTER_ROOM_SLOT_COUNT).fill(null),
  };

  return {
    themeId: activeTheme,
    slots: [...activeLayout.slots],
    ...(activeLayout.decorIds && activeLayout.decorIds.length > 0
      ? { decorIds: [...activeLayout.decorIds] }
      : {}),
    rooms: cleanedRooms,
  };
}

export function updateCritterRoomTheme(
  state: PlayerState,
  themeId: CritterRoomThemeId,
): PlayerState {
  if (!VALID_CRITTER_ROOM_THEME_IDS.has(themeId)) {
    return state;
  }
  const nextRooms = cloneSavedRooms(state.critterRoom);
  const targetLayout = getCritterRoomLayoutForTheme(state.critterRoom, themeId);
  nextRooms[themeId] = targetLayout;

  return {
    ...state,
    critterRoom: {
      themeId,
      slots: [...targetLayout.slots],
      ...(targetLayout.decorIds && targetLayout.decorIds.length > 0
        ? { decorIds: [...targetLayout.decorIds] }
        : {}),
      rooms: nextRooms,
    },
  };
}

export function placeCritterInRoomSlot(
  state: PlayerState,
  slotIndex: number,
  collectibleId: string | null,
): PlayerState {
  if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= CRITTER_ROOM_SLOT_COUNT) {
    return state;
  }
  if (collectibleId !== null) {
    if ((state.vault[collectibleId] ?? 0) < 1 || !getCollectibleById(collectibleId)) {
      return state;
    }
  }
  const rawTheme = state.critterRoom?.themeId;
  const prevTheme: CritterRoomThemeId =
    rawTheme && VALID_CRITTER_ROOM_THEME_IDS.has(rawTheme) ? rawTheme : 'strawberry-cafe';
  const nextRooms = cloneSavedRooms(state.critterRoom);
  const currentLayout = getCritterRoomLayoutForTheme(state.critterRoom, prevTheme);
  const nextSlots = [...currentLayout.slots];
  const prevDecorIds = currentLayout.decorIds ?? [];

  // Strict global uniqueness: each collectible can appear in at most ONE room across all 8 themes.
  // Placing a critter automatically moves it out of any previous slot in THIS room or ANY OTHER room.
  if (collectibleId !== null) {
    for (let i = 0; i < nextSlots.length; i += 1) {
      if (nextSlots[i] === collectibleId) nextSlots[i] = null;
    }
    for (const [otherThemeKey, otherLayout] of Object.entries(nextRooms)) {
      const otherTheme = otherThemeKey as CritterRoomThemeId;
      if (otherTheme === prevTheme || !otherLayout) continue;
      if (otherLayout.slots.includes(collectibleId)) {
        const cleanedSlots = otherLayout.slots.map((id) => (id === collectibleId ? null : id));
        nextRooms[otherTheme] = toStoredRoomLayout(cleanedSlots, otherLayout.decorIds ?? []);
      }
    }
  }
  nextSlots[slotIndex] = collectibleId;

  const updatedLayout = toStoredRoomLayout(nextSlots, prevDecorIds);
  nextRooms[prevTheme] = updatedLayout;

  return {
    ...state,
    critterRoom: {
      themeId: prevTheme,
      slots: [...nextSlots],
      ...(prevDecorIds.length > 0 ? { decorIds: [...prevDecorIds] } : {}),
      rooms: nextRooms,
    },
  };
}

export function toggleCritterRoomDecor(
  state: PlayerState,
  decorId: string,
): PlayerState {
  if (!VALID_ROOM_DECOR_IDS.has(decorId)) {
    return state;
  }
  const prevTheme: CritterRoomThemeId = state.critterRoom?.themeId ?? 'strawberry-cafe';
  const nextRooms = cloneSavedRooms(state.critterRoom);
  const currentLayout = getCritterRoomLayoutForTheme(state.critterRoom, prevTheme);
  const prevSlots = [...currentLayout.slots];
  const prevDecorIds = normalizeRoomDecor(currentLayout.decorIds);

  let nextDecorIds: string[];
  if (prevDecorIds.includes(decorId)) {
    nextDecorIds = prevDecorIds.filter((id) => id !== decorId);
  } else {
    if (
      ADVENTURE_EXCLUSIVE_DECOR_IDS.has(decorId) &&
      !(state.unlockedRoomDecorIds ?? []).includes(decorId)
    ) {
      return state;
    }
    if (prevDecorIds.length >= CRITTER_ROOM_MAX_DECOR) {
      return state;
    }
    nextDecorIds = [...prevDecorIds, decorId];
  }

  const updatedLayout = toStoredRoomLayout(prevSlots, nextDecorIds);
  nextRooms[prevTheme] = updatedLayout;

  return {
    ...state,
    critterRoom: {
      themeId: prevTheme,
      slots: [...prevSlots],
      ...(nextDecorIds.length > 0 ? { decorIds: [...nextDecorIds] } : {}),
      rooms: nextRooms,
    },
  };
}
