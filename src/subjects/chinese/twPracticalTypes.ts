import type { DifficultyTier } from '../../core/types';

export const TYPO_PUNCTUATION_BASE_TOKENS = 28;
export const TYPO_PUNCTUATION_PERFECT_BONUS = 10;

export const CHINESE_RHETORIC_BASE_TOKENS = 28;
export const CHINESE_RHETORIC_PERFECT_BONUS = 10;

export const SHORT_ESSAY_REWARD_TOKENS = 32;

export type TypoPunctuationItemKind = 'typo' | 'punctuation';

export interface TypoPunctuationItem {
  id: string;
  kind: TypoPunctuationItemKind;
  /** Short child-friendly task prompt */
  promptHint: string;
  /** Sentence with either one wrong Hanzi (typo) or a '□' slot (punctuation) */
  rawSentence: string;
  /** Fully corrected Taiwan Traditional Chinese sentence */
  correctedSentence: string;
  /** Exact 1:1 Taiwan MOE Zhuyin matching every CJK character in correctedSentence */
  sentenceZhuyin: string;
  /** For typo: exact wrong single character present in rawSentence */
  wrongChar?: string;
  /** For typo: 0-based code-point index of wrongChar in Array.from(rawSentence) */
  wrongCharIndex?: number;
  /** Correct character (typo) or correct punctuation mark (punctuation) */
  correctAnswer: string;
  /** 4 plausible choices including correctAnswer */
  choices: [string, string, string, string];
  /** Focus keyword for wordMastery tracking */
  focusWord: string;
  /** Exact 1:1 Taiwan MOE Zhuyin matching every CJK character in focusWord */
  focusZhuyin: string;
  /** Clear Taiwan-curriculum explanation shown after answer */
  explanation: string;
}

export interface TypoPunctuationSet {
  id: string;
  tier: DifficultyTier;
  title: string;
  shortTag: string;
  modeKind: 'typo' | 'punctuation' | 'mixed';
  accentHex: string;
  bgHex: string;
  emblemCollectibleId: string;
  items: TypoPunctuationItem[];
}

export type ChineseRhetoricDevice =
  | '譬喻'
  | '擬人'
  | '誇飾'
  | '排比'
  | '設問'
  | '映襯'
  | '頂真'
  | '摹寫'
  | '類疊'
  | '轉化'
  | '借代'
  | '對偶'
  | '層遞'
  | '引用';

export interface ChineseRhetoricGuide {
  name: ChineseRhetoricDevice;
  zhuyin: string;
  tip: string;
  example: string;
}

export interface ChineseRhetoricItem {
  id: string;
  prompt: string;
  passage: string;
  /** Substring inside passage to highlight — MUST NOT contain the device name (strict anti-spoiler) */
  highlightPhrase: string;
  device: ChineseRhetoricDevice;
  choices: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  englishBridge: string;
  focusKey: string;
}

export interface ChineseRhetoricSet {
  id: string;
  tier: DifficultyTier;
  title: string;
  shortTag: string;
  accentHex: string;
  bgHex: string;
  emblemCollectibleId: string;
  guides: ChineseRhetoricGuide[];
  items: ChineseRhetoricItem[];
}

export interface ShortEssayVocab {
  word: string;
  zhuyin: string;
  hint: string;
}

export interface ShortEssayStep {
  label: string;
  prompt: string;
  starterChips: string[];
  minChars: number;
}

export interface ShortEssayFormatCheckItem {
  id: string;
  label: string;
  /** Regex pattern (case-insensitive) tested against combined essay text */
  pattern: string;
  hint: string;
}

export interface ShortEssayPrompt {
  id: string;
  tier: DifficultyTier;
  title: string;
  shortTag: string;
  genreTag: string;
  practicalFormat?: 'letter' | 'note' | 'book-report' | 'speech';
  targetCharRange?: [number, number];
  formatChecklist?: ShortEssayFormatCheckItem[];
  accentHex: string;
  bgHex: string;
  emblemCollectibleId: string;
  scenarioPrompt: string;
  voiceWarmupHint: string;
  vocabBank: ShortEssayVocab[];
  steps: ShortEssayStep[];
  samplePreview: string;
}
