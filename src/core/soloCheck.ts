import type {
  DifficultyTier,
  PlayerState,
  RunSummary,
  SoloCheckEntry,
  SubjectId,
} from './types';

export const MAX_PENDING_SOLO_CHECKS = 60;
export const MAX_RUN_DURATION_SEC = 7200;
export const SLOW_RUN_SIGNAL_SEC = 420;
export const FAST_GUESS_MAX_SEC = 18;
export const FAST_GUESS_MAX_ACCURACY = 69;

export function sanitizeDurationSec(raw: unknown): number | undefined {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return undefined;
  const rounded = Math.round(raw);
  if (rounded <= 0) return undefined;
  return Math.min(MAX_RUN_DURATION_SEC, rounded);
}

export function sanitizeTier(raw: unknown): DifficultyTier | undefined {
  if (raw === 1 || raw === 2 || raw === 3 || raw === 4 || raw === 5) return raw;
  return undefined;
}

/**
 * Pure helper: inserts or updates a quest in `pendingSoloChecks` while enforcing the 60-entry cap
 * (evicting the oldest entries if needed so localStorage & sync codes remain bounded).
 */
export function upsertPendingSoloCheck(
  current: Record<string, SoloCheckEntry> | undefined,
  entry: SoloCheckEntry,
): Record<string, SoloCheckEntry> {
  const cleanId = entry.questSetId.trim().slice(0, 100);
  if (!cleanId) return current ?? {};
  const next: Record<string, SoloCheckEntry> = {
    ...(current ?? {}),
    [cleanId]: {
      questSetId: cleanId,
      subjectId: entry.subjectId,
      title: entry.title.trim().slice(0, 100) || cleanId,
      ...(entry.tier ? { tier: entry.tier } : {}),
      addedAt: entry.addedAt,
      reason: entry.reason,
      ...(entry.words && entry.words.length > 0
        ? { words: Array.from(new Set(entry.words.map((w) => w.trim()).filter(Boolean))).slice(0, 20) }
        : {}),
    },
  };
  const keys = Object.keys(next);
  if (keys.length <= MAX_PENDING_SOLO_CHECKS) return next;
  const sorted = keys
    .map((k) => next[k])
    .sort((a, b) => b.addedAt.localeCompare(a.addedAt))
    .slice(0, MAX_PENDING_SOLO_CHECKS);
  const trimmed: Record<string, SoloCheckEntry> = {};
  for (const item of sorted) {
    trimmed[item.questSetId] = item;
  }
  return trimmed;
}

/**
 * Pure helper: removes a quest from `pendingSoloChecks`, returning undefined when empty.
 */
export function removePendingSoloCheck(
  current: Record<string, SoloCheckEntry> | undefined,
  questSetId: string,
): Record<string, SoloCheckEntry> | undefined {
  if (!current || !current[questSetId]) return current;
  const next = { ...current };
  delete next[questSetId];
  return Object.keys(next).length > 0 ? next : undefined;
}

/**
 * Pure helper for PlayerState: removes a quest from `pendingSoloChecks` cleanly.
 */
export function removeSoloCheckFromPlayer(
  state: PlayerState,
  questSetId: string,
): PlayerState {
  if (!state.pendingSoloChecks?.[questSetId]) return state;
  const nextMap = removePendingSoloCheck(state.pendingSoloChecks, questSetId);
  if (!nextMap) {
    const rest = { ...state };
    delete rest.pendingSoloChecks;
    return rest;
  }
  return {
    ...state,
    pendingSoloChecks: nextMap,
  };
}

/**
 * Pure helper: clears a quest from `pendingSoloChecks` when completed independently (`!assisted`).
 */
export function clearSoloCheckOnSoloPass(
  state: PlayerState,
  questSetId: string,
  assisted?: boolean,
): PlayerState {
  if (assisted) return state;
  return removeSoloCheckFromPlayer(state, questSetId);
}

/**
 * Pure helper: adds a quest into `pendingSoloChecks` on guided completion or manual flagging.
 */
export function addSoloCheckToPlayer(
  state: PlayerState,
  entry: SoloCheckEntry,
): PlayerState {
  return {
    ...state,
    pendingSoloChecks: upsertPendingSoloCheck(state.pendingSoloChecks, entry),
  };
}

export function listPendingSoloChecks(player: PlayerState): SoloCheckEntry[] {
  const map = player.pendingSoloChecks;
  if (!map) return [];
  return Object.values(map).sort((a, b) => b.addedAt.localeCompare(a.addedAt));
}

export interface RunSignalResult {
  zhuyinBadge: 'zhuyin-on' | 'hanzi-only' | null;
  paceBadge: 'slow-maybe-assisted' | 'fast-guessing' | null;
  durationLabel: string | null;
}

export function formatDurationZh(durationSec: number | undefined): string | null {
  if (typeof durationSec !== 'number' || !Number.isFinite(durationSec) || durationSec <= 0) {
    return null;
  }
  const sec = Math.round(durationSec);
  if (sec < 60) return `${sec} 秒`;
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return rem > 0 ? `${mins} 分 ${rem} 秒` : `${mins} 分`;
}

/**
 * Detects gentle observational signals for Parent Corner activity logs:
 * - Chinese Zhuyin ON vs pure Hanzi reading
 * - Unusually long sessions (>= 7 min, possibly worked through with an adult)
 * - Very fast low-accuracy sessions (<= 18s & < 70%, possible rapid guessing)
 */
export function detectRunSignals(run: RunSummary): RunSignalResult {
  let zhuyinBadge: RunSignalResult['zhuyinBadge'] = null;
  if (run.subjectId === 'chinese' && typeof run.zhuyinOn === 'boolean') {
    zhuyinBadge = run.zhuyinOn ? 'zhuyin-on' : 'hanzi-only';
  }

  let paceBadge: RunSignalResult['paceBadge'] = null;
  if (typeof run.durationSec === 'number' && Number.isFinite(run.durationSec) && run.durationSec > 0) {
    if (run.durationSec >= SLOW_RUN_SIGNAL_SEC) {
      paceBadge = 'slow-maybe-assisted';
    } else if (
      run.durationSec <= FAST_GUESS_MAX_SEC &&
      run.accuracyPct <= FAST_GUESS_MAX_ACCURACY
    ) {
      paceBadge = 'fast-guessing';
    }
  }

  return {
    zhuyinBadge,
    paceBadge,
    durationLabel: formatDurationZh(run.durationSec),
  };
}

export function isSoloCheckableSubjectQuest(questSetId: string, subjectId: SubjectId): boolean {
  if (!questSetId || !subjectId) return false;
  if (
    questSetId.startsWith('arcade-') ||
    questSetId.startsWith('blitz-') ||
    questSetId.startsWith('cafe-') ||
    questSetId.startsWith('fishing-') ||
    questSetId.startsWith('boss-') ||
    questSetId.startsWith('tower-') ||
    questSetId.startsWith('mixed-') ||
    questSetId.startsWith('spell-off') ||
    questSetId.startsWith('spelling-diag-') ||
    questSetId.startsWith('math-fluency-') ||
    questSetId.startsWith('zh-listening-') ||
    questSetId.startsWith('weekly-parent-review-') ||
    questSetId.endsWith('-tricky-rematch') ||
    questSetId.endsWith('-srs-review') ||
    questSetId === 'math-fact-fluency' ||
    questSetId === 'zh-listening-session'
  ) {
    return false;
  }
  return true;
}
