import { getCritterFriendshipBattleBonus } from './critterCare';
import { COLLECTIBLES, getCollectibleById } from './packs';
import type { CritterFriendshipRecord, DifficultyTier, PlayerState, Rarity } from './types';

export type BossId = 'slime-king' | 'typo-kraken' | 'chaos-dragon' | 'ink-owl';

export const BOSS_PLAYER_MAX_HEARTS = 4;

export interface BossDefinition {
  id: BossId;
  name: string;
  zhName: string;
  title: string;
  maxHp: number;
  accentHex: string;
  bgHex: string;
  taunt: string;
  defeatLine: string;
}

export const BOSS_ROSTER: BossDefinition[] = [
  {
    id: 'slime-king',
    name: 'Slime of Forgetfulness',
    zhName: '失憶果凍王',
    title: 'Wobbly Memory Boss · 220 HP',
    maxHp: 220,
    accentHex: '#059669',
    bgHex: '#ECFDF5',
    taunt: 'Bloop! Can your critter squad remember every clue?',
    defeatLine: 'Bloop-pop! Your memory squad melted my jelly crown!',
  },
  {
    id: 'typo-kraken',
    name: 'Typo Kraken',
    zhName: '錯字章魚怪',
    title: 'Eight-Arm Trickster · 260 HP',
    maxHp: 260,
    accentHex: '#7C3AED',
    bgHex: '#F5F3FF',
    taunt: 'Splish! My eight tentacles scrambled your answers!',
    defeatLine: 'Splash! Not a single typo survived your squad!',
  },
  {
    id: 'chaos-dragon',
    name: 'Chaos Gear Dragon',
    zhName: '亂數齒輪龍',
    title: 'Clockwork Guardian · 310 HP',
    maxHp: 310,
    accentHex: '#EA580C',
    bgHex: '#FFF7ED',
    taunt: 'Clank-roar! Let’s see how fast your brain gears spin!',
    defeatLine: 'Whirrr—ding! Your squad cracked every single gear!',
  },
  {
    id: 'ink-owl',
    name: 'Shadow Ink Owl',
    zhName: '墨影貓頭鷹',
    title: 'Grand Library Boss · 360 HP',
    maxHp: 360,
    accentHex: '#2563EB',
    bgHex: '#EFF6FF',
    taunt: 'Hoo-hoo! Only true QuestVault champions can outsmart me!',
    defeatLine: 'Hoo-ray! You proved your squad rules the Library!',
  },
];

export const DEFAULT_GUEST_SQUAD_IDS = [
  'critter-sprout-bunny',
  'sweet-boba-bear',
  'space-astro-corgi',
] as const;

const RARITY_BOSS_ATK_BONUS: Record<Rarity, number> = {
  common: 0,
  uncommon: 1,
  rare: 2,
  epic: 3,
  legendary: 4,
  chroma: 5,
};

export function getSquadPowerBonus(
  squadIds: readonly string[],
  vault: Record<string, number>,
  critterFriendship?: Record<string, CritterFriendshipRecord>,
): { rarityBonus: number; friendshipBonus: number; totalExtraBonus: number } {
  let rarityBonus = 0;
  let friendshipBonus = 0;
  for (const id of squadIds.slice(0, 3)) {
    if ((vault[id] ?? 0) <= 0) continue;
    const item = getCollectibleById(id);
    if (item) {
      rarityBonus += RARITY_BOSS_ATK_BONUS[item.rarity] ?? 0;
    }
    friendshipBonus += getCritterFriendshipBattleBonus(id, critterFriendship).bossAtkBonus;
  }
  const cappedRarity = Math.min(10, rarityBonus);
  const cappedFriendship = Math.min(12, friendshipBonus);
  return {
    rarityBonus: cappedRarity,
    friendshipBonus: cappedFriendship,
    totalExtraBonus: Math.min(18, cappedRarity + cappedFriendship),
  };
}

export function getDefaultBossForTier(tier: DifficultyTier): BossDefinition {
  return BOSS_ROSTER[Math.min(BOSS_ROSTER.length - 1, Math.max(0, tier - 1))];
}

/**
 * Resolves a 3-critter battle squad from favorites -> owned vault -> guest buddies.
 */
export function resolveDefaultBossSquad(
  vault: Record<string, number>,
  favoriteIds?: string[],
): string[] {
  const squad: string[] = [];
  const pushUnique = (id: string) => {
    if (squad.length < 3 && !squad.includes(id) && getCollectibleById(id)) {
      squad.push(id);
    }
  };

  for (const fav of favoriteIds ?? []) {
    if ((vault[fav] ?? 0) > 0) pushUnique(fav);
  }
  for (const [id, count] of Object.entries(vault)) {
    if (count > 0) pushUnique(id);
    if (squad.length >= 3) break;
  }
  for (const guest of DEFAULT_GUEST_SQUAD_IDS) {
    pushUnique(guest);
  }
  if (squad.length < 3) {
    for (const c of COLLECTIBLES) {
      pushUnique(c.id);
      if (squad.length >= 3) break;
    }
  }
  return squad;
}

export interface BossHitResult {
  damage: number;
  isUltimate: boolean;
  shinyBonus: number;
  squadBonus: number;
}

/**
 * Pure combat damage formula:
 * - Base attack = 24
 * - Combo bonus = min(12, max(0, nextCombo - 1) * 3)
 * - Shiny bonus = +4 per Shiny squad member
 * - Squad rarity & Lv.3/Lv.5 Friendship bonus = up to +18 (capped so bosses require a real ~8-10 hit duel)
 * - Every 3rd consecutive hit triggers 2x Team Ultimate (capped at 96 dmg)!
 */
export function calculateBossAttackDamage(
  nextCombo: number,
  shinySquadCount: number,
  extraSquadBonus = 0,
): BossHitResult {
  const isUltimate = nextCombo > 0 && nextCombo % 3 === 0;
  const comboBonus = Math.min(12, Math.max(0, nextCombo - 1) * 3);
  const shinyBonus = Math.min(3, Math.max(0, shinySquadCount)) * 4;
  const squadBonus = Number.isFinite(extraSquadBonus)
    ? Math.min(18, Math.max(0, Math.floor(extraSquadBonus)))
    : 0;
  const rawBase = 24 + comboBonus + shinyBonus + squadBonus;
  const cappedBase = squadBonus > 0 ? Math.min(54, rawBase) : rawBase;
  const rawDamage = isUltimate ? cappedBase * 2 : cappedBase;
  const damage = squadBonus > 0 && isUltimate ? Math.min(96, rawDamage) : rawDamage;
  return {
    damage,
    isUltimate,
    shinyBonus,
    squadBonus,
  };
}

/**
 * Calculates raw arcade tokens earned on Boss Battle end (capped downstream by ARCADE_DAILY_TOKEN_CAP = 150).
 * Victory yields 20–50 Tokens scaled by Boss HP & accuracy; defeat yields partial effort Tokens only when >= 3 hits landed.
 */
export function calculateBossVictoryTokens(
  boss: BossDefinition,
  correctCount: number,
  totalAttempts: number,
  victory = true,
): number {
  const safeCorrect = Number.isFinite(correctCount) ? Math.max(0, Math.floor(correctCount)) : 0;
  if (!victory) {
    return safeCorrect >= 3 ? Math.min(18, safeCorrect * 2) : 0;
  }
  const acc = totalAttempts > 0 ? safeCorrect / totalAttempts : 1;
  const tierBase = Math.round(boss.maxHp / 10); // 22..36
  const accBonus = Math.round(acc * 14);
  return Math.min(50, Math.max(20, tierBase + accBonus));
}

export function getOwnedCollectibleIds(state: PlayerState): string[] {
  return Object.entries(state.vault)
    .filter(([id, count]) => count > 0 && Boolean(getCollectibleById(id)))
    .map(([id]) => id);
}
