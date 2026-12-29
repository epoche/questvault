import type { DifficultyTier } from '../../core/types';
import { IDIOM_CONTEXT_SETS as IDIOM_CONTEXT_SETS_BASE } from './idiomContextSets';
import { IDIOM_CONTEXT_SETS_GRADE6 } from './idiomContextSetsGrade6';
import type { MeasureIdiomSet } from './measureIdiomTypes';
import { MEASURE_WORD_SETS } from './measureSets';

export type { MeasureIdiomKind, MeasureIdiomQuestion, MeasureIdiomSet } from './measureIdiomTypes';
export { IDIOM_CONTEXT_SETS_GRADE6 } from './idiomContextSetsGrade6';
export { MEASURE_WORD_SETS } from './measureSets';

export const IDIOM_CONTEXT_SETS: MeasureIdiomSet[] = [
  ...IDIOM_CONTEXT_SETS_BASE,
  ...IDIOM_CONTEXT_SETS_GRADE6,
];

export const BUILTIN_MEASURE_IDIOM_SETS: MeasureIdiomSet[] = [
  ...MEASURE_WORD_SETS,
  ...IDIOM_CONTEXT_SETS,
];

export function getMeasureIdiomSetsByTier(tier: DifficultyTier): MeasureIdiomSet[] {
  return BUILTIN_MEASURE_IDIOM_SETS.filter((s) => s.tier === tier);
}
