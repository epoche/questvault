import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS, evaluateAchievements } from '../src/core/achievements';
import { getWeakSpotRadar } from '../src/core/analytics';
import { generateArcadeQuestion } from '../src/core/arcadeQuestions';
import {
  BOSS_PLAYER_MAX_HEARTS,
  BOSS_ROSTER,
  calculateBossAttackDamage,
  calculateBossVictoryTokens,
  getSquadPowerBonus,
} from '../src/core/bossBattleEngine';
import {
  CAFE_MAX_RESTOCK_QUESTIONS,
  calculateCafeRawTokens,
  createInitialCafeState,
  restockFromAnswer,
  serveCustomerAtSeat,
} from '../src/core/cafeEngine';
import {
  feedCritterTreat,
  getCritterFriendshipBattleBonus,
  getDailyRoomStatus,
  petCritter,
  recordCritterPopQuizResult,
  ROOM_DAILY_QUIZ_XP_CAP,
  ROOM_DAILY_TOKEN_CAP,
  ROOM_LV5_STAR_DUST_GIFT,
  setRoomCozyLights,
} from '../src/core/critterCare';
import {
  claimPackCompletionReward,
  createInitialPlayerState,
  CUSTOM_AND_WEEKLY_DAILY_FULL_RUNS,
  getMeltStarDustValue,
  getPackCompletionReward,
  getQuestRewardPolicy,
  isTargetRarityFullyOwned,
  meltDuplicateForStarDust,
  openMysteryPack,
  openMysteryPackMulti,
  PACK_EPIC_PITY_THRESHOLD,
  PACK_LEGENDARY_PITY_THRESHOLD,
  PACK_MULTI_OPEN_COUNT,
  recordDailyQuestClaim,
} from '../src/core/economy';
import {
  calculateFishingRawTokens,
  createInitialFishingState,
  evaluateReelTimingZone,
  mergeCaughtFishIds,
  resolveFishingCast,
  STAR_SEA_SPECIES,
} from '../src/core/fishingEngine';
import { pickFocusRecommendation } from '../src/core/focusPlanner';
import { recordWordOutcome } from '../src/core/mastery';
import { COLLECTIBLES, getCollectiblesByPack, getPackById, MYSTERY_PACKS } from '../src/core/packs';
import { exportPlayerStateJson, importPlayerStateJson } from '../src/core/repository';
import { buildCompactSyncState, decodeSyncCode, encodeSyncCode } from '../src/core/syncCode';
import {
  getTowerPower,
  getTowerTrait,
  resolveTowerWave,
  TOWER_MAX_CHARGES_PER_WAVE,
} from '../src/core/towerDefenseEngine';
import type { PlayerState } from '../src/core/types';
import { ALL_LOGIC_MODULES } from '../src/subjects/logic/logicTypes';
import { CLOCK_MEASURE_UNITS } from '../src/subjects/math/clockMeasureEngine';

describe('Wave 3 — Pack Pity, 5-Pack Multi-Open, Completion Rewards & Economy Fairness', () => {
  it('enforces Soft Pity (Epic+ at 15, Legendary+ at 35) and resets pity on high-rarity pull', () => {
    const player: PlayerState = {
      ...createInitialPlayerState('Chloe'),
      tokens: 500,
      packPityCounter: PACK_EPIC_PITY_THRESHOLD,
    };
    const epicGuarantee = openMysteryPack(player, 'critter', () => 0.0);
    expect(epicGuarantee.ok).toBe(true);
    if (!epicGuarantee.ok) return;
    expect(['epic', 'legendary', 'chroma']).toContain(epicGuarantee.collectible.rarity);
    expect(epicGuarantee.pityTriggered).toBe(true);
    expect(epicGuarantee.state.packPityCounter).toBe(0);

    const legPlayer: PlayerState = {
      ...createInitialPlayerState('Chloe'),
      tokens: 500,
      packPityCounter: PACK_LEGENDARY_PITY_THRESHOLD,
    };
    const legGuarantee = openMysteryPack(legPlayer, 'critter', () => 0.0);
    expect(legGuarantee.ok).toBe(true);
    if (!legGuarantee.ok) return;
    expect(['legendary', 'chroma']).toContain(legGuarantee.collectible.rarity);
    expect(legGuarantee.pityTriggered).toBe(true);
    expect(legGuarantee.state.packPityCounter).toBe(0);
  });

  it('supports 5-Pack Multi-Open atomically and rejects insufficient tokens', () => {
    const pack = getPackById('critter')!;
    const broke = { ...createInitialPlayerState('Chloe'), tokens: pack.cost * 4 };
    expect(openMysteryPackMulti(broke, 'critter', PACK_MULTI_OPEN_COUNT)).toEqual({
      ok: false,
      reason: 'insufficient_tokens',
    });

    const rich = { ...createInitialPlayerState('Chloe'), tokens: pack.cost * 6 };
    const res = openMysteryPackMulti(rich, 'critter', PACK_MULTI_OPEN_COUNT, () => 0.25);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.pulls).toHaveLength(5);
    expect(res.state.tokens).toBe(pack.cost);
  });

  it('awards one-time Pack Completion bonus (+Tokens +Star Dust) and prevents double-claim', () => {
    const pack = MYSTERY_PACKS.find((p) => p.cost === 25)!;
    const items = getCollectiblesByPack(pack.id);
    const incomplete = createInitialPlayerState('Chloe');
    expect(claimPackCompletionReward(incomplete, pack.id)).toEqual({
      ok: false,
      reason: 'incomplete',
    });

    const fullVault: Record<string, number> = { ...incomplete.vault };
    for (const item of items) fullVault[item.id] = 1;
    const ready = { ...incomplete, vault: fullVault };
    const expected = getPackCompletionReward(pack.id);
    expect(expected).toEqual({ tokens: 40, starDust: 20 });

    const claimed = claimPackCompletionReward(ready, pack.id);
    expect(claimed.ok).toBe(true);
    if (!claimed.ok) return;
    expect(claimed.tokensAwarded).toBe(40);
    expect(claimed.starDustAwarded).toBe(20);
    expect(claimed.state.tokens).toBe(ready.tokens + 40);
    expect(claimed.state.starDust).toBe(20);

    expect(claimPackCompletionReward(claimed.state, pack.id)).toEqual({
      ok: false,
      reason: 'already_claimed',
    });
  });

  it('scales Mini Pack Rare+ Star Dust proportionally to close dust arbitrage while keeping Standard packs exact', () => {
    const miniPack = MYSTERY_PACKS.find((p) => p.cost < 25)!;
    const miniChroma = getCollectiblesByPack(miniPack.id).find((c) => c.rarity === 'chroma')!;
    const stdPack = MYSTERY_PACKS.find((p) => p.cost === 25)!;
    const stdChroma = getCollectiblesByPack(stdPack.id).find((c) => c.rarity === 'chroma')!;

    expect(getMeltStarDustValue(miniChroma)).toBe(48);
    expect(getMeltStarDustValue(stdChroma)).toBe(60);

    const state = {
      ...createInitialPlayerState('Chloe'),
      vault: { [miniChroma.id]: 2, [stdChroma.id]: 2 },
      starDust: 0,
    };
    const mMini = meltDuplicateForStarDust(state, miniChroma.id);
    expect(mMini.ok && mMini.dustGained).toBe(48);
    const mStd = meltDuplicateForStarDust(state, stdChroma.id);
    expect(mStd.ok && mStd.dustGained).toBe(60);
  });

  it('detects 100% owned target rarity before 5->1 Fusion and caps Custom/Weekly quests at 2 full runs/day', () => {
    let player = createInitialPlayerState('Chloe');
    expect(isTargetRarityFullyOwned(player, 'common')).toBe(false);

    const allUncommons = COLLECTIBLES.filter((c) => c.rarity === 'uncommon');
    const vaultWithAllUncommon = { ...player.vault };
    for (const c of allUncommons) vaultWithAllUncommon[c.id] = 1;
    expect(isTargetRarityFullyOwned({ ...player, vault: vaultWithAllUncommon }, 'common')).toBe(true);

    const today = '2026-12-27';
    for (let i = 0; i < CUSTOM_AND_WEEKLY_DAILY_FULL_RUNS; i += 1) {
      const policy = getQuestRewardPolicy(player, {
        questSetId: 'custom-en-school',
        kind: 'static',
        subjectId: 'english',
        todayKey: today,
      });
      expect(policy.multiplier).toBe(1);
      player = recordDailyQuestClaim(player, 'custom-en-school', today);
    }
    const thirdRun = getQuestRewardPolicy(player, {
      questSetId: 'custom-en-school',
      kind: 'static',
      subjectId: 'english',
      todayKey: today,
    });
    expect(thirdRun.multiplier).toBe(0);
    expect(thirdRun.tier).toBe('practice-0');
  });
});

describe('Wave 3 — 5 Arcades Depth, Anti-Spoiler Dedup/SRS & Friendship Synergy', () => {
  it('Boss Battle balances HP, friendship squad bonus, and defeat partial payout', () => {
    expect(BOSS_PLAYER_MAX_HEARTS).toBe(4);
    expect(BOSS_ROSTER[0].maxHp).toBeGreaterThanOrEqual(220);

    const baseHit = calculateBossAttackDamage(1, 0, 0);
    const buffedHit = calculateBossAttackDamage(1, 0, 12);
    expect(baseHit.damage).toBe(24);
    expect(buffedHit.damage).toBeGreaterThan(baseHit.damage);

    const bonus = getSquadPowerBonus(
      ['critter-sprout-bunny'],
      { 'critter-sprout-bunny': 1 },
      { 'critter-sprout-bunny': { xp: 35 } },
    );
    expect(bonus.friendshipBonus).toBe(5);
    expect(bonus.totalExtraBonus).toBeGreaterThanOrEqual(5);

    expect(calculateBossVictoryTokens(BOSS_ROSTER[0], 4, 8, false)).toBeLessThan(
      calculateBossVictoryTokens(BOSS_ROSTER[0], 8, 8, true),
    );
    expect(calculateBossVictoryTokens(BOSS_ROSTER[0], 0, 4, false)).toBe(0);
  });

  it('Tower Defense supports 4-charge cap constant, trait synergies, and Lv.5 friendship multiplier', () => {
    expect(TOWER_MAX_CHARGES_PER_WAVE).toBe(4);
    const sampleId = COLLECTIBLES[0].id;
    const trait = getTowerTrait(sampleId);
    expect(['splash', 'slow', 'power']).toContain(trait.id);

    const slot = { slotIndex: 0, collectibleId: sampleId, level: 2 as const };
    const basePwr = getTowerPower(slot);
    const lv5Pwr = getTowerPower(slot, {}, { [sampleId]: { xp: 35 } });
    expect(lv5Pwr).toBeGreaterThan(basePwr);

    const waveRes = resolveTowerWave([slot], 0, {}, { [sampleId]: { xp: 35 } });
    expect(waveRes.effectivePower).toBeGreaterThanOrEqual(waveRes.totalPower);
    expect(waveRes.activeTraits.length).toBeGreaterThanOrEqual(1);
  });

  it('Fishing Timing Reel zones, 14-species Aquarium merge, and accuracy-anchored Tokens work cleanly', () => {
    expect(evaluateReelTimingZone(50)).toBe('perfect');
    expect(evaluateReelTimingZone(25)).toBe('nice');
    expect(evaluateReelTimingZone(5)).toBe('standard');

    const init = createInitialFishingState();
    const castPerf = resolveFishingCast(init, true, {}, {}, [], () => 0.5, 'perfect');
    const castStd = resolveFishingCast(init, true, {}, {}, [], () => 0.5, 'standard');
    expect(castPerf.catchRecord!.lbs).toBeGreaterThan(castStd.catchRecord!.lbs);
    expect(castPerf.catchRecord!.reelQuality).toBe('perfect');

    const { merged, newlyDiscovered } = mergeCaughtFishIds(
      ['star-clownfish'],
      ['star-clownfish', 'celestial-whale', 'invalid-fish-id'],
    );
    expect(merged).toEqual(['star-clownfish', 'celestial-whale']);
    expect(newlyDiscovered).toEqual(['celestial-whale']);
    expect(STAR_SEA_SPECIES).toHaveLength(14);

    const tenCorrectLowWeight = {
      ...init,
      correctAnswers: 10,
      attemptsCount: 10,
      bestStreak: 5,
      totalLbs: 100,
    };
    const tokens = calculateFishingRawTokens(tenCorrectLowWeight);
    expect(tokens).toBeGreaterThanOrEqual(36);
    expect(tokens).toBeLessThanOrEqual(45);
    expect(calculateFishingRawTokens(init)).toBe(0);
  });

  it('Boba Cafe enforces 20-question cap metadata, 3->3 / 5->4 restock progression, and $/VIP Token bonuses', () => {
    expect(CAFE_MAX_RESTOCK_QUESTIONS).toBe(20);
    const cafe = createInitialCafeState({ 'critter-sprout-bunny': 1 }, {}, ['critter-sprout-bunny']);
    const r1 = restockFromAnswer(cafe, true, () => 0.1);
    expect(r1.restockedItems).toHaveLength(2);
    expect(r1.state.restockQuestionsUsed).toBe(1);

    const s2 = { ...r1.state, streak: 2 };
    expect(restockFromAnswer(s2, true, () => 0.1).restockedItems).toHaveLength(3);
    const s4 = { ...r1.state, streak: 4 };
    expect(restockFromAnswer(s4, true, () => 0.1).restockedItems).toHaveLength(4);

    const beforePatience = cafe.customers[0].patience;
    const wrong = restockFromAnswer(cafe, false);
    expect(wrong.state.customers[0].patience).toBe(Math.max(3, beforePatience - 2));

    const served = serveCustomerAtSeat(r1.state, 0, { 'critter-sprout-bunny': 1 }, {}, ['critter-sprout-bunny']);
    expect(served.ok).toBe(true);
    const lowCoins = calculateCafeRawTokens({ ...r1.state, correctAnswers: 5, attemptsCount: 5, totalEarnedCoins: 0, vipServedCount: 0 });
    const highCoinsVip = calculateCafeRawTokens({ ...r1.state, correctAnswers: 5, attemptsCount: 5, totalEarnedCoins: 360, vipServedCount: 3 });
    expect(highCoinsVip).toBeGreaterThan(lowCoins);
  });

  it('Arcade questions deduplicate in-session, inject SRS tricky words, and hide Chinese English spoilers in englishPeek', () => {
    const seen = new Set<string>();
    let uniqueCount = 0;
    for (let i = 1; i <= 15; i += 1) {
      const q = generateArcadeQuestion('english', 2, i, Math.random, { seenKeys: seen });
      if (q.dedupKey && !seen.has(q.dedupKey)) {
        seen.add(q.dedupKey);
        uniqueCount += 1;
      }
    }
    expect(uniqueCount).toBe(15);

    let hasPeek = false;
    for (let i = 1; i <= 12; i += 1) {
      const q = generateArcadeQuestion('chinese', 2, i, () => 0.2);
      if (q.englishPeek) {
        hasPeek = true;
        expect(q.subHint ?? '').not.toContain(q.englishPeek);
      }
    }
    expect(hasPeek).toBe(true);

    let mastery = {};
    mastery = recordWordOutcome(mastery, {
      word: 'explore',
      subjectId: 'english',
      tier: 1,
      outcome: 'missed',
      nowIso: '2026-12-01T00:00:00.000Z',
    });
    const srsQ = generateArcadeQuestion('english', 2, 1, () => 0.1, {
      wordMastery: mastery,
      nowIso: '2026-12-27T00:00:00.000Z',
    });
    expect(srsQ.isSrsBoosted).toBe(true);
  });
});

describe('Wave 3 — Critter Room Lv.5 Rewards, Focus Planner, Sync Compact Mode & v1/v2 Round-Trip', () => {
  it('awards one-time +15 Star Dust on Lv.5, enforces daily Quiz XP cap (12), unlocks 2 new achievements, and persists cozy lights', () => {
    const today = '2026-12-27';
    const buddyId = 'critter-sprout-bunny';
    let player: PlayerState = {
      ...createInitialPlayerState('Chloe'),
      critterFriendship: { [buddyId]: { xp: 34 } },
      caughtFishIds: STAR_SEA_SPECIES.slice(0, 7).map((s) => s.id),
    };

    const leveled = petCritter(player, buddyId, today);
    expect(leveled.ok).toBe(true);
    expect(leveled.newLevel).toBe(5);
    expect(leveled.starDustAwarded).toBe(ROOM_LV5_STAR_DUST_GIFT);
    expect(leveled.levelUpBonusTokens).toBe(5);
    player = leveled.state;
    expect(player.starDust).toBe(15);
    expect(player.claimedLv5BonusIds).toContain(buddyId);

    const fed = feedCritterTreat(player, buddyId, 'boba', today);
    expect(fed.starDustAwarded).toBe(0);
    player = fed.state;

    expect(getCritterFriendshipBattleBonus(buddyId, player.critterFriendship)).toEqual({
      level: 5,
      bossAtkBonus: 5,
      towerMultiplier: 1.15,
    });

    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(44);
    const statuses = evaluateAchievements(player);
    expect(statuses.find((s) => s.def.id === 'ach-room-lv5-1')?.unlocked).toBe(true);
    expect(statuses.find((s) => s.def.id === 'ach-aquarium-7')?.unlocked).toBe(true);

    player = setRoomCozyLights(player, true);
    expect(player.roomCozyLights).toBe(true);

    for (let i = 0; i < 8; i += 1) {
      const qr = recordCritterPopQuizResult(player, buddyId, true, today);
      expect(qr.xpGained).toBe(i < 6 ? 2 : 0);
      player = qr.state;
    }
    const status = getDailyRoomStatus(player, today);
    expect(status.quizXpEarnedToday).toBe(ROOM_DAILY_QUIZ_XP_CAP);
    expect(status.tokensEarnedToday).toBe(ROOM_DAILY_TOKEN_CAP);
  });

  it('prevents Focus Planner priority shadowing and deep-links logic-lab moduleId', () => {
    const explorePlayer: PlayerState = {
      ...createInitialPlayerState('Chloe'),
      weeklyFocusTracks: ['clock-measure', 'explore-tw'],
    };

    const zhRec = pickFocusRecommendation(explorePlayer, 'chinese');
    expect(zhRec?.trackId).toBe('explore-tw');
    expect(zhRec?.action.kind).toBe('explore-lab');

    const mathAltPlayer: PlayerState = {
      ...createInitialPlayerState('Chloe'),
      weeklyFocusTracks: ['clock-measure', 'logic-spatial'],
      runHistory: [
        {
          id: 'r1',
          subjectId: 'math',
          questSetId: CLOCK_MEASURE_UNITS[0].id,
          questSetTitle: 'Clock',
          tokensEarned: 20,
          maxCombo: 5,
          accuracyPct: 100,
          completedAt: '2026-12-27T09:00:00.000Z',
        },
      ],
    };

    const mathRec = pickFocusRecommendation(mathAltPlayer, 'math');
    expect(mathRec?.trackId).toBe('logic-spatial');
    expect(mathRec?.action.kind).toBe('logic-lab');
    if (mathRec?.action.kind === 'logic-lab') {
      expect(mathRec.action.moduleId).toBeTruthy();
    }
  });

  it('round-trips all 6 new Wave 3 fields through JSON & compact QV1 sync codes and sanitizes tampered payloads', async () => {
    let player: PlayerState = createInitialPlayerState('Chloe');
    player = {
      ...player,
      packPityCounter: 12,
      claimedPackCompletionIds: ['critter'],
      caughtFishIds: ['star-clownfish', 'celestial-whale'],
      roomCozyLights: true,
      claimedLv5BonusIds: ['critter-sprout-bunny'],
      roomDailyActivity: {
        dateKey: '2026-12-27',
        treatsUsed: 2,
        tokensEarned: 15,
        quizzesCorrect: 3,
        quizXpEarned: 6,
      },
      wordMastery: recordWordOutcome({}, {
        word: 'explore:sci-g4-circuits:q1',
        subjectId: 'chinese',
        tier: 3,
        outcome: 'missed',
      }),
    };

    const radar = getWeakSpotRadar(player.wordMastery, 'chinese');
    expect(radar).toHaveLength(1);
    expect(radar[0].word.startsWith('explore:')).toBe(false);

    const json = exportPlayerStateJson(player);
    const restored = importPlayerStateJson(json);
    expect(restored.ok).toBe(true);
    if (!restored.ok) return;
    expect(restored.state.packPityCounter).toBe(12);
    expect(restored.state.claimedPackCompletionIds).toEqual(['critter']);
    expect(restored.state.caughtFishIds).toEqual(['star-clownfish', 'celestial-whale']);
    expect(restored.state.roomCozyLights).toBe(true);
    expect(restored.state.claimedLv5BonusIds).toEqual(['critter-sprout-bunny']);
    expect(restored.state.roomDailyActivity?.quizXpEarned).toBe(6);

    const compactPreview = buildCompactSyncState(player);
    expect(compactPreview.runHistory.length).toBeLessThanOrEqual(40);
    const compactCode = await encodeSyncCode(player, { compact: true });
    const decoded = await decodeSyncCode(compactCode);
    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.state.caughtFishIds).toEqual(['star-clownfish', 'celestial-whale']);
      expect(decoded.state.roomCozyLights).toBe(true);
    }

    // Tampered payload sanitization via importPlayerStateJson
    const tampered = importPlayerStateJson(
      JSON.stringify({
        ...player,
        packPityCounter: 9999,
        claimedPackCompletionIds: ['critter', 'fake-pack-xyz'],
        caughtFishIds: ['star-clownfish', 'fake-shark-999'],
        claimedLv5BonusIds: ['critter-sprout-bunny', 'unowned-fake-id'],
        roomCozyLights: 'yes',
        roomDailyActivity: {
          dateKey: '2026-12-27',
          treatsUsed: 99,
          tokensEarned: 999,
          quizzesCorrect: 10,
          quizXpEarned: 999,
        },
      }),
    );
    expect(tampered.ok).toBe(true);
    if (!tampered.ok) return;
    expect(tampered.state.packPityCounter).toBe(99);
    expect(tampered.state.claimedPackCompletionIds).toEqual(['critter']);
    expect(tampered.state.caughtFishIds).toEqual(['star-clownfish']);
    expect(tampered.state.claimedLv5BonusIds).toEqual(['critter-sprout-bunny']);
    expect(tampered.state.roomCozyLights).toBeUndefined();
    expect(tampered.state.roomDailyActivity?.quizXpEarned).toBe(ROOM_DAILY_QUIZ_XP_CAP);
  });

  it('reaches 35-pull Legendary+ pity organically across Epic pulls, aggregates Explore radar units, rotates logic-* history, and caps Cafe restock in engine', () => {
    // 1. Independent packLegendaryPityCounter survives Epic pulls at 15 & 30 and guarantees Legendary+ on pull 36
    let pityState: PlayerState = {
      ...createInitialPlayerState('Chloe'),
      tokens: 2000,
    };
    let sawEpic = false;
    for (let i = 0; i < 35; i += 1) {
      const pull = openMysteryPack(pityState, 'critter', () => 0.0);
      expect(pull.ok).toBe(true);
      if (!pull.ok) return;
      if (pull.collectible.rarity === 'epic') sawEpic = true;
      pityState = pull.state;
    }
    expect(sawEpic).toBe(true);
    expect(pityState.packLegendaryPityCounter).toBe(PACK_LEGENDARY_PITY_THRESHOLD);
    const pull36 = openMysteryPack(pityState, 'critter', () => 0.0);
    expect(pull36.ok).toBe(true);
    if (pull36.ok) {
      expect(['legendary', 'chroma']).toContain(pull36.collectible.rarity);
      expect(pull36.pityTriggered).toBe(true);
      expect(pull36.state.packLegendaryPityCounter).toBe(0);
    }

    // 2. getWeakSpotRadar aggregates multiple mistakes in the same Explore unit into 1 unique row
    let wm = recordWordOutcome({}, {
      word: 'explore:sci-g4-circuits:q1',
      subjectId: 'chinese',
      tier: 3,
      outcome: 'missed',
    });
    wm = recordWordOutcome(wm, {
      word: 'explore:sci-g4-circuits:q2',
      subjectId: 'chinese',
      tier: 3,
      outcome: 'missed',
    });
    const radar = getWeakSpotRadar(wm, 'chinese');
    expect(radar).toHaveLength(1);
    expect(radar[0].missed).toBe(2);
    expect(radar[0].seen).toBe(2);

    // 3. Focus Planner rotates completed Logic Lab modules using logic-* runHistory IDs
    const allDoneLogic: PlayerState = {
      ...createInitialPlayerState('Chloe'),
      weeklyFocusTracks: ['logic-spatial'],
      completedLogicModuleIds: ALL_LOGIC_MODULES.map((m) => m.id),
      runHistory: [
        {
          id: 'l1',
          subjectId: 'math',
          questSetId: `logic-${ALL_LOGIC_MODULES[0].id}`,
          questSetTitle: 'Logic 0',
          tokensEarned: 20,
          maxCombo: 5,
          accuracyPct: 100,
          completedAt: '2026-12-27T10:00:00.000Z',
        },
      ],
    };
    const nextLogic = pickFocusRecommendation(allDoneLogic, 'math');
    expect(nextLogic?.action.kind).toBe('logic-lab');
    if (nextLogic?.action.kind === 'logic-lab') {
      expect(nextLogic.action.moduleId).not.toBe(ALL_LOGIC_MODULES[0].id);
    }

    // 4. Cafe engine enforces CAFE_MAX_RESTOCK_QUESTIONS (20) hard cap directly
    let cafeState = createInitialCafeState(pityState.vault, {}, [], pityState.equippedCollectibleId);
    for (let i = 0; i < CAFE_MAX_RESTOCK_QUESTIONS; i += 1) {
      cafeState = restockFromAnswer(cafeState, true, () => 0.1).state;
    }
    expect(cafeState.restockQuestionsUsed).toBe(CAFE_MAX_RESTOCK_QUESTIONS);
    const blocked = restockFromAnswer(cafeState, true, () => 0.1);
    expect(blocked.restockedItems).toEqual([]);
    expect(blocked.state.restockQuestionsUsed).toBe(CAFE_MAX_RESTOCK_QUESTIONS);
    expect(blocked.state.correctAnswers).toBe(cafeState.correctAnswers);
  });
});

