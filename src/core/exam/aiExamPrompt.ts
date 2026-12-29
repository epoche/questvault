import type { DifficultyTier } from '../types';
import {
  MAX_CUSTOM_EXAM_QUESTIONS,
  VALID_EXAM_SUBJECT_TAGS,
  type CustomExamQuestion,
  type ExamBlindSpotLesson,
  type ExamSubjectTag,
} from './examTypes';

const VALID_TAGS = new Set<string>(VALID_EXAM_SUBJECT_TAGS);
// Common Simplified-only characters that should never appear in Taiwan Traditional Chinese exam questions
const SIMPLIFIED_ONLY_RE =
  /[\u8FD9\u4E3A\u8BF4\u65F6\u4F1A\u6765\u5BF9\u5173\u5B66\u53D1\u8FC7\u5934\u7ECF\u52A8\u4F53\u56FD\u70B9\u73B0\u95E8\u95EE\u95F4\u8FDB\u5F53\u5B9E\u4ECE\u8FD8\u6837\u8FB9\u58F0\u542C\u89C1\u8BA9\u7ED9\u957F\u4E66\u8F66\u4E1C\u9A6C\u9E1F\u9C7C\u9F99\u98CE\u7535\u98DE\u6C14\u7231\u4E50\u6B22]/;

export interface ParsedCustomExamImportResult {
  ok: boolean;
  questions: CustomExamQuestion[];
  errors: string[];
  warnings: string[];
}

/**
 * Generates a ready-to-copy Traditional Chinese prompt tailored to the student's exact
 * unmapped OneStudy+ lessons this week (or general weekly review) so parents can paste
 * into any AI assistant and paste the returned JSON directly into QuestVault.
 */
export function buildOneStudyAiExamPrompt(params: {
  displayName: string;
  weekKey: string;
  blindSpotLessons: readonly ExamBlindSpotLesson[];
  targetGradeLabel?: string;
  questionsPerLesson?: number;
}): string {
  const perLesson = Math.max(2, Math.min(5, params.questionsPerLesson ?? 3));
  const lessonsBlock =
    params.blindSpotLessons.length > 0
      ? params.blindSpotLessons
          .map(
            (l, idx) =>
              `${idx + 1}. 【${l.publisherLabelZh} ${l.gradeLabelZh}${l.subjectLabelZh}】${l.lessonTitle}（courseId: "${l.courseId}", lessonId: "${l.lessonId}"）`,
          )
          .join('\n')
      : `1. 【台灣 108 課綱 ${params.targetGradeLabel ?? '小四'}】請依本週複習重點出題`;

  return [
    `請幫我為國小生（${params.targetGradeLabel ?? '小四'}，在美國長大、正銜接台灣 108 課綱）設計每週把關考卷選擇題。`,
    `本週週別：${params.weekKey}，每堂課請出 ${perLesson} 題「情境應用或概念辨析題」（不要出死背題，題幹中不可直接洩漏正確答案）。`,
    '',
    '【本次需要出題的 OneStudy+ 課目】',
    lessonsBlock,
    '',
    '【嚴格格式與品質規則】',
    '1. 一律使用「台灣教育部標準繁體中文與台灣慣用語」，嚴禁簡體字或大陸用語。',
    '2. 只回傳純 JSON 陣列（不要加多餘說明），每題包含欄位：',
    '   - subjectTag: "chinese" | "math" | "science" | "social" | "english" | "onestudy"',
    '   - tier: 1（小二）| 2（小三）| 3（小四）| 4（小五）| 5（小六）',
    '   - externalCourseId / externalLessonId / lessonTitle（若有對應上方課目請原樣填入）',
    '   - prompt: 題目內容（20～120 字，清晰友善）',
    '   - choices: 恰好 4 個不重複的簡短選項陣列 [選項A, 選項B, 選項C, 選項D]',
    '   - correctIndex: 正確答案索引（0、1、2 或 3）',
    '   - explanation: 給小朋友看的一句溫柔詳解（解釋為什麼選這個答案）',
    '',
    '【JSON 範例】',
    '```json',
    '[',
    '  {',
    '    "subjectTag": "chinese",',
    '    "tier": 3,',
    '    "lessonTitle": "L03 勇氣樹",',
    '    "prompt": "下列哪一個句子最適合用「鼓勵」填入空格？「妹妹跌倒了，姐姐立刻上前＿＿她勇敢站起來。」",',
    '    "choices": ["鼓勵", "抱怨", "放棄", "懷疑"],',
    '    "correctIndex": 0,',
    '    "explanation": "「鼓勵」是指給人勇氣和力量，最適合姐姐安慰妹妹的情境！"',
    '  }',
    ']',
    '```',
  ].join('\n');
}

function stripJsonCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced && fenced[1]) return fenced[1].trim();
  return trimmed;
}

/**
 * Safely parses and validates parent-pasted JSON exam questions (from AI Prompt or manual export).
 * Zero eval, strict 4-choice uniqueness, length caps, and Taiwan Traditional Chinese advisory check.
 */
export function parseAndValidateCustomExamJson(
  rawText: string,
  defaults: {
    weekKey?: string;
    defaultSubjectTag?: ExamSubjectTag;
    defaultTier?: DifficultyTier;
    defaultExternalCourseId?: string;
    defaultExternalLessonId?: string;
    defaultLessonTitle?: string;
    nowIso?: string;
  } = {},
): ParsedCustomExamImportResult {
  const cleaned = stripJsonCodeFences(rawText);
  if (!cleaned) {
    return { ok: false, questions: [], errors: ['請先貼上 JSON 考題內容。'], warnings: [] };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    return {
      ok: false,
      questions: [],
      errors: ['JSON 格式有誤，請確認括號與引號成對完整（可直接貼上 AI 回傳的 ```json 區塊）。'],
      warnings: [],
    };
  }

  const rawList: unknown[] = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as Record<string, unknown>).questions)
      ? ((parsed as Record<string, unknown>).questions as unknown[])
      : [];

  if (rawList.length === 0) {
    return {
      ok: false,
      questions: [],
      errors: ['找不到題目陣列，請確認 JSON 最外層為 `[ ... ]` 或 `{ "questions": [ ... ] }`。'],
      warnings: [],
    };
  }

  const nowIso = defaults.nowIso ?? new Date().toISOString();
  const questions: CustomExamQuestion[] = [];
  const errors: string[] = [];
  const warnings: string[] = [];

  for (let i = 0; i < rawList.length && questions.length < MAX_CUSTOM_EXAM_QUESTIONS; i += 1) {
    const item = rawList[i];
    const rowLabel = `第 ${i + 1} 題`;
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      errors.push(`${rowLabel}：格式不是題目物件。`);
      continue;
    }
    const obj = item as Record<string, unknown>;
    const prompt = typeof obj.prompt === 'string' ? obj.prompt.trim().slice(0, 260) : '';
    if (!prompt) {
      errors.push(`${rowLabel}：缺少題幹 prompt。`);
      continue;
    }
    if (!Array.isArray(obj.choices) || obj.choices.length !== 4) {
      errors.push(`${rowLabel}：choices 必須恰好包含 4 個選項。`);
      continue;
    }
    const choices = obj.choices.map((c) => (typeof c === 'string' ? c.trim().slice(0, 120) : ''));
    if (choices.some((c) => !c)) {
      errors.push(`${rowLabel}：選項不可為空白。`);
      continue;
    }
    if (new Set(choices).size !== 4) {
      errors.push(`${rowLabel}：4 個選項必須互不重複。`);
      continue;
    }
    const ci = obj.correctIndex;
    if (ci !== 0 && ci !== 1 && ci !== 2 && ci !== 3) {
      errors.push(`${rowLabel}：correctIndex 必須是 0、1、2 或 3。`);
      continue;
    }
    const explanation =
      typeof obj.explanation === 'string' && obj.explanation.trim()
        ? obj.explanation.trim().slice(0, 260)
        : `正確答案是「${choices[ci]}」。`;

    const rawTag = typeof obj.subjectTag === 'string' ? obj.subjectTag.trim().toLowerCase() : '';
    const subjectTag: ExamSubjectTag = VALID_TAGS.has(rawTag)
      ? (rawTag as ExamSubjectTag)
      : (defaults.defaultSubjectTag ?? 'onestudy');

    const rawTier = obj.tier;
    const tier: DifficultyTier | undefined =
      rawTier === 1 || rawTier === 2 || rawTier === 3 || rawTier === 4 || rawTier === 5
        ? rawTier
        : defaults.defaultTier;

    const combinedText = `${prompt} ${choices.join(' ')} ${explanation}`;
    if (SIMPLIFIED_ONLY_RE.test(combinedText)) {
      warnings.push(`${rowLabel}：偵測到疑似簡體字，建議改用台灣繁體中文。`);
    }

    const externalCourseId =
      typeof obj.externalCourseId === 'string' && obj.externalCourseId.trim()
        ? obj.externalCourseId.trim().slice(0, 80)
        : defaults.defaultExternalCourseId;
    const externalLessonId =
      typeof obj.externalLessonId === 'string' && obj.externalLessonId.trim()
        ? obj.externalLessonId.trim().slice(0, 80)
        : defaults.defaultExternalLessonId;
    const lessonTitle =
      typeof obj.lessonTitle === 'string' && obj.lessonTitle.trim()
        ? obj.lessonTitle.trim().slice(0, 100)
        : defaults.defaultLessonTitle;

    questions.push({
      id: `cxq-${Date.now().toString(36)}-${i}-${Math.floor(Math.random() * 10000)}`,
      ...(defaults.weekKey ? { weekKey: defaults.weekKey } : {}),
      subjectTag,
      ...(tier ? { tier } : {}),
      ...(externalCourseId ? { externalCourseId } : {}),
      ...(externalLessonId ? { externalLessonId } : {}),
      ...(lessonTitle ? { lessonTitle } : {}),
      prompt,
      ...(typeof obj.promptZhuyin === 'string' && obj.promptZhuyin.trim()
        ? { promptZhuyin: obj.promptZhuyin.trim().slice(0, 600) }
        : {}),
      choices: [choices[0], choices[1], choices[2], choices[3]],
      correctIndex: ci,
      explanation,
      createdAt: nowIso,
    });
  }

  return {
    ok: questions.length > 0 && errors.length === 0,
    questions,
    errors,
    warnings,
  };
}
