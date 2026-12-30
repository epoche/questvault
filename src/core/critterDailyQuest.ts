import {
  getFriendshipLevel,
  getNormalizedRoomDailyActivity,
  ROOM_LV5_STAR_DUST_GIFT,
} from './critterCare';
import { getLocalDateKey } from './date';
import { getCritterRoomAssignments } from './economyRoom';
import { getCollectibleById } from './packs';
import type { PlayerState } from './types';

export const DAILY_CRITTER_QUEST_DUST_REWARD = 10;
export const DAILY_CRITTER_QUEST_XP_REWARD = 6;

export type DailyCritterQuestKind = 'quest_run' | 'care_buddy' | 'pop_quiz';

export interface DailyCritterQuestStatus {
  dateKey: string;
  requesterId: string;
  requesterName: string;
  requesterZhName: string;
  kind: DailyCritterQuestKind;
  titleEn: string;
  titleZh: string;
  descEn: string;
  descZh: string;
  progress: number;
  target: number;
  isReady: boolean;
  isClaimed: boolean;
  rewardDust: number;
  rewardXp: number;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Deterministic daily bilingual wish from a housed buddy (falls back to equipped avatar).
 * Connects Quest learning, buddy care, and room pop-quizzes into a cozy once-daily Star Dust loop.
 */
export function getDailyCritterQuest(
  player: PlayerState,
  todayKey: string,
): DailyCritterQuestStatus {
  const assignments = getCritterRoomAssignments(player.critterRoom);
  const housedIds = Array.from(assignments.keys()).sort();
  const seed = hashSeed(`qv-critter-quest:${todayKey}`);

  const requesterId =
    housedIds.length > 0
      ? housedIds[seed % housedIds.length]
      : player.equippedCollectibleId || 'critter-sprout-bunny';
  const item = getCollectibleById(requesterId);
  const requesterName = item?.name ?? 'Your Buddy';
  const requesterZhName = item?.lore?.zhName ?? requesterName;

  const kinds: readonly DailyCritterQuestKind[] = ['quest_run', 'care_buddy', 'pop_quiz'];
  const kind = kinds[(seed >>> 3) % kinds.length];

  const dailyRoom = getNormalizedRoomDailyActivity(player, todayKey);
  const isClaimed = player.dailyCritterQuestClaimDate === todayKey;

  let progress = 0;
  const target = 1;
  let titleEn = '';
  let titleZh = '';
  let descEn = '';
  let descZh = '';

  if (kind === 'quest_run') {
    const completedToday =
      player.runHistory.some((r) => {
        if (!r.completedAt) return false;
        const runDate = getLocalDateKey(new Date(r.completedAt));
        return runDate === todayKey;
      }) ||
      (player.dailyQuest?.dateKey === todayKey &&
        player.dailyQuest.completedSubjects.length > 0);
    progress = completedToday ? 1 : 0;
    titleEn = 'Adventure Story Request';
    titleZh = '冒險故事小委託';
    descEn = `Finish any 1 Quest today so ${requesterName} can hear your adventure!`;
    descZh = `今天完成任 1 場學習闖關，回來跟「${requesterZhName}」分享故事！`;
  } else if (kind === 'care_buddy') {
    const pettedAnyToday = Object.values(player.critterFriendship ?? {}).some(
      (rec) => rec.lastPetDate === todayKey,
    );
    const caredToday = dailyRoom.treatsUsed > 0 || pettedAnyToday;
    progress = caredToday ? 1 : 0;
    titleEn = 'Cozy Snack & Pet Time';
    titleZh = '暖心點心與摸摸頭';
    descEn = `Pet any housed buddy or share 1 free treat in your room today!`;
    descZh = `今天在小屋裡摸摸夥伴的頭，或請夥伴吃 1 份免費小點心！`;
  } else {
    progress = dailyRoom.quizzesCorrect > 0 ? 1 : 0;
    titleEn = 'Buddy Pop-Quiz Wish';
    titleZh = '小屋隨堂小考約定';
    descEn = `Answer 1 Room Pop-Quiz correctly to cheer up ${requesterName}!`;
    descZh = `在小屋答對 1 題雙語隨堂小考，讓「${requesterZhName}」開心歡呼！`;
  }

  return {
    dateKey: todayKey,
    requesterId,
    requesterName,
    requesterZhName,
    kind,
    titleEn,
    titleZh,
    descEn,
    descZh,
    progress,
    target,
    isReady: !isClaimed && progress >= target,
    isClaimed,
    rewardDust: DAILY_CRITTER_QUEST_DUST_REWARD,
    rewardXp: DAILY_CRITTER_QUEST_XP_REWARD,
  };
}

export interface ClaimDailyCritterQuestResult {
  ok: boolean;
  state: PlayerState;
  dustAwarded: number;
  xpAwarded: number;
  leveledUp: boolean;
  newLevel: number;
  lv5BonusDust: number;
}

/**
 * Claims today's Daily Critter Quest reward (+10 Star Dust & +6 Friendship XP).
 * Strictly guarded by dailyCritterQuestClaimDate === todayKey (once per calendar day).
 */
export function claimDailyCritterQuestReward(
  player: PlayerState,
  todayKey: string,
): ClaimDailyCritterQuestResult {
  const quest = getDailyCritterQuest(player, todayKey);
  if (!quest.isReady || quest.isClaimed) {
    const curXp = player.critterFriendship?.[quest.requesterId]?.xp ?? 0;
    return {
      ok: false,
      state: player,
      dustAwarded: 0,
      xpAwarded: 0,
      leveledUp: false,
      newLevel: getFriendshipLevel(curXp),
      lv5BonusDust: 0,
    };
  }

  const prevRec = player.critterFriendship?.[quest.requesterId] ?? { xp: 0 };
  const prevLevel = getFriendshipLevel(prevRec.xp);
  const nextXp = prevRec.xp + DAILY_CRITTER_QUEST_XP_REWARD;
  const newLevel = getFriendshipLevel(nextXp);
  const leveledUp = newLevel > prevLevel;

  const claimedLv5 = player.claimedLv5BonusIds ?? [];
  const justUnlockedLv5Gift = newLevel >= 5 && !claimedLv5.includes(quest.requesterId);
  const lv5BonusDust = justUnlockedLv5Gift ? ROOM_LV5_STAR_DUST_GIFT : 0;

  const nextState: PlayerState = {
    ...player,
    starDust: (player.starDust ?? 0) + DAILY_CRITTER_QUEST_DUST_REWARD + lv5BonusDust,
    dailyCritterQuestClaimDate: todayKey,
    critterFriendship: {
      ...(player.critterFriendship ?? {}),
      [quest.requesterId]: {
        ...prevRec,
        xp: nextXp,
      },
    },
    ...(justUnlockedLv5Gift
      ? { claimedLv5BonusIds: [...claimedLv5, quest.requesterId] }
      : {}),
  };

  return {
    ok: true,
    state: nextState,
    dustAwarded: DAILY_CRITTER_QUEST_DUST_REWARD + lv5BonusDust,
    xpAwarded: DAILY_CRITTER_QUEST_XP_REWARD,
    leveledUp,
    newLevel,
    lv5BonusDust,
  };
}
