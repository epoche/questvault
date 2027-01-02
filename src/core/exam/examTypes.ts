import type { DifficultyTier, SubjectId } from '../types';
import type { ExploreVisualSpec } from '../../subjects/explore/exploreTypes';
import type { LogicVisualSpec } from '../../subjects/logic/logicTypes';
import type { BarModelSpec } from '../../subjects/math/barModelEngine';
import type { ClockMeasureVisualSpec } from '../../subjects/math/clockMeasureEngine';
import type { MathVisualSpec } from '../../subjects/math/types';

export type ExamSubjectTag =
  | 'english'
  | 'math'
  | 'chinese'
  | 'spelling'
  | 'science'
  | 'social'
  | 'logic'
  | 'onestudy';

export type ExamQuestionFormat =
  | 'mcq'
  | 'spelling-input'
  | 'oral-rubric'
  | 'numeric-input'
  | 'multi-select'
  | 'ordering'
  | 'inline-typo';

export type ExamMode = 'official' | 'review';

export type ExamQuestionSourceReason =
  | 'weekly-learned'
  | 'weekly-mistake'
  | 'solo-check'
  | 'spelling-self-known'
  | 'onestudy-paired'
  | 'onestudy-flashcard'
  | 'onestudy-custom'
  | 'onestudy-oral'
  | 'srs-fill';

export type OralGradeValue = 'pass' | 'partial' | 'miss';

export type WeeklyExamQuestionCount = 12 | 15 | 20 | 25;
export type WeeklyExamTimeLimitMinutes = 10 | 15 | 20 | 25;
export type WeeklyExamPassThresholdPct = 75 | 80 | 85 | 90;
export type WeeklyExamCrownThresholdPct = 90 | 95;

export interface WeeklyExamConfig {
  questionCount: WeeklyExamQuestionCount;
  timeLimitMinutes: WeeklyExamTimeLimitMinutes;
  passThresholdPct: WeeklyExamPassThresholdPct;
  crownThresholdPct: WeeklyExamCrownThresholdPct;
  includeOneStudy: boolean;
  includeSoloChecks: boolean;
  includeSpellingSelfKnown: boolean;
}

export const DEFAULT_WEEKLY_EXAM_CONFIG: WeeklyExamConfig = {
  questionCount: 20,
  timeLimitMinutes: 15,
  passThresholdPct: 80,
  crownThresholdPct: 95,
  includeOneStudy: true,
  includeSoloChecks: true,
  includeSpellingSelfKnown: true,
};

export const WEEKLY_EXAM_QUESTION_COUNTS: readonly WeeklyExamQuestionCount[] = [12, 15, 20, 25];
export const WEEKLY_EXAM_TIME_LIMITS: readonly WeeklyExamTimeLimitMinutes[] = [10, 15, 20, 25];
export const WEEKLY_EXAM_PASS_THRESHOLDS: readonly WeeklyExamPassThresholdPct[] = [75, 80, 85, 90];
export const WEEKLY_EXAM_CROWN_THRESHOLDS: readonly WeeklyExamCrownThresholdPct[] = [90, 95];

/** Non-inflationary once-per-week gatekeeper rewards */
export const WEEKLY_EXAM_EFFORT_THRESHOLD_PCT = 65;
export const WEEKLY_EXAM_EFFORT_TOKENS = 20;
export const WEEKLY_EXAM_EFFORT_STAR_DUST = 5;
export const WEEKLY_EXAM_PASS_TOKENS = 40;
export const WEEKLY_EXAM_PASS_STAR_DUST = 15;
export const WEEKLY_EXAM_CROWN_STAR_DUST = 15;
export const WEEKLY_EXAM_MAX_RETAKES_PER_DAY = 2;

export const MAX_WEEKLY_EXAM_WEEKS = 52;
export const MAX_ATTEMPTS_PER_WEEK = 10;
export const MAX_WEEKLY_MISTAKE_EVENTS = 160;
export const WEEKLY_MISTAKE_RETENTION_DAYS = 21;
export const MAX_CUSTOM_EXAM_QUESTIONS = 200;
export const MAX_SEEN_FINGERPRINT_WEEKS = 4;
export const MAX_FINGERPRINTS_PER_WEEK = 120;

export const VALID_EXAM_SUBJECT_TAGS: readonly ExamSubjectTag[] = [
  'english',
  'math',
  'chinese',
  'spelling',
  'science',
  'social',
  'logic',
  'onestudy',
];

export const EXAM_SUBJECT_META: Record<
  ExamSubjectTag,
  { labelZh: string; shortZh: string; emoji: string; accentHex: string; bgHex: string; borderHex: string }
> = {
  english: {
    labelZh: '英文 ELA',
    shortZh: '英文',
    emoji: '📘',
    accentHex: '#1D4ED8',
    bgHex: '#EFF6FF',
    borderHex: '#BFDBFE',
  },
  spelling: {
    labelZh: 'Spelling Bee 拼字',
    shortZh: '拼字',
    emoji: '🐝',
    accentHex: '#B45309',
    bgHex: '#FFFBEB',
    borderHex: '#FDE68A',
  },
  math: {
    labelZh: '數學',
    shortZh: '數學',
    emoji: '📐',
    accentHex: '#047857',
    bgHex: '#ECFDF5',
    borderHex: '#A7F3D0',
  },
  chinese: {
    labelZh: '繁體中文',
    shortZh: '國語',
    emoji: '🏮',
    accentHex: '#BE185D',
    bgHex: '#FDF2F8',
    borderHex: '#FBCFE8',
  },
  science: {
    labelZh: '自然科學',
    shortZh: '自然',
    emoji: '🔬',
    accentHex: '#0369A1',
    bgHex: '#F0F9FF',
    borderHex: '#BAE6FD',
  },
  social: {
    labelZh: '台灣社會',
    shortZh: '社會',
    emoji: '🗺️',
    accentHex: '#9A3412',
    bgHex: '#FFF7ED',
    borderHex: '#FED7AA',
  },
  logic: {
    labelZh: '邏輯空間',
    shortZh: '邏輯',
    emoji: '🧠',
    accentHex: '#6D28D9',
    bgHex: '#F5F3FF',
    borderHex: '#DDD6FE',
  },
  onestudy: {
    labelZh: 'OneStudy+ 課綱',
    shortZh: 'OneStudy+',
    emoji: '📺',
    accentHex: '#0F766E',
    bgHex: '#F0FDFA',
    borderHex: '#99F6E4',
  },
};

export interface WeeklyExamSubjectScore {
  correct: number;
  total: number;
}

export interface WeeklyExamAttemptSummary {
  id: string;
  mode: ExamMode;
  completedAt: string;
  scorePct: number;
  correctCount: number;
  totalCount: number;
  autoCorrectCount: number;
  autoTotalCount: number;
  oralCount: number;
  oralPoints?: number;
  oralQuestionIds?: string[];
  elapsedSec: number;
  timedOut: boolean;
  passed: boolean;
  crown: boolean;
  subjectBreakdown: Partial<Record<ExamSubjectTag, WeeklyExamSubjectScore>>;
}

export interface WeeklyExamRecord {
  weekKey: string;
  seed: number;
  config: WeeklyExamConfig;
  attempts: WeeklyExamAttemptSummary[];
  bestScorePct: number;
  passedAt?: string;
  crownAt?: string;
  effortRewardClaimedAt?: string;
  rewardClaimedAt?: string;
  crownBonusClaimedAt?: string;
  retakeTracker?: { dateKey: string; count: number };
  lastRemedialReviewAt?: string;
  oralCheckGrades?: Record<string, OralGradeValue>;
}

export interface WeeklyMistakeEvent {
  dateKey: string;
  weekKey: string;
  subjectTag: ExamSubjectTag;
  sourceQuestId: string;
  itemKey: string;
  label?: string;
  tier?: DifficultyTier;
  missedAt: string;
}

export interface CustomExamQuestion {
  id: string;
  weekKey?: string;
  subjectTag: ExamSubjectTag;
  tier?: DifficultyTier;
  externalCourseId?: string;
  externalLessonId?: string;
  lessonTitle?: string;
  prompt: string;
  promptZhuyin?: string;
  choices: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  createdAt: string;
}

export interface ExamChoice {
  id: string;
  label: string;
  zhuyin?: string;
  logicVisual?: LogicVisualSpec;
}

export type ExamMasteryRef =
  | { kind: 'word'; word: string; subjectId: SubjectId; tier: DifficultyTier }
  | { kind: 'spelling'; word: string }
  | { kind: 'math-fact'; a: number; b: number };

export interface ExamOralGuide {
  courseId: string;
  lessonId: string;
  courseTitle: string;
  lessonTitle: string;
  subjectLabelZh: string;
  keyPoints: string[];
  day0VoiceMemoId?: string;
  teachBackNote?: string;
}

export interface ExamQuestion {
  id: string;
  /** Deterministic 8-hex-char FNV-1a fingerprint used to prevent Pool A/B & retake collisions */
  fingerprint: string;
  subjectTag: ExamSubjectTag;
  format: ExamQuestionFormat;
  tier?: DifficultyTier;
  sourceReason: ExamQuestionSourceReason;
  sourceBadgeZh: string;
  sourceQuestId?: string;
  externalLessonRef?: {
    courseId: string;
    lessonId: string;
    lessonTitle: string;
  };
  passageTitle?: string;
  passageText?: string;
  prompt: string;
  promptZhuyin?: string;
  /** Scaffolding hint displayed ONLY in Review mode (never shown in Official Exam mode) */
  reviewHint?: string;
  speakText?: string;
  speakLang?: 'en-US' | 'zh-TW';
  /** Hide choice Zhuyin even when global Zhuyin is ON (for Hanzi discrimination items) */
  hideChoiceZhuyin?: boolean;
  mathVisual?: MathVisualSpec;
  revealMathVisualOnFeedback?: boolean;
  clockMeasureVisual?: ClockMeasureVisualSpec;
  barModelVisual?: BarModelSpec;
  logicVisual?: LogicVisualSpec;
  logicFeedbackVisual?: LogicVisualSpec;
  exploreVisual?: ExploreVisualSpec;
  choices?: ExamChoice[];
  correctIndex?: number;
  expectedSpelling?: string;
  /** For `numeric-input`: canonical numeric or fraction answer (e.g. "3/4", "120", "1.5") */
  numericAnswer?: string;
  /** For `numeric-input`: optional display unit shown beside input (e.g. "cm", "平方公分") */
  numericUnit?: string;
  /** For `numeric-input`: numeric comparison tolerance (default 1e-6) */
  numericTolerance?: number;
  /** For `multi-select`: sorted 0-based indices into `choices` that are ALL required */
  multiCorrectIndices?: number[];
  /** For `ordering`: shuffled items to place into correct sequence */
  orderItems?: string[];
  /** For `ordering`: 0-based indices into `orderItems` in correct sequential order */
  correctOrder?: number[];
  /** For `inline-typo`: short Chinese sentence containing exactly 1 wrong Hanzi */
  inlineTypoSentence?: string;
  /** For `inline-typo`: 0-based code-point index of wrong Hanzi in `Array.from(inlineTypoSentence)` */
  inlineTypoWrongIndex?: number;
  /** For `inline-typo`: 4 candidate Hanzi replacements */
  inlineTypoChoices?: [string, string, string, string];
  /** For `inline-typo`: exact correct Hanzi replacement */
  inlineTypoCorrect?: string;
  oralGuide?: ExamOralGuide;
  explanation: string;
  explanationZhuyin?: string;
  masteryRef?: ExamMasteryRef;
}

export interface ExamBlindSpotLesson {
  courseId: string;
  courseTitle: string;
  publisherLabelZh: string;
  gradeLabelZh: string;
  subjectLabelZh: string;
  lessonId: string;
  lessonTitle: string;
  coverageTier: 'tier1-paired' | 'tier2-flashcard' | 'tier2-custom-json' | 'tier3-blind-spot';
  pairedQuestTitle?: string;
  flashcardCount: number;
  customQuestionCount: number;
  needsReview: boolean;
}

export interface ExamCoverageSummary {
  weekKey: string;
  weeklyRunsCount: number;
  weeklyMistakeCount: number;
  pendingSoloCheckCount: number;
  spellingSelfKnownCount: number;
  oneStudyLessonsThisWeek: ExamBlindSpotLesson[];
  blindSpotLessons: ExamBlindSpotLesson[];
  bySubject: Partial<Record<ExamSubjectTag, number>>;
  usedFallbackFill: boolean;
  fallbackNoticeZh?: string;
}

export interface GeneratedExamPaper {
  paperId: string;
  weekKey: string;
  mode: ExamMode;
  seed: number;
  createdAt: string;
  config: WeeklyExamConfig;
  questions: ExamQuestion[];
  coverage: ExamCoverageSummary;
}

export interface HeldOutExamQuestionSeed {
  id: string;
  unitId: string;
  subjectTag: ExamSubjectTag;
  tier: DifficultyTier;
  pool: 'A' | 'B';
  passageTitle?: string;
  passageText?: string;
  prompt: string;
  promptZhuyin?: string;
  reviewHint?: string;
  speakText?: string;
  speakLang?: 'en-US' | 'zh-TW';
  hideChoiceZhuyin?: boolean;
  exploreVisual?: ExploreVisualSpec;
  choices: [string, string, string, string];
  choiceZhuyin?: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  explanationZhuyin?: string;
}
