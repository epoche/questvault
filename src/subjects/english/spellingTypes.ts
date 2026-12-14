import type {
  CustomSpellingSetRecord,
  CustomSpellingWordInput,
  DifficultyTier,
  WordMasteryRecord,
} from '../../core/types';
import {
  SPELLING_ORIGIN_GUIDES,
  type SpellingBeeLevel,
  type SpellingOriginId,
  type SpellingPartOfSpeech,
} from './spellingOrigins';

export type { CustomSpellingSetRecord, CustomSpellingWordInput };
export type { SpellingBeeLevel, SpellingOriginId, SpellingPartOfSpeech };

export interface SpellingItem {
  id: string;
  word: string;
  partOfSpeech: SpellingPartOfSpeech;
  languageOfOrigin: SpellingOriginId;
  /** Hyphen-separated syllable guide whose letters join back to exact `word`. */
  syllables: string;
  ruleTag: string;
  trickyPart: string;
  definition: string;
  /** Context sentence with ___ masking the target word (strictly no spoiler). */
  contextSentence: string;
  memoryTip: string;
  /** True only for parent-imported words not found in the built-in catalog (no fabricated POS/origin/syllables). */
  isUnenrichedCustom?: boolean;
}

export const GENERIC_CUSTOM_SPELLING_DEF =
  'A weekly school spelling word—listen closely to every syllable and sound it out!';

export interface SpellingSet {
  id: string;
  tier: DifficultyTier;
  beeLevel: SpellingBeeLevel;
  title: string;
  subtitle: string;
  badge: string;
  emblemCollectibleId: string;
  isCustom?: boolean;
  items: SpellingItem[];
}

export interface SpellingVocabQuestion {
  id: string;
  targetItem: SpellingItem;
  choices: string[];
  correctIndex: number;
}

export const SPELLING_BASE_TOKENS = 25;
export const SPELLING_PERFECT_BONUS = 10;
export const SPELL_OFF_DURATION_SEC = 90;
export const SPELL_OFF_DAILY_TOKEN_CAP = 60;

export function calculateSpellingRunTokens(firstTryCorrect: number, totalItems = 5): number {
  const safeTotal = Math.max(1, totalItems);
  const perfect = firstTryCorrect >= safeTotal;
  return SPELLING_BASE_TOKENS + (perfect ? SPELLING_PERFECT_BONUS : 0);
}

/**
 * Calculates raw token reward for a 90-second Spell-Off run before daily cap enforcement.
 */
export function calculateSpellOffTokens(correctCount: number, bestStreak: number): number {
  const safeCorrect = Number.isFinite(correctCount) ? Math.max(0, Math.floor(correctCount)) : 0;
  const safeStreak = Number.isFinite(bestStreak) ? Math.max(0, Math.floor(bestStreak)) : 0;
  if (safeCorrect <= 0) return 0;
  const streakBonus = safeStreak >= 5 ? 5 : 0;
  return Math.min(35, safeCorrect * 3 + streakBonus);
}

/**
 * Builds deterministic letter tiles for iPad tap-to-spell mode:
 * all letters of the target word + 3 plausible decoy letters,
 * deterministically shuffled (bounded loop prevents hangs even on pangram-like words).
 */
export function buildSpellingLetterTiles(word: string, seed = 1): string[] {
  const lower = word.toLowerCase();
  const baseLetters = Array.from(lower);
  const decoyPool = ['a', 'e', 'i', 'o', 'u', 'r', 's', 't', 'n', 'l', 'c', 'h', 'd', 'p'];
  const decoys: string[] = [];
  let idx = Math.abs(Math.floor(seed) * 7 + lower.length * 3) % decoyPool.length;
  let attempts = 0;
  while (decoys.length < 3) {
    const ch = decoyPool[idx % decoyPool.length];
    if (!baseLetters.includes(ch) || decoys.length >= 2 || attempts >= decoyPool.length) {
      decoys.push(ch);
    }
    idx += 5;
    attempts += 1;
  }
  const combined = [...baseLetters, ...decoys];
  // Deterministic Fisher-Yates using LCG
  let s = ((Math.floor(seed) | 0) * 1664525 + 1013904223) >>> 0;
  for (let i = combined.length - 1; i > 0; i -= 1) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    [combined[i], combined[j]] = [combined[j], combined[i]];
  }
  return combined;
}

const FALLBACK_VOCAB_DEFINITIONS: readonly string[] = [
  'A tall wooden lookout tower built on a steep hill to spot approaching ships.',
  'To fold crisp paper carefully into symmetrical shapes without using glue.',
  'A sudden burst of cool ocean wind that sweeps across the harbor at sunset.',
  'Shining softly with tiny bursts of light like stars reflected on water.',
  'A handwritten notebook used by explorers to sketch maps and rare plants.',
  'Moving quickly and gracefully through narrow mountain trails.',
];

function deterministicShuffle<T>(arr: readonly T[], seed: number): T[] {
  const out = [...arr];
  let s = ((seed | 0) * 1664525 + 1013904223) >>> 0;
  for (let i = out.length - 1; i > 0; i -= 1) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Generates deterministic Scripps-style Vocabulary Round MCQs (listen to word -> pick definition).
 * Guarantees 4 distinct definitions, zero literal word spoilers, excludes generic custom placeholders,
 * and ensures valid correctIndex in 0..3.
 */
export function buildVocabularyRoundQuestions(
  set: SpellingSet,
  allPoolItems: readonly SpellingItem[],
  count = 2,
  seed = 1,
): SpellingVocabQuestion[] {
  const genericNorm = GENERIC_CUSTOM_SPELLING_DEF.toLowerCase();
  const usableTargets = set.items.filter((it) => {
    const def = it.definition.trim();
    return (
      def.length > 0 &&
      def.toLowerCase() !== genericNorm &&
      !new RegExp(`\\b${it.word}\\b`, 'i').test(def)
    );
  });
  if (usableTargets.length === 0) return [];

  const targetCount = Math.min(count, usableTargets.length);
  const pickedTargets = deterministicShuffle(usableTargets, seed + set.id.length).slice(
    0,
    targetCount,
  );

  // Build distractor pool prioritizing same-set items then global pool items
  const combinedPool = [...set.items, ...allPoolItems];

  return pickedTargets.map((target, qIdx) => {
    const targetDefNorm = target.definition.trim().toLowerCase();
    const wordRe = new RegExp(`\\b${target.word}\\b`, 'i');
    const seenNorm = new Set<string>([targetDefNorm, genericNorm]);
    const distractors: string[] = [];

    const shuffledPool = deterministicShuffle(
      combinedPool,
      seed * 31 + qIdx * 17 + target.word.length,
    );
    for (const candidate of shuffledPool) {
      if (distractors.length >= 3) break;
      if (candidate.word.toLowerCase() === target.word.toLowerCase()) continue;
      const def = candidate.definition.trim();
      const norm = def.toLowerCase();
      if (!def || seenNorm.has(norm) || wordRe.test(def)) continue;
      seenNorm.add(norm);
      distractors.push(def);
    }

    for (const fb of FALLBACK_VOCAB_DEFINITIONS) {
      if (distractors.length >= 3) break;
      const norm = fb.toLowerCase();
      if (!seenNorm.has(norm) && !wordRe.test(fb)) {
        seenNorm.add(norm);
        distractors.push(fb);
      }
    }

    const rawChoices = [target.definition.trim(), ...distractors.slice(0, 3)];
    const shuffledChoices = deterministicShuffle(rawChoices, seed * 97 + qIdx * 13 + 7);
    const correctIndex = shuffledChoices.indexOf(target.definition.trim());

    return {
      id: `vocab-${set.id}-${qIdx + 1}-${target.id}`,
      targetItem: target,
      choices: shuffledChoices,
      correctIndex: correctIndex >= 0 ? correctIndex : 0,
    };
  });
}

export interface CustomSpellingParseResult {
  ok: true;
  record: CustomSpellingSetRecord;
  enrichedCount: number;
}

export interface CustomSpellingParseError {
  ok: false;
  error: string;
}

const CUSTOM_SPELLING_WORD_RE = /^[a-z]{2,24}$/;

/**
 * Parses parent-pasted weekly school Spelling Lists into a sanitized CustomSpellingSetRecord.
 * Supports:
 * - Plain words separated by commas, semicolons, Chinese commas, or newlines
 * - `word - definition`, `word : definition`, `word – definition`, or tab-separated lines
 * Auto-detects how many words match the built-in Spelling Bee catalog for rich metadata enrichment.
 */
export function parseCustomSpellingList(
  rawTitle: string,
  rawText: string,
  knownLookup: ReadonlyMap<string, SpellingItem>,
  nowIso = new Date().toISOString(),
): CustomSpellingParseResult | CustomSpellingParseError {
  const cleanTitle = rawTitle.trim().slice(0, 60) || 'My Weekly Spelling List';
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { ok: false, error: '請先貼上每週學校單字表（至少 3 個英文單字）。' };
  }

  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const entries: CustomSpellingWordInput[] = [];
  const seen = new Set<string>();

  for (const line of lines) {
    // Strip optional leading list numbering like "1. " or "1) " or "- "
    const stripped = line.replace(/^(?:\d+[.)]\s+|[-*•]\s+)/, '').trim();
    if (!stripped) continue;

    // Check if the line has an explicit word - definition separator
    const sepMatch = stripped.match(/^([a-zA-Z]{2,24})\s*(?:\t|\s+[-–—:]\s+|:\s+)(.+)$/);
    if (sepMatch) {
      const word = sepMatch[1].toLowerCase();
      const definition = sepMatch[2].trim().slice(0, 160);
      if (CUSTOM_SPELLING_WORD_RE.test(word) && !seen.has(word)) {
        seen.add(word);
        entries.push({ word, ...(definition ? { definition } : {}) });
      }
      continue;
    }

    // Otherwise split plain word list by commas / semicolons / Chinese separators / whitespace
    const tokens = stripped
      .split(/[,;、，；\s]+/)
      .map((t) => t.replace(/[^a-zA-Z]/g, '').toLowerCase())
      .filter(Boolean);

    for (const word of tokens) {
      if (CUSTOM_SPELLING_WORD_RE.test(word) && !seen.has(word)) {
        seen.add(word);
        entries.push({ word });
      }
    }
  }

  if (entries.length < 3) {
    return {
      ok: false,
      error: `至少需要 3 個有效的英文單字（目前僅辨識到 ${entries.length} 個，純英文字母 2–24 字）。`,
    };
  }

  const capped = entries.slice(0, 25);
  let enrichedCount = 0;
  for (const entry of capped) {
    if (knownLookup.has(entry.word)) enrichedCount += 1;
  }

  const id = `custom-spell-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  return {
    ok: true,
    enrichedCount,
    record: {
      id,
      title: cleanTitle,
      createdAt: nowIso,
      words: capped,
    },
  };
}

/**
 * Converts a saved CustomSpellingSetRecord into a playable SpellingSet for SpellingBeeView.
 * Automatically enriches any word present in the built-in Spelling Bee catalog with its
 * part of speech, language of origin, syllables, memory tip, and non-spoiler sentence.
 */
export function customSpellingRecordToSet(
  record: CustomSpellingSetRecord,
  knownLookup: ReadonlyMap<string, SpellingItem>,
): SpellingSet {
  const items: SpellingItem[] = record.words.map((entry, idx) => {
    const word = entry.word.toLowerCase();
    const matched = knownLookup.get(word);
    if (matched) {
      const parentDef = entry.definition?.trim();
      const safeParentDef =
        parentDef && !new RegExp(`\\b${word}\\b`, 'i').test(parentDef) ? parentDef : undefined;
      return {
        ...matched,
        id: `${record.id}-w${idx + 1}`,
        definition: safeParentDef ?? matched.definition,
      };
    }

    const customDef = entry.definition?.trim();
    const safeDef =
      customDef && !new RegExp(`\\b${word}\\b`, 'i').test(customDef)
        ? customDef
        : GENERIC_CUSTOM_SPELLING_DEF;
    return {
      id: `${record.id}-w${idx + 1}`,
      word,
      partOfSpeech: 'noun',
      languageOfOrigin: 'old-english',
      syllables: word,
      ruleTag: 'School Weekly List',
      trickyPart: word.slice(0, Math.min(2, word.length)),
      definition: safeDef,
      contextSentence: 'Listen closely to the pronouncer and spell the weekly word ___.',
      memoryTip: `Say "${word}" slowly out loud and break it into clear sound chunks!`,
      isUnenrichedCustom: true,
    };
  });

  return {
    id: record.id,
    tier: 3,
    beeLevel: 'two-bee',
    title: record.title,
    subtitle: `Parent Weekly Spelling List · ${items.length} words`,
    badge: 'Weekly List',
    emblemCollectibleId: 'space-astro-corgi',
    isCustom: true,
    items,
  };
}

export interface WordTrickyParts {
  before: string;
  match: string;
  after: string;
}

/**
 * Splits a spelling word into `{ before, match, after }` around its first matching `trickyPart`
 * so Study Warm-Up cards and the 450-word Study List can visually highlight spelling traps.
 */
export function splitWordTrickyHighlight(
  word: string,
  trickyPart: string,
  disabled = false,
): WordTrickyParts {
  if (disabled || !word) {
    return { before: word, match: '', after: '' };
  }
  const cleanPart = trickyPart.trim().toLowerCase();
  if (!cleanPart || !/^[a-z]+$/.test(cleanPart)) {
    return { before: word, match: '', after: '' };
  }
  const idx = word.toLowerCase().indexOf(cleanPart);
  if (idx < 0) {
    return { before: word, match: '', after: '' };
  }
  return {
    before: word.slice(0, idx),
    match: word.slice(idx, idx + cleanPart.length),
    after: word.slice(idx + cleanPart.length),
  };
}

export type StudyListStatus = 'to-learn' | 'tricky' | 'mastered';
export type StudyListLevelFilter = 'all' | SpellingBeeLevel | 'custom';
export type StudyListOriginFilter = 'all' | SpellingOriginId;
export type StudyListStatusFilter = 'all' | StudyListStatus;

export interface StudyListEntry {
  entryKey: string;
  item: SpellingItem;
  set: SpellingSet;
  isCustom: boolean;
  status: StudyListStatus;
  missedCount: number;
}

export interface StudyListFilterOptions {
  level: StudyListLevelFilter;
  origin: StudyListOriginFilter;
  status: StudyListStatusFilter;
  query: string;
}

/**
 * Flattens built-in Spelling Bee sets + optional parent weekly lists into Study List entries
 * annotated with each word's live mastery status (`to-learn` | `tricky` | `mastered`).
 */
export function buildStudyListEntries(
  builtinSets: readonly SpellingSet[],
  customSets: readonly SpellingSet[],
  completedSpellingIds: readonly string[],
  wordMastery: Record<string, WordMasteryRecord>,
): StudyListEntry[] {
  const completedSet = new Set(completedSpellingIds);
  const allSets: SpellingSet[] = [...customSets, ...builtinSets];
  const entries: StudyListEntry[] = [];

  for (const set of allSets) {
    const setCompleted = completedSet.has(set.id);
    for (const item of set.items) {
      const key = item.word.trim().toLowerCase();
      const rec = wordMastery[key];
      const isEnglishRec = rec && (rec.subjectId ?? 'english') === 'english' ? rec : undefined;
      const missedCount = isEnglishRec?.missed ?? 0;
      const isTricky =
        Boolean(isEnglishRec) &&
        missedCount > 0 &&
        (isEnglishRec?.correctFirstTry ?? 0) < missedCount + 2;

      let status: StudyListStatus = 'to-learn';
      if (isTricky) {
        status = 'tricky';
      } else if (setCompleted || (isEnglishRec && isEnglishRec.correctFirstTry >= 1)) {
        status = 'mastered';
      }

      entries.push({
        entryKey: `${set.id}::${item.id}`,
        item,
        set,
        isCustom: Boolean(set.isCustom),
        status,
        missedCount,
      });
    }
  }

  return entries;
}

export function filterStudyListEntries(
  entries: readonly StudyListEntry[],
  filters: StudyListFilterOptions,
): StudyListEntry[] {
  const q = filters.query.trim().toLowerCase();
  return entries.filter((entry) => {
    if (filters.level === 'custom') {
      if (!entry.isCustom) return false;
    } else if (filters.level !== 'all') {
      if (entry.isCustom || entry.set.beeLevel !== filters.level) return false;
    }

    if (filters.origin !== 'all') {
      if (entry.item.isUnenrichedCustom || entry.item.languageOfOrigin !== filters.origin) {
        return false;
      }
    }

    if (filters.status !== 'all' && entry.status !== filters.status) {
      return false;
    }

    if (q) {
      const originSearch = entry.item.isUnenrichedCustom
        ? ''
        : `${entry.item.languageOfOrigin.replace(/-/g, ' ')} ${SPELLING_ORIGIN_GUIDES[entry.item.languageOfOrigin].label} ${SPELLING_ORIGIN_GUIDES[entry.item.languageOfOrigin].zhLabel}`;
      const haystack = `${entry.item.word} ${entry.item.syllables} ${entry.item.definition} ${entry.item.ruleTag} ${entry.set.title} ${originSearch}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });
}

/**
 * Masks any whole-word occurrences of target spelling words inside a title/label with `___`
 * so Cover & Peek self-test mode never leaks hidden target words (e.g. "Civics & Democracy").
 */
export function maskSpoilerWords(text: string, words: readonly string[]): string {
  let out = text;
  for (const w of words) {
    const clean = w.trim();
    if (!clean) continue;
    const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp(`\\b${escaped}\\b`, 'gi'), '___');
  }
  return out;
}

