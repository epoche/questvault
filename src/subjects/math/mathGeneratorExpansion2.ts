import type { MathSkillItem } from './types';

function randInt(rng: () => number, min: number, max: number): number {
  const r = Math.max(0, Math.min(0.999999, rng()));
  return min + Math.floor(r * (max - min + 1));
}

function pick<T>(rng: () => number, arr: readonly T[]): T {
  return arr[Math.min(arr.length - 1, Math.floor(Math.max(0, Math.min(0.999999, rng())) * arr.length))];
}

function uniqueDistractors(
  correct: string,
  candidates: string[],
  fallback: (attempt: number) => string,
): [string, string, string] {
  const out: string[] = [];
  const seen = new Set<string>([correct]);
  for (const c of candidates) {
    if (!c || seen.has(c)) continue;
    seen.add(c);
    out.push(c);
    if (out.length === 3) break;
  }
  let attempt = 1;
  while (out.length < 3 && attempt < 50) {
    const f = fallback(attempt);
    attempt += 1;
    if (f && !seen.has(f)) {
      seen.add(f);
      out.push(f);
    }
  }
  return [out[0], out[1], out[2]];
}

const fmtComma = (n: number) => n.toLocaleString('en-US');

/**
 * Dynamic seeded generator for Wave 2 G3–G4 Math Expansion (24 unique skills).
 * Never overrides Stage 0 `visual` with sprint answers; strictly anti-spoiler.
 */
export function generateExpansion2MathItem(
  base: MathSkillItem,
  rng: () => number,
): MathSkillItem | null {
  switch (base.id) {
    // ── Unit 1: Estimate to 10,000 (G3) ──
    case 'm-e2-round-100-4d': {
      const th = randInt(rng, 1, 8);
      const hun = randInt(rng, 1, 8);
      const tens = pick(rng, [1, 2, 3, 4, 6, 7, 8, 9]);
      const ones = randInt(rng, 1, 9);
      const val = th * 1000 + hun * 100 + tens * 10 + ones;
      const low = Math.floor(val / 100) * 100;
      const high = low + 100;
      const rounded = tens >= 5 ? high : low;
      const other = tens >= 5 ? low : high;
      const ans = fmtComma(rounded);
      return {
        ...base,
        sprintPrompt: `Round ${fmtComma(val)} to the nearest 100.`,
        sprintVisual: { kind: 'number-line-round', low, mid: low + 50, high, value: val, showMid: true },
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [fmtComma(other), fmtComma(Math.round(val / 10) * 10), fmtComma(rounded + 100)],
          (k) => fmtComma(rounded + k * 100),
        ),
        explanation: `The tens digit is ${tens} (${tens >= 5 ? '≥ 5, round up' : '< 5, round down'}), so ${fmtComma(val)} rounds to ${ans}.`,
      };
    }

    case 'm-e2-round-1000-4d': {
      const th = randInt(rng, 1, 8);
      const hun = pick(rng, [1, 2, 3, 4, 6, 7, 8, 9]);
      const rest = randInt(rng, 12, 89);
      const val = th * 1000 + hun * 100 + rest;
      const low = th * 1000;
      const high = (th + 1) * 1000;
      const rounded = hun >= 5 ? high : low;
      const other = hun >= 5 ? low : high;
      const ans = fmtComma(rounded);
      return {
        ...base,
        sprintPrompt: `Round ${fmtComma(val)} to the nearest 1,000.`,
        sprintVisual: { kind: 'number-line-round', low, mid: low + 500, high, value: val, showMid: true },
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [fmtComma(other), fmtComma(Math.round(val / 100) * 100), fmtComma(rounded + 1000)],
          (k) => fmtComma(rounded + k * 1000),
        ),
        explanation: `The hundreds digit is ${hun} (${hun >= 5 ? '≥ 5, round up' : '< 5, round down'}), so ${fmtComma(val)} rounds to ${ans}.`,
      };
    }

    case 'm-e2-est-sum-10k': {
      const aRound = randInt(rng, 18, 49) * 100;
      const bRound = randInt(rng, 12, 42) * 100;
      const aOff = pick(rng, [-28, -19, -12, 14, 23, 31]);
      const bOff = pick(rng, [-25, -17, 11, 18, 29]);
      const a = aRound + aOff;
      const b = bRound + bOff;
      const est = aRound + bRound;
      const ans = fmtComma(est);
      return {
        ...base,
        sprintPrompt: `Estimate ${fmtComma(a)} + ${fmtComma(b)} by rounding each number to the nearest 100.`,
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [fmtComma(est - 100), fmtComma(est + 100), fmtComma(est - 1000)],
          (k) => fmtComma(est + k * 200),
        ),
        explanation: `${fmtComma(a)} ≈ ${fmtComma(aRound)} and ${fmtComma(b)} ≈ ${fmtComma(bRound)}; ${fmtComma(aRound)} + ${fmtComma(bRound)} = ${ans}.`,
      };
    }

    case 'm-e2-est-diff-budget': {
      const aRound = randInt(rng, 52, 89) * 100;
      const bRound = randInt(rng, 15, 42) * 100;
      const a = aRound + pick(rng, [-24, -15, 13, 27]);
      const b = bRound + pick(rng, [-21, -11, 16, 24]);
      const est = aRound - bRound;
      const ans = fmtComma(est);
      return {
        ...base,
        sprintPrompt: `Estimate ${fmtComma(a)} − ${fmtComma(b)} by rounding each number to the nearest 100.`,
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [fmtComma(est - 100), fmtComma(est + 100), fmtComma(est + 1000)],
          (k) => fmtComma(est + k * 200),
        ),
        explanation: `${fmtComma(a)} ≈ ${fmtComma(aRound)} and ${fmtComma(b)} ≈ ${fmtComma(bRound)}; ${fmtComma(aRound)} − ${fmtComma(bRound)} = ${ans}.`,
      };
    }

    // ── Unit 2: Circles: Radius & Diameter (G3) ──
    case 'm-e2-circle-parts': {
      const askDiameter = rng() < 0.5;
      const r = randInt(rng, 4, 10);
      if (askDiameter) {
        return {
          ...base,
          sprintPrompt: 'Which line segment goes straight across a circle through center O?',
          sprintVisual: { kind: 'circle-parts', radius: r, unit: 'cm', highlight: 'diameter', hideMeasure: 'diameter' },
          correctAnswer: 'Diameter (直徑)',
          distractors: ['Radius (半徑)', 'Center (圓心)', 'Perimeter (周長)'],
          explanation: 'The diameter (直徑) connects two opposite points on the circle right through center O.',
        };
      }
      return {
        ...base,
        sprintPrompt: 'Which line segment connects center O to any point on the edge of the circle?',
        sprintVisual: { kind: 'circle-parts', radius: r, unit: 'cm', highlight: 'radius', hideMeasure: 'radius' },
        correctAnswer: 'Radius (半徑)',
        distractors: ['Diameter (直徑)', 'Center (圓心)', 'Area (面積)'],
        explanation: 'The radius (半徑) goes from the center O to the circle edge.',
      };
    }

    case 'm-e2-radius-to-diam': {
      const r = randInt(rng, 3, 18);
      const d = r * 2;
      const ans = `${d} cm`;
      return {
        ...base,
        sprintPrompt: `A circle has a radius of ${r} cm. What is its diameter?`,
        sprintVisual: { kind: 'circle-parts', radius: r, unit: 'cm', highlight: 'both', hideMeasure: 'diameter' },
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [`${r} cm`, `${r * 3} cm`, `${d + 2} cm`],
          (k) => `${d + k * 3} cm`,
        ),
        explanation: `Diameter = 2 × radius = 2 × ${r} = ${d} cm.`,
      };
    }

    case 'm-e2-diam-to-radius': {
      const r = randInt(rng, 4, 24);
      const d = r * 2;
      const ans = `${r} cm`;
      return {
        ...base,
        sprintPrompt: `A circle has a diameter of ${d} cm. What is its radius?`,
        sprintVisual: { kind: 'circle-parts', radius: r, unit: 'cm', highlight: 'both', hideMeasure: 'radius' },
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [`${d * 2} cm`, `${Math.max(1, r - 2)} cm`, `${r + 2} cm`],
          (k) => `${r + k * 3} cm`,
        ),
        explanation: `Radius = diameter ÷ 2 = ${d} ÷ 2 = ${r} cm.`,
      };
    }

    case 'm-e2-circle-box-fit': {
      const count = randInt(rng, 2, 4);
      const r = randInt(rng, 3, 7);
      const d = r * 2;
      const total = count * d;
      const ans = `${total} cm`;
      return {
        ...base,
        sprintPrompt: `${count} identical circular coasters (each radius = ${r} cm) sit touching in a straight row. How long is the row?`,
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [`${count * r} cm`, `${total + d} cm`, `${Math.max(2, total - r)} cm`],
          (k) => `${total + k * 2} cm`,
        ),
        explanation: `Each circle has diameter 2 × ${r} = ${d} cm, so ${count} circles measure ${count} × ${d} = ${total} cm.`,
      };
    }

    // ── Unit 3: Billions: 萬/億 vs. Millions (G4) ──
    case 'm-e2-tw-wan-group': {
      const wan = randInt(rng, 12, 95);
      const val = wan * 10_000;
      const ans = `${wan} 萬`;
      return {
        ...base,
        sprintPrompt: `In Taiwan 4-digit grouping, how do you write ${fmtComma(val)} using 萬?`,
        sprintVisual: { kind: 'tw-en-place-value', value: val, mode: 'compare' },
        revealVisualOnFeedback: true,
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [`${wan * 10} 萬`, `${(wan / 10).toFixed(1)} 萬`, `${wan} 億`],
          (k) => `${wan + k * 10} 萬`,
        ),
        explanation: `Remove the last 4 zeros (1 萬 = 10,000): ${fmtComma(val)} = ${wan} 萬.`,
      };
    }

    case 'm-e2-tw-yi-vs-million': {
      const yi = randInt(rng, 1, 9);
      const millions = yi * 100;
      const ans = `${fmtComma(millions)} million`;
      return {
        ...base,
        sprintPrompt: `How many millions equal ${yi} 億 (${fmtComma(yi * 100_000_000)})?`,
        sprintVisual: { kind: 'tw-en-place-value', value: yi * 100_000_000, mode: 'compare' },
        revealVisualOnFeedback: true,
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [`${yi * 10} million`, `${yi} million`, `${fmtComma(yi * 1000)} million`],
          (k) => `${millions + k * 50} million`,
        ),
        explanation: `1 億 = 100 million, so ${yi} 億 = ${fmtComma(millions)} million.`,
      };
    }

    case 'm-e2-tw-compare-big': {
      const bigYi = randInt(rng, 2, 8);
      const smallYi = bigYi - 1;
      const bigWan = randInt(rng, 1, 4) * 100;
      const smallWan = randInt(rng, 6, 9) * 1000 + 500;
      const bigStr = `${bigYi} 億 ${fmtComma(bigWan)} 萬`;
      const smallStr = `${smallYi} 億 ${fmtComma(smallWan)} 萬`;
      return {
        ...base,
        sprintPrompt: `Which number is GREATER: ${bigStr} or ${smallStr}?`,
        correctAnswer: bigStr,
        distractors: [smallStr, 'They are equal', 'Cannot compare'],
        explanation: `Compare the 億 group first: ${bigYi} 億 > ${smallYi} 億, so ${bigStr} is greater!`,
      };
    }

    case 'm-e2-tw-big-add-sub': {
      const a = randInt(rng, 5, 9) * 1000;
      const b = randInt(rng, 11 - a / 1000, 9) * 1000;
      const sumWan = a + b;
      const yi = Math.floor(sumWan / 10000);
      const remWan = sumWan % 10000;
      const ans = remWan === 0 ? `${yi} 億` : `${yi} 億 ${fmtComma(remWan)} 萬`;
      return {
        ...base,
        sprintPrompt: `What is ${fmtComma(a)} 萬 + ${fmtComma(b)} 萬?`,
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [
            `${yi} 億 ${fmtComma(Math.max(100, remWan / 10))} 萬`,
            `${sumWan / 1000} 億`,
            `${yi} 億 ${fmtComma(remWan + 1000)} 萬`,
          ],
          (k) => `${yi + k} 億 ${fmtComma(remWan)} 萬`,
        ),
        explanation: `${fmtComma(a)} 萬 + ${fmtComma(b)} 萬 = ${fmtComma(sumWan)} 萬 = ${ans} (since 10,000 萬 = 1 億).`,
      };
    }

    // ── Unit 4: Quadrilateral Family (G4) ──
    case 'm-e2-quad-trapezoid': {
      const variants: { shape: 'trapezoid' | 'parallelogram' | 'rhombus'; prompt: string; ans: string; exp: string }[] = [
        {
          shape: 'trapezoid',
          prompt: 'Which quadrilateral has ONLY ONE pair of parallel opposite sides?',
          ans: 'Trapezoid (梯形)',
          exp: 'A trapezoid (梯形) has exactly 1 pair of parallel sides.',
        },
        {
          shape: 'parallelogram',
          prompt: 'Which quadrilateral has TWO pairs of parallel opposite sides, unequal adjacent sides, and no 90° angles?',
          ans: 'Parallelogram (平行四邊形)',
          exp: 'A parallelogram (平行四邊形) has 2 pairs of parallel opposite sides; unequal adjacent sides rule out a rhombus, and no 90° angles rule out a rectangle.',
        },
        {
          shape: 'rhombus',
          prompt: 'Which quadrilateral always has 4 equal sides (even when tilted without 90° angles)?',
          ans: 'Rhombus (菱形)',
          exp: 'A rhombus (菱形) has 4 sides of equal length.',
        },
      ];
      const v = pick(rng, variants);
      const allOpts = ['Trapezoid (梯形)', 'Parallelogram (平行四邊形)', 'Rhombus (菱形)', 'Rectangle (長方形)'];
      return {
        ...base,
        sprintPrompt: v.prompt,
        sprintVisual: { kind: 'quadrilateral-card', shape: v.shape, showName: false },
        correctAnswer: v.ans,
        distractors: uniqueDistractors(v.ans, allOpts, () => 'Triangle (三角形)'),
        explanation: v.exp,
      };
    }

    case 'm-e2-quad-parallelogram': {
      const a = randInt(rng, 5, 14);
      const b = randInt(rng, 3, a - 1);
      const perim = 2 * (a + b);
      const ans = `${perim} cm`;
      return {
        ...base,
        sprintPrompt: `A parallelogram has two adjacent sides of ${a} cm and ${b} cm. What is its perimeter?`,
        sprintVisual: { kind: 'quadrilateral-card', shape: 'parallelogram', showName: true },
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [`${a + b} cm`, `${a * b} cm`, `${2 * a + b} cm`],
          (k) => `${perim + k * 2} cm`,
        ),
        explanation: `Opposite sides of a parallelogram are equal: 2 × (${a} + ${b}) = ${perim} cm.`,
      };
    }

    case 'm-e2-quad-rhombus': {
      const side = randInt(rng, 4, 15);
      const perim = side * 4;
      const ans = `${perim} cm`;
      return {
        ...base,
        sprintPrompt: `Every side of a rhombus measures ${side} cm. What is its perimeter?`,
        sprintVisual: { kind: 'quadrilateral-card', shape: 'rhombus', showName: true },
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [`${side * 2} cm`, `${side * 3} cm`, `${side * side} cm`],
          (k) => `${perim + k * 4} cm`,
        ),
        explanation: `All 4 sides of a rhombus are equal: 4 × ${side} = ${perim} cm.`,
      };
    }

    case 'm-e2-quad-hierarchy': {
      const bank = [
        {
          prompt: 'Which statement about quadrilaterals is ALWAYS true?',
          ans: 'Every square is also a rectangle and a rhombus',
          wrong: [
            'Every rectangle is a square',
            'Every trapezoid has 4 right angles',
            'A rhombus never has parallel sides',
          ],
          exp: 'A square has 4 right angles (rectangle) AND 4 equal sides (rhombus).',
        },
        {
          prompt: 'Which statement about parallelograms and rectangles is ALWAYS true?',
          ans: 'Every rectangle is also a parallelogram',
          wrong: [
            'Every parallelogram has 4 right angles',
            'A rectangle has only 1 pair of parallel sides',
            'A square is never a parallelogram',
          ],
          exp: 'A rectangle has 2 pairs of parallel opposite sides, so every rectangle is a parallelogram.',
        },
      ];
      const item = pick(rng, bank);
      return {
        ...base,
        sprintPrompt: item.prompt,
        correctAnswer: item.ans,
        distractors: [item.wrong[0], item.wrong[1], item.wrong[2]],
        explanation: item.exp,
      };
    }

    // ── Unit 5: Triangle, Parallelogram & Trapezoid Area (G4) ──
    case 'm-e2-area-para': {
      const b = randInt(rng, 5, 14);
      const h = randInt(rng, 3, 9);
      const area = b * h;
      const ans = `${area} sq cm`;
      return {
        ...base,
        sprintPrompt: `Find the area of a parallelogram with base ${b} cm and height ${h} cm.`,
        sprintVisual: { kind: 'polygon-area', shape: 'parallelogram', base: b, height: h, unit: 'cm', showArea: false },
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [`${Math.round(area / 2)} sq cm`, `${2 * (b + h)} sq cm`, `${area + b} sq cm`],
          (k) => `${area + k * 3} sq cm`,
        ),
        explanation: `Parallelogram area = base × height = ${b} × ${h} = ${area} sq cm.`,
      };
    }

    case 'm-e2-area-tri': {
      const b = randInt(rng, 3, 9) * 2; // even so area is clean integer
      const h = randInt(rng, 3, 9);
      const area = (b * h) / 2;
      const ans = `${area} sq cm`;
      return {
        ...base,
        sprintPrompt: `Find the area of a triangle with base ${b} cm and height ${h} cm.`,
        sprintVisual: { kind: 'polygon-area', shape: 'triangle', base: b, height: h, unit: 'cm', showArea: false },
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [`${b * h} sq cm`, `${b + h} sq cm`, `${area + h} sq cm`],
          (k) => `${area + k * 2} sq cm`,
        ),
        explanation: `Triangle area = (${b} × ${h}) ÷ 2 = ${b * h} ÷ 2 = ${area} sq cm.`,
      };
    }

    case 'm-e2-area-trap': {
      const a = randInt(rng, 3, 8);
      const b = a + randInt(rng, 1, 4) * 2; // same parity as a so (a+b) is even
      const h = randInt(rng, 3, 8);
      const area = ((a + b) * h) / 2;
      const ans = `${area} sq cm`;
      return {
        ...base,
        sprintPrompt: `Find the area of a trapezoid with top base ${a} cm, bottom base ${b} cm, and height ${h} cm.`,
        sprintVisual: { kind: 'polygon-area', shape: 'trapezoid', topBase: a, base: b, height: h, unit: 'cm', showArea: false },
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [`${(a + b) * h} sq cm`, `${b * h} sq cm`, `${area + h} sq cm`],
          (k) => `${area + k * 3} sq cm`,
        ),
        explanation: `Trapezoid area = ((${a} + ${b}) × ${h}) ÷ 2 = (${a + b} × ${h}) ÷ 2 = ${area} sq cm.`,
      };
    }

    case 'm-e2-area-perp-height': {
      const b = randInt(rng, 6, 13);
      const h = randInt(rng, 3, 7);
      const slant = h + randInt(rng, 2, 4);
      const area = b * h;
      const ans = `${area} sq cm`;
      return {
        ...base,
        sprintPrompt: `A parallelogram has base ${b} cm, slanted side ${slant} cm, and perpendicular height ${h} cm. What is its area?`,
        sprintVisual: { kind: 'polygon-area', shape: 'parallelogram', base: b, height: h, slantSide: slant, unit: 'cm', showArea: false },
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [`${b * slant} sq cm`, `${h * slant} sq cm`, `${2 * (b + slant)} sq cm`],
          (k) => `${area + k * 4} sq cm`,
        ),
        explanation: `Always use the 90° perpendicular height (${h} cm), NOT the slanted side (${slant} cm): ${b} × ${h} = ${area} sq cm.`,
      };
    }

    // ── Unit 6: Percents & Pie Charts (G4) ──
    case 'm-e2-pct-meaning': {
      const n = randInt(rng, 12, 88);
      const ans = `${n}%`;
      return {
        ...base,
        sprintPrompt: `Out of 100 students, ${n} voted for mango shaved ice. What percent is that?`,
        sprintVisual: { kind: 'decimal-grid', shaded: n, label: `${n} out of 100 squares` },
        revealVisualOnFeedback: true,
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [`${100 - n}%`, `${(n / 10).toFixed(1)}%`, `${n * 10}%`],
          (k) => `${Math.min(99, n + k * 5)}%`,
        ),
        explanation: `${n} out of 100 means ${n}/100 = ${n}%.`,
      };
    }

    case 'm-e2-pct-benchmarks': {
      const bank: { frac: string; pct: string; wrong: [string, string, string]; exp: string }[] = [
        { frac: '1/2', pct: '50%', wrong: ['20%', '25%', '12%'], exp: '1/2 = 50/100 = 50%.' },
        { frac: '1/4', pct: '25%', wrong: ['14%', '40%', '50%'], exp: '1/4 = 25/100 = 25%.' },
        { frac: '3/4', pct: '75%', wrong: ['34%', '25%', '60%'], exp: '3/4 = 75/100 = 75%.' },
        { frac: '1/5', pct: '20%', wrong: ['15%', '25%', '50%'], exp: '1/5 = 20/100 = 20%.' },
        { frac: '2/5', pct: '40%', wrong: ['25%', '20%', '50%'], exp: '2/5 = 40/100 = 40%.' },
        { frac: '3/5', pct: '60%', wrong: ['35%', '75%', '30%'], exp: '3/5 = 60/100 = 60%.' },
      ];
      const item = pick(rng, bank);
      return {
        ...base,
        sprintPrompt: `Which percent is equal to the fraction ${item.frac}?`,
        correctAnswer: item.pct,
        distractors: item.wrong,
        explanation: item.exp,
      };
    }

    case 'm-e2-pie-missing': {
      const s1 = randInt(rng, 25, 50);
      const s2 = randInt(rng, 20, 75 - s1);
      const rem = 100 - s1 - s2;
      const ans = `${rem}%`;
      return {
        ...base,
        sprintPrompt: `In a pie chart, Boba is ${s1}% and Juice is ${s2}%. What percent is the remaining Milk slice?`,
        sprintVisual: {
          kind: 'pie-percent',
          title: 'Favorite Drinks',
          slices: [
            { label: 'Boba', pct: s1, color: '#D97706' },
            { label: 'Juice', pct: s2, color: '#16A34A' },
            { label: 'Milk', pct: rem, color: '#2563EB' },
          ],
          hidePctIndex: 2,
        },
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [`${s1 + s2}%`, `${rem + 5}%`, `${Math.max(1, rem - 5)}%`],
          (k) => `${rem + k * 4}%`,
        ),
        explanation: `${s1}% + ${s2}% = ${s1 + s2}%; 100% − ${s1 + s2}% = ${rem}%.`,
      };
    }

    case 'm-e2-pct-of-qty': {
      const modes = [
        { pct: 50, div: 2, label: '1/2' },
        { pct: 25, div: 4, label: '1/4' },
        { pct: 20, div: 5, label: '1/5' },
        { pct: 10, div: 10, label: '1/10' },
      ];
      const m = pick(rng, modes);
      const mult = randInt(rng, 4, 16);
      const total = m.div * mult;
      const ansVal = mult;
      const ans = `${ansVal}`;
      return {
        ...base,
        sprintPrompt: `What is ${m.pct}% of ${total}?`,
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [`${m.pct}`, `${ansVal * 2}`, `${Math.max(1, ansVal - 2)}`],
          (k) => `${ansVal + k * 3}`,
        ),
        explanation: `${m.pct}% = ${m.label}, and ${total} ÷ ${m.div} = ${ansVal}.`,
      };
    }

    default:
      return null;
  }
}
