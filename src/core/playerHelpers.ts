import type { PlayerState } from './types';

export const PARENT_PIN_HASH_RE = /^v1:[0-9a-f]{16}$/;
export const PARENT_RECOVERY_HASH_RE = /^r1:[0-9a-f]{16}$/;

/**
 * Pure synchronous salted one-way hash for the 4-digit Parent PIN.
 * Works identically inside strict offline <iframe sandbox="allow-scripts"> where crypto.subtle
 * may be unavailable, so plaintext PIN digits are never written to localStorage or backups.
 */
export function hashParentPin(pin: string): string {
  const input = `qv::parent-pin::v1::${pin}::salt#9f4c`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let round = 0; round < 64; round += 1) {
    for (let i = 0; i < input.length; i += 1) {
      const ch = input.charCodeAt(i) ^ ((round * 31 + i * 17) & 0xff);
      h1 = Math.imul(h1 ^ ch, 0x01000193) >>> 0;
      h2 = Math.imul(h2 ^ ((h1 >>> 13) ^ ch), 0x85ebca6b) >>> 0;
    }
    h1 = (Math.imul(h1 ^ (h1 >>> 16), 0x85ebca6b) ^ h2) >>> 0;
    h2 = (Math.imul(h2 ^ (h2 >>> 13), 0xc2b2ae35) ^ h1) >>> 0;
  }
  const hex1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const hex2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `v1:${hex1}${hex2}`;
}

export function verifyParentPin(pin: string, storedHash: string | undefined): boolean {
  if (!/^\d{4}$/.test(pin) || !storedHash || !PARENT_PIN_HASH_RE.test(storedHash)) {
    return false;
  }
  const candidate = hashParentPin(pin);
  let diff = 0;
  for (let i = 0; i < candidate.length; i += 1) {
    diff |= candidate.charCodeAt(i) ^ storedHash.charCodeAt(i);
  }
  return diff === 0;
}

export function normalizeRecoveryPhrase(phrase: string): string {
  return phrase.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function hashParentRecoveryPhrase(phrase: string): string {
  const normalized = normalizeRecoveryPhrase(phrase);
  const input = `qv::parent-recovery::r1::${normalized}::salt#3b7e`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let round = 0; round < 64; round += 1) {
    for (let i = 0; i < input.length; i += 1) {
      const ch = input.charCodeAt(i) ^ ((round * 29 + i * 19) & 0xff);
      h1 = Math.imul(h1 ^ ch, 0x01000193) >>> 0;
      h2 = Math.imul(h2 ^ ((h1 >>> 13) ^ ch), 0x85ebca6b) >>> 0;
    }
    h1 = (Math.imul(h1 ^ (h1 >>> 16), 0x85ebca6b) ^ h2) >>> 0;
    h2 = (Math.imul(h2 ^ (h2 >>> 13), 0xc2b2ae35) ^ h1) >>> 0;
  }
  const hex1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const hex2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `r1:${hex1}${hex2}`;
}

export function verifyParentRecoveryPhrase(
  phrase: string,
  storedHash: string | undefined,
): boolean {
  const normalized = normalizeRecoveryPhrase(phrase);
  if (normalized.length < 2 || !storedHash || !PARENT_RECOVERY_HASH_RE.test(storedHash)) {
    return false;
  }
  const candidate = hashParentRecoveryPhrase(normalized);
  let diff = 0;
  for (let i = 0; i < candidate.length; i += 1) {
    diff |= candidate.charCodeAt(i) ^ storedHash.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Unified detector for arcade questSetIds (handles both canonical `arcade-*` and legacy prefixes).
 */
export function isArcadeQuestSetId(questSetId: string): boolean {
  if (!questSetId) return false;
  return (
    questSetId.startsWith('arcade-') ||
    questSetId.startsWith('blitz-') ||
    questSetId.startsWith('cafe-') ||
    questSetId.startsWith('fishing-') ||
    questSetId.startsWith('boss-') ||
    questSetId.startsWith('tower-')
  );
}

export interface WeeklyGoalProgress {
  enabled: boolean;
  weekKey: string;
  enDone: number;
  enTarget: number;
  zhDone: number;
  zhTarget: number;
  mathDone: number;
  mathTarget: number;
  totalDone: number;
  totalTarget: number;
  pct: number;
  isMet: boolean;
  isRedeemed: boolean;
  rewardText: string;
}

export const WEEKLY_REWARD_PRESETS = [
  '🧋 週末喝一杯珍珠奶茶',
  '🍦 挑一球最愛的冰淇淋',
  '🎬 週末家庭電影夜挑片權',
  '📚 書店挑一本喜歡的新書',
] as const;

export const ISO_WEEK_KEY_RE = /^\d{4}-W(0[1-9]|[1-4]\d|5[0-3])$/;

/**
 * Computes the local Monday-to-Sunday ISO week key (e.g., "2026-W48") so weekly goals
 * automatically reset cleanly every Monday at local midnight.
 */
export function getIsoWeekKey(now: Date = new Date()): string {
  const utcDate = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const dayNum = utcDate.getUTCDay() || 7; // Mon=1 .. Sun=7
  utcDate.setUTCDate(utcDate.getUTCDate() + 4 - dayNum);
  const yearStart = Date.UTC(utcDate.getUTCFullYear(), 0, 1);
  const weekNo = Math.ceil(((utcDate.getTime() - yearStart) / 86_400_000 + 1) / 7);
  return `${utcDate.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getWeekStartTimestamp(now: Date = new Date()): number {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dayNum = d.getDay() || 7;
  d.setDate(d.getDate() - (dayNum - 1));
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function getNextWeekStartTimestamp(now: Date = new Date()): number {
  const start = new Date(getWeekStartTimestamp(now));
  start.setDate(start.getDate() + 7);
  start.setHours(0, 0, 0, 0);
  return start.getTime();
}

/**
 * Counts valid rewarded quest runs (tokensEarned > 0) within the current local Mon-Sun week
 * against the parent's configured Weekly Goal targets.
 */
export function computeWeeklyGoalProgress(
  player: PlayerState,
  now: Date = new Date(),
): WeeklyGoalProgress {
  const weekKey = getIsoWeekKey(now);
  const goal = player.weeklyGoal;
  const enTarget = goal ? Math.max(0, Math.min(14, Math.floor(goal.enTarget))) : 0;
  const zhTarget = goal ? Math.max(0, Math.min(14, Math.floor(goal.zhTarget))) : 0;
  const mathTarget = goal ? Math.max(0, Math.min(14, Math.floor(goal.mathTarget))) : 0;
  const totalTarget = enTarget + zhTarget + mathTarget;
  const enabled = totalTarget > 0;

  const weekStartMs = getWeekStartTimestamp(now);
  const weekEndMs = getNextWeekStartTimestamp(now);

  let enDone = 0;
  let zhDone = 0;
  let mathDone = 0;

  for (const run of player.runHistory) {
    if (run.tokensEarned <= 0) continue;
    if (isArcadeQuestSetId(run.questSetId) || run.questSetId.startsWith('mixed-')) continue;
    const ts = Date.parse(run.completedAt);
    if (!Number.isFinite(ts) || ts < weekStartMs || ts >= weekEndMs) continue;
    if (run.subjectId === 'english') enDone += 1;
    else if (run.subjectId === 'chinese') zhDone += 1;
    else if (run.subjectId === 'math') mathDone += 1;
  }

  const cappedTotalDone =
    Math.min(enDone, enTarget) + Math.min(zhDone, zhTarget) + Math.min(mathDone, mathTarget);
  const pct = totalTarget > 0 ? Math.min(100, Math.round((cappedTotalDone / totalTarget) * 100)) : 0;
  const isMet = enabled && enDone >= enTarget && zhDone >= zhTarget && mathDone >= mathTarget;
  const isRedeemed = Boolean(goal?.redeemedWeekKey && goal.redeemedWeekKey === weekKey);

  return {
    enabled,
    weekKey,
    enDone,
    enTarget,
    zhDone,
    zhTarget,
    mathDone,
    mathTarget,
    totalDone: cappedTotalDone,
    totalTarget,
    pct,
    isMet,
    isRedeemed,
    rewardText: goal?.rewardText?.trim() || WEEKLY_REWARD_PRESETS[0],
  };
}

export const BACKUP_REMINDER_MIN_RUNS = 3;
export const BACKUP_REMINDER_DAYS = 7;

/**
 * Triggers a gentle backup reminder in Parent Corner once the player has completed >= 3 runs
 * and has never exported a backup or hasn't backed up in more than 7 days.
 */
export function isBackupOverdue(
  player: PlayerState,
  nowMs: number = Date.now(),
): { overdue: boolean; daysSinceBackup: number | null } {
  if (player.runHistory.length < BACKUP_REMINDER_MIN_RUNS) {
    return { overdue: false, daysSinceBackup: null };
  }
  if (!player.lastBackupAt) {
    return { overdue: true, daysSinceBackup: null };
  }
  const ts = Date.parse(player.lastBackupAt);
  if (!Number.isFinite(ts)) {
    return { overdue: true, daysSinceBackup: null };
  }
  const diffDays = Math.floor(Math.max(0, nowMs - ts) / 86_400_000);
  return {
    overdue: nowMs - ts > BACKUP_REMINDER_DAYS * 86_400_000,
    daysSinceBackup: diffDays,
  };
}
