import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  craftShinyCollectible,
  CRITTER_ROOM_MAX_DECOR,
  createInitialPlayerState,
  getCritterRoomAssignments,
  getCritterRoomLayoutForTheme,
  openMysteryPack,
  placeCritterInRoomSlot,
  toggleCritterRoomDecor,
  updateCritterRoomTheme,
} from '../src/core/economy';
import {
  COLLECTIBLES,
  getCollectiblesByPack,
  MYSTERY_PACKS,
  PACK_CATEGORIES,
} from '../src/core/packs';
import {
  PHASE6_COLLECTIBLES,
  PHASE6_ENVELOPE_THEMES,
  PHASE6_PACK_IDS,
  PHASE6_PACKS,
} from '../src/core/packsPhase6';
import { exportPlayerStateJson, importPlayerStateJson } from '../src/core/repository';
import { CRITTER_ROOM_THEMES, ROOM_DECOR_ITEMS } from '../src/core/roomCatalog';
import type { PlayerState } from '../src/core/types';
import {
  getRoomDecorPosition,
  ROOM_DECOR_ART_META,
  ROOM_DIORAMA_META,
  ROOM_SLOT_POSITIONS,
  ROOM_SLOTS_BY_THEME,
} from '../src/ui/artwork/CritterRoomArt';
import { VALID_PACK_TEXTURE_CATEGORIES } from '../src/ui/artwork/packFoilDetails';
import { renderPhase6Collectible } from '../src/ui/artwork/phase6Collectibles';

const FORBIDDEN_IP_RE =
  /\b(pokemon|pikachu|sanrio|hello\s*kitty|kuromi|cinnamoroll|disney|elsa|mickey|barbie|minecraft|roblox|squishmallow|labubu|pop\s*mart)\b/i;

describe('Phase 6B Layer 1 — +6 Original Mystery Packs (48 SVGs, 48 Packs / 390 Total) & Room Upgrade', () => {
  it('ships 6 new original packs (48 collectibles -> 48 packs / 390 total) with full rarity curves and 0 IP risks', () => {
    expect(PHASE6_PACKS).toHaveLength(6);
    expect(PHASE6_COLLECTIBLES).toHaveLength(48);
    expect(MYSTERY_PACKS.length).toBeGreaterThanOrEqual(44);
    expect(COLLECTIBLES.length).toBeGreaterThanOrEqual(358);
    expect(PACK_CATEGORIES.find((c) => c.id === 'all')?.label).toBe(`All ${MYSTERY_PACKS.length}`);

    const allIds = new Set(COLLECTIBLES.map((c) => c.id));
    expect(allIds.size).toBe(COLLECTIBLES.length);
    // Ensure all Phase 6B collectible names are unique against the entire 390-item catalog
    const allNames = new Set(COLLECTIBLES.map((c) => c.name.trim().toLowerCase()));
    expect(allNames.size).toBe(COLLECTIBLES.length);

    const validCategories = new Set(PACK_CATEGORIES.map((c) => c.id));
    for (const packId of PHASE6_PACK_IDS) {
      const pack = PHASE6_PACKS.find((p) => p.id === packId);
      expect(pack).toBeDefined();
      expect(validCategories.has(pack!.category)).toBe(true);
      expect(PHASE6_ENVELOPE_THEMES[packId]).toBeDefined();
      expect(FORBIDDEN_IP_RE.test(`${pack!.name} ${pack!.subtitle}`)).toBe(false);

      const items = getCollectiblesByPack(packId);
      expect(items, `Pack ${packId} must have 8 collectibles`).toHaveLength(8);
      expect(items.filter((i) => i.rarity === 'common')).toHaveLength(2);
      expect(items.filter((i) => i.rarity === 'uncommon')).toHaveLength(2);
      expect(items.filter((i) => i.rarity === 'rare')).toHaveLength(1);
      expect(items.filter((i) => i.rarity === 'epic')).toHaveLength(1);
      expect(items.filter((i) => i.rarity === 'legendary')).toHaveLength(1);
      expect(items.filter((i) => i.rarity === 'chroma')).toHaveLength(1);

      for (const item of items) {
        expect(FORBIDDEN_IP_RE.test(`${item.name} ${item.tagline}`)).toBe(false);
        expect(renderPhase6Collectible(item.id, 'qa')).not.toBeNull();
      }
    }

    expect(renderPhase6Collectible('non-existent-id', 'qa')).toBeNull();
  });

  it('supports opening all 6 new packs and crafting Shiny variants on Phase 6B critters', () => {
    let state = { ...createInitialPlayerState('Mia'), tokens: 500 };

    for (const packId of PHASE6_PACK_IDS) {
      const openRes = openMysteryPack(state, packId, () => 0.12);
      expect(openRes.ok).toBe(true);
      if (!openRes.ok) continue;
      expect(openRes.collectible.packId).toBe(packId);
      state = openRes.state;
    }

    // Craft Shiny on a Phase 6B critter once 3 copies are owned
    const bobaId = 'nightmarket-pearl-boba';
    state = { ...state, vault: { ...state.vault, [bobaId]: 3 } };
    const shinyRes = craftShinyCollectible(state, bobaId);
    expect(shinyRes.ok).toBe(true);
    if (!shinyRes.ok) return;
    expect(shinyRes.state.shinyVault?.[bobaId]).toBe(true);
  });

  it('expands My Critter Room to 8 free themes and 12 non-overlapping decor stickers (max 6 active) with v1 JSON roundtrip', () => {
    expect(CRITTER_ROOM_THEMES).toHaveLength(8);
    expect(ROOM_DECOR_ITEMS.length).toBeGreaterThanOrEqual(12);
    expect(new Set(ROOM_DECOR_ITEMS.map((d) => d.id)).size).toBe(ROOM_DECOR_ITEMS.length);

    // Verify every decor coordinate maintains clear separation from all 8 critter slot centers
    // AND fits safely inside the visible SVG slice [40, 760] with margin
    for (const decor of ROOM_DECOR_ITEMS) {
      expect(decor.x).toBeGreaterThanOrEqual(58);
      expect(decor.x).toBeLessThanOrEqual(740);
      expect(decor.y).toBeGreaterThanOrEqual(36);
      expect(decor.y).toBeLessThanOrEqual(420);
      for (const slot of ROOM_SLOT_POSITIONS) {
        const sx = (slot.leftPct / 100) * 800;
        const sy = (slot.topPct / 100) * 450;
        const dist = Math.hypot(decor.x - sx, decor.y - sy);
        expect(
          dist,
          `Decor ${decor.id} (${decor.x},${decor.y}) too close to slot ${slot.slotIndex} (${sx},${sy})`,
        ).toBeGreaterThanOrEqual(75);
      }
    }

    // Room 4.0: Verify all 8 themes have calibrated 2.5D furniture slot anchors (non-overlapping)
    // and valid, size-budgeted Retina WebP diorama files under public/art/rooms/
    for (const theme of CRITTER_ROOM_THEMES) {
      const slots = ROOM_SLOTS_BY_THEME[theme.id];
      expect(slots, `Missing slots for ${theme.id}`).toHaveLength(8);
      for (let i = 0; i < slots.length; i += 1) {
        const a = slots[i];
        expect(a.slotIndex).toBe(i);
        expect(a.leftPct).toBeGreaterThanOrEqual(12);
        expect(a.leftPct).toBeLessThanOrEqual(90);
        expect(a.topPct).toBeGreaterThanOrEqual(18);
        expect(a.topPct).toBeLessThanOrEqual(86);
        expect(a.scale).toBeGreaterThanOrEqual(0.8);
        expect(a.scale).toBeLessThanOrEqual(1.15);
        for (let j = i + 1; j < slots.length; j += 1) {
          const b = slots[j];
          const pairDist = Math.hypot(
            ((a.leftPct - b.leftPct) / 100) * 800,
            ((a.topPct - b.topPct) / 100) * 450,
          );
          expect(
            pairDist,
            `Room ${theme.id} slots ${i} & ${j} overlap (${pairDist.toFixed(1)}px)`,
          ).toBeGreaterThanOrEqual(78);
        }
      }

      const decorBoxes: Array<{ id: string; x0: number; y0: number; x1: number; y1: number }> = [];
      for (const decor of ROOM_DECOR_ITEMS) {
        const pos = getRoomDecorPosition(decor, theme.id);
        const art = ROOM_DECOR_ART_META[decor.id];
        expect(art, `Missing ROOM_DECOR_ART_META for ${decor.id}`).toBeDefined();
        expect(pos.x).toBeGreaterThanOrEqual(58);
        expect(pos.x).toBeLessThanOrEqual(740);
        expect(pos.y).toBeGreaterThanOrEqual(36);
        expect(pos.y).toBeLessThanOrEqual(420);

        const x0 = pos.x - art.w / 2;
        const x1 = pos.x + art.w / 2;
        const y0 = pos.y - art.h / 2;
        const shadowBottom = art.grounded
          ? pos.y + Math.round(art.h * 0.46) + Math.max(4, Math.round(art.h * 0.09))
          : pos.y + art.h / 2;
        const y1 = Math.max(pos.y + art.h / 2, shadowBottom);
        expect(x0, `Room ${theme.id} decor ${decor.id} clips left`).toBeGreaterThanOrEqual(0);
        expect(x1, `Room ${theme.id} decor ${decor.id} clips right`).toBeLessThanOrEqual(800);
        expect(y0, `Room ${theme.id} decor ${decor.id} clips top`).toBeGreaterThanOrEqual(0);
        expect(y1, `Room ${theme.id} decor ${decor.id} clips bottom (${y1})`).toBeLessThanOrEqual(450);
        decorBoxes.push({ id: decor.id, x0, y0, x1, y1: pos.y + art.h / 2 });

        for (const slot of slots) {
          const sx = (slot.leftPct / 100) * 800;
          const sy = (slot.topPct / 100) * 450;
          const dist = Math.hypot(pos.x - sx, pos.y - sy);
          expect(
            dist,
            `Room ${theme.id} decor ${decor.id} (${pos.x},${pos.y}) too close to slot ${slot.slotIndex} (${sx},${sy})`,
          ).toBeGreaterThanOrEqual(75);
        }
      }

      for (let i = 0; i < decorBoxes.length; i += 1) {
        for (let j = i + 1; j < decorBoxes.length; j += 1) {
          const a = decorBoxes[i];
          const b = decorBoxes[j];
          const overlaps = a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
          expect(
            overlaps,
            `Room ${theme.id} decor ${a.id} and ${b.id} bounding boxes overlap`,
          ).toBe(false);
        }
      }

      const meta = ROOM_DIORAMA_META[theme.id];
      expect(meta.imageUrl).toBe(`./art/rooms/${theme.id}.webp`);
      const filePath = path.resolve(process.cwd(), 'public', 'art', 'rooms', `${theme.id}.webp`);
      expect(fs.existsSync(filePath), `Missing WebP diorama: ${filePath}`).toBe(true);
      const sizeBytes = fs.statSync(filePath).size;
      expect(sizeBytes).toBeGreaterThan(20 * 1024);
      expect(sizeBytes).toBeLessThan(250 * 1024);
    }

    // Verify all 16 transparent watercolor decor WebP assets exist on disk and meet < 50 kB budget
    for (const decor of ROOM_DECOR_ITEMS) {
      const decorPath = path.resolve(process.cwd(), 'public', 'art', 'decor', `${decor.id}.webp`);
      expect(fs.existsSync(decorPath), `Missing watercolor decor WebP: ${decorPath}`).toBe(true);
      const sz = fs.statSync(decorPath).size;
      expect(sz).toBeGreaterThan(2 * 1024);
      expect(sz).toBeLessThan(50 * 1024);
    }

    // Verify all 8 watercolor pack foil WebP textures exist on disk and meet < 50 kB budget
    for (const cat of VALID_PACK_TEXTURE_CATEGORIES) {
      const packPath = path.resolve(process.cwd(), 'public', 'art', 'packs', `${cat}.webp`);
      expect(fs.existsSync(packPath), `Missing watercolor pack texture WebP: ${packPath}`).toBe(true);
      const sz = fs.statSync(packPath).size;
      expect(sz).toBeGreaterThan(5 * 1024);
      expect(sz).toBeLessThan(50 * 1024);
    }

    const ownedId = 'nightmarket-pearl-boba';
    const thirdOwnedId = COLLECTIBLES[1].id;
    let state: PlayerState = {
      ...createInitialPlayerState('Mia'),
      // Even with ×3 copies of ownedId, strict global rule allows each collectible in only ONE room at a time!
      vault: { 'critter-sprout-bunny': 1, [ownedId]: 3, [thirdOwnedId]: 2 },
    };

    // Switch across the 4 brand-new themes
    for (const newTheme of [
      'sakura-teahouse',
      'rainbow-cloud-castle',
      'coral-pearl-palace',
      'winter-cocoa-igloo',
    ] as const) {
      state = updateCritterRoomTheme(state, newTheme);
      expect(state.critterRoom?.themeId).toBe(newTheme);
    }

    // Place a critter and toggle 6 decor stickers on
    state = placeCritterInRoomSlot(state, 0, ownedId);
    for (let i = 0; i < CRITTER_ROOM_MAX_DECOR; i += 1) {
      state = toggleCritterRoomDecor(state, ROOM_DECOR_ITEMS[i].id);
    }
    expect(state.critterRoom?.decorIds).toHaveLength(CRITTER_ROOM_MAX_DECOR);

    // 7th decor is ignored while at cap; invalid ID is ignored
    const atCap = toggleCritterRoomDecor(state, ROOM_DECOR_ITEMS[6].id);
    expect(atCap.critterRoom?.decorIds).toHaveLength(CRITTER_ROOM_MAX_DECOR);
    const badDecor = toggleCritterRoomDecor(state, 'decor-hacked');
    expect(badDecor.critterRoom?.decorIds).toHaveLength(CRITTER_ROOM_MAX_DECOR);

    // Switching themes keeps each room's 8 slots & 6 decor completely independent!
    const winterDecorSnapshot = [...(state.critterRoom?.decorIds ?? [])];
    state = updateCritterRoomTheme(state, 'sakura-teahouse');
    expect(state.critterRoom?.themeId).toBe('sakura-teahouse');
    expect(state.critterRoom?.slots.every((s) => s === null)).toBe(true);
    expect(state.critterRoom?.decorIds).toBeUndefined();

    // Winter room layout remains intact in rooms['winter-cocoa-igloo']
    const savedWinter = getCritterRoomLayoutForTheme(state.critterRoom, 'winter-cocoa-igloo');
    expect(savedWinter.slots[0]).toBe(ownedId);
    expect(savedWinter.decorIds).toEqual(winterDecorSnapshot);

    // Placing ownedId inside sakura-teahouse AUTOMATICALLY moves it out of winter-cocoa-igloo (strict 1-room rule!)
    state = placeCritterInRoomSlot(state, 1, 'critter-sprout-bunny');
    state = placeCritterInRoomSlot(state, 3, ownedId);
    expect(getCritterRoomLayoutForTheme(state.critterRoom, 'winter-cocoa-igloo').slots[0]).toBeNull();
    // Winter decor stays untouched even after critter moves out
    expect(getCritterRoomLayoutForTheme(state.critterRoom, 'winter-cocoa-igloo').decorIds).toEqual(
      winterDecorSnapshot,
    );

    // Toggle decor in sakura-teahouse (decor remains reusable across rooms!)
    state = toggleCritterRoomDecor(state, ROOM_DECOR_ITEMS[0].id);
    state = toggleCritterRoomDecor(state, ROOM_DECOR_ITEMS[1].id);
    expect(state.critterRoom?.decorIds).toHaveLength(2);
    state = toggleCritterRoomDecor(state, ROOM_DECOR_ITEMS[0].id);
    expect(state.critterRoom?.decorIds).toEqual([ROOM_DECOR_ITEMS[1].id]);

    // Switch back to winter-cocoa-igloo and place distinct critter thirdOwnedId
    state = updateCritterRoomTheme(state, 'winter-cocoa-igloo');
    expect(state.critterRoom?.slots[0]).toBeNull();
    expect(state.critterRoom?.decorIds).toEqual(winterDecorSnapshot);
    state = placeCritterInRoomSlot(state, 0, thirdOwnedId);

    // Verify global assignment helper maps each critter to its single room + slot
    const assignments = getCritterRoomAssignments(state.critterRoom);
    expect(assignments.get(thirdOwnedId)).toEqual({ themeId: 'winter-cocoa-igloo', slotIndex: 0 });
    expect(assignments.get('critter-sprout-bunny')).toEqual({ themeId: 'sakura-teahouse', slotIndex: 1 });
    expect(assignments.get(ownedId)).toEqual({ themeId: 'sakura-teahouse', slotIndex: 3 });

    // Switching back to sakura-teahouse restores sakura's buddies + 1 sticker
    state = updateCritterRoomTheme(state, 'sakura-teahouse');
    expect(state.critterRoom?.slots[1]).toBe('critter-sprout-bunny');
    expect(state.critterRoom?.slots[3]).toBe(ownedId);
    expect(state.critterRoom?.decorIds).toEqual([ROOM_DECOR_ITEMS[1].id]);

    // v1/v2 JSON backup/restore preserves ALL independent rooms and active theme
    const json = exportPlayerStateJson(state);
    const restored = importPlayerStateJson(json);
    expect(restored.ok).toBe(true);
    if (!restored.ok) return;
    expect(restored.state.critterRoom?.themeId).toBe('sakura-teahouse');
    expect(restored.state.critterRoom?.slots[1]).toBe('critter-sprout-bunny');
    expect(restored.state.critterRoom?.slots[3]).toBe(ownedId);
    expect(restored.state.critterRoom?.decorIds).toEqual([ROOM_DECOR_ITEMS[1].id]);
    const restoredWinter = getCritterRoomLayoutForTheme(
      restored.state.critterRoom,
      'winter-cocoa-igloo',
    );
    expect(restoredWinter.slots[0]).toBe(thirdOwnedId);
    expect(restoredWinter.decorIds).toEqual(winterDecorSnapshot);

    // True legacy v1 JSON without decorIds and without rooms map restores cleanly
    const legacyNoDecor = JSON.parse(json);
    delete legacyNoDecor.critterRoom.decorIds;
    delete legacyNoDecor.critterRoom.rooms;
    const restoredNoDecor = importPlayerStateJson(JSON.stringify(legacyNoDecor));
    expect(restoredNoDecor.ok).toBe(true);
    if (!restoredNoDecor.ok) return;
    expect(restoredNoDecor.state.critterRoom?.decorIds).toBeUndefined();
    expect(restoredNoDecor.state.critterRoom?.slots[1]).toBe('critter-sprout-bunny');

    const legacyNoRoom = JSON.parse(json);
    delete legacyNoRoom.critterRoom;
    const restoredNoRoom = importPlayerStateJson(JSON.stringify(legacyNoRoom));
    expect(restoredNoRoom.ok).toBe(true);
    if (!restoredNoRoom.ok) return;
    expect(restoredNoRoom.state.critterRoom).toBeUndefined();

    // Tampered / legacy cross-room duplicate payload deduplicates globally (active room wins!)
    const tampered = JSON.parse(json);
    tampered.critterRoom = {
      themeId: 'invalid-room', // falls back to strawberry-cafe
      slots: [ownedId, null, null, null, null, null, null, null],
      decorIds: [
        'decor-boba-lamp',
        'decor-boba-lamp',
        'decor-bad',
        ...ROOM_DECOR_ITEMS.map((d) => d.id),
      ],
      rooms: {
        'bad-theme': { slots: [ownedId], decorIds: ['decor-boba-lamp'] },
        'starlight-attic': {
          // ownedId duplicates active room -> stripped; thirdOwnedId is unique -> kept!
          slots: [ownedId, thirdOwnedId, 'unowned-fake-id'],
          decorIds: ['decor-bad', 'decor-boba-lamp', 'decor-boba-lamp'],
        },
      },
    };
    const sanitized = importPlayerStateJson(JSON.stringify(tampered));
    expect(sanitized.ok).toBe(true);
    if (!sanitized.ok) return;
    expect(sanitized.state.critterRoom?.themeId).toBe('strawberry-cafe');
    expect(sanitized.state.critterRoom?.slots[0]).toBe(ownedId);
    expect(sanitized.state.critterRoom?.decorIds).toHaveLength(CRITTER_ROOM_MAX_DECOR);
    expect(sanitized.state.critterRoom?.decorIds).not.toContain('decor-bad');
    expect((sanitized.state.critterRoom?.rooms as Record<string, unknown>)?.['bad-theme']).toBeUndefined();
    const sanitizedAttic = getCritterRoomLayoutForTheme(
      sanitized.state.critterRoom,
      'starlight-attic',
    );
    expect(sanitizedAttic.slots[0]).toBeNull(); // cross-room duplicate stripped!
    expect(sanitizedAttic.slots[1]).toBe(thirdOwnedId); // distinct critter preserved!
    expect(sanitizedAttic.slots[2]).toBeNull();
    expect(sanitizedAttic.decorIds).toEqual(['decor-boba-lamp']);
  });
});
