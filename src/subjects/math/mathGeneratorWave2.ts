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
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

function fmtComma(n: number): string {
  const neg = n < 0;
  const abs = Math.abs(n);
  const s = abs >= 1000 ? abs.toLocaleString('en-US') : String(abs);
  return neg ? `−${s}` : s;
}

/** Formats an exact integer scaled by 100 (hundredths) with ZERO IEEE-754 float noise. */
function fmtHundredths(h: number): string {
  const neg = h < 0;
  const abs = Math.abs(Math.round(h));
  const whole = Math.floor(abs / 100);
  const rem = abs % 100;
  const wStr = whole >= 1000 ? whole.toLocaleString('en-US') : String(whole);
  if (rem === 0) return neg ? `−${wStr}` : wStr;
  const fracStr = rem % 10 === 0 ? String(rem / 10) : String(rem).padStart(2, '0');
  return `${neg ? '−' : ''}${wStr}.${fracStr}`;
}

/** Formats an exact integer scaled by 1000 (thousandths) cleanly without trailing zeros. */
function fmtThousandths(t: number): string {
  const neg = t < 0;
  const abs = Math.abs(Math.round(t));
  const whole = Math.floor(abs / 1000);
  const rem = abs % 1000;
  const wStr = whole >= 1000 ? whole.toLocaleString('en-US') : String(whole);
  if (rem === 0) return neg ? `−${wStr}` : wStr;
  const fracStr = String(rem).padStart(3, '0').replace(/0+$/, '');
  return `${neg ? '−' : ''}${wStr}.${fracStr}`;
}

function fmtSimplifiedFraction(num: number, den: number): string {
  const g = gcd(num, den);
  const sn = num / g;
  const sd = den / g;
  if (sd === 1) return String(sn);
  if (sn > sd) {
    const w = Math.floor(sn / sd);
    const r = sn % sd;
    return `${w} ${r}/${sd}`;
  }
  return `${sn}/${sd}`;
}

function normalizeChoiceKey(s: string): string {
  const trimmed = s.trim().replace(/,/g, '');
  const mixed = trimmed.match(/^(\d+)\s+(\d+)\s*\/\s*(\d+)(.*)$/);
  if (mixed) {
    const totalN = Number(mixed[1]) * Number(mixed[3]) + Number(mixed[2]);
    const d = Number(mixed[3]);
    if (d > 0) {
      const g = gcd(totalN, d);
      return `${totalN / g}/${d / g}${mixed[4].trim()}`;
    }
  }
  const frac = trimmed.match(/^(\d+)\s*\/\s*(\d+)(.*)$/);
  if (frac) {
    const n = Number(frac[1]);
    const d = Number(frac[2]);
    if (d > 0) {
      const g = gcd(n, d);
      return `${n / g}/${d / g}${frac[3].trim()}`;
    }
  }
  return trimmed;
}

function uniqueDistractors(
  correct: string,
  candidates: string[],
  fallback: (attempt: number) => string,
): [string, string, string] {
  const out: string[] = [];
  const seen = new Set<string>([correct.trim(), normalizeChoiceKey(correct)]);
  for (const c of candidates) {
    if (!c) continue;
    const key = normalizeChoiceKey(c);
    if (seen.has(c.trim()) || seen.has(key)) continue;
    seen.add(c.trim());
    seen.add(key);
    out.push(c);
    if (out.length === 3) break;
  }
  let attempt = 1;
  while (out.length < 3 && attempt < 60) {
    const f = fallback(attempt);
    attempt += 1;
    const key = normalizeChoiceKey(f);
    if (f && !seen.has(f.trim()) && !seen.has(key)) {
      seen.add(f.trim());
      seen.add(key);
      out.push(f);
    }
  }
  return [out[0], out[1], out[2]];
}

function fmtSigned(n: number): string {
  return n < 0 ? `−${Math.abs(n)}` : String(n);
}

function fmtCoord(x: number, y: number): string {
  return `(${fmtSigned(x)}, ${fmtSigned(y)})`;
}

/**
 * Dynamic Math Generator for all 7 Wave 2A Math Quest Sets (28 skills).
 * Strictly preserves Stage 0 concept visuals (never overwrites `base.visual`),
 * uses exact integer arithmetic, and enforces anti-spoiler `sprintVisual` specs.
 */
export function generateWave2MathItem(
  base: MathSkillItem,
  rng: () => number,
): MathSkillItem | undefined {
  switch (base.id) {
    // ─── Set 1: G4 Rounding 3-Way, Triangles, Protractor & Line Graphs ───
    case 'm-w2-g4-round-3way': {
      const k = randInt(rng, 12, 87);
      const mode = pick(rng, ['up', 'down', 'nearest'] as const);
      // Choose tail so 'up' and 'down' differ from 'nearest' in pedagogically rich ways
      const tail =
        mode === 'up'
          ? randInt(rng, 105, 480)
          : mode === 'down'
            ? randInt(rng, 520, 895)
            : pick(rng, [randInt(rng, 120, 480), randInt(rng, 520, 890)]);
      const n = k * 1000 + tail;
      const ans =
        mode === 'up'
          ? (k + 1) * 1000
          : mode === 'down'
            ? k * 1000
            : tail >= 500
              ? (k + 1) * 1000
              : k * 1000;
      const modeLabel =
        mode === 'up'
          ? 'UP (無條件進入)'
          : mode === 'down'
            ? 'DOWN (無條件捨去)'
            : 'to the NEAREST (四捨五入)';
      const ansStr = fmtComma(ans);
      const cakes = randInt(rng, 14, 48) * 100 + randInt(rng, 15, 85);
      const fullCakes = Math.floor(cakes / 100) * 100;
      return {
        ...base,
        sprintPrompt: `Round ${fmtComma(n)} ${modeLabel} to the 1,000s place.`,
        sprintVisual: {
          kind: 'number-line-round',
          low: k * 1000,
          mid: k * 1000 + 500,
          high: (k + 1) * 1000,
          value: n,
          showMid: true,
        },
        correctAnswer: ansStr,
        distractors: uniqueDistractors(
          ansStr,
          [
            fmtComma(ans === k * 1000 ? (k + 1) * 1000 : k * 1000),
            fmtComma(Math.round(n / 100) * 100),
            fmtComma((k + 2) * 1000),
            fmtComma((k - 1) * 1000),
          ],
          (i) => fmtComma((k + i + 2) * 1000),
        ),
        explanation:
          mode === 'up'
            ? `Round UP (無條件進入) raises ${fmtComma(n)} to ${ansStr} whenever trailing digits > 0!`
            : mode === 'down'
              ? `Round DOWN (無條件捨去) drops the trailing ${tail}, giving ${ansStr}!`
              : `Check the hundreds digit of ${fmtComma(n)} (${Math.floor(tail / 100)}): ${tail >= 500 ? '≥ 5 so round up' : '< 5 so round down'} to ${ansStr}!`,
        wordProblemPrompt: `A bakery made ${fmtComma(cakes)} pineapple cakes and packs 100 per carton. Using round-DOWN (無條件捨去), how many cakes fill COMPLETE cartons?`,
        wordProblemAnswer: `${fmtComma(fullCakes)} cakes`,
        wordProblemDistractors: uniqueDistractors(
          `${fmtComma(fullCakes)} cakes`,
          [
            `${fmtComma(fullCakes + 100)} cakes`,
            `${fmtComma(cakes)} cakes`,
            `${fmtComma(fullCakes - 100)} cakes`,
          ],
          (i) => `${fmtComma(fullCakes + (i + 1) * 100)} cakes`,
        ),
        wordProblemStepHint: 'Round down to the hundreds place so only full 100-cake cartons are counted.',
      };
    }

    case 'm-w2-g4-triangle-angles': {
      const a = randInt(rng, 25, 75);
      const b = randInt(rng, 30, 80);
      const c = 180 - a - b;
      const ans = `${c}°`;
      const rightB = randInt(rng, 22, 68);
      const rightC = 90 - rightB;
      return {
        ...base,
        sprintPrompt: `A triangle has angles ${a}° and ${b}°. What is the 3rd angle?`,
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [`${a + b}°`, `${Math.max(10, c - 10)}°`, `${c + 10}°`, `${Math.abs(a - b) + 20}°`],
          (i) => `${c + i * 5}°`,
        ),
        explanation: `The 3 angles of every triangle add to 180°: 180° − ${a}° − ${b}° = ${c}°!`,
        wordProblemPrompt: `A right-triangle pennant has a 90° corner and a ${rightB}° corner. What is the third angle?`,
        wordProblemAnswer: `${rightC}°`,
        wordProblemDistractors: uniqueDistractors(
          `${rightC}°`,
          [`${rightC + 10}°`, `${Math.max(10, rightC - 10)}°`, `${180 - rightB}°`],
          (i) => `${rightC + i * 4}°`,
        ),
        wordProblemStepHint: `Subtract 90° and ${rightB}° from 180° (or 90° − ${rightB}°)!`,
      };
    }

    case 'm-w2-g4-dual-protractor': {
      // Avoid 90° so inner and outer rings ALWAYS differ and test real scale-reading!
      const deg = pick(rng, [30, 40, 45, 50, 60, 70, 110, 120, 130, 135, 140, 150]);
      const side = pick(rng, ['right', 'left'] as const);
      const wrongScale = 180 - deg;
      const ans = `${deg}°`;
      const acuteDeg = pick(rng, [35, 45, 55, 65]);
      const supDeg = 180 - acuteDeg;
      return {
        ...base,
        sprintPrompt:
          'Read the angle on this dual-scale protractor (check which 0° mark sits on the baseline ray!):',
        sprintVisual: {
          kind: 'protractor-dual',
          degrees: deg,
          side,
          showDegrees: false,
          label: 'Start from the 0° baseline ray',
        },
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [`${wrongScale}°`, `${deg + 10}°`, `${Math.max(10, deg - 10)}°`],
          (i) => `${deg + i * 5}°`,
        ),
        explanation: `The baseline points ${side} to the ${side === 'right' ? 'INNER' : 'OUTER'} 0°, and the second ray crosses ${deg}° (${deg < 90 ? 'acute < 90°' : 'obtuse > 90°'})!`,
        wordProblemPrompt: `An angle opens ${acuteDeg}° from the right 0° ray (inner scale). Its ray also passes ${supDeg}° on the outer ring. Which measure is right and why?`,
        wordProblemAnswer: `${acuteDeg}° because the opening is acute (< 90°)`,
        wordProblemDistractors: [
          `${supDeg}° because the outer ring is always right`,
          `${acuteDeg + 90}° because you add a right angle`,
          `${supDeg - acuteDeg}° because you subtract both rings`,
        ],
        wordProblemStepHint: 'Compare the angle visually against a 90° square corner to verify your scale!',
      };
    }

    case 'm-w2-g4-line-graph': {
      const start = randInt(rng, 16, 22);
      const d1 = randInt(rng, 1, 3);
      const bigJump = randInt(rng, 5, 8);
      const d3 = randInt(rng, -3, -1);
      const slot = pick(rng, [0, 1, 2] as const);
      const deltas =
        slot === 0 ? [bigJump, d1, d3] : slot === 1 ? [d1, bigJump, d3] : [d1, d3, bigJump];
      const v0 = start;
      const v1 = v0 + deltas[0];
      const v2 = v1 + deltas[1];
      const v3 = v2 + deltas[2];
      const points = [
        { label: 'Mon', value: v0 },
        { label: 'Tue', value: v1 },
        { label: 'Wed', value: v2 },
        { label: 'Thu', value: v3 },
      ];
      const maxVal = Math.max(v0, v1, v2, v3);
      const maxY = Math.ceil((maxVal + 3) / 4) * 4;
      const labels = [
        `Mon to Tue (${deltas[0] >= 0 ? '+' : '−'}${Math.abs(deltas[0])}°C)`,
        `Tue to Wed (${deltas[1] >= 0 ? '+' : '−'}${Math.abs(deltas[1])}°C)`,
        `Wed to Thu (${deltas[2] >= 0 ? '+' : '−'}${Math.abs(deltas[2])}°C)`,
      ];
      const ans = labels[slot];
      const w1 = randInt(rng, 12, 22);
      const g1 = randInt(rng, 5, 9);
      const g2 = g1 + randInt(rng, 3, 7);
      const w2 = w1 + g1;
      const w3 = w2 + g2;
      const diff = g2 - g1;
      return {
        ...base,
        sprintPrompt: 'Between which two consecutive days did the temperature INCREASE the MOST?',
        sprintVisual: {
          kind: 'line-graph',
          title: 'Daily Temperature (°C)',
          yUnit: '°C',
          points,
          maxY,
        },
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [...labels.filter((_, i) => i !== slot), `Mon to Thu (${v3 - v0 >= 0 ? '+' : '−'}${Math.abs(v3 - v0)}°C total)`],
          (i) => `Thu to Fri (+${i}°C)`,
        ),
        explanation: `${ans} has the steepest upward segment on the line graph!`,
        wordProblemPrompt: `A sunflower measured ${w1} cm in Week 1, ${w2} cm in Week 2, and ${w3} cm in Week 3. How much MORE did it grow in Week 2→3 than Week 1→2?`,
        wordProblemAnswer: `${diff} cm more`,
        wordProblemDistractors: uniqueDistractors(
          `${diff} cm more`,
          [`${g1} cm more`, `${g2} cm more`, `${g1 + g2} cm more`],
          (i) => `${diff + i + 1} cm more`,
        ),
        wordProblemStepHint: `Week 1→2 grew ${w2}−${w1} = ${g1} cm; Week 2→3 grew ${w3}−${w2} = ${g2} cm. Find ${g2} − ${g1}!`,
      };
    }

    // ─── Set 2: G5 Fraction × Fraction & Mixed ───
    case 'm-w2-g5-frac-times-frac': {
      const pairs: Array<[number, number, number, number]> = [
        [2, 3, 3, 5],
        [3, 4, 2, 5],
        [2, 5, 3, 4],
        [3, 5, 2, 3],
        [3, 4, 4, 5],
        [2, 3, 3, 4],
        [4, 5, 1, 2],
        [5, 6, 3, 5],
      ];
      const [aN, aD, bN, bD] = pick(rng, pairs);
      const ans = fmtSimplifiedFraction(aN * bN, aD * bD);
      const wpPairs: Array<[number, number, number, number]> = [
        [3, 4, 2, 3],
        [4, 5, 3, 4],
        [2, 3, 3, 4],
        [5, 6, 2, 5],
      ];
      const [wAN, wAD, wBN, wBD] = pick(rng, wpPairs);
      const wpAns = `${fmtSimplifiedFraction(wAN * wBN, wAD * wBD)} of the board`;
      return {
        ...base,
        sprintPrompt: `What is ${aN}/${aD} × ${bN}/${bD} in simplest form?`,
        sprintVisual: {
          kind: 'fraction-area-grid',
          aNum: aN,
          aDen: aD,
          bNum: bN,
          bDen: bD,
          showProduct: false,
          label: `Overlap of ${aN}/${aD} and ${bN}/${bD}`,
        },
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [
            fmtSimplifiedFraction(aN + bN, aD + bD),
            fmtSimplifiedFraction(aN * bN + 1, aD * bD),
            fmtSimplifiedFraction(aN * bD, aD * bN),
            fmtSimplifiedFraction(Math.max(1, aN * bN - 1), aD * bD),
          ],
          (i) => `${i}/${aD * bD}`,
        ),
        explanation: `Multiply tops (${aN}×${bN}=${aN * bN}) and bottoms (${aD}×${bD}=${aD * bD}), then simplify to ${ans}!`,
        wordProblemPrompt: `Mina painted ${wAN}/${wAD} of a poster board and covered ${wBN}/${wBD} of that painted part with stars. What fraction of the WHOLE board has stars?`,
        wordProblemAnswer: wpAns,
        wordProblemDistractors: uniqueDistractors(
          wpAns,
          [
            `${fmtSimplifiedFraction(wAN + wBN, wAD + wBD)} of the board`,
            `${fmtSimplifiedFraction(wAN * wBN + 1, wAD * wBD)} of the board`,
            `${fmtSimplifiedFraction(wAN, wAD + wBD)} of the board`,
          ],
          (i) => `${fmtSimplifiedFraction(i, wAD * wBD)} of the board`,
        ),
        wordProblemStepHint: `Multiply ${wAN}/${wAD} × ${wBN}/${wBD}, then simplify!`,
      };
    }

    case 'm-w2-g5-unit-frac-of': {
      const combos: Array<[number, number, number]> = [
        [4, 5, 2],
        [3, 4, 3],
        [6, 7, 3],
        [3, 5, 3],
        [4, 9, 2],
        [2, 5, 2],
        [5, 6, 5],
        [8, 9, 4],
      ];
      const [aN, aD, k] = pick(rng, combos);
      const ans = fmtSimplifiedFraction(aN, aD * k);
      const wpN = pick(rng, [2, 3, 4]);
      const wpD = wpN + pick(rng, [1, 2, 3]);
      const wpAns = `${fmtSimplifiedFraction(wpN, wpD * wpN)} L`;
      return {
        ...base,
        sprintPrompt: `What is ${aN}/${aD} × 1/${k} in simplest form?`,
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [
            fmtSimplifiedFraction(aN, aD + k),
            fmtSimplifiedFraction(aN + 1, aD * k),
            fmtSimplifiedFraction(aN * k, aD),
            `1/${aD}`,
          ],
          (i) => fmtSimplifiedFraction(i, aD * k),
        ),
        explanation: `Multiplying by 1/${k} divides the fraction into ${k} equal parts: ${aN}/${aD * k} = ${ans}!`,
        wordProblemPrompt: `A pitcher holds ${wpN}/${wpD} L of winter melon tea. Leo drinks 1/${wpN} of the tea. How many liters did Leo drink?`,
        wordProblemAnswer: wpAns,
        wordProblemDistractors: uniqueDistractors(
          wpAns,
          [
            `${fmtSimplifiedFraction(wpN, wpD + wpN)} L`,
            `${fmtSimplifiedFraction(wpN - 1, wpD)} L`,
            `1/${wpN} L`,
          ],
          (i) => `${fmtSimplifiedFraction(i, wpD * 2)} L`,
        ),
        wordProblemStepHint: `Multiply ${wpN}/${wpD} × 1/${wpN} and cross-cancel ${wpN}!`,
      };
    }

    case 'm-w2-g5-mixed-mult': {
      const cases: Array<[number, number, number, number, number]> = [
        [1, 1, 2, 4, 5], // 3/2 * 4/5 = 6/5 = 1 1/5
        [1, 1, 3, 3, 4], // 4/3 * 3/4 = 1
        [1, 1, 4, 2, 5], // 5/4 * 2/5 = 1/2
        [1, 2, 3, 3, 5], // 5/3 * 3/5 = 1
        [2, 1, 2, 2, 5], // 5/2 * 2/5 = 1
        [1, 1, 2, 2, 3], // 3/2 * 2/3 = 1
        [2, 1, 4, 2, 3], // 9/4 * 2/3 = 3/2 = 1 1/2
        [1, 3, 5, 5, 8], // 8/5 * 5/8 = 1
        [1, 1, 2, 3, 4], // 3/2 * 3/4 = 9/8 = 1 1/8
        [2, 1, 3, 3, 7], // 7/3 * 3/7 = 1
      ];
      const [w, n, d, bN, bD] = pick(rng, cases);
      const impN = w * d + n;
      const ans = fmtSimplifiedFraction(impN * bN, d * bD);
      const wpCases: Array<[number, number, number, number, number]> = [
        [1, 1, 4, 2, 5], // 1/2 cup
        [1, 1, 2, 2, 3], // 1 cup
        [2, 1, 4, 2, 3], // 1 1/2 cups
        [1, 1, 3, 3, 8], // 1/2 cup
      ];
      const [ww, wn, wd, wbn, wbd] = pick(rng, wpCases);
      const wpVal = fmtSimplifiedFraction((ww * wd + wn) * wbn, wd * wbd);
      const wpUnit = wpVal === '1' || wpVal.includes('/') && !wpVal.includes(' ') ? 'cup' : 'cups';
      const wpAns = `${wpVal} ${wpUnit}`;
      return {
        ...base,
        sprintPrompt: `What is ${w} ${n}/${d} × ${bN}/${bD} in simplest form?`,
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [
            fmtSimplifiedFraction(w * d * bN + n, d * bD),
            fmtSimplifiedFraction(impN * bN + d, d * bD),
            fmtSimplifiedFraction(Math.max(1, impN * bN - bN), d * bD),
            `${w} ${fmtSimplifiedFraction(n * bN, d * bD)}`,
          ],
          (i) => fmtSimplifiedFraction(impN * bN + i, d * bD),
        ),
        explanation: `Convert ${w} ${n}/${d} = ${impN}/${d}, then multiply (${impN}/${d}) × (${bN}/${bD}) = ${ans}!`,
        wordProblemPrompt: `A pancake recipe uses ${ww} ${wn}/${wd} cups of flour per batch. How much flour is needed for ${wbn}/${wbd} of a batch?`,
        wordProblemAnswer: wpAns,
        wordProblemDistractors: uniqueDistractors(
          wpAns,
          [
            `${fmtSimplifiedFraction((ww * wd + wn) * wbn + wd, wd * wbd)} cups`,
            `${fmtSimplifiedFraction(wn * wbn, wd * wbd)} cup`,
            `${ww} ${fmtSimplifiedFraction(wn * wbn, wd * wbd)} cups`,
          ],
          (i) => `${fmtSimplifiedFraction(i, wd)} cup`,
        ),
        wordProblemStepHint: `Rewrite ${ww} ${wn}/${wd} as ${ww * wd + wn}/${wd}, then multiply by ${wbn}/${wbd}!`,
      };
    }

    case 'm-w2-g5-scaling-product': {
      const baseN = pick(rng, [3, 5, 7]);
      const baseD = baseN + pick(rng, [1, 2]);
      const kind = pick(rng, ['lt', 'gt', 'eq'] as const);
      const multStr =
        kind === 'lt'
          ? pick(rng, ['3/4', '2/5', '5/6', '4/7'])
          : kind === 'gt'
            ? pick(rng, ['5/4', '4/3', '1 1/2', '7/5'])
            : pick(rng, ['4/4', '5/5', '6/6']);
      const ans = kind === 'lt' ? '<' : kind === 'gt' ? '>' : '=';
      const wpGrow = rng() < 0.5;
      const wpMult = wpGrow ? pick(rng, ['1 1/3', '1 1/2', '5/4']) : pick(rng, ['3/4', '2/3', '4/5']);
      const wpAns = wpGrow ? `Longer than ${baseN}/${baseD} m` : `Shorter than ${baseN}/${baseD} m`;
      return {
        ...base,
        sprintPrompt: `Without computing, compare: ${baseN}/${baseD} × ${multStr} ___ ${baseN}/${baseD}`,
        correctAnswer: ans,
        distractors: uniqueDistractors(ans, ['<', '>', '=', 'Cannot tell'], () => 'Cannot tell'),
        explanation:
          kind === 'lt'
            ? `Multiplying by ${multStr} (< 1) makes the product SMALLER (<)!`
            : kind === 'gt'
              ? `Multiplying by ${multStr} (> 1) makes the product GREATER (>)!`
              : `Multiplying by ${multStr} (= 1) keeps the value EQUAL (=)!`,
        wordProblemPrompt: `A ribbon is ${baseN}/${baseD} m long. You cut a piece ${wpMult} times that length. How does the new piece compare to ${baseN}/${baseD} m?`,
        wordProblemAnswer: wpAns,
        wordProblemDistractors: uniqueDistractors(
          wpAns,
          [
            `Longer than ${baseN}/${baseD} m`,
            `Shorter than ${baseN}/${baseD} m`,
            `Exactly ${baseN}/${baseD} m`,
            'Zero meters',
          ],
          () => 'Zero meters',
        ),
        wordProblemStepHint: `Compare the multiplier ${wpMult} to 1: ${wpGrow ? '> 1 grows' : '< 1 shrinks'}!`,
      };
    }

    // ─── Set 3: G5 Decimal × Decimal, Scaling, Big Units & Base-10 ───
    case 'm-w2-g5-dec-times-dec': {
      const a = randInt(rng, 2, 9); // tenths: 0.a
      const b = randInt(rng, 2, 9); // tenths: 0.b
      const prodH = a * b; // in hundredths
      const ans = fmtHundredths(prodH);
      const priceT = pick(rng, [15, 25, 35, 45]); // $1.50 .. $4.50 in tenths
      const kgT = pick(rng, [4, 6, 8]); // 0.4, 0.6, 0.8 kg in tenths
      const costH = priceT * kgT; // exact cents!
      const wpAns = `$${Math.floor(costH / 100)}.${String(costH % 100).padStart(2, '0')}`;
      return {
        ...base,
        sprintPrompt: `What is 0.${a} × 0.${b}?`,
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [
            fmtHundredths(prodH * 10),
            fmtThousandths(prodH),
            fmtHundredths((a + b) * 10),
            fmtHundredths(prodH + 10),
          ],
          (i) => fmtHundredths(prodH + i * 2),
        ),
        explanation: `${a} × ${b} = ${prodH}. Total decimal places = 1 + 1 = 2 → ${ans}!`,
        wordProblemPrompt: `Organic fruit costs $${(priceT / 10).toFixed(2)} per kg. If Mia buys 0.${kgT} kg, how much does she pay?`,
        wordProblemAnswer: wpAns,
        wordProblemDistractors: uniqueDistractors(
          wpAns,
          [
            `$${(costH / 10).toFixed(2)}`,
            `$${(costH / 1000).toFixed(2)}`,
            `$${((costH + 50) / 100).toFixed(2)}`,
          ],
          (i) => `$${((costH + i * 25) / 100).toFixed(2)}`,
        ),
        wordProblemStepHint: `Multiply ${priceT} × ${kgT} = ${costH}, then count 2 decimal places!`,
      };
    }

    case 'm-w2-g5-dec-scaling': {
      const baseT = randInt(rng, 24, 85); // 2.4 .. 8.5
      const baseStr = fmtHundredths(baseT * 10);
      const wantGreater = rng() < 0.5;
      const gtVal = pick(rng, ['1.05', '1.12', '1.25']);
      const lt1 = pick(rng, ['0.98', '0.95']);
      const lt2 = pick(rng, ['0.85', '0.72']);
      const ans = wantGreater ? `${baseStr} × ${gtVal}` : `${baseStr} × ${lt2}`;
      const dist = wantGreater
        ? [`${baseStr} × ${lt1}`, `${baseStr} × ${lt2}`, `${baseStr} × 1.0`]
        : [`${baseStr} × ${gtVal}`, `${baseStr} × 1.4`, `${baseStr} × 1.0`];
      return {
        ...base,
        sprintPrompt: `Which product is ${wantGreater ? 'GREATER' : 'LESS'} than ${baseStr}?`,
        correctAnswer: ans,
        distractors: uniqueDistractors(ans, dist, (i) => `${baseStr} × ${wantGreater ? `0.${5 + i}` : `${2 + i}.0`}`),
        explanation: wantGreater
          ? `Only ${gtVal} is > 1, so ${ans} is greater than ${baseStr}!`
          : `Only ${lt2} is < 1, so ${ans} is less than ${baseStr}!`,
        wordProblemPrompt: `A wooden plank is ${baseStr} m long. Without multiplying, which cut is SHORTER than ${baseStr} m?`,
        wordProblemAnswer: '0.75 of the plank',
        wordProblemDistractors: ['1.25 of the plank', '1.05 of the plank', '1.00 of the plank'],
        wordProblemStepHint: 'A multiplier less than 1 (0.75 < 1) always produces a shorter length!',
      };
    }

    case 'm-w2-g5-big-units-mass-area': {
      const unitMode = pick(rng, ['t-kg', 'ha-a', 'a-m2', 'km2-ha'] as const);
      const tenths = randInt(rng, 12, 65); // 1.2 .. 6.5
      const nStr = fmtHundredths(tenths * 10);
      let prompt = '';
      let ans = '';
      let expl = '';
      let d1 = '';
      let d2 = '';
      let d3 = '';
      if (unitMode === 't-kg') {
        const val = tenths * 100;
        prompt = `Convert ${nStr} metric tons (公噸) into kilograms (kg).`;
        ans = `${fmtComma(val)} kg`;
        d1 = `${fmtComma(val / 10)} kg`;
        d2 = `${fmtComma(val * 10)} kg`;
        d3 = `${fmtHundredths(tenths * 10)} kg`;
        expl = `1 metric ton (公噸) = 1,000 kg → ${nStr} × 1,000 = ${ans}!`;
      } else if (unitMode === 'ha-a') {
        const val = tenths * 10;
        prompt = `Convert ${nStr} hectares (公頃) into ares (公畝).`;
        ans = `${fmtComma(val)} a`;
        d1 = `${fmtComma(val * 10)} a`;
        d2 = `${fmtComma(val * 100)} a`;
        d3 = `${fmtHundredths(tenths * 10)} a`;
        expl = `1 hectare (公頃) = 100 ares (公畝) → ${nStr} × 100 = ${ans}!`;
      } else if (unitMode === 'a-m2') {
        const val = tenths * 10;
        prompt = `Convert ${nStr} ares (公畝) into square meters (m²).`;
        ans = `${fmtComma(val)} m²`;
        d1 = `${fmtComma(val * 10)} m²`;
        d2 = `${fmtComma(val * 100)} m²`;
        d3 = `${fmtHundredths(tenths * 10)} m²`;
        expl = `1 are (公畝) = 100 m² → ${nStr} × 100 = ${ans}!`;
      } else {
        const val = tenths * 10;
        prompt = `Convert ${nStr} km² into hectares (公頃).`;
        ans = `${fmtComma(val)} ha`;
        d1 = `${fmtComma(val * 10)} ha`;
        d2 = `${fmtComma(val * 100)} ha`;
        d3 = `${fmtHundredths(tenths * 10)} ha`;
        expl = `1 km² = 100 hectares (公頃) → ${nStr} × 100 = ${ans}!`;
      }
      const farmT = randInt(rng, 14, 48); // 1.4 .. 4.8 ha
      const farmA = farmT * 10;
      return {
        ...base,
        sprintPrompt: prompt,
        correctAnswer: ans,
        distractors: uniqueDistractors(ans, [d1, d2, d3], (i) => `${fmtComma(tenths * 10 + i * 50)}`),
        explanation: expl,
        wordProblemPrompt: `An Alishan tea farm covers ${fmtHundredths(farmT * 10)} hectares (公頃). How many ares (公畝) is that?`,
        wordProblemAnswer: `${fmtComma(farmA)} a`,
        wordProblemDistractors: uniqueDistractors(
          `${fmtComma(farmA)} a`,
          [`${fmtComma(farmA * 10)} a`, `${fmtComma(farmA * 100)} a`, `${fmtHundredths(farmT * 10)} a`],
          (i) => `${fmtComma(farmA + i * 20)} a`,
        ),
        wordProblemStepHint: '1 hectare (公頃) = 100 ares (公畝), so multiply by 100!',
      };
    }

    case 'm-w2-g5-base10-structure': {
      const whole = randInt(rng, 1, 8);
      const frac = randInt(rng, 12, 89); // .12 .. .89 (avoid trailing zero)
      const valH = whole * 100 + frac;
      const valStr = fmtHundredths(valH);
      const op = pick(rng, ['x10', 'x100', 'div10'] as const);
      const ans =
        op === 'x10'
          ? fmtHundredths(valH * 10)
          : op === 'x100'
            ? fmtComma(valH)
            : fmtThousandths(valH);
      const opLabel = op === 'x10' ? '× 10' : op === 'x100' ? '× 100' : '÷ 10';
      const digit = randInt(rng, 3, 8);
      return {
        ...base,
        sprintPrompt: `What is ${valStr} ${opLabel}?`,
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [
            fmtHundredths(valH * 10),
            fmtComma(valH),
            fmtThousandths(valH),
            fmtComma(valH * 10),
          ],
          (i) => fmtHundredths(valH + i * 100),
        ),
        explanation:
          op === 'x10'
            ? `×10 shifts the decimal 1 place right → ${ans}!`
            : op === 'x100'
              ? `×100 shifts the decimal 2 places right → ${ans}!`
              : `÷10 shifts the decimal 1 place left → ${ans}!`,
        wordProblemPrompt: `In ${digit}.6${digit}, how many times as great is the ${digit} in the ones place compared to the ${digit} in the hundredths place?`,
        wordProblemAnswer: '100 times',
        wordProblemDistractors: ['10 times', '1,000 times', '2 times'],
        wordProblemStepHint: 'Hundredths to ones is 2 base-10 steps left: 10 × 10 = 100 times!',
      };
    }

    // ─── Set 4: G6 Fraction Division Remainder & Sector Lab ───
    case 'm-w2-g6-frac-div-rem': {
      // Exact clean triples: total = q * unit + rem, with 0 < rem < unit
      const scenarios: Array<{
        totalStr: string;
        unitStr: string;
        cups: number;
        remStr: string;
        trapFracOfCup: string;
        altRem: string;
      }> = [
        { totalStr: '2 1/2', unitStr: '3/4', cups: 3, remStr: '1/4', trapFracOfCup: '1/3', altRem: '1/2' },
        { totalStr: '3 1/2', unitStr: '4/5', cups: 4, remStr: '3/10', trapFracOfCup: '3/8', altRem: '1/5' },
        { totalStr: '2 1/3', unitStr: '2/3', cups: 3, remStr: '1/3', trapFracOfCup: '1/2', altRem: '2/3' },
        { totalStr: '3 1/4', unitStr: '3/4', cups: 4, remStr: '1/4', trapFracOfCup: '1/3', altRem: '1/2' },
        { totalStr: '4 1/2', unitStr: '4/5', cups: 5, remStr: '1/2', trapFracOfCup: '5/8', altRem: '3/5' },
        { totalStr: '2 3/4', unitStr: '3/5', cups: 4, remStr: '7/20', trapFracOfCup: '7/12', altRem: '1/4' },
      ];
      const sc = pick(rng, scenarios);
      const ans = `${sc.cups} cups, ${sc.remStr} L left`;
      const wpSc = pick(rng, scenarios.filter((x) => x.totalStr !== sc.totalStr));
      return {
        ...base,
        sprintPrompt: `You pour ${sc.totalStr} L of juice into ${sc.unitStr} L cups. How many FULL cups and how many LITERS are left?`,
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [
            `${sc.cups} cups, ${sc.trapFracOfCup} L left`,
            `${sc.cups} cups, ${sc.altRem} L left`,
            `${sc.cups + 1} cups, 0 L left`,
          ],
          (i) => `${sc.cups} cups, ${i}/10 L left`,
        ),
        explanation: `${sc.cups} full cups leave ${sc.remStr} L (which is ${sc.trapFracOfCup} of a cup — always multiply the leftover cup fraction by ${sc.unitStr} L)!`,
        wordProblemPrompt: `A ribbon is ${wpSc.totalStr} m long. Each gift bow needs ${wpSc.unitStr} m. After making ${wpSc.cups} full bows, how many METERS of ribbon remain?`,
        wordProblemAnswer: `${wpSc.remStr} m`,
        wordProblemDistractors: uniqueDistractors(
          `${wpSc.remStr} m`,
          [`${wpSc.trapFracOfCup} m`, `${wpSc.altRem} m`, `${wpSc.unitStr} m`],
          (i) => `${i}/10 m`,
        ),
        wordProblemStepHint: `Subtract (${wpSc.cups} × ${wpSc.unitStr}) from ${wpSc.totalStr} to get leftover meters (not leftover bows)!`,
      };
    }

    case 'm-w2-g6-sector-perimeter': {
      // Pick radius + angle giving exact hundredths with pi = 3.14 (314 / 100)
      const configs: Array<{ r: number; deg: number; fracNum: number; fracDen: number; name: string }> = [
        { r: 10, deg: 90, fracNum: 1, fracDen: 4, name: '90° quarter-circle' },
        { r: 8, deg: 90, fracNum: 1, fracDen: 4, name: '90° quarter-circle' },
        { r: 12, deg: 90, fracNum: 1, fracDen: 4, name: '90° quarter-circle' },
        { r: 6, deg: 180, fracNum: 1, fracDen: 2, name: '180° semicircle' },
        { r: 10, deg: 180, fracNum: 1, fracDen: 2, name: '180° semicircle' },
        { r: 12, deg: 60, fracNum: 1, fracDen: 6, name: '60°' },
        { r: 9, deg: 120, fracNum: 1, fracDen: 3, name: '120°' },
      ];
      const cfg = pick(rng, configs);
      // arcH = (2 * r * 314 * fracNum) / fracDen — guaranteed integer for all configs above!
      const arcH = (2 * cfg.r * 314 * cfg.fracNum) / cfg.fracDen;
      const perimH = arcH + 2 * cfg.r * 100;
      const ans = `${fmtHundredths(perimH)} cm`;
      const wpR = pick(rng, [5, 6, 8, 10]);
      const wpArcH = wpR * 314; // half circle = pi * r
      const wpPerimH = wpArcH + 2 * wpR * 100;
      return {
        ...base,
        sprintPrompt: `Find the PERIMETER of a ${cfg.name} sector with radius ${cfg.r} cm (π ≈ 3.14).`,
        sprintVisual: {
          kind: 'circle-parts',
          radius: cfg.r,
          unit: 'cm',
          highlight: 'radius',
          caption: `${cfg.deg}° sector (Arc + 2r)`,
        },
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [
            `${fmtHundredths(arcH)} cm`, // classic trap: forgot + 2r!
            `${fmtHundredths(arcH + cfg.r * 100)} cm`, // only added 1r
            `${fmtHundredths(2 * cfg.r * 314)} cm`, // full circumference
          ],
          (i) => `${fmtHundredths(perimH + i * 200)} cm`,
        ),
        explanation: `Arc = ${fmtHundredths(arcH)} cm. Add the two straight radii (${cfg.r} + ${cfg.r} = ${2 * cfg.r} cm) → ${ans}!`,
        wordProblemPrompt: `A semicircular garden has radius ${wpR} m. How many meters of fence enclose the ENTIRE semicircle (curved arc + straight diameter)? (π ≈ 3.14)`,
        wordProblemAnswer: `${fmtHundredths(wpPerimH)} m`,
        wordProblemDistractors: uniqueDistractors(
          `${fmtHundredths(wpPerimH)} m`,
          [
            `${fmtHundredths(wpArcH)} m`,
            `${fmtHundredths(wpArcH + wpR * 100)} m`,
            `${fmtHundredths(wpArcH * 2)} m`,
          ],
          (i) => `${fmtHundredths(wpPerimH + i * 200)} m`,
        ),
        wordProblemStepHint: `Curved half-circle = ${wpR} × 3.14 = ${fmtHundredths(wpArcH)} m. Add straight diameter ${2 * wpR} m!`,
      };
    }

    case 'm-w2-g6-sector-angle-area': {
      const configs: Array<{ r: number; deg: number; fracNum: number; fracDen: number }> = [
        { r: 6, deg: 120, fracNum: 1, fracDen: 3 },
        { r: 6, deg: 60, fracNum: 1, fracDen: 6 },
        { r: 9, deg: 120, fracNum: 1, fracDen: 3 },
        { r: 6, deg: 240, fracNum: 2, fracDen: 3 },
        { r: 4, deg: 45, fracNum: 1, fracDen: 8 },
        { r: 8, deg: 135, fracNum: 3, fracDen: 8 },
        { r: 12, deg: 60, fracNum: 1, fracDen: 6 },
      ];
      const cfg = pick(rng, configs);
      const areaH = (cfg.r * cfg.r * 314 * cfg.fracNum) / cfg.fracDen;
      const fullH = cfg.r * cfg.r * 314;
      const ans = `${fmtHundredths(areaH)} cm²`;
      const wpR = pick(rng, [6, 12]);
      const wpAreaH = (wpR * wpR * 314) / 6;
      return {
        ...base,
        sprintPrompt: `Find the AREA of a ${cfg.deg}° sector with radius ${cfg.r} cm (π ≈ 3.14).`,
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [
            `${fmtHundredths(fullH)} cm²`,
            `${fmtHundredths((2 * cfg.r * 314 * cfg.fracNum) / cfg.fracDen)} cm²`,
            `${fmtHundredths(areaH * 2)} cm²`,
          ],
          (i) => `${fmtHundredths(areaH + i * 314)} cm²`,
        ),
        explanation: `${cfg.deg}°/360° = ${cfg.fracNum}/${cfg.fracDen}. Area = ${cfg.r} × ${cfg.r} × 3.14 × ${cfg.fracNum}/${cfg.fracDen} = ${ans}!`,
        wordProblemPrompt: `A lawn sprinkler rotates through a 60° wedge with reach ${wpR} m. What area of grass gets watered? (π ≈ 3.14)`,
        wordProblemAnswer: `${fmtHundredths(wpAreaH)} m²`,
        wordProblemDistractors: uniqueDistractors(
          `${fmtHundredths(wpAreaH)} m²`,
          [
            `${fmtHundredths(wpAreaH * 2)} m²`,
            `${fmtHundredths(wpR * wpR * 314)} m²`,
            `${fmtHundredths((2 * wpR * 314) / 6)} m²`,
          ],
          (i) => `${fmtHundredths(wpAreaH + i * 314)} m²`,
        ),
        wordProblemStepHint: `60° is 1/6 of 360°. Compute ${wpR} × ${wpR} × 3.14 ÷ 6!`,
      };
    }

    case 'm-w2-g6-composite-circle': {
      const pairs: Array<[number, number]> = [
        [5, 3],
        [6, 4],
        [10, 6],
        [8, 6],
        [7, 5],
        [10, 8],
      ];
      const [R, r] = pick(rng, pairs);
      const diffSq = R * R - r * r;
      const ringH = diffSq * 314;
      const ans = `${fmtHundredths(ringH)} m²`;
      const sqR = pick(rng, [5, 10]);
      const side = sqR * 2;
      const remH = side * side * 100 - sqR * sqR * 314;
      return {
        ...base,
        sprintPrompt: `A circular ring has outer radius ${R} m and inner hole radius ${r} m. Find the ring area (π ≈ 3.14).`,
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [
            `${fmtHundredths((R - r) * (R - r) * 314)} m²`, // classic trap: (R−r)² × pi
            `${fmtHundredths(R * R * 314)} m²`,
            `${fmtHundredths(r * r * 314)} m²`,
          ],
          (i) => `${fmtHundredths(ringH + i * 314)} m²`,
        ),
        explanation: `Ring area = (${R}² − ${r}²) × 3.14 = (${R * R} − ${r * r}) × 3.14 = ${diffSq} × 3.14 = ${ans}!`,
        wordProblemPrompt: `A circle of radius ${sqR} cm is cut out of a ${side} cm × ${side} cm square sheet. What area of the square remains? (π ≈ 3.14)`,
        wordProblemAnswer: `${fmtHundredths(remH)} cm²`,
        wordProblemDistractors: uniqueDistractors(
          `${fmtHundredths(remH)} cm²`,
          [
            `${fmtHundredths(sqR * sqR * 314)} cm²`,
            `${fmtComma(side * side)} cm²`,
            `${fmtHundredths(remH + 2000)} cm²`,
          ],
          (i) => `${fmtHundredths(remH + i * 500)} cm²`,
        ),
        wordProblemStepHint: `Square = ${side}×${side} = ${side * side} cm²; Circle = ${sqR}×${sqR}×3.14 = ${fmtHundredths(sqR * sqR * 314)} cm². Subtract!`,
      };
    }

    // ─── Set 5: G6 Thick Container & Surface Area ───
    case 'm-w2-g6-thick-open-tank': {
      const t = pick(rng, [1, 2]);
      const inL = pick(rng, [10, 12, 15, 20]);
      const inW = pick(rng, [8, 10, 12]);
      const inH = pick(rng, [6, 8, 10]);
      const outL = inL + 2 * t;
      const outW = inW + 2 * t;
      const outH = inH + t; // OPEN TOP!
      const cap = inL * inW * inH;
      const closedTrap = inL * inW * Math.max(1, outH - 2 * t);
      const outerTrap = outL * outW * outH;
      const ans = `${fmtComma(cap)} cm³`;
      const wpT = 2;
      const wpIn = pick(rng, [10, 12]);
      const wpOutSide = wpIn + 2 * wpT;
      const wpOutH = 10 + wpT;
      const wpCap = wpIn * wpIn * 10;
      return {
        ...base,
        sprintPrompt: `An OPEN-TOP glass tank has outer size ${outL} × ${outW} × ${outH} cm and wall thickness ${t} cm. What is its inner capacity?`,
        sprintVisual: {
          kind: 'thick-container',
          outerL: outL,
          outerW: outW,
          outerH: outH,
          thickness: t,
          openTop: true,
          unit: 'cm',
          showInner: false,
        },
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [
            `${fmtComma(closedTrap)} cm³`,
            `${fmtComma(outerTrap)} cm³`,
            `${fmtComma(inL * inW * outH)} cm³`,
          ],
          (i) => `${fmtComma(cap + i * 100)} cm³`,
        ),
        explanation: `Open top subtracts 2t from L & W, only 1t from H: ${inL} × ${inW} × ${inH} = ${ans}!`,
        wordProblemPrompt: `An open-top wooden box has outer size ${wpOutSide} cm × ${wpOutSide} cm × ${wpOutH} cm with ${wpT} cm thick walls. How many mL of water can it hold? (1 cm³ = 1 mL)`,
        wordProblemAnswer: `${fmtComma(wpCap)} mL`,
        wordProblemDistractors: uniqueDistractors(
          `${fmtComma(wpCap)} mL`,
          [
            `${fmtComma(wpIn * wpIn * (wpOutH - 2 * wpT))} mL`,
            `${fmtComma(wpOutSide * wpOutSide * wpOutH)} mL`,
            `${fmtComma(wpIn * wpIn * wpOutH)} mL`,
          ],
          (i) => `${fmtComma(wpCap + i * 100)} mL`,
        ),
        wordProblemStepHint: `Inner L = ${wpIn}, W = ${wpIn}, H = ${wpOutH}−${wpT} = 10 (open top!). Multiply ${wpIn}×${wpIn}×10!`,
      };
    }

    case 'm-w2-g6-thick-closed-box': {
      const t = pick(rng, [1, 2]);
      const inL = pick(rng, [10, 15, 20]);
      const inW = pick(rng, [8, 10, 12]);
      const inH = pick(rng, [6, 8, 10]);
      const outL = inL + 2 * t;
      const outW = inW + 2 * t;
      const outH = inH + 2 * t; // CLOSED LID!
      const cap = inL * inW * inH;
      const openTrap = inL * inW * (inH + t);
      const outerTrap = outL * outW * outH;
      const ans = `${fmtComma(cap)} cm³`;
      const wpL = pick(rng, [20, 30]);
      const wpW = 20;
      const wpH = pick(rng, [10, 15, 20]);
      const wpLiters = (wpL * wpW * wpH) / 1000;
      return {
        ...base,
        sprintPrompt: `A CLOSED-LID box has outer size ${outL} × ${outW} × ${outH} cm and ${t} cm thick walls. Find its inner capacity.`,
        sprintVisual: {
          kind: 'thick-container',
          outerL: outL,
          outerW: outW,
          outerH: outH,
          thickness: t,
          openTop: false,
          unit: 'cm',
          showInner: false,
        },
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [
            `${fmtComma(openTrap)} cm³`,
            `${fmtComma(outerTrap)} cm³`,
            `${fmtComma(cap - inL * inW)} cm³`,
          ],
          (i) => `${fmtComma(cap + i * 120)} cm³`,
        ),
        explanation: `Closed lid subtracts 2t from ALL 3 dimensions: ${inL} × ${inW} × ${inH} = ${ans}!`,
        wordProblemPrompt: `A closed cooler has outer size ${wpL + 4} × ${wpW + 4} × ${wpH + 4} cm and 2 cm thick walls. How many LITERS does it hold? (1,000 cm³ = 1 L)`,
        wordProblemAnswer: `${wpLiters} L`,
        wordProblemDistractors: uniqueDistractors(
          `${wpLiters} L`,
          [
            `${fmtHundredths((wpL * wpW * (wpH + 2)) / 10)} L`,
            `${wpLiters * 10} L`,
            `${wpLiters + 2} L`,
          ],
          (i) => `${wpLiters + i + 2} L`,
        ),
        wordProblemStepHint: `Subtract 4 cm from each side → ${wpL} × ${wpW} × ${wpH} = ${fmtComma(wpL * wpW * wpH)} cm³ ÷ 1,000!`,
      };
    }

    case 'm-w2-g6-prism-surface': {
      // Pythagorean right-triangle triples: (3,4,5), (6,8,10), (5,12,13)
      const tri = pick(rng, [
        { a: 3, b: 4, c: 5, area: 6 },
        { a: 6, b: 8, c: 10, area: 24 },
        { a: 5, b: 12, c: 13, area: 30 },
      ]);
      const len = randInt(rng, 5, 12);
      const lat = (tri.a + tri.b + tri.c) * len;
      const sa = 2 * tri.area + lat;
      const ans = `${fmtComma(sa)} cm²`;
      const rL = randInt(rng, 6, 10);
      const rW = randInt(rng, 4, 6);
      const rH = randInt(rng, 3, 5);
      const rSa = 2 * (rL * rW + rL * rH + rW * rH);
      return {
        ...base,
        sprintPrompt: `A right-triangle prism has base sides ${tri.a}, ${tri.b}, ${tri.c} cm (base area ${tri.area} cm²) and length ${len} cm. Find its TOTAL surface area.`,
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [
            `${fmtComma(lat)} cm²`, // forgot 2 bases
            `${fmtComma(tri.area + lat)} cm²`, // only 1 base
            `${fmtComma(tri.area * len)} cm²`, // volume instead of surface area!
          ],
          (i) => `${fmtComma(sa + i * 10)} cm²`,
        ),
        explanation: `2 bases = 2 × ${tri.area} = ${2 * tri.area} cm². Lateral area = (${tri.a}+${tri.b}+${tri.c}) × ${len} = ${lat} cm². Total = ${ans}!`,
        wordProblemPrompt: `A rectangular gift box is ${rL} cm × ${rW} cm × ${rH} cm. How many cm² of wrapping paper cover all 6 faces with no overlap?`,
        wordProblemAnswer: `${fmtComma(rSa)} cm²`,
        wordProblemDistractors: uniqueDistractors(
          `${fmtComma(rSa)} cm²`,
          [
            `${fmtComma(rL * rW * rH)} cm²`,
            `${fmtComma(rSa / 2)} cm²`,
            `${fmtComma(rSa - 2 * rL * rW)} cm²`,
          ],
          (i) => `${fmtComma(rSa + i * 8)} cm²`,
        ),
        wordProblemStepHint: `SA = 2 × (${rL}×${rW} + ${rL}×${rH} + ${rW}×${rH})!`,
      };
    }

    case 'm-w2-g6-cylinder-surface': {
      const r = pick(rng, [2, 3, 4, 5]);
      const h = pick(rng, [5, 6, 8, 10]);
      const basesH = 2 * r * r * 314;
      const latH = 2 * r * h * 314;
      const totalH = basesH + latH;
      const ans = `${fmtHundredths(totalH)} cm²`;
      const wpR = pick(rng, [3, 4, 5]);
      const wpH = pick(rng, [8, 10, 12]);
      const wpLatH = 2 * wpR * wpH * 314;
      return {
        ...base,
        sprintPrompt: `Find the TOTAL surface area of a cylinder with radius ${r} cm and height ${h} cm (π ≈ 3.14).`,
        sprintVisual: {
          kind: 'cylinder-volume',
          radius: r,
          height: h,
          unit: 'cm',
          showVolume: false,
          mode: 'surface-area',
        },
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [
            `${fmtHundredths(latH)} cm²`, // lateral only
            `${fmtHundredths(r * r * h * 314)} cm²`, // volume trap!
            `${fmtHundredths(r * r * 314 + latH)} cm²`, // only 1 base
          ],
          (i) => `${fmtHundredths(totalH + i * 314)} cm²`,
        ),
        explanation: `2 circles = ${fmtHundredths(basesH)} cm² + curved side = ${fmtHundredths(latH)} cm² → ${ans}!`,
        wordProblemPrompt: `A soup can has radius ${wpR} cm and height ${wpH} cm. What is the area of the curved paper label around its side ONLY? (π ≈ 3.14)`,
        wordProblemAnswer: `${fmtHundredths(wpLatH)} cm²`,
        wordProblemDistractors: uniqueDistractors(
          `${fmtHundredths(wpLatH)} cm²`,
          [
            `${fmtHundredths(wpLatH + 2 * wpR * wpR * 314)} cm²`,
            `${fmtHundredths(wpR * wpR * wpH * 314)} cm²`,
            `${fmtHundredths(wpLatH / 2)} cm²`,
          ],
          (i) => `${fmtHundredths(wpLatH + i * 314)} cm²`,
        ),
        wordProblemStepHint: `Curved label = Circumference × height = (2 × ${wpR} × 3.14) × ${wpH}!`,
      };
    }

    // ─── Set 6: G6 Speed Catch-Up, Avg Speed, Direct Proportion, Closed Trees & Sum-Diff ───
    case 'm-w2-g6-speed-catchup': {
      const slow = pick(rng, [50, 60, 70, 80]);
      const diff = pick(rng, [15, 20, 25, 30]);
      const fast = slow + diff;
      const mins = randInt(rng, 3, 8);
      const gap = diff * mins;
      const ans = `${mins} min`;
      const v1 = pick(rng, [10, 12, 15]);
      const v2 = pick(rng, [14, 16, 18]);
      const hrs = pick(rng, [2, 3, 4]);
      const dist = (v1 + v2) * hrs;
      return {
        ...base,
        sprintPrompt: `Ken walks at ${slow} m/min and is ${gap} m ahead. Mia chases at ${fast} m/min. In how many minutes does Mia catch Ken?`,
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [`${mins + 2} min`, `${Math.max(1, mins - 1)} min`, `${mins * 2} min`],
          (i) => `${mins + i + 2} min`,
        ),
        explanation: `Mia closes ${fast} − ${slow} = ${diff} m per minute → ${gap} ÷ ${diff} = ${ans}!`,
        wordProblemPrompt: `Two cyclists start ${dist} km apart and ride TOWARD each other at ${v1} km/h and ${v2} km/h. In how many hours do they meet?`,
        wordProblemAnswer: `${hrs} hr`,
        wordProblemDistractors: uniqueDistractors(
          `${hrs} hr`,
          [`${hrs + 1} hr`, `${hrs + 2} hr`, `${hrs * 2} hr`],
          (i) => `${hrs + i + 2} hr`,
        ),
        wordProblemStepHint: `Combine speeds (${v1} + ${v2} = ${v1 + v2} km/h), then divide ${dist} ÷ ${v1 + v2}!`,
      };
    }

    case 'm-w2-g6-avg-speed-trap': {
      // Exact harmonic mean pairs where 2*v1*v2 / (v1+v2) is clean decimal or integer!
      const trips: Array<{ d: number; v1: number; v2: number; avgH: number; trapH: number }> = [
        { d: 12, v1: 4, v2: 6, avgH: 480, trapH: 500 }, // 24 / (3+2) = 4.8
        { d: 60, v1: 30, v2: 60, avgH: 4000, trapH: 4500 }, // 120 / (2+1) = 40
        { d: 60, v1: 20, v2: 30, avgH: 2400, trapH: 2500 }, // 120 / (3+2) = 24
        { d: 40, v1: 10, v2: 40, avgH: 1600, trapH: 2500 }, // 80 / (4+1) = 16
        { d: 30, v1: 10, v2: 15, avgH: 1200, trapH: 1250 }, // 60 / (3+2) = 12
      ];
      const tr = pick(rng, trips);
      const ans = `${fmtHundredths(tr.avgH)} km/h`;
      const wpTr = pick(rng, trips.filter((x) => x.avgH !== tr.avgH));
      return {
        ...base,
        sprintPrompt: `A rider goes ${tr.d} km uphill at ${tr.v1} km/h and returns ${tr.d} km downhill at ${tr.v2} km/h. What is the AVERAGE speed for the whole round trip?`,
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [
            `${fmtHundredths(tr.trapH)} km/h`, // classic arithmetic mean trap!
            `${tr.v1} km/h`,
            `${tr.v2} km/h`,
          ],
          (i) => `${fmtHundredths(tr.avgH + i * 200)} km/h`,
        ),
        explanation: `Total distance = ${tr.d * 2} km. Total time = ${tr.d / tr.v1} h + ${tr.d / tr.v2} h = ${tr.d / tr.v1 + tr.d / tr.v2} h → ${ans} (never average the two speeds directly)!`,
        wordProblemPrompt: `A bus drives ${wpTr.d} km to town at ${wpTr.v1} km/h and returns ${wpTr.d} km at ${wpTr.v2} km/h. What is the round-trip average speed?`,
        wordProblemAnswer: `${fmtHundredths(wpTr.avgH)} km/h`,
        wordProblemDistractors: uniqueDistractors(
          `${fmtHundredths(wpTr.avgH)} km/h`,
          [
            `${fmtHundredths(wpTr.trapH)} km/h`,
            `${wpTr.v1} km/h`,
            `${wpTr.v2} km/h`,
          ],
          (i) => `${fmtHundredths(wpTr.avgH + i * 200)} km/h`,
        ),
        wordProblemStepHint: `Total distance = ${wpTr.d * 2} km; total time = ${wpTr.d / wpTr.v1} + ${wpTr.d / wpTr.v2} hr. Divide Total Distance ÷ Total Time!`,
      };
    }

    case 'm-w2-g6-direct-proportion': {
      const trueCases = [
        'Square side length s and its perimeter 4s',
        'Number of $35 boba cups and total cost (no delivery fee)',
        'Hours driven at steady 60 km/h and total distance',
      ];
      const ans = pick(rng, trueCases);
      const unitRate = randInt(rng, 4, 9);
      const t1 = randInt(rng, 3, 5);
      const t2 = randInt(rng, 6, 11);
      const total2 = unitRate * t2;
      return {
        ...base,
        sprintPrompt: 'Which pair of quantities is in DIRECT PROPORTION (成正比)?',
        correctAnswer: ans,
        distractors: [
          'A child’s age and a parent’s age (fixed 28-yr difference)',
          'Length and width of rectangles with fixed area 24 cm²',
          'Square side length s and its area s²',
        ],
        explanation: `${ans} keeps a constant ratio y ÷ x and passes through (0, 0)!`,
        wordProblemPrompt: `A printer makes ${unitRate * t1} stickers in ${t1} minutes at a steady rate. How many stickers does it make in ${t2} minutes?`,
        wordProblemAnswer: `${total2} stickers`,
        wordProblemDistractors: uniqueDistractors(
          `${total2} stickers`,
          [`${total2 - unitRate} stickers`, `${total2 + unitRate} stickers`, `${unitRate * (t1 + t2)} stickers`],
          (i) => `${total2 + i * 3} stickers`,
        ),
        wordProblemStepHint: `Find the constant unit rate: ${unitRate * t1} ÷ ${t1} = ${unitRate} stickers/min, then × ${t2}!`,
      };
    }

    case 'm-w2-g6-closed-trees-sumdiff': {
      const gap = pick(rng, [4, 5, 6, 8, 10]);
      const count = randInt(rng, 8, 18);
      const perim = gap * count;
      const ans = `${count} trees`;
      const small = randInt(rng, 10, 26);
      const diff = randInt(rng, 2, 7) * 2; // even difference -> clean integer sum/diff
      const big = small + diff;
      const sum = big + small;
      const askBig = rng() < 0.5;
      const wpAns = `${askBig ? big : small} stickers`;
      return {
        ...base,
        sprintPrompt: `Trees are planted every ${gap} m around a CLOSED circular pond of perimeter ${perim} m. How many trees are planted?`,
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [`${count + 1} trees`, `${count - 1} trees`, `${count + 2} trees`],
          (i) => `${count + i + 2} trees`,
        ),
        explanation: `On a closed loop, Trees = Gaps = ${perim} ÷ ${gap} = ${ans}!`,
        wordProblemPrompt: `Amy and Ben together have ${sum} stickers. Amy has ${diff} MORE stickers than Ben. How many stickers does ${askBig ? 'AMY' : 'BEN'} have?`,
        wordProblemAnswer: wpAns,
        wordProblemDistractors: uniqueDistractors(
          wpAns,
          [
            `${askBig ? small : big} stickers`,
            `${sum / 2} stickers`,
            `${askBig ? big + 2 : Math.max(1, small - 2)} stickers`,
          ],
          (i) => `${big + i * 3} stickers`,
        ),
        wordProblemStepHint: askBig
          ? `Bigger = (Sum + Diff) ÷ 2 = (${sum} + ${diff}) ÷ 2!`
          : `Smaller = (Sum − Diff) ÷ 2 = (${sum} − ${diff}) ÷ 2!`,
      };
    }

    // ─── Set 7: G6→G7 Bridge: Negative Numbers, Absolute Value & 4 Quadrants ───
    case 'm-w2-g6-neg-compare': {
      const a = -randInt(rng, 2, 7);
      const delta = randInt(rng, 2, 5);
      const b = a - delta; // b < a < 0
      const askGreater = rng() < 0.5;
      const ans = fmtSigned(askGreater ? a : b);
      const noon = randInt(rng, 2, 6);
      const drop = noon + randInt(rng, 2, 7);
      const night = noon - drop;
      return {
        ...base,
        sprintPrompt: `Which integer is ${askGreater ? 'GREATER' : 'LESS (colder)'}: ${fmtSigned(a)} or ${fmtSigned(b)}?`,
        sprintVisual: {
          kind: 'number-line-signed',
          min: Math.min(-8, b - 1),
          max: 2,
          markers: [
            { value: b, label: 'A', color: '#DC2626' },
            { value: a, label: 'B', color: '#2563EB' },
          ],
          caption: 'Right on the number line is always greater',
        },
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [fmtSigned(askGreater ? b : a), 'They are equal', fmtSigned(a + b)],
          (i) => fmtSigned(b - i),
        ),
        explanation: `${fmtSigned(a)} sits to the RIGHT of ${fmtSigned(b)} on the number line, so ${fmtSigned(a)} > ${fmtSigned(b)}!`,
        wordProblemPrompt: `At noon on Yushan it was ${noon}°C. By midnight the temperature dropped ${drop}°C. What was the midnight temperature?`,
        wordProblemAnswer: `${fmtSigned(night)}°C`,
        wordProblemDistractors: uniqueDistractors(
          `${fmtSigned(night)}°C`,
          [`${Math.abs(night)}°C`, `${fmtSigned(-(noon + drop))}°C`, `${fmtSigned(night - 1)}°C`],
          (i) => `${fmtSigned(night - i - 1)}°C`,
        ),
        wordProblemStepHint: `Start at +${noon}, drop ${noon} to reach 0°C, then drop ${drop - noon} more below 0!`,
      };
    }

    case 'm-w2-g6-abs-opposite': {
      const a = randInt(rng, 3, 12);
      const b = randInt(rng, 2, 9);
      const sum = a + b;
      const ans = String(sum);
      const depth = randInt(rng, 12, 35);
      const height = randInt(rng, 6, 20);
      const dist = depth + height;
      return {
        ...base,
        sprintPrompt: `What is |−${a}| + |${b}|?`,
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [fmtSigned(b - a), fmtSigned(a - b), fmtSigned(-sum)],
          (i) => String(sum + i + 1),
        ),
        explanation: `Absolute value is distance from 0 (always ≥ 0): |−${a}| = ${a} and |${b}| = ${b} → ${a} + ${b} = ${sum}!`,
        wordProblemPrompt: `A submarine hovers at −${depth} m below sea level and a seagull flies at +${height} m above sea level. How many meters apart are they vertically?`,
        wordProblemAnswer: `${dist} m`,
        wordProblemDistractors: uniqueDistractors(
          `${dist} m`,
          [`${Math.abs(depth - height)} m`, `${fmtSigned(height - depth)} m`, `${dist + 4} m`],
          (i) => `${dist + i * 2} m`,
        ),
        wordProblemStepHint: `Add both distances from 0 m: |−${depth}| + |${height}| = ${depth} + ${height}!`,
      };
    }

    case 'm-w2-g6-four-quadrants': {
      const q = pick(rng, [2, 3, 4] as const); // Focus on negative-coordinate quadrants II, III, IV!
      const ax = randInt(rng, 1, 4);
      let ay = randInt(rng, 1, 4);
      if (ay === ax) ay = (ax % 4) + 1;
      const x = q === 2 || q === 3 ? -ax : ax;
      const y = q === 3 || q === 4 ? -ay : ay;
      const ans = fmtCoord(x, y);
      const wpQ = pick(rng, [
        { pt: '(−4, 3)', ans: 'Quadrant II', hint: 'x < 0 (left) and y > 0 (up) = Quadrant II!' },
        { pt: '(−4, −2)', ans: 'Quadrant III', hint: 'Both x and y are negative (−, −) = Quadrant III!' },
        { pt: '(5, −3)', ans: 'Quadrant IV', hint: 'x > 0 (right) and y < 0 (down) = Quadrant IV!' },
      ]);
      return {
        ...base,
        sprintPrompt: 'What are the coordinates (x, y) of the glowing point on this 4-quadrant plane?',
        sprintVisual: {
          kind: 'four-quadrant-grid',
          maxCoord: 5,
          point: [x, y],
          showCoords: false,
          label: 'Read x (left/right) first, then y (up/down)',
        },
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [fmtCoord(-x, y), fmtCoord(x, -y), fmtCoord(y, x), fmtCoord(-x, -y)],
          (i) => fmtCoord(x, y + i),
        ),
        explanation: `From origin (0, 0), go ${Math.abs(x)} ${x < 0 ? 'left' : 'right'} (x=${fmtSigned(x)}) and ${Math.abs(y)} ${y < 0 ? 'down' : 'up'} (y=${fmtSigned(y)}) → ${ans}!`,
        wordProblemPrompt: `A treasure map marks an island at ${wpQ.pt}. Which quadrant is the island in?`,
        wordProblemAnswer: wpQ.ans,
        wordProblemDistractors: uniqueDistractors(
          wpQ.ans,
          ['Quadrant I', 'Quadrant II', 'Quadrant III', 'Quadrant IV'],
          () => 'Origin',
        ),
        wordProblemStepHint: wpQ.hint,
      };
    }

    case 'm-w2-g6-reflect-distance': {
      const x = pick(rng, [-4, -3, -2, 2, 3, 4]);
      const y = pick(rng, [-4, -3, -2, 2, 3, 4]);
      const acrossY = rng() < 0.5;
      const rx = acrossY ? -x : x;
      const ry = acrossY ? y : -y;
      const ans = fmtCoord(rx, ry);
      const leftX = -randInt(rng, 2, 5);
      const rightX = randInt(rng, 2, 6);
      const fixedY = randInt(rng, 1, 5);
      const dist = rightX - leftX;
      return {
        ...base,
        sprintPrompt: `Reflect point ${fmtCoord(x, y)} across the ${acrossY ? 'y-axis' : 'x-axis'}. What are the new coordinates?`,
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [fmtCoord(x, -y), fmtCoord(-x, y), fmtCoord(-x, -y), fmtCoord(y, x)],
          (i) => fmtCoord(rx + i, ry),
        ),
        explanation: acrossY
          ? `Reflecting across the vertical y-axis flips ONLY the x-sign: ${fmtCoord(x, y)} → ${ans}!`
          : `Reflecting across the horizontal x-axis flips ONLY the y-sign: ${fmtCoord(x, y)} → ${ans}!`,
        wordProblemPrompt: `A drone flies straight from ${fmtCoord(leftX, fixedY)} to ${fmtCoord(rightX, fixedY)} on a coordinate map (1 unit = 1 km). How far did it fly?`,
        wordProblemAnswer: `${dist} km`,
        wordProblemDistractors: uniqueDistractors(
          `${dist} km`,
          [`${Math.abs(rightX + leftX)} km`, `${dist - 1} km`, `${dist + 2} km`],
          (i) => `${dist + i + 2} km`,
        ),
        wordProblemStepHint: `Same y = ${fixedY}! Add distances across 0: |${fmtSigned(leftX)}| + |${rightX}| = ${Math.abs(leftX)} + ${rightX}!`,
      };
    }

    default:
      return undefined;
  }
}
