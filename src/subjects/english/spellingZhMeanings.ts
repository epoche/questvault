import { SPELLING_ZH_MEANINGS_PART1 } from './spellingZhMeaningsPart1';
import { SPELLING_ZH_MEANINGS_PART2 } from './spellingZhMeaningsPart2';

/**
 * Unified 450-word Taiwan Traditional Chinese meaning dictionary for the entire
 * Scripps-style Spelling Bee catalog (One Bee 160 + Two Bee 190 + Three Bee 100).
 *
 * Isolated in its own Vite leaf chunk (`subject-english-spelling-zh`) so the main
 * home bundle stays lean and only lazy Spelling Study/Diagnostic views load it.
 */
export const SPELLING_ZH_MEANINGS: Readonly<Record<string, string>> = {
  ...SPELLING_ZH_MEANINGS_PART1,
  ...SPELLING_ZH_MEANINGS_PART2,
};

/**
 * Looks up the Taiwan Traditional Chinese meaning for any Spelling Bee word
 * (case-insensitive, trimmed). Returns `undefined` for unenriched custom words.
 */
export function getSpellingZhMeaning(word: string): string | undefined {
  const key = word.trim().toLowerCase();
  if (!key) return undefined;
  return SPELLING_ZH_MEANINGS[key];
}
