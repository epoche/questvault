import type { DifficultyTier } from '../../core/types';
import type { ExploreUnit } from './exploreTypes';
import { SCIENCE_UNITS_G2_G3 } from './scienceUnitsG2G3';
import { SCIENCE_UNITS_G4_G5 } from './scienceUnitsG4G5';
import { SCIENCE_UNITS_GRADE6 } from './scienceUnitsGrade6';

export const SCIENCE_EXPLORE_UNITS: ExploreUnit[] = [
  ...SCIENCE_UNITS_G2_G3,
  ...SCIENCE_UNITS_G4_G5,
  ...SCIENCE_UNITS_GRADE6,
];

export function getScienceUnitsByTier(tier: DifficultyTier): ExploreUnit[] {
  return SCIENCE_EXPLORE_UNITS.filter((u) => u.tier === tier);
}

export function getScienceUnitById(id: string): ExploreUnit | undefined {
  return SCIENCE_EXPLORE_UNITS.find((u) => u.id === id);
}
