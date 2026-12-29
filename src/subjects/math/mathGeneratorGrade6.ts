import type { MathSkillItem } from './types';

function randInt(rng: () => number, min: number, max: number): number {
  const r = Math.max(0, Math.min(0.999999, rng()));
  return min + Math.floor(r * (max - min + 1));
}

function pick<T>(rng: () => number, arr: readonly T[]): T {
  return arr[
    Math.min(arr.length - 1, Math.floor(Math.max(0, Math.min(0.999999, rng())) * arr.length))
  ];
}

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

function lcm(a: number, b: number): number {
  return Math.abs(Math.round((a / gcd(a, b)) * b));
}

function uniqueDistractors(
  correct: string,
  candidates: string[],
  fallback: (attempt: number) => string,
): [string, string, string] {
  const out: string[] = [];
  const seen = new Set<string>([correct.trim()]);
  for (const c of candidates) {
    const trimmed = c.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
    if (out.length === 3) break;
  }
  let attempt = 1;
  while (out.length < 3 && attempt < 60) {
    const f = fallback(attempt).trim();
    attempt += 1;
    if (f && !seen.has(f)) {
      seen.add(f);
      out.push(f);
    }
  }
  return [out[0], out[1], out[2]];
}

function fmtFrac(num: number, den: number): string {
  const g = gcd(num, den);
  const sn = Math.round(num / g);
  const sd = Math.round(den / g);
  return sd === 1 ? String(sn) : `${sn}/${sd}`;
}

/** Formats an integer multiple of 0.01 cleanly without floating-point artifacts (e.g. 3140 -> "31.4", 7850 -> "78.5", 1256 -> "12.56", 31400 -> "314"). */
function fmtHundredthsClean(hundredths: number): string {
  const safe = Math.round(hundredths);
  const sign = safe < 0 ? '-' : '';
  const abs = Math.abs(safe);
  const whole = Math.floor(abs / 100);
  const rem = abs % 100;
  if (rem === 0) return `${sign}${whole}`;
  if (rem % 10 === 0) return `${sign}${whole}.${rem / 10}`;
  return `${sign}${whole}.${String(rem).padStart(2, '0')}`;
}

/** Formats integer tenths cleanly (e.g. 24 -> "2.4", 30 -> "3"). */
function fmtTenthsClean(tenths: number): string {
  const safe = Math.round(tenths);
  const sign = safe < 0 ? '-' : '';
  const abs = Math.abs(safe);
  const whole = Math.floor(abs / 10);
  const rem = abs % 10;
  return rem === 0 ? `${sign}${whole}` : `${sign}${whole}.${rem}`;
}

function primeFactorsOf(n: number): number[] {
  const factors: number[] = [];
  let rem = Math.round(n);
  for (let d = 2; d * d <= rem; d += 1) {
    while (rem % d === 0) {
      factors.push(d);
      rem /= d;
    }
  }
  if (rem > 1) factors.push(rem);
  return factors;
}

function factorPairsOf(n: number): [number, number][] {
  const pairs: [number, number][] = [];
  for (let d = 1; d * d <= n; d += 1) {
    if (n % d === 0) pairs.push([d, n / d]);
  }
  return pairs.slice(0, 5);
}

const KID_NAMES = ['Maya', 'Leo', 'Nora', 'Kai', 'Ava', 'Sam', 'Zoe', 'Eli'] as const;

const PRIME_BANK: readonly number[] = [11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97];
const COMPOSITE_ODD_BANK: readonly number[] = [15, 21, 25, 27, 33, 35, 39, 45, 49, 51, 55, 57, 63, 65, 69, 75, 77, 81, 85, 87, 91, 93, 95, 99];

const COMPOSITE_FOR_FACTORIZE: readonly number[] = [12, 18, 20, 24, 28, 30, 36, 40, 42, 45, 48, 50, 54, 60, 72, 75, 84, 90];

/**
 * Dynamic parameterized math generator for all 40 Grade 6 (小六) skills.
 * Returns null if `base.id` is not a Grade 6 template.
 */
export function generateGrade6MathItem(
  base: MathSkillItem,
  rng: () => number,
): MathSkillItem | null {
  const kid = pick(rng, KID_NAMES);
  const kid2 = pick(rng, KID_NAMES.filter((k) => k !== kid));

  switch (base.id) {
    // ═══════════ 1. PRIME FACTORS & POWERS ═══════════
    case 'm-g6-prime-identify': {
      const prime = pick(rng, PRIME_BANK);
      const nearComps = COMPOSITE_ODD_BANK.filter((c) => Math.abs(c - prime) <= 20);
      const c1 = pick(rng, nearComps);
      const c2 = pick(rng, COMPOSITE_ODD_BANK.filter((c) => c !== c1));
      const c3 = pick(rng, COMPOSITE_ODD_BANK.filter((c) => c !== c1 && c !== c2));

      const wPrime = pick(rng, PRIME_BANK.filter((p) => p !== prime && p >= 23 && p <= 89));
      const lowBand = Math.floor(wPrime / 10) * 10;
      const highBand = lowBand + 10;
      const bandComps = COMPOSITE_ODD_BANK.filter((c) => c > lowBand && c < highBand);
      const wDists = uniqueDistractors(
        String(wPrime),
        [
          ...bandComps.map(String),
          String(lowBand + 2),
          String(lowBand + 4),
          String(lowBand + 6),
        ],
        (k) => String(lowBand + 2 * k),
      );
      return {
        ...base,
        visual: { kind: 'factor-pairs', value: prime, pairs: [[1, prime]] },
        sprintPrompt: 'Which number is a PRIME number?',
        correctAnswer: String(prime),
        distractors: uniqueDistractors(
          String(prime),
          [String(c1), String(c2), String(c3)],
          (k) => String(15 + k * 6),
        ),
        explanation: `${prime} has only two factors: 1 and ${prime}. The other choices can be divided evenly by smaller primes!`,
        wordProblemPrompt: `A secret code uses only prime numbers between ${lowBand} and ${highBand}. Which number fits the code?`,
        wordProblemAnswer: String(wPrime),
        wordProblemDistractors: wDists,
        wordProblemStepHint: `${wPrime} cannot be divided evenly by 2, 3, 5, or 7, so it is prime!`,
      };
    }

    case 'm-g6-prime-factorize': {
      const n = pick(rng, COMPOSITE_FOR_FACTORIZE);
      const pf = primeFactorsOf(n);
      const ans = pf.join(' × ');
      // Build plausible non-prime or slightly off distractors
      const nonPrimeDist1 = pf.length >= 3 ? `${pf[0]} × ${pf.slice(1).reduce((a, b) => a * b, 1)}` : `1 × ${n}`;
      const nonPrimeDist2 = pf.length >= 3 ? `${pf[0] * pf[1]} × ${pf.slice(2).join(' × ')}` : `${pf[0]} × ${pf[1] + 2}`;
      const wrongLast = [...pf.slice(0, -1), pf[pf.length - 1] === 2 ? 3 : pf[pf.length - 1] === 3 ? 5 : 3].join(' × ');

      const wn = pick(rng, COMPOSITE_FOR_FACTORIZE.filter((x) => x !== n));
      const wpf = primeFactorsOf(wn);
      const wAns = wpf.join(' × ');
      const wDist1 = wpf.length >= 3 ? `${wpf[0]} × ${wpf.slice(1).reduce((a, b) => a * b, 1)}` : `1 × ${wn}`;
      const wDist2 = [...wpf.slice(0, -1), wpf[wpf.length - 1] === 2 ? 3 : 2].join(' × ');
      const wDist3 = `${wpf[0] * wpf[1]} × ${wpf.slice(2).join(' × ') || 1}`;

      return {
        ...base,
        visual: { kind: 'factor-pairs', value: n, pairs: factorPairsOf(n) },
        sprintPrompt: `What is the prime factorization of ${n}?`,
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [nonPrimeDist1, nonPrimeDist2, wrongLast],
          (k) => `${pf[0]} × ${n / pf[0] + k}`,
        ),
        explanation: `Keep dividing by primes until every factor is prime: ${n} = ${ans}.`,
        wordProblemPrompt: `${kid} unlocks a puzzle vault using the prime factorization of ${wn} (smallest to largest). What is the key?`,
        wordProblemAnswer: wAns,
        wordProblemDistractors: uniqueDistractors(
          wAns,
          [wDist1, wDist2, wDist3],
          (k) => `2 × ${Math.floor(wn / 2) + k}`,
        ),
        wordProblemStepHint: `Break ${wn} down into primes only: ${wn} = ${wAns}.`,
      };
    }

    case 'm-g6-exponent-eval': {
      const baseNum = pick(rng, [2, 3, 4, 5] as const);
      const exp = baseNum === 2 ? pick(rng, [3, 4] as const) : baseNum === 3 ? pick(rng, [2, 3] as const) : 2;
      const mult = pick(rng, [2, 3, 5] as const);
      const sup = exp === 2 ? '²' : exp === 3 ? '³' : '⁴';
      const powVal = Math.pow(baseNum, exp);
      const ans = powVal * mult;

      const wBase = pick(rng, [2, 3] as const);
      const wExp = wBase === 2 ? pick(rng, [3, 4] as const) : 2;
      const wSup = wExp === 2 ? '²' : wExp === 3 ? '³' : '⁴';
      const wTrays = randInt(rng, 3, 7);
      const wPow = Math.pow(wBase, wExp);
      const wAns = wPow * wTrays;

      return {
        ...base,
        visual: {
          kind: 'bar-model',
          totalLabel: `${baseNum}${sup} = ${powVal} → × ${mult}`,
          parts: Array.from({ length: exp }, (_, idx) => ({
            label: `×${baseNum}`,
            color: idx % 2 === 0 ? '#E11D48' : '#FB7185',
            weight: 1,
          })),
        },
        sprintPrompt: `What is the value of ${baseNum}${sup} × ${mult}?`,
        correctAnswer: String(ans),
        distractors: uniqueDistractors(
          String(ans),
          [String(baseNum * exp * mult), String(powVal + mult), String(powVal * (mult + 1))],
          (k) => String(ans + k * 4),
        ),
        explanation: `${baseNum}${sup} = ${powVal}, and ${powVal} × ${mult} = ${ans}!`,
        wordProblemPrompt: `A science lab grows ${wBase}${wSup} crystals in each jar and fills ${wTrays} jars. How many crystals in all?`,
        wordProblemAnswer: `${wAns} crystals`,
        wordProblemDistractors: uniqueDistractors(
          `${wAns} crystals`,
          [
            `${wBase * wExp * wTrays} crystals`,
            `${wPow + wTrays} crystals`,
            `${wPow * (wTrays + 1)} crystals`,
          ],
          (k) => `${wAns + k * 5} crystals`,
        ),
        wordProblemStepHint: `First compute ${wBase}${wSup} = ${wPow}, then multiply ${wPow} × ${wTrays} = ${wAns}.`,
      };
    }

    case 'm-g6-coprime-check': {
      const coprimePairs: readonly [number, number][] = [
        [8, 15],
        [9, 14],
        [7, 12],
        [10, 21],
        [9, 20],
        [14, 15],
        [8, 21],
        [11, 18],
        [15, 16],
      ];
      const nonCoprimePairs: readonly [number, number][] = [
        [6, 15],
        [8, 14],
        [9, 12],
        [10, 15],
        [12, 18],
        [14, 21],
        [15, 25],
        [12, 20],
        [9, 15],
        [16, 24],
      ];
      const [a, b] = pick(rng, coprimePairs);
      const ans = `${a} and ${b}`;
      const d1 = pick(rng, nonCoprimePairs);
      const d2 = pick(rng, nonCoprimePairs.filter((p) => p !== d1));
      const d3 = pick(rng, nonCoprimePairs.filter((p) => p !== d1 && p !== d2));

      const [wa, wb] = pick(rng, coprimePairs.filter((p) => p[0] !== a || p[1] !== b));
      const wAns = `${wa} and ${wb}`;
      const wd1 = pick(rng, nonCoprimePairs);
      const wd2 = pick(rng, nonCoprimePairs.filter((p) => p !== wd1));
      const wd3 = pick(rng, nonCoprimePairs.filter((p) => p !== wd1 && p !== wd2));

      return {
        ...base,
        visual: {
          kind: 'dual-factor-pairs',
          leftValue: a,
          leftTag: String(a),
          leftPairs: factorPairsOf(a),
          rightValue: b,
          rightTag: String(b),
          rightPairs: factorPairsOf(b),
        },
        sprintPrompt: 'Which pair of numbers is COPRIME (only common factor is 1)?',
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [`${d1[0]} and ${d1[1]}`, `${d2[0]} and ${d2[1]}`, `${d3[0]} and ${d3[1]}`],
          (k) => `${6 + k * 2} and ${12 + k * 2}`,
        ),
        explanation: `${a} and ${b} share NO common factor greater than 1 (GCF = 1), so they are coprime!`,
        wordProblemPrompt: 'Two robot gears mesh evenly when their tooth counts are coprime. Which gear pair is coprime?',
        wordProblemAnswer: wAns,
        wordProblemDistractors: uniqueDistractors(
          wAns,
          [`${wd1[0]} and ${wd1[1]}`, `${wd2[0]} and ${wd2[1]}`, `${wd3[0]} and ${wd3[1]}`],
          (k) => `${4 + k * 2} and ${10 + k * 2}`,
        ),
        wordProblemStepHint: `Check common factors: GCF(${wa}, ${wb}) = 1, while every other pair shares 2, 3, 5, or 7.`,
      };
    }

    // ═══════════ 2. GCF & LCM LAB ═══════════
    case 'm-g6-gcf-compute': {
      const g = pick(rng, [4, 6, 8, 9, 12, 15] as const);
      const coprimes: readonly [number, number][] = [
        [2, 3],
        [3, 4],
        [3, 5],
        [2, 5],
        [4, 5],
      ];
      const [m1, m2] = pick(rng, coprimes);
      const a = g * m1;
      const b = g * m2;
      const wg = pick(rng, [4, 6, 7, 8, 9, 12] as const);
      const [wm1, wm2] = pick(rng, coprimes);
      const wa = wg * wm1;
      const wb = wg * wm2;

      return {
        ...base,
        visual: {
          kind: 'dual-factor-pairs',
          leftValue: a,
          leftTag: String(a),
          leftPairs: factorPairsOf(a),
          rightValue: b,
          rightTag: String(b),
          rightPairs: factorPairsOf(b),
        },
        sprintPrompt: `What is the Greatest Common Factor (GCF) of ${a} and ${b}?`,
        correctAnswer: String(g),
        distractors: uniqueDistractors(
          String(g),
          [String(Math.max(2, Math.floor(g / 2))), String(g * 2), String(lcm(a, b))],
          (k) => String(g + k * 3),
        ),
        explanation: `${a} = ${g} × ${m1} and ${b} = ${g} × ${m2}. Since ${m1} and ${m2} are coprime, GCF(${a}, ${b}) = ${g}!`,
        wordProblemPrompt: `A florist has ${wa} red roses and ${wb} white roses to make identical bouquets using ALL flowers. What is the GREATEST number of bouquets?`,
        wordProblemAnswer: `${wg} bouquets`,
        wordProblemDistractors: uniqueDistractors(
          `${wg} bouquets`,
          [
            `${Math.max(2, Math.floor(wg / 2))} bouquets`,
            `${wg * 2} bouquets`,
            `${wa + wb} bouquets`,
          ],
          (k) => `${wg + k * 2} bouquets`,
        ),
        wordProblemStepHint: `Find GCF(${wa}, ${wb}) = ${wg} bouquets.`,
      };
    }

    case 'm-g6-lcm-compute': {
      const pairs: readonly [number, number][] = [
        [6, 8],
        [6, 9],
        [8, 12],
        [9, 12],
        [10, 15],
        [12, 15],
        [12, 18],
        [14, 21],
        [15, 20],
        [16, 24],
      ];
      const [a, b] = pick(rng, pairs);
      const ans = lcm(a, b);
      const g = gcd(a, b);
      const [wa, wb] = pick(rng, pairs.filter((p) => p[0] !== a || p[1] !== b));
      const wAns = lcm(wa, wb);

      return {
        ...base,
        visual: {
          kind: 'bar-model',
          totalLabel: `LCM(${a}, ${b}) = ${ans}`,
          parts: [
            { label: `${a} × ${ans / a}`, color: '#DB2777', weight: 1 },
            { label: `${b} × ${ans / b}`, color: '#7C3AED', weight: 1 },
          ],
        },
        sprintPrompt: `What is the Least Common Multiple (LCM) of ${a} and ${b}?`,
        correctAnswer: String(ans),
        distractors: uniqueDistractors(
          String(ans),
          [String(g), String(a * b === ans ? ans * 2 : a * b), String(ans + a)],
          (k) => String(ans + k * 6),
        ),
        explanation: `GCF(${a}, ${b}) = ${g}, so LCM = (${a} × ${b}) ÷ ${g} = ${ans}!`,
        wordProblemPrompt: `Muffins come in packs of ${wa} and juice boxes in packs of ${wb}. What is the SMALLEST equal number of each ${kid} can buy?`,
        wordProblemAnswer: String(wAns),
        wordProblemDistractors: uniqueDistractors(
          String(wAns),
          [String(gcd(wa, wb)), String(wAns * 2), String(wa + wb)],
          (k) => String(wAns + k * 4),
        ),
        wordProblemStepHint: `Find LCM(${wa}, ${wb}) = ${wAns}.`,
      };
    }

    case 'm-g6-gcf-share': {
      const g = pick(rng, [6, 8, 9, 12, 14, 15] as const);
      const [m1, m2] = pick(rng, [
        [2, 3],
        [3, 4],
        [2, 5],
        [3, 5],
      ] as const);
      const a = g * m1;
      const b = g * m2;
      const wg = pick(rng, [6, 8, 10, 12, 14, 15] as const);
      const [wm1, wm2] = pick(rng, [
        [2, 3],
        [3, 4],
        [3, 5],
      ] as const);
      const wa = wg * wm1;
      const wb = wg * wm2;

      return {
        ...base,
        visual: {
          kind: 'bar-model',
          totalLabel: `${a} cookies & ${b} candies → GCF = ${g}`,
          parts: [
            { label: `${m1} per bag`, color: '#DB2777', weight: m1 },
            { label: `${m2} per bag`, color: '#7C3AED', weight: m2 },
          ],
        },
        sprintPrompt: `You pack ${a} cookies and ${b} candies into the MOST identical gift bags with none left over. How many bags?`,
        correctAnswer: `${g} bags`,
        distractors: uniqueDistractors(
          `${g} bags`,
          [`${Math.max(2, Math.floor(g / 2))} bags`, `${m1 + m2} bags`, `${g * 2} bags`],
          (k) => `${g + k * 3} bags`,
        ),
        explanation: `GCF(${a}, ${b}) = ${g} bags (each bag gets ${m1} cookies and ${m2} candies).`,
        wordProblemPrompt: `${kid} cuts a ${wa} cm ribbon and a ${wb} cm ribbon into equal-length pieces as LONG as possible with no scraps. How long is each piece?`,
        wordProblemAnswer: `${wg} cm`,
        wordProblemDistractors: uniqueDistractors(
          `${wg} cm`,
          [`${Math.max(2, Math.floor(wg / 2))} cm`, `${wg * 2} cm`, `${lcm(wa, wb)} cm`],
          (k) => `${wg + k * 2} cm`,
        ),
        wordProblemStepHint: `Find GCF(${wa}, ${wb}) = ${wg} cm.`,
      };
    }

    case 'm-g6-lcm-cycle': {
      const cycles: readonly [number, number][] = [
        [6, 8],
        [8, 12],
        [10, 15],
        [12, 18],
        [9, 12],
        [6, 10],
        [10, 12],
      ];
      const [a, b] = pick(rng, cycles);
      const ans = lcm(a, b);
      const [wa, wb] = pick(rng, cycles.filter((c) => c[0] !== a || c[1] !== b));
      const wAns = lcm(wa, wb);

      return {
        ...base,
        visual: {
          kind: 'time-jump',
          startLabel: '8:00',
          jumps: [`+${a}m`, `+${b}m`],
          endLabel: `LCM = ${ans} min`,
        },
        sprintPrompt: `Bus A leaves every ${a} minutes and Bus B every ${b} minutes. Both leave now. In how many minutes do both leave together again?`,
        correctAnswer: `${ans} minutes`,
        distractors: uniqueDistractors(
          `${ans} minutes`,
          [`${a + b} minutes`, `${gcd(a, b)} minutes`, `${ans * 2} minutes`],
          (k) => `${ans + k * 6} minutes`,
        ),
        explanation: `Find the Least Common Multiple: LCM(${a}, ${b}) = ${ans} minutes!`,
        wordProblemPrompt: `A lighthouse blinks every ${wa} seconds and a buoy beeps every ${wb} seconds. After how many seconds will they match together again?`,
        wordProblemAnswer: `${wAns} seconds`,
        wordProblemDistractors: uniqueDistractors(
          `${wAns} seconds`,
          [`${wa + wb} seconds`, `${gcd(wa, wb)} seconds`, `${wAns * 2} seconds`],
          (k) => `${wAns + k * 4} seconds`,
        ),
        wordProblemStepHint: `Find LCM(${wa}, ${wb}) = ${wAns} seconds.`,
      };
    }

    // ═══════════ 3. FRACTION DIVISION ═══════════
    case 'm-g6-frac-div-same': {
      const den = pick(rng, [7, 8, 9, 10, 11, 12] as const);
      const b = pick(rng, [2, 3] as const);
      const maxQ = Math.min(4, Math.floor((den - 1) / b));
      const q = randInt(rng, 2, Math.max(2, maxQ));
      const a = b * q;
      const wDen = pick(rng, [7, 9, 10, 11, 12] as const);
      const wb = pick(rng, [2, 3] as const);
      const wMaxQ = Math.min(4, Math.floor((wDen - 1) / wb));
      const wq = randInt(rng, 2, Math.max(2, wMaxQ));
      const wa = wb * wq;

      return {
        ...base,
        visual: {
          kind: 'fraction-bar',
          numerator: a,
          denominator: den,
          color: '#7C3AED',
          label: `${a}/${den} ÷ ${b}/${den} = ${q}`,
        },
        sprintPrompt: `What is ${a}/${den} ÷ ${b}/${den}?`,
        correctAnswer: String(q),
        distractors: uniqueDistractors(
          String(q),
          [`${a - b}/${den}`, fmtFrac(b, a), String(q + 1)],
          (k) => String(q + k + 1),
        ),
        explanation: `Same denominator ${den}: divide the numerators ${a} ÷ ${b} = ${q}!`,
        wordProblemPrompt: `A pitcher holds ${wa}/${wDen} liter of juice. Each glass takes ${wb}/${wDen} liter. How many glasses can ${kid} fill?`,
        wordProblemAnswer: `${wq} glasses`,
        wordProblemDistractors: uniqueDistractors(
          `${wq} glasses`,
          [`${wq + 1} glasses`, `${Math.max(1, wq - 1)} glasses`, `${wa + wb} glasses`],
          (k) => `${wq + k + 2} glasses`,
        ),
        wordProblemStepHint: `${wa}/${wDen} ÷ ${wb}/${wDen} = ${wa} ÷ ${wb} = ${wq} glasses.`,
      };
    }

    case 'm-g6-frac-div-recip': {
      const cases: readonly { a: number; b: number; c: number; d: number }[] = [
        { a: 3, b: 4, c: 1, d: 2 },
        { a: 2, b: 3, c: 1, d: 6 },
        { a: 3, b: 5, c: 3, d: 10 },
        { a: 5, b: 6, c: 1, d: 3 },
        { a: 4, b: 5, c: 2, d: 5 },
        { a: 3, b: 4, c: 3, d: 8 },
        { a: 5, b: 8, c: 1, d: 4 },
        { a: 2, b: 3, c: 4, d: 9 },
      ];
      const cs = pick(rng, cases);
      const ans = fmtFrac(cs.a * cs.d, cs.b * cs.c);
      const wrongMult = fmtFrac(cs.a * cs.c, cs.b * cs.d);
      const wrongFlip = fmtFrac(cs.b * cs.c, cs.a * cs.d);

      const wCases: readonly { a: number; b: number; c: number; d: number; q: number }[] = [
        { a: 2, b: 3, c: 1, d: 6, q: 4 },
        { a: 3, b: 4, c: 1, d: 8, q: 6 },
        { a: 4, b: 5, c: 1, d: 10, q: 8 },
        { a: 3, b: 5, c: 3, d: 10, q: 2 },
        { a: 5, b: 6, c: 5, d: 12, q: 2 },
        { a: 3, b: 4, c: 3, d: 12, q: 3 },
      ];
      const wc = pick(rng, wCases);

      return {
        ...base,
        visual: {
          kind: 'fraction-compare',
          leftNum: cs.a,
          leftDen: cs.b,
          rightNum: cs.c,
          rightDen: cs.d,
        },
        sprintPrompt: `What is ${cs.a}/${cs.b} ÷ ${cs.c}/${cs.d} in simplest form?`,
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [wrongMult, wrongFlip, fmtFrac(cs.a * cs.d + 1, cs.b * cs.c)],
          (k) => `${k + 1}/${cs.b}`,
        ),
        explanation: `Keep-Change-Flip: ${cs.a}/${cs.b} × ${cs.d}/${cs.c} = ${cs.a * cs.d}/${cs.b * cs.c} = ${ans}!`,
        wordProblemPrompt: `${kid} has ${wc.a}/${wc.b} meter of ribbon. Each bookmark uses ${wc.c}/${wc.d} meter. How many bookmarks can ${kid} make?`,
        wordProblemAnswer: `${wc.q} bookmarks`,
        wordProblemDistractors: uniqueDistractors(
          `${wc.q} bookmarks`,
          [
            `${wc.q + 1} bookmarks`,
            `${Math.max(1, wc.q - 1)} bookmarks`,
            `${wc.q * 2} bookmarks`,
          ],
          (k) => `${wc.q + k + 2} bookmarks`,
        ),
        wordProblemStepHint: `${wc.a}/${wc.b} × ${wc.d}/${wc.c} = ${wc.q} bookmarks.`,
      };
    }

    case 'm-g6-frac-div-whole': {
      const fracPairs: readonly [number, number][] = [
        [2, 3],
        [3, 4],
        [2, 5],
        [3, 5],
        [4, 5],
        [5, 6],
        [3, 7],
        [3, 8],
      ];
      const [num, den] = pick(rng, fracPairs);
      const mult = randInt(rng, 2, 5);
      const whole = num * mult;
      const ans = mult * den;

      const [wNum, wDen] = pick(rng, fracPairs.filter((p) => p[0] !== num || p[1] !== den));
      const wMult = randInt(rng, 2, 5);
      const wWhole = wNum * wMult;
      const wAns = wMult * wDen;

      return {
        ...base,
        visual: {
          kind: 'fraction-bar',
          numerator: num,
          denominator: den,
          color: '#8B5CF6',
          label: `${whole} ÷ ${num}/${den} = ${ans}`,
        },
        sprintPrompt: `What is ${whole} ÷ ${num}/${den}?`,
        correctAnswer: String(ans),
        distractors: uniqueDistractors(
          String(ans),
          [String(Math.max(1, Math.round((whole * num) / den))), String(ans + den), String(whole * den)],
          (k) => String(ans + k * 2),
        ),
        explanation: `Flip ${num}/${den} to ${den}/${num}: ${whole} × ${den}/${num} = ${whole * den}/${num} = ${ans}!`,
        wordProblemPrompt: `A baker has ${wWhole} kg of flour and uses ${wNum}/${wDen} kg for each loaf. How many loaves can she bake?`,
        wordProblemAnswer: `${wAns} loaves`,
        wordProblemDistractors: uniqueDistractors(
          `${wAns} loaves`,
          [`${wMult * wNum} loaves`, `${wWhole * wDen} loaves`, `${wAns + wDen} loaves`],
          (k) => `${wAns + k * 3} loaves`,
        ),
        wordProblemStepHint: `${wWhole} ÷ ${wNum}/${wDen} = ${wWhole} × ${wDen}/${wNum} = ${wAns} loaves.`,
      };
    }

    case 'm-g6-frac-div-compare': {
      const dividend = pick(rng, ['5/6', '7/8', '3/4', '4/5', '9/10'] as const);
      const mode = pick(rng, ['gt', 'lt', 'eq'] as const);
      const divisor =
        mode === 'gt'
          ? pick(rng, ['2/3', '3/4', '4/5', '1/2'] as const)
          : mode === 'lt'
            ? pick(rng, ['4/3', '5/4', '3/2', '7/5'] as const)
            : pick(rng, ['3/3', '4/4', '5/5'] as const);
      const sym = mode === 'gt' ? '>' : mode === 'lt' ? '<' : '=';
      const reason =
        mode === 'gt'
          ? `Because ${divisor} < 1, dividing makes the quotient GREATER than ${dividend}!`
          : mode === 'lt'
            ? `Because ${divisor} > 1, dividing makes the quotient SMALLER than ${dividend}!`
            : `Because ${divisor} = 1, dividing leaves ${dividend} EQUAL!`;

      const wDiv = pick(rng, ['7/8', '5/6', '3/5', '4/7'] as const);
      const askGreater = rng() < 0.5;
      const wAns = askGreater ? `${wDiv} ÷ 3/4` : `${wDiv} ÷ 5/4`;
      const wDists: [string, string, string] = askGreater
        ? [`${wDiv} ÷ 5/4`, `${wDiv} ÷ 2`, `${wDiv} ÷ 1`]
        : [`${wDiv} ÷ 3/4`, `${wDiv} ÷ 1/2`, `${wDiv} ÷ 1`];

      return {
        ...base,
        visual: { kind: 'fraction-compare', leftNum: 3, leftDen: 4, rightNum: 4, rightDen: 4 },
        sprintPrompt: `Compare without computing: ${dividend} ÷ ${divisor} ___ ${dividend}`,
        correctAnswer: sym,
        distractors: uniqueDistractors(sym, ['>', '<', '=', 'cannot tell'], () => '≠'),
        explanation: reason,
        wordProblemPrompt: `Which expression gives a quotient ${askGreater ? 'GREATER' : 'SMALLER'} than ${wDiv}?`,
        wordProblemAnswer: wAns,
        wordProblemDistractors: wDists,
        wordProblemStepHint: askGreater
          ? 'Dividing by a number LESS than 1 (3/4 < 1) makes the quotient bigger!'
          : 'Dividing by a number GREATER than 1 (5/4 > 1) makes the quotient smaller!',
      };
    }

    // ═══════════ 4. DECIMAL DIVISION & ROUNDING ═══════════
    case 'm-g6-dec-div-whole': {
      // Pick divisor coprime to 5 or ensure dividendTenths % 10 !== 0 so the dividend is always a true decimal (e.g. 9.6 ÷ 4 = 2.4)
      const divisor = pick(rng, [3, 4, 6, 7, 8, 9] as const);
      let qTenths = randInt(rng, 12, 39);
      while (qTenths % 10 === 0 || (qTenths * divisor) % 10 === 0) {
        qTenths = qTenths >= 39 ? 12 : qTenths + 1;
      }
      const dividendTenths = qTenths * divisor;
      const dividendStr = fmtTenthsClean(dividendTenths);
      const ansStr = fmtTenthsClean(qTenths);

      const wDiv = pick(rng, [3, 4, 6, 7, 8] as const);
      let wQTenths = randInt(rng, 11, 29);
      while (wQTenths % 10 === 0 || (wQTenths * wDiv) % 10 === 0) {
        wQTenths = wQTenths >= 29 ? 11 : wQTenths + 1;
      }
      const wTotalStr = fmtTenthsClean(wQTenths * wDiv);
      const wAnsStr = fmtTenthsClean(wQTenths);

      return {
        ...base,
        visual: {
          kind: 'bar-model',
          totalLabel: `${dividendStr} ÷ ${divisor} = ${ansStr}`,
          parts: Array.from({ length: Math.min(divisor, 5) }, (_, idx) => ({
            label: ansStr,
            color: idx % 2 === 0 ? '#0284C7' : '#0EA5E9',
            weight: 1,
          })),
        },
        sprintPrompt: `What is ${dividendStr} ÷ ${divisor}?`,
        correctAnswer: ansStr,
        distractors: uniqueDistractors(
          ansStr,
          [
            String(qTenths),
            fmtHundredthsClean(qTenths),
            fmtTenthsClean(qTenths + 2),
          ],
          (k) => fmtTenthsClean(qTenths + k + 2),
        ),
        explanation: `${dividendTenths} tenths ÷ ${divisor} = ${qTenths} tenths = ${ansStr}!`,
        wordProblemPrompt: `A ${wTotalStr} m rope is cut into ${wDiv} equal pieces. How long is each piece?`,
        wordProblemAnswer: `${wAnsStr} m`,
        wordProblemDistractors: uniqueDistractors(
          `${wAnsStr} m`,
          [`${wQTenths} m`, `${fmtHundredthsClean(wQTenths)} m`, `${fmtTenthsClean(wQTenths + 3)} m`],
          (k) => `${fmtTenthsClean(wQTenths + k * 2)} m`,
        ),
        wordProblemStepHint: `Divide ${wTotalStr} ÷ ${wDiv} = ${wAnsStr} m.`,
      };
    }

    case 'm-g6-dec-div-dec': {
      const dTenths = pick(rng, [3, 4, 5, 6, 7, 8, 9] as const);
      const q = randInt(rng, 4, 15);
      const aTenths = dTenths * q;
      const aStr = fmtTenthsClean(aTenths);
      const dStr = `0.${dTenths}`;

      const wdTenths = pick(rng, [3, 4, 5, 6, 8] as const);
      const wq = randInt(rng, 5, 14);
      const waStr = fmtTenthsClean(wdTenths * wq);
      const wdStr = `0.${wdTenths}`;

      return {
        ...base,
        visual: { kind: 'decimal-grid', shaded: dTenths * 10, label: `${dStr} = ${dTenths * 10}/100` },
        sprintPrompt: `What is ${aStr} ÷ ${dStr}?`,
        correctAnswer: String(q),
        distractors: uniqueDistractors(
          String(q),
          [fmtTenthsClean(q), String(q * 10), String(Math.max(1, q - 1))],
          (k) => String(q + k + 1),
        ),
        explanation: `Shift both decimals right ×10: ${aTenths} ÷ ${dTenths} = ${q}!`,
        wordProblemPrompt: `Each bottle holds ${wdStr} L of smoothie. How many bottles can ${kid} fill from ${waStr} L?`,
        wordProblemAnswer: `${wq} bottles`,
        wordProblemDistractors: uniqueDistractors(
          `${wq} bottles`,
          [`${fmtTenthsClean(wq)} bottles`, `${wq * 10} bottles`, `${wq + 2} bottles`],
          (k) => `${wq + k + 2} bottles`,
        ),
        wordProblemStepHint: `Shift both ×10: ${waStr} ÷ ${wdStr} = ${wdTenths * wq} ÷ ${wdTenths} = ${wq} bottles.`,
      };
    }

    case 'm-g6-dec-round-quotient': {
      // Unambiguous non-tie quotients rounded to 1 decimal place (hundredths digit !== 5)
      const pairs: readonly [number, number][] = [
        [10, 3],
        [11, 3],
        [14, 3],
        [17, 6],
        [19, 6],
        [20, 7],
        [22, 7],
        [25, 7],
        [26, 9],
        [31, 9],
      ];
      const [a, b] = pick(rng, pairs);
      const exact = a / b;
      const roundedTenths = Math.round(exact * 10);
      const ans = `${Math.floor(roundedTenths / 10)}.${roundedTenths % 10}`;
      const lowTenths = Math.floor(exact * 10);
      const lowVal = lowTenths / 10;
      const highVal = (lowTenths + 1) / 10;
      const midVal = lowVal + 0.05;
      const clampedVal = Number(exact.toFixed(2));
      const altTenth = roundedTenths === lowTenths ? roundedTenths + 1 : roundedTenths - 1;
      const altStr = `${Math.floor(altTenth / 10)}.${altTenth % 10}`;

      const [wa, wb] = pick(rng, pairs.filter((p) => p[0] !== a || p[1] !== b));
      const wExact = wa / wb;
      const wRT = Math.round(wExact * 10);
      const wAns = `${Math.floor(wRT / 10)}.${wRT % 10} kg`;
      const wAltT = wRT === Math.floor(wExact * 10) ? wRT + 1 : wRT - 1;

      return {
        ...base,
        visual: {
          kind: 'number-line-round',
          low: Number(lowVal.toFixed(2)),
          mid: Number(midVal.toFixed(2)),
          high: Number(highVal.toFixed(2)),
          value: Math.max(lowVal, Math.min(highVal, clampedVal)),
          showMid: true,
        },
        sprintPrompt: `Round the quotient of ${a} ÷ ${b} to the nearest TENTH (1 decimal place).`,
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [altStr, `${Math.floor(roundedTenths / 10)}.0`, exact.toFixed(2)],
          (k) => `${Math.floor((roundedTenths + k + 1) / 10)}.${(roundedTenths + k + 1) % 10}`,
        ),
        explanation: `${a} ÷ ${b} ≈ ${exact.toFixed(3)}… → looking at the hundredths digit gives ${ans}!`,
        wordProblemPrompt: `${kid} splits ${wa} kg of rice equally into ${wb} bags. About how many kg per bag, rounded to the nearest tenth?`,
        wordProblemAnswer: wAns,
        wordProblemDistractors: uniqueDistractors(
          wAns,
          [
            `${Math.floor(wAltT / 10)}.${wAltT % 10} kg`,
            `${Math.floor(wRT / 10)}.0 kg`,
            `${wExact.toFixed(2)} kg`,
          ],
          (k) => `${Math.floor((wRT + k + 1) / 10)}.${(wRT + k + 1) % 10} kg`,
        ),
        wordProblemStepHint: `${wa} ÷ ${wb} ≈ ${wExact.toFixed(2)}… → round to nearest tenth: ${wAns}.`,
      };
    }

    case 'm-g6-dec-remainder-pack': {
      const unitTenths = pick(rng, [12, 14, 15, 16, 18] as const);
      const count = randInt(rng, 3, 6);
      const remTenths = randInt(rng, 2, unitTenths - 3);
      const totalTenths = unitTenths * count + remTenths;
      const totalStr = fmtTenthsClean(totalTenths);
      const unitStr = fmtTenthsClean(unitTenths);
      const remStr = fmtTenthsClean(remTenths);

      const wUnitT = pick(rng, [12, 15, 16, 18] as const);
      const wCount = randInt(rng, 3, 6);
      const wRemT = randInt(rng, 2, wUnitT - 3);
      const wTotalStr = fmtTenthsClean(wUnitT * wCount + wRemT);
      const wUnitStr = fmtTenthsClean(wUnitT);
      const wRemStr = fmtTenthsClean(wRemT);
      const wAns = `${wCount} strips, ${wRemStr} m left`;

      return {
        ...base,
        visual: {
          kind: 'bar-model',
          totalLabel: `${totalStr} L (${count} × ${unitStr} + ${remStr} left)`,
          parts: [
            { label: `${fmtTenthsClean(unitTenths * count)} L packed`, color: '#0284C7', weight: unitTenths * count },
            { label: `${remStr} L left`, color: '#F59E0B', weight: remTenths },
          ],
        },
        sprintPrompt: `You pour ${totalStr} L of tea into ${unitStr} L jugs. After filling as many FULL jugs as possible, how much tea is LEFT OVER?`,
        correctAnswer: `${remStr} L`,
        distractors: uniqueDistractors(
          `${remStr} L`,
          [`${remTenths} L`, `${fmtTenthsClean(remTenths + 1)} L`, `${fmtTenthsClean(Math.max(1, remTenths - 1))} L`],
          (k) => `${fmtTenthsClean(remTenths + k + 2)} L`,
        ),
        explanation: `${count} full jugs hold ${count} × ${unitStr} = ${fmtTenthsClean(unitTenths * count)} L, leaving ${totalStr} − ${fmtTenthsClean(unitTenths * count)} = ${remStr} L!`,
        wordProblemPrompt: `A ${wTotalStr} m ribbon is cut into ${wUnitStr} m strips. How many FULL strips do you get and how much ribbon is left?`,
        wordProblemAnswer: wAns,
        wordProblemDistractors: uniqueDistractors(
          wAns,
          [
            `${wCount} strips, ${wRemT} m left`,
            `${wCount - 1} strips, ${fmtTenthsClean(wRemT + wUnitT)} m left`,
            `${wCount + 1} strips, ${wRemStr} m left`,
          ],
          (k) => `${wCount} strips, ${fmtTenthsClean(wRemT + k)} m left`,
        ),
        wordProblemStepHint: `${wCount} × ${wUnitStr} = ${fmtTenthsClean(wUnitT * wCount)} m → ${wTotalStr} − ${fmtTenthsClean(wUnitT * wCount)} = ${wRemStr} m left!`,
      };
    }

    // ═══════════ 5. RATIOS, RATES & PROPORTIONS ═══════════
    case 'm-g6-ratio-simplify': {
      const bases: readonly [number, number][] = [
        [2, 3],
        [3, 4],
        [3, 5],
        [2, 5],
        [4, 5],
        [3, 7],
        [5, 6],
        [4, 7],
      ];
      const [p, q] = pick(rng, bases);
      const k = randInt(rng, 3, 7);
      const ans = `${p} : ${q}`;
      const [wp, wq] = pick(rng, bases.filter((b) => b[0] !== p || b[1] !== q));
      const wk = randInt(rng, 3, 7);
      const wAns = `${wp} : ${wq}`;

      return {
        ...base,
        visual: {
          kind: 'bar-model',
          totalLabel: `${p * k} : ${q * k} → ${p} : ${q}`,
          parts: [
            { label: `${p} parts`, color: '#0D9488', weight: p },
            { label: `${q} parts`, color: '#14B8A6', weight: q },
          ],
        },
        sprintPrompt: `Write the ratio ${p * k} : ${q * k} in simplest whole-number form.`,
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [`${q} : ${p}`, `${p * 2} : ${q * 2}`, `${p} : ${p + q}`],
          (n) => `${p} : ${q + n}`,
        ),
        explanation: `Divide both terms by GCF = ${k}: (${p * k} ÷ ${k}) : (${q * k} ÷ ${k}) = ${ans}!`,
        wordProblemPrompt: `A smoothie uses ${wp * wk} spoons of berry and ${wq * wk} spoons of yogurt. What is the simplest ratio of berry to yogurt?`,
        wordProblemAnswer: wAns,
        wordProblemDistractors: uniqueDistractors(
          wAns,
          [`${wq} : ${wp}`, `${wp * 2} : ${wq * 2}`, `${wp} : ${wp + wq}`],
          (n) => `${wp + n} : ${wq}`,
        ),
        wordProblemStepHint: `Divide both ${wp * wk} and ${wq * wk} by ${wk} → ${wAns}.`,
      };
    }

    case 'm-g6-ratio-value': {
      const pairs: readonly [number, number][] = [
        [2, 3],
        [3, 4],
        [3, 5],
        [2, 5],
        [4, 5],
        [5, 6],
        [3, 8],
        [5, 8],
      ];
      const [p, q] = pick(rng, pairs);
      const k = randInt(rng, 2, 6);
      const ans = `${p}/${q}`;
      const [wp, wq] = pick(rng, pairs.filter((b) => b[0] !== p || b[1] !== q));
      const wk = randInt(rng, 2, 5);
      const wAns = `${wp}/${wq}`;

      return {
        ...base,
        visual: {
          kind: 'fraction-bar',
          numerator: p,
          denominator: q,
          color: '#0D9488',
          label: `${p * k} : ${q * k} → ${ans}`,
        },
        sprintPrompt: `What is the ratio value (比值) of ${p * k} : ${q * k} in simplest form?`,
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [`${q}/${p}`, fmtFrac(p, p + q), fmtFrac(p + 1, q)],
          (n) => fmtFrac(p, q + n),
        ),
        explanation: `Ratio value of ${p * k} : ${q * k} is (${p * k}) ÷ (${q * k}) = ${ans}!`,
        wordProblemPrompt: `${kid} made ${wp * wk} basketball shots out of ${wq * wk} tries. What is the ratio value of makes to tries?`,
        wordProblemAnswer: wAns,
        wordProblemDistractors: uniqueDistractors(
          wAns,
          [`${wq}/${wp}`, fmtFrac(wp, wp + wq), fmtFrac(wq - wp, wq)],
          (n) => fmtFrac(wp, wq + n),
        ),
        wordProblemStepHint: `${wp * wk} ÷ ${wq * wk} simplifies to ${wAns}.`,
      };
    }

    case 'm-g6-proportion-solve': {
      const coprimePairs: readonly [number, number][] = [
        [2, 3],
        [2, 5],
        [2, 7],
        [3, 4],
        [3, 5],
        [3, 7],
        [3, 8],
        [4, 5],
        [4, 7],
        [5, 6],
        [5, 7],
        [5, 8],
      ];
      const [a, b] = pick(rng, coprimePairs);
      const scale = randInt(rng, 3, 7);
      const ans = b * scale;

      const [wa, wb] = pick(rng, coprimePairs.filter((p) => p[0] !== a || p[1] !== b));
      const wScale = randInt(rng, 3, 7);
      const wAns = wb * wScale;

      return {
        ...base,
        visual: {
          kind: 'bar-model',
          totalLabel: `${a} : ${b} = ${a * scale} : ?`,
          parts: [
            { label: `${a} → ${a * scale} (×${scale})`, color: '#0D9488', weight: a },
            { label: `${b} → ?`, color: '#F59E0B', weight: b },
          ],
        },
        sprintPrompt: `Find the missing number: ${a} : ${b} = ${a * scale} : ___`,
        correctAnswer: String(ans),
        distractors: uniqueDistractors(
          String(ans),
          [String(b + (a * scale - a)), String(a * scale + b), String(b * (scale + 1))],
          (k) => String(ans + k * 2),
        ),
        explanation: `${a} × ${scale} = ${a * scale}, so multiply ${b} × ${scale} = ${ans}!`,
        wordProblemPrompt: `Paint mixes red and yellow in a ${wa} : ${wb} ratio. If ${kid} uses ${wa * wScale} cups of red, how many cups of yellow are needed?`,
        wordProblemAnswer: `${wAns} cups`,
        wordProblemDistractors: uniqueDistractors(
          `${wAns} cups`,
          [`${wb + (wa * wScale - wa)} cups`, `${wb * (wScale + 1)} cups`, `${wa * wScale} cups`],
          (k) => `${wAns + k * 2} cups`,
        ),
        wordProblemStepHint: `${wa} → ${wa * wScale} is ×${wScale}, so yellow = ${wb} × ${wScale} = ${wAns} cups.`,
      };
    }

    case 'm-g6-ratio-split': {
      const ratios: readonly [number, number][] = [
        [2, 3],
        [3, 4],
        [2, 5],
        [3, 5],
        [4, 5],
        [3, 7],
      ];
      const [p, q] = pick(rng, ratios);
      const unit = randInt(rng, 4, 12);
      const total = (p + q) * unit;
      const larger = Math.max(p, q) * unit;
      const smaller = Math.min(p, q) * unit;

      const [wp, wq] = pick(rng, [
        [4, 3],
        [5, 3],
        [5, 2],
        [3, 2],
      ] as const);
      const wUnit = randInt(rng, 3, 8);
      const halfPerim = (wp + wq) * wUnit;
      const perim = halfPerim * 2;
      const wLen = wp * wUnit;
      const wWid = wq * wUnit;

      return {
        ...base,
        visual: {
          kind: 'bar-model',
          totalLabel: `Total = ${total} (${p} + ${q} = ${p + q} parts)`,
          parts: [
            { label: `${p} parts`, color: '#0D9488', weight: p },
            { label: `${q} parts`, color: '#2563EB', weight: q },
          ],
        },
        sprintPrompt: `Split ${total} stickers in the ratio ${p} : ${q}. How many stickers are in the LARGER share?`,
        correctAnswer: String(larger),
        distractors: uniqueDistractors(
          String(larger),
          [String(smaller), String(larger + unit), String(Math.round(total / 2))],
          (k) => String(larger + k * 3),
        ),
        explanation: `${p} + ${q} = ${p + q} parts → 1 part = ${total} ÷ ${p + q} = ${unit} → larger share = ${Math.max(p, q)} × ${unit} = ${larger}!`,
        wordProblemPrompt: `A ${perim} cm wire is bent into a rectangle (half perimeter = ${halfPerim} cm) with length : width = ${wp} : ${wq}. What is the LENGTH?`,
        wordProblemAnswer: `${wLen} cm`,
        wordProblemDistractors: uniqueDistractors(
          `${wLen} cm`,
          [`${wWid} cm`, `${wLen * 2} cm`, `${halfPerim - wUnit} cm`],
          (k) => `${wLen + k * 2} cm`,
        ),
        wordProblemStepHint: `Half perimeter ${halfPerim} cm ÷ (${wp} + ${wq}) = ${wUnit} cm per part → length = ${wp} × ${wUnit} = ${wLen} cm.`,
      };
    }

    // ═══════════ 6. CIRCLES & SECTORS (π ≈ 3.14) ═══════════
    case 'm-g6-circle-circum': {
      const d = pick(rng, [4, 6, 8, 10, 12, 14, 20] as const);
      const cHundredths = d * 314;
      const ans = `${fmtHundredthsClean(cHundredths)} cm`;

      const wr = pick(rng, [3, 4, 5, 6, 8, 10] as const);
      const wcHundredths = 2 * wr * 314;
      const wAns = `${fmtHundredthsClean(wcHundredths)} cm`;

      return {
        ...base,
        visual: {
          kind: 'bar-model',
          totalLabel: `d = ${d} cm → C = d × 3.14`,
          parts: [
            { label: `d = ${d} cm`, color: '#EA580C', weight: 1 },
            { label: '× 3.14', color: '#F59E0B', weight: 2 },
          ],
        },
        sprintPrompt: `Use π ≈ 3.14. A circle has diameter ${d} cm. What is its circumference?`,
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [
            `${fmtHundredthsClean((d / 2) * 314)} cm`,
            `${fmtHundredthsClean(d * 2 * 314)} cm`,
            `${fmtHundredthsClean((d / 2) * (d / 2) * 314)} cm`,
          ],
          (k) => `${fmtHundredthsClean((d + k) * 314)} cm`,
        ),
        explanation: `C = diameter × 3.14 = ${d} × 3.14 = ${ans}!`,
        wordProblemPrompt: `A toy wheel has radius ${wr} cm. Using π ≈ 3.14, how far does it roll in 1 full turn?`,
        wordProblemAnswer: wAns,
        wordProblemDistractors: uniqueDistractors(
          wAns,
          [
            `${fmtHundredthsClean(wr * 314)} cm`,
            `${fmtHundredthsClean(wr * wr * 314)} cm`,
            `${fmtHundredthsClean((2 * wr + 2) * 314)} cm`,
          ],
          (k) => `${fmtHundredthsClean((2 * wr + k) * 314)} cm`,
        ),
        wordProblemStepHint: `Diameter = 2 × ${wr} = ${2 * wr} cm → C = ${2 * wr} × 3.14 = ${wAns}.`,
      };
    }

    case 'm-g6-circle-area': {
      const r = pick(rng, [2, 3, 4, 5, 6, 8, 10] as const);
      const aHundredths = r * r * 314;
      const ans = `${fmtHundredthsClean(aHundredths)} cm²`;

      const wd = pick(rng, [6, 8, 10, 12, 20] as const);
      const wr = wd / 2;
      const waHundredths = wr * wr * 314;
      const wAns = `${fmtHundredthsClean(waHundredths)} cm²`;

      return {
        ...base,
        visual: { kind: 'area-grid', width: Math.min(r, 8), height: Math.min(r, 8), unit: `r = ${r}` },
        sprintPrompt: `Use π ≈ 3.14. A circle has radius ${r} cm. What is its area?`,
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [
            `${fmtHundredthsClean(2 * r * 314)} cm²`,
            `${fmtHundredthsClean(r * 314)} cm²`,
            `${fmtHundredthsClean(2 * r * r * 314)} cm²`,
          ],
          (k) => `${fmtHundredthsClean((r * r + k) * 314)} cm²`,
        ),
        explanation: `A = r × r × 3.14 = ${r} × ${r} × 3.14 = ${r * r} × 3.14 = ${ans}!`,
        wordProblemPrompt: `A round pizza has diameter ${wd} cm. Using π ≈ 3.14, what is its area?`,
        wordProblemAnswer: wAns,
        wordProblemDistractors: uniqueDistractors(
          wAns,
          [
            `${fmtHundredthsClean(wd * 314)} cm²`,
            `${fmtHundredthsClean(wd * wd * 314)} cm²`,
            `${fmtHundredthsClean(wr * 314)} cm²`,
          ],
          (k) => `${fmtHundredthsClean((wr * wr + k * 2) * 314)} cm²`,
        ),
        wordProblemStepHint: `Radius = ${wd} ÷ 2 = ${wr} cm → Area = ${wr} × ${wr} × 3.14 = ${wAns}.`,
      };
    }

    case 'm-g6-sector-arc': {
      // Exact clean quarter-circle (90°) or half-circle (180°) arcs
      const isQuarter = rng() < 0.6;
      const r = isQuarter ? pick(rng, [4, 6, 8, 10, 12] as const) : pick(rng, [3, 5, 6, 8, 10] as const);
      const fracLabel = isQuarter ? '1/4-circle (90°)' : '1/2-circle (180°)';
      const arcHundredths = isQuarter ? Math.round((2 * r * 314) / 4) : Math.round((2 * r * 314) / 2);
      const ans = `${fmtHundredthsClean(arcHundredths)} cm`;

      const wd = pick(rng, [6, 8, 10, 12, 16, 20] as const);
      const wArcHundredths = Math.round((wd * 314) / 2);
      const wAns = `${fmtHundredthsClean(wArcHundredths)} m`;

      return {
        ...base,
        visual: {
          kind: 'angle-view',
          degrees: isQuarter ? 90 : 180,
          showDegrees: true,
          label: isQuarter ? '90° = 1/4 circle' : '180° = 1/2 circle',
        },
        sprintPrompt: `Use π ≈ 3.14. A ${fracLabel} sector has radius ${r} cm. What is its curved ARC length?`,
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [
            `${fmtHundredthsClean(2 * r * 314)} cm`,
            `${fmtHundredthsClean(arcHundredths + 2 * r * 100)} cm`,
            `${fmtHundredthsClean(isQuarter ? r * 314 : Math.round((r * 314) / 2))} cm`,
          ],
          (k) => `${fmtHundredthsClean(arcHundredths + k * 314)} cm`,
        ),
        explanation: `Full C = 2 × ${r} × 3.14 = ${fmtHundredthsClean(2 * r * 314)} cm. Multiply by ${isQuarter ? '1/4' : '1/2'} → ${ans}!`,
        wordProblemPrompt: `A semicircle (1/2-circle) garden arch has diameter ${wd} m. Using π ≈ 3.14, what is the curved arc length?`,
        wordProblemAnswer: wAns,
        wordProblemDistractors: uniqueDistractors(
          wAns,
          [
            `${fmtHundredthsClean(wd * 314)} m`,
            `${fmtHundredthsClean(wArcHundredths + wd * 100)} m`,
            `${fmtHundredthsClean(Math.round((wd * 314) / 4))} m`,
          ],
          (k) => `${fmtHundredthsClean(wArcHundredths + k * 314)} m`,
        ),
        wordProblemStepHint: `Full C = ${wd} × 3.14 = ${fmtHundredthsClean(wd * 314)} m. Half = ${wAns}.`,
      };
    }

    case 'm-g6-sector-area': {
      const isQuarter = rng() < 0.55;
      const r = isQuarter ? pick(rng, [4, 6, 8, 10] as const) : pick(rng, [4, 6, 8, 10] as const);
      const fullH = r * r * 314;
      const areaH = isQuarter ? fullH / 4 : fullH / 2;
      const ans = `${fmtHundredthsClean(areaH)} cm²`;

      const wr = pick(rng, [4, 6, 8, 10] as const);
      const wIsQuarter = !isQuarter;
      const wFullH = wr * wr * 314;
      const wAreaH = wIsQuarter ? wFullH / 4 : wFullH / 2;
      const wAns = `${fmtHundredthsClean(wAreaH)} cm²`;

      return {
        ...base,
        visual: {
          kind: 'angle-view',
          degrees: isQuarter ? 90 : 180,
          showDegrees: true,
          label: isQuarter ? '1/4-circle sector' : '1/2-circle sector',
        },
        sprintPrompt: `Use π ≈ 3.14. What is the area of a ${isQuarter ? '1/4-circle' : '1/2-circle'} sector with radius ${r} cm?`,
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [
            `${fmtHundredthsClean(fullH)} cm²`,
            `${fmtHundredthsClean(isQuarter ? fullH / 2 : fullH / 4)} cm²`,
            `${fmtHundredthsClean(2 * r * 314)} cm²`,
          ],
          (k) => `${fmtHundredthsClean(areaH + k * 314)} cm²`,
        ),
        explanation: `Full circle area = ${r} × ${r} × 3.14 = ${fmtHundredthsClean(fullH)} cm². Divide by ${isQuarter ? 4 : 2} → ${ans}!`,
        wordProblemPrompt: `A ${wIsQuarter ? 'quarter-circle (1/4)' : 'semicircle (1/2)'} fan has radius ${wr} cm. Using π ≈ 3.14, what is its area?`,
        wordProblemAnswer: wAns,
        wordProblemDistractors: uniqueDistractors(
          wAns,
          [
            `${fmtHundredthsClean(wFullH)} cm²`,
            `${fmtHundredthsClean(wIsQuarter ? wFullH / 2 : wFullH / 4)} cm²`,
            `${fmtHundredthsClean(wr * 314)} cm²`,
          ],
          (k) => `${fmtHundredthsClean(wAreaH + k * 314)} cm²`,
        ),
        wordProblemStepHint: `Full area = ${wr} × ${wr} × 3.14 = ${fmtHundredthsClean(wFullH)} cm². Divide by ${wIsQuarter ? 4 : 2} → ${wAns}.`,
      };
    }

    // ═══════════ 7. SPEED, DISTANCE & TIME ═══════════
    case 'm-g6-speed-find': {
      const speed = pick(rng, [45, 50, 60, 65, 70, 75, 80, 90] as const);
      const hrs = randInt(rng, 2, 5);
      const dist = speed * hrs;

      const wSpeed = pick(rng, [80, 90, 100, 110, 120, 140, 150] as const);
      const wMins = randInt(rng, 4, 8);
      const wDist = wSpeed * wMins;

      return {
        ...base,
        visual: {
          kind: 'bar-model',
          totalLabel: `${dist} km in ${hrs} hr`,
          parts: Array.from({ length: hrs }, (_, idx) => ({
            label: `${speed} km`,
            color: idx % 2 === 0 ? '#2563EB' : '#3B82F6',
            weight: 1,
          })),
        },
        sprintPrompt: `A train travels ${dist} km in ${hrs} hours. What is its average speed?`,
        correctAnswer: `${speed} km/hr`,
        distractors: uniqueDistractors(
          `${speed} km/hr`,
          [`${dist * hrs} km/hr`, `${speed + 10} km/hr`, `${Math.max(10, speed - 15)} km/hr`],
          (k) => `${speed + k * 5} km/hr`,
        ),
        explanation: `Speed = Distance ÷ Time = ${dist} ÷ ${hrs} = ${speed} km/hr!`,
        wordProblemPrompt: `${kid} jogged ${wDist} meters in ${wMins} minutes. What was ${kid}'s jogging speed?`,
        wordProblemAnswer: `${wSpeed} m/min`,
        wordProblemDistractors: uniqueDistractors(
          `${wSpeed} m/min`,
          [`${wSpeed + 20} m/min`, `${Math.max(20, wSpeed - 20)} m/min`, `${wDist * wMins} m/min`],
          (k) => `${wSpeed + k * 10} m/min`,
        ),
        wordProblemStepHint: `Speed = ${wDist} ÷ ${wMins} = ${wSpeed} m/min.`,
      };
    }

    case 'm-g6-dist-time-find': {
      const speed = pick(rng, [180, 200, 220, 240, 250, 260, 280] as const);
      const hrs = randInt(rng, 2, 5);
      const dist = speed * hrs;

      const wSpeed = pick(rng, [12, 14, 15, 16, 18, 20] as const);
      const wHrs = randInt(rng, 3, 6);
      const wDist = wSpeed * wHrs;

      return {
        ...base,
        visual: {
          kind: 'bar-model',
          totalLabel: `${dist} km at ${speed} km/hr`,
          parts: Array.from({ length: hrs }, () => ({
            label: `${speed}`,
            color: '#2563EB',
            weight: 1,
          })),
        },
        sprintPrompt: `A high-speed train moves at ${speed} km/hr. How long does it take to travel ${dist} km?`,
        correctAnswer: `${hrs} hours`,
        distractors: uniqueDistractors(
          `${hrs} hours`,
          [`${hrs + 1} hours`, `${Math.max(1, hrs - 1)} hours`, `${hrs + 2} hours`],
          (k) => `${hrs + k + 2} hours`,
        ),
        explanation: `Time = Distance ÷ Speed = ${dist} ÷ ${speed} = ${hrs} hours!`,
        wordProblemPrompt: `${kid} cycles at ${wSpeed} km/hr for ${wHrs} hours. How far does ${kid} travel?`,
        wordProblemAnswer: `${wDist} km`,
        wordProblemDistractors: uniqueDistractors(
          `${wDist} km`,
          [`${wDist + wSpeed} km`, `${wDist - wSpeed} km`, `${wSpeed + wHrs} km`],
          (k) => `${wDist + k * 4} km`,
        ),
        wordProblemStepHint: `Distance = Speed × Time = ${wSpeed} × ${wHrs} = ${wDist} km.`,
      };
    }

    case 'm-g6-speed-convert': {
      // Exact clean km/hr -> m/s conversions (multiples of 18 km/hr = 5 m/s)
      const ms = pick(rng, [5, 10, 15, 20, 25, 30] as const);
      const kmh = Math.round(ms * 3.6);

      const wMs = pick(rng, [3, 4, 5, 6, 8, 10, 12] as const);
      const wMmin = wMs * 60;

      return {
        ...base,
        visual: {
          kind: 'bar-model',
          totalLabel: `${kmh} km/hr = ${kmh * 1000} m ÷ 3,600 s`,
          parts: [
            { label: `${kmh} km/hr`, color: '#2563EB', weight: 1 },
            { label: `= ${ms} m/s`, color: '#059669', weight: 1 },
          ],
        },
        sprintPrompt: `Convert ${kmh} km/hr into meters per second (m/s).`,
        correctAnswer: `${ms} m/s`,
        distractors: uniqueDistractors(
          `${ms} m/s`,
          [`${kmh} m/s`, `${ms * 10} m/s`, `${ms + 5} m/s`],
          (k) => `${ms + k * 3} m/s`,
        ),
        explanation: `${kmh} km/hr = ${kmh * 1000} m ÷ 3,600 s = ${ms} m/s!`,
        wordProblemPrompt: `A runner moves at ${wMmin} meters per minute. What is that speed in meters per second (m/s)?`,
        wordProblemAnswer: `${wMs} m/s`,
        wordProblemDistractors: uniqueDistractors(
          `${wMs} m/s`,
          [`${wMs * 10} m/s`, `${Math.max(1, wMs - 1)} m/s`, `${wMs + 2} m/s`],
          (k) => `${wMs + k * 2} m/s`,
        ),
        wordProblemStepHint: `1 minute = 60 seconds → ${wMmin} ÷ 60 = ${wMs} m/s.`,
      };
    }

    case 'm-g6-speed-meet': {
      const v1 = pick(rng, [55, 60, 65, 70, 75, 80] as const);
      const v2 = pick(rng, [65, 70, 75, 80, 85, 90] as const);
      const mins = randInt(rng, 3, 7);
      const dist = (v1 + v2) * mins;

      const wv1 = pick(rng, [55, 60, 65, 70] as const);
      const wv2 = pick(rng, [65, 70, 75, 80] as const);
      const wHrs = randInt(rng, 2, 5);
      const wDist = (wv1 + wv2) * wHrs;

      return {
        ...base,
        visual: {
          kind: 'bar-model',
          totalLabel: `${dist} m apart · combined ${v1 + v2} m/min`,
          parts: [
            { label: `${kid}: ${v1} →`, color: '#2563EB', weight: v1 },
            { label: `← ${kid2}: ${v2}`, color: '#E11D48', weight: v2 },
          ],
        },
        sprintPrompt: `${kid} (${v1} m/min) and ${kid2} (${v2} m/min) start ${dist} m apart and walk toward each other. When do they meet?`,
        correctAnswer: `${mins} minutes`,
        distractors: uniqueDistractors(
          `${mins} minutes`,
          [`${mins + 1} minutes`, `${Math.max(1, mins - 1)} minutes`, `${mins * 2} minutes`],
          (k) => `${mins + k + 1} minutes`,
        ),
        explanation: `Combined speed = ${v1} + ${v2} = ${v1 + v2} m/min → ${dist} ÷ ${v1 + v2} = ${mins} minutes!`,
        wordProblemPrompt: `Two trains start ${wDist} km apart and travel toward each other at ${wv1} km/hr and ${wv2} km/hr. After how many hours do they meet?`,
        wordProblemAnswer: `${wHrs} hours`,
        wordProblemDistractors: uniqueDistractors(
          `${wHrs} hours`,
          [`${wHrs + 1} hours`, `${Math.max(1, wHrs - 1)} hours`, `${wHrs + 2} hours`],
          (k) => `${wHrs + k + 2} hours`,
        ),
        wordProblemStepHint: `Add speeds: ${wv1} + ${wv2} = ${wv1 + wv2} km/hr → ${wDist} ÷ ${wv1 + wv2} = ${wHrs} hours.`,
      };
    }

    // ═══════════ 8. PRISMS, CYLINDERS & SCALE MAPS ═══════════
    case 'm-g6-prism-volume': {
      const baseArea = pick(rng, [12, 15, 18, 20, 24, 25, 30] as const);
      const h = randInt(rng, 4, 9);
      const vol = baseArea * h;

      const tb = pick(rng, [4, 6, 8, 10] as const);
      const th = pick(rng, [3, 4, 5, 6] as const);
      const triArea = (tb * th) / 2;
      const len = randInt(rng, 5, 12);
      const wVol = triArea * len;

      return {
        ...base,
        visual: { kind: 'volume-prism', length: 6, width: 4, height: 5, unit: 'cm', showVolume: true },
        sprintPrompt: `A triangular prism has base area ${baseArea} cm² and height ${h} cm. What is its volume?`,
        correctAnswer: `${vol} cm³`,
        distractors: uniqueDistractors(
          `${vol} cm³`,
          [`${Math.round(vol / 2)} cm³`, `${vol * 2} cm³`, `${baseArea + h} cm³`],
          (k) => `${vol + k * 10} cm³`,
        ),
        explanation: `Volume of any prism = Base Area × Height = ${baseArea} × ${h} = ${vol} cm³!`,
        wordProblemPrompt: `A tent prism has a triangle base (base ${tb} m, height ${th} m) and length ${len} m. What is its volume?`,
        wordProblemAnswer: `${wVol} m³`,
        wordProblemDistractors: uniqueDistractors(
          `${wVol} m³`,
          [`${wVol * 2} m³`, `${Math.max(10, wVol - triArea)} m³`, `${tb * th} m³`],
          (k) => `${wVol + k * 12} m³`,
        ),
        wordProblemStepHint: `Triangle base = ${tb} × ${th} ÷ 2 = ${triArea} m². Volume = ${triArea} × ${len} = ${wVol} m³.`,
      };
    }

    case 'm-g6-cylinder-volume': {
      const r = pick(rng, [2, 3, 4, 5] as const);
      const h = pick(rng, [4, 5, 6, 8, 10] as const);
      const volH = r * r * 314 * h;
      const ans = `${fmtHundredthsClean(volH)} cm³`;

      const wr = pick(rng, [2, 3, 4, 5] as const);
      const wh = pick(rng, [4, 5, 8, 10] as const);
      const wVolH = wr * wr * 314 * wh;
      const wAns = `${fmtHundredthsClean(wVolH)} cm³`;

      return {
        ...base,
        visual: { kind: 'volume-prism', length: Math.min(r * 2, 8), width: Math.min(r, 6), height: Math.min(h, 6), unit: 'cm', showVolume: false },
        sprintPrompt: `Use π ≈ 3.14. A cylinder has radius ${r} cm and height ${h} cm. What is its volume?`,
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [
            `${fmtHundredthsClean(2 * r * 314 * h)} cm³`,
            `${fmtHundredthsClean(r * r * 314)} cm³`,
            `${fmtHundredthsClean(r * 314 * h)} cm³`,
          ],
          (k) => `${fmtHundredthsClean(volH + k * 314)} cm³`,
        ),
        explanation: `Base area = ${r} × ${r} × 3.14 = ${fmtHundredthsClean(r * r * 314)} cm². Multiply by height ${h} → ${ans}!`,
        wordProblemPrompt: `A cylindrical cup has radius ${wr} cm and height ${wh} cm. Using π ≈ 3.14, what is its volume?`,
        wordProblemAnswer: wAns,
        wordProblemDistractors: uniqueDistractors(
          wAns,
          [
            `${fmtHundredthsClean(2 * wr * 314 * wh)} cm³`,
            `${fmtHundredthsClean(wr * wr * 314)} cm³`,
            `${fmtHundredthsClean(wr * wr * 314 * (wh + 1))} cm³`,
          ],
          (k) => `${fmtHundredthsClean(wVolH + k * 314)} cm³`,
        ),
        wordProblemStepHint: `V = ${wr} × ${wr} × 3.14 × ${wh} = ${wAns}.`,
      };
    }

    case 'm-g6-prism-surface': {
      const l = randInt(rng, 4, 8);
      const w = randInt(rng, 2, 5);
      const h = randInt(rng, 2, 5);
      const half = l * w + l * h + w * h;
      const sa = 2 * half;
      const vol = l * w * h;

      const wl = randInt(rng, 5, 8);
      const ww = randInt(rng, 3, 5);
      const wh = randInt(rng, 2, 5);
      const wHalf = wl * ww + wl * wh + ww * wh;
      const wSa = 2 * wHalf;
      const wVol = wl * ww * wh;

      return {
        ...base,
        visual: { kind: 'volume-prism', length: l, width: w, height: h, unit: 'cm', showVolume: false },
        sprintVisual: { kind: 'volume-prism', length: l, width: w, height: h, unit: 'cm', showVolume: false },
        sprintPrompt: `Find the total SURFACE AREA of a ${l} cm × ${w} cm × ${h} cm rectangular box.`,
        correctAnswer: `${sa} cm²`,
        distractors: uniqueDistractors(
          `${sa} cm²`,
          [`${half} cm²`, `${vol} cm²`, `${sa + 2 * l} cm²`],
          (k) => `${sa + k * 4} cm²`,
        ),
        explanation: `2 × (${l}×${w} + ${l}×${h} + ${w}×${h}) = 2 × (${l * w} + ${l * h} + ${w * h}) = 2 × ${half} = ${sa} cm²!`,
        wordProblemPrompt: `How much wrapping paper covers a ${wl} cm × ${ww} cm × ${wh} cm gift box with no overlap?`,
        wordProblemAnswer: `${wSa} cm²`,
        wordProblemDistractors: uniqueDistractors(
          `${wSa} cm²`,
          [`${wHalf} cm²`, `${wVol} cm²`, `${wSa + 12} cm²`],
          (k) => `${wSa + k * 6} cm²`,
        ),
        wordProblemStepHint: `2 × (${wl}×${ww} + ${wl}×${wh} + ${ww}×${wh}) = 2 × ${wHalf} = ${wSa} cm².`,
      };
    }

    case 'm-g6-scale-map': {
      const scale = pick(rng, [500, 1000, 2000, 5000] as const);
      const mapCm = randInt(rng, 2, 9);
      const realM = (mapCm * scale) / 100;
      const scaleStr = scale.toLocaleString('en-US');

      const wScale = pick(rng, [200, 500, 1000, 2500] as const);
      const wMapCm = randInt(rng, 2, 8);
      const wRealM = (wMapCm * wScale) / 100;
      const wScaleStr = wScale.toLocaleString('en-US');

      return {
        ...base,
        visual: {
          kind: 'bar-model',
          totalLabel: `Scale 1 : ${scaleStr} → ${mapCm} cm = ${realM} m`,
          parts: [
            { label: `Map: ${mapCm} cm`, color: '#4F46E5', weight: 1 },
            { label: `Real: ${realM} m`, color: '#059669', weight: 3 },
          ],
        },
        sprintPrompt: `On a 1 : ${scaleStr} scale map, a park trail measures ${mapCm} cm. How many METERS long is the real trail?`,
        correctAnswer: `${realM} m`,
        distractors: uniqueDistractors(
          `${realM} m`,
          [`${realM * 10} m`, `${realM * 100} m`, `${fmtTenthsClean(realM)} m`],
          (k) => `${realM + k * 10} m`,
        ),
        explanation: `${mapCm} × ${scaleStr} = ${(mapCm * scale).toLocaleString('en-US')} cm ÷ 100 = ${realM} m!`,
        wordProblemPrompt: `A school blueprint uses scale 1 : ${wScaleStr}. A hallway is ${wMapCm} cm on the blueprint. How long is the real hallway in meters?`,
        wordProblemAnswer: `${wRealM} m`,
        wordProblemDistractors: uniqueDistractors(
          `${wRealM} m`,
          [`${wRealM * 10} m`, `${wRealM * 100} m`, `${Math.max(1, wRealM / 2)} m`],
          (k) => `${wRealM + k * 5} m`,
        ),
        wordProblemStepHint: `${wMapCm} × ${wScaleStr} = ${(wMapCm * wScale).toLocaleString('en-US')} cm → ÷ 100 = ${wRealM} m.`,
      };
    }

    // ═══════════ 9. BASE QUANTITY & PERCENT ═══════════
    case 'm-g6-base-sum': {
      const mult = randInt(rng, 2, 5);
      const baseVal = randInt(rng, 6, 20);
      const total = baseVal * (1 + mult);

      const wMult = randInt(rng, 2, 5);
      const wBase = randInt(rng, 10, 35);
      const wTotal = wBase * (1 + wMult);

      return {
        ...base,
        visual: {
          kind: 'bar-model',
          totalLabel: `Total = ${total} (1 + ${mult} = ${1 + mult} units)`,
          parts: [
            { label: 'Base (1)', color: '#059669', weight: 1 },
            { label: `Compared (${mult}×)`, color: '#10B981', weight: mult },
          ],
        },
        sprintPrompt: `Red ribbon is ${mult} times as long as blue ribbon. Together they total ${total} m. How long is the BLUE ribbon (base)?`,
        correctAnswer: `${baseVal} m`,
        distractors: uniqueDistractors(
          `${baseVal} m`,
          [`${baseVal * mult} m`, `${Math.round(total / mult)} m`, `${baseVal + 4} m`],
          (k) => `${baseVal + k * 3} m`,
        ),
        explanation: `Blue = 1 unit, Red = ${mult} units → Total = ${1 + mult} units = ${total} m → Blue = ${total} ÷ ${1 + mult} = ${baseVal} m!`,
        wordProblemPrompt: `A jacket costs ${wMult} times as much as a hat. Together they cost $${wTotal}. How much does the HAT cost?`,
        wordProblemAnswer: `$${wBase}`,
        wordProblemDistractors: uniqueDistractors(
          `$${wBase}`,
          [`$${wBase * wMult}`, `$${wBase + 5}`, `$${Math.max(5, wBase - 5)}`],
          (k) => `$${wBase + k * 4}`,
        ),
        wordProblemStepHint: `1 + ${wMult} = ${1 + wMult} units = $${wTotal} → Hat = $${wTotal} ÷ ${1 + wMult} = $${wBase}.`,
      };
    }

    case 'm-g6-base-diff': {
      const mult = randInt(rng, 3, 6);
      const baseVal = randInt(rng, 5, 18);
      const diff = baseVal * (mult - 1);

      const wMult = randInt(rng, 3, 5);
      const wBase = randInt(rng, 6, 20);
      const wDiff = wBase * (wMult - 1);

      return {
        ...base,
        visual: {
          kind: 'bar-model',
          totalLabel: `Diff = ${diff} (${mult} − 1 = ${mult - 1} units)`,
          parts: [
            { label: 'Base (1)', color: '#059669', weight: 1 },
            { label: `Extra (${mult - 1} units = ${diff})`, color: '#F59E0B', weight: mult - 1 },
          ],
        },
        sprintPrompt: `A large tank holds ${mult} times as much water as a small tank. The difference is ${diff} L. How much does the SMALL tank hold?`,
        correctAnswer: `${baseVal} L`,
        distractors: uniqueDistractors(
          `${baseVal} L`,
          [`${baseVal * mult} L`, `${Math.round(diff / mult)} L`, `${baseVal + 4} L`],
          (k) => `${baseVal + k * 3} L`,
        ),
        explanation: `${mult} − 1 = ${mult - 1} units = ${diff} L → Small tank (1 unit) = ${diff} ÷ ${mult - 1} = ${baseVal} L!`,
        wordProblemPrompt: `${kid} has ${wMult} times as many cards as ${kid2}. ${kid} has ${wDiff} MORE cards than ${kid2}. How many cards does ${kid2} have?`,
        wordProblemAnswer: `${wBase} cards`,
        wordProblemDistractors: uniqueDistractors(
          `${wBase} cards`,
          [`${wBase * wMult} cards`, `${wBase + 4} cards`, `${Math.max(2, wBase - 3)} cards`],
          (k) => `${wBase + k * 2} cards`,
        ),
        wordProblemStepHint: `${wMult} − 1 = ${wMult - 1} units = ${wDiff} → ${kid2} = ${wDiff} ÷ ${wMult - 1} = ${wBase} cards.`,
      };
    }

    case 'm-g6-percent-discount': {
      const pctOff = pick(rng, [10, 20, 25, 30, 40] as const);
      const step = pctOff === 25 ? 20 : 10;
      const orig = randInt(rng, 5, 12) * step;
      const saved = (orig * pctOff) / 100;
      const sale = orig - saved;

      const wPct = pick(rng, [10, 20, 25, 30] as const);
      const wStep = wPct === 25 ? 20 : 10;
      const wOrig = randInt(rng, 5, 10) * wStep;
      const wSaved = (wOrig * wPct) / 100;
      const wSale = wOrig - wSaved;

      return {
        ...base,
        visual: {
          kind: 'bar-model',
          totalLabel: `$${orig} at ${pctOff}% off → pay ${100 - pctOff}%`,
          parts: [
            { label: `Pay ${100 - pctOff}%`, color: '#059669', weight: 100 - pctOff },
            { label: `Off ${pctOff}%`, color: '#F59E0B', weight: pctOff },
          ],
        },
        sprintPrompt: `A $${orig} backpack is on sale for ${pctOff}% off. What is the sale price?`,
        correctAnswer: `$${sale}`,
        distractors: uniqueDistractors(
          `$${sale}`,
          [`$${saved}`, `$${orig - pctOff}`, `$${sale + 10}`],
          (k) => `$${sale + k * 4}`,
        ),
        explanation: `${pctOff}% of $${orig} is $${saved} off → $${orig} − $${saved} = $${sale}!`,
        wordProblemPrompt: `A $${wOrig} skateboard is ${wPct}% off. How much does ${kid} pay?`,
        wordProblemAnswer: `$${wSale}`,
        wordProblemDistractors: uniqueDistractors(
          `$${wSale}`,
          [`$${wSaved}`, `$${wOrig - wPct}`, `$${wSale + 10}`],
          (k) => `$${wSale + k * 5}`,
        ),
        wordProblemStepHint: `${wPct}% of $${wOrig} = $${wSaved} off → $${wOrig} − $${wSaved} = $${wSale}.`,
      };
    }

    case 'm-g6-percent-find-base': {
      const pctOff = pick(rng, [20, 25, 30, 40] as const);
      const payPct = 100 - pctOff;
      const orig = randInt(rng, 3, 12) * 20;
      const sale = (orig * payPct) / 100;

      const wPct = pick(rng, [20, 25, 50] as const);
      const mult = 100 / wPct;
      const wPart = randInt(rng, 5, 16);
      const wTotal = wPart * mult;

      return {
        ...base,
        visual: {
          kind: 'bar-model',
          totalLabel: `Sale $${sale} is ${payPct}% of Original`,
          parts: [
            { label: `${payPct}% = $${sale}`, color: '#059669', weight: payPct },
            { label: `${pctOff}% off`, color: '#94A3B8', weight: pctOff },
          ],
        },
        sprintPrompt: `After a ${pctOff}% discount (paying ${payPct}%), a coat costs $${sale}. What was its ORIGINAL price?`,
        correctAnswer: `$${orig}`,
        distractors: uniqueDistractors(
          `$${orig}`,
          [`$${sale + pctOff}`, `$${orig + 20}`, `$${Math.max(10, orig - 20)}`],
          (k) => `$${orig + k * 10}`,
        ),
        explanation: `${payPct}% of Original = $${sale} → Original = $${sale} ÷ ${payPct / 100} = $${orig}!`,
        wordProblemPrompt: `${wPct}% of the students in a club play chess. If ${wPart} students play chess, how many students are in the whole club?`,
        wordProblemAnswer: `${wTotal} students`,
        wordProblemDistractors: uniqueDistractors(
          `${wTotal} students`,
          [`${wPart * (mult - 1)} students`, `${wTotal + wPart} students`, `${wPart + wPct} students`],
          (k) => `${wTotal + k * 4} students`,
        ),
        wordProblemStepHint: `${wPct}% = 1/${mult} of the club is ${wPart} → Total = ${wPart} × ${mult} = ${wTotal} students.`,
      };
    }

    // ═══════════ 10. PRE-ALGEBRA & PROBLEM SOLVING ═══════════
    case 'm-g6-solve-linear': {
      const a = randInt(rng, 2, 7);
      const x = randInt(rng, 3, 12);
      const isAdd = rng() < 0.65;
      const maxSubB = Math.max(2, Math.min(15, a * x - 2));
      const b = isAdd ? randInt(rng, 3, 15) : randInt(rng, 2, maxSubB);
      const c = isAdd ? a * x + b : a * x - b;
      const expr = isAdd ? `${a}x + ${b} = ${c}` : `${a}x − ${b} = ${c}`;

      const wa = randInt(rng, 3, 6);
      const wx = randInt(rng, 4, 12);
      const wb = randInt(rng, 4, 12);
      const wc = wa * wx + wb;

      return {
        ...base,
        visual: {
          kind: 'bar-model',
          totalLabel: expr,
          parts: [
            { label: `${a}x`, color: '#9333EA', weight: a * x },
            { label: isAdd ? `+${b}` : `−${b}`, color: '#F59E0B', weight: b },
          ],
        },
        sprintPrompt: `Solve for x: ${expr}`,
        correctAnswer: String(x),
        distractors: uniqueDistractors(
          String(x),
          [String(x + 1), String(Math.max(1, x - 1)), String(a * x)],
          (k) => String(x + k + 1),
        ),
        explanation: `${isAdd ? `Subtract ${b}` : `Add ${b}`} on both sides: ${a}x = ${a * x}. Divide by ${a}: x = ${x}!`,
        wordProblemPrompt: `${kid} bought ${wa} identical notebooks plus a $${wb} pen for $${wc} total. How much did 1 notebook cost?`,
        wordProblemAnswer: `$${wx}`,
        wordProblemDistractors: uniqueDistractors(
          `$${wx}`,
          [`$${wx + 1}`, `$${Math.max(1, wx - 1)}`, `$${wa * wx}`],
          (k) => `$${wx + k + 2}`,
        ),
        wordProblemStepHint: `${wa}x + ${wb} = ${wc} → ${wa}x = ${wa * wx} → x = $${wx}.`,
      };
    }

    case 'm-g6-chicken-rabbit': {
      const chickens = randInt(rng, 3, 10);
      const rabbits = randInt(rng, 3, 9);
      const heads = chickens + rabbits;
      const legs = chickens * 2 + rabbits * 4;

      const bikes = randInt(rng, 4, 10);
      const cars = randInt(rng, 3, 9);
      const vehicles = bikes + cars;
      const wheels = bikes * 2 + cars * 4;

      return {
        ...base,
        visual: {
          kind: 'bar-model',
          totalLabel: `${heads} heads, ${legs} legs`,
          parts: [
            { label: 'Chickens (2 legs)', color: '#F59E0B', weight: chickens },
            { label: 'Rabbits (4 legs)', color: '#9333EA', weight: rabbits },
          ],
        },
        sprintPrompt: `A farm pen has ${heads} chickens and rabbits in all, with ${legs} legs total. How many RABBITS (4 legs) are there?`,
        correctAnswer: `${rabbits} rabbits`,
        distractors: uniqueDistractors(
          `${rabbits} rabbits`,
          [`${chickens} rabbits`, `${rabbits + 1} rabbits`, `${Math.max(1, rabbits - 1)} rabbits`],
          (k) => `${rabbits + k + 1} rabbits`,
        ),
        explanation: `If all ${heads} were chickens: ${heads * 2} legs. Extra ${legs - heads * 2} legs ÷ (4 − 2) = ${rabbits} rabbits!`,
        wordProblemPrompt: `A lot has ${vehicles} cars (4 wheels) and bicycles (2 wheels) with ${wheels} wheels total. How many CARS are parked?`,
        wordProblemAnswer: `${cars} cars`,
        wordProblemDistractors: uniqueDistractors(
          `${cars} cars`,
          [`${bikes} cars`, `${cars + 1} cars`, `${Math.max(1, cars - 1)} cars`],
          (k) => `${cars + k + 1} cars`,
        ),
        wordProblemStepHint: `All ${vehicles} as bikes = ${vehicles * 2} wheels. Extra ${wheels - vehicles * 2} ÷ 2 = ${cars} cars.`,
      };
    }

    case 'm-g6-age-gap': {
      // Guarantee clean positive yearsLater: gap = (mult - 1) * targetKidAge, targetKidAge > currentKidAge
      const mult = pick(rng, [3, 4] as const);
      const yearsLater = randInt(rng, 2, 6);
      const kidNow = randInt(rng, 7, 11);
      const targetKid = kidNow + yearsLater;
      const gap = (mult - 1) * targetKid;
      const momNow = kidNow + gap;

      const wMult = pick(rng, [3, 4] as const);
      const wTargetKid = randInt(rng, 9, 14);
      const wGap = (wMult - 1) * wTargetKid;
      const wKidNow = wTargetKid - randInt(rng, 2, 5);
      const wDadNow = wKidNow + wGap;

      return {
        ...base,
        visual: {
          kind: 'bar-model',
          totalLabel: `Age gap stays ${gap} yrs (${mult} − 1 = ${mult - 1} units)`,
          parts: [
            { label: `${kid} (1 unit)`, color: '#0D9488', weight: 1 },
            { label: `Gap = ${gap} (${mult - 1} units)`, color: '#9333EA', weight: mult - 1 },
          ],
        },
        sprintPrompt: `Mom is ${momNow} and ${kid} is ${kidNow} (age gap = ${gap}). In how many years will Mom be ${mult} times as old as ${kid}?`,
        correctAnswer: `${yearsLater} years`,
        distractors: uniqueDistractors(
          `${yearsLater} years`,
          [`${targetKid} years`, `${yearsLater + 2} years`, `${Math.max(1, yearsLater - 1)} years`],
          (k) => `${yearsLater + k + 2} years`,
        ),
        explanation: `Age gap stays ${gap} = (${mult} − 1) units → ${kid} will be ${gap} ÷ ${mult - 1} = ${targetKid} → ${targetKid} − ${kidNow} = ${yearsLater} years!`,
        wordProblemPrompt: `Dad is ${wDadNow} and ${kid2} is ${wKidNow} (age gap = ${wGap}). When Dad is ${wMult} times as old as ${kid2}, how old will ${kid2} be?`,
        wordProblemAnswer: `${wTargetKid} years old`,
        wordProblemDistractors: uniqueDistractors(
          `${wTargetKid} years old`,
          [`${wTargetKid + 2} years old`, `${wTargetKid - 2} years old`, `${wTargetKid - wKidNow} years old`],
          (k) => `${wTargetKid + k + 2} years old`,
        ),
        wordProblemStepHint: `Gap ${wGap} = (${wMult} − 1) units → ${kid2} will be ${wGap} ÷ ${wMult - 1} = ${wTargetKid} years old.`,
      };
    }

    case 'm-g6-tree-planting': {
      const gap = pick(rng, [5, 10, 15, 20, 25] as const);
      const intervals = randInt(rng, 6, 14);
      const roadLen = gap * intervals;
      const treesBoth = intervals + 1;

      const wGap = pick(rng, [10, 15, 20, 25] as const);
      const wIntervals = randInt(rng, 5, 12);
      const wBridgeLen = wGap * wIntervals;
      const lightsNeither = wIntervals - 1;

      return {
        ...base,
        visual: {
          kind: 'number-line-round',
          low: 0,
          mid: roadLen / 2,
          high: roadLen,
          value: roadLen / 2,
          showMid: true,
        },
        sprintPrompt: `Trees are planted every ${gap} m along one side of a ${roadLen} m road, including BOTH ends. How many trees in all?`,
        correctAnswer: `${treesBoth} trees`,
        distractors: uniqueDistractors(
          `${treesBoth} trees`,
          [`${intervals} trees`, `${intervals - 1} trees`, `${treesBoth + 1} trees`],
          (k) => `${treesBoth + k + 1} trees`,
        ),
        explanation: `Intervals = ${roadLen} ÷ ${gap} = ${intervals}. Both ends get a tree → ${intervals} + 1 = ${treesBoth} trees!`,
        wordProblemPrompt: `Streetlights stand every ${wGap} m along a ${wBridgeLen} m bridge, with NO light at either end. How many streetlights?`,
        wordProblemAnswer: `${lightsNeither} lights`,
        wordProblemDistractors: uniqueDistractors(
          `${lightsNeither} lights`,
          [`${wIntervals} lights`, `${wIntervals + 1} lights`, `${Math.max(1, lightsNeither - 1)} lights`],
          (k) => `${lightsNeither + k + 2} lights`,
        ),
        wordProblemStepHint: `Intervals = ${wBridgeLen} ÷ ${wGap} = ${wIntervals}. Neither end gets a light → ${wIntervals} − 1 = ${lightsNeither} lights.`,
      };
    }

    default:
      return null;
  }
}
