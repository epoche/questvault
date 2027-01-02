import type { FactMasteryEntry } from '../../core/types';

export type FactOperationMode = 'multiplication' | 'division' | 'addition' | 'subtraction';

export interface FactFluencyQuestion {
  id: string;
  mode: FactOperationMode;
  factKey: string; // e.g. "7x8" for 2..12 multiplication heatmap tracking
  prompt: string;
  correctAnswer: number;
  choices: number[];
  hint: string;
}

export type HeatmapCellStatus = 'unseen' | 'needs-focus' | 'building' | 'mastered';

export const FACT_FLUENCY_DAILY_TOKEN_CAP = 60;
export const FACT_FLUENCY_ROUND_SIZE = 10;

export type FactHeatmapOp = 'multiplication' | 'division';

/**
 * Returns the canonical `mathFactMastery` key:
 * - `'multiplication'` (default): `'7x8'` (100% legacy save compatible)
 * - `'division'`: `'div:7x8'` (represents `56 ÷ 7 = 8`, kept independent from multiplication)
 */
export function getFactHeatmapKey(
  a: number,
  b: number,
  op: FactHeatmapOp = 'multiplication',
): string {
  return op === 'division' ? `div:${a}x${b}` : `${a}x${b}`;
}

export function classifyHeatmapCell(entry?: FactMasteryEntry): HeatmapCellStatus {
  if (!entry || entry.attempts <= 0) return 'unseen';
  const acc = entry.correct / entry.attempts;
  if (acc >= 0.85 && entry.avgMs <= 4200 && entry.attempts >= 2) return 'mastered';
  if (acc >= 0.65) return 'building';
  return 'needs-focus';
}

export function recordFactAttempt(
  map: Record<string, FactMasteryEntry> | undefined,
  factKey: string,
  correct: boolean,
  elapsedMs: number,
): Record<string, FactMasteryEntry> {
  const prev = map?.[factKey];
  const clampedMs = Math.max(250, Math.min(20_000, Math.round(elapsedMs)));
  const attempts = (prev?.attempts ?? 0) + 1;
  const nextCorrect = (prev?.correct ?? 0) + (correct ? 1 : 0);
  const nextAvgMs = prev
    ? Math.round((prev.avgMs * prev.attempts + clampedMs) / attempts)
    : clampedMs;
  return {
    ...(map ?? {}),
    [factKey]: { attempts, correct: nextCorrect, avgMs: nextAvgMs },
  };
}

function pickInt(min: number, max: number, rng: () => number): number {
  const r = Math.max(0, Math.min(0.999999, rng()));
  return min + Math.floor(r * (max - min + 1));
}

function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.max(0, Math.min(0.999999, rng())) * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildNumericChoices(
  answer: number,
  candidates: number[],
  rng: () => number,
): number[] {
  const set = new Set<number>([answer]);
  for (const c of candidates) {
    if (set.size >= 4) break;
    if (Number.isInteger(c) && c > 0 && c !== answer) {
      set.add(c);
    }
  }
  let offset = 1;
  while (set.size < 4) {
    const up = answer + offset;
    const down = answer - offset;
    if (up > 0 && !set.has(up)) set.add(up);
    if (set.size < 4 && down > 0 && !set.has(down)) set.add(down);
    offset += 1;
  }
  return shuffle(Array.from(set), rng);
}

/**
 * Picks a (a, b) pair in 2..12 with adaptive weighting:
 * needs-focus = 4x, building = 3x, unseen = 2x, mastered = 1x.
 */
function pickWeightedMultPair(
  mastery: Record<string, FactMasteryEntry> | undefined,
  rng: () => number,
  op: FactHeatmapOp = 'multiplication',
): [number, number] {
  const weighted: { a: number; b: number; w: number }[] = [];
  let totalWeight = 0;
  for (let a = 2; a <= 12; a += 1) {
    for (let b = 2; b <= 12; b += 1) {
      const status = classifyHeatmapCell(mastery?.[getFactHeatmapKey(a, b, op)]);
      const w =
        status === 'needs-focus'
          ? 4
          : status === 'building'
            ? 3
            : status === 'unseen'
              ? 2
              : 1;
      weighted.push({ a, b, w });
      totalWeight += w;
    }
  }
  let target = Math.max(0, Math.min(0.999999, rng())) * totalWeight;
  for (const item of weighted) {
    target -= item.w;
    if (target <= 0) return [item.a, item.b];
  }
  return [7, 8];
}

export function generateFactFluencyQuestion(
  mode: FactOperationMode,
  seq: number,
  mastery?: Record<string, FactMasteryEntry>,
  rng: () => number = Math.random,
): FactFluencyQuestion {
  if (mode === 'multiplication') {
    const [a, b] = pickWeightedMultPair(mastery, rng, 'multiplication');
    const ans = a * b;
    const key = getFactHeatmapKey(a, b, 'multiplication');
    return {
      id: `ff-mul-${seq}-${key}`,
      mode,
      factKey: key,
      prompt: `${a} × ${b} = ?`,
      correctAnswer: ans,
      choices: buildNumericChoices(
        ans,
        [a * (b + 1), a * (b - 1), (a + 1) * b, (a - 1) * b, ans + 10, ans - 10],
        rng,
      ),
      hint: `Think of ${a} groups of ${b}: ${a} × ${b} = ${ans}.`,
    };
  }

  if (mode === 'division') {
    const [a, b] = pickWeightedMultPair(mastery, rng, 'division');
    const dividend = a * b;
    const key = getFactHeatmapKey(a, b, 'division');
    return {
      id: `ff-div-${seq}-${a}x${b}`,
      mode,
      factKey: key,
      prompt: `${dividend} ÷ ${a} = ?`,
      correctAnswer: b,
      choices: buildNumericChoices(b, [b + 1, b - 1, b + 2, b - 2, a], rng),
      hint: `Inverse fact: ${a} × ${b} = ${dividend}, so ${dividend} ÷ ${a} = ${b}.`,
    };
  }

  if (mode === 'addition') {
    // Mental make-10 / two-digit carrying addition
    const a = pickInt(17, 79, rng);
    const b = pickInt(14, 68, rng);
    const ans = a + b;
    return {
      id: `ff-add-${seq}-${a}-${b}`,
      mode,
      factKey: `add-${a}+${b}`,
      prompt: `${a} + ${b} = ?`,
      correctAnswer: ans,
      choices: buildNumericChoices(ans, [ans + 10, ans - 10, ans + 1, ans - 1, ans + 2], rng),
      hint: `Add tens first, then ones: ${a} + ${b} = ${ans}.`,
    };
  }

  // subtraction: two-digit mental regrouping
  const b = pickInt(14, 58, rng);
  const diff = pickInt(15, 64, rng);
  const a = b + diff;
  return {
    id: `ff-sub-${seq}-${a}-${b}`,
    mode,
    factKey: `sub-${a}-${b}`,
    prompt: `${a} − ${b} = ?`,
    correctAnswer: diff,
    choices: buildNumericChoices(diff, [diff + 10, diff - 10, diff + 1, diff - 1, diff + 2], rng),
    hint: `Check with addition: ${diff} + ${b} = ${a}.`,
  };
}

export function buildFactFluencyRound(
  mode: FactOperationMode,
  mastery?: Record<string, FactMasteryEntry>,
  count = FACT_FLUENCY_ROUND_SIZE,
  rng: () => number = Math.random,
): FactFluencyQuestion[] {
  const round: FactFluencyQuestion[] = [];
  const usedPrompts = new Set<string>();
  let guard = 0;
  while (round.length < count && guard < count * 8) {
    guard += 1;
    const q = generateFactFluencyQuestion(mode, guard, mastery, rng);
    if (!usedPrompts.has(q.prompt)) {
      usedPrompts.add(q.prompt);
      round.push(q);
    }
  }
  return round;
}

export function calculateFactFluencyRawTokens(correctCount: number, total = 10): number {
  if (total <= 0 || correctCount <= 0) return 0;
  const acc = correctCount / total;
  const base = acc >= 0.9 ? 20 : acc >= 0.7 ? 15 : acc >= 0.5 ? 10 : 0;
  if (base === 0) return 0;
  return total >= FACT_FLUENCY_ROUND_SIZE
    ? base
    : Math.max(2, Math.round((base * total) / FACT_FLUENCY_ROUND_SIZE));
}

export interface RedMathFactStats {
  totalRedCount: number;
  multRedCount: number;
  divRedCount: number;
  redKeys: string[];
}

export function parseFactHeatmapKey(
  rawKey: string,
): { op: FactHeatmapOp; a: number; b: number } | null {
  const isDiv = rawKey.startsWith('div:');
  const body = isDiv ? rawKey.slice(4) : rawKey;
  const parts = body.split('x');
  if (parts.length !== 2) return null;
  const a = Number(parts[0]);
  const b = Number(parts[1]);
  if (!Number.isInteger(a) || !Number.isInteger(b) || a < 2 || a > 12 || b < 2 || b > 12) {
    return null;
  }
  return { op: isDiv ? 'division' : 'multiplication', a, b };
}

/**
 * Summarizes red (`needs-focus`) 2–12 multiplication & division facts from `mathFactMastery`,
 * ordered worst accuracy / slowest speed first.
 */
export function getRedMathFactStats(
  mastery?: Record<string, FactMasteryEntry>,
): RedMathFactStats {
  if (!mastery) {
    return { totalRedCount: 0, multRedCount: 0, divRedCount: 0, redKeys: [] };
  }
  const scored: { key: string; op: FactHeatmapOp; severity: number }[] = [];
  let multRedCount = 0;
  let divRedCount = 0;

  for (const [key, entry] of Object.entries(mastery)) {
    if (classifyHeatmapCell(entry) !== 'needs-focus') continue;
    const parsed = parseFactHeatmapKey(key);
    if (!parsed) continue;
    if (parsed.op === 'division') divRedCount += 1;
    else multRedCount += 1;
    const acc = entry.attempts > 0 ? entry.correct / entry.attempts : 0;
    const severity = Math.round((1 - acc) * 1000) + Math.min(200, Math.round(entry.avgMs / 50));
    scored.push({ key, op: parsed.op, severity });
  }

  scored.sort((x, y) => y.severity - x.severity || x.key.localeCompare(y.key));
  return {
    totalRedCount: scored.length,
    multRedCount,
    divRedCount,
    redKeys: scored.map((s) => s.key),
  };
}

export function buildFactQuestionFromKey(
  factKey: string,
  seq: number,
  rng: () => number = Math.random,
): FactFluencyQuestion | null {
  const parsed = parseFactHeatmapKey(factKey);
  if (parsed) {
    const { op, a, b } = parsed;
    if (op === 'multiplication') {
      const ans = a * b;
      return {
        id: `ff-weak-mul-${seq}-${factKey}`,
        mode: 'multiplication',
        factKey,
        prompt: `${a} × ${b} = ?`,
        correctAnswer: ans,
        choices: buildNumericChoices(
          ans,
          [a * (b + 1), a * (b - 1), (a + 1) * b, (a - 1) * b, ans + 10, ans - 10],
          rng,
        ),
        hint: `Think of ${a} groups of ${b}: ${a} × ${b} = ${ans}.`,
      };
    }
    const dividend = a * b;
    return {
      id: `ff-weak-div-${seq}-${a}x${b}`,
      mode: 'division',
      factKey,
      prompt: `${dividend} ÷ ${a} = ?`,
      correctAnswer: b,
      choices: buildNumericChoices(b, [b + 1, b - 1, b + 2, b - 2, a], rng),
      hint: `Inverse fact: ${a} × ${b} = ${dividend}, so ${dividend} ÷ ${a} = ${b}.`,
    };
  }

  const addMatch = /^add-(\d+)\+(\d+)$/.exec(factKey);
  if (addMatch) {
    const a = Number(addMatch[1]);
    const b = Number(addMatch[2]);
    const ans = a + b;
    return {
      id: `ff-retest-add-${seq}-${a}-${b}`,
      mode: 'addition',
      factKey,
      prompt: `${a} + ${b} = ?`,
      correctAnswer: ans,
      choices: buildNumericChoices(ans, [ans + 10, ans - 10, ans + 1, ans - 1, ans + 2], rng),
      hint: `Add tens first, then ones: ${a} + ${b} = ${ans}.`,
    };
  }

  const subMatch = /^sub-(\d+)-(\d+)$/.exec(factKey);
  if (subMatch) {
    const a = Number(subMatch[1]);
    const b = Number(subMatch[2]);
    const diff = a - b;
    if (diff <= 0) return null;
    return {
      id: `ff-retest-sub-${seq}-${a}-${b}`,
      mode: 'subtraction',
      factKey,
      prompt: `${a} − ${b} = ?`,
      correctAnswer: diff,
      choices: buildNumericChoices(diff, [diff + 10, diff - 10, diff + 1, diff - 1, diff + 2], rng),
      hint: `Check with addition: ${diff} + ${b} = ${a}.`,
    };
  }

  return null;
}

/**
 * Builds a dedicated speed-drill round exclusively from the child's red (`needs-focus`)
 * multiplication & division facts (up to `maxCount`, default 12).
 */
export function buildWeakOnlyFactRound(
  mastery?: Record<string, FactMasteryEntry>,
  maxCount = 12,
  opFilter: 'all' | FactHeatmapOp = 'all',
  rng: () => number = Math.random,
): FactFluencyQuestion[] {
  const stats = getRedMathFactStats(mastery);
  const filteredKeys = stats.redKeys.filter((key) => {
    if (opFilter === 'all') return true;
    const isDiv = key.startsWith('div:');
    return opFilter === 'division' ? isDiv : !isDiv;
  });
  const picked = shuffle(filteredKeys.slice(0, Math.max(1, maxCount)), rng);
  const out: FactFluencyQuestion[] = [];
  picked.forEach((key, idx) => {
    const q = buildFactQuestionFromKey(key, idx + 1, rng);
    if (q) out.push(q);
  });
  return out;
}

/**
 * Builds a targeted retest round from exact missed `factKey`s from a finished Fact Fluency round.
 */
export function buildFactRoundFromKeys(
  factKeys: readonly string[],
  rng: () => number = Math.random,
): FactFluencyQuestion[] {
  const unique = Array.from(new Set(factKeys.map((k) => k.trim()).filter(Boolean)));
  const ordered = shuffle(unique, rng);
  const out: FactFluencyQuestion[] = [];
  ordered.forEach((key, idx) => {
    const q = buildFactQuestionFromKey(key, idx + 1, rng);
    if (q) out.push(q);
  });
  return out;
}
