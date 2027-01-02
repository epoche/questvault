import type { DifficultyTier } from '../types';
import type {
  ExamChoice,
  ExamMode,
  ExamQuestion,
  ExamQuestionSourceReason,
} from './examTypes';
import { computeExamFingerprint } from './weeklyExamLedger';

export interface InlineTypoAnswer {
  charIndex?: number;
  replacement?: string;
}

/**
 * Parses integers, decimals, commas, negative numbers, simple fractions (`3/4`),
 * and mixed numbers (`1 1/2`) into a finite JS number. Returns `null` on invalid input.
 */
export function parseNumericValue(raw: string, expectedUnit?: string): number | null {
  if (typeof raw !== 'string') return null;
  let cleaned = raw.trim().replace(/,/g, '').replace(/−/g, '-').replace(/，/g, '');
  if (!cleaned) return null;

  if (expectedUnit) {
    const unitTrim = expectedUnit.trim();
    if (unitTrim && cleaned.toLowerCase().endsWith(unitTrim.toLowerCase())) {
      cleaned = cleaned.slice(0, cleaned.length - unitTrim.length).trim();
    }
  }
  // Strip common unit suffixes only if preceded by a digit (e.g. "24 cm", "15個")
  cleaned = cleaned.replace(/^(-?\d+(?:\s+\d+\/\d+|\.\d+|\/\d+)?)\s*(?:cm²|m²|cm³|m³|cm|mm|km|m|kg|g|ml|mL|L|°|%|元|顆|個|人|隻|枝|支|公分|公尺|公里|公克|公斤|平方公分|立方公分|毫升|公升|小時|分鐘|分|秒|天|歲|本|張|塊|條|杯|顆|包|盒|袋)$/i, '$1').trim();
  if (!cleaned) return null;

  // Mixed number: e.g. "-1 3/4" or "2 1/2"
  const mixed = cleaned.match(/^(-?)(\d+)\s+(\d+)\s*\/\s*(\d+)$/);
  if (mixed) {
    const sign = mixed[1] === '-' ? -1 : 1;
    const whole = Number(mixed[2]);
    const num = Number(mixed[3]);
    const den = Number(mixed[4]);
    if (!Number.isFinite(whole) || !Number.isFinite(num) || !Number.isFinite(den) || den === 0) {
      return null;
    }
    return sign * (whole + num / den);
  }

  // Simple fraction: e.g. "-3/4"
  const frac = cleaned.match(/^(-?\d+)\s*\/\s*(\d+)$/);
  if (frac) {
    const num = Number(frac[1]);
    const den = Number(frac[2]);
    if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) return null;
    return num / den;
  }

  // Plain integer or decimal
  if (/^-?\d+(?:\.\d+)?$/.test(cleaned)) {
    const val = Number(cleaned);
    return Number.isFinite(val) ? val : null;
  }

  return null;
}

/**
 * Checks whether a student's typed numeric/fraction input matches the canonical answer,
 * supporting equivalent representations (`3/4 === 0.75`, `1 1/2 === 1.5`, `1,200 === 1200`).
 */
export function isEquivalentNumericAnswer(
  typed: string | undefined,
  expected: string | undefined,
  unit?: string,
  tolerance = 1e-6,
): boolean {
  if (!typed || !expected) return false;
  const trimmedTyped = typed.trim();
  const trimmedExpected = expected.trim();
  if (!trimmedTyped || !trimmedExpected) return false;

  // Handle percentage explicitly: if expected has %, allow "75%" or "75" when unit is "%"
  const expectedPct = trimmedExpected.endsWith('%') || unit === '%';
  if (expectedPct) {
    const expNum = parseNumericValue(trimmedExpected.replace(/%$/, ''));
    const typedNoPct = trimmedTyped.replace(/%$/, '').trim();
    const typedNum = parseNumericValue(typedNoPct);
    if (expNum !== null && typedNum !== null) {
      return Math.abs(typedNum - expNum) <= tolerance;
    }
    return false;
  }

  const typedVal = parseNumericValue(trimmedTyped, unit);
  const expVal = parseNumericValue(trimmedExpected, unit);
  if (typedVal === null || expVal === null) return false;
  return Math.abs(typedVal - expVal) <= tolerance;
}

/** Exact set equality for `multi-select` exam items. */
export function isMultiSelectCorrect(
  picked: readonly number[] | undefined,
  expected: readonly number[] | undefined,
): boolean {
  if (!picked || !expected || expected.length === 0) return false;
  const a = Array.from(new Set(picked)).sort((x, y) => x - y);
  const b = Array.from(new Set(expected)).sort((x, y) => x - y);
  if (a.length !== b.length) return false;
  return a.every((v, i) => v === b[i]);
}

/** Exact sequence equality for `ordering` exam items. */
export function isOrderingCorrect(
  pickedOrder: readonly number[] | undefined,
  expectedOrder: readonly number[] | undefined,
): boolean {
  if (!pickedOrder || !expectedOrder || expectedOrder.length === 0) return false;
  if (pickedOrder.length !== expectedOrder.length) return false;
  return pickedOrder.every((v, i) => v === expectedOrder[i]);
}

/** Exact Hanzi location + replacement check for `inline-typo` exam items. */
export function isInlineTypoCorrect(
  picked: InlineTypoAnswer | undefined,
  q: Pick<ExamQuestion, 'inlineTypoWrongIndex' | 'inlineTypoCorrect'>,
): boolean {
  if (!picked || q.inlineTypoWrongIndex === undefined || !q.inlineTypoCorrect) return false;
  return (
    picked.charIndex === q.inlineTypoWrongIndex &&
    picked.replacement === q.inlineTypoCorrect
  );
}

const PURE_NUMERIC_CHOICE_RE =
  /^(-?\d+(?:,\d{3})*(?:\.\d+)?|-?\d+\s+\d+\/\d+|-?\d+\/\d+)(?:\s*(%|°|cm²|m²|cm³|m³|cm|mm|km|m|kg|g|mL|ml|L|ft|in|lb|oz|hr|hrs|min|mins|sec|元|顆|個|人|隻|公分|公尺|公里|公克|公斤|平方公分|立方公分|毫升|公升|小時|分鐘|分|秒|天|歲|本|張|塊|條|杯|包|盒|袋))?$/;

const CHOICE_DEPENDENT_MATH_PROMPT_RE =
  /\bwhich\b|下列|哪一?個|\bis\s+(?:even|odd|prime|composite|a\s+factor|a\s+multiple|smallest|largest|greatest|greater|smaller|closest)\b|simplest\s+form|lowest\s+terms|equivalent\s+to|equal\s+to|between\s+\d+\s+and\s+\d+/i;

/**
 * Safely converts an eligible pure-numeric Math MCQ into a `numeric-input` DOK 2 question
 * so students compute instead of guessing among 4 choices.
 * Returns `null` if the answer is non-numeric (e.g. text label, ratio, remainder, coordinate pair)
 * or if the prompt depends on selecting from multiple-choice options / specific fraction forms.
 */
export function tryConvertMathMcqToNumericInput(q: ExamQuestion): ExamQuestion | null {
  if (q.subjectTag !== 'math' || q.format !== 'mcq') return null;
  if (!q.choices || q.correctIndex === undefined) return null;
  if (CHOICE_DEPENDENT_MATH_PROMPT_RE.test(q.prompt)) return null;
  const correctChoice = q.choices[q.correctIndex];
  if (!correctChoice) return null;
  const rawLabel = correctChoice.label.trim();
  // Reject currency prefixes, remainders, ratios, multiple answers, inequalities
  if (/[$R:=<>]|\bor\b|\band\b/i.test(rawLabel)) return null;
  const m = rawLabel.match(PURE_NUMERIC_CHOICE_RE);
  if (!m) return null;
  const numPart = m[1].replace(/,/g, '').trim();
  const unitPart = m[2]?.trim();
  if (parseNumericValue(numPart) === null) return null;

  return {
    ...q,
    format: 'numeric-input',
    numericAnswer: numPart,
    ...(unitPart ? { numericUnit: unitPart } : {}),
    numericTolerance: 1e-6,
    choices: undefined,
    correctIndex: undefined,
  };
}

interface MultiSelectSeed {
  id: string;
  format: 'multi-select';
  subjectTag: 'science' | 'social';
  tier: DifficultyTier;
  pool: 'A' | 'B';
  prompt: string;
  promptZhuyin: string;
  reviewHint: string;
  choices: [string, string, string, string];
  correctIndices: number[];
  explanation: string;
}

interface OrderingSeed {
  id: string;
  format: 'ordering';
  subjectTag: 'science' | 'social' | 'chinese';
  tier: DifficultyTier;
  pool: 'A' | 'B';
  prompt: string;
  promptZhuyin: string;
  reviewHint: string;
  /** Items listed in the EXACT correct sequential order (shuffled deterministically when built) */
  orderedSteps: string[];
  explanation: string;
}

interface InlineTypoSeed {
  id: string;
  format: 'inline-typo';
  subjectTag: 'chinese';
  tier: DifficultyTier;
  pool: 'A' | 'B';
  prompt: string;
  promptZhuyin: string;
  reviewHint: string;
  sentence: string;
  wrongChar: string;
  correctChar: string;
  choices: [string, string, string, string];
  explanation: string;
}

export type DokExamSeed = MultiSelectSeed | OrderingSeed | InlineTypoSeed;

const INLINE_TYPO_PROMPT = '【點選改錯字】請先點選句中的錯別字，再選出正確國字：';
const INLINE_TYPO_PROMPT_ZHUYIN =
  'ㄉㄧㄢˇ ㄒㄩㄢˇ ㄍㄞˇ ㄘㄨㄛˋ ㄗˋ ㄑㄧㄥˇ ㄒㄧㄢ ㄉㄧㄢˇ ㄒㄩㄢˇ ㄐㄩˋ ㄓㄨㄥ ˙ㄉㄜ ㄘㄨㄛˋ ㄅㄧㄝˊ ㄗˋ ㄗㄞˋ ㄒㄩㄢˇ ㄔㄨ ㄓㄥˋ ㄑㄩㄝˋ ㄍㄨㄛˊ ㄗˋ';

export const DOK_MULTI_FORMAT_EXAM_BANK: readonly DokExamSeed[] = [
  // ── 12 MULTI-SELECT (Science & Social, Pool A & B, Tiers 2–5) ──────────────
  {
    id: 'dok-ms-sci-1a',
    format: 'multi-select',
    subjectTag: 'science',
    tier: 2,
    pool: 'A',
    prompt: '【複選】下列哪些物質在一般情況下容易導電？',
    promptZhuyin:
      'ㄈㄨˋ ㄒㄩㄢˇ ㄒㄧㄚˋ ㄌㄧㄝˋ ㄋㄚˇ ㄒㄧㄝ ㄨˋ ㄓˊ ㄗㄞˋ ㄧ ㄅㄢ ㄑㄧㄥˊ ㄎㄨㄤˋ ㄒㄧㄚˋ ㄖㄨㄥˊ ㄧˋ ㄉㄠˇ ㄉㄧㄢˋ',
    reviewHint: '金屬材質（如銅、鐵）和含鹽水溶液容易導電，塑膠與木頭是絕緣體。',
    choices: ['銅線', '塑膠尺', '鐵釘', '乾燥木棒'],
    correctIndices: [0, 2],
    explanation: '銅線與鐵釘屬於金屬導體，容易導電；塑膠尺與乾燥木棒屬於絕緣體。',
  },
  {
    id: 'dok-ms-sci-1b',
    format: 'multi-select',
    subjectTag: 'science',
    tier: 2,
    pool: 'B',
    prompt: '【複選】下列哪些物品會被磁鐵明顯吸引？',
    promptZhuyin:
      'ㄈㄨˋ ㄒㄩㄢˇ ㄒㄧㄚˋ ㄌㄧㄝˋ ㄋㄚˇ ㄒㄧㄝ ㄨˋ ㄆㄧㄣˇ ㄏㄨㄟˋ ㄅㄟˋ ㄘˊ ㄊㄧㄝˇ ㄇㄧㄥˊ ㄒㄧㄢˇ ㄒㄧ ㄧㄣˇ',
    reviewHint: '磁鐵只明顯吸引鐵、鈷、鎳等磁性金屬，鋁和橡皮擦不會被吸引。',
    choices: ['鐵製迴紋針', '橡皮擦', '鐵製螺絲釘', '純鋁罐'],
    correctIndices: [0, 2],
    explanation: '鐵製迴紋針與鐵製螺絲釘含鐵磁性會被磁鐵吸引；橡皮擦與純鋁罐不會被磁鐵吸引。',
  },
  {
    id: 'dok-ms-sci-2a',
    format: 'multi-select',
    subjectTag: 'science',
    tier: 3,
    pool: 'A',
    prompt: '【複選】植物進行光合作用時，主要需要下列哪些條件或原料？',
    promptZhuyin:
      'ㄈㄨˋ ㄒㄩㄢˇ ㄓˊ ㄨˋ ㄐㄧㄣˋ ㄒㄧㄥˊ ㄍㄨㄤ ㄏㄜˊ ㄗㄨㄛˋ ㄩㄥˋ ㄕˊ ㄓㄨˇ ㄧㄠˋ ㄒㄩ ㄧㄠˋ ㄒㄧㄚˋ ㄌㄧㄝˋ ㄋㄚˇ ㄒㄧㄝ ㄊㄧㄠˊ ㄐㄧㄢˋ ㄏㄨㄛˋ ㄩㄢˊ ㄌㄧㄠˋ',
    reviewHint: '光合作用需要陽光、水分與二氧化碳，並會產生氧氣與養分。',
    choices: ['陽光', '水分', '二氧化碳', '土壤裡的塑膠粒'],
    correctIndices: [0, 1, 2],
    explanation: '植物葉綠體利用陽光、水分與二氧化碳進行光合作用，製造葡萄糖並釋放氧氣。',
  },
  {
    id: 'dok-ms-sci-2b',
    format: 'multi-select',
    subjectTag: 'science',
    tier: 3,
    pool: 'B',
    prompt: '【複選】在進行「陽光是否影響綠豆發芽」實驗時，下列哪些屬於必須保持相同的控制變因？',
    promptZhuyin:
      'ㄈㄨˋ ㄒㄩㄢˇ ㄗㄞˋ ㄐㄧㄣˋ ㄒㄧㄥˊ ㄧㄤˊ ㄍㄨㄤ ㄕˋ ㄈㄡˇ ㄧㄥˇ ㄒㄧㄤˇ ㄌㄩˋ ㄉㄡˋ ㄈㄚ ㄧㄚˊ ㄕˊ ㄧㄢˋ ㄕˊ ㄒㄧㄚˋ ㄌㄧㄝˋ ㄋㄚˇ ㄒㄧㄝ ㄕㄨˇ ㄩˊ ㄅㄧˋ ㄒㄩ ㄅㄠˇ ㄔˊ ㄒㄧㄤ ㄊㄨㄥˊ ˙ㄉㄜ ㄎㄨㄥˋ ㄓˋ ㄅㄧㄢˋ ㄧㄣ',
    reviewHint: '「陽光有無」是唯一要改變的操縱變因，其餘水分、溫度、綠豆顆數都要相同。',
    choices: ['每天澆的水量', '綠豆的品種與顆數', '是否放在陽光下照光', '周圍室溫'],
    correctIndices: [0, 1, 3],
    explanation: '實驗目的是測「陽光」，所以照光與否是操縱變因；水量、綠豆顆數與室溫都必須保持相同（控制變因）。',
  },
  {
    id: 'dok-ms-sci-3a',
    format: 'multi-select',
    subjectTag: 'science',
    tier: 4,
    pool: 'A',
    prompt: '【複選】下列哪些能源屬於可補充的再生能源？',
    promptZhuyin:
      'ㄈㄨˋ ㄒㄩㄢˇ ㄒㄧㄚˋ ㄌㄧㄝˋ ㄋㄚˇ ㄒㄧㄝ ㄋㄥˊ ㄩㄢˊ ㄕㄨˇ ㄩˊ ㄎㄜˇ ㄅㄨˇ ㄔㄨㄥ ˙ㄉㄜ ㄗㄞˋ ㄕㄥ ㄋㄥˊ ㄩㄢˊ',
    reviewHint: '太陽能、風力、水力可自然循環補充；煤炭與石油屬化石燃料。',
    choices: ['太陽能', '風力發電', '煤炭', '水力發電'],
    correctIndices: [0, 1, 3],
    explanation: '太陽能、風力與水力可由自然界持續補充，屬於再生能源；煤炭屬於不可再生化石燃料。',
  },
  {
    id: 'dok-ms-sci-3b',
    format: 'multi-select',
    subjectTag: 'science',
    tier: 5,
    pool: 'B',
    prompt: '【複選】地球自轉與公轉會帶來自然現象，下列哪些主要與「地球公轉與地軸傾斜」有關？',
    promptZhuyin:
      'ㄈㄨˋ ㄒㄩㄢˇ ㄉㄧˋ ㄑㄧㄡˊ ㄗˋ ㄓㄨㄢˋ ㄩˇ ㄍㄨㄥ ㄓㄨㄢˋ ㄏㄨㄟˋ ㄉㄞˋ ㄌㄞˊ ㄗˋ ㄖㄢˊ ㄒㄧㄢˋ ㄒㄧㄤˋ ㄒㄧㄚˋ ㄌㄧㄝˋ ㄋㄚˇ ㄒㄧㄝ ㄓㄨˇ ㄧㄠˋ ㄩˇ ㄉㄧˋ ㄑㄧㄡˊ ㄍㄨㄥ ㄓㄨㄢˋ ㄩˇ ㄉㄧˋ ㄓㄡˊ ㄑㄧㄥ ㄒㄧㄝˊ ㄧㄡˇ ㄍㄨㄢ',
    reviewHint: '日夜交替是地球自轉造成；四季更替與夏長冬短則是公轉＋地軸傾斜 23.5° 造成。',
    choices: ['春夏秋冬四季交替', '一天內的白天與黑夜交替', '夏季白天較長、冬季白天較短', '不同季節正午太陽仰角不同'],
    correctIndices: [0, 2, 3],
    explanation: '地球公轉搭配地軸傾斜 23.5° 造成四季更替、晝夜長短變化與正午太陽仰角改變；日夜交替則是地球自轉所致。',
  },
  {
    id: 'dok-ms-soc-1a',
    format: 'multi-select',
    subjectTag: 'social',
    tier: 3,
    pool: 'A',
    prompt: '【複選】下列哪些做法能有效減少海洋塑膠垃圾並保護海洋生物？',
    promptZhuyin:
      'ㄈㄨˋ ㄒㄩㄢˇ ㄒㄧㄚˋ ㄌㄧㄝˋ ㄋㄚˇ ㄒㄧㄝ ㄗㄨㄛˋ ㄈㄚˇ ㄋㄥˊ ㄧㄡˇ ㄒㄧㄠˋ ㄐㄧㄢˇ ㄕㄠˇ ㄏㄞˇ ㄧㄤˊ ㄙㄨˋ ㄐㄧㄠ ㄌㄜˋ ㄙㄜˋ ㄅㄧㄥˋ ㄅㄠˇ ㄏㄨˋ ㄏㄞˇ ㄧㄤˊ ㄕㄥ ㄨˋ',
    reviewHint: '從源頭減塑（環保杯袋）與淨灘分類做起，切勿隨意丟棄吸管。',
    choices: ['自備環保水壺與購物袋', '把用完的塑膠吸管留在沙灘上', '參與社區淨灘並確實資源回收', '減少購買過度包裝的免洗餐具'],
    correctIndices: [0, 2, 3],
    explanation: '自備環保用品、減少免洗塑膠並確實回收與淨灘，都能有效減少塑膠流入海洋危害海龜與魚類。',
  },
  {
    id: 'dok-ms-soc-1b',
    format: 'multi-select',
    subjectTag: 'social',
    tier: 3,
    pool: 'B',
    prompt: '【複選】下列哪些縣市屬於台灣的六都直轄市？',
    promptZhuyin:
      'ㄈㄨˋ ㄒㄩㄢˇ ㄒㄧㄚˋ ㄌㄧㄝˋ ㄋㄚˇ ㄒㄧㄝ ㄒㄧㄢˋ ㄕˋ ㄕㄨˇ ㄩˊ ㄊㄞˊ ㄨㄢ ˙ㄉㄜ ㄌㄧㄡˋ ㄉㄨ ㄓˊ ㄒㄧㄚˊ ㄕˋ',
    reviewHint: '台灣六都由北到南為：台北、新北、桃園、台中、台南、高雄。',
    choices: ['台北市', '台中市', '花蓮縣', '高雄市'],
    correctIndices: [0, 1, 3],
    explanation: '台灣六都為台北、新北、桃園、台中、台南、高雄；花蓮縣屬於縣，非直轄市。',
  },
  {
    id: 'dok-ms-soc-2a',
    format: 'multi-select',
    subjectTag: 'social',
    tier: 4,
    pool: 'A',
    prompt: '【複選】下列哪些行動符合節約用電與減碳原則？',
    promptZhuyin:
      'ㄈㄨˋ ㄒㄩㄢˇ ㄒㄧㄚˋ ㄌㄧㄝˋ ㄋㄚˇ ㄒㄧㄝ ㄒㄧㄥˊ ㄉㄨㄥˋ ㄈㄨˊ ㄏㄜˊ ㄐㄧㄝˊ ㄩㄝ ㄩㄥˋ ㄉㄧㄢˋ ㄩˇ ㄐㄧㄢˇ ㄊㄢˋ ㄩㄢˊ ㄗㄜˊ',
    reviewHint: '冷氣設在 26–28°C 搭配電風扇、隨手關燈與多搭大眾運輸都省電減碳。',
    choices: ['冷氣設定 26–28°C 並搭配電風扇', '離開房間隨手關燈', '沒人在家時把所有電器保持開機', '短程優先步行或搭乘捷運公車'],
    correctIndices: [0, 1, 3],
    explanation: '冷氣適溫搭配電扇、隨手關燈與搭乘大眾運輸工具，都能有效降低用電量與碳排放。',
  },
  {
    id: 'dok-ms-soc-2b',
    format: 'multi-select',
    subjectTag: 'social',
    tier: 4,
    pool: 'B',
    prompt: '【複選】發生地震時，下列哪些避難與防震動作是正確的？',
    promptZhuyin:
      'ㄈㄨˋ ㄒㄩㄢˇ ㄈㄚ ㄕㄥ ㄉㄧˋ ㄓㄣˋ ㄕˊ ㄒㄧㄚˋ ㄌㄧㄝˋ ㄋㄚˇ ㄒㄧㄝ ㄅㄧˋ ㄋㄢˋ ㄩˇ ㄈㄤˊ ㄓㄣˋ ㄉㄨㄥˋ ㄗㄨㄛˋ ㄕˋ ㄓㄥˋ ㄑㄩㄝˋ ˙ㄉㄜ',
    reviewHint: '地震口訣「趴下、掩護、穩住」，千萬不要搭電梯！',
    choices: ['立即趴下、掩護頭頸並穩住桌腳', '馬上搭乘電梯衝到一樓', '遠離大片玻璃窗與高聳書櫃', '等搖晃停止後再依路線安全疏散'],
    correctIndices: [0, 2, 3],
    explanation: '地震時應採取「趴下、掩護、穩住」並遠離玻璃與櫃子，搖晃停止後才疏散，絕不可搭乘電梯以免受困。',
  },
  {
    id: 'dok-ms-soc-3a',
    format: 'multi-select',
    subjectTag: 'social',
    tier: 5,
    pool: 'A',
    prompt: '【複選】關於台灣河川的特色，下列哪些敘述正確？',
    promptZhuyin:
      'ㄈㄨˋ ㄒㄩㄢˇ ㄍㄨㄢ ㄩˊ ㄊㄞˊ ㄨㄢ ㄏㄜˊ ㄔㄨㄢ ˙ㄉㄜ ㄊㄜˋ ㄙㄜˋ ㄒㄧㄚˋ ㄌㄧㄝˋ ㄋㄚˇ ㄒㄧㄝ ㄒㄩˋ ㄕㄨˋ ㄓㄥˋ ㄑㄩㄝˋ',
    reviewHint: '台灣山高坡陡且面積不大，所以河川大多短小湍急、雨旱季水量懸殊。',
    choices: ['河川大多坡陡流急、長度較短', '受季風與颱風影響，豐水期與枯水期水量差異大', '全台灣最長的河川是濁水溪', '每條台灣河川全年都能航行大型貨輪'],
    correctIndices: [0, 1, 2],
    explanation: '台灣地形中央山脈高聳，河川短促湍急且水量隨季節變化大，最長河川為濁水溪，因此不利大型貨輪航運。',
  },
  {
    id: 'dok-ms-soc-3b',
    format: 'multi-select',
    subjectTag: 'social',
    tier: 5,
    pool: 'B',
    prompt: '【複選】下列哪些選項屬於聯合國《兒童權利公約》強調的基本權利？',
    promptZhuyin:
      'ㄈㄨˋ ㄒㄩㄢˇ ㄒㄧㄚˋ ㄌㄧㄝˋ ㄋㄚˇ ㄒㄧㄝ ㄒㄩㄢˇ ㄒㄧㄤˋ ㄕㄨˇ ㄩˊ ㄌㄧㄢˊ ㄏㄜˊ ㄍㄨㄛˊ ㄦˊ ㄊㄨㄥˊ ㄑㄩㄢˊ ㄌㄧˋ ㄍㄨㄥ ㄩㄝ ㄑㄧㄤˊ ㄉㄧㄠˋ ˙ㄉㄜ ㄐㄧ ㄅㄣˇ ㄑㄩㄢˊ ㄌㄧˋ',
    reviewHint: 'CRC 保障兒童生存權、受教育與發展權、受保護權與表意參與權。',
    choices: ['接受適當教育與健康成長的發展權', '對影響自己的事務表達意見的表意權', '免受暴力與不當對待的受保護權', '10 歲就必須全職進工廠工作'],
    correctIndices: [0, 1, 2],
    explanation: '《兒童權利公約》（CRC）核心保障生存、發展、受保護與表意參與四大權利，禁止剝削童工。',
  },

  // ── 12 ORDERING (History / Science Inquiry / Paragraph Structure, Pool A & B) ──
  {
    id: 'dok-ord-soc-1a',
    format: 'ordering',
    subjectTag: 'social',
    tier: 4,
    pool: 'A',
    prompt: '【排序】請依時間先後，排列台灣歷史上的重要時期：',
    promptZhuyin:
      'ㄆㄞˊ ㄒㄩˋ ㄑㄧㄥˇ ㄧ ㄕˊ ㄐㄧㄢ ㄒㄧㄢ ㄏㄡˋ ㄆㄞˊ ㄌㄧㄝˋ ㄊㄞˊ ㄨㄢ ㄌㄧˋ ㄕˇ ㄕㄤˋ ˙ㄉㄜ ㄓㄨㄥˋ ㄧㄠˋ ㄕˊ ㄑㄧˊ',
    reviewHint: '由古到今：荷西時期 → 明鄭時期 → 清領時期 → 日治時期。',
    orderedSteps: ['荷西時期', '明鄭時期', '清領時期', '日治時期'],
    explanation: '台灣歷史重要分期順序為：史前 → 荷西（17 世紀初）→ 明鄭 → 清領 → 日治（1895–1945）→ 戰後中華民國。',
  },
  {
    id: 'dok-ord-sci-1a',
    format: 'ordering',
    subjectTag: 'science',
    tier: 2,
    pool: 'A',
    prompt: '【排序】請依溫度由低到高，排列水的三態變化順序：',
    promptZhuyin:
      'ㄆㄞˊ ㄒㄩˋ ㄑㄧㄥˇ ㄧ ㄨㄣ ㄉㄨˋ ㄧㄡˊ ㄉㄧ ㄉㄠˋ ㄍㄠ ㄆㄞˊ ㄌㄧㄝˋ ㄕㄨㄟˇ ˙ㄉㄜ ㄙㄢ ㄊㄞˋ ㄅㄧㄢˋ ㄏㄨㄚˋ ㄕㄨㄣˋ ㄒㄩˋ',
    reviewHint: '結冰成固態 → 融化成液態水 → 加熱沸騰變水蒸氣（氣態）。',
    orderedSteps: ['冰塊（固態）', '液態水', '水蒸氣（氣態）'],
    explanation: '水隨溫度升高由固態冰塊（0°C 以下）融化為液態水，加熱到 100°C 沸騰成為氣態水蒸氣。',
  },
  {
    id: 'dok-ord-sci-2b',
    format: 'ordering',
    subjectTag: 'science',
    tier: 3,
    pool: 'B',
    prompt: '【排序】科學家進行實驗探究時，最合理的標準步驟順序為何？',
    promptZhuyin:
      'ㄆㄞˊ ㄒㄩˋ ㄎㄜ ㄒㄩㄝˊ ㄐㄧㄚ ㄐㄧㄣˋ ㄒㄧㄥˊ ㄕˊ ㄧㄢˋ ㄊㄢˋ ㄐㄧㄡˋ ㄕˊ ㄗㄨㄟˋ ㄏㄜˊ ㄌㄧˇ ˙ㄉㄜ ㄅㄧㄠ ㄓㄨㄣˇ ㄅㄨˋ ㄗㄡˋ ㄕㄨㄣˋ ㄒㄩˋ ㄨㄟˊ ㄏㄜˊ',
    reviewHint: '先觀察提問 → 提出假說 → 設計並執行實驗 → 分析數據得出結論。',
    orderedSteps: ['觀察現象並提出問題', '根據知識形成假說', '控制變因並進行實驗記錄', '分析數據並得出結論'],
    explanation: '科學探究的標準流程是：觀察提問 → 提出假說 → 實驗驗證與記錄 → 分析結論。',
  },
  {
    id: 'dok-ord-sci-3a',
    format: 'ordering',
    subjectTag: 'science',
    tier: 2,
    pool: 'A',
    prompt: '【排序】請依自然生長先後，排列開花植物的生命週期：',
    promptZhuyin:
      'ㄆㄞˊ ㄒㄩˋ ㄑㄧㄥˇ ㄧ ㄗˋ ㄖㄢˊ ㄕㄥ ㄓㄤˇ ㄒㄧㄢ ㄏㄡˋ ㄆㄞˊ ㄌㄧㄝˋ ㄎㄞ ㄏㄨㄚ ㄓˊ ㄨˋ ˙ㄉㄜ ㄕㄥ ㄇㄧㄥˋ ㄓㄡ ㄑㄧˊ',
    reviewHint: '種子先發芽長葉，再開花授粉，最後結果實產生新種子。',
    orderedSteps: ['種子吸水發芽', '長出根、莖與葉子', '開花並完成授粉', '結出果實與新種子'],
    explanation: '開花植物的一生為：種子發芽 → 幼苗成長長葉 → 開花授粉 → 結果實傳承下一代。',
  },
  {
    id: 'dok-ord-zh-1a',
    format: 'ordering',
    subjectTag: 'chinese',
    tier: 4,
    pool: 'A',
    prompt: '【排序】請將這篇記敘文的四個段落，依「起、承、轉、合」順序排列：',
    promptZhuyin:
      'ㄆㄞˊ ㄒㄩˋ ㄑㄧㄥˇ ㄐㄧㄤ ㄓㄜˋ ㄆㄧㄢ ㄐㄧˋ ㄒㄩˋ ㄨㄣˊ ˙ㄉㄜ ㄙˋ ˙ㄍㄜ ㄉㄨㄢˋ ㄌㄨㄛˋ ㄧ ㄑㄧˇ ㄔㄥˊ ㄓㄨㄢˇ ㄏㄜˊ ㄕㄨㄣˋ ㄒㄩˋ ㄆㄞˊ ㄌㄧㄝˋ',
    reviewHint: '先交代出發時間地點，接著順利爬山，再遇到突發陣雨轉折，最後雨過天青收尾。',
    orderedSteps: [
      '週末清晨，全家背起背包出發挑戰象山步道。',
      '一開始大家說說笑笑，沿途還看見松鼠在樹梢跳躍。',
      '爬到一半突然下起午後陣雨，階梯變得溼滑難行。',
      '我們互相提醒小心踩穩，終於在雨後看見彩虹與台北夜景！',
    ],
    explanation: '記敘文四段結構先點出時間地點（起）、鋪陳經過（承）、加入意外波折（轉），最後收束成長與感動（合）。',
  },
  {
    id: 'dok-ord-soc-2b',
    format: 'ordering',
    subjectTag: 'social',
    tier: 5,
    pool: 'B',
    prompt: '【排序】請依歷史發生先後，排列台灣近代重大事件：',
    promptZhuyin:
      'ㄆㄞˊ ㄒㄩˋ ㄑㄧㄥˇ ㄧ ㄌㄧˋ ㄕˇ ㄈㄚ ㄕㄥ ㄒㄧㄢ ㄏㄡˋ ㄆㄞˊ ㄌㄧㄝˋ ㄊㄞˊ ㄨㄢ ㄐㄧㄣˋ ㄉㄞˋ ㄓㄨㄥˋ ㄉㄚˋ ㄕˋ ㄐㄧㄢˋ',
    reviewHint: '先清末牡丹社與馬關條約，接著日治時期霧社事件，最後戰後全民健保開辦。',
    orderedSteps: ['牡丹社事件', '簽訂馬關條約', '霧社事件', '開辦全民健康保險'],
    explanation: '依年份先後為：1874 牡丹社事件 → 1895 馬關條約割台 → 1930 霧社事件 → 1995 全民健保上路。',
  },
  {
    id: 'dok-ord-sci-4b',
    format: 'ordering',
    subjectTag: 'science',
    tier: 3,
    pool: 'B',
    prompt: '【排序】在北半球晴朗的一天，請依時間先後排列太陽在天空中的位置：',
    promptZhuyin:
      'ㄆㄞˊ ㄒㄩˋ ㄗㄞˋ ㄅㄟˇ ㄅㄢˋ ㄑㄧㄡˊ ㄑㄧㄥˊ ㄌㄤˇ ˙ㄉㄜ ㄧ ㄊㄧㄢ ㄑㄧㄥˇ ㄧ ㄕˊ ㄐㄧㄢ ㄒㄧㄢ ㄏㄡˋ ㄆㄞˊ ㄌㄧㄝˋ ㄊㄞˋ ㄧㄤˊ ㄗㄞˋ ㄊㄧㄢ ㄎㄨㄥ ㄓㄨㄥ ˙ㄉㄜ ㄨㄟˋ ㄓˋ',
    reviewHint: '太陽由東方升起，正午升到最高點，傍晚從西方落下。',
    orderedSteps: ['清晨從東方低空升起', '上午漸漸升高移向偏南天空', '正午到達一天中最高仰角', '傍晚從西方緩緩落下'],
    explanation: '因地球由西向東自轉，我們在地面看見太陽東升、正午最高、西落。',
  },
  {
    id: 'dok-ord-sci-5a',
    format: 'ordering',
    subjectTag: 'science',
    tier: 4,
    pool: 'A',
    prompt: '【排序】請依自然界水循環形成降雨的過程，排列正確順序：',
    promptZhuyin:
      'ㄆㄞˊ ㄒㄩˋ ㄑㄧㄥˇ ㄧ ㄗˋ ㄖㄢˊ ㄐㄧㄝˋ ㄕㄨㄟˇ ㄒㄩㄣˊ ㄏㄨㄢˊ ㄒㄧㄥˊ ㄔㄥˊ ㄐㄧㄤˋ ㄩˇ ˙ㄉㄜ ㄍㄨㄛˋ ㄔㄥˊ ㄆㄞˊ ㄌㄧㄝˋ ㄓㄥˋ ㄑㄩㄝˋ ㄕㄨㄣˋ ㄒㄩˋ',
    reviewHint: '太陽蒸發水氣 → 高空遇冷凝結成雲 → 小水滴變重落下成雨 → 匯流回海洋。',
    orderedSteps: ['陽光照射使地表水蒸發上升', '水蒸氣在高空遇冷凝結成雲', '雲中水滴聚合變重降下雨水', '雨水流經河川再次匯回大海'],
    explanation: '水循環依序為：蒸發 → 凝結成雲 → 降雨 → 徑流回海洋，循環不息。',
  },
  {
    id: 'dok-ord-sci-6b',
    format: 'ordering',
    subjectTag: 'science',
    tier: 4,
    pool: 'B',
    prompt: '【排序】使用石蕊試紙檢驗未知水溶液酸鹼性時，請排列正確操作步驟：',
    promptZhuyin:
      'ㄆㄞˊ ㄒㄩˋ ㄕˇ ㄩㄥˋ ㄕˊ ㄖㄨㄟˇ ㄕˋ ㄓˇ ㄐㄧㄢˇ ㄧㄢˋ ㄨㄟˋ ㄓ ㄕㄨㄟˇ ㄖㄨㄥˊ ㄧㄝˋ ㄙㄨㄢ ㄐㄧㄢˇ ㄒㄧㄥˋ ㄕˊ ㄑㄧㄥˇ ㄆㄞˊ ㄌㄧㄝˋ ㄓㄥˋ ㄑㄩㄝˋ ㄘㄠ ㄗㄨㄛˋ ㄅㄨˋ ㄗㄡˋ',
    reviewHint: '先準備紅藍兩種試紙 → 用乾淨滴管滴上少量液體 → 同時觀察兩張試紙變色 → 記錄酸中鹼結果。',
    orderedSteps: ['準備乾淨的紅色與藍色石蕊試紙', '用乾淨滴管吸取少量待測水溶液滴在試紙上', '同時觀察紅藍兩張試紙的顏色變化', '依變色結果判定並記錄酸性、中性或鹼性'],
    explanation: '檢驗酸鹼必須同時使用紅、藍石蕊試紙並以乾淨滴管沾取，避免交叉汙染。',
  },
  {
    id: 'dok-ord-zh-2b',
    format: 'ordering',
    subjectTag: 'chinese',
    tier: 5,
    pool: 'B',
    prompt: '【排序】請將這四句話依「提出觀點、舉例說明、轉折反思、總結呼籲」排成通順短文：',
    promptZhuyin:
      'ㄆㄞˊ ㄒㄩˋ ㄑㄧㄥˇ ㄐㄧㄤ ㄓㄜˋ ㄙˋ ㄐㄩˋ ㄏㄨㄚˋ ㄧ ㄊㄧˊ ㄔㄨ ㄍㄨㄢ ㄉㄧㄢˇ ㄐㄩˇ ㄌㄧˋ ㄕㄨㄛ ㄇㄧㄥˊ ㄓㄨㄢˇ ㄓㄜˊ ㄈㄢˇ ㄙ ㄗㄨㄥˇ ㄐㄧㄝˊ ㄏㄨ ㄩˋ ㄆㄞˊ ㄔㄥˊ ㄊㄨㄥ ㄕㄨㄣˋ ㄉㄨㄢˇ ㄨㄣˊ',
    reviewHint: '先亮出主張，再舉例，接著用「然而」轉折，最後用「因此」總結呼籲。',
    orderedSteps: [
      '每天固定閱讀二十分鐘，是培養思考力最好的習慣。',
      '例如讀完科普雜誌後，我學會用實驗證據判斷網路傳言。',
      '然而，如果只看短影音卻不靜心閱讀，很難深入理解複雜問題。',
      '因此，讓我們今晚就放下平板，翻開一本好書吧！',
    ],
    explanation: '議論文常見結構為：提出論點 → 舉出實例 → 反面轉折（然而）→ 總結呼籲（因此）。',
  },
  {
    id: 'dok-ord-soc-3a',
    format: 'ordering',
    subjectTag: 'social',
    tier: 3,
    pool: 'A',
    prompt: '【排序】落實環保減廢時，請依最優先到最後的處理順序排列：',
    promptZhuyin:
      'ㄆㄞˊ ㄒㄩˋ ㄌㄨㄛˋ ㄕˊ ㄏㄨㄢˊ ㄅㄠˇ ㄐㄧㄢˇ ㄈㄟˋ ㄕˊ ㄑㄧㄥˇ ㄧ ㄗㄨㄟˋ ㄧㄡ ㄒㄧㄢ ㄉㄠˋ ㄗㄨㄟˋ ㄏㄡˋ ˙ㄉㄜ ㄔㄨˇ ㄌㄧˇ ㄕㄨㄣˋ ㄒㄩˋ ㄆㄞˊ ㄌㄧㄝˋ',
    reviewHint: '環保 3R 原則：Reduce（源頭減量）最優先 → Reuse（重複使用）→ Recycle（分類回收）→ 焚化掩埋。',
    orderedSteps: ['源頭減量（少買不必要的免洗包裝）', '重複使用（自備環保杯與舊物再利用）', '資源回收（洗淨分類交給回收車）', '無法回收才送入一般垃圾處理'],
    explanation: '環保減廢最高原則是「源頭減量＞重複使用＞資源回收＞最終處理」。',
  },
  {
    id: 'dok-ord-soc-4b',
    format: 'ordering',
    subjectTag: 'social',
    tier: 3,
    pool: 'B',
    prompt: '【排序】請依台灣島由北到南的地理位置，排列這四座城市：',
    promptZhuyin:
      'ㄆㄞˊ ㄒㄩˋ ㄑㄧㄥˇ ㄧ ㄊㄞˊ ㄨㄢ ㄉㄠˇ ㄧㄡˊ ㄅㄟˇ ㄉㄠˋ ㄋㄢˊ ˙ㄉㄜ ㄉㄧˋ ㄌㄧˇ ㄨㄟˋ ㄓˋ ㄆㄞˊ ㄌㄧㄝˋ ㄓㄜˋ ㄙˋ ㄗㄨㄛˋ ㄔㄥˊ ㄕˋ',
    reviewHint: '從台灣最北端一路往南坐高鐵：台北 → 台中 → 台南 → 高雄。',
    orderedSteps: ['台北市', '台中市', '台南市', '高雄市'],
    explanation: '台灣西部走廊由北向南依序為：台北 → 台中 → 台南 → 高雄。',
  },

  // ── 12 INLINE-TYPO (Chinese MOE Idioms & High-Frequency Typos, Pool A & B) ──
  {
    id: 'dok-typo-zh-1a',
    format: 'inline-typo',
    subjectTag: 'chinese',
    tier: 3,
    pool: 'A',
    prompt: INLINE_TYPO_PROMPT,
    promptZhuyin: INLINE_TYPO_PROMPT_ZHUYIN,
    reviewHint: '成語「再接再厲」的「厲」是磨礪精進，不是鼓勵的「勵」。',
    sentence: '這次跳繩比賽只差兩下就破紀錄，我決定再接再勵！',
    wrongChar: '勵',
    correctChar: '厲',
    choices: ['厲', '勵', '歷', '麗'],
    explanation: '正確寫法為「再接再厲」（磨礪精進、繼續努力），常誤寫成「勵」。',
  },
  {
    id: 'dok-typo-zh-1b',
    format: 'inline-typo',
    subjectTag: 'chinese',
    tier: 3,
    pool: 'B',
    prompt: INLINE_TYPO_PROMPT,
    promptZhuyin: INLINE_TYPO_PROMPT_ZHUYIN,
    reviewHint: '「迫不及待」指來不及等待，用「及」（趕上）而非「急」。',
    sentence: '放學鐘聲一響，大家便迫不急待地衝向籃球場。',
    wrongChar: '急',
    correctChar: '及',
    choices: ['及', '急', '級', '極'],
    explanation: '「迫不及待」是急迫得來不及等待，故用「及」（趕得上）。',
  },
  {
    id: 'dok-typo-zh-2a',
    format: 'inline-typo',
    subjectTag: 'chinese',
    tier: 4,
    pool: 'A',
    prompt: INLINE_TYPO_PROMPT,
    promptZhuyin: INLINE_TYPO_PROMPT_ZHUYIN,
    reviewHint: '「按部就班」是按照門類次序，用「部」而非腳步的「步」。',
    sentence: '複習月考只要按步就班完成進度，就不會臨時抱佛腳。',
    wrongChar: '步',
    correctChar: '部',
    choices: ['部', '步', '布', '簿'],
    explanation: '「按部就班」的「部」指門類次序，意指照著順序與規矩做事。',
  },
  {
    id: 'dok-typo-zh-2b',
    format: 'inline-typo',
    subjectTag: 'chinese',
    tier: 4,
    pool: 'B',
    prompt: INLINE_TYPO_PROMPT,
    promptZhuyin: INLINE_TYPO_PROMPT_ZHUYIN,
    reviewHint: '「川流不息」形容像河水一樣接連不斷，用「川」而非「穿」。',
    sentence: '假日的老街上遊客穿流不息，整條街熱鬧極了。',
    wrongChar: '穿',
    correctChar: '川',
    choices: ['川', '穿', '串', '船'],
    explanation: '「川流不息」的「川」是河流，比喻人車來往像河水一樣連續不斷。',
  },
  {
    id: 'dok-typo-zh-3a',
    format: 'inline-typo',
    subjectTag: 'chinese',
    tier: 4,
    pool: 'A',
    prompt: INLINE_TYPO_PROMPT,
    promptZhuyin: INLINE_TYPO_PROMPT_ZHUYIN,
    reviewHint: '「名副其實」指名稱與實際相稱，用「副」（相稱）而非「符」。',
    sentence: '這間小籠包老店皮薄餡多，真是名符其實的人氣名店。',
    wrongChar: '符',
    correctChar: '副',
    choices: ['副', '符', '富', '復'],
    explanation: '「名副其實」的「副」是相稱、符合的意思，教育部標準寫法為「副」。',
  },
  {
    id: 'dok-typo-zh-3b',
    format: 'inline-typo',
    subjectTag: 'chinese',
    tier: 4,
    pool: 'B',
    prompt: INLINE_TYPO_PROMPT,
    promptZhuyin: INLINE_TYPO_PROMPT_ZHUYIN,
    reviewHint: '「一籌莫展」的「籌」是計算用的竹籤計策，不是憂愁的「愁」。',
    sentence: '面對這道沒有圖形的幾何難題，大家起初一愁莫展。',
    wrongChar: '愁',
    correctChar: '籌',
    choices: ['籌', '愁', '仇', '稠'],
    explanation: '「一籌莫展」指一點計策都施展不出來，「籌」代表計謀、籌碼。',
  },
  {
    id: 'dok-typo-zh-4a',
    format: 'inline-typo',
    subjectTag: 'chinese',
    tier: 5,
    pool: 'A',
    prompt: INLINE_TYPO_PROMPT,
    promptZhuyin: INLINE_TYPO_PROMPT_ZHUYIN,
    reviewHint: '「墨守成規」出自墨子守城典故，用「墨」而非沉默的「默」。',
    sentence: '做科學實驗要有創意，不能總是默守成規。',
    wrongChar: '默',
    correctChar: '墨',
    choices: ['墨', '默', '陌', '沒'],
    explanation: '「墨守成規」源自戰國墨子善守城，比喻固守舊規矩不知變通。',
  },
  {
    id: 'dok-typo-zh-4b',
    format: 'inline-typo',
    subjectTag: 'chinese',
    tier: 5,
    pool: 'B',
    prompt: INLINE_TYPO_PROMPT,
    promptZhuyin: INLINE_TYPO_PROMPT_ZHUYIN,
    reviewHint: '「直截了當」的「截」是俐落乾脆，不是連接的「接」。',
    sentence: '老師在檢討考卷時，直接了當地指出了最關鍵的盲點。',
    wrongChar: '接',
    correctChar: '截',
    choices: ['截', '接', '節', '結'],
    explanation: '「直截了當」形容說話做事乾脆爽快、不拐彎抹角，正確用「截」。',
  },
  {
    id: 'dok-typo-zh-5a',
    format: 'inline-typo',
    subjectTag: 'chinese',
    tier: 5,
    pool: 'A',
    prompt: INLINE_TYPO_PROMPT,
    promptZhuyin: INLINE_TYPO_PROMPT_ZHUYIN,
    reviewHint: '「畫龍點睛」指點上眼睛的瞳孔（目部「睛」），不是晴天的「晴」。',
    sentence: '這篇遊記最後一段寫得精彩極了，真有畫龍點晴的效果！',
    wrongChar: '晴',
    correctChar: '睛',
    choices: ['睛', '晴', '精', '清'],
    explanation: '「畫龍點睛」的「睛」是眼睛（目部），比喻關鍵一筆讓整體更生動傳神。',
  },
  {
    id: 'dok-typo-zh-5b',
    format: 'inline-typo',
    subjectTag: 'chinese',
    tier: 5,
    pool: 'B',
    prompt: INLINE_TYPO_PROMPT,
    promptZhuyin: INLINE_TYPO_PROMPT_ZHUYIN,
    reviewHint: '「走投無路」指無處可投奔，用「投」而非「頭」。',
    sentence: '故事裡的主角被大雪困在山谷，看似走頭無路卻找到了山洞。',
    wrongChar: '頭',
    correctChar: '投',
    choices: ['投', '頭', '偷', '透'],
    explanation: '「走投無路」意指無路可走、無處投奔，正確字是「投」。',
  },
  {
    id: 'dok-typo-zh-6a',
    format: 'inline-typo',
    subjectTag: 'chinese',
    tier: 3,
    pool: 'A',
    prompt: INLINE_TYPO_PROMPT,
    promptZhuyin: INLINE_TYPO_PROMPT_ZHUYIN,
    reviewHint: '「不可思議」的「議」是討論想像，不是正義的「義」。',
    sentence: '魔術師居然把硬幣變進密封瓶裡，實在不可思義！',
    wrongChar: '義',
    correctChar: '議',
    choices: ['議', '義', '意', '異'],
    explanation: '「不可思議」指無法想像與議論，正確用言部的「議」。',
  },
  {
    id: 'dok-typo-zh-6b',
    format: 'inline-typo',
    subjectTag: 'chinese',
    tier: 5,
    pool: 'B',
    prompt: INLINE_TYPO_PROMPT,
    promptZhuyin: INLINE_TYPO_PROMPT_ZHUYIN,
    reviewHint: '「破釜沉舟」的「釜」是古代煮飯的鍋子，不是斧頭的「斧」。',
    sentence: '為了備戰全國決賽，全隊拿出破斧沉舟的決心加緊練習。',
    wrongChar: '斧',
    correctChar: '釜',
    choices: ['釜', '斧', '父', '府'],
    explanation: '「破釜沉舟」源自項羽砸破行軍鍋具（釜）、鑿沉渡船以示決心，故用「釜」。',
  },
];

function shuffleIndices(n: number, rng: () => number): number[] {
  const arr = Array.from({ length: n }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.max(0, Math.min(0.999999, rng())) * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  // Ensure ordering items aren't already in trivial 0,1,2... identity order
  if (n >= 3 && arr.every((v, i) => v === i)) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  return arr;
}

/** Builds an executable ExamQuestion from a DOK 2-3 multi-format seed. */
export function buildDokMultiFormatQuestion(
  seed: DokExamSeed,
  seq: number,
  mode: ExamMode,
  sourceReason: ExamQuestionSourceReason,
  sourceBadgeZh: string,
  rng: () => number,
): ExamQuestion {
  const baseFp = computeExamFingerprint(seed.id, seed.prompt);
  if (seed.format === 'multi-select') {
    const perm = shuffleIndices(seed.choices.length, rng);
    const choices: ExamChoice[] = perm.map((origIdx, i) => ({
      id: `dok-ms-${seed.id}-${seq}-${i}`,
      label: seed.choices[origIdx],
    }));
    const correctSet = new Set(seed.correctIndices);
    const multiCorrectIndices = perm
      .map((origIdx, newIdx) => (correctSet.has(origIdx) ? newIdx : -1))
      .filter((i) => i >= 0)
      .sort((a, b) => a - b);
    return {
      id: `exam-${seed.id}-${seq}`,
      fingerprint: baseFp,
      subjectTag: seed.subjectTag,
      format: 'multi-select',
      tier: seed.tier,
      sourceReason,
      sourceBadgeZh,
      sourceQuestId: seed.id,
      prompt: seed.prompt,
      promptZhuyin: seed.promptZhuyin,
      ...(mode === 'review' ? { reviewHint: seed.reviewHint } : {}),
      speakText: seed.prompt,
      speakLang: 'zh-TW',
      choices,
      multiCorrectIndices,
      explanation: seed.explanation,
    };
  }

  if (seed.format === 'ordering') {
    // perm[displayIdx] = originalOrderIdx
    const perm = shuffleIndices(seed.orderedSteps.length, rng);
    const orderItems = perm.map((origIdx) => seed.orderedSteps[origIdx]);
    // correctOrder[stepRank] = displayIdx whose originalOrderIdx === stepRank
    const correctOrder = seed.orderedSteps.map((_, origRank) => perm.indexOf(origRank));
    return {
      id: `exam-${seed.id}-${seq}`,
      fingerprint: baseFp,
      subjectTag: seed.subjectTag,
      format: 'ordering',
      tier: seed.tier,
      sourceReason,
      sourceBadgeZh,
      sourceQuestId: seed.id,
      prompt: seed.prompt,
      promptZhuyin: seed.promptZhuyin,
      ...(mode === 'review' ? { reviewHint: seed.reviewHint } : {}),
      speakText: seed.prompt,
      speakLang: 'zh-TW',
      orderItems,
      correctOrder,
      explanation: seed.explanation,
    };
  }

  // inline-typo
  const chars = Array.from(seed.sentence);
  const wrongIdx = chars.indexOf(seed.wrongChar);
  const choicePerm = shuffleIndices(seed.choices.length, rng);
  const shuffledChoices = choicePerm.map((origIdx) => seed.choices[origIdx]) as [
    string,
    string,
    string,
    string,
  ];
  return {
    id: `exam-${seed.id}-${seq}`,
    fingerprint: computeExamFingerprint(seed.id, seed.sentence),
    subjectTag: 'chinese',
    format: 'inline-typo',
    tier: seed.tier,
    sourceReason,
    sourceBadgeZh,
    sourceQuestId: seed.id,
    prompt: seed.prompt,
    promptZhuyin: seed.promptZhuyin,
    ...(mode === 'review' ? { reviewHint: seed.reviewHint } : {}),
    speakText: seed.sentence.replace(seed.wrongChar, seed.correctChar),
    speakLang: 'zh-TW',
    inlineTypoSentence: seed.sentence,
    inlineTypoWrongIndex: wrongIdx >= 0 ? wrongIdx : 0,
    inlineTypoChoices: shuffledChoices,
    inlineTypoCorrect: seed.correctChar,
    explanation: seed.explanation,
  };
}

/**
 * Upgrades an exam paper's auto-graded question formats to ensure DOK 2-3 variety
 * (`numeric-input`, `multi-select`, `ordering`, `inline-typo`, `spelling-input`)
 * and guarantees pure 4-choice MCQ share is `<= 65%` of auto-graded items.
 */
export function upgradeExamPaperFormats(
  questions: ExamQuestion[],
  mode: ExamMode,
  refTier: DifficultyTier,
  rng: () => number,
  excludeFingerprints: ReadonlySet<string>,
): ExamQuestion[] {
  const result = questions.map((q) => ({ ...q }));
  const autoIndices = result
    .map((q, idx) => (q.format !== 'oral-rubric' ? idx : -1))
    .filter((idx) => idx >= 0);
  const autoTotal = autoIndices.length;
  if (autoTotal < 3) return result;

  const maxAllowedMcq = Math.floor(autoTotal * 0.65);
  const countMcq = () => autoIndices.filter((i) => result[i].format === 'mcq').length;

  // Step 1: Deterministically convert up to ~50% of eligible Math MCQ items to `numeric-input`
  const eligibleMathIndices = autoIndices.filter((i) => tryConvertMathMcqToNumericInput(result[i]) !== null);
  const initialNumericTarget = Math.max(
    1,
    Math.min(eligibleMathIndices.length, Math.ceil(autoTotal * 0.15)),
  );
  let convertedNumeric = 0;
  for (const idx of eligibleMathIndices) {
    if (convertedNumeric >= initialNumericTarget) break;
    const upgraded = tryConvertMathMcqToNumericInput(result[idx]);
    if (upgraded) {
      result[idx] = upgraded;
      convertedNumeric += 1;
    }
  }

  // Step 2: Inject DOK 2-3 multi-select / ordering / inline-typo items so every paper showcases
  // multi-format assessment AND satisfies pure 4-choice MCQ <= 65%
  const preferredPool: 'A' | 'B' = mode === 'review' ? 'A' : 'B';
  const usedFp = new Set<string>(result.map((q) => q.fingerprint));
  const poolPrimary = DOK_MULTI_FORMAT_EXAM_BANK.filter(
    (s) => s.pool === preferredPool && Math.abs(s.tier - refTier) <= 2,
  );
  const poolSecondary = DOK_MULTI_FORMAT_EXAM_BANK.filter(
    (s) => !poolPrimary.includes(s),
  );
  // Interleave formats evenly: multi-select, ordering, inline-typo
  const sortByFormatDiversity = (list: readonly DokExamSeed[]): DokExamSeed[] => {
    const ms = list.filter((x) => x.format === 'multi-select');
    const ord = list.filter((x) => x.format === 'ordering');
    const typo = list.filter((x) => x.format === 'inline-typo');
    const out: DokExamSeed[] = [];
    const maxLen = Math.max(ms.length, ord.length, typo.length);
    for (let i = 0; i < maxLen; i += 1) {
      if (ms[i]) out.push(ms[i]);
      if (ord[i]) out.push(ord[i]);
      if (typo[i]) out.push(typo[i]);
    }
    return out;
  };
  const dokCandidates = [
    ...sortByFormatDiversity(poolPrimary),
    ...sortByFormatDiversity(poolSecondary),
  ];

  // Pick replaceable MCQ slots (prefer srs-fill, then weekly-learned; avoid replacing custom questions)
  const replaceableSlots = autoIndices
    .filter((i) => result[i].format === 'mcq' && result[i].sourceReason !== 'onestudy-custom')
    .sort((a, b) => {
      const rank = (r: ExamQuestionSourceReason) =>
        r === 'srs-fill' ? 0 : r === 'weekly-learned' ? 1 : 2;
      return rank(result[a].sourceReason) - rank(result[b].sourceReason);
    });

  // Always try to include at least 2 DOK bank items (when slots allow) AND keep MCQ <= maxAllowedMcq
  let dokInserted = 0;
  let candCursor = 0;
  let slotCursor = 0;
  const minDokInject = Math.min(3, replaceableSlots.length);

  while (
    slotCursor < replaceableSlots.length &&
    candCursor < dokCandidates.length &&
    (dokInserted < minDokInject || countMcq() > maxAllowedMcq)
  ) {
    const seedItem = dokCandidates[candCursor++];
    const built = buildDokMultiFormatQuestion(
      seedItem,
      900 + dokInserted,
      mode,
      'srs-fill',
      seedItem.format === 'multi-select'
        ? 'DOK 2 複選把關'
        : seedItem.format === 'ordering'
          ? 'DOK 2 邏輯排序'
          : 'DOK 2 語境改錯字',
      rng,
    );
    if (usedFp.has(built.fingerprint) || excludeFingerprints.has(built.fingerprint)) continue;
    const slotIdx = replaceableSlots[slotCursor++];
    usedFp.add(built.fingerprint);
    result[slotIdx] = built;
    dokInserted += 1;
  }

  // Step 3: If MCQ share is STILL > 65%, convert any remaining eligible Math MCQ to numeric-input
  if (countMcq() > maxAllowedMcq) {
    for (const idx of eligibleMathIndices) {
      if (countMcq() <= maxAllowedMcq) break;
      if (result[idx].format !== 'mcq') continue;
      const upgraded = tryConvertMathMcqToNumericInput(result[idx]);
      if (upgraded) {
        result[idx] = upgraded;
      }
    }
  }

  return result;
}

/** Counts pure 4-choice MCQ ratio among auto-graded (non-oral) questions. */
export function computeExamMcqShare(questions: readonly ExamQuestion[]): {
  mcqCount: number;
  autoTotal: number;
  mcqShare: number;
  formatCounts: Partial<Record<ExamQuestion['format'], number>>;
} {
  const formatCounts: Partial<Record<ExamQuestion['format'], number>> = {};
  let autoTotal = 0;
  let mcqCount = 0;
  for (const q of questions) {
    formatCounts[q.format] = (formatCounts[q.format] ?? 0) + 1;
    if (q.format !== 'oral-rubric') {
      autoTotal += 1;
      if (q.format === 'mcq') mcqCount += 1;
    }
  }
  return {
    mcqCount,
    autoTotal,
    mcqShare: autoTotal > 0 ? mcqCount / autoTotal : 0,
    formatCounts,
  };
}

const CHOICE_LETTERS = ['A', 'B', 'C', 'D'] as const;

/** Shared canonical answer label for Official Summary & A4 Parent Answer Key. */
export function formatExamCorrectAnswerLabel(q: ExamQuestion, includeChoiceLetter = false): string {
  if (q.format === 'spelling-input') return q.expectedSpelling ?? '';
  if (q.format === 'oral-rubric') return '家長口述評分（⭕/🔺/❌）';
  if (q.format === 'numeric-input') {
    return `${q.numericAnswer ?? ''}${q.numericUnit ? ` ${q.numericUnit}` : ''}`.trim();
  }
  if (q.format === 'multi-select' && q.choices && q.multiCorrectIndices) {
    return q.multiCorrectIndices
      .map((i) => {
        const lbl = q.choices?.[i]?.label ?? '';
        return includeChoiceLetter ? `${CHOICE_LETTERS[i] ?? i + 1}. ${lbl}` : lbl;
      })
      .join('、');
  }
  if (q.format === 'ordering' && q.orderItems && q.correctOrder) {
    return q.correctOrder.map((idx, rank) => `${rank + 1}. ${q.orderItems?.[idx] ?? ''}`).join(' → ');
  }
  if (q.format === 'inline-typo' && q.inlineTypoSentence && q.inlineTypoWrongIndex !== undefined) {
    const chars = Array.from(q.inlineTypoSentence);
    const wrong = chars[q.inlineTypoWrongIndex] ?? '';
    return `錯字「${wrong}」→ 正字「${q.inlineTypoCorrect ?? ''}」`;
  }
  if (q.choices && q.correctIndex !== undefined) {
    const lbl = q.choices[q.correctIndex]?.label ?? '';
    return includeChoiceLetter ? `${CHOICE_LETTERS[q.correctIndex] ?? ''}. ${lbl}` : lbl;
  }
  return '';
}

