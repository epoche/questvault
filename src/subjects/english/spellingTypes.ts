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
  /** Optional custom Traditional Chinese meaning for school-specific words not in built-in zh dictionary */
  zhMeaning?: string;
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

export const SPELLING_BASE_TOKENS = 42;
export const SPELLING_PERFECT_BONUS = 14;
export const SPELL_OFF_DURATION_SEC = 90;
export const SPELL_OFF_DAILY_TOKEN_CAP = 90;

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
  const streakBonus = safeStreak >= 5 ? 8 : 0;
  return Math.min(45, safeCorrect * 4 + streakBonus);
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

export function escapeSpellingRegExp(raw: string): string {
  return raw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export const CUSTOM_SPELLING_WORD_RE = /^[a-z](?:[a-z\s'-]{0,28}[a-z])$/;

export function normalizeCustomSpellingWord(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[–—]/g, '-')
    .replace(/[^a-z\s'-]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/-+/g, '-')
    .replace(/'+/g, "'")
    .replace(/^[\s'-]+|[\s'-]+$/g, '');
}

/**
 * Generates deterministic Scripps-style Vocabulary Round MCQs (listen to word -> pick definition).
 * Guarantees 4 distinct definitions, prioritizes same part-of-speech distractors to prevent
 * grammatical giveaway clues ("To ..." vs "A/An ..."), zero literal word spoilers,
 * excludes generic custom placeholders, and ensures valid correctIndex in 0..3.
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
    const escapedWord = escapeSpellingRegExp(it.word);
    return (
      def.length > 0 &&
      def.toLowerCase() !== genericNorm &&
      !new RegExp(`\\b${escapedWord}\\b`, 'i').test(def)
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
    const wordRe = new RegExp(`\\b${escapeSpellingRegExp(target.word)}\\b`, 'i');
    const seenNorm = new Set<string>([targetDefNorm, genericNorm]);
    const distractors: string[] = [];

    const shuffledPool = deterministicShuffle(
      combinedPool,
      seed * 31 + qIdx * 17 + target.word.length,
    );

    // Pass 1: strictly same part of speech to eliminate syntactic cues
    for (const candidate of shuffledPool) {
      if (distractors.length >= 3) break;
      if (candidate.partOfSpeech !== target.partOfSpeech) continue;
      if (candidate.word.toLowerCase() === target.word.toLowerCase()) continue;
      const def = candidate.definition.trim();
      const norm = def.toLowerCase();
      if (!def || seenNorm.has(norm) || wordRe.test(def)) continue;
      seenNorm.add(norm);
      distractors.push(def);
    }

    // Pass 2: cross-POS fallback only when pool lacks 3 same-POS candidates
    if (distractors.length < 3) {
      for (const candidate of shuffledPool) {
        if (distractors.length >= 3) break;
        if (candidate.word.toLowerCase() === target.word.toLowerCase()) continue;
        const def = candidate.definition.trim();
        const norm = def.toLowerCase();
        if (!def || seenNorm.has(norm) || wordRe.test(def)) continue;
        seenNorm.add(norm);
        distractors.push(def);
      }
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

export const MAX_WEEKLY_SPELLING_WORDS = 50;
export const MAX_COMPETITION_SPELLING_WORDS = 500;

export interface CustomSpellingParseResult {
  ok: true;
  record: CustomSpellingSetRecord;
  enrichedCount: number;
  unenrichedWords: string[];
  truncatedCount: number;
}

export interface CustomSpellingParseError {
  ok: false;
  error: string;
}

export function sanitizeCustomSyllables(word: string, rawSyllables?: string): string | undefined {
  if (!rawSyllables) return undefined;
  const cleaned = rawSyllables
    .trim()
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[·•・]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  if (!cleaned || !/^[a-z'-]+$/.test(cleaned)) return undefined;
  if (cleaned.replace(/[-']/g, '') !== word.toLowerCase().replace(/[\s'-]/g, '')) return undefined;
  return cleaned;
}

/**
 * Parses parent-pasted weekly school Spelling Lists (3–50 words) OR official school Spelling Bee
 * competition study lists (3–500 words) into a sanitized CustomSpellingSetRecord.
 * Supports:
 * - Plain words separated by commas, semicolons, Chinese commas, or newlines
 * - Hyphenated, spaced, and apostrophe Scripps Bee entries (e.g. `cul-de-sac`, `a cappella`, `jack-o'-lantern`)
 * - `word - definition`, `word : definition`, `word – definition`, or tab-separated lines
 * - Pipe-delimited AI-enriched lines: `word | 中文意思 | definition | contextSentence (with ___)`
 * Auto-detects how many words match the built-in Spelling Bee catalog for rich metadata enrichment.
 */
export function parseCustomSpellingList(
  rawTitle: string,
  rawText: string,
  knownLookup: ReadonlyMap<string, SpellingItem>,
  nowIso = new Date().toISOString(),
  options?: { kind?: 'weekly' | 'competition' },
): CustomSpellingParseResult | CustomSpellingParseError {
  const kind = options?.kind === 'competition' ? 'competition' : 'weekly';
  const maxWords =
    kind === 'competition' ? MAX_COMPETITION_SPELLING_WORDS : MAX_WEEKLY_SPELLING_WORDS;
  const defaultTitle =
    kind === 'competition' ? 'School Spelling Bee Official List' : 'My Weekly Spelling List';
  const cleanTitle = rawTitle.trim().slice(0, 60) || defaultTitle;
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { ok: false, error: '請先貼上單字表（至少 3 個英文單字）。' };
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

    // 1. Pipe-delimited format: word | zhMeaning | definition | contextSentence | syllables(optional)
    if (stripped.includes('|')) {
      const cols = stripped.split('|').map((c) => c.trim());
      const word = normalizeCustomSpellingWord(cols[0] ?? '');
      if (CUSTOM_SPELLING_WORD_RE.test(word) && !seen.has(word)) {
        seen.add(word);
        const zhMeaning = cols[1] ? cols[1].slice(0, 80) : undefined;
        const definition = cols[2] ? cols[2].slice(0, 160) : undefined;
        const rawSent = cols[3] ? cols[3].slice(0, 200) : undefined;
        const wordRe = new RegExp(`\\b${escapeSpellingRegExp(word)}\\b`, 'i');
        const contextSentence =
          rawSent && rawSent.includes('___') && !wordRe.test(rawSent)
            ? rawSent
            : undefined;
        const syllables = sanitizeCustomSyllables(word, cols[4]);
        entries.push({
          word,
          ...(definition ? { definition } : {}),
          ...(zhMeaning ? { zhMeaning } : {}),
          ...(syllables ? { syllables } : {}),
          ...(contextSentence ? { contextSentence } : {}),
        });
      }
      continue;
    }

    // 2. Explicit word - definition separator (requires whitespace around dash so cul-de-sac stays intact)
    const normalizedForSep = stripped.replace(/[’‘]/g, "'");
    const sepMatch = normalizedForSep.match(
      /^([a-zA-Z][a-zA-Z\s'-]{0,28}[a-zA-Z])\s*(?:\t|\s+[-–—:]\s+|:\s+)(.+)$/,
    );
    if (sepMatch) {
      const word = normalizeCustomSpellingWord(sepMatch[1]);
      const definition = sepMatch[2].trim().slice(0, 160);
      if (CUSTOM_SPELLING_WORD_RE.test(word) && !seen.has(word)) {
        seen.add(word);
        entries.push({ word, ...(definition ? { definition } : {}) });
      }
      continue;
    }

    // 3. Plain word list separated by commas / semicolons / Chinese separators,
    // or one word/multi-word Scripps entry per line (preserving spaces in multi-line lists)
    const hasExplicitDelimiter = /[,;、，；]/.test(stripped);
    let rawTokens: string[];
    if (hasExplicitDelimiter) {
      rawTokens = stripped.split(/[,;、，；]+/);
    } else if (lines.length >= 3 && stripped.split(/\s+/).length <= 3) {
      // Multi-line list with 1 entry per line (supports e.g. "a cappella", "faux pas", "cul-de-sac")
      rawTokens = [stripped];
    } else {
      rawTokens = stripped.split(/\s+/);
    }

    const tokens = rawTokens.map(normalizeCustomSpellingWord).filter(Boolean);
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
      error: `至少需要 3 個有效的英文單字（目前僅辨識到 ${entries.length} 個，支援連字號、空格與撇號，2–30 字元）。`,
    };
  }

  const truncatedCount = Math.max(0, entries.length - maxWords);
  const capped = entries.slice(0, maxWords);
  let enrichedCount = 0;
  const unenrichedWords: string[] = [];
  for (const entry of capped) {
    if (knownLookup.has(entry.word)) {
      enrichedCount += 1;
    } else if (!entry.definition && !entry.zhMeaning) {
      unenrichedWords.push(entry.word);
    }
  }

  const id = `custom-spell-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  return {
    ok: true,
    enrichedCount,
    unenrichedWords,
    truncatedCount,
    record: {
      id,
      title: cleanTitle,
      createdAt: nowIso,
      ...(kind === 'competition' ? { kind: 'competition' } : {}),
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
  const isCompetition = record.kind === 'competition';
  const items: SpellingItem[] = record.words.map((entry, idx) => {
    const word = normalizeCustomSpellingWord(entry.word) || entry.word.toLowerCase();
    const wordRe = new RegExp(`\\b${escapeSpellingRegExp(word)}\\b`, 'i');
    const matched = knownLookup.get(word);
    if (matched) {
      const parentDef = entry.definition?.trim();
      const safeParentDef = parentDef && !wordRe.test(parentDef) ? parentDef : undefined;
      return {
        ...matched,
        id: `${record.id}-w${idx + 1}`,
        definition: safeParentDef ?? matched.definition,
        ...(entry.zhMeaning?.trim() ? { zhMeaning: entry.zhMeaning.trim() } : {}),
      };
    }

    const customDef = entry.definition?.trim();
    const safeDef =
      customDef && !wordRe.test(customDef) ? customDef : GENERIC_CUSTOM_SPELLING_DEF;
    const customSent = entry.contextSentence?.trim();
    const safeSent =
      customSent && customSent.includes('___') && !wordRe.test(customSent)
        ? customSent
        : 'Listen closely to the pronouncer and spell the word ___.';
    const customSyllables = sanitizeCustomSyllables(word, entry.syllables);
    return {
      id: `${record.id}-w${idx + 1}`,
      word,
      partOfSpeech: 'noun',
      languageOfOrigin: 'old-english',
      syllables: customSyllables ?? word,
      ruleTag: isCompetition ? 'Official Competition List' : 'School Weekly List',
      trickyPart: word.slice(0, Math.min(2, word.length)),
      definition: safeDef,
      contextSentence: safeSent,
      memoryTip: `Say "${word}" slowly out loud and break it into clear sound chunks!`,
      ...(entry.zhMeaning?.trim() ? { zhMeaning: entry.zhMeaning.trim() } : {}),
      isUnenrichedCustom: true,
    };
  });

  return {
    id: record.id,
    tier: 3,
    beeLevel: 'two-bee',
    title: record.title,
    subtitle: isCompetition
      ? `Official School Spelling Bee List · ${items.length} words`
      : `Parent Weekly Spelling List · ${items.length} words`,
    badge: isCompetition ? 'Official List' : 'Weekly List',
    emblemCollectibleId: isCompetition ? 'space-star-owl' : 'space-astro-corgi',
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
  spellingVerifiedWords?: Record<string, import('../../core/types').SpellingVerifiedRecord>,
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
      const vRec = spellingVerifiedWords?.[key];
      const missedCount = Math.max(vRec?.missedCount ?? 0, isEnglishRec?.missed ?? 0);
      const isTricky =
        Boolean(vRec && !vRec.verified && (vRec.missedCount ?? 0) > 0) ||
        (Boolean(isEnglishRec) &&
          (isEnglishRec?.missed ?? 0) > 0 &&
          (isEnglishRec?.correctFirstTry ?? 0) < (isEnglishRec?.missed ?? 0) + 2);

      let status: StudyListStatus = 'to-learn';
      if (isTricky) {
        status = 'tricky';
      } else if (vRec?.verified || setCompleted || (isEnglishRec && isEnglishRec.correctFirstTry >= 1)) {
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
  zhMeaningLookup?: (word: string) => string | undefined,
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
      const zhMeaning = zhMeaningLookup ? (zhMeaningLookup(entry.item.word) ?? '') : '';
      const haystack = `${entry.item.word} ${entry.item.syllables} ${entry.item.definition} ${entry.item.contextSentence} ${zhMeaning} ${entry.item.ruleTag} ${entry.set.title} ${originSearch}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });
}

const EXPLICIT_STRESS_INDEX: Readonly<Record<string, number>> = {
  aquarium: 1,
  chihuahua: 1,
  ikebana: 2,
  juggernaut: 0,
  veranda: 1,
  maharaja: 2,
  stationary: 0,
  stationery: 0,
  principle: 0,
  principal: 0,
  capitol: 0,
  capital: 0,
  complement: 0,
  compliment: 0,
  counsel: 0,
  council: 0,
  discreet: 1,
  pneumonia: 1,
  entrepreneur: 3,
  connoisseur: 2,
  rendezvous: 0,
  camouflage: 0,
  sabotage: 0,
  cappuccino: 2,
  archipelago: 2,
  crescendo: 1,
  staccato: 1,
  concerto: 1,
  arpeggio: 1,
  impresario: 2,
  risotto: 1,
  zucchini: 1,
  paparazzi: 2,
  quesadilla: 2,
  armadillo: 2,
  sombrero: 1,
  chinchilla: 1,
  tsunami: 1,
  teriyaki: 2,
  karaoke: 2,
  bonsai: 0,
  nirvana: 1,
  bungalow: 0,
  bougainvillea: 2,
  sarsaparilla: 3,
  chiaroscuro: 3,
  verisimilitude: 3,
  sesquipedalian: 3,
  surreptitious: 2,
  ubiquitous: 1,
  magnanimous: 1,
  perspicacious: 2,
  soliloquy: 1,
  sacrilegious: 2,
  supersede: 2,
  corroborate: 1,
  ameliorate: 1,
  indefatigable: 2,
  conscientious: 2,
  procrastinate: 1,
  exhilarate: 1,
  acquiesce: 2,
  democracy: 1,
  environment: 1,
  museum: 1,
  volcano: 1,
  tomorrow: 1,
  umbrella: 1,
  remember: 1,
  important: 1,
  beginning: 1,
  although: 1,
  enough: 1,
  because: 1,
  believe: 1,
  receive: 1,
  achieve: 1,
  surprise: 1,
  giraffe: 1,
  balloon: 1,
  kangaroo: 2,
  silhouette: 2,
  bouquet: 1,
  ballet: 1,
  croissant: 1,
  meringue: 1,
  kaleidoscope: 1,
  catastrophe: 1,
  apostrophe: 1,
  hyperbole: 1,
  extraordinary: 1,
  algorithm: 0,
  azimuth: 0,
  alchemy: 0,
  zenith: 0,
  // Wave 4 Layer 2 audit: exact primary stress overrides for all non-initial / heuristic-exception catalog words
  committee: 1,
  etiquette: 0,
  guardian: 0,
  courteous: 0,
  accommodate: 1,
  iguana: 1,
  unfair: 1,
  unlock: 1,
  rebuild: 1,
  replay: 1,
  remind: 1,
  guitar: 1,
  enormous: 1,
  equator: 1,
  peninsula: 1,
  plateau: 1,
  savanna: 1,
  frontier: 1,
  perimeter: 1,
  spaghetti: 1,
  confetti: 1,
  mosquito: 1,
  tortilla: 1,
  shampoo: 1,
  occurrence: 1,
  embarrass: 1,
  exaggerate: 1,
  millennium: 1,
  possess: 1,
  receipt: 1,
  campaign: 1,
  condemn: 1,
  appearance: 1,
  performance: 1,
  attendance: 1,
  convenience: 1,
  intelligence: 1,
  acceptable: 1,
  remarkable: 1,
  accessible: 1,
  compatible: 1,
  hypothesis: 1,
  observatory: 1,
  amendment: 1,
  vocabulary: 1,
  rehearsal: 1,
  applause: 1,
  equivalent: 1,
  denominator: 1,
  coordinate: 1,
  diameter: 1,
  enthusiasm: 1,
  bureaucracy: 1,
  chrysanthemum: 1,
  chameleon: 1,
  ephemeral: 1,
  cacophony: 1,
  chateau: 1,
  chapeau: 1,
  violin: 2,
  origami: 2,
  recommend: 2,
  independent: 2,
  perseverance: 2,
  interrupt: 2,
  irresistible: 2,
  photosynthesis: 2,
  auditorium: 2,
  questionnaire: 2,
  fluorescent: 2,
  pterodactyl: 2,
  metamorphosis: 2,
  eucalyptus: 2,
  onomatopoeia: 4,
  // Wave 2B Homophone Twins primary stress overrides
  serial: 0,
  discrete: 1,
  precede: 1,
  proceed: 1,
};

/**
 * Splits a hyphenated syllable string and identifies the primary stressed syllable index
 * so Study List & Quick Triage cards can highlight spoken stress (e.g. i · ke · ˈba · na).
 */
export function splitSyllablesWithStress(
  word: string,
  syllables: string,
): { parts: string[]; stressIndex: number } {
  const parts = syllables
    .split('-')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length <= 1) {
    return { parts: parts.length === 1 ? parts : [word], stressIndex: 0 };
  }

  const lowerWord = word.trim().toLowerCase();
  const explicit = EXPLICIT_STRESS_INDEX[lowerWord];
  if (explicit !== undefined) {
    return {
      parts,
      stressIndex: Math.max(0, Math.min(parts.length - 1, explicit)),
    };
  }

  // English stress phonology heuristics for multi-syllable words
  if (/(?:ee|eer|ese|ette|ique|oon|aire)$/.test(lowerWord)) {
    return { parts, stressIndex: parts.length - 1 };
  }
  if (/(?:tion|sion|cian|cious|tious|ious|eous|ial|ian|ic)$/.test(lowerWord)) {
    return { parts, stressIndex: Math.max(0, parts.length - 2) };
  }
  if (parts.length >= 3 && /(?:ity|ical|graphy|logy|metry|omy|ophy)$/.test(lowerWord)) {
    return { parts, stressIndex: Math.max(0, parts.length - 3) };
  }
  return { parts, stressIndex: 0 };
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

