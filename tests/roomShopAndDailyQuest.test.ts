import { describe, expect, it } from 'vitest';
import { petCritter } from '../src/core/critterCare';
import {
  claimDailyCritterQuestReward,
  DAILY_CRITTER_QUEST_DUST_REWARD,
  DAILY_CRITTER_QUEST_XP_REWARD,
  getDailyCritterQuest,
} from '../src/core/critterDailyQuest';
import {
  createInitialPlayerState,
  getCritterRoomAssignments,
  getCritterRoomLayoutForTheme,
  placeCritterInRoomSlot,
  toggleCritterRoomDecor,
  updateCritterRoomTheme,
} from '../src/core/economy';
import { exportPlayerStateJson, importPlayerStateJson } from '../src/core/repository';
import { BOUTIQUE_SHOP_DECOR_ITEMS } from '../src/core/roomCatalog';
import {
  applyRoomLayoutPreset,
  buyRoomDecorItem,
  deleteRoomLayoutPreset,
  MAX_ROOM_PRESETS_PER_THEME,
  saveRoomLayoutPreset,
} from '../src/core/roomShop';
import { mergePlayerStates } from '../src/core/stateMerge';
import type { PlayerState } from '../src/core/types';

describe('Wave E5 — Boutique Furniture Shop, Room Presets & Daily Critter Quest', () => {
  it('buys Boutique watercolor props with Tokens or Star Dust, prevents double-spend, blocks unowned placement, and round-trips JSON safely', () => {
    expect(BOUTIQUE_SHOP_DECOR_ITEMS).toHaveLength(12);

    const itemA = BOUTIQUE_SHOP_DECOR_ITEMS[0]; // 40 Tokens / 8 Dust
    const itemB = BOUTIQUE_SHOP_DECOR_ITEMS[1]; // 55 Tokens / 11 Dust
    let state: PlayerState = {
      ...createInitialPlayerState('Mia'),
      tokens: 100,
      starDust: 20,
    };

    // Unpurchased boutique prop CANNOT be placed directly via toggleCritterRoomDecor
    const blocked = toggleCritterRoomDecor(state, itemA.id);
    expect(blocked.critterRoom?.decorIds ?? []).not.toContain(itemA.id);

    // Purchase itemA with Tokens -> deducts tokens, unlocks, and auto-places (< 6 cap)
    const buyA = buyRoomDecorItem(state, itemA.id, 'tokens');
    expect(buyA.ok).toBe(true);
    expect(buyA.autoPlaced).toBe(true);
    expect(buyA.state.tokens).toBe(100 - itemA.shopCostTokens!);
    expect(buyA.state.unlockedRoomDecorIds).toContain(itemA.id);
    expect(buyA.state.critterRoom?.decorIds).toContain(itemA.id);
    state = buyA.state;

    // Attempting to buy itemA again rejects cleanly (no double-spend!)
    const dupBuy = buyRoomDecorItem(state, itemA.id, 'tokens');
    expect(dupBuy.ok).toBe(false);
    expect(dupBuy.reason).toBe('already-owned');
    expect(dupBuy.state.tokens).toBe(state.tokens);

    // Purchase itemB with Star Dust
    const buyB = buyRoomDecorItem(state, itemB.id, 'starDust');
    expect(buyB.ok).toBe(true);
    expect(buyB.state.starDust).toBe(20 - itemB.shopCostDust!);
    expect(buyB.state.unlockedRoomDecorIds).toContain(itemB.id);
    state = buyB.state;

    // Insufficient funds rejected cleanly
    const tooPoor = buyRoomDecorItem(
      { ...state, tokens: 1, starDust: 1 },
      BOUTIQUE_SHOP_DECOR_ITEMS[2].id,
      'tokens',
    );
    expect(tooPoor.ok).toBe(false);
    expect(tooPoor.reason).toBe('insufficient-funds');

    // JSON export/import preserves purchased boutique decors & strips tampered unowned boutique decors
    const json = exportPlayerStateJson(state);
    const restored = importPlayerStateJson(json);
    expect(restored.ok).toBe(true);
    if (!restored.ok) return;
    expect(restored.state.unlockedRoomDecorIds).toContain(itemA.id);
    expect(restored.state.unlockedRoomDecorIds).toContain(itemB.id);
    expect(restored.state.critterRoom?.decorIds).toContain(itemA.id);

    // Tampered payload tries to place unpurchased boutique item C without unlocking it
    const tamperedObj = JSON.parse(json);
    const itemC = BOUTIQUE_SHOP_DECOR_ITEMS[3];
    tamperedObj.critterRoom.decorIds = [itemA.id, itemC.id];
    tamperedObj.critterRoom.rooms['strawberry-cafe'].decorIds = [itemA.id, itemC.id];
    const sanitized = importPlayerStateJson(JSON.stringify(tamperedObj));
    expect(sanitized.ok).toBe(true);
    if (!sanitized.ok) return;
    expect(sanitized.state.critterRoom?.decorIds).toContain(itemA.id);
    expect(sanitized.state.critterRoom?.decorIds).not.toContain(itemC.id);
  });

  it('saves up to 3 Room Layout Presets per theme, enforces global 1-species-per-room uniqueness on apply, and deletes cleanly', () => {
    const bunny = 'critter-sprout-bunny';
    const bobaBear = 'twnm-boba-bear';
    let state: PlayerState = {
      ...createInitialPlayerState('Mia'),
      tokens: 300,
      roomCozyLights: true,
      vault: { [bunny]: 1, [bobaBear]: 1 },
    };

    state = placeCritterInRoomSlot(state, 0, bunny);
    state = placeCritterInRoomSlot(state, 1, bobaBear);
    state = toggleCritterRoomDecor(state, 'decor-boba-lamp');

    const s1 = saveRoomLayoutPreset(state, '  星光珍奶派對  ', 1000);
    expect(s1.ok).toBe(true);
    expect(s1.preset?.name).toBe('星光珍奶派對');
    state = s1.state;

    // Move bobaBear into another room (starlight-attic)
    state = updateCritterRoomTheme(state, 'starlight-attic');
    state = placeCritterInRoomSlot(state, 2, bobaBear);
    expect(getCritterRoomLayoutForTheme(state.critterRoom, 'starlight-attic').slots[2]).toBe(bobaBear);
    expect(getCritterRoomLayoutForTheme(state.critterRoom, 'strawberry-cafe').slots[1]).toBeNull();

    // Apply strawberry-cafe preset -> restores bobaBear to strawberry-cafe AND vacates starlight-attic (strict 1-room invariant!)
    const applied = applyRoomLayoutPreset(state, 'strawberry-cafe', s1.preset!.id);
    expect(applied.ok).toBe(true);
    state = applied.state;
    expect(state.critterRoom?.themeId).toBe('strawberry-cafe');
    expect(state.critterRoom?.slots[0]).toBe(bunny);
    expect(state.critterRoom?.slots[1]).toBe(bobaBear);
    expect(getCritterRoomLayoutForTheme(state.critterRoom, 'starlight-attic').slots[2]).toBeNull();
    expect(getCritterRoomAssignments(state.critterRoom).get(bobaBear)?.themeId).toBe('strawberry-cafe');

    // Cap at MAX_ROOM_PRESETS_PER_THEME (3)
    expect(MAX_ROOM_PRESETS_PER_THEME).toBe(3);
    const s2 = saveRoomLayoutPreset(state, '方案二', 2000);
    const s3 = saveRoomLayoutPreset(s2.state, '方案三', 3000);
    const s4 = saveRoomLayoutPreset(s3.state, '超過上限', 4000);
    expect(s2.ok).toBe(true);
    expect(s3.ok).toBe(true);
    expect(s4.ok).toBe(false);
    expect(s4.reason).toBe('limit-reached');
    state = s3.state;

    // Delete works and allows saving again
    state = deleteRoomLayoutPreset(state, 'strawberry-cafe', s2.preset!.id);
    expect(state.roomPresets?.['strawberry-cafe']).toHaveLength(2);

    // JSON roundtrip preserves roomPresets cleanly
    const restored = importPlayerStateJson(exportPlayerStateJson(state));
    expect(restored.ok).toBe(true);
    if (!restored.ok) return;
    expect(restored.state.roomPresets?.['strawberry-cafe']).toHaveLength(2);
  });

  it('tracks Daily Critter Quest deterministically, awards Star Dust + XP once per day, and merges monotonically across devices', () => {
    const bunny = 'critter-sprout-bunny';
    let state: PlayerState = {
      ...createInitialPlayerState('Mia'),
      starDust: 5,
      vault: { [bunny]: 1 },
    };
    state = placeCritterInRoomSlot(state, 0, bunny);

    // Find a dateKey that maps to 'care_buddy' so we can complete it via petCritter directly
    let careDate = '2026-12-30';
    for (let day = 1; day <= 28; day += 1) {
      const candidate = `2026-11-${String(day).padStart(2, '0')}`;
      if (getDailyCritterQuest(state, candidate).kind === 'care_buddy') {
        careDate = candidate;
        break;
      }
    }

    const before = getDailyCritterQuest(state, careDate);
    expect(before.kind).toBe('care_buddy');
    expect(before.isReady).toBe(false);
    expect(claimDailyCritterQuestReward(state, careDate).ok).toBe(false);

    // Pet buddy -> completes today's care_buddy quest!
    const petRes = petCritter(state, bunny, careDate);
    expect(petRes.ok).toBe(true);
    state = petRes.state;

    const ready = getDailyCritterQuest(state, careDate);
    expect(ready.isReady).toBe(true);
    expect(ready.progress).toBe(1);

    const claim = claimDailyCritterQuestReward(state, careDate);
    expect(claim.ok).toBe(true);
    expect(claim.dustAwarded).toBe(DAILY_CRITTER_QUEST_DUST_REWARD);
    expect(claim.xpAwarded).toBe(DAILY_CRITTER_QUEST_XP_REWARD);
    expect(claim.state.starDust).toBe(5 + DAILY_CRITTER_QUEST_DUST_REWARD);
    expect(claim.state.dailyCritterQuestClaimDate).toBe(careDate);

    // Same-day double claim blocked!
    expect(claimDailyCritterQuestReward(claim.state, careDate).ok).toBe(false);

    // Cross-device sync merges dailyCritterQuestClaimDate monotonically (cannot wipe claim by syncing older device!)
    const merged = mergePlayerStates(state, claim.state).merged;
    expect(merged.dailyCritterQuestClaimDate).toBe(careDate);
    expect(claimDailyCritterQuestReward(merged, careDate).ok).toBe(false);
  });

  it('restores Daylight mode from Sunny presets when Night Lights are ON and sanitizes/deep-clones tampered roomPresets during stateMerge', () => {
    // Regression for Bug #1: Daylight preset saved when roomCozyLights is undefined restores false after Night Lights turned ON
    const fresh = createInitialPlayerState('Mia');
    expect(fresh.roomCozyLights).toBeUndefined();
    const sunnySaved = saveRoomLayoutPreset(fresh, 'Sunny Day', 5000);
    expect(sunnySaved.ok).toBe(true);
    expect(sunnySaved.preset?.cozyLights).toBe(false);
    const nightOn: PlayerState = { ...sunnySaved.state, roomCozyLights: true };
    const restoredDay = applyRoomLayoutPreset(nightOn, 'strawberry-cafe', sunnySaved.preset!.id);
    expect(restoredDay.ok).toBe(true);
    expect(restoredDay.state.roomCozyLights).toBe(false);

    // Regression for Bug #2: mergePlayerStates sanitizes & deep-clones tampered roomPresets & unlockedRoomDecorIds
    const local = createInitialPlayerState('Mia');
    const tamperedSlots: (string | null)[] = [
      'critter-sprout-bunny',
      'critter-sprout-bunny', // duplicate!
      'twnm-jiufen-dragon', // unowned!
      null,
      null,
      null,
      null,
      null,
    ];
    const tamperedDecors = ['decor-boba-lamp', 'decor-record-player', 'decor-fake-id'];
    const incoming: PlayerState = {
      ...createInitialPlayerState('Mia'),
      unlockedRoomDecorIds: ['decor-fake-unlock'],
      roomPresets: {
        'strawberry-cafe': [
          {
            id: 'preset-tampered',
            name: 'Tampered',
            slots: tamperedSlots,
            decorIds: tamperedDecors,
            cozyLights: true,
            savedAt: 9000,
          },
        ],
      },
    };
    const merged = mergePlayerStates(local, incoming).merged;
    expect(merged.unlockedRoomDecorIds).toBeUndefined();
    const p = merged.roomPresets?.['strawberry-cafe']?.[0];
    expect(p).toBeDefined();
    expect(p?.slots[0]).toBe('critter-sprout-bunny');
    expect(p?.slots[1]).toBeNull(); // duplicate stripped!
    expect(p?.slots[2]).toBeNull(); // unowned stripped!
    expect(p?.decorIds).toEqual(['decor-boba-lamp']); // locked boutique & fake stripped!
    expect(p?.slots).not.toBe(tamperedSlots); // deep-cloned!
    expect(p?.decorIds).not.toBe(tamperedDecors); // deep-cloned!

    // Additional merge invariants: cap >3 presets per room, union legitimate Boutique unlocks, strip bogus IDs, and isolate post-merge mutations
    const localWithUnlock: PlayerState = {
      ...createInitialPlayerState('Mia'),
      unlockedRoomDecorIds: ['decor-paper-umbrella-lamp'],
    };
    const fivePresets = Array.from({ length: 5 }, (_, idx) => ({
      id: `preset-${idx + 1}`,
      name: `Layout ${idx + 1}`,
      slots: ['critter-sprout-bunny', null, null, null, null, null, null, null] as (string | null)[],
      decorIds: ['decor-boba-lamp', 'decor-paper-umbrella-lamp'],
      cozyLights: idx % 2 === 0,
      savedAt: 1000 + idx * 100,
    }));
    const remoteWithMany: PlayerState = {
      ...createInitialPlayerState('Mia'),
      unlockedRoomDecorIds: ['decor-coral-jelly-lamp', 'decor-hacked-999'],
      roomPresets: { 'strawberry-cafe': fivePresets },
    };
    const mergedCap = mergePlayerStates(localWithUnlock, remoteWithMany).merged;
    expect(mergedCap.unlockedRoomDecorIds).toEqual(
      expect.arrayContaining(['decor-paper-umbrella-lamp', 'decor-coral-jelly-lamp']),
    );
    expect(mergedCap.unlockedRoomDecorIds).not.toContain('decor-hacked-999');
    const keptPresets = mergedCap.roomPresets?.['strawberry-cafe'] ?? [];
    expect(keptPresets).toHaveLength(MAX_ROOM_PRESETS_PER_THEME);
    expect(keptPresets.map((pr) => pr.id)).toEqual(['preset-5', 'preset-4', 'preset-3']);
    // Mutating remote arrays after merge must never leak into merged state
    fivePresets[4].slots[0] = null;
    fivePresets[4].decorIds.push('decor-mutated');
    expect(keptPresets.every((pr) => pr.slots[0] === 'critter-sprout-bunny')).toBe(true);
    expect(keptPresets.every((pr) => !pr.decorIds.includes('decor-mutated'))).toBe(true);
  });
});
