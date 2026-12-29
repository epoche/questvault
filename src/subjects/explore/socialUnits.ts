import type { DifficultyTier } from '../../core/types';
import type { ExploreUnit } from './exploreTypes';
import { SOCIAL_UNITS_G2_G3 } from './socialUnitsG2G3';
import { SOCIAL_UNITS_G4_G5 } from './socialUnitsG4G5';
import { SOCIAL_UNITS_GRADE6 } from './socialUnitsGrade6';

export const SOCIAL_EXPLORE_UNITS: ExploreUnit[] = [
  ...SOCIAL_UNITS_G2_G3,
  ...SOCIAL_UNITS_G4_G5,
  ...SOCIAL_UNITS_GRADE6,
];

export function getSocialUnitsByTier(tier: DifficultyTier): ExploreUnit[] {
  return SOCIAL_EXPLORE_UNITS.filter((u) => u.tier === tier);
}

export function getSocialUnitById(id: string): ExploreUnit | undefined {
  return SOCIAL_EXPLORE_UNITS.find((u) => u.id === id);
}
