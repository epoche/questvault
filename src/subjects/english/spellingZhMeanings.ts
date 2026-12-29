import { SPELLING_ZH_MEANINGS_PART1 } from './spellingZhMeaningsPart1';
import { SPELLING_ZH_MEANINGS_PART2 } from './spellingZhMeaningsPart2';

/**
 * Unified 460-word Taiwan Traditional Chinese meaning dictionary for the entire
 * Scripps-style Spelling Bee catalog (One Bee 160 + Two Bee 200 + Three Bee 100).
 *
 * Isolated in its own Vite leaf chunk (`subject-english-spelling-zh`) so the main
 * home bundle stays lean and only lazy Spelling Study/Diagnostic views load it.
 */
export const SPELLING_ZH_MEANINGS: Readonly<Record<string, string>> = {
  ...SPELLING_ZH_MEANINGS_PART1,
  ...SPELLING_ZH_MEANINGS_PART2,
};

/** Preserved meanings for 5 retired Three Bee words upgraded in Wave 4 so legacy saves/custom lists never lose translations. */
const LEGACY_SPELLING_ZH_MEANINGS: Readonly<Record<string, string>> = {
  siesta: '午後小睡',
  haiku: '日本俳句短詩',
  cheetah: '獵豹',
  jungle: '熱帶叢林',
  avatar: '虛擬頭像、化身',
};

/**
 * Looks up the Taiwan Traditional Chinese meaning for any Spelling Bee word
 * (case-insensitive, trimmed). Returns `undefined` for unenriched custom words.
 */
export function getSpellingZhMeaning(word: string): string | undefined {
  const key = word.trim().toLowerCase();
  if (!key) return undefined;
  return SPELLING_ZH_MEANINGS[key] ?? LEGACY_SPELLING_ZH_MEANINGS[key];
}
