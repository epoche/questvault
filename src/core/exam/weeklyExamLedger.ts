import { recordAdventureStamp } from '../adventureMap';
import { appendRunsWithArchive } from '../dailyLedger';
import { getLocalDateKey } from '../date';
import { recordWordOutcome } from '../mastery';
import { getIsoWeekKey, ISO_WEEK_KEY_RE } from '../playerHelpers';
import { clearSoloCheckOnSoloPass } from '../soloCheck';
import { applySpellingWordOutcomes } from '../../subjects/english/spellingStateHelpers';
import { getFactHeatmapKey, recordFactAttempt } from '../../subjects/math/factFluencyEngine';
import type { DifficultyTier, PlayerState } from '../types';
import {
  DEFAULT_WEEKLY_EXAM_CONFIG,
  MAX_ATTEMPTS_PER_WEEK,
  MAX_CUSTOM_EXAM_QUESTIONS,
  MAX_FINGERPRINTS_PER_WEEK,
  MAX_SEEN_FINGERPRINT_WEEKS,
  MAX_WEEKLY_EXAM_WEEKS,
  MAX_WEEKLY_MISTAKE_EVENTS,
  VALID_EXAM_SUBJECT_TAGS,
  WEEKLY_EXAM_CROWN_STAR_DUST,
  WEEKLY_EXAM_CROWN_THRESHOLDS,
  WEEKLY_EXAM_EFFORT_STAR_DUST,
  WEEKLY_EXAM_EFFORT_THRESHOLD_PCT,
  WEEKLY_EXAM_EFFORT_TOKENS,
  WEEKLY_EXAM_MAX_RETAKES_PER_DAY,
  WEEKLY_EXAM_PASS_STAR_DUST,
  WEEKLY_EXAM_PASS_THRESHOLDS,
  WEEKLY_EXAM_PASS_TOKENS,
  WEEKLY_EXAM_QUESTION_COUNTS,
  WEEKLY_EXAM_TIME_LIMITS,
  WEEKLY_MISTAKE_RETENTION_DAYS,
  type CustomExamQuestion,
  type ExamMode,
  type ExamQuestion,
  type ExamSubjectTag,
  type OralGradeValue,
  type WeeklyExamAttemptSummary,
  type WeeklyExamConfig,
  type WeeklyExamRecord,
  type WeeklyExamSubjectScore,
  type WeeklyMistakeEvent,
} from './examTypes';

const DEFAULT_MAX_RUN_HISTORY = 400;
const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
const VALID_TAG_SET = new Set<string>(VALID_EXAM_SUBJECT_TAGS);
const FINGERPRINT_RE = /^[0-9a-f]{8}$/;

function isRecord(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

/**
 * Deterministic 8-hex-character FNV-1a 32-bit fingerprint for exam question deduplication
 * across Pool A (Pre-Exam Review), Pool B (Official Exam), and fresh retakes.
 */
export function computeExamFingerprint(conceptKey: string, promptText: string): string {
  const normalized = `${conceptKey.trim().toLowerCase()}|${promptText
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')}`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < normalized.length; i += 1) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function resolveWeeklyExamConfig(
  state: Pick<PlayerState, 'weeklyExamConfig'>,
): WeeklyExamConfig {
  const raw = state.weeklyExamConfig;
  if (!raw) return { ...DEFAULT_WEEKLY_EXAM_CONFIG };
  const passThresholdPct = WEEKLY_EXAM_PASS_THRESHOLDS.includes(raw.passThresholdPct)
    ? raw.passThresholdPct
    : DEFAULT_WEEKLY_EXAM_CONFIG.passThresholdPct;
  const crownCandidate = WEEKLY_EXAM_CROWN_THRESHOLDS.includes(raw.crownThresholdPct)
    ? raw.crownThresholdPct
    : DEFAULT_WEEKLY_EXAM_CONFIG.crownThresholdPct;
  const crownThresholdPct =
    crownCandidate <= passThresholdPct ? 95 : crownCandidate;
  return {
    questionCount: WEEKLY_EXAM_QUESTION_COUNTS.includes(raw.questionCount)
      ? raw.questionCount
      : DEFAULT_WEEKLY_EXAM_CONFIG.questionCount,
    timeLimitMinutes: WEEKLY_EXAM_TIME_LIMITS.includes(raw.timeLimitMinutes)
      ? raw.timeLimitMinutes
      : DEFAULT_WEEKLY_EXAM_CONFIG.timeLimitMinutes,
    passThresholdPct,
    crownThresholdPct,
    includeOneStudy: raw.includeOneStudy !== false,
    includeSoloChecks: raw.includeSoloChecks !== false,
    includeSpellingSelfKnown: raw.includeSpellingSelfKnown !== false,
  };
}

export function setWeeklyExamConfig(
  state: PlayerState,
  patch: Partial<WeeklyExamConfig>,
): PlayerState {
  const current = resolveWeeklyExamConfig(state);
  const merged = resolveWeeklyExamConfig({
    weeklyExamConfig: {
      ...current,
      ...patch,
    },
  });
  return {
    ...state,
    weeklyExamConfig: merged,
  };
}

export interface NewMistakeEventInput {
  subjectTag: ExamSubjectTag;
  sourceQuestId: string;
  itemKey: string;
  label?: string;
  tier?: DifficultyTier;
}

/**
 * Pure helper: records fine-grained mistake events into the bounded 21-day ring buffer
 * (`weeklyMistakeEvents`, max 160) so the Pre-Exam Review Paper & Weekly Exam know exact
 * weekly trouble spots across ALL QuestVault subjects and OneStudy+.
 */
export function recordWeeklyMistakeEvents(
  state: PlayerState,
  inputs: readonly NewMistakeEventInput[],
  nowIso: string = new Date().toISOString(),
): PlayerState {
  if (inputs.length === 0) return state;
  const nowDate = Number.isFinite(Date.parse(nowIso)) ? new Date(nowIso) : new Date();
  const dateKey = getLocalDateKey(nowDate);
  const weekKey = getIsoWeekKey(nowDate);
  const cutoffMs = nowDate.getTime() - WEEKLY_MISTAKE_RETENTION_DAYS * 86_400_000;

  const newEvents: WeeklyMistakeEvent[] = [];
  const seenBatch = new Set<string>();
  for (const inp of inputs) {
    if (!VALID_TAG_SET.has(inp.subjectTag)) continue;
    const cleanSource = inp.sourceQuestId.trim().slice(0, 80);
    const cleanKey = inp.itemKey.trim().slice(0, 120);
    if (!cleanSource || !cleanKey) continue;
    const dedupe = `${inp.subjectTag}|${cleanSource}|${cleanKey.toLowerCase()}`;
    if (seenBatch.has(dedupe)) continue;
    seenBatch.add(dedupe);
    newEvents.push({
      dateKey,
      weekKey,
      subjectTag: inp.subjectTag,
      sourceQuestId: cleanSource,
      itemKey: cleanKey,
      ...(inp.label?.trim() ? { label: inp.label.trim().slice(0, 80) } : {}),
      ...(inp.tier ? { tier: inp.tier } : {}),
      missedAt: nowIso,
    });
  }
  if (newEvents.length === 0) return state;

  const existing = (state.weeklyMistakeEvents ?? []).filter((ev) => {
    const ts = Date.parse(ev.missedAt);
    return Number.isFinite(ts) && ts >= cutoffMs;
  });

  const combined = [...newEvents, ...existing].slice(0, MAX_WEEKLY_MISTAKE_EVENTS);
  return {
    ...state,
    weeklyMistakeEvents: combined,
  };
}

/**
 * Pure helper: stores question fingerprints seen during a week (Pool A review or Official Exam)
 * so subsequent official attempts never repeat identical questions.
 */
export function appendSeenExamFingerprints(
  state: PlayerState,
  weekKey: string,
  fingerprints: readonly string[],
): PlayerState {
  if (!ISO_WEEK_KEY_RE.test(weekKey) || fingerprints.length === 0) return state;
  const cleanIncoming = fingerprints.filter((f) => FINGERPRINT_RE.test(f));
  if (cleanIncoming.length === 0) return state;

  const prevMap = state.seenExamQuestionFingerprints ?? {};
  const existing = prevMap[weekKey] ?? [];
  const merged = Array.from(new Set([...cleanIncoming, ...existing])).slice(
    0,
    MAX_FINGERPRINTS_PER_WEEK,
  );
  const nextMap: Record<string, string[]> = {
    ...prevMap,
    [weekKey]: merged,
  };

  const sortedKeys = Object.keys(nextMap).sort();
  while (sortedKeys.length > MAX_SEEN_FINGERPRINT_WEEKS) {
    const oldest = sortedKeys.shift();
    if (oldest) delete nextMap[oldest];
  }

  return {
    ...state,
    seenExamQuestionFingerprints: nextMap,
  };
}

export function getWeeklyExamRecord(
  state: Pick<PlayerState, 'weeklyExamHistory'>,
  weekKey: string,
): WeeklyExamRecord | undefined {
  return state.weeklyExamHistory?.[weekKey];
}

export interface RetakeEligibility {
  allowed: boolean;
  usedToday: number;
  remainingToday: number;
  maxPerDay: number;
  needsRemedialRecommended: boolean;
  nextSeed: number;
}

export function getOfficialExamRetakeEligibility(
  state: Pick<PlayerState, 'weeklyExamHistory'>,
  weekKey: string,
  todayKey: string,
): RetakeEligibility {
  const rec = state.weeklyExamHistory?.[weekKey];
  const usedToday =
    rec?.retakeTracker && rec.retakeTracker.dateKey === todayKey
      ? Math.max(0, rec.retakeTracker.count)
      : 0;
  const remainingToday = Math.max(0, WEEKLY_EXAM_MAX_RETAKES_PER_DAY - usedToday);
  const officialAttempts = (rec?.attempts ?? []).filter((a) => a.mode === 'official');
  const latestOfficial = officialAttempts[0];
  const needsRemedialRecommended = Boolean(
    latestOfficial &&
      !latestOfficial.passed &&
      (!rec?.lastRemedialReviewAt || rec.lastRemedialReviewAt < latestOfficial.completedAt),
  );
  const baseSeed = weekSeedFromKey(weekKey);
  const nextSeed = rec ? rec.seed + (officialAttempts.length > 0 ? 1 : 0) : baseSeed;
  return {
    allowed: remainingToday > 0,
    usedToday,
    remainingToday,
    maxPerDay: WEEKLY_EXAM_MAX_RETAKES_PER_DAY,
    needsRemedialRecommended,
    nextSeed,
  };
}

export function weekSeedFromKey(weekKey: string): number {
  let h = 2166136261;
  for (let i = 0; i < weekKey.length; i += 1) {
    h ^= weekKey.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return (h >>> 0) || 424242;
}

export interface ExamAnswerOutcome {
  question: ExamQuestion;
  correct: boolean;
  skipped?: boolean;
  oralGrade?: OralGradeValue;
}

export interface SettleOfficialExamInput {
  weekKey: string;
  seed: number;
  config: WeeklyExamConfig;
  outcomes: readonly ExamAnswerOutcome[];
  elapsedSec: number;
  timedOut: boolean;
  todayKey: string;
  nowIso?: string;
}

export interface SettleOfficialExamResult {
  state: PlayerState;
  attempt: WeeklyExamAttemptSummary;
  tokensAwarded: number;
  starDustAwarded: number;
  firstPassThisWeek: boolean;
  firstCrownThisWeek: boolean;
  clearedSoloCheckIds: string[];
  verifiedSpellingWords: string[];
}

const FORBIDDEN_RECORD_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function isSafeRecordKey(raw: string): boolean {
  const trimmed = raw.trim();
  return trimmed.length > 0 && !FORBIDDEN_RECORD_KEYS.has(trimmed);
}

/**
 * Merges a new exam attempt into weekly history while guaranteeing Pre-Exam Review papers
 * can NEVER evict Official Exam attempts (retains up to MAX_ATTEMPTS_PER_WEEK official attempts
 * plus up to 6 review attempts, ordered newest-first).
 */
function mergeWeeklyExamAttempts(
  prevAttempts: readonly WeeklyExamAttemptSummary[],
  nextAttempt: WeeklyExamAttemptSummary,
): WeeklyExamAttemptSummary[] {
  const combined = [nextAttempt, ...prevAttempts];
  const official = combined.filter((a) => a.mode === 'official').slice(0, MAX_ATTEMPTS_PER_WEEK);
  const review = combined.filter((a) => a.mode === 'review').slice(0, 6);
  return [...official, ...review].sort((a, b) => b.completedAt.localeCompare(a.completedAt));
}

function scoreOralValue(grade: OralGradeValue | undefined): number {
  if (grade === 'pass') return 1;
  if (grade === 'partial') return 0.5;
  return 0;
}

function trimExamHistoryMap(
  map: Record<string, WeeklyExamRecord>,
): Record<string, WeeklyExamRecord> {
  const next = { ...map };
  const keys = Object.keys(next).sort();
  while (keys.length > MAX_WEEKLY_EXAM_WEEKS) {
    const oldest = keys.shift();
    if (oldest) delete next[oldest];
  }
  return next;
}

/**
 * Pure, deterministic settlement for an Official Weekly Gatekeeper Exam:
 * - Enforces strict ONCE-PER-WEEK reward lock (`rewardClaimedAt`, `crownBonusClaimedAt`)
 * - Tracks daily retake cap (`WEEKLY_EXAM_MAX_RETAKES_PER_DAY = 2`)
 * - Auto-graduates `pendingSoloChecks` quests answered cleanly solo
 * - Updates Spelling `self-known` / `verified` / `need-review` status
 * - Writes missed questions back to `wordMastery` & `weeklyMistakeEvents`
 * - Stamps Adventure Map on pass and records a compact RunSummary in `runHistory`
 */
export function settleWeeklyOfficialExam(
  prev: PlayerState,
  input: SettleOfficialExamInput,
): SettleOfficialExamResult {
  const nowIso = input.nowIso ?? new Date().toISOString();
  const safeElapsed = Math.max(0, Math.min(7200, Math.round(input.elapsedSec || 0)));

  let autoTotalCount = 0;
  let autoCorrectCount = 0;
  let oralCount = 0;
  let oralPoints = 0;
  const oralQuestionIds: string[] = [];
  const subjectBreakdown: Partial<Record<ExamSubjectTag, WeeklyExamSubjectScore>> = {};

  // Track solo check performance per sourceQuestId (require all questions from that quest right)
  const soloQuestStats = new Map<string, { correct: number; total: number }>();
  const spellingOutcomes: { word: string; correct: boolean }[] = [];
  const mistakeEvents: NewMistakeEventInput[] = [];
  const seenFingerprints: string[] = [];

  let nextMastery = prev.wordMastery;
  let nextMathFacts = prev.mathFactMastery;
  const existingOralGrades: Record<string, OralGradeValue> = {
    ...(prev.weeklyExamHistory?.[input.weekKey]?.oralCheckGrades ?? {}),
  };

  for (const out of input.outcomes) {
    const q = out.question;
    seenFingerprints.push(q.fingerprint);

    const bucket = subjectBreakdown[q.subjectTag] ?? { correct: 0, total: 0 };

    if (q.format === 'oral-rubric') {
      oralCount += 1;
      const safeOralId = q.id.trim().slice(0, 80);
      if (isSafeRecordKey(safeOralId)) {
        oralQuestionIds.push(safeOralId);
      }
      if (out.oralGrade) {
        if (isSafeRecordKey(safeOralId)) {
          existingOralGrades[safeOralId] = out.oralGrade;
        }
        const pts = scoreOralValue(out.oralGrade);
        oralPoints += pts;
        bucket.total += 1;
        bucket.correct += pts;
      }
      if (bucket.total > 0) {
        subjectBreakdown[q.subjectTag] = bucket;
      }
      continue;
    }

    autoTotalCount += 1;
    bucket.total += 1;
    if (out.correct) {
      autoCorrectCount += 1;
      bucket.correct += 1;
    }
    subjectBreakdown[q.subjectTag] = bucket;

    if (q.sourceQuestId && prev.pendingSoloChecks?.[q.sourceQuestId]) {
      const stat = soloQuestStats.get(q.sourceQuestId) ?? { correct: 0, total: 0 };
      stat.total += 1;
      if (out.correct) stat.correct += 1;
      soloQuestStats.set(q.sourceQuestId, stat);
    }

    if (q.masteryRef?.kind === 'word') {
      nextMastery = recordWordOutcome(nextMastery, {
        word: q.masteryRef.word,
        subjectId: q.masteryRef.subjectId,
        tier: q.masteryRef.tier,
        outcome: out.correct ? 'clean' : 'missed',
        nowIso,
      });
    } else if (q.masteryRef?.kind === 'spelling') {
      spellingOutcomes.push({ word: q.masteryRef.word, correct: out.correct });
      nextMastery = recordWordOutcome(nextMastery, {
        word: q.masteryRef.word,
        subjectId: 'english',
        tier: q.tier ?? 3,
        outcome: out.correct ? 'clean' : 'missed',
        nowIso,
      });
    } else if (q.masteryRef?.kind === 'math-fact') {
      const factKey = getFactHeatmapKey(q.masteryRef.a, q.masteryRef.b);
      nextMathFacts = recordFactAttempt(
        nextMathFacts,
        factKey,
        out.correct,
        out.correct ? 3200 : 8000,
      );
    }

    if (!out.correct) {
      mistakeEvents.push({
        subjectTag: q.subjectTag,
        sourceQuestId: q.sourceQuestId ?? `exam-${q.subjectTag}`,
        itemKey:
          q.masteryRef?.kind === 'word'
            ? q.masteryRef.word
            : q.masteryRef?.kind === 'spelling'
              ? q.masteryRef.word
              : q.masteryRef?.kind === 'math-fact'
                ? getFactHeatmapKey(q.masteryRef.a, q.masteryRef.b)
                : q.id,
        label: q.sourceBadgeZh,
        tier: q.tier,
      });
    }
  }

  // Compute score: include graded oral items; ungraded oral items are excluded from denominator until parent grades them
  const gradedOralCount = input.outcomes.filter(
    (o) => o.question.format === 'oral-rubric' && Boolean(o.oralGrade),
  ).length;
  const totalCount = autoTotalCount + gradedOralCount;
  const correctPoints = autoCorrectCount + oralPoints;
  const scorePct =
    totalCount > 0 ? Math.min(100, Math.round((correctPoints / totalCount) * 100)) : 0;

  const ungradedOralCount = Math.max(0, oralCount - gradedOralCount);
  const passed = totalCount > 0 && scorePct >= input.config.passThresholdPct;
  const crown = passed && scorePct >= input.config.crownThresholdPct;
  const effortQualified =
    !passed &&
    ungradedOralCount === 0 &&
    totalCount > 0 &&
    scorePct >= WEEKLY_EXAM_EFFORT_THRESHOLD_PCT;

  const prevRecord = prev.weeklyExamHistory?.[input.weekKey];
  const alreadyClaimedPass = Boolean(prevRecord?.rewardClaimedAt);
  const alreadyClaimedEffort = Boolean(prevRecord?.effortRewardClaimedAt);
  const alreadyClaimedCrown = Boolean(prevRecord?.crownBonusClaimedAt);

  const firstPassThisWeek = passed && !alreadyClaimedPass;
  const firstEffortThisWeek = effortQualified && !alreadyClaimedPass && !alreadyClaimedEffort;
  const firstCrownThisWeek = crown && !alreadyClaimedCrown;

  const passTokensDelta = alreadyClaimedEffort
    ? Math.max(0, WEEKLY_EXAM_PASS_TOKENS - WEEKLY_EXAM_EFFORT_TOKENS)
    : WEEKLY_EXAM_PASS_TOKENS;
  const passDustDelta = alreadyClaimedEffort
    ? Math.max(0, WEEKLY_EXAM_PASS_STAR_DUST - WEEKLY_EXAM_EFFORT_STAR_DUST)
    : WEEKLY_EXAM_PASS_STAR_DUST;

  const tokensAwarded = firstPassThisWeek
    ? passTokensDelta
    : firstEffortThisWeek
      ? WEEKLY_EXAM_EFFORT_TOKENS
      : 0;
  const starDustAwarded =
    (firstPassThisWeek ? passDustDelta : firstEffortThisWeek ? WEEKLY_EXAM_EFFORT_STAR_DUST : 0) +
    (firstCrownThisWeek ? WEEKLY_EXAM_CROWN_STAR_DUST : 0);

  const attempt: WeeklyExamAttemptSummary = {
    id: `wexam-${input.weekKey}-${Date.now().toString(36)}`,
    mode: 'official',
    completedAt: nowIso,
    scorePct,
    correctCount: Math.round(correctPoints * 10) / 10,
    totalCount,
    autoCorrectCount,
    autoTotalCount,
    oralCount,
    ...(gradedOralCount > 0 ? { oralPoints } : {}),
    ...(oralQuestionIds.length > 0 ? { oralQuestionIds } : {}),
    elapsedSec: safeElapsed,
    timedOut: input.timedOut,
    passed,
    crown,
    subjectBreakdown,
  };

  const prevRetakeToday =
    prevRecord?.retakeTracker?.dateKey === input.todayKey
      ? prevRecord.retakeTracker.count
      : 0;

  const nextRecord: WeeklyExamRecord = {
    weekKey: input.weekKey,
    seed: input.seed + 1, // advance seed for next fresh retake
    config: input.config,
    attempts: mergeWeeklyExamAttempts(prevRecord?.attempts ?? [], attempt),
    bestScorePct: Math.max(prevRecord?.bestScorePct ?? 0, scorePct),
    ...(prevRecord?.passedAt || passed ? { passedAt: prevRecord?.passedAt ?? nowIso } : {}),
    ...(prevRecord?.crownAt || crown ? { crownAt: prevRecord?.crownAt ?? nowIso } : {}),
    ...(prevRecord?.effortRewardClaimedAt || firstEffortThisWeek
      ? { effortRewardClaimedAt: prevRecord?.effortRewardClaimedAt ?? nowIso }
      : {}),
    ...(prevRecord?.rewardClaimedAt || firstPassThisWeek
      ? { rewardClaimedAt: prevRecord?.rewardClaimedAt ?? nowIso }
      : {}),
    ...(prevRecord?.crownBonusClaimedAt || firstCrownThisWeek
      ? { crownBonusClaimedAt: prevRecord?.crownBonusClaimedAt ?? nowIso }
      : {}),
    retakeTracker: {
      dateKey: input.todayKey,
      count: prevRetakeToday + 1,
    },
    ...(prevRecord?.lastRemedialReviewAt
      ? { lastRemedialReviewAt: prevRecord.lastRemedialReviewAt }
      : {}),
    ...(Object.keys(existingOralGrades).length > 0 ? { oralCheckGrades: existingOralGrades } : {}),
  };

  const nextHistory = trimExamHistoryMap({
    ...(prev.weeklyExamHistory ?? {}),
    [input.weekKey]: nextRecord,
  });

  // Record a compact RunSummary so weekly activity logs reflect the exam
  const runUpdate = appendRunsWithArchive(
    prev,
    [
      {
        id: attempt.id,
        subjectId: prev.activeSubjectId ?? 'english',
        questSetId: `weekly-exam-${input.weekKey}`,
        questSetTitle: `每週把關考卷（${input.weekKey}）`,
        tokensEarned: tokensAwarded,
        maxCombo: autoCorrectCount,
        accuracyPct: scorePct,
        completedAt: nowIso,
        durationSec: safeElapsed,
      },
    ],
    DEFAULT_MAX_RUN_HISTORY,
  );

  let nextState: PlayerState = {
    ...prev,
    tokens: prev.tokens + tokensAwarded,
    starDust: (prev.starDust ?? 0) + starDustAwarded,
    wordMastery: nextMastery,
    ...(nextMathFacts ? { mathFactMastery: nextMathFacts } : {}),
    runHistory: runUpdate.runHistory,
    ...(runUpdate.archivedDailyLog ? { archivedDailyLog: runUpdate.archivedDailyLog } : {}),
    weeklyExamHistory: nextHistory,
  };

  // Graduate pendingSoloChecks when answered cleanly in the unassisted exam
  const clearedSoloCheckIds: string[] = [];
  for (const [questId, stat] of soloQuestStats.entries()) {
    if (stat.total > 0 && stat.correct === stat.total) {
      nextState = clearSoloCheckOnSoloPass(nextState, questId, false);
      clearedSoloCheckIds.push(questId);
    }
  }

  // Update Spelling verified / need-review flags
  const verifiedSpellingWords: string[] = [];
  if (spellingOutcomes.length > 0) {
    const spRes = applySpellingWordOutcomes(
      nextState,
      spellingOutcomes.map((o) => ({ word: o.word, firstTryCorrect: o.correct })),
      'spot-check',
      nowIso,
    );
    nextState = spRes.state;
    for (const o of spellingOutcomes) {
      if (o.correct) verifiedSpellingWords.push(o.word);
    }
  }

  // Record missed exam items for immediate remedial review paper generation
  if (mistakeEvents.length > 0) {
    nextState = recordWeeklyMistakeEvents(nextState, mistakeEvents, nowIso);
  }

  // Store seen fingerprints so retakes do not repeat questions
  nextState = appendSeenExamFingerprints(nextState, input.weekKey, seenFingerprints);

  // Stamp Adventure Map on passing weekly exam
  if (passed) {
    nextState = recordAdventureStamp(nextState, input.todayKey, 'weekly-exam');
  }

  return {
    state: nextState,
    attempt,
    tokensAwarded,
    starDustAwarded,
    firstPassThisWeek,
    firstCrownThisWeek,
    clearedSoloCheckIds,
    verifiedSpellingWords,
  };
}

/**
 * Pure helper: applies parent oral-rubric grading for Tier-3 OneStudy+ exam questions,
 * recomputes that official attempt's score, and safely awards the ONCE-PER-WEEK pass/crown
 * reward if oral points push the student over the threshold.
 * When a parent grades an oral checkpoint as `'miss'`, the corresponding OneStudy+ lesson
 * is flagged `'needs-review'` and logged into `weeklyMistakeEvents` so remedial review closes the loop.
 */
export function applyParentOralGrades(
  prev: PlayerState,
  weekKey: string,
  attemptId: string,
  grades: Record<string, OralGradeValue>,
  nowIso: string = new Date().toISOString(),
): {
  state: PlayerState;
  updatedAttempt: WeeklyExamAttemptSummary | null;
  tokensAwarded: number;
  starDustAwarded: number;
} {
  const rec = prev.weeklyExamHistory?.[weekKey];
  if (!rec) {
    return { state: prev, updatedAttempt: null, tokensAwarded: 0, starDustAwarded: 0 };
  }
  const idx = rec.attempts.findIndex((a) => a.id === attemptId && a.mode === 'official');
  if (idx < 0) {
    return { state: prev, updatedAttempt: null, tokensAwarded: 0, starDustAwarded: 0 };
  }

  const target = rec.attempts[idx];
  const allowedOralIds =
    target.oralQuestionIds && target.oralQuestionIds.length > 0
      ? new Set(target.oralQuestionIds)
      : null;

  const prevGrades = rec.oralCheckGrades ?? {};
  const cleanGrades: Record<string, OralGradeValue> = {
    ...prevGrades,
  };
  const newlyMissedOralIds: string[] = [];
  for (const [qid, val] of Object.entries(grades)) {
    const safeKey = qid.trim().slice(0, 80);
    if (!isSafeRecordKey(safeKey)) continue;
    if (allowedOralIds && !allowedOralIds.has(safeKey)) continue;
    if (val === 'pass' || val === 'partial' || val === 'miss') {
      if (val === 'miss' && prevGrades[safeKey] !== 'miss') {
        newlyMissedOralIds.push(safeKey);
      }
      cleanGrades[safeKey] = val;
    }
  }

  const scopedOralValues: OralGradeValue[] = [];
  if (target.oralQuestionIds && target.oralQuestionIds.length > 0) {
    for (const qid of target.oralQuestionIds) {
      const g = cleanGrades[qid];
      if (g === 'pass' || g === 'partial' || g === 'miss') {
        scopedOralValues.push(g);
      }
    }
  } else {
    for (const [qid, val] of Object.entries(grades)) {
      const safeKey = qid.trim().slice(0, 80);
      if (!isSafeRecordKey(safeKey)) continue;
      if (val === 'pass' || val === 'partial' || val === 'miss') {
        scopedOralValues.push(val);
      }
    }
  }
  const gradedCount = Math.min(target.oralCount, scopedOralValues.length);
  const oralPoints = scopedOralValues
    .slice(0, target.oralCount)
    .reduce((sum, g) => sum + scoreOralValue(g), 0);

  const prevGradedOral = Math.max(0, target.totalCount - target.autoTotalCount);
  const prevOralPoints = target.oralPoints ?? 0;
  const nextSubjectBreakdown: Partial<Record<ExamSubjectTag, WeeklyExamSubjectScore>> = {
    ...target.subjectBreakdown,
  };
  if (gradedCount > 0) {
    const prevOs = target.subjectBreakdown.onestudy ?? { correct: 0, total: 0 };
    const autoOsTotal = Math.max(0, prevOs.total - prevGradedOral);
    const autoOsCorrect = Math.max(0, prevOs.correct - prevOralPoints);
    nextSubjectBreakdown.onestudy = {
      correct: Math.round((autoOsCorrect + oralPoints) * 10) / 10,
      total: autoOsTotal + gradedCount,
    };
  }

  const totalCount = target.autoTotalCount + gradedCount;
  const correctPoints = target.autoCorrectCount + oralPoints;
  const scorePct =
    totalCount > 0 ? Math.min(100, Math.round((correctPoints / totalCount) * 100)) : target.scorePct;
  const passed = totalCount > 0 && scorePct >= rec.config.passThresholdPct;
  const crown = passed && scorePct >= rec.config.crownThresholdPct;

  const updatedAttempt: WeeklyExamAttemptSummary = {
    ...target,
    scorePct,
    correctCount: Math.round(correctPoints * 10) / 10,
    totalCount,
    oralPoints,
    passed,
    crown,
    subjectBreakdown: nextSubjectBreakdown,
  };

  const ungradedOralCount = Math.max(0, target.oralCount - gradedCount);
  const firstPass = passed && !rec.rewardClaimedAt;
  const alreadyClaimedEffort = Boolean(rec.effortRewardClaimedAt);
  const effortQualified =
    !passed &&
    ungradedOralCount === 0 &&
    totalCount > 0 &&
    scorePct >= WEEKLY_EXAM_EFFORT_THRESHOLD_PCT;
  const firstEffort = effortQualified && !rec.rewardClaimedAt && !alreadyClaimedEffort;
  const firstCrown = crown && !rec.crownBonusClaimedAt;

  const passTokensDelta = alreadyClaimedEffort
    ? Math.max(0, WEEKLY_EXAM_PASS_TOKENS - WEEKLY_EXAM_EFFORT_TOKENS)
    : WEEKLY_EXAM_PASS_TOKENS;
  const passDustDelta = alreadyClaimedEffort
    ? Math.max(0, WEEKLY_EXAM_PASS_STAR_DUST - WEEKLY_EXAM_EFFORT_STAR_DUST)
    : WEEKLY_EXAM_PASS_STAR_DUST;

  const tokensAwarded = firstPass
    ? passTokensDelta
    : firstEffort
      ? WEEKLY_EXAM_EFFORT_TOKENS
      : 0;
  const starDustAwarded =
    (firstPass ? passDustDelta : firstEffort ? WEEKLY_EXAM_EFFORT_STAR_DUST : 0) +
    (firstCrown ? WEEKLY_EXAM_CROWN_STAR_DUST : 0);

  const nextAttempts = rec.attempts.map((a, i) => (i === idx ? updatedAttempt : a));
  const nextRecord: WeeklyExamRecord = {
    ...rec,
    attempts: nextAttempts,
    bestScorePct: Math.max(rec.bestScorePct, scorePct),
    ...(rec.passedAt || passed ? { passedAt: rec.passedAt ?? nowIso } : {}),
    ...(rec.crownAt || crown ? { crownAt: rec.crownAt ?? nowIso } : {}),
    ...(rec.effortRewardClaimedAt || firstEffort
      ? { effortRewardClaimedAt: rec.effortRewardClaimedAt ?? nowIso }
      : {}),
    ...(rec.rewardClaimedAt || firstPass ? { rewardClaimedAt: rec.rewardClaimedAt ?? nowIso } : {}),
    ...(rec.crownBonusClaimedAt || firstCrown
      ? { crownBonusClaimedAt: rec.crownBonusClaimedAt ?? nowIso }
      : {}),
    oralCheckGrades: cleanGrades,
  };

  const nextRunHistory = prev.runHistory.map((r) =>
    r.id === attemptId
      ? {
          ...r,
          accuracyPct: scorePct,
          tokensEarned: r.tokensEarned + tokensAwarded,
        }
      : r,
  );

  // Close feedback loop: flag missed OneStudy+ oral lessons back to 'needs-review'
  // and record a weekly mistake event so parents & remedial review surface the gap.
  const oralMistakeEvents: NewMistakeEventInput[] = [];
  let nextExternalCourses = prev.externalCourses;
  if (newlyMissedOralIds.length > 0) {
    const matchedIds = new Set<string>();
    if (prev.externalCourses && prev.externalCourses.length > 0) {
      let coursesChanged = false;
      const clonedCourses = prev.externalCourses.map((course) => {
        let lessonsChanged = false;
        const nextLessons = course.lessons.map((lesson) => {
          const prefix = `exam-oral-${course.id}-${lesson.id}-`;
          const hitIds = newlyMissedOralIds.filter(
            (id) => id.startsWith(prefix) && /^\d+$/.test(id.slice(prefix.length)),
          );
          if (hitIds.length === 0) return lesson;
          for (const hitId of hitIds) {
            matchedIds.add(hitId);
            oralMistakeEvents.push({
              subjectTag: 'onestudy',
              sourceQuestId: `ext:${course.id}:${lesson.id}`,
              itemKey: hitId,
              label: `OneStudy+ 口述檢核 · ${lesson.title.slice(0, 18)}`,
            });
          }
          if (lesson.reviewStatus === 'needs-review') return lesson;
          lessonsChanged = true;
          return { ...lesson, reviewStatus: 'needs-review' as const };
        });
        if (!lessonsChanged) return course;
        coursesChanged = true;
        return { ...course, lessons: nextLessons };
      });
      if (coursesChanged) {
        nextExternalCourses = clonedCourses;
      }
    }
    for (const qid of newlyMissedOralIds) {
      if (matchedIds.has(qid)) continue;
      oralMistakeEvents.push({
        subjectTag: 'onestudy',
        sourceQuestId: 'onestudy-oral',
        itemKey: qid,
        label: 'OneStudy+ 口述檢核待補強',
      });
    }
  }

  let nextState: PlayerState = {
    ...prev,
    tokens: prev.tokens + tokensAwarded,
    starDust: (prev.starDust ?? 0) + starDustAwarded,
    runHistory: nextRunHistory,
    ...(nextExternalCourses !== prev.externalCourses
      ? { externalCourses: nextExternalCourses }
      : {}),
    weeklyExamHistory: {
      ...(prev.weeklyExamHistory ?? {}),
      [weekKey]: nextRecord,
    },
  };
  if (oralMistakeEvents.length > 0) {
    nextState = recordWeeklyMistakeEvents(nextState, oralMistakeEvents, nowIso);
  }
  if (firstPass) {
    const dt = Number.isFinite(Date.parse(nowIso)) ? new Date(nowIso) : new Date();
    nextState = recordAdventureStamp(nextState, getLocalDateKey(dt), 'weekly-exam');
  }

  return {
    state: nextState,
    updatedAttempt,
    tokensAwarded,
    starDustAwarded,
  };
}

/**
 * Pure settlement for Pre-Exam Targeted Review Paper:
 * - Updates `wordMastery`, `mathFactMastery`, and Spelling flags using genuine first-try outcomes
 * - Records fingerprints so the Official Weekly Exam will NOT repeat Pool A review items
 * - Marks `lastRemedialReviewAt` (unlocks fresh confidence before official retake)
 * - Grants 0 extra tokens to prevent farming while preserving genuine learning progress
 */
export function settlePreExamReviewPaper(
  prev: PlayerState,
  input: {
    weekKey: string;
    seed: number;
    config: WeeklyExamConfig;
    outcomes: readonly { question: ExamQuestion; firstTryCorrect: boolean }[];
    elapsedSec: number;
    nowIso?: string;
  },
): { state: PlayerState; healedCount: number; accuracyPct: number } {
  const nowIso = input.nowIso ?? new Date().toISOString();
  const safeElapsed = Math.max(0, Math.min(7200, Math.round(input.elapsedSec || 0)));

  let nextMastery = prev.wordMastery;
  let nextMathFacts = prev.mathFactMastery;
  let healedCount = 0;
  const fingerprints: string[] = [];
  const spellingOutcomes: { word: string; correct: boolean }[] = [];
  const mistakeEvents: NewMistakeEventInput[] = [];
  const subjectBreakdown: Partial<Record<ExamSubjectTag, WeeklyExamSubjectScore>> = {};

  for (const out of input.outcomes) {
    const q = out.question;
    fingerprints.push(q.fingerprint);
    const bucket = subjectBreakdown[q.subjectTag] ?? { correct: 0, total: 0 };
    bucket.total += 1;
    if (out.firstTryCorrect) bucket.correct += 1;
    subjectBreakdown[q.subjectTag] = bucket;

    if (q.masteryRef?.kind === 'word') {
      nextMastery = recordWordOutcome(nextMastery, {
        word: q.masteryRef.word,
        subjectId: q.masteryRef.subjectId,
        tier: q.masteryRef.tier,
        outcome: out.firstTryCorrect ? 'clean' : 'missed',
        nowIso,
      });
      if (out.firstTryCorrect) healedCount += 1;
    } else if (q.masteryRef?.kind === 'spelling') {
      spellingOutcomes.push({ word: q.masteryRef.word, correct: out.firstTryCorrect });
      if (out.firstTryCorrect) healedCount += 1;
    } else if (q.masteryRef?.kind === 'math-fact') {
      const factKey = getFactHeatmapKey(q.masteryRef.a, q.masteryRef.b);
      nextMathFacts = recordFactAttempt(
        nextMathFacts,
        factKey,
        out.firstTryCorrect,
        out.firstTryCorrect ? 3200 : 8000,
      );
      if (out.firstTryCorrect) healedCount += 1;
    }

    if (!out.firstTryCorrect) {
      mistakeEvents.push({
        subjectTag: q.subjectTag,
        sourceQuestId: q.sourceQuestId ?? `exam-review-${q.subjectTag}`,
        itemKey:
          q.masteryRef?.kind === 'word'
            ? q.masteryRef.word
            : q.masteryRef?.kind === 'spelling'
              ? q.masteryRef.word
              : q.masteryRef?.kind === 'math-fact'
                ? getFactHeatmapKey(q.masteryRef.a, q.masteryRef.b)
                : q.id,
        label: q.sourceBadgeZh,
        tier: q.tier,
      });
    }
  }

  const totalCount = input.outcomes.length;
  const firstTryCount = input.outcomes.filter((o) => o.firstTryCorrect).length;
  const accuracyPct = totalCount > 0 ? Math.round((firstTryCount / totalCount) * 100) : 100;

  const prevRecord = prev.weeklyExamHistory?.[input.weekKey];
  const reviewSummary: WeeklyExamAttemptSummary = {
    id: `wrev-${input.weekKey}-${Date.now().toString(36)}`,
    mode: 'review',
    completedAt: nowIso,
    scorePct: accuracyPct,
    correctCount: firstTryCount,
    totalCount,
    autoCorrectCount: firstTryCount,
    autoTotalCount: totalCount,
    oralCount: 0,
    elapsedSec: safeElapsed,
    timedOut: false,
    passed: true,
    crown: false,
    subjectBreakdown,
  };

  const nextRecord: WeeklyExamRecord = {
    weekKey: input.weekKey,
    seed: prevRecord?.seed ?? input.seed,
    config: prevRecord?.config ?? input.config,
    attempts: mergeWeeklyExamAttempts(prevRecord?.attempts ?? [], reviewSummary),
    bestScorePct: prevRecord?.bestScorePct ?? 0,
    ...(prevRecord?.passedAt ? { passedAt: prevRecord.passedAt } : {}),
    ...(prevRecord?.crownAt ? { crownAt: prevRecord.crownAt } : {}),
    ...(prevRecord?.effortRewardClaimedAt
      ? { effortRewardClaimedAt: prevRecord.effortRewardClaimedAt }
      : {}),
    ...(prevRecord?.rewardClaimedAt ? { rewardClaimedAt: prevRecord.rewardClaimedAt } : {}),
    ...(prevRecord?.crownBonusClaimedAt
      ? { crownBonusClaimedAt: prevRecord.crownBonusClaimedAt }
      : {}),
    ...(prevRecord?.retakeTracker ? { retakeTracker: prevRecord.retakeTracker } : {}),
    lastRemedialReviewAt: nowIso,
    ...(prevRecord?.oralCheckGrades ? { oralCheckGrades: prevRecord.oralCheckGrades } : {}),
  };

  let nextState: PlayerState = {
    ...prev,
    wordMastery: nextMastery,
    ...(nextMathFacts ? { mathFactMastery: nextMathFacts } : {}),
    weeklyExamHistory: trimExamHistoryMap({
      ...(prev.weeklyExamHistory ?? {}),
      [input.weekKey]: nextRecord,
    }),
  };

  if (spellingOutcomes.length > 0) {
    const spRes = applySpellingWordOutcomes(
      nextState,
      spellingOutcomes.map((o) => ({ word: o.word, firstTryCorrect: o.correct })),
      'review-focus',
      nowIso,
    );
    nextState = spRes.state;
  }

  if (mistakeEvents.length > 0) {
    nextState = recordWeeklyMistakeEvents(nextState, mistakeEvents, nowIso);
  }

  nextState = appendSeenExamFingerprints(nextState, input.weekKey, fingerprints);
  return { state: nextState, healedCount, accuracyPct };
}

export function addCustomExamQuestions(
  state: PlayerState,
  incoming: readonly CustomExamQuestion[],
): { state: PlayerState; addedCount: number } {
  if (incoming.length === 0) return { state, addedCount: 0 };
  const existing = state.customExamQuestions ?? [];
  const seenPrompts = new Set(
    existing.map((q) => `${q.subjectTag}|${q.prompt.trim().toLowerCase()}`),
  );
  const toAdd: CustomExamQuestion[] = [];
  for (const q of incoming) {
    const key = `${q.subjectTag}|${q.prompt.trim().toLowerCase()}`;
    if (seenPrompts.has(key)) continue;
    seenPrompts.add(key);
    toAdd.push(q);
  }
  if (toAdd.length === 0) return { state, addedCount: 0 };
  const merged = [...toAdd, ...existing].slice(0, MAX_CUSTOM_EXAM_QUESTIONS);
  return {
    state: {
      ...state,
      customExamQuestions: merged,
    },
    addedCount: toAdd.length,
  };
}

export function deleteCustomExamQuestion(state: PlayerState, questionId: string): PlayerState {
  const existing = state.customExamQuestions;
  if (!existing || existing.length === 0) return state;
  const next = existing.filter((q) => q.id !== questionId);
  if (next.length === existing.length) return state;
  if (next.length === 0) {
    const rest = { ...state };
    delete rest.customExamQuestions;
    return rest;
  }
  return {
    ...state,
    customExamQuestions: next,
  };
}

export function countPassedExamWeeks(state: Pick<PlayerState, 'weeklyExamHistory'>): number {
  const hist = state.weeklyExamHistory;
  if (!hist) return 0;
  return Object.values(hist).filter((r) => Boolean(r.passedAt)).length;
}

export function countCrownExamWeeks(state: Pick<PlayerState, 'weeklyExamHistory'>): number {
  const hist = state.weeklyExamHistory;
  if (!hist) return 0;
  return Object.values(hist).filter((r) => Boolean(r.crownAt)).length;
}

// ── Strict Persistence Sanitizers (imported by repository.ts) ────────────────

function sanitizeTierOpt(raw: unknown): DifficultyTier | undefined {
  if (raw === 1 || raw === 2 || raw === 3 || raw === 4 || raw === 5) return raw;
  return undefined;
}

function sanitizeIsoOpt(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed || !Number.isFinite(Date.parse(trimmed))) return undefined;
  return trimmed.slice(0, 40);
}

export function sanitizeWeeklyExamConfig(raw: unknown): WeeklyExamConfig | undefined {
  if (!isRecord(raw)) return undefined;
  const qc = WEEKLY_EXAM_QUESTION_COUNTS.includes(raw.questionCount as 20)
    ? (raw.questionCount as WeeklyExamConfig['questionCount'])
    : DEFAULT_WEEKLY_EXAM_CONFIG.questionCount;
  const tl = WEEKLY_EXAM_TIME_LIMITS.includes(raw.timeLimitMinutes as 15)
    ? (raw.timeLimitMinutes as WeeklyExamConfig['timeLimitMinutes'])
    : DEFAULT_WEEKLY_EXAM_CONFIG.timeLimitMinutes;
  const pass = WEEKLY_EXAM_PASS_THRESHOLDS.includes(raw.passThresholdPct as 80)
    ? (raw.passThresholdPct as WeeklyExamConfig['passThresholdPct'])
    : DEFAULT_WEEKLY_EXAM_CONFIG.passThresholdPct;
  const crownRaw = WEEKLY_EXAM_CROWN_THRESHOLDS.includes(raw.crownThresholdPct as 95)
    ? (raw.crownThresholdPct as WeeklyExamConfig['crownThresholdPct'])
    : DEFAULT_WEEKLY_EXAM_CONFIG.crownThresholdPct;
  return {
    questionCount: qc,
    timeLimitMinutes: tl,
    passThresholdPct: pass,
    crownThresholdPct: crownRaw <= pass ? 95 : crownRaw,
    includeOneStudy: raw.includeOneStudy !== false,
    includeSoloChecks: raw.includeSoloChecks !== false,
    includeSpellingSelfKnown: raw.includeSpellingSelfKnown !== false,
  };
}

function sanitizeAttemptSummary(raw: unknown): WeeklyExamAttemptSummary | null {
  if (!isRecord(raw) || typeof raw.id !== 'string' || !raw.id.trim()) return null;
  const completedAt = sanitizeIsoOpt(raw.completedAt);
  if (!completedAt) return null;
  const mode: ExamMode = raw.mode === 'review' ? 'review' : 'official';
  const totalCount =
    typeof raw.totalCount === 'number' && Number.isFinite(raw.totalCount)
      ? Math.max(0, Math.min(100, Math.floor(raw.totalCount)))
      : 0;
  const correctCount =
    typeof raw.correctCount === 'number' && Number.isFinite(raw.correctCount)
      ? Math.max(0, Math.min(totalCount, Math.round(raw.correctCount * 10) / 10))
      : 0;
  const scorePct =
    typeof raw.scorePct === 'number' && Number.isFinite(raw.scorePct)
      ? Math.max(0, Math.min(100, Math.round(raw.scorePct)))
      : 0;
  const autoTotalCount =
    typeof raw.autoTotalCount === 'number' && Number.isFinite(raw.autoTotalCount)
      ? Math.max(0, Math.min(100, Math.floor(raw.autoTotalCount)))
      : totalCount;
  const autoCorrectCount =
    typeof raw.autoCorrectCount === 'number' && Number.isFinite(raw.autoCorrectCount)
      ? Math.max(0, Math.min(autoTotalCount, Math.floor(raw.autoCorrectCount)))
      : Math.min(autoTotalCount, Math.floor(correctCount));
  const oralCount =
    typeof raw.oralCount === 'number' && Number.isFinite(raw.oralCount)
      ? Math.max(0, Math.min(10, Math.floor(raw.oralCount)))
      : 0;
  const oralPoints =
    typeof raw.oralPoints === 'number' && Number.isFinite(raw.oralPoints)
      ? Math.max(0, Math.min(oralCount, Math.round(raw.oralPoints * 10) / 10))
      : undefined;
  const elapsedSec =
    typeof raw.elapsedSec === 'number' && Number.isFinite(raw.elapsedSec)
      ? Math.max(0, Math.min(7200, Math.round(raw.elapsedSec)))
      : 0;

  const subjectBreakdown: Partial<Record<ExamSubjectTag, WeeklyExamSubjectScore>> = {};
  if (isRecord(raw.subjectBreakdown)) {
    for (const [tag, val] of Object.entries(raw.subjectBreakdown)) {
      if (!VALID_TAG_SET.has(tag) || !isRecord(val)) continue;
      const t =
        typeof val.total === 'number' && Number.isFinite(val.total)
          ? Math.max(0, Math.min(100, Math.floor(val.total)))
          : 0;
      const c =
        typeof val.correct === 'number' && Number.isFinite(val.correct)
          ? Math.max(0, Math.min(t, Math.round(val.correct * 10) / 10))
          : 0;
      if (t > 0) {
        subjectBreakdown[tag as ExamSubjectTag] = { correct: c, total: t };
      }
    }
  }

  const oralQuestionIds = Array.isArray(raw.oralQuestionIds)
    ? Array.from(
        new Set(
          raw.oralQuestionIds
            .filter((x): x is string => typeof x === 'string' && isSafeRecordKey(x))
            .map((x) => x.trim().slice(0, 80)),
        ),
      ).slice(0, 10)
    : undefined;

  return {
    id: raw.id.trim().slice(0, 64),
    mode,
    completedAt,
    scorePct,
    correctCount,
    totalCount,
    autoCorrectCount,
    autoTotalCount,
    oralCount,
    ...(oralPoints !== undefined ? { oralPoints } : {}),
    ...(oralQuestionIds && oralQuestionIds.length > 0 ? { oralQuestionIds } : {}),
    elapsedSec,
    timedOut: Boolean(raw.timedOut),
    passed: Boolean(raw.passed),
    crown: Boolean(raw.crown),
    subjectBreakdown,
  };
}

export function sanitizeWeeklyExamHistory(
  raw: unknown,
): Record<string, WeeklyExamRecord> | undefined {
  if (!isRecord(raw)) return undefined;
  const out: Record<string, WeeklyExamRecord> = {};
  const entries = Object.entries(raw)
    .filter(([wk]) => ISO_WEEK_KEY_RE.test(wk))
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-MAX_WEEKLY_EXAM_WEEKS);

  for (const [wk, val] of entries) {
    if (!isRecord(val)) continue;
    const cfg = sanitizeWeeklyExamConfig(val.config) ?? { ...DEFAULT_WEEKLY_EXAM_CONFIG };
    const seed =
      typeof val.seed === 'number' && Number.isFinite(val.seed) && val.seed >= 0
        ? Math.floor(val.seed) >>> 0
        : weekSeedFromKey(wk);
    const parsedAttempts = Array.isArray(val.attempts)
      ? val.attempts
          .map(sanitizeAttemptSummary)
          .filter((a): a is WeeklyExamAttemptSummary => Boolean(a))
      : [];
    const attempts = [
      ...parsedAttempts.filter((a) => a.mode === 'official').slice(0, MAX_ATTEMPTS_PER_WEEK),
      ...parsedAttempts.filter((a) => a.mode === 'review').slice(0, 6),
    ].sort((a, b) => b.completedAt.localeCompare(a.completedAt));
    const bestScorePct =
      typeof val.bestScorePct === 'number' && Number.isFinite(val.bestScorePct)
        ? Math.max(0, Math.min(100, Math.round(val.bestScorePct)))
        : attempts.reduce((m, a) => (a.mode === 'official' ? Math.max(m, a.scorePct) : m), 0);

    const passedAt = sanitizeIsoOpt(val.passedAt);
    const crownAt = sanitizeIsoOpt(val.crownAt);
    const effortRewardClaimedAt = sanitizeIsoOpt(val.effortRewardClaimedAt);
    const rewardClaimedAt = sanitizeIsoOpt(val.rewardClaimedAt);
    const crownBonusClaimedAt = sanitizeIsoOpt(val.crownBonusClaimedAt);
    const lastRemedialReviewAt = sanitizeIsoOpt(val.lastRemedialReviewAt);

    let retakeTracker: WeeklyExamRecord['retakeTracker'];
    if (
      isRecord(val.retakeTracker) &&
      typeof val.retakeTracker.dateKey === 'string' &&
      DATE_KEY_RE.test(val.retakeTracker.dateKey) &&
      typeof val.retakeTracker.count === 'number' &&
      Number.isFinite(val.retakeTracker.count)
    ) {
      retakeTracker = {
        dateKey: val.retakeTracker.dateKey,
        count: Math.max(0, Math.min(20, Math.floor(val.retakeTracker.count))),
      };
    }

    let oralCheckGrades: Record<string, OralGradeValue> | undefined;
    if (isRecord(val.oralCheckGrades)) {
      const cleanedGrades: Record<string, OralGradeValue> = {};
      let cnt = 0;
      for (const [k, v] of Object.entries(val.oralCheckGrades)) {
        if (cnt >= 16) break;
        const safeKey = k.trim().slice(0, 80);
        if (!isSafeRecordKey(safeKey)) continue;
        if (v === 'pass' || v === 'partial' || v === 'miss') {
          cleanedGrades[safeKey] = v;
          cnt += 1;
        }
      }
      if (cnt > 0) oralCheckGrades = cleanedGrades;
    }

    out[wk] = {
      weekKey: wk,
      seed,
      config: cfg,
      attempts,
      bestScorePct,
      ...(passedAt ? { passedAt } : {}),
      ...(crownAt ? { crownAt } : {}),
      ...(effortRewardClaimedAt ? { effortRewardClaimedAt } : {}),
      ...(rewardClaimedAt ? { rewardClaimedAt } : {}),
      ...(crownBonusClaimedAt ? { crownBonusClaimedAt } : {}),
      ...(retakeTracker ? { retakeTracker } : {}),
      ...(lastRemedialReviewAt ? { lastRemedialReviewAt } : {}),
      ...(oralCheckGrades ? { oralCheckGrades } : {}),
    };
  }

  return Object.keys(out).length > 0 ? out : undefined;
}

export function sanitizeCustomExamQuestions(raw: unknown): CustomExamQuestion[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: CustomExamQuestion[] = [];
  const seenIds = new Set<string>();
  for (const item of raw) {
    if (out.length >= MAX_CUSTOM_EXAM_QUESTIONS) break;
    if (!isRecord(item)) continue;
    if (
      typeof item.id !== 'string' ||
      typeof item.prompt !== 'string' ||
      typeof item.explanation !== 'string' ||
      !Array.isArray(item.choices) ||
      item.choices.length !== 4
    ) {
      continue;
    }
    const cleanId = item.id.trim().slice(0, 64);
    const cleanPrompt = item.prompt.trim().slice(0, 260);
    const cleanExp = item.explanation.trim().slice(0, 260);
    if (!cleanId || !cleanPrompt || !cleanExp || seenIds.has(cleanId)) continue;
    if (typeof item.subjectTag !== 'string' || !VALID_TAG_SET.has(item.subjectTag)) continue;
    const cleanChoices = item.choices.map((c) =>
      typeof c === 'string' ? c.trim().slice(0, 120) : '',
    );
    if (cleanChoices.some((c) => !c) || new Set(cleanChoices).size !== 4) continue;
    const ci = item.correctIndex;
    if (ci !== 0 && ci !== 1 && ci !== 2 && ci !== 3) continue;

    seenIds.add(cleanId);
    const tier = sanitizeTierOpt(item.tier);
    const weekKey =
      typeof item.weekKey === 'string' && ISO_WEEK_KEY_RE.test(item.weekKey)
        ? item.weekKey
        : undefined;
    const createdAt = sanitizeIsoOpt(item.createdAt) ?? new Date(0).toISOString();
    out.push({
      id: cleanId,
      ...(weekKey ? { weekKey } : {}),
      subjectTag: item.subjectTag as ExamSubjectTag,
      ...(tier ? { tier } : {}),
      ...(typeof item.externalCourseId === 'string' && item.externalCourseId.trim()
        ? { externalCourseId: item.externalCourseId.trim().slice(0, 80) }
        : {}),
      ...(typeof item.externalLessonId === 'string' && item.externalLessonId.trim()
        ? { externalLessonId: item.externalLessonId.trim().slice(0, 80) }
        : {}),
      ...(typeof item.lessonTitle === 'string' && item.lessonTitle.trim()
        ? { lessonTitle: item.lessonTitle.trim().slice(0, 100) }
        : {}),
      prompt: cleanPrompt,
      ...(typeof item.promptZhuyin === 'string' && item.promptZhuyin.trim()
        ? { promptZhuyin: item.promptZhuyin.trim().slice(0, 600) }
        : {}),
      choices: [cleanChoices[0], cleanChoices[1], cleanChoices[2], cleanChoices[3]],
      correctIndex: ci,
      explanation: cleanExp,
      createdAt,
    });
  }
  return out.length > 0 ? out : undefined;
}

export function sanitizeWeeklyMistakeEvents(raw: unknown): WeeklyMistakeEvent[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: WeeklyMistakeEvent[] = [];
  for (const item of raw) {
    if (out.length >= MAX_WEEKLY_MISTAKE_EVENTS) break;
    if (!isRecord(item)) continue;
    if (
      typeof item.dateKey !== 'string' ||
      !DATE_KEY_RE.test(item.dateKey) ||
      typeof item.weekKey !== 'string' ||
      !ISO_WEEK_KEY_RE.test(item.weekKey) ||
      typeof item.subjectTag !== 'string' ||
      !VALID_TAG_SET.has(item.subjectTag) ||
      typeof item.sourceQuestId !== 'string' ||
      typeof item.itemKey !== 'string'
    ) {
      continue;
    }
    const missedAt = sanitizeIsoOpt(item.missedAt);
    const sourceQuestId = item.sourceQuestId.trim().slice(0, 80);
    const itemKey = item.itemKey.trim().slice(0, 120);
    if (!missedAt || !sourceQuestId || !itemKey) continue;
    const tier = sanitizeTierOpt(item.tier);
    out.push({
      dateKey: item.dateKey,
      weekKey: item.weekKey,
      subjectTag: item.subjectTag as ExamSubjectTag,
      sourceQuestId,
      itemKey,
      ...(typeof item.label === 'string' && item.label.trim()
        ? { label: item.label.trim().slice(0, 80) }
        : {}),
      ...(tier ? { tier } : {}),
      missedAt,
    });
  }
  return out.length > 0 ? out : undefined;
}

export function sanitizeSeenExamFingerprints(
  raw: unknown,
): Record<string, string[]> | undefined {
  if (!isRecord(raw)) return undefined;
  const entries = Object.entries(raw)
    .filter(([wk]) => ISO_WEEK_KEY_RE.test(wk))
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-MAX_SEEN_FINGERPRINT_WEEKS);
  const out: Record<string, string[]> = {};
  for (const [wk, list] of entries) {
    if (!Array.isArray(list)) continue;
    const clean = Array.from(
      new Set(list.filter((f): f is string => typeof f === 'string' && FINGERPRINT_RE.test(f))),
    ).slice(0, MAX_FINGERPRINTS_PER_WEEK);
    if (clean.length > 0) {
      out[wk] = clean;
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}
