import { getLocalDateKey, isoToLocalDateKey } from '../../core/date';
import type {
  ChineseListeningMistakeRecord,
  DifficultyTier,
  PlayerState,
} from '../../core/types';

export interface ChineseListeningOutcomeInput {
  /** Canonical key: target word for vocab, or `hp:<itemId>` / target word for phonetics */
  key: string;
  mode: 'vocab' | 'phonetics';
  correct: boolean;
  /** Optional HeritagePhoneticItem.id for phonetics items */
  itemId?: string;
  tier?: DifficultyTier;
}

export interface ChineseListeningMistakeEntry {
  key: string;
  record: ChineseListeningMistakeRecord;
  isToday: boolean;
}

export interface ChineseListeningMistakeStats {
  totalCount: number;
  todayCount: number;
  vocabCount: number;
  phoneticsCount: number;
  todayEntries: ChineseListeningMistakeEntry[];
  allEntries: ChineseListeningMistakeEntry[];
}

export const MAX_CHINESE_LISTENING_MISTAKES = 200;

export function isChineseListeningMistakeActive(rec: ChineseListeningMistakeRecord | undefined): boolean {
  if (!rec || typeof rec.missedCount !== 'number' || !Number.isFinite(rec.missedCount) || rec.missedCount <= 0) {
    return false;
  }
  if (!rec.lastClearedAt) return true;
  const missedMs = Date.parse(rec.lastMissedAt);
  const clearedMs = Date.parse(rec.lastClearedAt);
  if (!Number.isFinite(clearedMs)) return true;
  if (!Number.isFinite(missedMs)) return false;
  return missedMs > clearedMs;
}

/**
 * Zero-catalog summary of active Chinese Listening & Heritage Phonetics mistakes,
 * ordered today-first -> highest missedCount -> most recent miss.
 */
export function getChineseListeningMistakeStats(
  player: Pick<PlayerState, 'chineseListeningMistakes'>,
  todayKey: string = getLocalDateKey(),
): ChineseListeningMistakeStats {
  const map = player.chineseListeningMistakes ?? {};
  const allEntries: ChineseListeningMistakeEntry[] = [];
  const todayEntries: ChineseListeningMistakeEntry[] = [];
  let vocabCount = 0;
  let phoneticsCount = 0;

  for (const [key, rec] of Object.entries(map)) {
    if (!key.trim() || !isChineseListeningMistakeActive(rec)) continue;
    const isToday = Boolean(rec.lastMissedAt && isoToLocalDateKey(rec.lastMissedAt) === todayKey);
    const entry: ChineseListeningMistakeEntry = { key, record: rec, isToday };
    allEntries.push(entry);
    if (isToday) todayEntries.push(entry);
    if (rec.mode === 'phonetics') phoneticsCount += 1;
    else vocabCount += 1;
  }

  const sortFn = (a: ChineseListeningMistakeEntry, b: ChineseListeningMistakeEntry) => {
    if (a.isToday !== b.isToday) return a.isToday ? -1 : 1;
    if (b.record.missedCount !== a.record.missedCount) {
      return b.record.missedCount - a.record.missedCount;
    }
    const ta = Date.parse(a.record.lastMissedAt) || 0;
    const tb = Date.parse(b.record.lastMissedAt) || 0;
    if (tb !== ta) return tb - ta;
    return a.key.localeCompare(b.key);
  };

  allEntries.sort(sortFn);
  todayEntries.sort(sortFn);

  return {
    totalCount: allEntries.length,
    todayCount: todayEntries.length,
    vocabCount,
    phoneticsCount,
    todayEntries,
    allEntries,
  };
}

/**
 * Pure reducer updating `player.chineseListeningMistakes` after a Chinese Listening or
 * Heritage Phonetics session:
 * - Wrong answer: activates or increments `missedCount` and stamps `lastMissedAt`.
 * - Clean correct answer on an active mistake: stamps `lastClearedAt = nowIso` (1-pass graduation, CRDT-safe).
 */
export function applyChineseListeningMistakeOutcomes(
  state: PlayerState,
  outcomes: readonly ChineseListeningOutcomeInput[],
  nowIso: string = new Date().toISOString(),
): {
  state: PlayerState;
  graduatedKeys: string[];
  missedKeys: string[];
} {
  if (outcomes.length === 0) {
    return { state, graduatedKeys: [], missedKeys: [] };
  }

  const nextMap: Record<string, ChineseListeningMistakeRecord> = {
    ...(state.chineseListeningMistakes ?? {}),
  };
  const graduatedKeys: string[] = [];
  const missedKeys: string[] = [];
  let changed = false;

  for (const out of outcomes) {
    const cleanKey = out.key.trim().slice(0, 48);
    if (!cleanKey) continue;
    const prev = nextMap[cleanKey];

    if (!out.correct) {
      nextMap[cleanKey] = {
        mode: out.mode,
        missedCount: (prev?.missedCount ?? 0) + 1,
        lastMissedAt: nowIso,
        ...(prev?.lastClearedAt ? { lastClearedAt: prev.lastClearedAt } : {}),
        ...(out.itemId ? { itemId: out.itemId } : prev?.itemId ? { itemId: prev.itemId } : {}),
        ...(out.tier ? { tier: out.tier } : prev?.tier ? { tier: prev.tier } : {}),
      };
      missedKeys.push(cleanKey);
      changed = true;
    } else if (prev && isChineseListeningMistakeActive(prev)) {
      nextMap[cleanKey] = {
        ...prev,
        lastClearedAt: nowIso,
      };
      graduatedKeys.push(cleanKey);
      changed = true;
    }
  }

  if (!changed) {
    return { state, graduatedKeys: [], missedKeys: [] };
  }

  // Keep bounded at MAX_CHINESE_LISTENING_MISTAKES, retaining all active mistakes first
  const entries = Object.entries(nextMap);
  let boundedMap = nextMap;
  if (entries.length > MAX_CHINESE_LISTENING_MISTAKES) {
    entries.sort(([, a], [, b]) => {
      const activeA = isChineseListeningMistakeActive(a) ? 1 : 0;
      const activeB = isChineseListeningMistakeActive(b) ? 1 : 0;
      if (activeB !== activeA) return activeB - activeA;
      const ta = Math.max(Date.parse(a.lastMissedAt) || 0, Date.parse(a.lastClearedAt ?? '') || 0);
      const tb = Math.max(Date.parse(b.lastMissedAt) || 0, Date.parse(b.lastClearedAt ?? '') || 0);
      return tb - ta;
    });
    boundedMap = Object.fromEntries(entries.slice(0, MAX_CHINESE_LISTENING_MISTAKES));
  }

  return {
    state: {
      ...state,
      chineseListeningMistakes: boundedMap,
    },
    graduatedKeys,
    missedKeys,
  };
}
