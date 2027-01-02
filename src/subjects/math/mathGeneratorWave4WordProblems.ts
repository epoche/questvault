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

function fmtMoney(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

function fmtClock(totalMin: number): string {
  const norm = ((totalMin % 720) + 720) % 720;
  const h = Math.floor(norm / 60) || 12;
  const m = norm % 60;
  return `${h}:${String(m).padStart(2, '0')}`;
}

function aOrAn(token: string | number): string {
  const s = String(token).trim();
  const lower = s.toLowerCase();
  const numMatch = lower.match(/^(\d+)/);
  if (numMatch) {
    const whole = Number(numMatch[1]);
    const useAn =
      whole === 8 ||
      whole === 11 ||
      whole === 18 ||
      (whole >= 80 && whole <= 89) ||
      (whole >= 800 && whole <= 899);
    return `${useAn ? 'an' : 'a'} ${s}`;
  }
  const useAn = /^[aeiou]/i.test(lower) && !/^(uni|use|euro|one\b)/i.test(lower);
  return `${useAn ? 'an' : 'a'} ${s}`;
}

const NAMES = ['Maya', 'Leo', 'Nora', 'Kai', 'Chloe', 'Eli', 'Hannah', 'Sam'] as const;

type WordProblemPatch = Pick<
  MathSkillItem,
  'wordProblemPrompt' | 'wordProblemAnswer' | 'wordProblemDistractors' | 'wordProblemStepHint'
>;

function buildWave4WordProblemPatch(id: string, rng: () => number): WordProblemPatch | null {
  const name = pick(rng, NAMES);

  switch (id) {
    // ── Tier 1 & 2 Core (mathGenerator.ts) ───────────────────────────────────
    case 'm-t1-unit-compare': {
      const smallDen = pick(rng, [2, 3, 4]);
      const bigDen = smallDen + randInt(rng, 2, 4);
      const ans = `1/${smallDen} of the pie`;
      return {
        wordProblemPrompt: `Would you get more pie from 1/${smallDen} of a pie or 1/${bigDen} of the same pie?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`1/${bigDen} of the pie`, 'They are the exact same size', `1/${smallDen + bigDen} of the pie`],
          (k) => `1/${bigDen + k} of the pie`,
        ),
        wordProblemStepHint: `Fewer equal slices (${smallDen}) means each slice is BIGGER than cutting into ${bigDen} slices!`,
      };
    }

    case 'm-t1-pv-digit': {
      const thousands = randInt(rng, 1, 8);
      const hundreds = randInt(rng, 1, 9);
      const tens = randInt(rng, 1, 9);
      const ones = randInt(rng, 0, 9);
      const targetDigit = hundreds;
      // Ensure targetDigit is unique in number so question is unambiguous
      const th = thousands === targetDigit ? (thousands % 8) + 1 : thousands;
      const te = tens === targetDigit ? (tens % 9) + 1 : tens;
      const on = ones === targetDigit ? (ones + 1) % 10 : ones;
      const numStr = (th * 1000 + targetDigit * 100 + te * 10 + on).toLocaleString('en-US');
      const ans = String(targetDigit * 100);
      return {
        wordProblemPrompt: `${name}'s arcade score is ${numStr} points. What is the value of the digit ${targetDigit}?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [String(targetDigit * 10), String(targetDigit * 1000), String(targetDigit)],
          (k) => String((targetDigit + k) * 100),
        ),
        wordProblemStepHint: `The digit ${targetDigit} sits in the hundreds place, so its value is ${targetDigit} × 100 = ${ans}.`,
      };
    }

    case 'm-t1-pv-expanded': {
      const h = randInt(rng, 2, 8);
      const t = randInt(rng, 1, 9);
      const o = randInt(rng, 1, 9);
      const total = h * 100 + t * 10 + o;
      const ans = `${total} stickers`;
      return {
        wordProblemPrompt: `${name} has ${h} packs of 100 stickers, ${t} strips of 10, and ${o} singles. How many stickers total?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${h * 100 + o * 10 + t} stickers`, `${t * 100 + h * 10 + o} stickers`, `${total + 10} stickers`],
          (k) => `${total + k * 100} stickers`,
        ),
        wordProblemStepHint: `Combine place values: ${h * 100} + ${t * 10} + ${o} = ${total}.`,
      };
    }

    case 'm-t1-round-10': {
      const n = randInt(rng, 112, 888);
      const rounded = Math.round(n / 10) * 10;
      const other = n % 10 >= 5 ? rounded - 10 : rounded + 10;
      const ans = `${rounded} marbles`;
      return {
        wordProblemPrompt: `A jar holds ${n} marbles. About how many marbles is that to the nearest TEN?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${other} marbles`, `${Math.round(n / 100) * 100} marbles`, `${rounded + 20} marbles`],
          (k) => `${rounded + k * 10} marbles`,
        ),
        wordProblemStepHint: `Look at the ones digit (${n % 10}): 5 or more rounds UP, 4 or less rounds DOWN → ${rounded}.`,
      };
    }

    case 'm-t1-round-100': {
      const n = randInt(rng, 215, 885);
      const rounded = Math.round(n / 100) * 100;
      const other = n % 100 >= 50 ? rounded - 100 : rounded + 100;
      const ans = `${rounded} books`;
      return {
        wordProblemPrompt: `A school library added ${n} new books this year. About how many books is that to the nearest HUNDRED?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${other} books`, `${Math.round(n / 10) * 10} books`, `${rounded + 200} books`],
          (k) => `${rounded + k * 100} books`,
        ),
        wordProblemStepHint: `Look at the tens digit (${Math.floor((n % 100) / 10)}): 5 or more rounds up to ${rounded}.`,
      };
    }

    case 'm-t1-time-add': {
      const hr = randInt(rng, 1, 7);
      const startMin = pick(rng, [5, 10, 15, 20, 25]);
      const addMin = pick(rng, [15, 20, 25, 30]);
      const startTotal = hr * 60 + startMin;
      const endTotal = startTotal + addMin;
      const ans = fmtClock(endTotal);
      return {
        wordProblemPrompt: `Muffins go into the oven at ${fmtClock(startTotal)} and bake for ${addMin} minutes. When are they ready?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [fmtClock(endTotal - 10), fmtClock(endTotal + 10), fmtClock(endTotal + 15)],
          (k) => fmtClock(endTotal + k * 5),
        ),
        wordProblemStepHint: `Add ${addMin} minutes to ${startMin} minutes: ${fmtClock(startTotal)} + ${addMin} min = ${ans}.`,
      };
    }

    case 'm-t1-time-cross': {
      const hr = randInt(rng, 2, 7);
      const startMin = pick(rng, [40, 45, 50]);
      const addMin = pick(rng, [25, 30, 35]);
      const startTotal = hr * 60 + startMin;
      const endTotal = startTotal + addMin;
      const ans = fmtClock(endTotal);
      return {
        wordProblemPrompt: `Art club starts at ${fmtClock(startTotal)} and lasts ${addMin} minutes. What time does art club finish?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [fmtClock(endTotal - 10), fmtClock(endTotal + 10), fmtClock(startTotal + addMin - 60)],
          (k) => fmtClock(endTotal + k * 5),
        ),
        wordProblemStepHint: `Bridge to the next hour (${60 - startMin} min), then add the remaining ${addMin - (60 - startMin)} min → ${ans}.`,
      };
    }

    case 'm-t1-time-elapsed': {
      const hr = randInt(rng, 3, 7);
      const startMin = pick(rng, [5, 10, 15]);
      const dur = pick(rng, [25, 35, 40, 45]);
      const startTotal = hr * 60 + startMin;
      const endTotal = startTotal + dur;
      const ans = `${dur} min`;
      return {
        wordProblemPrompt: `${name}'s piano practice began at ${fmtClock(startTotal)} and ended at ${fmtClock(endTotal)}. How long did practice last?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${dur - 10} min`, `${dur + 10} min`, `${dur + 15} min`],
          (k) => `${dur + k * 5} min`,
        ),
        wordProblemStepHint: `Subtract minutes: ${endTotal - startTotal} minutes.`,
      };
    }

    case 'm-t1-time-hr-min': {
      const hr = randInt(rng, 8, 10);
      const startMin = pick(rng, [10, 15, 20, 25]);
      const addH = randInt(rng, 1, 3);
      const addM = pick(rng, [15, 20, 25, 30]);
      const startTotal = hr * 60 + startMin;
      const endTotal = startTotal + addH * 60 + addM;
      const ans = fmtClock(endTotal);
      return {
        wordProblemPrompt: `A train leaves at ${fmtClock(startTotal)} and arrives ${addH} hours ${addM} minutes later. What time does it arrive?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [fmtClock(endTotal - 60), fmtClock(endTotal + 15), fmtClock(endTotal - 10)],
          (k) => fmtClock(endTotal + k * 5),
        ),
        wordProblemStepHint: `Add ${addH} hours first, then add ${addM} minutes → ${ans}.`,
      };
    }

    case 'm-t2-56div7': {
      const friends = randInt(rng, 6, 9);
      const each = randInt(rng, 5, 9);
      const total = friends * each;
      const ans = `${each} marbles`;
      return {
        wordProblemPrompt: `${total} marbles are shared equally among ${friends} friends. How many marbles does each friend get?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${each + 1} marbles`, `${each - 1} marbles`, `${friends} marbles`],
          (k) => `${each + k + 1} marbles`,
        ),
        wordProblemStepHint: `Divide total by friends: ${total} ÷ ${friends} = ${each} marbles.`,
      };
    }

    case 'm-t2-48div6': {
      const perBox = randInt(rng, 5, 8);
      const boxes = randInt(rng, 5, 9);
      const total = perBox * boxes;
      const ans = `${boxes} boxes`;
      return {
        wordProblemPrompt: `A baker packs ${total} cupcakes into boxes of ${perBox}. How many boxes does she fill?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${boxes + 1} boxes`, `${boxes - 1} boxes`, `${perBox} boxes`],
          (k) => `${boxes + k + 1} boxes`,
        ),
        wordProblemStepHint: `Divide ${total} ÷ ${perBox} = ${boxes} boxes.`,
      };
    }

    case 'm-t2-mult-tens': {
      const perPack = pick(rng, [20, 30, 40, 50, 60]);
      const packs = randInt(rng, 4, 9);
      const total = perPack * packs;
      const ans = `${total} stickers`;
      return {
        wordProblemPrompt: `Each pack has ${perPack} stickers. If ${name} buys ${packs} packs, how many stickers is that in all?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${total - perPack} stickers`, `${total + perPack} stickers`, `${total / 10} stickers`],
          (k) => `${total + k * 20} stickers`,
        ),
        wordProblemStepHint: `Multiply ${perPack / 10} × ${packs} = ${(perPack / 10) * packs}, then attach one zero → ${total}.`,
      };
    }

    case 'm-t2-remainder': {
      const perBag = randInt(rng, 4, 7);
      const bags = randInt(rng, 4, 8);
      const rem = randInt(rng, 1, perBag - 1);
      const total = perBag * bags + rem;
      const ans = `${rem} apples`;
      return {
        wordProblemPrompt: `${total} apples are packed ${perBag} to a bag. How many apples are LEFT OVER after filling full bags?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${bags} apples`, `${rem + 1} apples`, `${perBag - rem} apples`],
          (k) => `${rem + k + 1} apples`,
        ),
        wordProblemStepHint: `${perBag} × ${bags} = ${perBag * bags}, leaving ${total} − ${perBag * bags} = ${rem} left over.`,
      };
    }

    case 'm-t2-half-equiv': {
      const squares = pick(rng, [6, 8, 10, 12, 14, 16]);
      const half = squares / 2;
      const ans = `${half} squares`;
      return {
        wordProblemPrompt: `A chocolate bar has ${squares} equal squares. ${name} eats 1/2 of the bar. How many squares did ${name} eat?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${half - 1} squares`, `${half + 1} squares`, `${squares - 2} squares`],
          (k) => `${half + k + 1} squares`,
        ),
        wordProblemStepHint: `1/2 of ${squares} is ${squares} ÷ 2 = ${half} squares.`,
      };
    }

    case 'm-t2-scale-frac': {
      const baseDen = pick(rng, [3, 4, 5]);
      const baseNum = randInt(rng, 1, baseDen - 1);
      const mult = pick(rng, [2, 3]);
      const targetDen = baseDen * mult;
      const targetNum = baseNum * mult;
      const ans = `${targetNum} scoops (${targetNum}/${targetDen})`;
      return {
        wordProblemPrompt: `A recipe calls for ${baseNum}/${baseDen} cup of milk. You only have a 1/${targetDen}-cup scoop. How many scoops do you need?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [
            `${targetNum + 1} scoops (${targetNum + 1}/${targetDen})`,
            `${Math.max(1, targetNum - 1)} scoops (${Math.max(1, targetNum - 1)}/${targetDen})`,
            `${baseNum} scoops (${baseNum}/${targetDen})`,
          ],
          (k) => `${targetNum + k + 1} scoops`,
        ),
        wordProblemStepHint: `Scale top and bottom by ${mult}: ${baseNum}/${baseDen} = ${targetNum}/${targetDen}, so ${targetNum} scoops!`,
      };
    }

    case 'm-t2-benchmark-half': {
      const highPair = pick(rng, [
        [5, 6],
        [3, 4],
        [5, 8],
        [4, 5],
      ] as const);
      const lowPair = pick(rng, [
        [3, 8],
        [2, 5],
        [1, 3],
        [2, 6],
      ] as const);
      const ans = `${name} (${highPair[0]}/${highPair[1]} mi)`;
      return {
        wordProblemPrompt: `${name} biked ${highPair[0]}/${highPair[1]} mile and Ava biked ${lowPair[0]}/${lowPair[1]} mile. Who biked farther?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`Ava (${lowPair[0]}/${lowPair[1]} mi)`, 'They biked the same distance', 'Both biked more than 1 mile'],
          (k) => `Ava (+${k} mi)`,
        ),
        wordProblemStepHint: `Compare to 1/2: ${highPair[0]}/${highPair[1]} > 1/2, while ${lowPair[0]}/${lowPair[1]} < 1/2!`,
      };
    }

    case 'm-t2-simplify': {
      const base = pick(rng, [
        [1, 3],
        [1, 4],
        [2, 3],
        [3, 4],
        [2, 5],
      ] as const);
      const k = pick(rng, [2, 3, 4]);
      const part = base[0] * k;
      const whole = base[1] * k;
      const ans = `${base[0]}/${base[1]}`;
      return {
        wordProblemPrompt: `Out of ${whole} puppies at the park, ${part} are spotted. Which simplest fraction of the puppies are spotted?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${part}/${whole}`, `${base[0]}/${base[1] + 1}`, `${base[1] - base[0]}/${base[1]}`],
          (j) => `${base[0] + j}/${base[1] + j + 1}`,
        ),
        wordProblemStepHint: `Divide top and bottom of ${part}/${whole} by ${k} → ${ans}.`,
      };
    }

    case 'm-t2-missing-area': {
      const len = randInt(rng, 6, 12);
      const wid = randInt(rng, 3, 9);
      const area = len * wid;
      const ans = `${wid} ft`;
      return {
        wordProblemPrompt: `A rectangular rug covers ${area} sq ft and is ${len} ft long. How wide is the rug?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${wid + 2} ft`, `${Math.max(1, wid - 1)} ft`, `${area - len} ft`],
          (k) => `${wid + k + 2} ft`,
        ),
        wordProblemStepHint: `Width = Area ÷ Length = ${area} ÷ ${len} = ${wid} ft.`,
      };
    }

    case 'm-t2-missing-perim': {
      const side = randInt(rng, 5, 14);
      const perim = side * 4;
      const ans = `${side} in`;
      return {
        wordProblemPrompt: `A square picture frame has a total perimeter of ${perim} in. How long is ONE side?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${side * 2} in`, `${side - 2} in`, `${side + 2} in`],
          (k) => `${side + k + 2} in`,
        ),
        wordProblemStepHint: `A square has 4 equal sides: ${perim} ÷ 4 = ${side} in.`,
      };
    }

    case 'm-t2-compare-ap': {
      const w = randInt(rng, 5, 11);
      const h = randInt(rng, 3, 8);
      const area = w * h;
      const perim = 2 * (w + h);
      const ans = `${area} sq in`;
      return {
        wordProblemPrompt: `A classroom poster is ${w} in wide and ${h} in tall. What is its AREA?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${perim} sq in`, `${w + h} sq in`, `${area + w} sq in`],
          (k) => `${area + k * 4} sq in`,
        ),
        wordProblemStepHint: `Area = length × width = ${w} × ${h} = ${area} sq in (perimeter would be ${perim} in).`,
      };
    }

    case 'm-t2-rect-perim-big': {
      const l = randInt(rng, 12, 24);
      const w = randInt(rng, 7, 14);
      const p = 2 * (l + w);
      const ans = `${p} m`;
      return {
        wordProblemPrompt: `A soccer practice zone is ${l} m long and ${w} m wide. How far is 1 full lap around the edge?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${l + w} m`, `${l * w} m`, `${p + 4} m`],
          (k) => `${p + k * 2} m`,
        ),
        wordProblemStepHint: `Perimeter = 2 × (${l} + ${w}) = 2 × ${l + w} = ${p} m.`,
      };
    }

    case 'm-t2-money-coins': {
      const quarters = randInt(rng, 2, 6);
      const dimes = randInt(rng, 1, 5);
      const totalCents = quarters * 25 + dimes * 10;
      const ans = fmtMoney(totalCents);
      return {
        wordProblemPrompt: `${name} has ${quarters} quarters and ${dimes} dimes in a pouch. How much money is that?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [fmtMoney(totalCents - 15), fmtMoney(totalCents + 25), fmtMoney(totalCents - 10)],
          (k) => fmtMoney(totalCents + k * 10),
        ),
        wordProblemStepHint: `${quarters} × 25¢ = ${quarters * 25}¢, plus ${dimes} × 10¢ = ${dimes * 10}¢ → ${ans}.`,
      };
    }

    case 'm-t2-money-total': {
      const c1 = randInt(rng, 3, 7) * 100 + pick(rng, [25, 50, 75]);
      const c2 = randInt(rng, 2, 5) * 100 + pick(rng, [25, 50, 75]);
      const total = c1 + c2;
      const ans = fmtMoney(total);
      return {
        wordProblemPrompt: `${name} buys a sketchbook for ${fmtMoney(c1)} and markers for ${fmtMoney(c2)}. How much is the total?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [fmtMoney(total - 100), fmtMoney(total + 50), fmtMoney(total - 25)],
          (k) => fmtMoney(total + k * 25),
        ),
        wordProblemStepHint: `Add dollars and cents carefully: ${fmtMoney(c1)} + ${fmtMoney(c2)} = ${ans}.`,
      };
    }

    case 'm-t2-money-change': {
      const priceCents = randInt(rng, 3, 7) * 100 + pick(rng, [25, 50, 75]);
      const paid = 1000;
      const change = paid - priceCents;
      const ans = fmtMoney(change);
      return {
        wordProblemPrompt: `A boba tea costs ${fmtMoney(priceCents)}. You hand the cashier a $10 bill. What is your change?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [fmtMoney(change + 100), fmtMoney(change - 25), fmtMoney(change + 25)],
          (k) => fmtMoney(change + k * 50),
        ),
        wordProblemStepHint: `Subtract from $10.00: $10.00 − ${fmtMoney(priceCents)} = ${ans}.`,
      };
    }

    case 'm-t2-money-multi': {
      const count = randInt(rng, 3, 5);
      const eachCents = pick(rng, [150, 200, 250]);
      const bill = eachCents * count < 1000 ? 1000 : 2000;
      const change = bill - eachCents * count;
      const ans = fmtMoney(change);
      return {
        wordProblemPrompt: `${name} buys ${count} mochi treats at ${fmtMoney(eachCents)} each and pays with $${bill / 100}. How much change is left?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [fmtMoney(eachCents * count), fmtMoney(change + 100), fmtMoney(Math.max(50, change - 100))],
          (k) => fmtMoney(change + k * 50),
        ),
        wordProblemStepHint: `First find total cost (${count} × ${fmtMoney(eachCents)} = ${fmtMoney(eachCents * count)}), then subtract from $${bill / 100} → ${ans}.`,
      };
    }

    case 'm-t2-angle-type': {
      const variant = pick(rng, [
        {
          prompt: 'The square corner of a hardcover notebook forms a crisp L-shape. What kind of angle is it?',
          ans: 'Right angle (90°)',
          hint: 'A square L-corner always measures exactly 90° (a right angle).',
        },
        {
          prompt: 'A crocodile opens its jaws wider than a square L-corner, to about 130°. What kind of angle is that?',
          ans: 'Obtuse angle (>90°)',
          hint: 'Angles between 90° and 180° are obtuse angles.',
        },
        {
          prompt: 'The sharp tip of a freshly sharpened pencil measures about 30°. What kind of angle is that?',
          ans: 'Acute angle (<90°)',
          hint: 'Angles smaller than 90° are acute angles.',
        },
      ]);
      return {
        wordProblemPrompt: variant.prompt,
        wordProblemAnswer: variant.ans,
        wordProblemDistractors: uniqueDistractors(
          variant.ans,
          ['Right angle (90°)', 'Acute angle (<90°)', 'Obtuse angle (>90°)', 'Straight angle (180°)'],
          (k) => `${k * 30}° angle`,
        ),
        wordProblemStepHint: variant.hint,
      };
    }

    case 'm-t2-line-rel': {
      const isParallel = rng() < 0.5;
      const ans = isParallel ? 'Parallel lines' : 'Perpendicular lines';
      return {
        wordProblemPrompt: isParallel
          ? 'Two straight train rails stay the exact same distance apart forever without ever crossing. They are:'
          : 'Main Street crosses Oak Avenue to form four exact 90° square corners. These streets are:',
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          ['Parallel lines', 'Perpendicular lines', 'Curved rays', 'Acute segments'],
          (k) => `Line set ${k}`,
        ),
        wordProblemStepHint: isParallel
          ? 'Parallel lines stay equidistant and never intersect.'
          : 'Perpendicular lines intersect at exact 90° right angles.',
      };
    }

    case 'm-t2-angle-degree-class': {
      const kind = pick(rng, ['Acute', 'Obtuse', 'Right'] as const);
      const deg =
        kind === 'Acute'
          ? randInt(rng, 20, 75)
          : kind === 'Obtuse'
            ? randInt(rng, 105, 165)
            : 90;
      return {
        wordProblemPrompt: `A folding hand fan opens to ${deg}°. How is this angle classified?`,
        wordProblemAnswer: kind,
        wordProblemDistractors: uniqueDistractors(
          kind,
          ['Acute', 'Right', 'Obtuse', 'Straight'],
          (k) => `Type ${k}`,
        ),
        wordProblemStepHint: `Compare ${deg}° to 90°: <90° is Acute, =90° is Right, 90°–180° is Obtuse.`,
      };
    }

    case 'm-t2-shape-angles': {
      const spec = pick(rng, [
        {
          prompt: 'Which quadrilateral ALWAYS has 4 right angles AND 4 equal-length sides?',
          ans: 'Square',
          hint: 'Only a square guarantees both 4 equal sides and 4 right angles.',
        },
        {
          prompt: 'Which quadrilateral ALWAYS has 4 equal-length sides, even when its angles are NOT 90°?',
          ans: 'Rhombus',
          hint: 'A rhombus has 4 equal sides, while its angles can tilt acute and obtuse.',
        },
        {
          prompt: 'Which quadrilateral has 4 right angles and opposite sides equal, even if adjacent sides differ?',
          ans: 'Rectangle',
          hint: 'A rectangle always has 4 right angles and equal opposite sides.',
        },
      ]);
      return {
        wordProblemPrompt: spec.prompt,
        wordProblemAnswer: spec.ans,
        wordProblemDistractors: uniqueDistractors(
          spec.ans,
          ['Square', 'Rhombus', 'Rectangle', 'Trapezoid'],
          (k) => `Polygon ${k}`,
        ),
        wordProblemStepHint: spec.hint,
      };
    }

    // ── Tier 3 Core (mathGenerator.ts) ───────────────────────────────────────
    case 'm-t3-factors-24': {
      const total = pick(rng, [24, 30, 36, 40, 48]);
      const validFactors = [3, 4, 5, 6, 8, 9, 10, 12].filter((f) => total % f === 0);
      const nonFactors = [5, 7, 9, 11, 13].filter((f) => total % f !== 0);
      const ansNum = pick(rng, validFactors);
      const ans = `${ansNum} chairs per row`;
      return {
        wordProblemPrompt: `You arrange ${total} chairs into equal rows. Which row size will leave ZERO extra chairs?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          nonFactors.slice(0, 3).map((n) => `${n} chairs per row`),
          (k) => `${total + k} chairs per row`,
        ),
        wordProblemStepHint: `${ansNum} divides ${total} evenly (${total} ÷ ${ansNum} = ${total / ansNum} rows, remainder 0).`,
      };
    }

    case 'm-t3-multiples': {
      const pack = pick(rng, [6, 7, 8, 9]);
      const mult = randInt(rng, 4, 8);
      const ansVal = pack * mult;
      const ans = `${ansVal} buns`;
      return {
        wordProblemPrompt: `Bakery buns come in packs of ${pack}. Which total can you buy using ONLY whole packs?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${ansVal + 2} buns`, `${ansVal - 1} buns`, `${ansVal + 3} buns`],
          (k) => `${ansVal + k * pack + 1} buns`,
        ),
        wordProblemStepHint: `${ansVal} is a multiple of ${pack} (${pack} × ${mult} = ${ansVal}).`,
      };
    }

    case 'm-t3-prime-comp': {
      const primes = [11, 13, 17, 19, 23, 29, 31];
      const comps = [21, 27, 33, 39, 45, 49, 51];
      const targetComp = pick(rng, comps);
      const pChoices = primes.filter((p) => Math.abs(p - targetComp) <= 20).slice(0, 3);
      const ans = String(targetComp);
      return {
        wordProblemPrompt: `${name} is sorting locker numbers. Which number is COMPOSITE (has more than 2 factors)?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          pChoices.map(String),
          (k) => String(primes[k % primes.length]),
        ),
        wordProblemStepHint: `${targetComp} can be divided evenly by a number other than 1 and itself, so it is composite.`,
      };
    }

    case 'm-t3-times-as-many': {
      const base = randInt(rng, 5, 11);
      const times = randInt(rng, 3, 6);
      const total = base * times;
      const ans = `${total} books`;
      const reader = pick(rng, NAMES.filter((n) => n !== 'Eli'));
      return {
        wordProblemPrompt: `Eli read ${base} books this term. ${reader} read ${times} times as many books as Eli. How many books did ${reader} read?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${base + times} books`, `${total - base} books`, `${total + base} books`],
          (k) => `${total + k * 3} books`,
        ),
        wordProblemStepHint: `"${times} times as many" means multiply: ${base} × ${times} = ${total} books.`,
      };
    }

    case 'm-t3-add-like': {
      const den = pick(rng, [6, 8, 10, 12]);
      const a = randInt(rng, 1, Math.floor(den / 2) - 1);
      const b = randInt(rng, 1, den - a - 1);
      const sum = a + b;
      const ans = `${sum}/${den} mile`;
      const seenVals = new Set<number>([Math.round((sum / den) * 10000)]);
      const fracCands: string[] = [];
      const tryAdd = (num: number, d: number) => {
        if (num <= 0 || d <= 0) return;
        const key = Math.round((num / d) * 10000);
        if (seenVals.has(key)) return;
        seenVals.add(key);
        fracCands.push(`${num}/${d} mile`);
      };
      tryAdd(sum, den * 2);
      tryAdd(Math.abs(a - b) || 1, den);
      tryAdd(sum + 1, den);
      tryAdd(sum - 1, den);
      tryAdd(sum + 2, den);
      for (let extra = 1; fracCands.length < 3 && extra < 20; extra += 1) {
        tryAdd(sum + extra, den);
      }
      return {
        wordProblemPrompt: `${name} walked ${a}/${den} mile to the park and ${b}/${den} mile to the library. How far in all?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: [fracCands[0], fracCands[1], fracCands[2]],
        wordProblemStepHint: `Keep the denominator ${den} and add numerators: ${a} + ${b} = ${sum} → ${ans}.`,
      };
    }

    case 'm-t3-sub-like': {
      const den = pick(rng, [6, 8, 10, 12]);
      const start = randInt(rng, Math.ceil(den / 2) + 1, den - 1);
      const poured = randInt(rng, 1, start - 1);
      const left = start - poured;
      const ans = `${left}/${den} liter`;
      const seenVals = new Set<number>([Math.round((left / den) * 10000)]);
      const fracCands: string[] = [];
      const tryAdd = (num: number, d: number) => {
        if (num <= 0 || d <= 0) return;
        const key = Math.round((num / d) * 10000);
        if (seenVals.has(key)) return;
        seenVals.add(key);
        fracCands.push(`${num}/${d} liter`);
      };
      tryAdd(start + poured, den);
      tryAdd(left + 1, den);
      tryAdd(Math.max(1, left - 1), den);
      tryAdd(left + 2, den);
      for (let extra = 1; fracCands.length < 3 && extra < 20; extra += 1) {
        tryAdd(left + extra, den);
      }
      return {
        wordProblemPrompt: `A pitcher held ${start}/${den} liter of lemonade. We poured out ${poured}/${den} liter. How much is left?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: [fracCands[0], fracCands[1], fracCands[2]],
        wordProblemStepHint: `Subtract numerators with like denominator ${den}: ${start} − ${poured} = ${left} → ${ans}.`,
      };
    }

    case 'm-t3-mixed-add': {
      const den = pick(rng, [4, 5, 6]);
      const a = randInt(rng, Math.ceil(den / 2), den - 1);
      const b = randInt(rng, den - a + 1, den - 1);
      const sum = a + b;
      const whole = Math.floor(sum / den);
      const rem = sum % den;
      const ans = `${whole} ${rem}/${den} bottles`;
      return {
        wordProblemPrompt: `${name} drank ${a}/${den} bottle of water before practice and ${b}/${den} bottle after practice. How many bottles total?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${sum}/${den * 2} bottles`, `${whole} ${(rem + 1) % den || 1}/${den} bottles`, `${whole + 1} ${rem}/${den} bottles`],
          (k) => `${whole + k} 1/${den} bottles`,
        ),
        wordProblemStepHint: `${a}/${den} + ${b}/${den} = ${sum}/${den} = ${whole} ${rem}/${den} bottles.`,
      };
    }

    case 'm-t3-mult-frac': {
      const den = pick(rng, [3, 4, 5]);
      const num = randInt(rng, 1, den - 1);
      const batches = den;
      const wholeCups = num;
      const ans = `${wholeCups} cups (${num * batches}/${den})`;
      return {
        wordProblemPrompt: `Each berry smoothie needs ${num}/${den} cup of fruit. How many cups are needed for ${batches} smoothies?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [
            `${wholeCups + 1} cups (${(wholeCups + 1) * den}/${den})`,
            `${num}/${den * batches} cup`,
            `${batches} cups`,
          ],
          (k) => `${wholeCups + k + 1} cups`,
        ),
        wordProblemStepHint: `${batches} × ${num}/${den} = ${num * batches}/${den} = ${wholeCups} whole cups!`,
      };
    }

    case 'm-t3-wp-tickets': {
      const price = randInt(rng, 6, 11);
      const qty = randInt(rng, 2, 4);
      const cost = price * qty;
      const paid = cost < 30 ? 30 : cost < 40 ? 40 : 50;
      const change = paid - cost;
      const ans = `$${change}`;
      return {
        wordProblemPrompt: `Zoo tickets cost $${price} for kids. Dad buys ${qty} kid tickets and pays with $${paid}. How much change does he get?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`$${cost}`, `$${change + price}`, `$${Math.max(1, change - 2)}`],
          (k) => `$${change + k * 2}`,
        ),
        wordProblemStepHint: `Step 1: ${qty} × $${price} = $${cost}. Step 2: $${paid} − $${cost} = $${change}.`,
      };
    }

    case 'm-t3-wp-packs': {
      const crates = randInt(rng, 4, 8);
      const perCrate = randInt(rng, 6, 9);
      const extra = randInt(rng, 4, 12);
      const total = crates * perCrate + extra;
      const ans = `${total} books`;
      return {
        wordProblemPrompt: `A library gets ${crates} crates with ${perCrate} books each, plus ${extra} books on a cart. How many books in all?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${crates * perCrate} books`, `${crates * perCrate - extra} books`, `${total + perCrate} books`],
          (k) => `${total + k * 3} books`,
        ),
        wordProblemStepHint: `Multiply ${crates} × ${perCrate} = ${crates * perCrate}, then add ${extra} → ${total} books.`,
      };
    }

    case 'm-t3-wp-split': {
      const teamSize = randInt(rng, 4, 7);
      const teams = randInt(rng, 5, 8);
      const total = teamSize * teams;
      const c1 = Math.floor(total / 2) + randInt(rng, 1, 3);
      const c2 = total - c1;
      const ans = `${teams} teams`;
      return {
        wordProblemPrompt: `Two classes have ${c1} and ${c2} students. They combine and form equal teams of ${teamSize} for field day. How many teams?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${teams + 1} teams`, `${teams - 1} teams`, `${total} teams`],
          (k) => `${teams + k + 1} teams`,
        ),
        wordProblemStepHint: `Step 1: ${c1} + ${c2} = ${total} students. Step 2: ${total} ÷ ${teamSize} = ${teams} teams.`,
      };
    }

    case 'm-t3-wp-remainder-up': {
      const cap = randInt(rng, 5, 8);
      const full = randInt(rng, 3, 7);
      const rem = randInt(rng, 1, cap - 1);
      const total = cap * full + rem;
      const boxes = full + 1;
      const ans = `${boxes} boxes`;
      return {
        wordProblemPrompt: `${total} muffins are packed into boxes that hold ${cap} muffins each. How many boxes are needed so EVERY muffin fits?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${full} boxes`, `${boxes + 1} boxes`, `${rem} boxes`],
          (k) => `${boxes + k + 1} boxes`,
        ),
        wordProblemStepHint: `${total} ÷ ${cap} = ${full} R${rem}. You need 1 extra box for the ${rem} leftover muffins → ${boxes} boxes!`,
      };
    }

    case 'm-t3-round-1000': {
      const n = randInt(rng, 2150, 9450);
      const rounded = Math.round(n / 1000) * 1000;
      const other = n % 1000 >= 500 ? rounded - 1000 : rounded + 1000;
      const ans = `${rounded.toLocaleString('en-US')} fans`;
      return {
        wordProblemPrompt: `A stadium seats ${n.toLocaleString('en-US')} fans. About how many fans is that to the nearest THOUSAND?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${other.toLocaleString('en-US')} fans`, `${(Math.round(n / 100) * 100).toLocaleString('en-US')} fans`, `${(rounded + 2000).toLocaleString('en-US')} fans`],
          (k) => `${(rounded + k * 1000).toLocaleString('en-US')} fans`,
        ),
        wordProblemStepHint: `Check the hundreds digit (${Math.floor((n % 1000) / 100)}): 5 or more rounds up → ${rounded.toLocaleString('en-US')}.`,
      };
    }

    case 'm-t3-pv-10x': {
      const d = randInt(rng, 2, 8);
      const shift = pick(rng, [10, 100] as const);
      const num = shift === 10 ? d * 1000 + d * 100 + 40 : d * 1000 + 200 + d * 10 + 5;
      const placeDesc = shift === 10 ? 'hundreds' : 'tens';
      const ans = `${shift} times`;
      return {
        wordProblemPrompt: `In the number ${num.toLocaleString('en-US')}, the ${d} in the thousands place is how many times the ${d} in the ${placeDesc} place?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [shift === 10 ? '100 times' : '10 times', '1,000 times', '2 times'],
          (k) => `${k * 5} times`,
        ),
        wordProblemStepHint: `Each place-value step left multiplies by 10 (${shift === 10 ? '1 step = 10×' : '2 steps = 10 × 10 = 100×'}).`,
      };
    }

    case 'm-t3-est-sum': {
      const a = randInt(rng, 3, 7) * 100 + pick(rng, [85, 92, 12, 18]);
      const b = randInt(rng, 2, 6) * 100 + pick(rng, [88, 94, 14, 19]);
      const ra = Math.round(a / 100) * 100;
      const rb = Math.round(b / 100) * 100;
      const est = ra + rb;
      const ans = `${est.toLocaleString('en-US')} cans`;
      return {
        wordProblemPrompt: `A school collected ${a} cans Monday and ${b} cans Tuesday. Round each to the nearest hundred to estimate the total.`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${(est - 100).toLocaleString('en-US')} cans`, `${(est + 100).toLocaleString('en-US')} cans`, `${(est + 200).toLocaleString('en-US')} cans`],
          (k) => `${(est + k * 100).toLocaleString('en-US')} cans`,
        ),
        wordProblemStepHint: `${a} ≈ ${ra} and ${b} ≈ ${rb}, so ${ra} + ${rb} = ${est.toLocaleString('en-US')} cans.`,
      };
    }

    case 'm-t3-big-compare': {
      const base = randInt(rng, 3, 7) * 10000 + randInt(rng, 1, 8) * 1000;
      const big = base + randInt(rng, 6, 9) * 100 + randInt(rng, 10, 89);
      const small = base + randInt(rng, 1, 4) * 100 + randInt(rng, 10, 89);
      const ans = `City A (${big.toLocaleString('en-US')})`;
      return {
        wordProblemPrompt: `City A has ${big.toLocaleString('en-US')} people and City B has ${small.toLocaleString('en-US')} people. Which city has MORE people?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`City B (${small.toLocaleString('en-US')})`, 'They have the exact same population', 'City B by 1,000 people'],
          (k) => `City B (+${k}00)`,
        ),
        wordProblemStepHint: `Compare from left to right: both start with ${Math.floor(base / 1000)} thousand, and the hundreds digit of City A is larger!`,
      };
    }

    case 'm-t3-unit-ft-in': {
      const ft = randInt(rng, 3, 9);
      const inches = ft * 12;
      const ans = `${inches} in`;
      return {
        wordProblemPrompt: `A jump rope is ${ft} feet long. How many inches long is the jump rope?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${ft * 10} in`, `${inches + 12} in`, `${inches - 12} in`],
          (k) => `${inches + k * 6} in`,
        ),
        wordProblemStepHint: `1 foot = 12 inches, so ${ft} × 12 = ${inches} inches.`,
      };
    }

    case 'm-t3-unit-m-cm': {
      const m = randInt(rng, 3, 12);
      const cm = m * 100;
      const ans = `${cm.toLocaleString('en-US')} cm`;
      return {
        wordProblemPrompt: `A classroom banner is ${m} meters long. How many centimeters is that?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${m * 10} cm`, `${(m * 1000).toLocaleString('en-US')} cm`, `${(cm + 100).toLocaleString('en-US')} cm`],
          (k) => `${(cm + k * 50).toLocaleString('en-US')} cm`,
        ),
        wordProblemStepHint: `1 meter = 100 cm, so ${m} × 100 = ${cm} cm.`,
      };
    }

    case 'm-t3-unit-lb-oz': {
      const lb = randInt(rng, 2, 6);
      const oz = lb * 16;
      const ans = `${oz} oz`;
      return {
        wordProblemPrompt: `A bag of baking flour weighs ${lb} pounds. How many ounces does it weigh?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${lb * 12} oz`, `${oz + 16} oz`, `${lb * 10} oz`],
          (k) => `${oz + k * 4} oz`,
        ),
        wordProblemStepHint: `1 pound = 16 ounces, so ${lb} × 16 = ${oz} oz.`,
      };
    }

    case 'm-t3-unit-hr-min': {
      const hr = randInt(rng, 3, 7);
      const mins = hr * 60;
      const ans = `${mins} min`;
      return {
        wordProblemPrompt: `A scenic road trip lasted ${hr} hours. How many minutes did the trip take?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${hr * 100} min`, `${mins - 60} min`, `${mins + 60} min`],
          (k) => `${mins + k * 30} min`,
        ),
        wordProblemStepHint: `1 hour = 60 minutes, so ${hr} × 60 = ${mins} minutes.`,
      };
    }

    // ── Tier 4 Core (mathGenerator.ts) ───────────────────────────────────────
    case 'm-t4-24x6': {
      const rows = randInt(rng, 4, 8);
      const seats = randInt(rng, 22, 46);
      const total = rows * seats;
      const ans = `${total} seats`;
      return {
        wordProblemPrompt: `A theater has ${rows} rows with ${seats} seats in each row. How many seats in all?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${total - rows} seats`, `${total + seats} seats`, `${total - 10} seats`],
          (k) => `${total + k * 6} seats`,
        ),
        wordProblemStepHint: `Break apart ${seats} into tens and ones: ${rows} × ${seats} = ${total} seats.`,
      };
    }

    case 'm-t4-35x8': {
      const kits = randInt(rng, 5, 9);
      const gears = randInt(rng, 32, 58);
      const total = kits * gears;
      const ans = `${total} gears`;
      return {
        wordProblemPrompt: `Each robotics kit contains ${gears} gears. How many gears are inside ${kits} kits?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${total - gears} gears`, `${total + gears} gears`, `${total + 10} gears`],
          (k) => `${total + k * 8} gears`,
        ),
        wordProblemStepHint: `Use partial products: ${kits} × ${Math.floor(gears / 10) * 10} + ${kits} × ${gears % 10} = ${total}.`,
      };
    }

    case 'm-t4-14x12': {
      const tables = randInt(rng, 12, 18);
      const perTable = randInt(rng, 11, 16);
      const total = tables * perTable;
      const ans = `${total} cupcakes`;
      return {
        wordProblemPrompt: `There are ${tables} party tables with ${perTable} cupcakes on each table. How many cupcakes total?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${total - tables} cupcakes`, `${total + perTable} cupcakes`, `${total - 10} cupcakes`],
          (k) => `${total + k * 12} cupcakes`,
        ),
        wordProblemStepHint: `Area model: ${tables} × 10 + ${tables} × ${perTable - 10} = ${total} cupcakes.`,
      };
    }

    case 'm-t4-long-div': {
      const albums = randInt(rng, 3, 6);
      const perAlbum = randInt(rng, 24, 68);
      const total = albums * perAlbum;
      const ans = `${perAlbum} stickers`;
      return {
        wordProblemPrompt: `${total} stickers are shared equally across ${albums} albums. How many stickers go in each album?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${perAlbum + 2} stickers`, `${perAlbum - 2} stickers`, `${perAlbum + 10} stickers`],
          (k) => `${perAlbum + k * 3} stickers`,
        ),
        wordProblemStepHint: `Divide ${total} ÷ ${albums} = ${perAlbum} stickers per album.`,
      };
    }

    case 'm-t4-tenths-dec': {
      const hundredths = randInt(rng, 12, 89);
      const decStr = (hundredths / 100).toFixed(2);
      const ans = `${decStr} m`;
      return {
        wordProblemPrompt: `A caterpillar crawled ${hundredths}/100 of a meter. Write that distance as a decimal.`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`0.0${hundredths} m`, `${(hundredths / 10).toFixed(1)} m`, `${((100 - hundredths) / 100).toFixed(2)} m`],
          (k) => `0.${Math.min(99, hundredths + k)} m`,
        ),
        wordProblemStepHint: `${hundredths} hundredths puts the last digit in the hundredths place → ${decStr} m.`,
      };
    }

    case 'm-t4-add-10-100': {
      const tenths = randInt(rng, 2, 7);
      const hund = randInt(rng, 11, 28);
      const sum = tenths * 10 + hund;
      const ans = `$${(sum / 100).toFixed(2)} (${sum}/100)`;
      return {
        wordProblemPrompt: `${name} saved ${tenths}/10 of a dollar and found ${hund}/100 of a dollar. How much money altogether?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [
            `$${((tenths + hund) / 100).toFixed(2)} (${tenths + hund}/100)`,
            `$${((sum + 10) / 100).toFixed(2)} (${sum + 10}/100)`,
            `$${((sum - 10) / 100).toFixed(2)} (${sum - 10}/100)`,
          ],
          (k) => `$${((sum + k * 5) / 100).toFixed(2)}`,
        ),
        wordProblemStepHint: `Rewrite ${tenths}/10 as ${tenths * 10}/100, then add ${hund}/100 = ${sum}/100 = $${(sum / 100).toFixed(2)}.`,
      };
    }

    case 'm-t4-compare-dec': {
      const tenths = randInt(rng, 4, 8);
      const smallerHund = tenths * 10 - randInt(rng, 1, 4);
      const aStr = `0.${tenths}`;
      const bStr = `0.${smallerHund}`;
      const ans = `Frog A (${aStr} m)`;
      return {
        wordProblemPrompt: `Frog A jumped ${aStr} m and Frog B jumped ${bStr} m. Which frog jumped farther?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`Frog B (${bStr} m)`, 'Both jumped the exact same distance', 'Frog B by 0.1 m'],
          (k) => `Frog B (+0.${k} m)`,
        ),
        wordProblemStepHint: `Write ${aStr} as 0.${tenths}0: since 0.${tenths}0 > ${bStr}, Frog A jumped farther!`,
      };
    }

    case 'm-t4-frac-of-set': {
      const den = pick(rng, [4, 5, 6]);
      const num = randInt(rng, 2, den - 1);
      const unitVal = randInt(rng, 3, 7);
      const total = den * unitVal;
      const ansVal = num * unitVal;
      const ans = `${ansVal} kids`;
      return {
        wordProblemPrompt: `There are ${total} kids in art club. ${num}/${den} of them chose watercolor paint. How many kids chose watercolor?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${total - ansVal} kids`, `${unitVal} kids`, `${ansVal + unitVal} kids`],
          (k) => `${ansVal + k * 2} kids`,
        ),
        wordProblemStepHint: `1/${den} of ${total} is ${unitVal}, so ${num}/${den} is ${num} × ${unitVal} = ${ansVal} kids.`,
      };
    }

    case 'm-t4-ang-90': {
      const part = randInt(rng, 15, 70);
      const miss = 90 - part;
      const ans = `${miss}°`;
      return {
        wordProblemPrompt: `A right-angle corner (90°) is split into ${aOrAn(`${part}°`)} angle and a second angle. What is the second angle?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${180 - part}°`, `${miss + 10}°`, `${Math.max(5, miss - 10)}°`],
          (k) => `${miss + k * 5}°`,
        ),
        wordProblemStepHint: `Complementary angles add to 90°: 90° − ${part}° = ${miss}°.`,
      };
    }

    case 'm-t4-ang-180': {
      const part = randInt(rng, 25, 80);
      const miss = 180 - part;
      const ans = `${miss}°`;
      return {
        wordProblemPrompt: `A straight road (180°) splits at ${aOrAn(`${part}°`)} angle on the left. What angle is on the right?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${90 - Math.min(85, part)}°`, `${miss - 10}°`, `${miss + 10}°`],
          (k) => `${miss + k * 5}°`,
        ),
        wordProblemStepHint: `Angles on a straight line add to 180°: 180° − ${part}° = ${miss}°.`,
      };
    }

    case 'm-t4-ang-add': {
      const a = randInt(rng, 25, 75);
      const b = randInt(rng, 30, 85);
      const sum = a + b;
      const ans = `${sum}°`;
      return {
        wordProblemPrompt: `A robot arm turns ${a}° and then turns another ${b}° in the same direction. What is the total turn angle?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${Math.abs(a - b) || 15}°`, `${sum + 10}°`, `${sum - 10}°`],
          (k) => `${sum + k * 5}°`,
        ),
        wordProblemStepHint: `Add both turns: ${a}° + ${b}° = ${sum}°.`,
      };
    }

    case 'm-t4-ang-circle': {
      const spec = pick(rng, [
        { desc: 'three 1/4 turns', deg: 270 },
        { desc: 'two 1/4 turns', deg: 180 },
        { desc: 'one 1/4 turn', deg: 90 },
        { desc: 'two 1/6 turns', deg: 120 },
      ]);
      const ans = `${spec.deg}°`;
      return {
        wordProblemPrompt: `A board-game spinner makes ${spec.desc} in a row. How many degrees did it spin in all?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          ['90°', '180°', '270°', '360°'],
          (k) => `${(spec.deg + k * 30) % 360 || 60}°`,
        ),
        wordProblemStepHint: `A full circle is 360°, so ${spec.desc} equals ${spec.deg}°.`,
      };
    }

    case 'm-t4-lp-count': {
      const a = randInt(rng, 2, 5);
      const b = randInt(rng, 2, 6);
      const c = randInt(rng, 1, 4);
      const total = a + b + c;
      const ans = `${total} items`;
      return {
        wordProblemPrompt: `A line plot shows ${a} marks at 1/2 ft, ${b} marks at 3/4 ft, and ${c} marks at 1 ft. How many items were measured in total?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${total - 1} items`, `${total + 2} items`, `${a + b} items`],
          (k) => `${total + k + 2} items`,
        ),
        wordProblemStepHint: `Count every X mark: ${a} + ${b} + ${c} = ${total} items.`,
      };
    }

    case 'm-t4-lp-mode': {
      const modeVal = pick(rng, ['1/4 in', '1/2 in', '3/4 in'] as const);
      const hi = randInt(rng, 5, 7);
      const lo1 = randInt(rng, 1, 3);
      const lo2 = randInt(rng, 2, 4);
      const counts =
        modeVal === '1/4 in'
          ? [hi, lo1, lo2]
          : modeVal === '1/2 in'
            ? [lo1, hi, lo2]
            : [lo1, lo2, hi];
      return {
        wordProblemPrompt: `On a rainfall line plot, 1/4 in happened ${counts[0]} times, 1/2 in happened ${counts[1]} times, and 3/4 in happened ${counts[2]} times. Which value occurred MOST often?`,
        wordProblemAnswer: modeVal,
        wordProblemDistractors: uniqueDistractors(
          modeVal,
          ['1/4 in', '1/2 in', '3/4 in', '1 in'],
          (k) => `${k}/8 in`,
        ),
        wordProblemStepHint: `The mode is the measurement with the tallest stack of marks (${hi} times) → ${modeVal}.`,
      };
    }

    case 'm-t4-lp-range': {
      const den = pick(rng, [8, 10, 12]);
      const hi = randInt(rng, Math.ceil(den / 2) + 2, den - 1);
      const lo = randInt(rng, 1, 3);
      const diff = hi - lo;
      const ans = `${diff}/${den} in`;
      return {
        wordProblemPrompt: `The longest earthworm measured ${hi}/${den} in and the shortest measured ${lo}/${den} in. What is the range (difference)?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${hi + lo}/${den} in`, `${diff + 1}/${den} in`, `${Math.max(1, diff - 1)}/${den} in`],
          (k) => `${diff + k + 1}/${den} in`,
        ),
        wordProblemStepHint: `Range = max − min = ${hi}/${den} − ${lo}/${den} = ${diff}/${den} in.`,
      };
    }

    case 'm-t4-lp-sum': {
      const count = randInt(rng, 3, 5);
      const num = randInt(rng, 2, 4);
      const den = pick(rng, [8, 10]);
      const sumNum = count * num;
      const ans = `${sumNum}/${den} in`;
      return {
        wordProblemPrompt: `${count} rain gauges each collected ${num}/${den} inch of rain. How much rain is that altogether?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${count + num}/${den} in`, `${sumNum}/${den * count} in`, `${sumNum + num}/${den} in`],
          (k) => `${sumNum + k}/${den} in`,
        ),
        wordProblemStepHint: `Multiply ${count} × ${num}/${den} = ${sumNum}/${den} in.`,
      };
    }

    case 'm-t4-pro-garden': {
      const len = randInt(rng, 7, 12);
      const wid = randInt(rng, 4, 8);
      const area = len * wid;
      const perim = 2 * (len + wid);
      const ans = `${perim} m`;
      return {
        wordProblemPrompt: `A rectangular patio has an area of ${area} sq m and is ${len} m long. How many meters of border go around its perimeter?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${len + wid} m`, `${wid} m`, `${perim + 4} m`],
          (k) => `${perim + k * 2} m`,
        ),
        wordProblemStepHint: `Width = ${area} ÷ ${len} = ${wid} m. Perimeter = 2 × (${len} + ${wid}) = ${perim} m.`,
      };
    }

    case 'm-t4-pro-twice-plus': {
      const red = randInt(rng, 10, 20);
      const blue = red * 2;
      const total = red + blue;
      const ans = `${total} blocks`;
      return {
        wordProblemPrompt: `A red tower uses ${red} blocks. A blue tower uses twice as many blocks as red. How many blocks are in BOTH towers combined?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${blue} blocks`, `${total + red} blocks`, `${red + 2} blocks`],
          (k) => `${total + k * 4} blocks`,
        ),
        wordProblemStepHint: `Blue = ${red} × 2 = ${blue}. Combined = ${red} + ${blue} = ${total} blocks.`,
      };
    }

    case 'm-t4-pro-fraction-left': {
      const mult = pick(rng, [1, 2]);
      const total = 12 * mult;
      const eat1 = 3 * mult; // 1/4
      const eat2 = 5 * mult; // 5/12
      const left = total - eat1 - eat2;
      const ans = `${left} slices`;
      const friend = pick(rng, NAMES.filter((n) => n !== 'Kai'));
      return {
        wordProblemPrompt: `A party tray has ${total} pizza slices. Kai ate 1/4 of the tray and ${friend} ate 5/12. How many slices are left?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${eat1 + eat2} slices`, `${left + mult} slices`, `${Math.max(1, left - mult)} slices`],
          (k) => `${left + k * 2} slices`,
        ),
        wordProblemStepHint: `1/4 of ${total} = ${eat1}, 5/12 of ${total} = ${eat2}. Remaining = ${total} − ${eat1} − ${eat2} = ${left} slices.`,
      };
    }

    case 'm-t4-pro-schedule': {
      const perNight = pick(rng, [12, 15, 18, 20]);
      const nights = randInt(rng, 4, 6);
      const rem = randInt(rng, 18, 42);
      const total = perNight * nights + rem;
      const ans = `${rem} pages`;
      return {
        wordProblemPrompt: `A chapter book has ${total} pages. ${name} reads ${perNight} pages each night for ${nights} nights. How many pages are left?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${perNight * nights} pages`, `${rem + perNight} pages`, `${Math.max(2, rem - 5)} pages`],
          (k) => `${rem + k * 4} pages`,
        ),
        wordProblemStepHint: `Pages read = ${perNight} × ${nights} = ${perNight * nights}. Pages left = ${total} − ${perNight * nights} = ${rem}.`,
      };
    }

    // ── Expansion 2 (24 cases in mathGeneratorExpansion2.ts) ─────────────────
    case 'm-e2-round-100-4d': {
      const n = randInt(rng, 1215, 7885);
      const rounded = Math.round(n / 100) * 100;
      const other = n % 100 >= 50 ? rounded - 100 : rounded + 100;
      const ans = `${rounded.toLocaleString('en-US')} books`;
      return {
        wordProblemPrompt: `A city library has ${n.toLocaleString('en-US')} picture books. About how many books is that to the nearest 100?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${other.toLocaleString('en-US')} books`, `${(Math.round(n / 1000) * 1000).toLocaleString('en-US')} books`, `${(rounded + 200).toLocaleString('en-US')} books`],
          (k) => `${(rounded + k * 100).toLocaleString('en-US')} books`,
        ),
        wordProblemStepHint: `Look at the tens digit of ${n.toLocaleString('en-US')} to round to the nearest 100 → ${rounded.toLocaleString('en-US')}.`,
      };
    }

    case 'm-e2-round-1000-4d': {
      const n = randInt(rng, 2150, 9450);
      const rounded = Math.round(n / 1000) * 1000;
      const other = n % 1000 >= 500 ? rounded - 1000 : rounded + 1000;
      const ans = `${rounded.toLocaleString('en-US')} fans`;
      return {
        wordProblemPrompt: `A baseball stadium welcomed ${n.toLocaleString('en-US')} fans. Rounded to the nearest 1,000, about how many fans attended?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${other.toLocaleString('en-US')} fans`, `${(Math.round(n / 100) * 100).toLocaleString('en-US')} fans`, `${(rounded + 2000).toLocaleString('en-US')} fans`],
          (k) => `${(rounded + k * 1000).toLocaleString('en-US')} fans`,
        ),
        wordProblemStepHint: `Check the hundreds digit (${Math.floor((n % 1000) / 100)}): round to ${rounded.toLocaleString('en-US')} fans.`,
      };
    }

    case 'm-e2-est-sum-10k': {
      const a = randInt(rng, 2, 5) * 1000 + pick(rng, [860, 910, 120, 140]);
      const b = randInt(rng, 1, 4) * 1000 + pick(rng, [880, 920, 110, 130]);
      const est = Math.round(a / 1000) * 1000 + Math.round(b / 1000) * 1000;
      const ans = `NT$${est.toLocaleString('en-US')}`;
      return {
        wordProblemPrompt: `A bike costs NT$${a.toLocaleString('en-US')} and a helmet costs NT$${b.toLocaleString('en-US')}. Round each to the nearest 1,000 to estimate the total.`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`NT$${(est - 1000).toLocaleString('en-US')}`, `NT$${(est + 1000).toLocaleString('en-US')}`, `NT$${(est + 2000).toLocaleString('en-US')}`],
          (k) => `NT$${(est + k * 500).toLocaleString('en-US')}`,
        ),
        wordProblemStepHint: `Round both to the nearest 1,000: ${Math.round(a / 1000) * 1000} + ${Math.round(b / 1000) * 1000} = NT$${est.toLocaleString('en-US')}.`,
      };
    }

    case 'm-e2-est-diff-budget': {
      const a = randInt(rng, 6, 9) * 1000 + pick(rng, [40, 120, 180]);
      const b = randInt(rng, 2, 4) * 1000 + pick(rng, [880, 920, 940]);
      const ra = Math.round(a / 100) * 100;
      const rb = Math.round(b / 100) * 100;
      const diff = ra - rb;
      const ans = `${diff.toLocaleString('en-US')} caps`;
      return {
        wordProblemPrompt: `A school saved ${a.toLocaleString('en-US')} bottle caps and used ${b.toLocaleString('en-US')} for a mural. Round each to the nearest 100 to estimate how many remain.`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${(diff - 100).toLocaleString('en-US')} caps`, `${(diff + 100).toLocaleString('en-US')} caps`, `${(diff + 1000).toLocaleString('en-US')} caps`],
          (k) => `${(diff + k * 200).toLocaleString('en-US')} caps`,
        ),
        wordProblemStepHint: `${a} ≈ ${ra}, ${b} ≈ ${rb}, so ${ra} − ${rb} = ${diff.toLocaleString('en-US')} caps.`,
      };
    }

    case 'm-e2-circle-parts': {
      const r = randInt(rng, 3, 9);
      const askDiam = rng() < 0.5;
      const ans = askDiam ? 'Diameter (直徑)' : 'Radius (半徑)';
      return {
        wordProblemPrompt: askDiam
          ? `${name} draws a straight chord passing right through the center O from one rim of a ${r * 2} cm circle to the opposite rim. What is this segment called?`
          : `${name} sets a compass needle at center point O and opens the pencil tip ${r} cm away to trace a circle. That ${r} cm opening is the circle's:`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          ['Radius (半徑)', 'Diameter (直徑)', 'Center (圓心)', 'Circumference (圓周)'],
          (k) => `Part ${k}`,
        ),
        wordProblemStepHint: askDiam
          ? 'A straight line across the circle through the center is the Diameter (直徑).'
          : 'The distance from the center to the edge is the Radius (半徑).',
      };
    }

    case 'm-e2-radius-to-diam': {
      const r = randInt(rng, 6, 22);
      const d = r * 2;
      const ans = `${d} cm`;
      return {
        wordProblemPrompt: `A round pizza pan has a radius of ${r} cm. How wide is the pan straight across (its diameter)?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${r} cm`, `${d + 2} cm`, `${Math.max(2, Math.floor(r / 2))} cm`],
          (k) => `${d + k * 4} cm`,
        ),
        wordProblemStepHint: `Diameter = 2 × radius = 2 × ${r} = ${d} cm.`,
      };
    }

    case 'm-e2-diam-to-radius': {
      const r = randInt(rng, 10, 32);
      const d = r * 2;
      const ans = `${r} cm`;
      return {
        wordProblemPrompt: `A bicycle wheel has a diameter of ${d} cm. How long is one spoke from the center hub to the rim (radius)?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${d * 2} cm`, `${r + 5} cm`, `${r - 4} cm`],
          (k) => `${r + k * 2} cm`,
        ),
        wordProblemStepHint: `Radius = diameter ÷ 2 = ${d} ÷ 2 = ${r} cm.`,
      };
    }

    case 'm-e2-circle-box-fit': {
      const count = randInt(rng, 3, 5);
      const r = randInt(rng, 2, 6);
      const len = count * 2 * r;
      const ans = `${len} cm`;
      return {
        wordProblemPrompt: `${count} identical round mooncakes (each radius = ${r} cm) fit snugly in a single straight row inside a rectangular gift box. How long is the box inside?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${count * r} cm`, `${len + 2 * r} cm`, `${len - r} cm`],
          (k) => `${len + k * 3} cm`,
        ),
        wordProblemStepHint: `Each mooncake's diameter is 2 × ${r} = ${2 * r} cm, so ${count} in a row = ${count} × ${2 * r} = ${len} cm.`,
      };
    }

    case 'm-e2-tw-wan-group': {
      const wan = randInt(rng, 15, 95);
      const full = (wan * 10000).toLocaleString('en-US');
      const ans = `${wan} 萬`;
      return {
        wordProblemPrompt: `A Taiwan county has ${full} residents. How many 萬 residents is that?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${wan * 10} 萬`, `${Math.max(1, Math.floor(wan / 10))} 萬`, `${wan} 億`],
          (k) => `${wan + k * 10} 萬`,
        ),
        wordProblemStepHint: `1 萬 = 10,000 (4 zeros), so drop 4 zeros from ${full} → ${wan} 萬.`,
      };
    }

    case 'm-e2-tw-yi-vs-million': {
      const yi = randInt(rng, 2, 9);
      const ans = (yi * 100_000_000).toLocaleString('en-US');
      return {
        wordProblemPrompt: `A space probe traveled ${yi} 億 kilometers. How is ${yi} 億 written in standard English numerals?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [(yi * 10_000_000).toLocaleString('en-US'), (yi * 1_000_000).toLocaleString('en-US'), (yi * 1_000_000_000).toLocaleString('en-US')],
          (k) => ((yi + k) * 100_000_000).toLocaleString('en-US'),
        ),
        wordProblemStepHint: `1 億 = 100,000,000 (8 zeros = 100 million), so ${yi} 億 = ${ans}.`,
      };
    }

    case 'm-e2-tw-compare-big': {
      const bigWan = randInt(rng, 210, 480);
      const smallWan = bigWan - randInt(rng, 35, 95);
      const ans = `City A (${bigWan} 萬)`;
      return {
        wordProblemPrompt: `City A has ${(bigWan * 10000).toLocaleString('en-US')} people and City B has ${smallWan} 萬 people. Which city has MORE people?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`City B (${smallWan} 萬)`, 'They are equal', `City B by 100 萬`],
          (k) => `City B (+${k}0 萬)`,
        ),
        wordProblemStepHint: `${(bigWan * 10000).toLocaleString('en-US')} = ${bigWan} 萬, which is greater than ${smallWan} 萬!`,
      };
    }

    case 'm-e2-tw-big-add-sub': {
      const startYi = randInt(rng, 3, 6);
      const startWan = pick(rng, [2000, 3000, 4000]);
      const spendWan = pick(rng, [6000, 7000, 8000]);
      const totalWan = startYi * 10000 + startWan - spendWan;
      const ansYi = Math.floor(totalWan / 10000);
      const ansWan = totalWan % 10000;
      const ans = `${ansYi} 億 ${ansWan.toLocaleString('en-US')} 萬`;
      return {
        wordProblemPrompt: `A city budget starts at ${startYi} 億 ${startWan.toLocaleString('en-US')} 萬 dollars and spends ${spendWan.toLocaleString('en-US')} 萬 dollars on parks. How much remains?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [
            `${startYi} 億 ${(spendWan - startWan).toLocaleString('en-US')} 萬`,
            `${ansYi - 1} 億 ${ansWan.toLocaleString('en-US')} 萬`,
            `${ansYi} 億 ${(ansWan + 1000).toLocaleString('en-US')} 萬`,
          ],
          (k) => `${ansYi + k} 億 ${ansWan.toLocaleString('en-US')} 萬`,
        ),
        wordProblemStepHint: `Borrow 1 億 (= 10,000 萬): ${startYi - 1} 億 ${(startWan + 10000).toLocaleString('en-US')} 萬 − ${spendWan.toLocaleString('en-US')} 萬 = ${ans}.`,
      };
    }

    case 'm-e2-quad-trapezoid': {
      const isTrap = rng() < 0.5;
      const ans = isTrap ? 'Trapezoid (梯形)' : 'Parallelogram (平行四邊形)';
      return {
        wordProblemPrompt: isTrap
          ? 'A classroom desk top has 4 sides: ONLY the front and back edges are parallel, while the left and right edges slant inward. What shape is it?'
          : 'A decorative tile has 4 sides where BOTH pairs of opposite edges stay parallel, with slanted (non-90°) corners. What shape is it?',
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          ['Trapezoid (梯形)', 'Parallelogram (平行四邊形)', 'Rectangle (長方形)', 'Square (正方形)'],
          (k) => `Shape ${k}`,
        ),
        wordProblemStepHint: isTrap
          ? 'Exactly 1 pair of parallel sides defines a Taiwan Trapezoid (梯形).'
          : '2 pairs of parallel opposite sides define a Parallelogram (平行四邊形).',
      };
    }

    case 'm-e2-quad-parallelogram': {
      const top = randInt(rng, 9, 18);
      const side = randInt(rng, 5, 11);
      const perim = 2 * (top + side);
      const ans = `${perim} cm`;
      return {
        wordProblemPrompt: `A parallelogram tile has a top edge of ${top} cm and a slanted side edge of ${side} cm. What is its perimeter?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${top + side} cm`, `${top * side} cm`, `${perim + 4} cm`],
          (k) => `${perim + k * 2} cm`,
        ),
        wordProblemStepHint: `Opposite sides are equal: 2 × (${top} + ${side}) = ${perim} cm.`,
      };
    }

    case 'm-e2-quad-rhombus': {
      const side = randInt(rng, 6, 15);
      const perim = side * 4;
      const ans = `${side} cm`;
      return {
        wordProblemPrompt: `A diamond-shaped kite frame is a rhombus with perimeter ${perim} cm. How long is each of its 4 equal sides?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${side * 2} cm`, `${side + 2} cm`, `${side - 2} cm`],
          (k) => `${side + k + 2} cm`,
        ),
        wordProblemStepHint: `A rhombus has 4 equal sides: ${perim} ÷ 4 = ${side} cm.`,
      };
    }

    case 'm-e2-quad-hierarchy': {
      const ans = 'Square (正方形)';
      return {
        wordProblemPrompt: `${name} drew a quadrilateral with 2 pairs of parallel sides, 4 equal sides, AND 4 right angles. What is its MOST specific name?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: ['Trapezoid (梯形)', 'Parallelogram (平行四邊形)', 'Rhombus (菱形)'],
        wordProblemStepHint: 'A Square combines ALL properties of a rectangle and a rhombus!',
      };
    }

    case 'm-e2-area-para': {
      const b = randInt(rng, 5, 12);
      const h = randInt(rng, 3, 8);
      const area = b * h;
      const ans = `${area} sq m`;
      return {
        wordProblemPrompt: `A parallelogram parking spot has base ${b} m and perpendicular height ${h} m. What is its area?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${(area / 2)} sq m`, `${2 * (b + h)} sq m`, `${area + b} sq m`],
          (k) => `${area + k * 3} sq m`,
        ),
        wordProblemStepHint: `Parallelogram Area = base × perpendicular height = ${b} × ${h} = ${area} sq m.`,
      };
    }

    case 'm-e2-area-tri': {
      const b = randInt(rng, 4, 10) * 2; // even for integer area
      const h = randInt(rng, 5, 11);
      const area = (b * h) / 2;
      const ans = `${area} sq cm`;
      return {
        wordProblemPrompt: `A triangular pennant flag has base ${b} cm and height ${h} cm. What is the area of the flag?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${b * h} sq cm`, `${b + h} sq cm`, `${area + b} sq cm`],
          (k) => `${area + k * 4} sq cm`,
        ),
        wordProblemStepHint: `Triangle Area = base × height ÷ 2 = ${b} × ${h} ÷ 2 = ${area} sq cm.`,
      };
    }

    case 'm-e2-area-trap': {
      const a = randInt(rng, 4, 9);
      const b = a + randInt(rng, 2, 6);
      const h = pick(rng, [4, 6, 8]); // even so integer area
      const area = ((a + b) * h) / 2;
      const ans = `${area} sq m`;
      return {
        wordProblemPrompt: `A trapezoid flowerbed has parallel edges ${a} m and ${b} m, with perpendicular height ${h} m. What is its area?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${(a + b) * h} sq m`, `${a * b} sq m`, `${area + h} sq m`],
          (k) => `${area + k * 4} sq m`,
        ),
        wordProblemStepHint: `Trapezoid Area = (${a} + ${b}) × ${h} ÷ 2 = ${area} sq m.`,
      };
    }

    case 'm-e2-area-perp-height': {
      const triple = pick(rng, [
        { base: 6, slant: 5, height: 4 },
        { base: 12, slant: 10, height: 8 },
        { base: 10, slant: 13, height: 12 },
        { base: 16, slant: 10, height: 6 },
      ]);
      const area = (triple.base * triple.height) / 2;
      const trapSlant = (triple.base * triple.slant) / 2;
      const ans = `${area} sq m`;
      return {
        wordProblemPrompt: `A triangular banner has base ${triple.base} m, two slanted edges of ${triple.slant} m each, and a perpendicular height of ${triple.height} m. What is its area?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${trapSlant} sq m`, `${triple.base * triple.height} sq m`, `${triple.base + triple.slant * 2} sq m`],
          (k) => `${area + k * 4} sq m`,
        ),
        wordProblemStepHint: `Always use the perpendicular height (${triple.height} m), NOT the slanted side (${triple.slant} m): ${triple.base} × ${triple.height} ÷ 2 = ${area} sq m.`,
      };
    }

    case 'm-e2-pct-meaning': {
      const lit = randInt(rng, 22, 94);
      const ans = `${lit}%`;
      return {
        wordProblemPrompt: `A tablet battery meter shows ${lit} out of 100 bars lit up. What percent of the battery is charged?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${100 - lit}%`, `0.${lit}%`, `${Math.min(99, lit + 10)}%`],
          (k) => `${(lit + k * 5) % 99 || 15}%`,
        ),
        wordProblemStepHint: `"Percent" means per 100: ${lit}/100 = ${lit}%.`,
      };
    }

    case 'm-e2-pct-benchmarks': {
      const bench = pick(rng, [
        { frac: '1/4', pct: '25%' },
        { frac: '1/5', pct: '20%' },
        { frac: '3/4', pct: '75%' },
        { frac: '2/5', pct: '40%' },
        { frac: '3/5', pct: '60%' },
      ]);
      return {
        wordProblemPrompt: `${name} finished ${bench.frac} of a jigsaw puzzle before lunch. What percent of the puzzle is done?`,
        wordProblemAnswer: bench.pct,
        wordProblemDistractors: uniqueDistractors(
          bench.pct,
          ['20%', '25%', '40%', '50%', '60%', '75%'],
          (k) => `${k * 10}%`,
        ),
        wordProblemStepHint: `Convert ${bench.frac} to hundredths → ${bench.pct}.`,
      };
    }

    case 'm-e2-pie-missing': {
      const dogs = pick(rng, [30, 35, 40, 45]);
      const cats = pick(rng, [25, 30, 35]);
      const hamsters = 100 - dogs - cats;
      const ans = `${hamsters}%`;
      return {
        wordProblemPrompt: `A class pet survey pie chart shows Dogs ${dogs}%, Cats ${cats}%, and Hamsters as the remaining slice. What percent chose Hamsters?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${dogs + cats}%`, `${hamsters + 10}%`, `${Math.max(5, hamsters - 5)}%`],
          (k) => `${hamsters + k * 5}%`,
        ),
        wordProblemStepHint: `A whole pie chart equals 100%: 100% − ${dogs}% − ${cats}% = ${hamsters}%.`,
      };
    }

    case 'm-e2-pct-of-qty': {
      const pct = pick(rng, [10, 20, 25, 30, 40]);
      const total = pct === 25 ? pick(rng, [20, 40, 60, 80]) : pick(rng, [30, 40, 50, 60, 80]);
      const ansVal = Math.round((total * pct) / 100);
      const ans = `${ansVal} students`;
      return {
        wordProblemPrompt: `A school music club has ${total} students. ${pct}% of them play the violin. How many students play the violin?`,
        wordProblemAnswer: ans,
        wordProblemDistractors: uniqueDistractors(
          ans,
          [`${total - ansVal} students`, `${pct} students`, `${ansVal + 4} students`],
          (k) => `${ansVal + k * 2} students`,
        ),
        wordProblemStepHint: `Multiply ${total} × ${pct}% = ${total} × ${pct}/100 = ${ansVal} students.`,
      };
    }

    default:
      return null;
  }
}

/**
 * Dynamically hydrates the remaining 93 static word problems from `mathGenerator.ts` (69)
 * and `mathGeneratorExpansion2.ts` (24) so ALL 252/252 math skills produce fresh seeded
 * word problems on every replay and exam!
 */
export function hydrateWave4WordProblem(
  base: MathSkillItem,
  hydrated: MathSkillItem,
  rng: () => number,
): MathSkillItem {
  if (hydrated.wordProblemPrompt !== base.wordProblemPrompt) {
    return hydrated;
  }
  const patch = buildWave4WordProblemPatch(base.id, rng);
  if (!patch) return hydrated;
  return {
    ...hydrated,
    ...patch,
    // Clear any stale static wordProblemVisual that was hard-coded to base static numbers
    wordProblemVisual: undefined,
  };
}
