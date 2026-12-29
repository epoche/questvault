import { getCollectibleById } from './packs';
import type { CritterFriendshipRecord, PlayerState, RoomDailyActivity } from './types';

export const DAILY_FREE_TREATS = 3;
export const ROOM_DAILY_TOKEN_CAP = 25;
export const ROOM_QUIZ_REWARD_TOKENS = 5;
export const ROOM_LEVELUP_BONUS_TOKENS = 5;
export const ROOM_DAILY_QUIZ_XP_CAP = 12;
export const ROOM_LV5_STAR_DUST_GIFT = 15;

export interface RoomTreatItem {
  id: 'boba' | 'daifuku' | 'cookie';
  emoji: string;
  name: string;
  zhName: string;
  xp: number;
}

export const ROOM_TREATS: readonly RoomTreatItem[] = [
  { id: 'boba', emoji: '🧋', name: 'Boba Tea', zhName: '珍珠奶茶', xp: 3 },
  { id: 'daifuku', emoji: '🍓', name: 'Strawberry Daifuku', zhName: '草莓大福', xp: 3 },
  { id: 'cookie', emoji: '⭐', name: 'Starlight Cookie', zhName: '星光餅乾', xp: 3 },
] as const;

/** Exclusive golden-crown cheer lines unlocked when a buddy reaches Lv.5 Max Friendship */
export const LV5_EXCLUSIVE_CHEER_LINES: readonly string[] = [
  '👑 Best friends forever! My Lv.5 golden crown powers up your Boss & Tower squads!',
  '✨ Max Friendship! You and I are unstoppable — let’s crush a Quest together!',
  '💖 Lv.5 Soulmate Buddy! Thanks for taking such amazing care of our cozy room!',
  '🌟 Golden Crown Power! Bring me to Boss Battle (+5 ATK) or Tower Defense (+15% PWR)!',
];

/** Friendship level XP thresholds for Lv.1 .. Lv.5 */
export const FRIENDSHIP_THRESHOLDS = [0, 5, 12, 22, 35] as const;

export function getFriendshipLevel(xp: number): 1 | 2 | 3 | 4 | 5 {
  const safeXp = Number.isFinite(xp) ? Math.max(0, Math.floor(xp)) : 0;
  if (safeXp >= FRIENDSHIP_THRESHOLDS[4]) return 5;
  if (safeXp >= FRIENDSHIP_THRESHOLDS[3]) return 4;
  if (safeXp >= FRIENDSHIP_THRESHOLDS[2]) return 3;
  if (safeXp >= FRIENDSHIP_THRESHOLDS[1]) return 2;
  return 1;
}

/**
 * Computes arcade battle bonuses from Critter Room friendship:
 * - Boss Battle ATK bonus: Lv.1-2 => +0, Lv.3-4 => +2, Lv.5 => +5
 * - Tower Defense power multiplier: Lv.1-2 => 1.0, Lv.3-4 => 1.08, Lv.5 => 1.15
 */
export function getCritterFriendshipBattleBonus(
  collectibleId: string,
  friendshipMap?: Record<string, CritterFriendshipRecord>,
): { level: 1 | 2 | 3 | 4 | 5; bossAtkBonus: number; towerMultiplier: number } {
  const xp = friendshipMap?.[collectibleId]?.xp ?? 0;
  const level = getFriendshipLevel(xp);
  if (level >= 5) return { level, bossAtkBonus: 5, towerMultiplier: 1.15 };
  if (level >= 3) return { level, bossAtkBonus: 2, towerMultiplier: 1.08 };
  return { level, bossAtkBonus: 0, towerMultiplier: 1 };
}

export function getFriendshipProgress(xp: number): {
  level: 1 | 2 | 3 | 4 | 5;
  xp: number;
  floorXp: number;
  nextThreshold: number | null;
  pct: number;
  isMax: boolean;
} {
  const safeXp = Number.isFinite(xp) ? Math.max(0, Math.floor(xp)) : 0;
  const level = getFriendshipLevel(safeXp);
  const floorXp = FRIENDSHIP_THRESHOLDS[level - 1];
  if (level === 5) {
    return { level: 5, xp: safeXp, floorXp, nextThreshold: null, pct: 100, isMax: true };
  }
  const nextThreshold: number = FRIENDSHIP_THRESHOLDS[level];
  const pct = Math.min(100, Math.round(((safeXp - floorXp) / Math.max(1, nextThreshold - floorXp)) * 100));
  return { level, xp: safeXp, floorXp, nextThreshold, pct, isMax: false };
}

export function getNormalizedRoomDailyActivity(
  player: PlayerState,
  todayKey: string,
): RoomDailyActivity {
  const existing = player.roomDailyActivity;
  if (!existing || existing.dateKey !== todayKey) {
    return {
      dateKey: todayKey,
      treatsUsed: 0,
      tokensEarned: 0,
      quizzesCorrect: 0,
      quizXpEarned: 0,
    };
  }
  return {
    dateKey: todayKey,
    treatsUsed: Math.max(0, Math.min(DAILY_FREE_TREATS, Math.floor(existing.treatsUsed || 0))),
    tokensEarned: Math.max(0, Math.min(ROOM_DAILY_TOKEN_CAP, Math.floor(existing.tokensEarned || 0))),
    quizzesCorrect: Math.max(0, Math.floor(existing.quizzesCorrect || 0)),
    quizXpEarned: Math.max(
      0,
      Math.min(ROOM_DAILY_QUIZ_XP_CAP, Math.floor(existing.quizXpEarned || 0)),
    ),
  };
}

export function getDailyRoomStatus(player: PlayerState, todayKey: string) {
  const daily = getNormalizedRoomDailyActivity(player, todayKey);
  const quizXpUsed = daily.quizXpEarned ?? 0;
  return {
    treatsUsed: daily.treatsUsed,
    treatsRemaining: Math.max(0, DAILY_FREE_TREATS - daily.treatsUsed),
    treatsTotal: DAILY_FREE_TREATS,
    tokensEarnedToday: daily.tokensEarned,
    remainingTokenCap: Math.max(0, ROOM_DAILY_TOKEN_CAP - daily.tokensEarned),
    dailyTokenCap: ROOM_DAILY_TOKEN_CAP,
    quizzesCorrectToday: daily.quizzesCorrect,
    quizXpEarnedToday: quizXpUsed,
    quizXpCap: ROOM_DAILY_QUIZ_XP_CAP,
    remainingQuizXpCap: Math.max(0, ROOM_DAILY_QUIZ_XP_CAP - quizXpUsed),
  };
}

export function countBestFriendCritters(player: PlayerState, minLevel: 2 | 3 | 4 | 5 = 3): number {
  const map = player.critterFriendship ?? {};
  let count = 0;
  for (const [id, rec] of Object.entries(map)) {
    if ((player.vault[id] ?? 0) > 0 && rec && getFriendshipLevel(rec.xp) >= minLevel) {
      count += 1;
    }
  }
  return count;
}

export function setRoomCozyLights(player: PlayerState, enabled: boolean): PlayerState {
  if (Boolean(player.roomCozyLights) === Boolean(enabled)) return player;
  return {
    ...player,
    roomCozyLights: Boolean(enabled),
  };
}

function applyRoomQuizTokensWithCap(
  daily: RoomDailyActivity,
  rawTokens: number,
): { awarded: number; nextDaily: RoomDailyActivity } {
  const safeRaw = Number.isFinite(rawTokens) ? Math.max(0, Math.floor(rawTokens)) : 0;
  const remaining = Math.max(0, ROOM_DAILY_TOKEN_CAP - daily.tokensEarned);
  const awarded = Math.min(safeRaw, remaining);
  return {
    awarded,
    nextDaily: {
      ...daily,
      tokensEarned: daily.tokensEarned + awarded,
    },
  };
}

function computeLv5StarDustBonus(
  player: PlayerState,
  collectibleId: string,
  newLevel: 1 | 2 | 3 | 4 | 5,
): { starDustAwarded: number; nextClaimedLv5Ids: string[] | undefined } {
  const prevClaimed = player.claimedLv5BonusIds ?? [];
  if (newLevel >= 5 && !prevClaimed.includes(collectibleId)) {
    return {
      starDustAwarded: ROOM_LV5_STAR_DUST_GIFT,
      nextClaimedLv5Ids: [...prevClaimed, collectibleId],
    };
  }
  return {
    starDustAwarded: 0,
    nextClaimedLv5Ids: prevClaimed.length > 0 ? prevClaimed : undefined,
  };
}

export function getCritterFavoriteTreatId(collectibleId: string): RoomTreatItem['id'] {
  let hash = 0;
  for (let i = 0; i < collectibleId.length; i += 1) {
    hash = (hash * 31 + collectibleId.charCodeAt(i)) >>> 0;
  }
  return ROOM_TREATS[hash % ROOM_TREATS.length].id;
}

export interface CritterCareResult {
  state: PlayerState;
  ok: boolean;
  xpGained: number;
  leveledUp: boolean;
  newLevel: 1 | 2 | 3 | 4 | 5;
  tokensAwarded: number;
  /** Separate level-up milestone tokens (never cannibalized by the daily 25-Token quiz cap!) */
  levelUpBonusTokens?: number;
  /** One-time +15 Star Dust gift awarded when a critter reaches Lv.5 Max Friendship */
  starDustAwarded?: number;
  /** True when the fed treat matches this critter's favorite snack */
  favoriteBonus?: boolean;
  alreadyPetToday?: boolean;
  quizXpCapReached?: boolean;
  treatsRemaining: number;
  remainingTokenCap: number;
}

/**
 * Pets an owned critter in My Critter Room.
 * Grants +1 friendship XP on the first pet of that critter each day (prevents click-spam to Lv.5),
 * awards a separate +5 Token level-up bonus (never blocked by the daily quiz cap),
 * and awards a one-time +15 Star Dust gift upon reaching Lv.5 Max Friendship.
 */
export function petCritter(
  player: PlayerState,
  collectibleId: string,
  todayKey: string,
): CritterCareResult {
  const daily = getNormalizedRoomDailyActivity(player, todayKey);
  if ((player.vault[collectibleId] ?? 0) <= 0 || !getCollectibleById(collectibleId)) {
    return {
      state: player,
      ok: false,
      xpGained: 0,
      leveledUp: false,
      newLevel: 1,
      tokensAwarded: 0,
      treatsRemaining: Math.max(0, DAILY_FREE_TREATS - daily.treatsUsed),
      remainingTokenCap: Math.max(0, ROOM_DAILY_TOKEN_CAP - daily.tokensEarned),
    };
  }

  const prevRec = player.critterFriendship?.[collectibleId] ?? { xp: 0 };
  const prevXp = Number.isFinite(prevRec.xp) ? Math.max(0, Math.floor(prevRec.xp)) : 0;
  const alreadyPetToday = prevRec.lastPetDate === todayKey;
  const oldLevel = getFriendshipLevel(prevXp);
  const xpGained = alreadyPetToday ? 0 : 1;
  const nextXp = prevXp + xpGained;
  const newLevel = getFriendshipLevel(nextXp);
  const leveledUp = newLevel > oldLevel;

  const levelUpBonusTokens = leveledUp ? ROOM_LEVELUP_BONUS_TOKENS : 0;
  const { starDustAwarded, nextClaimedLv5Ids } = computeLv5StarDustBonus(
    player,
    collectibleId,
    newLevel,
  );

  const nextState: PlayerState = {
    ...player,
    tokens: player.tokens + levelUpBonusTokens,
    starDust: (player.starDust ?? 0) + starDustAwarded,
    ...(nextClaimedLv5Ids ? { claimedLv5BonusIds: nextClaimedLv5Ids } : {}),
    critterFriendship: {
      ...(player.critterFriendship ?? {}),
      [collectibleId]: {
        xp: nextXp,
        lastPetDate: todayKey,
      },
    },
    roomDailyActivity: daily,
  };

  return {
    state: nextState,
    ok: true,
    xpGained,
    leveledUp,
    newLevel,
    tokensAwarded: levelUpBonusTokens,
    levelUpBonusTokens,
    starDustAwarded,
    alreadyPetToday,
    treatsRemaining: Math.max(0, DAILY_FREE_TREATS - daily.treatsUsed),
    remainingTokenCap: Math.max(0, ROOM_DAILY_TOKEN_CAP - daily.tokensEarned),
  };
}

/**
 * Feeds 1 of the 3 daily free treats to an owned critter (+3 friendship XP).
 * Strictly limited to DAILY_FREE_TREATS (3) per local day; level-up bonus is granted separately
 * from the daily pop-quiz token cap so leveling up always feels rewarding!
 */
export function feedCritterTreat(
  player: PlayerState,
  collectibleId: string,
  treatId: RoomTreatItem['id'],
  todayKey: string,
): CritterCareResult {
  const daily = getNormalizedRoomDailyActivity(player, todayKey);
  const treat = ROOM_TREATS.find((t) => t.id === treatId) ?? ROOM_TREATS[0];
  if (
    (player.vault[collectibleId] ?? 0) <= 0 ||
    !getCollectibleById(collectibleId) ||
    daily.treatsUsed >= DAILY_FREE_TREATS
  ) {
    const prevXp = player.critterFriendship?.[collectibleId]?.xp ?? 0;
    return {
      state: player,
      ok: false,
      xpGained: 0,
      leveledUp: false,
      newLevel: getFriendshipLevel(prevXp),
      tokensAwarded: 0,
      treatsRemaining: Math.max(0, DAILY_FREE_TREATS - daily.treatsUsed),
      remainingTokenCap: Math.max(0, ROOM_DAILY_TOKEN_CAP - daily.tokensEarned),
    };
  }

  const prevRec = player.critterFriendship?.[collectibleId] ?? { xp: 0 };
  const prevXp = Number.isFinite(prevRec.xp) ? Math.max(0, Math.floor(prevRec.xp)) : 0;
  const oldLevel = getFriendshipLevel(prevXp);
  const favoriteBonus = getCritterFavoriteTreatId(collectibleId) === treat.id;
  const xpGained = treat.xp;
  const nextXp = prevXp + xpGained;
  const newLevel = getFriendshipLevel(nextXp);
  const leveledUp = newLevel > oldLevel;

  const nextDaily: RoomDailyActivity = {
    ...daily,
    treatsUsed: daily.treatsUsed + 1,
  };
  const levelUpBonusTokens = leveledUp ? ROOM_LEVELUP_BONUS_TOKENS : 0;
  const { starDustAwarded, nextClaimedLv5Ids } = computeLv5StarDustBonus(
    player,
    collectibleId,
    newLevel,
  );

  const nextState: PlayerState = {
    ...player,
    tokens: player.tokens + levelUpBonusTokens,
    starDust: (player.starDust ?? 0) + starDustAwarded,
    ...(nextClaimedLv5Ids ? { claimedLv5BonusIds: nextClaimedLv5Ids } : {}),
    critterFriendship: {
      ...(player.critterFriendship ?? {}),
      [collectibleId]: {
        ...prevRec,
        xp: nextXp,
      },
    },
    roomDailyActivity: nextDaily,
  };

  return {
    state: nextState,
    ok: true,
    xpGained,
    leveledUp,
    newLevel,
    tokensAwarded: levelUpBonusTokens,
    levelUpBonusTokens,
    starDustAwarded,
    favoriteBonus,
    treatsRemaining: Math.max(0, DAILY_FREE_TREATS - nextDaily.treatsUsed),
    remainingTokenCap: Math.max(0, ROOM_DAILY_TOKEN_CAP - nextDaily.tokensEarned),
  };
}

/**
 * Records a Critter Room pop-quiz answer.
 * - Grants +5 Tokens bounded by ROOM_DAILY_TOKEN_CAP (25/day).
 * - Grants +2 Friendship XP bounded by ROOM_DAILY_QUIZ_XP_CAP (12 XP/day) to prevent 1-minute Lv.5 spam.
 * - Level-up +5 Token milestone & one-time Lv.5 +15 Star Dust gift are awarded independently of the daily quiz cap!
 */
export function recordCritterPopQuizResult(
  player: PlayerState,
  collectibleId: string,
  isCorrect: boolean,
  todayKey: string,
): CritterCareResult {
  const daily = getNormalizedRoomDailyActivity(player, todayKey);
  if ((player.vault[collectibleId] ?? 0) <= 0 || !getCollectibleById(collectibleId)) {
    return {
      state: player,
      ok: false,
      xpGained: 0,
      leveledUp: false,
      newLevel: 1,
      tokensAwarded: 0,
      treatsRemaining: Math.max(0, DAILY_FREE_TREATS - daily.treatsUsed),
      remainingTokenCap: Math.max(0, ROOM_DAILY_TOKEN_CAP - daily.tokensEarned),
    };
  }

  const prevRec = player.critterFriendship?.[collectibleId] ?? { xp: 0 };
  const prevXp = Number.isFinite(prevRec.xp) ? Math.max(0, Math.floor(prevRec.xp)) : 0;
  const oldLevel = getFriendshipLevel(prevXp);

  if (!isCorrect) {
    return {
      state: player,
      ok: true,
      xpGained: 0,
      leveledUp: false,
      newLevel: oldLevel,
      tokensAwarded: 0,
      treatsRemaining: Math.max(0, DAILY_FREE_TREATS - daily.treatsUsed),
      remainingTokenCap: Math.max(0, ROOM_DAILY_TOKEN_CAP - daily.tokensEarned),
    };
  }

  const prevQuizXp = daily.quizXpEarned ?? 0;
  const remainingQuizXp = Math.max(0, ROOM_DAILY_QUIZ_XP_CAP - prevQuizXp);
  const xpGained = Math.min(2, remainingQuizXp);
  const quizXpCapReached = remainingQuizXp === 0;
  const nextXp = prevXp + xpGained;
  const newLevel = getFriendshipLevel(nextXp);
  const leveledUp = newLevel > oldLevel;

  const { awarded: quizTokensAwarded, nextDaily } = applyRoomQuizTokensWithCap(
    {
      ...daily,
      quizzesCorrect: daily.quizzesCorrect + 1,
      quizXpEarned: prevQuizXp + xpGained,
    },
    ROOM_QUIZ_REWARD_TOKENS,
  );
  const levelUpBonusTokens = leveledUp ? ROOM_LEVELUP_BONUS_TOKENS : 0;
  const totalTokensAwarded = quizTokensAwarded + levelUpBonusTokens;
  const { starDustAwarded, nextClaimedLv5Ids } = computeLv5StarDustBonus(
    player,
    collectibleId,
    newLevel,
  );

  const nextState: PlayerState = {
    ...player,
    tokens: player.tokens + totalTokensAwarded,
    starDust: (player.starDust ?? 0) + starDustAwarded,
    ...(nextClaimedLv5Ids ? { claimedLv5BonusIds: nextClaimedLv5Ids } : {}),
    critterFriendship: {
      ...(player.critterFriendship ?? {}),
      [collectibleId]: {
        ...prevRec,
        xp: nextXp,
      },
    },
    roomDailyActivity: nextDaily,
    totalRoomQuizzesCorrect: (player.totalRoomQuizzesCorrect ?? 0) + 1,
  };

  return {
    state: nextState,
    ok: true,
    xpGained,
    leveledUp,
    newLevel,
    tokensAwarded: totalTokensAwarded,
    levelUpBonusTokens,
    starDustAwarded,
    quizXpCapReached,
    treatsRemaining: Math.max(0, DAILY_FREE_TREATS - nextDaily.treatsUsed),
    remainingTokenCap: Math.max(0, ROOM_DAILY_TOKEN_CAP - nextDaily.tokensEarned),
  };
}
