/**
 * Taiwan 108 Curriculum Traditional Chinese Math Terminology Bridge
 * Maps all 56 built-in Math Quest Sets (plus granular concept keywords) to natural
 * Taiwanese elementary textbook terminology so bilingual students smoothly bridge
 * US Common Core and Taiwan Grade 2–6 → Junior High (國一) math.
 */

const SET_ID_TO_ZH_TERM: Record<string, string> = {
  // Grade 2 (tier 1) — questSetsPhase11
  'math-g2-place-value-100': '三位數與位值（百位／十位／個位）',
  'math-g2-regrouping-add-sub': '二位數進位加法與退位減法',
  'math-g2-skip-count-arrays': '連加、倍數與乘法陣列',
  'math-g2-shapes-halves': '平面圖形與平分（二分之一／四分之一）',
  'math-g2-picture-bar-data': '圖像表與長條圖',
  'math-g2-one-step-stories': '錢幣換算與一步驟應用題',

  // Grade 3 (tier 2) & foundational sets — questSets / questSetsExpansion / questSetsPhase2 / questSetsExpansion2
  'math-t1-arrays': '乘法陣列與九九乘法',
  'math-t1-fractions-intro': '分數概念與分數條',
  'math-t1-shapes': '長方形面積與周長初探',
  'math-t1-place-value': '萬以內位值與四捨五入概數',
  'math-t1-time-clock': '時刻判讀與經過時間',
  'math-t1-patterns': '數列規律與倍數關係',
  'math-t1-symmetry': '線對稱圖形與多邊形',
  'math-g3-estimation-10k': '萬以內概數估算與預算',
  'math-g3-circles-radius': '圓心、半徑與直徑',

  // Grade 3–4 (tier 2–3)
  'math-t2-division': '除法與乘除互逆關係',
  'math-t2-equiv-fractions': '等值分數與擴分／約分',
  'math-t2-area-perim-mix': '面積、周長與未知邊長',
  'math-t2-money': '錢幣計算與找零應用',
  'math-t2-angles-lines': '銳角／直角／鈍角與垂直平行',
  'math-t2-remainders': '有餘數的除法與無條件進入／捨去',
  'math-t2-mixed-numbers': '帶分數與假分數互換',

  // Grade 4 (tier 3)
  'math-t3-factors-primes': '因數、倍數與質數／合數',
  'math-t3-fraction-ops': '同分母分數加減運算',
  'math-t3-word-problems': '多步驟四則混合應用題',
  'math-t3-rounding-big': '大數四捨五入與無條件進入／捨去',
  'math-t3-units': '長度、重量與容量單位換算',
  'math-t3-two-digit-mult': '二位數乘以二位數直式乘法',
  'math-t3-frac-times-whole': '分數乘以整數',
  'math-g4-large-numbers-tw': '億以上大數（萬／億四位分節）',
  'math-g4-quadrilaterals': '四邊形家族（平行四邊形／菱形／梯形）',
  'math-g4-polygon-area': '三角形、平行四邊形與梯形面積',
  'math-g4-percent-pie': '百分率與圓形圖初探',

  // Grade 4–5 (tier 4)
  'math-t4-area-model': '面積模型乘法與分配律',
  'math-t4-decimals': '一位小數與十分位',
  'math-t4-pro-word-probs': '進階線段圖多步驟應用題',
  'math-t4-angle-measure': '量角器測角與角度加減',
  'math-t4-line-plots': '分數折線點圖與資料分析',
  'math-t4-coord-grid': '坐標平面與數對位置',
  'math-t4-decimal-ops': '二位小數與百分位運算',
  'math-g5-decimal-ops': '小數加減與小數乘法',
  'math-g5-unlike-fractions': '異分母分數通分與加減',
  'math-g5-volume-prisms': '長方體與正方體體積（立方公分）',
  'math-g5-order-of-ops': '整數四則運算順序（先乘除後加減）',
  'math-g5-coord-patterns': '坐標規律與數對關係',
  'math-g5-multi-step-ratios': '單位量、單價與多步驟比率問題',

  // Grade 6 (tier 5) — questSetsGrade6
  'math-g6-prime-factors': '質因數分解與指數記法',
  'math-g6-gcd-lcm': '最大公因數與最小公倍數',
  'math-g6-fraction-divide': '分數除以分數（倒數相乘）',
  'math-g6-decimal-divide': '小數除法與商的四捨五入',
  'math-g6-ratios-proportions': '比、比值與成正比',
  'math-g6-circles-sectors': '圓周長、圓面積與扇形面積（π ≈ 3.14）',
  'math-g6-speed-distance-time': '速率、距離與時間關係',
  'math-g6-prisms-cylinders': '柱體體積、表面積與縮圖比例尺',
  'math-g6-base-compare': '基準量、比較量與百分率折扣',
  'math-g6-algebra-patterns': '未知數列式（一元一次概念）與邏輯推理',
};

const CONCEPT_KEYWORD_ZH: ReadonlyArray<readonly [RegExp, string]> = [
  [/greatest common factor|\bgcf\b|\bgcd\b/i, '最大公因數（GCF）'],
  [/least common multiple|\blcm\b/i, '最小公倍數（LCM）'],
  [/prime factor/i, '質因數分解'],
  [/equivalent fraction/i, '等值分數'],
  [/mixed number|improper/i, '帶分數與假分數'],
  [/unlike fraction/i, '異分母分數通分加減'],
  [/divide.*fraction|fraction.*divis|reciprocal/i, '分數除法與倒數'],
  [/base\s*quantity|base\s*×\s*\(|percent.*discount|markup/i, '基準量與比較量（打折／加成）'],
  [/circumference/i, '圓周長（直徑 × 3.14）'],
  [/area\s*=\s*radius|circle.*area|sector/i, '圓面積與扇形面積（半徑 × 半徑 × 3.14）'],
  [/two copies.*parallelogram|triangle.*area|area.*triangle/i, '三角形面積：（底 × 高）÷ 2'],
  [/trapezoid.*area|area.*trapezoid|\(top\s*\+\s*bottom\)/i, '梯形面積：（上底＋下底）× 高 ÷ 2'],
  [/parallelogram.*area|area.*parallelogram|cut.*slide.*rectangle/i, '平行四邊形面積：底 × 高'],
  [/trapezoid/i, '梯形（只有一雙對邊平行）'],
  [/parallelogram/i, '平行四邊形（兩雙對邊分別平行）'],
  [/rhombus/i, '菱形（四邊等長、對邊平行）'],
  [/diameter|radius/i, '圓心、半徑與直徑（直徑＝2 × 半徑）'],
  [/pie chart|circle graph/i, '圓形圖與百分率'],
  [/unit rate|unit price/i, '單位量與單價'],
  [/distance\s*÷\s*speed|\bfind\s+(?:the\s+|elapsed\s+|total\s+)?time\b/i, '時間＝距離 ÷ 速率'],
  [/speed\s*×\s*time|\bfind\s+(?:the\s+|total\s+)?distance\b/i, '距離＝速率 × 時間'],
  [/\bspeed\b|distance\s*[÷=]/i, '速率＝距離 ÷ 時間'],
  [/order of operations|pemdas/i, '四則運算順序（括號優先、先乘除後加減）'],
  [/simplify.*ratio|simplest.*ratio/i, '最簡整數比'],
  [/\bratio\b|proportion/i, '比、比值與比例式'],
  [/surface area/i, '柱體表面積'],
  [/volume|prism|cylinder/i, '柱體體積（底面積 × 高）'],
  [/scale factor|scale map/i, '縮圖與比例尺'],
  [/coordinate/i, '坐標平面（橫軸 x, 縱軸 y）'],
  [/symmetry/i, '線對稱圖形與對稱軸'],
  [/perimeter/i, '周長與面積'],
  [/萬|億|billion|million/i, '台灣四位分節（萬／億）vs 英文三位分節'],
];

/**
 * Returns the Taiwan Traditional Chinese textbook term for a Math Quest Set / Concept Card.
 * Always falls back cleanly to the set-level mapping so all 56 built-in sets have a match.
 */
export function getMathZhTerm(setId: string, conceptTitle?: string): string | undefined {
  if (conceptTitle) {
    for (const [pattern, zhLabel] of CONCEPT_KEYWORD_ZH) {
      if (pattern.test(conceptTitle)) {
        return zhLabel;
      }
    }
  }
  return SET_ID_TO_ZH_TERM[setId];
}

export const MATH_ZH_TERM_MAP: Readonly<Record<string, string>> = SET_ID_TO_ZH_TERM;
