import type { MathSkillItem, UsCoinKind } from './types';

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
  while (out.length < 3 && attempt < 60) {
    const f = fallback(attempt);
    attempt += 1;
    if (f && !seen.has(f)) {
      seen.add(f);
      out.push(f);
    }
  }
  return [out[0], out[1], out[2]];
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

function fmtFrac(num: number, den: number): string {
  const g = gcd(num, den);
  const sn = num / g;
  const sd = den / g;
  if (sd === 1) return String(sn);
  return `${sn}/${sd}`;
}

function fmtInt(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

function fmtHundredths(hundredths: number): string {
  const safe = Math.max(0, Math.round(hundredths));
  const whole = Math.floor(safe / 100);
  const rem = safe % 100;
  return `${whole}.${String(rem).padStart(2, '0')}`;
}

function fmtDecimalClean(hundredths: number): string {
  const safe = Math.max(0, Math.round(hundredths));
  const whole = Math.floor(safe / 100);
  const rem = safe % 100;
  if (rem === 0) return String(whole);
  return `${whole}.${String(rem).padStart(2, '0').replace(/0+$/, '')}`;
}

function fmtMoney(cents: number): string {
  return `$${fmtHundredths(cents)}`;
}

function aOrAn(token: string | number, cap = false): string {
  const s = String(token).trim();
  const lower = s.toLowerCase();
  let useAn = false;
  const numMatch = lower.match(/^(\d+)(?:\.\d+)?/);
  if (numMatch) {
    const whole = Number(numMatch[1]);
    useAn =
      whole === 8 ||
      whole === 11 ||
      whole === 18 ||
      (whole >= 80 && whole <= 89) ||
      (whole >= 800 && whole <= 899);
  } else {
    useAn = /^[aeiou]/i.test(lower) && !/^(uni|use|euro|one\b)/i.test(lower);
  }
  const art = useAn ? (cap ? 'An' : 'an') : (cap ? 'A' : 'a');
  return `${art} ${s}`;
}

const KID_NAMES = ['Maya', 'Leo', 'Nora', 'Kai', 'Ava', 'Sam', 'Zoe', 'Eli'] as const;

function buildCoinBagUnderDollar(
  rng: () => number,
): { coins: UsCoinKind[]; totalCents: number; desc: string } {
  const q = randInt(rng, 1, 3);
  const d = randInt(rng, 0, Math.min(2, Math.floor((95 - q * 25) / 10)));
  const n = randInt(rng, 0, Math.min(2, Math.floor((95 - q * 25 - d * 10) / 5)));
  const p = randInt(rng, 0, Math.min(4, 95 - q * 25 - d * 10 - n * 5));
  const coins: UsCoinKind[] = [
    ...Array<UsCoinKind>(q).fill('quarter'),
    ...Array<UsCoinKind>(d).fill('dime'),
    ...Array<UsCoinKind>(n).fill('nickel'),
    ...Array<UsCoinKind>(p).fill('penny'),
  ];
  const totalCents = q * 25 + d * 10 + n * 5 + p;
  const parts: string[] = [];
  if (q) parts.push(`${q} ${q === 1 ? 'quarter' : 'quarters'}`);
  if (d) parts.push(`${d} ${d === 1 ? 'dime' : 'dimes'}`);
  if (n) parts.push(`${n} ${n === 1 ? 'nickel' : 'nickels'}`);
  if (p) parts.push(`${p} ${p === 1 ? 'penny' : 'pennies'}`);
  return { coins, totalCents, desc: parts.join(', ') };
}

/**
 * Dynamic parameterized math generator for all 48 Phase 11A skills (Grade 2 + Grade 5).
 * Returns null if `base.id` is not a Phase 11A template.
 */
export function generatePhase11MathItem(
  base: MathSkillItem,
  rng: () => number,
): MathSkillItem | null {
  const kid = pick(rng, KID_NAMES);
  const kid2 = pick(rng, KID_NAMES.filter((k) => k !== kid));

  switch (base.id) {
    // ═══════════ GRADE 2: PLACE VALUE 100 ═══════════
    case 'm-g2-pv-expand': {
      const h = randInt(rng, 1, 8);
      const t = randInt(rng, 1, 9);
      const o = randInt(rng, 1, 9);
      const val = h * 100 + t * 10 + o;
      const wh = randInt(rng, 2, 7);
      const wt = randInt(rng, 1, 8);
      const wo = randInt(rng, 1, 9);
      const wVal = wh * 100 + wt * 10 + wo;
      const pl = (n: number, s: string, p: string) => `${n} ${n === 1 ? s : p}`;
      return {
        ...base,
        sprintPrompt: `What number is ${h * 100} + ${t * 10} + ${o}?`,
        correctAnswer: String(val),
        distractors: uniqueDistractors(
          String(val),
          [String(h * 100 + o * 10 + t), String(t * 100 + h * 10 + o), String(h * 100 + o)],
          (k) => String(val + k * 10),
        ),
        explanation: `${pl(h, 'hundred', 'hundreds')} + ${pl(t, 'ten', 'tens')} + ${pl(o, 'one', 'ones')} = ${val}!`,
        wordProblemPrompt: `${kid} has ${pl(wh, 'hundred', 'hundreds')}, ${pl(wt, 'ten', 'tens')}, and ${pl(wo, 'one', 'ones')} of star stickers. How many stickers in all?`,
        wordProblemAnswer: `${wVal} stickers`,
        wordProblemDistractors: uniqueDistractors(
          `${wVal} stickers`,
          [
            `${wh * 100 + wo * 10 + wt} stickers`,
            `${wt * 100 + wh * 10 + wo} stickers`,
            `${wVal + 10} stickers`,
          ],
          (k) => `${wVal + k * 5} stickers`,
        ),
        wordProblemStepHint: `Add ${wh * 100} + ${wt * 10} + ${wo} = ${wVal}.`,
      };
    }

    case 'm-g2-pv-digit-val': {
      const h = randInt(rng, 2, 9);
      let t = randInt(rng, 1, 9);
      if (t === h) t = (t % 9) + 1;
      let o = randInt(rng, 1, 9);
      while (o === h || o === t) o = (o % 9) + 1;
      const val = h * 100 + t * 10 + o;
      const askHundreds = rng() < 0.5;
      const digit = askHundreds ? h : t;
      const placeVal = askHundreds ? h * 100 : t * 10;
      const wh = randInt(rng, 2, 8);
      let wt = randInt(rng, 1, 9);
      if (wt === wh) wt = (wt % 9) + 1;
      let wo = randInt(rng, 1, 9);
      while (wo === wh || wo === wt) wo = (wo % 9) + 1;
      const wVal = wh * 100 + wt * 10 + wo;
      return {
        ...base,
        sprintPrompt: `In ${val}, what is the value of the digit ${digit}?`,
        sprintVisual: { kind: 'place-value', value: val, highlightPlace: askHundreds ? 'hundreds' : 'tens' },
        correctAnswer: String(placeVal),
        distractors: uniqueDistractors(
          String(placeVal),
          [String(digit), String(askHundreds ? digit * 10 : digit * 100), String(placeVal + 10)],
          (k) => String(placeVal + k * 20),
        ),
        explanation: `The ${digit} is in the ${askHundreds ? 'hundreds' : 'tens'} place, so its value is ${placeVal}.`,
        wordProblemPrompt: `A game screen shows ${wVal} points. What is the value of the digit ${wh}?`,
        wordProblemAnswer: String(wh * 100),
        wordProblemDistractors: uniqueDistractors(
          String(wh * 100),
          [String(wh * 10), String(wh), String(wh * 100 + wt * 10)],
          (k) => String(wh * 100 + k * 100),
        ),
        wordProblemStepHint: `${wh} is in the hundreds place, so it equals ${wh * 100}.`,
      };
    }

    case 'm-g2-pv-compare': {
      const h = randInt(rng, 2, 8);
      const a = h * 100 + randInt(rng, 1, 8) * 10 + randInt(rng, 1, 9);
      let b = h * 100 + randInt(rng, 1, 8) * 10 + randInt(rng, 1, 9);
      if (b === a) b = a + 10;
      const sym = a < b ? '<' : '>';
      const p1 = randInt(rng, 210, 480);
      const diff = randInt(rng, 12, 48);
      const p2 = p1 + diff;
      const swap = rng() < 0.5;
      const k1Pages = swap ? p2 : p1;
      const k2Pages = swap ? p1 : p2;
      const winner = k1Pages > k2Pages ? `${kid} (${k1Pages})` : `${kid2} (${k2Pages})`;
      const loser = k1Pages > k2Pages ? `${kid2} (${k2Pages})` : `${kid} (${k1Pages})`;
      return {
        ...base,
        sprintPrompt: `Which symbol makes ${a} ___ ${b} true?`,
        correctAnswer: sym,
        distractors: uniqueDistractors(sym, [sym === '<' ? '>' : '<', '=', '+'], (k) => `op${k}`),
        explanation: `${a} is ${a < b ? 'less' : 'greater'} than ${b}, so ${a} ${sym} ${b}!`,
        wordProblemPrompt: `${kid} read ${k1Pages} pages and ${kid2} read ${k2Pages} pages. Who read more pages?`,
        wordProblemAnswer: winner,
        wordProblemDistractors: uniqueDistractors(
          winner,
          [loser, 'Both read the same', `${kid} (${k2Pages})`],
          (k) => `Tie +${k}`,
        ),
        wordProblemStepHint: `Compare ${k1Pages} and ${k2Pages}: ${Math.max(k1Pages, k2Pages)} is greater.`,
      };
    }

    case 'm-g2-pv-ten-more': {
      const addHundred = rng() < 0.5;
      const step = addHundred ? 100 : 10;
      const start = randInt(rng, 125, 780);
      const ans = start + step;
      const wStart = randInt(rng, 140, 690);
      const wAns = wStart + 100;
      return {
        ...base,
        sprintPrompt: `What is ${step} more than ${start}?`,
        correctAnswer: String(ans),
        distractors: uniqueDistractors(
          String(ans),
          [String(start - step), String(start + (addHundred ? 10 : 100)), String(ans + 1)],
          (k) => String(ans + k * 10),
        ),
        explanation: `Add ${step} to ${start}: ${start} + ${step} = ${ans}!`,
        wordProblemPrompt: `A library shelf has ${wStart} books. The teacher adds 100 more books. How many books now?`,
        wordProblemAnswer: `${wAns} books`,
        wordProblemDistractors: uniqueDistractors(
          `${wAns} books`,
          [`${wStart + 10} books`, `${wStart - 100} books`, `${wAns + 10} books`],
          (k) => `${wAns + k * 20} books`,
        ),
        wordProblemStepHint: `Add 1 to the hundreds digit: ${wStart} + 100 = ${wAns}.`,
      };
    }

    // ═══════════ GRADE 2: 2-DIGIT ADD & SUB ═══════════
    case 'm-g2-add-regroup': {
      const aT = randInt(rng, 2, 5);
      const aO = randInt(rng, 5, 9);
      const bT = randInt(rng, 1, 3);
      const bO = randInt(rng, 10 - aO + 1, 9);
      const a = aT * 10 + aO;
      const b = bT * 10 + bO;
      const sum = a + b;
      const wa = randInt(rng, 26, 49);
      const wb = randInt(rng, 15, 38);
      const wSum = wa + wb;
      return {
        ...base,
        sprintPrompt: `What is ${a} + ${b}?`,
        correctAnswer: String(sum),
        distractors: uniqueDistractors(
          String(sum),
          [String(sum - 10), String(sum + 10), String(sum - 2)],
          (k) => String(sum + k * 3),
        ),
        explanation: `${aT * 10} + ${bT * 10} = ${(aT + bT) * 10} and ${aO} + ${bO} = ${aO + bO}; total = ${sum}!`,
        wordProblemPrompt: `${kid} collected ${wa} shells in the morning and ${wb} in the afternoon. How many shells in all?`,
        wordProblemAnswer: `${wSum} shells`,
        wordProblemDistractors: uniqueDistractors(
          `${wSum} shells`,
          [`${wSum - 10} shells`, `${wSum + 10} shells`, `${wSum - 1} shells`],
          (k) => `${wSum + k * 4} shells`,
        ),
        wordProblemStepHint: `Add ${wa} + ${wb} = ${wSum}.`,
      };
    }

    case 'm-g2-sub-regroup': {
      const aT = randInt(rng, 5, 9);
      const aO = randInt(rng, 1, 5);
      const bT = randInt(rng, 1, aT - 2);
      const bO = randInt(rng, aO + 1, 9);
      const a = aT * 10 + aO;
      const b = bT * 10 + bO;
      const diff = a - b;
      const wa = randInt(rng, 51, 84);
      const wb = randInt(rng, 16, 39);
      const wDiff = wa - wb;
      return {
        ...base,
        sprintPrompt: `What is ${a} − ${b}?`,
        correctAnswer: String(diff),
        distractors: uniqueDistractors(
          String(diff),
          [String(diff + 10), String(diff - 10), String((aT - bT) * 10 + (bO - aO))],
          (k) => String(diff + k * 3),
        ),
        explanation: `${a} − ${bT * 10} = ${a - bT * 10}, then − ${bO} = ${diff}!`,
        wordProblemPrompt: `${kid} had ${wa} crayons and shared ${wb} with friends. How many crayons are left?`,
        wordProblemAnswer: `${wDiff} crayons`,
        wordProblemDistractors: uniqueDistractors(
          `${wDiff} crayons`,
          [`${wDiff + 10} crayons`, `${wDiff - 2} crayons`, `${wa + wb} crayons`],
          (k) => `${wDiff + k * 3} crayons`,
        ),
        wordProblemStepHint: `Subtract: ${wa} − ${wb} = ${wDiff}.`,
      };
    }

    case 'm-g2-add-three': {
      const p1 = randInt(rng, 12, 28);
      const p2 = 40 - p1;
      const p3 = randInt(rng, 11, 29);
      const total = p1 + p2 + p3;
      const w1 = randInt(rng, 11, 19);
      const w2 = 30 - w1;
      const w3 = randInt(rng, 12, 24);
      const wTotal = w1 + w2 + w3;
      return {
        ...base,
        sprintPrompt: `What is ${p1} + ${p2} + ${p3}?`,
        correctAnswer: String(total),
        distractors: uniqueDistractors(
          String(total),
          [String(total - 10), String(total + 10), String(total - 2)],
          (k) => String(total + k * 3),
        ),
        explanation: `Pair ${p1} + ${p2} = 40 first, then 40 + ${p3} = ${total}!`,
        wordProblemPrompt: `A pet shop has ${w1} puppies, ${w2} kittens, and ${w3} bunnies. How many pets in all?`,
        wordProblemAnswer: `${wTotal} pets`,
        wordProblemDistractors: uniqueDistractors(
          `${wTotal} pets`,
          [`${wTotal - 10} pets`, `${wTotal + 10} pets`, `${w1 + w2} pets`],
          (k) => `${wTotal + k * 2} pets`,
        ),
        wordProblemStepHint: `Pair ${w1} + ${w2} = 30, then 30 + ${w3} = ${wTotal}.`,
      };
    }

    case 'm-g2-missing-addend': {
      const total = randInt(rng, 45, 90);
      const known = randInt(rng, 16, total - 12);
      const missing = total - known;
      const wGoal = pick(rng, [50, 60, 70, 80]);
      const wHas = randInt(rng, 18, wGoal - 12);
      const wNeed = wGoal - wHas;
      return {
        ...base,
        sprintPrompt: `Find the missing number: ${known} + ___ = ${total}`,
        sprintVisual: {
          kind: 'bar-model',
          totalLabel: `${total} total`,
          parts: [
            { label: String(known), color: '#2563EB', weight: known },
            { label: '?', color: '#F59E0B', weight: missing },
          ],
        },
        correctAnswer: String(missing),
        distractors: uniqueDistractors(
          String(missing),
          [String(missing + 10), String(Math.max(1, missing - 10)), String(total + known)],
          (k) => String(missing + k * 2),
        ),
        explanation: `Subtract to find the missing part: ${total} − ${known} = ${missing}!`,
        wordProblemPrompt: `${kid} needs ${wGoal} points to win a trophy. ${kid} has ${wHas} points now. How many more points are needed?`,
        wordProblemAnswer: `${wNeed} points`,
        wordProblemDistractors: uniqueDistractors(
          `${wNeed} points`,
          [`${wNeed + 10} points`, `${Math.max(1, wNeed - 10)} points`, `${wGoal + wHas} points`],
          (k) => `${wNeed + k * 3} points`,
        ),
        wordProblemStepHint: `Subtract: ${wGoal} − ${wHas} = ${wNeed}.`,
      };
    }

    // ═══════════ GRADE 2: SKIP COUNT & ARRAYS ═══════════
    case 'm-g2-skip-count': {
      const step = pick(rng, [2, 5, 10]);
      const startMult = randInt(rng, 2, 7);
      const n1 = startMult * step;
      const n2 = (startMult + 1) * step;
      const n3 = (startMult + 2) * step;
      const ans = (startMult + 3) * step;
      const stacks = randInt(rng, 4, 9);
      const perStack = pick(rng, [5, 10]);
      const wAns = stacks * perStack;
      return {
        ...base,
        sprintPrompt: `Skip count by ${step}: ${n1}, ${n2}, ${n3}, ___`,
        correctAnswer: String(ans),
        distractors: uniqueDistractors(
          String(ans),
          [String(ans + step), String(n3 + 1), String(Math.max(1, ans - step))],
          (k) => String(ans + k * 2),
        ),
        explanation: `Add ${step} each jump: ${n3} + ${step} = ${ans}!`,
        wordProblemPrompt: `${kid} counts ${stacks} stacks of ${perStack} stickers each. How many stickers in all?`,
        wordProblemAnswer: `${wAns} stickers`,
        wordProblemDistractors: uniqueDistractors(
          `${wAns} stickers`,
          [`${wAns - perStack} stickers`, `${wAns + perStack} stickers`, `${stacks + perStack} stickers`],
          (k) => `${wAns + k * 5} stickers`,
        ),
        wordProblemStepHint: `Skip count by ${perStack} a total of ${stacks} times → ${wAns}.`,
      };
    }

    case 'm-g2-even-odd': {
      const askEven = rng() < 0.5;
      const correctNum = askEven ? randInt(rng, 10, 48) * 2 : randInt(rng, 10, 48) * 2 + 1;
      const d1 = askEven ? randInt(rng, 10, 48) * 2 + 1 : randInt(rng, 10, 48) * 2;
      const d2 = askEven ? randInt(rng, 10, 48) * 2 + 1 : randInt(rng, 10, 48) * 2;
      const d3 = askEven ? randInt(rng, 10, 48) * 2 + 1 : randInt(rng, 10, 48) * 2;
      const wNum = randInt(rng, 11, 29);
      const isEven = wNum % 2 === 0;
      const wAns = isEven ? 'Even (0 left over)' : 'Odd (1 left over)';
      return {
        ...base,
        sprintPrompt: `Which number is ${askEven ? 'EVEN' : 'ODD'}?`,
        correctAnswer: String(correctNum),
        distractors: uniqueDistractors(
          String(correctNum),
          [String(d1), String(d2), String(d3)],
          (k) => String(correctNum + (k * 2 - 1)),
        ),
        explanation: `${correctNum} ends in ${correctNum % 10}, so it is ${askEven ? 'even' : 'odd'}!`,
        wordProblemPrompt: `${kid} has ${wNum} toy cars and pairs them up by 2s. Is ${wNum} even or odd?`,
        wordProblemAnswer: wAns,
        wordProblemDistractors: uniqueDistractors(
          wAns,
          [
            isEven ? 'Odd (1 left over)' : 'Even (0 left over)',
            'Odd (2 left over)',
            'Even (1 left over)',
          ],
          (k) => `Choice ${k}`,
        ),
        wordProblemStepHint: `${wNum} ends in ${wNum % 10}, so it is ${isEven ? 'even' : 'odd'}.`,
      };
    }

    case 'm-g2-array-add': {
      const rows = randInt(rng, 2, 5);
      const cols = randInt(rng, 3, 5);
      const total = rows * cols;
      const wRows = randInt(rng, 2, 5);
      const wCols = randInt(rng, 3, 5);
      const wTotal = wRows * wCols;
      return {
        ...base,
        sprintPrompt: `An array has ${rows} rows with ${cols} dots in each row. How many dots in all?`,
        sprintVisual: { kind: 'array', rows, cols, color: '#059669' },
        revealVisualOnFeedback: true,
        correctAnswer: String(total),
        distractors: uniqueDistractors(
          String(total),
          [String(rows + cols), String(total - cols), String(total + cols)],
          (k) => String(total + k * 2),
        ),
        explanation: `${rows} rows of ${cols} = ${Array(rows).fill(cols).join(' + ')} = ${total}!`,
        wordProblemPrompt: `A cupcake tray has ${wRows} rows with ${wCols} cupcakes in each row. How many cupcakes?`,
        wordProblemVisual: { kind: 'array', rows: wRows, cols: wCols, color: '#EA580C' },
        wordProblemAnswer: `${wTotal} cupcakes`,
        wordProblemDistractors: uniqueDistractors(
          `${wTotal} cupcakes`,
          [`${wRows + wCols} cupcakes`, `${wTotal + wCols} cupcakes`, `${Math.max(1, wTotal - wCols)} cupcakes`],
          (k) => `${wTotal + k * 2} cupcakes`,
        ),
        wordProblemStepHint: `Add ${wRows} rows of ${wCols} → ${wTotal} cupcakes.`,
      };
    }

    case 'm-g2-doubles-plus': {
      const n = randInt(rng, 5, 12);
      const ans = n + (n + 1);
      const wn = randInt(rng, 6, 12);
      const wAns = wn * 2;
      return {
        ...base,
        sprintPrompt: `Use doubles: What is ${n} + ${n + 1}?`,
        correctAnswer: String(ans),
        distractors: uniqueDistractors(
          String(ans),
          [String(n * 2), String(ans + 1), String(ans - 2)],
          (k) => String(ans + k * 2),
        ),
        explanation: `${n} + ${n} = ${n * 2}, plus 1 more = ${ans}!`,
        wordProblemPrompt: `${kid} picked ${wn} apples and ${kid2} picked ${wn} apples. How many apples together?`,
        wordProblemAnswer: `${wAns} apples`,
        wordProblemDistractors: uniqueDistractors(
          `${wAns} apples`,
          [`${wAns - 2} apples`, `${wAns + 1} apples`, `${wAns + 2} apples`],
          (k) => `${wAns + k * 3} apples`,
        ),
        wordProblemStepHint: `Double ${wn}: ${wn} + ${wn} = ${wAns}.`,
      };
    }

    // ═══════════ GRADE 2: SHAPES & HALVES ═══════════
    case 'm-g2-shape-sides': {
      const shapes = [
        { name: 'triangle', sides: 3, vis: 'equilateral-triangle' as const },
        { name: 'square', sides: 4, vis: 'square' as const },
        { name: 'hexagon', sides: 6, vis: 'regular-hexagon' as const },
      ];
      const sh = pick(rng, shapes);
      const wShapes = [
        { name: 'pentagon', corners: 5 },
        { name: 'hexagon', corners: 6 },
        { name: 'octagon', corners: 8 },
        { name: 'triangle', corners: 3 },
      ];
      const wSh = pick(rng, wShapes);
      return {
        ...base,
        sprintPrompt: `How many straight sides does ${aOrAn(sh.name)} have?`,
        sprintVisual: { kind: 'symmetry-shape', shape: sh.vis, showLines: false },
        correctAnswer: `${sh.sides} sides`,
        distractors: uniqueDistractors(
          `${sh.sides} sides`,
          ['3 sides', '4 sides', '5 sides', '6 sides', '8 sides'],
          (k) => `${sh.sides + k + 2} sides`,
        ),
        explanation: `${aOrAn(sh.name, true)} has ${sh.sides} straight sides and ${sh.sides} corners!`,
        wordProblemPrompt: `${kid} drew ${aOrAn(wSh.name)} on an art card. How many corners (vertices) does it have?`,
        wordProblemAnswer: `${wSh.corners} corners`,
        wordProblemDistractors: uniqueDistractors(
          `${wSh.corners} corners`,
          ['3 corners', '4 corners', '5 corners', '6 corners', '8 corners'],
          (k) => `${wSh.corners + k + 1} corners`,
        ),
        wordProblemStepHint: `${aOrAn(wSh.name, true)} has ${wSh.corners} sides and ${wSh.corners} corners.`,
      };
    }

    case 'm-g2-halves-quarters': {
      const parts = pick(rng, [
        { den: 2, word: 'One half (1/2)' },
        { den: 3, word: 'One third (1/3)' },
        { den: 4, word: 'One fourth (1/4)' },
      ]);
      const wParts = pick(rng, [
        { den: 2, word: '1/2 (one half)' },
        { den: 3, word: '1/3 (one third)' },
        { den: 4, word: '1/4 (one fourth)' },
      ]);
      return {
        ...base,
        sprintPrompt: `A pie is cut into ${parts.den} equal shares. What is 1 share called?`,
        sprintVisual: { kind: 'fraction-bar', numerator: 1, denominator: parts.den, color: '#2563EB' },
        correctAnswer: parts.word,
        distractors: uniqueDistractors(
          parts.word,
          ['One half (1/2)', 'One third (1/3)', 'One fourth (1/4)', 'One sixth (1/6)'],
          (k) => `1/${parts.den + k}`,
        ),
        explanation: `${parts.den} equal shares means 1 share is ${parts.word}!`,
        wordProblemPrompt: `${kid} cuts a sandwich into ${wParts.den} equal pieces and eats 1 piece. What fraction did ${kid} eat?`,
        wordProblemVisual: { kind: 'fraction-bar', numerator: 1, denominator: wParts.den, color: '#059669' },
        wordProblemAnswer: wParts.word,
        wordProblemDistractors: uniqueDistractors(
          wParts.word,
          ['1/2 (one half)', '1/3 (one third)', '1/4 (one fourth)', '3/4 (three fourths)'],
          (k) => `1/${wParts.den + k + 2}`,
        ),
        wordProblemStepHint: `1 out of ${wParts.den} equal pieces is ${wParts.word}.`,
      };
    }

    case 'm-g2-partition-rect': {
      const w = randInt(rng, 3, 6);
      const h = randInt(rng, 2, 4);
      const total = w * h;
      const ww = randInt(rng, 3, 6);
      const wh = randInt(rng, 2, 4);
      const wTotal = ww * wh;
      return {
        ...base,
        sprintPrompt: `A rectangle is split into ${h} rows of ${w} equal squares. How many squares in all?`,
        sprintVisual: { kind: 'area-grid', width: w, height: h, unit: 'sq' },
        revealVisualOnFeedback: true,
        correctAnswer: `${total} squares`,
        distractors: uniqueDistractors(
          `${total} squares`,
          [`${w + h} squares`, `${total + w} squares`, `${Math.max(1, total - w)} squares`],
          (k) => `${total + k * 2} squares`,
        ),
        explanation: `${h} rows of ${w} squares = ${total} squares!`,
        wordProblemPrompt: `${kid} makes a mini quilt with ${wh} rows of ${ww} square patches. How many patches?`,
        wordProblemVisual: { kind: 'area-grid', width: ww, height: wh, unit: 'sq' },
        wordProblemAnswer: `${wTotal} patches`,
        wordProblemDistractors: uniqueDistractors(
          `${wTotal} patches`,
          [`${ww + wh} patches`, `${wTotal + ww} patches`, `${Math.max(1, wTotal - wh)} patches`],
          (k) => `${wTotal + k * 2} patches`,
        ),
        wordProblemStepHint: `${wh} rows of ${ww} = ${wTotal} patches.`,
      };
    }

    case 'm-g2-shape-identify': {
      const riddle = pick(rng, [
        { clue: '4 EQUAL sides and 4 square corners', ans: 'Square' },
        { clue: '3 straight sides and 3 corners', ans: 'Triangle' },
        { clue: '5 straight sides and 5 corners', ans: 'Pentagon' },
        { clue: '6 straight sides and 6 corners', ans: 'Hexagon' },
      ]);
      const wRiddle = pick(rng, [
        { clue: '3 straight sides and 3 corners', ans: 'Triangle' },
        { clue: '4 equal sides and 4 square corners', ans: 'Square' },
        { clue: '6 straight sides and 6 corners', ans: 'Hexagon' },
      ]);
      return {
        ...base,
        sprintPrompt: `Which shape has ${riddle.clue}?`,
        correctAnswer: riddle.ans,
        distractors: uniqueDistractors(
          riddle.ans,
          ['Square', 'Triangle', 'Pentagon', 'Hexagon', 'Circle'],
          (k) => `Shape ${k}`,
        ),
        explanation: `A ${riddle.ans} has ${riddle.clue}!`,
        wordProblemPrompt: `A garden stepping stone has ${wRiddle.clue}. What shape is it?`,
        wordProblemAnswer: wRiddle.ans,
        wordProblemDistractors: uniqueDistractors(
          wRiddle.ans,
          ['Triangle', 'Square', 'Pentagon', 'Hexagon', 'Circle'],
          (k) => `Polygon ${k}`,
        ),
        wordProblemStepHint: `Match the number of sides and corners → ${wRiddle.ans}.`,
      };
    }

    // ═══════════ GRADE 2: PICTURE & BAR DATA ═══════════
    case 'm-g2-graph-most': {
      const theme = pick(rng, [
        { title: 'Favorite Pet Votes', noun: 'pet', labels: ['Dog', 'Cat', 'Bunny'] },
        { title: 'Favorite Fruit Votes', noun: 'fruit', labels: ['Apple', 'Berry', 'Mango'] },
        { title: 'Favorite Color Votes', noun: 'color', labels: ['Blue', 'Pink', 'Mint'] },
        { title: 'Favorite Sport Votes', noun: 'sport', labels: ['Soccer', 'Swim', 'Dance'] },
        { title: 'Zoo Animal Votes', noun: 'animal', labels: ['Panda', 'Otter', 'Koala'] },
      ]);
      const vals = [randInt(rng, 2, 4), randInt(rng, 5, 6), randInt(rng, 7, 9)];
      const shift = randInt(rng, 0, 2);
      const marks = theme.labels.map((l, i) => ({ label: l, count: vals[(i + shift) % 3] }));
      const best = marks.reduce((a, b) => (b.count > a.count ? b : a));
      const wFoods = ['Pizza', 'Tacos', 'Pasta'] as const;
      const wVals = [randInt(rng, 7, 10), randInt(rng, 2, 4), randInt(rng, 5, 6)];
      const wShift = randInt(rng, 0, 2);
      const wCounts = wFoods.map((label, i) => ({ label, count: wVals[(i + wShift) % 3] }));
      const fewest = wCounts.reduce((a, b) => (b.count < a.count ? b : a));
      const others = wCounts.filter((x) => x.label !== fewest.label).map((x) => x.label);
      return {
        ...base,
        sprintPrompt: `Look at "${theme.title}". Which ${theme.noun} got the MOST votes?`,
        sprintVisual: { kind: 'line-plot', title: theme.title, marks },
        correctAnswer: best.label,
        distractors: uniqueDistractors(best.label, [...theme.labels, 'All tied'], (k) => `Choice ${k}`),
        explanation: `${best.label} has ${best.count} marks, the tallest stack on the chart!`,
        wordProblemPrompt: `On a class chart, ${wCounts[0].count} kids voted for Pizza, ${wCounts[1].count} for Tacos, and ${wCounts[2].count} for Pasta. Which got the FEWEST votes?`,
        wordProblemAnswer: fewest.label,
        wordProblemDistractors: [others[0], others[1], `${others[0]} & ${others[1]}`],
        wordProblemStepHint: `Compare ${wCounts[0].count}, ${wCounts[1].count}, and ${wCounts[2].count}: ${fewest.count} is smallest (${fewest.label}).`,
      };
    }

    case 'm-g2-graph-diff': {
      const theme = pick(rng, [
        { title: 'Pet Survey', a: 'Cat', b: 'Fish', c: 'Bird' },
        { title: 'Bakery Votes', a: 'Cake', b: 'Pie', c: 'Tart' },
        { title: 'Garden Bugs', a: 'Bee', b: 'Ant', c: 'Moth' },
        { title: 'Art Supplies', a: 'Paint', b: 'Clay', c: 'Chalk' },
      ]);
      const big = randInt(rng, 6, 9);
      const small = randInt(rng, 2, big - 2);
      const mid = randInt(rng, 3, 7);
      const diff = big - small;
      const wBig = randInt(rng, 8, 15);
      const wSmall = randInt(rng, 3, wBig - 2);
      const wDiff = wBig - wSmall;
      return {
        ...base,
        sprintPrompt: `How many MORE marks does ${theme.a} have than ${theme.b}?`,
        sprintVisual: {
          kind: 'line-plot',
          title: theme.title,
          marks: [
            { label: theme.a, count: big },
            { label: theme.b, count: small },
            { label: theme.c, count: mid },
          ],
        },
        correctAnswer: `${diff} more`,
        distractors: uniqueDistractors(
          `${diff} more`,
          [`${big + small} more`, `${diff + 1} more`, `${Math.max(1, diff - 1)} more`],
          (k) => `${diff + k + 2} more`,
        ),
        explanation: `${theme.a} (${big}) − ${theme.b} (${small}) = ${diff} more!`,
        wordProblemPrompt: `A sticker chart shows ${wBig} stars and ${wSmall} hearts. How many more stars than hearts?`,
        wordProblemAnswer: `${wDiff} more`,
        wordProblemDistractors: uniqueDistractors(
          `${wDiff} more`,
          [`${wBig + wSmall} more`, `${wDiff + 1} more`, `${Math.max(1, wDiff - 1)} more`],
          (k) => `${wDiff + k + 2} more`,
        ),
        wordProblemStepHint: `Subtract: ${wBig} − ${wSmall} = ${wDiff}.`,
      };
    }

    case 'm-g2-graph-total': {
      const theme = pick(rng, [
        { title: 'Snack Votes', a: 'Apple', b: 'Grape', c: 'Peach' },
        { title: 'Toy Shelf', a: 'Bear', b: 'Kite', c: 'Drum' },
        { title: 'Park Birds', a: 'Robin', b: 'Duck', c: 'Owl' },
        { title: 'Weather Days', a: 'Sun', b: 'Rain', c: 'Wind' },
      ]);
      const a = randInt(rng, 3, 6);
      const b = randInt(rng, 3, 6);
      const c = randInt(rng, 2, 5);
      const total = a + b + c;
      const wa = randInt(rng, 4, 8);
      const wb = randInt(rng, 4, 8);
      const wc = randInt(rng, 3, 7);
      const wTotal = wa + wb + wc;
      return {
        ...base,
        sprintPrompt: `Look at "${theme.title}". How many marks are on this chart IN ALL?`,
        sprintVisual: {
          kind: 'line-plot',
          title: theme.title,
          marks: [
            { label: theme.a, count: a },
            { label: theme.b, count: b },
            { label: theme.c, count: c },
          ],
        },
        correctAnswer: `${total} marks`,
        distractors: uniqueDistractors(
          `${total} marks`,
          [`${a + b} marks`, `${total + 2} marks`, `${total - 1} marks`],
          (k) => `${total + k * 3} marks`,
        ),
        explanation: `Add all three columns: ${a} + ${b} + ${c} = ${total} marks!`,
        wordProblemPrompt: `A chart shows ${wa} red cars, ${wb} blue cars, and ${wc} green cars. How many cars in total?`,
        wordProblemAnswer: `${wTotal} cars`,
        wordProblemDistractors: uniqueDistractors(
          `${wTotal} cars`,
          [`${wa + wb} cars`, `${wTotal + 2} cars`, `${wTotal - 2} cars`],
          (k) => `${wTotal + k * 3} cars`,
        ),
        wordProblemStepHint: `Add ${wa} + ${wb} + ${wc} = ${wTotal}.`,
      };
    }

    case 'm-g2-graph-combine': {
      const theme = pick(rng, [
        { title: 'Summer Fun', a: 'Swim', b: 'Bike', c: 'Hike' },
        { title: 'Ice Cream', a: 'Choco', b: 'Mint', c: 'Berry' },
        { title: 'Music Club', a: 'Piano', b: 'Flute', c: 'Drum' },
        { title: 'Field Trip', a: 'Zoo', b: 'Farm', c: 'Beach' },
      ]);
      const a = randInt(rng, 4, 8);
      const b = randInt(rng, 3, 7);
      const c = randInt(rng, 2, 5);
      const sum = a + b;
      const wa = randInt(rng, 5, 9);
      const wb = randInt(rng, 4, 8);
      const wc = randInt(rng, 3, 6);
      const wSum = wa + wb;
      const kidsLbl = (n: number) => `${n} ${n === 1 ? 'kid' : 'kids'}`;
      return {
        ...base,
        sprintPrompt: `How many kids chose ${theme.a} AND ${theme.b} together?`,
        sprintVisual: {
          kind: 'line-plot',
          title: theme.title,
          marks: [
            { label: theme.a, count: a },
            { label: theme.b, count: b },
            { label: theme.c, count: c },
          ],
        },
        correctAnswer: kidsLbl(sum),
        distractors: uniqueDistractors(
          kidsLbl(sum),
          [kidsLbl(a + b + c), kidsLbl(a + c), kidsLbl(Math.abs(a - b) || sum + 2)],
          (k) => kidsLbl(sum + k * 2),
        ),
        explanation: `${theme.a} (${a}) + ${theme.b} (${b}) = ${sum} kids!`,
        wordProblemPrompt: `At a bakery, ${wa} kids picked chocolate and ${wb} picked vanilla (${wc} picked mint). How many picked chocolate or vanilla?`,
        wordProblemAnswer: kidsLbl(wSum),
        wordProblemDistractors: uniqueDistractors(
          kidsLbl(wSum),
          [kidsLbl(wa + wb + wc), kidsLbl(wa + wc), kidsLbl(wSum - 2)],
          (k) => kidsLbl(wSum + k * 2),
        ),
        wordProblemStepHint: `Add chocolate + vanilla: ${wa} + ${wb} = ${wSum}.`,
      };
    }

    // ═══════════ GRADE 2: COINS & ONE-STEP STORIES ═══════════
    case 'm-g2-coin-count': {
      const sBag = buildCoinBagUnderDollar(rng);
      const wBag = buildCoinBagUnderDollar(rng);
      return {
        ...base,
        sprintPrompt: 'How much money is shown in these coins?',
        sprintVisual: { kind: 'us-money', coins: sBag.coins, mode: 'count' },
        correctAnswer: `${sBag.totalCents}¢`,
        distractors: uniqueDistractors(
          `${sBag.totalCents}¢`,
          [
            `${Math.max(5, sBag.totalCents - 10)}¢`,
            `${sBag.totalCents + 5}¢`,
            `${sBag.totalCents + 10}¢`,
          ],
          (k) => `${sBag.totalCents + k * 3}¢`,
        ),
        explanation: `${sBag.desc} = ${sBag.totalCents}¢!`,
        wordProblemPrompt: `${kid} has ${wBag.desc}. How many cents does ${kid} have?`,
        wordProblemVisual: { kind: 'us-money', coins: wBag.coins, mode: 'count' },
        wordProblemAnswer: `${wBag.totalCents}¢`,
        wordProblemDistractors: uniqueDistractors(
          `${wBag.totalCents}¢`,
          [
            `${Math.max(5, wBag.totalCents - 5)}¢`,
            `${wBag.totalCents + 10}¢`,
            `${Math.max(5, wBag.totalCents - 10)}¢`,
          ],
          (k) => `${wBag.totalCents + k * 4}¢`,
        ),
        wordProblemStepHint: `Count biggest coins first: ${wBag.desc} = ${wBag.totalCents}¢.`,
      };
    }

    case 'm-g2-change-dollar': {
      const price = randInt(rng, 5, 17) * 5; // 25¢ .. 85¢
      const change = 100 - price;
      const wPrice = randInt(rng, 6, 16) * 5;
      const wChange = 100 - wPrice;
      return {
        ...base,
        sprintPrompt: `A sticker costs ${price}¢. You pay with $1.00. How much change do you get?`,
        sprintVisual: { kind: 'us-money', bills: [1], coins: [], priceLabel: `${price}¢`, mode: 'change' },
        correctAnswer: `${change}¢`,
        distractors: uniqueDistractors(
          `${change}¢`,
          [`${change + 10}¢`, `${Math.max(5, change - 10)}¢`, `${change + 5}¢`],
          (k) => `${change + k * 15}¢`,
        ),
        explanation: `100¢ − ${price}¢ = ${change}¢ change!`,
        wordProblemPrompt: `${kid} buys an eraser for ${wPrice}¢ and pays with $1.00. What is the change?`,
        wordProblemVisual: { kind: 'us-money', bills: [1], coins: [], priceLabel: `${wPrice}¢`, mode: 'change' },
        wordProblemAnswer: `${wChange}¢`,
        wordProblemDistractors: uniqueDistractors(
          `${wChange}¢`,
          [`${wChange + 10}¢`, `${Math.max(5, wChange - 5)}¢`, `${wPrice}¢`],
          (k) => `${wChange + k * 15}¢`,
        ),
        wordProblemStepHint: `Subtract from 100¢: 100¢ − ${wPrice}¢ = ${wChange}¢.`,
      };
    }

    case 'm-g2-story-more': {
      const baseAmt = randInt(rng, 18, 45);
      const more = randInt(rng, 11, Math.min(28, baseAmt - 4));
      const total = baseAmt + more;
      const wBase = randInt(rng, 22, 48);
      const wMore = randInt(rng, 12, Math.min(27, wBase - 4));
      const wTotal = wBase + wMore;
      return {
        ...base,
        sprintPrompt: `${kid} has ${baseAmt} beads. ${kid2} has ${more} more beads than ${kid}. How many beads does ${kid2} have?`,
        correctAnswer: `${total} beads`,
        distractors: uniqueDistractors(
          `${total} beads`,
          [`${baseAmt - more} beads`, `${total - 10} beads`, `${total + 10} beads`],
          (k) => `${total + k * 2} beads`,
        ),
        explanation: `${baseAmt} + ${more} = ${total} beads!`,
        wordProblemPrompt: `A sunflower is ${wBase} inches tall. A vine is ${wMore} inches taller. How tall is the vine?`,
        wordProblemAnswer: `${wTotal} inches`,
        wordProblemDistractors: uniqueDistractors(
          `${wTotal} inches`,
          [`${wBase - wMore} inches`, `${wTotal - 10} inches`, `${wTotal + 2} inches`],
          (k) => `${wTotal + k * 3} inches`,
        ),
        wordProblemStepHint: `Add: ${wBase} + ${wMore} = ${wTotal} inches.`,
      };
    }

    case 'm-g2-story-left': {
      const start = randInt(rng, 42, 85);
      const used = randInt(rng, 14, 34);
      const left = start - used;
      const wStart = randInt(rng, 45, 88);
      const wLeftAmt = randInt(rng, 15, 36);
      const wStay = wStart - wLeftAmt;
      return {
        ...base,
        sprintPrompt: `A bakery made ${start} muffins and sold ${used} muffins. How many muffins are left?`,
        correctAnswer: `${left} muffins`,
        distractors: uniqueDistractors(
          `${left} muffins`,
          [`${left + 10} muffins`, `${start + used} muffins`, `${Math.max(1, left - 2)} muffins`],
          (k) => `${left + k * 3} muffins`,
        ),
        explanation: `${start} − ${used} = ${left} muffins left!`,
        wordProblemPrompt: `There were ${wStart} kids at the park. ${wLeftAmt} kids went home for dinner. How many kids stayed?`,
        wordProblemAnswer: `${wStay} kids`,
        wordProblemDistractors: uniqueDistractors(
          `${wStay} kids`,
          [`${wStay + 10} kids`, `${wStart + wLeftAmt} kids`, `${Math.max(1, wStay - 4)} kids`],
          (k) => `${wStay + k * 3} kids`,
        ),
        wordProblemStepHint: `Subtract: ${wStart} − ${wLeftAmt} = ${wStay} kids.`,
      };
    }

    // ═══════════ GRADE 5: DECIMAL OPS ═══════════
    case 'm-g5-dec-place': {
      const ones = randInt(rng, 1, 9);
      let d1 = randInt(rng, 1, 9);
      while (d1 === ones) d1 = (d1 % 9) + 1;
      let d2 = randInt(rng, 1, 9);
      while (d2 === ones || d2 === d1) d2 = (d2 % 9) + 1;
      let d3 = randInt(rng, 1, 9);
      while (d3 === ones || d3 === d1 || d3 === d2) d3 = (d3 % 9) + 1;
      const numStr = `${ones}.${d1}${d2}${d3}`;
      const askThousandths = rng() < 0.5;
      const ans = String(askThousandths ? d3 : d2);
      const pool = [2, 3, 4, 5, 6, 7, 8, 9];
      const drawDigit = () => {
        const idx = randInt(rng, 0, pool.length - 1);
        return pool.splice(idx, 1)[0];
      };
      const w1 = drawDigit();
      const wd1 = drawDigit();
      const wd2 = drawDigit();
      const wd3 = drawDigit();
      return {
        ...base,
        sprintPrompt: `In ${numStr}, which digit is in the ${askThousandths ? 'thousandths' : 'hundredths'} place?`,
        correctAnswer: ans,
        distractors: uniqueDistractors(ans, [String(ones), String(d1), String(d2), String(d3)], (k) => String((d3 + k) % 10)),
        explanation: `After the decimal: tenths (${d1}), hundredths (${d2}), thousandths (${d3})!`,
        wordProblemPrompt: `A runner finishes in 1${w1}.${wd1}${wd2}${wd3} seconds. What is the value of the digit ${wd2}?`,
        wordProblemAnswer: `0.0${wd2} (${wd2} hundredths)`,
        wordProblemDistractors: [
          `0.${wd2} (${wd2} tenths)`,
          `0.00${wd2} (${wd2} thousandths)`,
          String(wd2),
        ],
        wordProblemStepHint: `${wd2} is 2 places after the decimal → 0.0${wd2} (${wd2} hundredths).`,
      };
    }

    case 'm-g5-dec-add': {
      const a = randInt(rng, 125, 685); // hundredths
      const b = randInt(rng, 118, 495);
      const sum = a + b;
      const wa = randInt(rng, 225, 675);
      const wb = randInt(rng, 135, 485);
      const wSum = wa + wb;
      return {
        ...base,
        sprintPrompt: `What is ${fmtDecimalClean(a)} + ${fmtDecimalClean(b)}?`,
        correctAnswer: fmtDecimalClean(sum),
        distractors: uniqueDistractors(
          fmtDecimalClean(sum),
          [fmtDecimalClean(sum - 10), fmtDecimalClean(sum + 100), fmtDecimalClean(sum - 100)],
          (k) => fmtDecimalClean(sum + k * 12),
        ),
        explanation: `Line up the decimals: ${fmtDecimalClean(a)} + ${fmtDecimalClean(b)} = ${fmtDecimalClean(sum)}!`,
        wordProblemPrompt: `${kid} buys a notebook for ${fmtMoney(wa)} and markers for ${fmtMoney(wb)}. What is the total cost?`,
        wordProblemAnswer: fmtMoney(wSum),
        wordProblemDistractors: uniqueDistractors(
          fmtMoney(wSum),
          [fmtMoney(wSum - 100), fmtMoney(wSum - 10), fmtMoney(wSum + 10)],
          (k) => fmtMoney(wSum + k * 25),
        ),
        wordProblemStepHint: `Add ${fmtMoney(wa)} + ${fmtMoney(wb)} = ${fmtMoney(wSum)}.`,
      };
    }

    case 'm-g5-dec-sub': {
      const a = randInt(rng, 420, 950);
      const b = randInt(rng, 115, a - 105);
      const diff = a - b;
      const wa = randInt(rng, 450, 890);
      const wb = randInt(rng, 125, wa - 110);
      const wDiff = wa - wb;
      return {
        ...base,
        sprintPrompt: `What is ${fmtDecimalClean(a)} − ${fmtDecimalClean(b)}?`,
        correctAnswer: fmtDecimalClean(diff),
        distractors: uniqueDistractors(
          fmtDecimalClean(diff),
          [fmtDecimalClean(diff + 100), fmtDecimalClean(diff + 10), fmtDecimalClean(Math.max(5, diff - 10))],
          (k) => fmtDecimalClean(diff + k * 15),
        ),
        explanation: `${fmtDecimalClean(a)} − ${fmtDecimalClean(b)} = ${fmtDecimalClean(diff)}!`,
        wordProblemPrompt: `A ribbon is ${fmtDecimalClean(wa)} meters long. ${kid} cuts off ${fmtDecimalClean(wb)} meters. How much is left?`,
        wordProblemAnswer: `${fmtDecimalClean(wDiff)} m`,
        wordProblemDistractors: uniqueDistractors(
          `${fmtDecimalClean(wDiff)} m`,
          [`${fmtDecimalClean(wDiff + 100)} m`, `${fmtDecimalClean(wDiff + 10)} m`, `${fmtDecimalClean(Math.max(5, wDiff - 10))} m`],
          (k) => `${fmtDecimalClean(wDiff + k * 15)} m`,
        ),
        wordProblemStepHint: `Subtract: ${fmtDecimalClean(wa)} − ${fmtDecimalClean(wb)} = ${fmtDecimalClean(wDiff)} m.`,
      };
    }

    case 'm-g5-dec-mul-int': {
      const dec = pick(rng, [25, 35, 45, 65, 75, 115, 125, 145]);
      const mult = randInt(rng, 3, 7);
      const prod = dec * mult;
      const wDec = pick(rng, [35, 45, 55, 65, 75, 85]);
      const wMult = randInt(rng, 4, 8);
      const wProd = wDec * wMult;
      return {
        ...base,
        sprintPrompt: `What is ${fmtDecimalClean(dec)} × ${mult}?`,
        correctAnswer: fmtDecimalClean(prod),
        distractors: uniqueDistractors(
          fmtDecimalClean(prod),
          [fmtDecimalClean(prod + dec), fmtDecimalClean(Math.max(5, prod - dec)), fmtDecimalClean(prod + 10)],
          (k) => fmtDecimalClean(prod + k * 25),
        ),
        explanation: `${dec} hundredths × ${mult} = ${prod} hundredths = ${fmtDecimalClean(prod)}!`,
        wordProblemPrompt: `Each juice bottle holds ${fmtDecimalClean(wDec)} liters. How many liters are in ${wMult} bottles?`,
        wordProblemAnswer: `${fmtDecimalClean(wProd)} L`,
        wordProblemDistractors: uniqueDistractors(
          `${fmtDecimalClean(wProd)} L`,
          [`${fmtDecimalClean(wProd + wDec)} L`, `${fmtDecimalClean(Math.max(5, wProd - wDec))} L`, `${fmtDecimalClean(wProd * 10)} L`],
          (k) => `${fmtDecimalClean(wProd + k * 20)} L`,
        ),
        wordProblemStepHint: `${fmtDecimalClean(wDec)} × ${wMult} = ${fmtDecimalClean(wProd)} L.`,
      };
    }

    // ═══════════ GRADE 5: UNLIKE FRACTIONS ═══════════
    case 'm-g5-frac-add-unlike': {
      const pairs = [
        { aN: 1, aD: 2, bN: 1, bD: 4, lcd: 4 },
        { aN: 1, aD: 2, bN: 1, bD: 6, lcd: 6 },
        { aN: 1, aD: 3, bN: 1, bD: 6, lcd: 6 },
        { aN: 1, aD: 4, bN: 3, bD: 8, lcd: 8 },
        { aN: 2, aD: 5, bN: 3, bD: 10, lcd: 10 },
        { aN: 1, aD: 3, bN: 1, bD: 4, lcd: 12 },
        { aN: 1, aD: 2, bN: 1, bD: 3, lcd: 6 },
      ];
      const p = pick(rng, pairs);
      const sumNum = p.aN * (p.lcd / p.aD) + p.bN * (p.lcd / p.bD);
      const ans = fmtFrac(sumNum, p.lcd);
      const wp = pick(rng, pairs);
      const wSumNum = wp.aN * (wp.lcd / wp.aD) + wp.bN * (wp.lcd / wp.bD);
      const wAns = `${fmtFrac(wSumNum, wp.lcd)} mile`;
      return {
        ...base,
        sprintPrompt: `What is ${p.aN}/${p.aD} + ${p.bN}/${p.bD}? (Simplify if needed)`,
        sprintVisual: { kind: 'fraction-compare', leftNum: p.aN, leftDen: p.aD, rightNum: p.bN, rightDen: p.bD },
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [`${p.aN + p.bN}/${p.aD + p.bD}`, fmtFrac(Math.max(1, sumNum - 1), p.lcd), fmtFrac(sumNum + 1, p.lcd)],
          (k) => `${sumNum + k}/${p.lcd + 2}`,
        ),
        explanation: `${p.aN * (p.lcd / p.aD)}/${p.lcd} + ${p.bN * (p.lcd / p.bD)}/${p.lcd} = ${sumNum}/${p.lcd}${ans !== `${sumNum}/${p.lcd}` ? ` = ${ans}` : ''}!`,
        wordProblemPrompt: `${kid} walked ${wp.aN}/${wp.aD} mile to the park and ${wp.bN}/${wp.bD} mile to the library. How far in all?`,
        wordProblemAnswer: wAns,
        wordProblemDistractors: uniqueDistractors(
          wAns,
          [
            `${wp.aN + wp.bN}/${wp.aD + wp.bD} mile`,
            `${fmtFrac(Math.max(1, wSumNum - 1), wp.lcd)} mile`,
            `${fmtFrac(wSumNum + 1, wp.lcd)} mile`,
          ],
          (k) => `${wSumNum + k}/${wp.lcd + 2} mile`,
        ),
        wordProblemStepHint: `Common denominator ${wp.lcd}: ${wp.aN * (wp.lcd / wp.aD)}/${wp.lcd} + ${wp.bN * (wp.lcd / wp.bD)}/${wp.lcd} = ${wAns}.`,
      };
    }

    case 'm-g5-frac-sub-unlike': {
      const pairs = [
        { aN: 3, aD: 4, bN: 1, bD: 8, lcd: 8 },
        { aN: 5, aD: 6, bN: 1, bD: 3, lcd: 6 },
        { aN: 4, aD: 5, bN: 3, bD: 10, lcd: 10 },
        { aN: 2, aD: 3, bN: 1, bD: 6, lcd: 6 },
        { aN: 5, aD: 6, bN: 1, bD: 2, lcd: 6 },
        { aN: 3, aD: 4, bN: 1, bD: 3, lcd: 12 },
        { aN: 7, aD: 8, bN: 1, bD: 4, lcd: 8 },
      ];
      const p = pick(rng, pairs);
      const diffNum = p.aN * (p.lcd / p.aD) - p.bN * (p.lcd / p.bD);
      const ans = fmtFrac(diffNum, p.lcd);
      const wp = pick(rng, pairs);
      const wDiffNum = wp.aN * (wp.lcd / wp.aD) - wp.bN * (wp.lcd / wp.bD);
      const wAns = `${fmtFrac(wDiffNum, wp.lcd)} L`;
      return {
        ...base,
        sprintPrompt: `What is ${p.aN}/${p.aD} − ${p.bN}/${p.bD}? (Simplify if needed)`,
        sprintVisual: { kind: 'fraction-compare', leftNum: p.aN, leftDen: p.aD, rightNum: p.bN, rightDen: p.bD },
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [
            fmtFrac(diffNum + 1, p.lcd),
            fmtFrac(Math.max(1, diffNum - 1), p.lcd),
            fmtFrac(p.aN * (p.lcd / p.aD) + p.bN * (p.lcd / p.bD), p.lcd),
          ],
          (k) => `${diffNum + k}/${p.lcd + 2}`,
        ),
        explanation: `${p.aN * (p.lcd / p.aD)}/${p.lcd} − ${p.bN * (p.lcd / p.bD)}/${p.lcd} = ${diffNum}/${p.lcd}${ans !== `${diffNum}/${p.lcd}` ? ` = ${ans}` : ''}!`,
        wordProblemPrompt: `A pitcher had ${wp.aN}/${wp.aD} L of lemonade. ${kid} drank ${wp.bN}/${wp.bD} L. How much is left?`,
        wordProblemAnswer: wAns,
        wordProblemDistractors: uniqueDistractors(
          wAns,
          [
            `${fmtFrac(wDiffNum + 1, wp.lcd)} L`,
            `${fmtFrac(Math.max(1, wDiffNum - 1), wp.lcd)} L`,
            `${fmtFrac(wp.aN * (wp.lcd / wp.aD) + wp.bN * (wp.lcd / wp.bD), wp.lcd)} L`,
          ],
          (k) => `${wDiffNum + k}/${wp.lcd + 2} L`,
        ),
        wordProblemStepHint: `Common denominator ${wp.lcd}: ${wp.aN * (wp.lcd / wp.aD)}/${wp.lcd} − ${wp.bN * (wp.lcd / wp.bD)}/${wp.lcd} = ${wAns}.`,
      };
    }

    case 'm-g5-frac-of-whole': {
      const den = pick(rng, [3, 4, 5, 6, 8]);
      const num = randInt(rng, 2, den - 1);
      const unitVal = randInt(rng, 3, 8);
      const whole = den * unitVal;
      const ans = num * unitVal;
      const wDen = pick(rng, [3, 4, 5, 6]);
      const wNum = randInt(rng, 2, wDen - 1);
      const wUnit = randInt(rng, 4, 9);
      const wWhole = wDen * wUnit;
      const wAns = wNum * wUnit;
      return {
        ...base,
        sprintPrompt: `What is ${num}/${den} of ${whole}?`,
        sprintVisual: { kind: 'fraction-bar', numerator: num, denominator: den, color: '#7C3AED' },
        correctAnswer: String(ans),
        distractors: uniqueDistractors(
          String(ans),
          [String(unitVal), String(whole - ans), String(ans + unitVal)],
          (k) => String(ans + k * 2),
        ),
        explanation: `${whole} ÷ ${den} = ${unitVal}; then ${unitVal} × ${num} = ${ans}!`,
        wordProblemPrompt: `There are ${wWhole} cupcakes. ${wNum}/${wDen} of them have sprinkles. How many cupcakes have sprinkles?`,
        wordProblemAnswer: `${wAns} cupcakes`,
        wordProblemDistractors: uniqueDistractors(
          `${wAns} cupcakes`,
          [`${wUnit} cupcakes`, `${wWhole - wAns} cupcakes`, `${wAns + wUnit} cupcakes`],
          (k) => `${wAns + k * 2} cupcakes`,
        ),
        wordProblemStepHint: `${wWhole} ÷ ${wDen} = ${wUnit}, then ${wUnit} × ${wNum} = ${wAns}.`,
      };
    }

    case 'm-g5-mixed-add': {
      const w1 = randInt(rng, 1, 4);
      const w2 = randInt(rng, 1, 4);
      const pairs = [
        { aN: 1, aD: 2, bN: 1, bD: 4, sumStr: '3/4' },
        { aN: 1, aD: 3, bN: 1, bD: 6, sumStr: '1/2' },
        { aN: 1, aD: 4, bN: 3, bD: 8, sumStr: '5/8' },
        { aN: 1, aD: 2, bN: 1, bD: 6, sumStr: '2/3' },
      ];
      const p = pick(rng, pairs);
      const totalW = w1 + w2;
      const ans = `${totalW} ${p.sumStr}`;
      const ww1 = randInt(rng, 1, 3);
      const ww2 = randInt(rng, 1, 3);
      const wp = pick(rng, pairs);
      const wAns = `${ww1 + ww2} ${wp.sumStr} hours`;
      return {
        ...base,
        sprintPrompt: `What is ${w1} ${p.aN}/${p.aD} + ${w2} ${p.bN}/${p.bD}?`,
        correctAnswer: ans,
        distractors: uniqueDistractors(
          ans,
          [`${totalW} ${p.aN + p.bN}/${p.aD + p.bD}`, `${totalW + 1} ${p.sumStr}`, `${totalW} 1/${p.bD}`],
          (k) => `${totalW + k} 1/4`,
        ),
        explanation: `Wholes: ${w1} + ${w2} = ${totalW}. Fractions: ${p.aN}/${p.aD} + ${p.bN}/${p.bD} = ${p.sumStr} → ${ans}!`,
        wordProblemPrompt: `${kid} practiced piano for ${ww1} ${wp.aN}/${wp.aD} hours on Saturday and ${ww2} ${wp.bN}/${wp.bD} hours on Sunday. How many hours total?`,
        wordProblemAnswer: wAns,
        wordProblemDistractors: uniqueDistractors(
          wAns,
          [
            `${ww1 + ww2} ${wp.aN + wp.bN}/${wp.aD + wp.bD} hours`,
            `${ww1 + ww2 + 1} ${wp.sumStr} hours`,
            `${ww1 + ww2} 1/${wp.bD} hours`,
          ],
          (k) => `${ww1 + ww2 + k} 1/2 hours`,
        ),
        wordProblemStepHint: `Add wholes (${ww1} + ${ww2} = ${ww1 + ww2}) and fractions (${wp.sumStr}) → ${wAns}.`,
      };
    }

    // ═══════════ GRADE 5: 3D VOLUME PRISMS ═══════════
    case 'm-g5-vol-prism': {
      const l = randInt(rng, 3, 6);
      const w = randInt(rng, 2, 4);
      const h = randInt(rng, 2, 4);
      const vol = l * w * h;
      const wl = randInt(rng, 4, 7);
      const ww = randInt(rng, 2, 4);
      const wh = randInt(rng, 2, 4);
      const wVol = wl * ww * wh;
      return {
        ...base,
        sprintPrompt: `Find the volume of this rectangular prism (L = ${l} cm, W = ${w} cm, H = ${h} cm).`,
        sprintVisual: { kind: 'volume-prism', length: l, width: w, height: h, unit: 'cm', showVolume: false },
        correctAnswer: `${vol} cubic cm`,
        distractors: uniqueDistractors(
          `${vol} cubic cm`,
          [`${l + w + h} cubic cm`, `${l * w} cubic cm`, `${vol + l * w} cubic cm`],
          (k) => `${vol + k * 4} cubic cm`,
        ),
        explanation: `V = L × W × H = ${l} × ${w} × ${h} = ${vol} cubic cm!`,
        wordProblemPrompt: `A wooden crate is ${wl} ft long, ${ww} ft wide, and ${wh} ft tall. What is its volume?`,
        wordProblemVisual: { kind: 'volume-prism', length: wl, width: ww, height: wh, unit: 'ft', showVolume: false },
        wordProblemAnswer: `${wVol} cubic ft`,
        wordProblemDistractors: uniqueDistractors(
          `${wVol} cubic ft`,
          [`${wl + ww + wh} cubic ft`, `${wl * ww} cubic ft`, `${wVol + wl} cubic ft`],
          (k) => `${wVol + k * 6} cubic ft`,
        ),
        wordProblemStepHint: `Multiply ${wl} × ${ww} × ${wh} = ${wVol} cubic ft.`,
      };
    }

    case 'm-g5-vol-layers': {
      const l = randInt(rng, 3, 6);
      const w = randInt(rng, 2, 4);
      const h = randInt(rng, 2, 5);
      const baseArea = l * w;
      const vol = baseArea * h;
      const wBase = randInt(rng, 12, 28);
      const wLayers = randInt(rng, 3, 6);
      const wVol = wBase * wLayers;
      return {
        ...base,
        sprintPrompt: `A rectangular prism has a base area of ${baseArea} sq cm and a height of ${h} cm. What is its volume?`,
        sprintVisual: { kind: 'volume-prism', length: l, width: w, height: h, unit: 'cm', showVolume: false },
        correctAnswer: `${vol} cubic cm`,
        distractors: uniqueDistractors(
          `${vol} cubic cm`,
          [`${baseArea + h} cubic cm`, `${vol - baseArea} cubic cm`, `${vol + baseArea} cubic cm`],
          (k) => `${vol + k * 5} cubic cm`,
        ),
        explanation: `V = Base Area × Height = ${baseArea} × ${h} = ${vol} cubic cm!`,
        wordProblemPrompt: `A fish tank base holds ${wBase} unit cubes in 1 layer. If it is ${wLayers} layers tall, how many cubes fit inside?`,
        wordProblemAnswer: `${wVol} cubes`,
        wordProblemDistractors: uniqueDistractors(
          `${wVol} cubes`,
          [`${wBase + wLayers} cubes`, `${wVol - wBase} cubes`, `${wVol + wBase} cubes`],
          (k) => `${wVol + k * 4} cubes`,
        ),
        wordProblemStepHint: `Multiply ${wBase} × ${wLayers} = ${wVol} cubes.`,
      };
    }

    case 'm-g5-vol-missing-h': {
      const l = randInt(rng, 3, 7);
      const w = randInt(rng, 2, 5);
      const h = randInt(rng, 2, 6);
      const vol = l * w * h;
      const wl = randInt(rng, 4, 7);
      const ww = randInt(rng, 2, 5);
      const wh = randInt(rng, 2, 6);
      const wVol = wl * ww * wh;
      return {
        ...base,
        sprintPrompt: `A box has volume ${vol} cubic in, length ${l} in, and width ${w} in. What is its height?`,
        correctAnswer: `${h} in`,
        distractors: uniqueDistractors(
          `${h} in`,
          [`${h + 1} in`, `${Math.max(1, h - 1)} in`, `${l * w} in`],
          (k) => `${h + k + 1} in`,
        ),
        explanation: `Base = ${l} × ${w} = ${l * w}; Height = ${vol} ÷ ${l * w} = ${h} in!`,
        wordProblemPrompt: `A planter box holds ${wVol} cubic ft of soil. Its length is ${wl} ft and width is ${ww} ft. How tall is it?`,
        wordProblemAnswer: `${wh} ft`,
        wordProblemDistractors: uniqueDistractors(
          `${wh} ft`,
          [`${wh + 1} ft`, `${Math.max(1, wh - 1)} ft`, `${wl * ww} ft`],
          (k) => `${wh + k + 1} ft`,
        ),
        wordProblemStepHint: `Base = ${wl} × ${ww} = ${wl * ww}; ${wVol} ÷ ${wl * ww} = ${wh} ft.`,
      };
    }

    case 'm-g5-vol-composite': {
      const aL = randInt(rng, 3, 6);
      const aW = randInt(rng, 2, 4);
      const aH = randInt(rng, 2, 4);
      const bL = randInt(rng, 2, 4);
      const bW = randInt(rng, 2, 3);
      const bH = randInt(rng, 2, 3);
      const vA = aL * aW * aH;
      const vB = bL * bW * bH;
      const total = vA + vB;
      const wA = randInt(rng, 4, 6) * 2 * 3;
      const wBL = randInt(rng, 2, 4);
      const wBW = 2;
      const wBH = 2;
      const wB = wBL * wBW * wBH;
      const wTotal = wA + wB;
      return {
        ...base,
        sprintPrompt: `Prism A is ${aL}×${aW}×${aH} cm and Prism B is ${bL}×${bW}×${bH} cm. What is their combined volume?`,
        correctAnswer: `${total} cubic cm`,
        distractors: uniqueDistractors(
          `${total} cubic cm`,
          [`${vA} cubic cm`, `${Math.abs(vA - vB) || total + 6} cubic cm`, `${total + 6} cubic cm`],
          (k) => `${total + k * 4} cubic cm`,
        ),
        explanation: `Prism A = ${vA} and Prism B = ${vB}; ${vA} + ${vB} = ${total} cubic cm!`,
        wordProblemPrompt: `${kid} stacks two Lego blocks: a bottom block with volume ${wA} unit cubes and a top block (${wBL}×${wBW}×${wBH}). Total unit cubes?`,
        wordProblemAnswer: `${wTotal} cubes`,
        wordProblemDistractors: uniqueDistractors(
          `${wTotal} cubes`,
          [`${wA} cubes`, `${wTotal + 4} cubes`, `${Math.max(1, wA - wB)} cubes`],
          (k) => `${wTotal + k * 3} cubes`,
        ),
        wordProblemStepHint: `Top block = ${wBL}×${wBW}×${wBH} = ${wB}; ${wA} + ${wB} = ${wTotal} cubes.`,
      };
    }

    // ═══════════ GRADE 5: ORDER OF OPERATIONS (PEMDAS) ═══════════
    case 'm-g5-pemdas-basic': {
      const a = randInt(rng, 3, 12);
      const b = randInt(rng, 2, 8);
      const c = randInt(rng, 3, 9);
      const ans = a + b * c;
      const wrongLtoR = (a + b) * c;
      const wa = randInt(rng, 4, 12);
      const wb = randInt(rng, 3, 7);
      const wc = randInt(rng, 4, 8);
      const wAns = wa + wb * wc;
      return {
        ...base,
        sprintPrompt: `Evaluate: ${a} + ${b} × ${c}`,
        correctAnswer: String(ans),
        distractors: uniqueDistractors(
          String(ans),
          [String(wrongLtoR), String(a + b + c), String(ans + b)],
          (k) => String(ans + k * 3),
        ),
        explanation: `Multiply first: ${b} × ${c} = ${b * c}, then ${a} + ${b * c} = ${ans}!`,
        wordProblemPrompt: `${kid} has ${wa} stickers and buys ${wb} packs of ${wc} stickers. Evaluate ${wa} + ${wb} × ${wc}.`,
        wordProblemAnswer: `${wAns} stickers`,
        wordProblemDistractors: uniqueDistractors(
          `${wAns} stickers`,
          [`${(wa + wb) * wc} stickers`, `${wa + wb + wc} stickers`, `${wAns + wc} stickers`],
          (k) => `${wAns + k * 2} stickers`,
        ),
        wordProblemStepHint: `Multiply ${wb} × ${wc} = ${wb * wc} first, then add ${wa} → ${wAns}.`,
      };
    }

    case 'm-g5-pemdas-parens': {
      const a = randInt(rng, 3, 9);
      const b = randInt(rng, 2, 8);
      const c = randInt(rng, 3, 7);
      const ans = (a + b) * c;
      const noParens = a + b * c;
      const wa = randInt(rng, 3, 6);
      const wb = randInt(rng, 2, 6);
      const bags = randInt(rng, 4, 8);
      const wAns = bags * (wa + wb);
      return {
        ...base,
        sprintPrompt: `Evaluate: (${a} + ${b}) × ${c}`,
        correctAnswer: String(ans),
        distractors: uniqueDistractors(
          String(ans),
          [String(noParens), String(a * c + b), String(ans + c)],
          (k) => String(ans + k * 4),
        ),
        explanation: `Parentheses first: ${a} + ${b} = ${a + b}, then ${a + b} × ${c} = ${ans}!`,
        wordProblemPrompt: `Each gift bag gets ${wa} mints and ${wb} caramels. For ${bags} bags, evaluate ${bags} × (${wa} + ${wb}).`,
        wordProblemAnswer: `${wAns} candies`,
        wordProblemDistractors: uniqueDistractors(
          `${wAns} candies`,
          [`${bags * wa + wb} candies`, `${wa + wb + bags} candies`, `${wAns + bags} candies`],
          (k) => `${wAns + k * 3} candies`,
        ),
        wordProblemStepHint: `${wa} + ${wb} = ${wa + wb} per bag, then ${bags} × ${wa + wb} = ${wAns}.`,
      };
    }

    case 'm-g5-pemdas-two-ops': {
      const d = randInt(rng, 3, 7);
      const q = randInt(rng, 3, 9);
      const dividend = d * q;
      const m1 = randInt(rng, 2, 6);
      const m2 = randInt(rng, 3, 7);
      const ans = q + m1 * m2;
      const wDiv = randInt(rng, 3, 6);
      const wQuot = randInt(rng, 4, 9);
      const wSub = randInt(rng, 5, 14);
      const wTop = wDiv * wQuot + wSub;
      const wAdd = randInt(rng, 3, 9);
      const wAns = wQuot + wAdd;
      return {
        ...base,
        sprintPrompt: `Evaluate: ${dividend} ÷ ${d} + ${m1} × ${m2}`,
        correctAnswer: String(ans),
        distractors: uniqueDistractors(
          String(ans),
          [String((q + m1) * m2), String(q + m1 + m2), String(ans + d)],
          (k) => String(ans + k * 3),
        ),
        explanation: `${dividend} ÷ ${d} = ${q} and ${m1} × ${m2} = ${m1 * m2}; ${q} + ${m1 * m2} = ${ans}!`,
        wordProblemPrompt: `Evaluate: (${wTop} − ${wSub}) ÷ ${wDiv} + ${wAdd}`,
        wordProblemAnswer: String(wAns),
        wordProblemDistractors: uniqueDistractors(
          String(wAns),
          [String(wQuot * wAdd), String(wAns + wDiv), String(Math.max(1, wAns - 2))],
          (k) => String(wAns + k * 3),
        ),
        wordProblemStepHint: `${wTop} − ${wSub} = ${wDiv * wQuot}, ÷ ${wDiv} = ${wQuot}, + ${wAdd} = ${wAns}.`,
      };
    }

    case 'm-g5-pemdas-write': {
      const a = randInt(rng, 4, 12);
      const b = randInt(rng, 3, 11);
      const m = randInt(rng, 2, 6);
      const correct = `${m} × (${a} + ${b})`;
      const wa = randInt(rng, 12, 24);
      const wb = randInt(rng, 3, 9);
      const wm = pick(rng, [2, 3, 4]);
      const wmWord = wm === 2 ? 'double' : wm === 3 ? 'triple' : 'multiply by 4';
      const wCorrect = `${wm} × (${wa} − ${wb})`;
      return {
        ...base,
        sprintPrompt: `Which expression matches "Add ${a} and ${b}, then multiply by ${m}"?`,
        correctAnswer: correct,
        distractors: [`${m} × ${a} + ${b}`, `${a} + ${b} × ${m}`, `(${a} + ${b}) + ${m}`],
        explanation: `Parentheses group (${a} + ${b}) first, then multiply by ${m}!`,
        wordProblemPrompt: `Which expression shows "Subtract ${wb} from ${wa}, then ${wmWord}"?`,
        wordProblemAnswer: wCorrect,
        wordProblemDistractors: [`${wm} × ${wa} − ${wb}`, `${wa} − ${wb} × ${wm}`, `(${wa} + ${wb}) × ${wm}`],
        wordProblemStepHint: `Group (${wa} − ${wb}) in parentheses first, then multiply by ${wm}.`,
      };
    }

    // ═══════════ GRADE 5: COORDINATES & PATTERNS ═══════════
    case 'm-g5-coord-read': {
      const x = randInt(rng, 1, 6);
      let y = randInt(rng, 1, 6);
      if (y === x) y = (y % 6) + 1;
      const sx = randInt(rng, 1, 3);
      const sy = randInt(rng, 1, 3);
      const dx = randInt(rng, 2, 4);
      const dy = randInt(rng, 2, 4);
      const fx = sx + dx;
      const fy = sy + dy;
      return {
        ...base,
        sprintPrompt: 'What ordered pair (x, y) names point A on the coordinate grid?',
        sprintVisual: { kind: 'coord-grid', maxCoord: 6, point: [x, y], showCoords: false },
        correctAnswer: `(${x}, ${y})`,
        distractors: uniqueDistractors(
          `(${x}, ${y})`,
          [`(${y}, ${x})`, `(${x}, ${Math.max(0, y - 1)})`, `(${Math.min(6, x + 1)}, ${y})`],
          (k) => `(${(x + k) % 7}, ${y})`,
        ),
        explanation: `Go right ${x} along x and up ${y} along y → (${x}, ${y})!`,
        wordProblemPrompt: `A treasure map starts at (${sx}, ${sy}) and moves ${dx} units RIGHT and ${dy} units UP. Where does it land?`,
        wordProblemAnswer: `(${fx}, ${fy})`,
        wordProblemDistractors: uniqueDistractors(
          `(${fx}, ${fy})`,
          [`(${fy}, ${fx})`, `(${sx + dy}, ${sy + dx})`, `(${fx - 1}, ${fy})`],
          (k) => `(${fx + k}, ${fy})`,
        ),
        wordProblemStepHint: `Add to x (${sx} + ${dx} = ${fx}) and y (${sy} + ${dy} = ${fy}) → (${fx}, ${fy}).`,
      };
    }

    case 'm-g5-coord-dist': {
      const horiz = rng() < 0.5;
      const fixed = randInt(rng, 1, 6);
      const p1 = randInt(rng, 1, 3);
      const dist = randInt(rng, 2, 5);
      const p2 = p1 + dist;
      const ptA: [number, number] = horiz ? [p1, fixed] : [fixed, p1];
      const ptB: [number, number] = horiz ? [p2, fixed] : [fixed, p2];
      const wf = randInt(rng, 2, 6);
      const wp1 = randInt(rng, 1, 3);
      const wDist = randInt(rng, 3, 6);
      const wp2 = wp1 + wDist;
      return {
        ...base,
        sprintPrompt: `How many units apart are Point A (${ptA[0]}, ${ptA[1]}) and Point B (${ptB[0]}, ${ptB[1]})?`,
        sprintVisual: { kind: 'coord-grid', maxCoord: 8, point: ptA, secondPoint: ptB, showCoords: false },
        correctAnswer: `${dist} units`,
        distractors: uniqueDistractors(
          `${dist} units`,
          [`${p1 + p2} units`, `${dist + 1} units`, `${Math.max(1, dist - 1)} units`],
          (k) => `${dist + k + 1} units`,
        ),
        explanation: `Subtract the changing coordinate: ${p2} − ${p1} = ${dist} units!`,
        wordProblemPrompt: `On a town grid, the School is at (${wf}, ${wp1}) and the Park is at (${wf}, ${wp2}). How many blocks apart?`,
        wordProblemAnswer: `${wDist} blocks`,
        wordProblemDistractors: uniqueDistractors(
          `${wDist} blocks`,
          [`${wp1 + wp2} blocks`, `${wDist + 1} blocks`, `${Math.max(1, wDist - 1)} blocks`],
          (k) => `${wDist + k + 2} blocks`,
        ),
        wordProblemStepHint: `Same x = ${wf}, so subtract y: ${wp2} − ${wp1} = ${wDist} blocks.`,
      };
    }

    case 'm-g5-pattern-rule': {
      const stepA = randInt(rng, 2, 5);
      const ratio = pick(rng, [2, 3, 4]);
      const stepB = stepA * ratio;
      const termIdx = randInt(rng, 3, 6);
      const valA = stepA * termIdx;
      const valB = stepB * termIdx;
      const wA = randInt(rng, 3, 6);
      const wRatio = pick(rng, [2, 3, 4]);
      const wB = wA * wRatio;
      const weeks = randInt(rng, 4, 7);
      const kidATotal = wA * weeks;
      const kidBTotal = wB * weeks;
      return {
        ...base,
        sprintPrompt: `Pattern X starts at 0 (+${stepA}). Pattern Y starts at 0 (+${stepB}). When X = ${valA}, what is Y?`,
        correctAnswer: String(valB),
        distractors: uniqueDistractors(
          String(valB),
          [String(valA + stepB), String(valB - stepB), String(valB + stepA)],
          (k) => String(valB + k * 4),
        ),
        explanation: `Y is always ${ratio} times X (${stepB} ÷ ${stepA} = ${ratio}), so ${valA} × ${ratio} = ${valB}!`,
        wordProblemPrompt: `${kid} saves $${wA} per week and ${kid2} saves $${wB} per week. When ${kid} has $${kidATotal}, how much does ${kid2} have?`,
        wordProblemAnswer: `$${kidBTotal}`,
        wordProblemDistractors: uniqueDistractors(
          `$${kidBTotal}`,
          [`$${kidATotal + wB}`, `$${kidBTotal - wB}`, `$${kidBTotal + wA}`],
          (k) => `$${kidBTotal + k * 5}`,
        ),
        wordProblemStepHint: `${kid2} saves ${wRatio}× as much: $${kidATotal} × ${wRatio} = $${kidBTotal}.`,
      };
    }

    case 'm-g5-input-output': {
      const mult = randInt(rng, 2, 6);
      const add = randInt(rng, 2, 9);
      const x = randInt(rng, 3, 8);
      const y = mult * x + add;
      const baseFee = randInt(rng, 4, 10);
      const perHr = randInt(rng, 3, 7);
      const hrs = randInt(rng, 3, 7);
      const cost = perHr * hrs + baseFee;
      return {
        ...base,
        sprintPrompt: `A number machine uses the rule y = ${mult} × x + ${add}. If x = ${x}, what is y?`,
        correctAnswer: String(y),
        distractors: uniqueDistractors(
          String(y),
          [String(mult * (x + add)), String(mult * x), String(y + mult)],
          (k) => String(y + k * 2),
        ),
        explanation: `${mult} × ${x} = ${mult * x}, then + ${add} = ${y}!`,
        wordProblemPrompt: `A bike rental costs $${baseFee} plus $${perHr} per hour (Cost = ${perHr}h + ${baseFee}). How much for ${hrs} hours?`,
        wordProblemAnswer: `$${cost}`,
        wordProblemDistractors: uniqueDistractors(
          `$${cost}`,
          [`$${perHr * (hrs + baseFee)}`, `$${perHr * hrs}`, `$${cost + perHr}`],
          (k) => `$${cost + k * 3}`,
        ),
        wordProblemStepHint: `${perHr} × ${hrs} = ${perHr * hrs}, plus $${baseFee} = $${cost}.`,
      };
    }

    // ═══════════ GRADE 5: UNIT RATE & MULTI-STEP ═══════════
    case 'm-g5-unit-price': {
      const unitCents = pick(rng, [225, 250, 275, 325, 350, 375, 425, 450]);
      const qty = randInt(rng, 3, 6);
      const totalCents = unitCents * qty;
      const wUnit = pick(rng, [250, 325, 350, 425, 450]);
      const wQ1 = randInt(rng, 2, 4);
      const wQ2 = wQ1 + randInt(rng, 2, 4);
      const wTotal1 = wUnit * wQ1;
      const wTotal2 = wUnit * wQ2;
      return {
        ...base,
        sprintPrompt: `${qty} packs of markers cost ${fmtMoney(totalCents)}. How much does 1 pack cost?`,
        correctAnswer: fmtMoney(unitCents),
        distractors: uniqueDistractors(
          fmtMoney(unitCents),
          [fmtMoney(unitCents + 50), fmtMoney(Math.max(50, unitCents - 50)), fmtMoney(unitCents + 25)],
          (k) => fmtMoney(unitCents + k * 75),
        ),
        explanation: `${fmtMoney(totalCents)} ÷ ${qty} = ${fmtMoney(unitCents)} per pack!`,
        wordProblemPrompt: `${wQ1} smoothies cost ${fmtMoney(wTotal1)}. How much would ${wQ2} smoothies cost at the same rate?`,
        wordProblemAnswer: fmtMoney(wTotal2),
        wordProblemDistractors: uniqueDistractors(
          fmtMoney(wTotal2),
          [fmtMoney(wTotal2 - wUnit), fmtMoney(wTotal2 + wUnit), fmtMoney(wTotal1 + wUnit)],
          (k) => fmtMoney(wTotal2 + k * 100),
        ),
        wordProblemStepHint: `1 smoothie = ${fmtMoney(wTotal1)} ÷ ${wQ1} = ${fmtMoney(wUnit)}; × ${wQ2} = ${fmtMoney(wTotal2)}.`,
      };
    }

    case 'm-g5-rate-dist': {
      const speed = randInt(rng, 35, 75);
      const hrs = randInt(rng, 3, 6);
      const dist = speed * hrs;
      const wSpeed = randInt(rng, 9, 16);
      const wH1 = randInt(rng, 2, 4);
      const wH2 = wH1 + randInt(rng, 2, 4);
      const wD1 = wSpeed * wH1;
      const wD2 = wSpeed * wH2;
      return {
        ...base,
        sprintPrompt: `A train travels ${speed} miles every hour. How far does it travel in ${hrs} hours?`,
        correctAnswer: `${fmtInt(dist)} miles`,
        distractors: uniqueDistractors(
          `${fmtInt(dist)} miles`,
          [`${fmtInt(dist - speed)} miles`, `${fmtInt(dist + speed)} miles`, `${fmtInt(speed + hrs)} miles`],
          (k) => `${fmtInt(dist + k * 10)} miles`,
        ),
        explanation: `${speed} × ${hrs} = ${fmtInt(dist)} miles!`,
        wordProblemPrompt: `A cyclist rides ${wD1} miles in ${wH1} hours. At that same speed, how far in ${wH2} hours?`,
        wordProblemAnswer: `${wD2} miles`,
        wordProblemDistractors: uniqueDistractors(
          `${wD2} miles`,
          [`${wD2 - wSpeed} miles`, `${wD2 + wSpeed} miles`, `${wD1 + wH2} miles`],
          (k) => `${wD2 + k * 6} miles`,
        ),
        wordProblemStepHint: `Speed = ${wD1} ÷ ${wH1} = ${wSpeed} mph; ${wSpeed} × ${wH2} = ${wD2} miles.`,
      };
    }

    case 'm-g5-metric-dec': {
      const metersTenths = randInt(rng, 12, 85); // 1.2 m .. 8.5 m
      const mStr = fmtDecimalClean(metersTenths * 10);
      const cmAns = metersTenths * 10;
      const kmHund = randInt(rng, 125, 675); // 1.25 km .. 6.75 km
      const kmStr = fmtDecimalClean(kmHund);
      const mAns = kmHund * 10;
      return {
        ...base,
        sprintPrompt: `Convert ${mStr} meters into centimeters (1 m = 100 cm).`,
        correctAnswer: `${fmtInt(cmAns)} cm`,
        distractors: uniqueDistractors(
          `${fmtInt(cmAns)} cm`,
          [`${fmtInt(metersTenths)} cm`, `${fmtInt(cmAns * 10)} cm`, `${fmtInt(cmAns + 100)} cm`],
          (k) => `${fmtInt(cmAns + k * 50)} cm`,
        ),
        explanation: `${mStr} × 100 = ${fmtInt(cmAns)} cm!`,
        wordProblemPrompt: `A hiking trail is ${kmStr} kilometers long. How many meters is that (1 km = 1,000 m)?`,
        wordProblemAnswer: `${fmtInt(mAns)} m`,
        wordProblemDistractors: uniqueDistractors(
          `${fmtInt(mAns)} m`,
          [`${fmtInt(kmHund)} m`, `${fmtInt(mAns * 10)} m`, `${fmtInt(mAns + 1000)} m`],
          (k) => `${fmtInt(mAns + k * 250)} m`,
        ),
        wordProblemStepHint: `Multiply by 1,000: ${kmStr} × 1,000 = ${fmtInt(mAns)} m.`,
      };
    }

    case 'm-g5-budget-multi': {
      const budget = 2000; // $20.00
      const itemCents = pick(rng, [325, 350, 375, 425, 450, 475]);
      const qty = randInt(rng, 2, 3);
      const spent = itemCents * qty;
      const left = budget - spent;
      const wBudget = 1500; // $15.00
      const tixCents = pick(rng, [425, 450, 475, 525]);
      const snackCents = pick(rng, [250, 300, 325]);
      const wSpent = tixCents * 2 + snackCents;
      const wLeft = wBudget - wSpent;
      return {
        ...base,
        sprintPrompt: `You have $20.00 and buy ${qty} books at ${fmtMoney(itemCents)} each. How much money is left?`,
        correctAnswer: fmtMoney(left),
        distractors: uniqueDistractors(
          fmtMoney(left),
          [fmtMoney(spent), fmtMoney(left + 100), fmtMoney(Math.max(50, left - 100))],
          (k) => fmtMoney(left + k * 50),
        ),
        explanation: `${qty} × ${fmtMoney(itemCents)} = ${fmtMoney(spent)} spent; $20.00 − ${fmtMoney(spent)} = ${fmtMoney(left)} left!`,
        wordProblemPrompt: `${kid} pays $15.00 for 2 movie tickets (${fmtMoney(tixCents)} each) and 1 popcorn (${fmtMoney(snackCents)}). What is the change?`,
        wordProblemAnswer: fmtMoney(wLeft),
        wordProblemDistractors: uniqueDistractors(
          fmtMoney(wLeft),
          [fmtMoney(wLeft + 100), fmtMoney(wBudget - tixCents - snackCents), fmtMoney(Math.max(25, wLeft - 50))],
          (k) => fmtMoney(wLeft + k * 75),
        ),
        wordProblemStepHint: `2 tickets = ${fmtMoney(tixCents * 2)} + ${fmtMoney(snackCents)} = ${fmtMoney(wSpent)}; $15.00 − ${fmtMoney(wSpent)} = ${fmtMoney(wLeft)}.`,
      };
    }

    default:
      return null;
  }
}
