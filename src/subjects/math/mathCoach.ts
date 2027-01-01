import { getMathZhTerm } from './mathZhTerms';
import type { MathSkillItem, MathStrand } from './types';

export interface MathCoachPlan {
  zhTerm: string;
  clue1En: string;
  clue1Zh: string;
  clue2En: string;
  clue2Zh: string;
  glossaryPairs: Array<{ en: string; zh: string }>;
}

const STRAND_GUIDANCE: Record<
  MathStrand,
  {
    en: string;
    zh: string;
    fallbackEn: string;
    fallbackZh: string;
    formulaEn: string;
    formulaZh: string;
    scratchpadTipEn: string;
    scratchpadTipZh: string;
  }
> = {
  multiply: {
    en: 'Look for equal groups, rows × columns, or split big numbers into tens and ones.',
    zh: '先找「每組有幾個、共有幾組」，遇到大數字可以拆成十位與個位分開算。',
    fallbackEn: 'Multiplication & Division Strategy',
    fallbackZh: '乘除與倍數策略',
    formulaEn: 'Groups × Size = Total (or Total ÷ Groups = Size)',
    formulaZh: '每組數量 × 組數 ＝ 總數（或 總數 ÷ 組數 ＝ 每組數量）',
    scratchpadTipEn: 'Write the vertical stack or split tens & ones on the scratchpad below!',
    scratchpadTipZh: '在下方計算紙列出直式，或把十位、個位拆開分步算！',
  },
  fractions: {
    en: 'Check the denominator (bottom number) first — make sure both parts share the same size!',
    zh: '先看分母（下面的數字）相不相同，確認每一份的大小一樣再加減或比較。',
    fallbackEn: 'Fraction & Decimal Comparison',
    fallbackZh: '分數與小數概念',
    formulaEn: 'Match common denominator / place value first, then operate on parts',
    formulaZh: '先通分（或對齊小數點位值），再針對分子計算並檢查約分',
    scratchpadTipEn: 'Draw a fraction bar or align the decimal point on the scratchpad below!',
    scratchpadTipZh: '在下方計算紙畫出分數條，或對齊小數點／分母再算算看！',
  },
  geometry: {
    en: 'Check whether the question asks for Perimeter (outside border), Area (inside), Volume, Angles, or shape properties.',
    zh: '先分清楚題目問的是周長（外框一圈）、面積（裡面大小）、體積、角度，還是圖形邊角特徵。',
    fallbackEn: 'Geometry & Shape Properties',
    fallbackZh: '幾何圖形與邊角性質',
    formulaEn: 'Inspect sides, parallel pairs, corners, or substitute into Perimeter / Area / Volume formula',
    formulaZh: '觀察邊長、平行邊對數、角的開合大小，或代入周長／面積／體積公式',
    scratchpadTipEn: 'Sketch the figure, label its sides or corners, and calculate on the scratchpad below!',
    scratchpadTipZh: '在下方計算紙畫出草圖、標上邊長或角度再一步步算！',
  },
  'word-problems': {
    en: 'Circle the key numbers and units first, then decide which step happens before the final answer.',
    zh: '先圈出題目裡的關鍵數字與單位，想一想「先算哪一步、再算哪一步」。',
    fallbackEn: 'Multi-Step Word Problem',
    fallbackZh: '兩步驟應用問題',
    formulaEn: 'Step 1: Find the hidden middle total → Step 2: Solve for the target unit',
    formulaZh: '第一步：先算出中間關鍵數量 → 第二步：再算出題目最後問的量',
    scratchpadTipEn: 'Jot down Step 1 and Step 2 equations on the scratchpad below!',
    scratchpadTipZh: '在下方計算紙分兩行寫出「第一步算式」與「第二步算式」！',
  },
  'place-value': {
    en: 'Line up each digit by its place (ones, tens, hundreds, thousands) before comparing or rounding.',
    zh: '先把個位、十位、百位、千位對齊，再比較大小、四捨五入或做進退位加減。',
    fallbackEn: 'Place Value & Estimation',
    fallbackZh: '位值對齊與概數估算',
    formulaEn: 'Compare from the highest place value left to right, or check the digit right of the rounding place',
    formulaZh: '從最高位往右逐位比較，或看目標位右邊一位決定捨去或進位',
    scratchpadTipEn: 'Stack the numbers by place value on the scratchpad to compare digit by digit!',
    scratchpadTipZh: '在下方計算紙把位值對齊排成直行，從最高位逐一比對！',
  },
  measurement: {
    en: 'Check if both numbers use the same unit (cm/m, g/kg, min/hr) — convert units first if needed!',
    zh: '先檢查單位一不一樣（公分／公尺、公克／公斤、分鐘／小時），不同單位要先換算。',
    fallbackEn: 'Measurement & Unit Conversion',
    fallbackZh: '度量衡與單位換算',
    formulaEn: 'Convert both measurements to the same unit before adding, subtracting, or comparing',
    formulaZh: '先將不同單位換算成相同單位，再進行加減或比較',
    scratchpadTipEn: 'Convert units first on the scratchpad, then compute the final value!',
    scratchpadTipZh: '先在下方計算紙把單位換算一致，再列出算式計算！',
  },
  data: {
    en: 'Read the chart labels and scale carefully — see how much each dot, bar, or slice stands for.',
    zh: '先看清楚圖表坐標與每一格代表多少，再把題目問的項目對應起來算。',
    fallbackEn: 'Charts, Graphs & Data',
    fallbackZh: '統計圖表與資料判讀',
    formulaEn: 'Read each category value using the chart scale, then compare or total',
    formulaZh: '依圖表刻度讀出各項目數值，再求總和、差額或百分比',
    scratchpadTipEn: 'List each chart category value on the scratchpad before totaling or finding the difference!',
    scratchpadTipZh: '先把圖表各項目數值抄在下方計算紙，再相加或相減！',
  },
};

const PROMPT_GLOSSARY: ReadonlyArray<readonly [RegExp, string, string]> = [
  [/\bperimeter\b/i, 'Perimeter', '周長（外框總長）'],
  [/\barea\b/i, 'Area', '面積（內部大小）'],
  [/\bvolume\b/i, 'Volume', '體積（底面積 × 高）'],
  [/\bsurface area\b/i, 'Surface area', '表面積'],
  [/\bremainder\b|\bleft over\b/i, 'Remainder', '餘數（剩下的）'],
  [/\bquotient\b/i, 'Quotient', '商（除法結果）'],
  [/\bproduct\b/i, 'Product', '積（乘法結果）'],
  [/\bdifference\b/i, 'Difference', '差（兩數相減）'],
  [/\bsum\b|\baltogether\b|\bin all\b|\btotal\b/i, 'Total / Sum', '總和（合起來）'],
  [/\bequivalent\b/i, 'Equivalent', '等值（大小相等）'],
  [/\bnumerator\b/i, 'Numerator', '分子（橫線上方）'],
  [/\bdenominator\b/i, 'Denominator', '分母（橫線下方）'],
  [/\bfactor(?:s)?\b/i, 'Factor', '因數'],
  [/\bmultiple(?:s)?\b/i, 'Multiple', '倍數'],
  [/\bprime\b/i, 'Prime', '質數'],
  [/\bgreatest common factor\b|\bgcf\b/i, 'GCF', '最大公因數'],
  [/\bleast common multiple\b|\blcm\b/i, 'LCM', '最小公倍數'],
  [/\bdiscount\b|%\s*off\b/i, '% off / Discount', '折扣（如 20% off＝打八折）'],
  [/\bradius\b/i, 'Radius', '半徑'],
  [/\bdiameter\b/i, 'Diameter', '直徑（2×半徑）'],
  [/\bcircumference\b/i, 'Circumference', '圓周長'],
  [/\bparallel\b/i, 'Parallel', '平行（永不相交）'],
  [/\bperpendicular\b/i, 'Perpendicular', '垂直（90° 直角）'],
  [/\bsymmetry\b|\bsymmetric\b/i, 'Symmetry', '線對稱'],
  [/\btrapezoid\b/i, 'Trapezoid', '梯形'],
  [/\bparallelogram\b/i, 'Parallelogram', '平行四邊形'],
  [/\brhombus\b/i, 'Rhombus', '菱形'],
  [/\btriangle\b/i, 'Triangle', '三角形'],
  [/\brectangle\b/i, 'Rectangle', '長方形'],
  [/\bspeed\b|\bper hour\b|\bkm\/h\b|\bmph\b/i, 'Speed', '速率（距離 ÷ 時間）'],
  [/\bratio\b|\bproportion\b/i, 'Ratio', '比與比值'],
  [/\baverage\b|\bmean\b/i, 'Average', '平均數'],
  [/\bround(?:ed|ing)?\b/i, 'Round', '四捨五入取概數'],
  [/\bchange\b/i, 'Change', '找零'],
  [/\bcoordinate\b/i, 'Coordinate', '坐標 (x, y)'],
];

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'and', 'or', 'of', 'to', 'in', 'on', 'for', 'with', 'also', 'every',
]);

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

interface DecomposedAnswerTokens {
  full: string;
  /** Word/label/phrase tokens (outer label, qualifier, comma clauses, English/CJK parts, full answer) */
  phraseTokens: string[];
  /** CJK-only substrings (>= 2 chars) that must never appear inside Chinese clues */
  cjkTokens: string[];
  /** Numeric/fraction/mixed-number/currency cores (including single digits & inner decimals) */
  numericCores: string[];
  /** Spelled-out comparison words if answer is >, <, or = */
  symbolWords: string[];
  /** Meaningful content words for multi-word statement overlap detection */
  contentWords: string[];
}

export function decomposeMathAnswer(correctAnswer: string): DecomposedAnswerTokens {
  const full = correctAnswer.trim();
  const phraseSet = new Set<string>();
  const cjkSet = new Set<string>();
  const numSet = new Set<string>();
  const symbolWords: string[] = [];

  if (!full) {
    return { full: '', phraseTokens: [], cjkTokens: [], numericCores: [], symbolWords: [], contentWords: [] };
  }

  phraseSet.add(full);

  // Comparison symbol answers -> block spelled-out words too
  if (full === '>') symbolWords.push('greater', 'bigger', 'larger', 'more than');
  if (full === '<') symbolWords.push('less', 'smaller', 'fewer');
  if (full === '=') symbolWords.push('equal', 'equals', 'same as');

  // Split parenthetical / bilingual forms: e.g. "Trapezoid (梯形)", "$0.75 (75/100)", "Frog A (0.5 m)", "Obtuse angle (> 90°)"
  const parenMatch = full.match(/^([^()（）]+?)\s*[（(]([^()（）]+)[)）]\s*$/);
  if (parenMatch) {
    const outer = parenMatch[1].trim();
    const inner = parenMatch[2].trim();
    if (outer.length >= 2) phraseSet.add(outer);
    if (inner.length >= 2) phraseSet.add(inner);
  }

  // Split comma-separated multi-part answers: e.g. "4 strips, 1 m left"
  if (full.includes(',')) {
    for (const part of full.split(',')) {
      const trimmed = part.trim();
      if (trimmed.length >= 2) phraseSet.add(trimmed);
    }
  }

  // Extract geometry qualifiers: "<Word> angle" (Right/Acute/Obtuse/Straight) or "<Word> lines" (Parallel/Perpendicular/Intersecting)
  const geoQual = full.match(/\b(right|acute|obtuse|straight|parallel|perpendicular|intersecting)\s+(?:angle|lines?)\b/i);
  if (geoQual?.[1]) {
    phraseSet.add(geoQual[1]);
  }

  // Extract CJK runs (>= 2 chars) from the answer (e.g. 梯形, 正方形, 半徑, 直徑, 銳角)
  const cjkMatches = full.match(/[\u4e00-\u9fff]{2,}/g) ?? [];
  for (const cjk of cjkMatches) {
    cjkSet.add(cjk);
  }

  // Extract mixed numbers ("1 2/4"), fractions ("5/6"), currency ("$0.75"), decimals/comma numbers anywhere in answer (including inside parens)
  const mixedMatches = full.match(/\b\d+\s+\d+\/\d+\b/g) ?? [];
  for (const m of mixedMatches) {
    numSet.add(m);
    phraseSet.add(m);
  }
  const fracMatches = full.match(/\b\d+\/\d+\b/g) ?? [];
  for (const f of fracMatches) {
    numSet.add(f);
    phraseSet.add(f);
  }
  const moneyMatches = full.match(/[$€£¥]\s*\d[\d,]*(?:\.\d+)?/g) ?? [];
  for (const mon of moneyMatches) {
    const compact = mon.replace(/\s+/g, '');
    numSet.add(compact);
    phraseSet.add(compact);
    const centsMatch = compact.match(/^[$€£¥]0\.(\d{2})$/);
    if (centsMatch) {
      const cents = String(Number(centsMatch[1]));
      phraseSet.add(`${cents} cents`);
      numSet.add(cents);
    }
  }
  // Extract all standalone numbers (decimals like 0.5, comma-formatted like 42,810, integers)
  const allNums = full.match(/-?\d[\d,]*(?:\.\d+)?/g) ?? [];
  for (const n of allNums) {
    numSet.add(n);
    if (n.includes(',')) numSet.add(n.replace(/,/g, ''));
  }
  const degMatches = full.match(/\b\d+°/g) ?? [];
  for (const d of degMatches) {
    phraseSet.add(d);
    numSet.add(d.replace('°', ''));
  }

  const contentWords = (full.toLowerCase().match(/[a-z]{3,}/g) ?? []).filter((w) => !STOP_WORDS.has(w));
  const sortDesc = (set: Set<string>) => Array.from(set).sort((a, b) => b.length - a.length);

  return {
    full,
    phraseTokens: sortDesc(phraseSet),
    cjkTokens: sortDesc(cjkSet),
    numericCores: sortDesc(numSet),
    symbolWords,
    contentWords: Array.from(new Set(contentWords)),
  };
}

/**
 * Checks whether a candidate clue string leaks any form of the correct answer
 * (verbatim, bilingual parenthetical outer/inner label, CJK term, geometry qualifier,
 * comparison word, fraction/mixed number, numeric result, or high multi-word overlap).
 */
export function containsMathAnswerLeak(text: string, correctAnswer: string): boolean {
  const clean = text.trim();
  const { full, phraseTokens, cjkTokens, numericCores, symbolWords, contentWords } =
    decomposeMathAnswer(correctAnswer);
  if (!clean || !full) return false;

  // 0. Garbled double-placeholder strings are never acceptable
  if (/[?？]\s*[?？]/.test(clean) || /[?？]\s*[（(]\s*[?？]\s*[)）]/.test(clean)) {
    return true;
  }

  // 1. CJK answer tokens (>= 2 chars) must never appear anywhere in a clue
  for (const cjk of cjkTokens) {
    if (clean.includes(cjk)) return true;
  }

  // 2. Spelled-out comparison words when answer is >, <, or =
  for (const sw of symbolWords) {
    const swRe = new RegExp(`\\b${escapeRegex(sw)}\\b`, 'i');
    if (swRe.test(clean)) return true;
  }

  // 3. Non-pure-single-digit phrase tokens (labels, shapes, qualifiers, fractions, mixed numbers, currency)
  for (const tok of phraseTokens) {
    if (/^\d$/.test(tok)) continue;
    const escaped = escapeRegex(tok);
    const tokRe = new RegExp(`(^|[^a-zA-Z0-9_])${escaped}(?=$|[^a-zA-Z0-9_])`, 'i');
    if (tokRe.test(clean)) return true;
  }

  // 4. Multi-word conceptual statement overlap (e.g. "Every square is also a rectangle and a rhombus")
  if (contentWords.length >= 3) {
    const lowerClean = clean.toLowerCase();
    const hits = contentWords.filter((w) => new RegExp(`\\b${escapeRegex(w)}\\b`).test(lowerClean)).length;
    if (hits >= Math.min(contentWords.length, 3)) return true;
  }

  // 5. Numeric cores (including single digits & inner decimals) in result-revealing contexts
  for (const num of numericCores) {
    const escaped = escapeRegex(num);
    const resultRe = new RegExp(
      `(?:[=→⇒]\\s*|\\b(?:is|to|has|only|gives|leaves|equals|remaining)\\s+|\\(\\$?)${escaped}(?=$|[\\s.,;:：!?…）)\\]a-zA-Z°%²³])`,
      'i',
    );
    if (resultRe.test(clean)) return true;

    const suffixRe = new RegExp(
      `(^|[\\s(])${escaped}(?:…|\\.\\.\\.|\\s*(?:is\\b|left\\b|per\\b|more\\b|cents\\b|sides?\\b|ways?\\b|right\\b|°))`,
      'i',
    );
    if (suffixRe.test(clean)) return true;

    if (num.length >= 2) {
      const endRe = new RegExp(`(^|[\\s(:：=→])${escaped}(?=$|[\\s.,;:：!?…）)\\]])`, 'i');
      if (endRe.test(clean)) return true;
    }
  }

  return false;
}

/**
 * Masks any occurrence of the exact correct answer, its bilingual/parenthetical parts,
 * and result-context numeric cores so Clue 1 and Clue 2 strictly NEVER spoil the final answer.
 */
export function maskMathAnswer(text: string, correctAnswer: string): string {
  let out = text.trim();
  const { full, phraseTokens, cjkTokens, numericCores } = decomposeMathAnswer(correctAnswer);
  if (!out || !full) return out;

  // 1. Mask `= <token>` / `→ <token>` for full & decomposed phrase tokens
  for (const tok of phraseTokens) {
    const escaped = escapeRegex(tok);
    const eqTailRe = new RegExp(`([=→⇒])\\s*${escaped}(?=$|[\\s.,;:：!?…）)\\]])`, 'gi');
    out = out.replace(eqTailRe, '$1 ?');
  }

  // 2. Mask standalone occurrences of non-single-digit phrase tokens longest-first (including before :, ：, …)
  // Run BEFORE CJK substring replacement so "Trapezoid (梯形)" masks cleanly to "?" instead of "? (？)"
  for (const tok of phraseTokens) {
    if (/^\d$/.test(tok)) continue;
    const escaped = escapeRegex(tok);
    const standaloneRe = new RegExp(
      `(^|[\\s(:：=→⇒])${escaped}(?=$|[\\s.,;:：!?…）)\\]])`,
      'gi',
    );
    out = out.replace(standaloneRe, '$1?');
  }

  // 3. Mask any remaining embedded CJK answer tokens (>= 2 chars) inside Chinese prose
  for (const cjk of cjkTokens) {
    out = out.split(cjk).join('？');
  }

  // 4. Mask numeric cores (including single digits) after `=`, `→`, `⇒`, `to `, `is `, `has `, `leaves `, `($` or before `…`
  for (const num of numericCores) {
    const escaped = escapeRegex(num);
    const eqNumRe = new RegExp(
      `([=→⇒])\\s*${escaped}(?=$|[\\s.,;:：!?…）)\\]a-zA-Z°%²³])`,
      'gi',
    );
    out = out.replace(eqNumRe, '$1 ?');

    const wordResultRe = new RegExp(
      `(\\b(?:is|to|has|gives|leaves|equals)\\s+)${escaped}(?=$|[\\s.,;:：!?…）)\\]°%²³])`,
      'gi',
    );
    out = out.replace(wordResultRe, '$1?');

    const ellipsisRe = new RegExp(`(^|[\\s,])${escaped}(?=…|\\.\\.\\.)`, 'gi');
    out = out.replace(ellipsisRe, '$1?');
  }

  out = out.replace(/[?？]\s*[（(]\s*[?？]\s*[)）]/g, '?').replace(/[?？](?:\s+[?？])+/g, '?');
  return out;
}

/**
 * Extracts a clean Taiwan 108 glossary list relevant to the current math prompt.
 */
export function extractMathPromptGlossary(promptText: string): Array<{ en: string; zh: string }> {
  const out: Array<{ en: string; zh: string }> = [];
  const seen = new Set<string>();
  for (const [re, en, zh] of PROMPT_GLOSSARY) {
    if (re.test(promptText) && !seen.has(en)) {
      seen.add(en);
      out.push({ en, zh });
      if (out.length >= 4) break;
    }
  }
  return out;
}

const SET_FORMULA_ZH: Readonly<Record<string, string>> = {
  'math-g2-place-value-100': '三位數 ＝ 百位（×100）＋ 十位（×10）＋ 個位（×1）',
  'math-g2-regrouping-add-sub': '先算十位再算個位；滿 10 進 1、不夠減向十位借 1 當 10',
  'math-g2-skip-count-arrays': '有幾排 × 每排幾個 ＝ 總數（重複連加）',
  'math-g2-shapes-halves': '數出平分後的總份數當分母，取 1 份為幾分之一',
  'math-g2-picture-bar-data': '先看圖表每 1 格代表幾人，再比較最多、最少或相差',
  'math-g2-one-step-stories': '先圈出題目給的兩個量，判斷合起來用加、相差或剩下用減',
  'math-t1-arrays': '排數 × 每排個數 ＝ 總數（善用乘法交換律）',
  'math-t1-fractions-intro': '分子 ＝ 塗色份數；分母 ＝ 平分的總份數',
  'math-t1-shapes': '長方形面積 ＝ 長 × 寬；周長 ＝（長 ＋ 寬）× 2',
  'math-t1-place-value': '先看最高位比大小；四捨五入看下一位數字是否 ≥ 5',
  'math-t1-time-clock': '先算整小時、再補分鐘；滿 60 分鐘進 1 小時',
  'math-t1-patterns': '先找出相鄰兩數的差或倍數規律，再往後推算下一項',
  'math-t1-symmetry': '對折後左右完全重合的摺線，就是對稱軸',
  'math-g3-estimation-10k': '先把各數取整十／整百概數，再快速估算總和或差額',
  'math-g3-circles-radius': '直徑 ＝ 2 × 半徑；半徑 ＝ 直徑 ÷ 2',
  'math-t2-division': '被除數 ÷ 除數 ＝ 商（可用「商 × 除數 ＝ 被除數」驗算）',
  'math-t2-equiv-fractions': '分子與分母同乘或同除同一個不為 0 的數，分數大小不變',
  'math-t2-area-perim-mix': '已知面積求邊長：面積 ÷ 已知邊；已知周長求邊長：周長 ÷ 2 − 已知邊',
  'math-t2-money': '總金額 ＝ 各幣值相加；找零 ＝ 付出的錢 − 商品總價',
  'math-t2-angles-lines': '直角 ＝ 90°；銳角 ＜ 90°；鈍角介於 90° 與 180° 之間',
  'math-t2-remainders': '被除數 ＝ 除數 × 商 ＋ 餘數（依情境決定無條件進入或捨去）',
  'math-t2-mixed-numbers': '帶分數化假分數：分母不變，分子 ＝ 整數 × 分母 ＋ 原分子',
  'math-t3-factors-primes': '能整除該數的數就是因數；質數只有 1 和自己兩個因數',
  'math-t3-fraction-ops': '同分母分數加減：分母不變，分子直接相加或相減',
  'math-t3-word-problems': '依題意分兩步驟列式：先算乘法或每組總數，再做加減',
  'math-t3-rounding-big': '找出指定位數的右邊一位：≥ 5 進位，＜ 5 捨去（其餘補 0）',
  'math-t3-units': '大單位換小單位用乘法；先對齊換算進率（10、100、1000 或 60）',
  'math-t3-two-digit-mult': '直式乘法分開乘個位與十位（補 0），最後把兩行積相加',
  'math-t3-frac-times-whole': '分數 × 整數：分母不變，分子 × 整數（必要時化為帶分數）',
  'math-g4-large-numbers-tw': '台灣四位一節（個／萬／億），由左至右對照各節位值',
  'math-g4-quadrilaterals': '依平行對邊數、邊長是否等長與是否 90° 直角分類四邊形',
  'math-g4-polygon-area': '平行四邊形＝底×高；三角形＝底×高÷2；梯形＝(上底＋下底)×高÷2',
  'math-g4-percent-pie': '百分率（%）＝ 部分 ÷ 全部 × 100%；圓形圖全部合計 100%',
  'math-t4-area-model': '把兩位數拆成整十＋個位，分區相乘後再把各區面積加總',
  'math-t4-decimals': '小數點後第 1 位是十分位（0.1），比較或加減先對齊小數點',
  'math-t4-pro-word-probs': '畫出線段圖標示已知量與倍數／份數，先求 1 份再求目標',
  'math-t4-angle-measure': '平角 ＝ 180°；直角 ＝ 90°；相鄰角合計等於大角',
  'math-t4-line-plots': '先讀出點圖橫軸的分數刻度，再計數、相減或連加各點長度',
  'math-t4-coord-grid': '坐標數對 (x, y)：先向右走 x 格，再向上走 y 格',
  'math-t4-decimal-ops': '小數加減先對齊小數點；十分位是 0.1、百分位是 0.01',
  'math-g5-decimal-ops': '小數加減對齊小數點；小數乘整數先當整數乘再點回小數位數',
  'math-g5-unlike-fractions': '先找兩分母的最小公倍數通分成同分母，再分子加減並約分',
  'math-g5-volume-prisms': '長方體體積 ＝ 長 × 寬 × 高；正方體體積 ＝ 邊長 × 邊長 × 邊長',
  'math-g5-order-of-ops': '四則運算順序：括號內優先 → 再算乘除 → 最後由左到右算加減',
  'math-g5-coord-patterns': '先找 x 與 y 的對應規則（倍數或加減常數），再代入求未知值',
  'math-g5-multi-step-ratios': '先用除法求出「每 1 單位的量（單價／速率）」，再乘以目標數量',
  'math-g6-prime-factors': '用短除法反覆除以最小質數（2, 3, 5, 7…），寫成質因數連乘',
  'math-g6-gcd-lcm': 'GCF 取共同質因數相乘；LCM 取所有質因數最高次方相乘',
  'math-g6-fraction-divide': '分數除法 ＝ 被除數 × 除數的倒數（先交叉約分再相乘）',
  'math-g6-decimal-divide': '將除數與被除數同乘 10 或 100 化為整數除數，再依規定取概數',
  'math-g6-ratios-proportions': '比的前後項同乘或同除不為 0 的數比值不變；按總份數先求 1 份',
  'math-g6-circles-sectors': '圓周長 ＝ 直徑 × 3.14；圓面積 ＝ 半徑 × 半徑 × 3.14；扇形再乘圓心角占比',
  'math-g6-speed-distance-time': '速率 ＝ 距離 ÷ 時間；距離 ＝ 速率 × 時間；時間 ＝ 距離 ÷ 速率',
  'math-g6-prisms-cylinders': '柱體體積 ＝ 底面積 × 高；長方體表面積 ＝ 2 × (長×寬 ＋ 長×高 ＋ 寬×高)',
  'math-g6-base-compare': '比較量 ＝ 基準量 × 比率；打折後價格 ＝ 原價 × (1 − 折扣率)',
  'math-g6-algebra-patterns': '移項反算求 x；雞兔假設全同類求差；年齡差不變；植樹看兩端決定間隔 ± 1',
  'math-g4-rounding-triangles': '概數依規則取進位／捨去／四捨五入；三角形內角和 ＝ 180°；量角器從 0° 起始邊讀刻度',
  'math-g5-frac-mult-mixed': '分數乘法＝分子乘分子、分母乘分母並約分；帶分數先化假分數；乘小於 1 會變小、大於 1 變大',
  'math-g5-decimal-mult-units': '小數乘法先當整數算再點回總小數位數；1 公噸＝1,000 公斤；1 公頃＝100 公畝＝10,000 平方公尺',
  'math-g6-frac-remainder-sectors': '分數餘數＝總量 − (滿份數 × 每份量)；扇形周長＝弧長 ＋ 2 × 半徑；圓環面積＝(R² − r²) × 3.14',
  'math-g6-volume-surface-thick': '無蓋容積＝(長−2t)×(寬−2t)×(高−t)；有蓋高減 2t；表面積＝2 個底面積 ＋ 側面積',
  'math-g6-speed-ratio-trees': '追趕時間＝差距 ÷ 速率差；平均速率＝總距離 ÷ 總時間；環狀植樹棵數＝間隔數；大數＝(和＋差) ÷ 2',
  'math-g6-negatives-quadrants': '數線越右越大；絕對值是與 0 的非負距離；四象限先看 x 左右再看 y 上下',
};

const ITEM_FORMULA_ZH_RULES: ReadonlyArray<readonly [RegExp, string]> = [
  [/^m-g6-prism-volume$/, '三角柱體積 ＝ 三角形底面積（底 × 高 ÷ 2）× 柱高'],
  [/^m-g6-cylinder-volume$/, '圓柱體積 ＝ 圓底面積（半徑 × 半徑 × 3.14）× 柱高'],
  [/^m-g6-prism-surface$/, '長方體表面積 ＝ 2 ×（長×寬 ＋ 長×高 ＋ 寬×高）'],
  [/^m-g6-scale-map$/, '實際長度 ＝ 圖上長度 × 比例尺分母（記得換算公尺／公里）'],
  [/^m-g6-sector-arc$/, '扇形弧長 ＝（2 × 半徑 × 3.14）×（圓心角 ÷ 360°）'],
  [/^m-g6-sector-area$/, '扇形面積 ＝（半徑 × 半徑 × 3.14）×（圓心角 ÷ 360°）'],
  [/^m-g6-circle-circum$/, '圓周長 ＝ 直徑 × 3.14 ＝ 2 × 半徑 × 3.14'],
  [/^m-g6-circle-area$/, '圓面積 ＝ 半徑 × 半徑 × 3.14'],
  [/^m-g6-tree-planting$/, '間隔數 ＝ 總長 ÷ 間距；兩端都種 ＋1、兩端都不種 −1'],
  [/^m-g6-age-gap$/, '兩人年齡差永遠不變：年齡差 ÷（倍數 − 1）＝ 當時較小者的年齡'],
  [/^m-g6-chicken-rabbit$/, '假設全都是 2 隻腳，用「多出的腳數 ÷ 2」求出 4 隻腳的數量'],
  [/^m-g6-solve-linear$/, '先用加減消去常數項，再除以係數求未知數 x'],
  [/^m-e2-area-triangle$/, '三角形面積 ＝（底 × 垂直高）÷ 2'],
  [/^m-e2-area-trapezoid$/, '梯形面積 ＝（上底 ＋ 下底）× 垂直高 ÷ 2'],
  [/^m-e2-area-parallelogram$|^m-e2-area-perp-height$/, '平行四邊形面積 ＝ 底 × 垂直高（只用 90° 垂直高，不乘斜邊）'],
];

function buildZhFormulaSkeleton(
  setId: string,
  item: MathSkillItem,
  strandFormulaZh: string,
  correctAnswer: string,
): string {
  let candidate: string | undefined;
  for (const [re, zhFormula] of ITEM_FORMULA_ZH_RULES) {
    if (re.test(item.id)) {
      candidate = zhFormula;
      break;
    }
  }
  if (!candidate) {
    candidate = SET_FORMULA_ZH[setId] ?? strandFormulaZh;
  }
  const masked = maskMathAnswer(candidate, correctAnswer);
  if (containsMathAnswerLeak(masked, correctAnswer) || /[?？]/.test(masked)) {
    return strandFormulaZh;
  }
  return masked;
}

/**
 * Builds a deterministic, strictly anti-spoiler 2-step coaching hint ladder
 * (Clue 1: Key Concept & Condition, Clue 2: Pre-Answer Formula Skeleton + Scratchpad Action).
 * Never surfaces post-answer worked explanations verbatim, eliminating worked-solution spoilers.
 */
export function buildMathCoachPlan(params: {
  setId: string;
  setTitle: string;
  item: MathSkillItem;
  promptText: string;
  correctAnswer: string;
  rawExplanation?: string;
}): MathCoachPlan {
  const { setId, setTitle, item, promptText, correctAnswer } = params;
  const strandMeta = STRAND_GUIDANCE[item.strand] ?? STRAND_GUIDANCE['word-problems'];

  const rawZhTerm =
    getMathZhTerm(setId, item.conceptTitle) ?? getMathZhTerm(setId) ?? setTitle;
  const maskedZhTerm = maskMathAnswer(rawZhTerm, correctAnswer);
  const safeZhTerm =
    containsMathAnswerLeak(maskedZhTerm, correctAnswer) || /[?？]/.test(maskedZhTerm)
      ? strandMeta.fallbackZh
      : maskedZhTerm;

  const maskedConceptTitle = maskMathAnswer(item.conceptTitle, correctAnswer);
  const safeConceptTitle =
    containsMathAnswerLeak(maskedConceptTitle, correctAnswer) || /[?？]/.test(maskedConceptTitle)
      ? strandMeta.fallbackEn
      : maskedConceptTitle;

  const maskedFormula = maskMathAnswer(item.conceptFormula, correctAnswer);
  const formulaSpoiled =
    containsMathAnswerLeak(maskedFormula, correctAnswer) ||
    /[?？]\s*[?？]/.test(maskedFormula) ||
    /^\s*[?？]/.test(maskedFormula);
  const safeFormulaEn = formulaSpoiled ? strandMeta.formulaEn : maskedFormula;
  const safeFormulaZh = buildZhFormulaSkeleton(setId, item, strandMeta.formulaZh, correctAnswer);

  const safeGuidanceEn = containsMathAnswerLeak(strandMeta.en, correctAnswer)
    ? 'Check the numbers, units, and question goal carefully before computing.'
    : strandMeta.en;
  const safeGuidanceZh = containsMathAnswerLeak(strandMeta.zh, correctAnswer)
    ? '先圈出題目裡的關鍵數字、單位與問題目標，再一步一步算！'
    : strandMeta.zh;

  const clue1En = `${safeConceptTitle} — ${safeGuidanceEn}`;
  const clue1Zh = `核心概念「${safeZhTerm}」：${safeGuidanceZh}`;

  const safeTipEn = containsMathAnswerLeak(strandMeta.scratchpadTipEn, correctAnswer)
    ? 'Use the scratchpad below to work out the numbers step by step!'
    : strandMeta.scratchpadTipEn;
  const safeTipZh = containsMathAnswerLeak(strandMeta.scratchpadTipZh, correctAnswer)
    ? '打開下方計算紙，一步一步列出算式算算看！'
    : strandMeta.scratchpadTipZh;

  const clue2En = `Formula: ${safeFormulaEn} — ${safeTipEn}`;
  const clue2Zh = `算式骨架：${safeFormulaZh} — ${safeTipZh}`;

  // Filter out any glossary pill whose English/Chinese label directly spoils the answer
  const safeGlossary = extractMathPromptGlossary(promptText).filter(
    (pair) =>
      !containsMathAnswerLeak(pair.en, correctAnswer) &&
      !containsMathAnswerLeak(pair.zh, correctAnswer),
  );

  return {
    zhTerm: safeZhTerm,
    clue1En,
    clue1Zh,
    clue2En,
    clue2Zh,
    glossaryPairs: safeGlossary,
  };
}
