import type { DifficultyTier } from '../../core/types';
import type { ExploreUnit } from './exploreTypes';
import { SCIENCE_UNITS_G2_G3 } from './scienceUnitsG2G3';
import { SCIENCE_UNITS_G4_G5 } from './scienceUnitsG4G5';
import { SCIENCE_UNITS_GRADE6 } from './scienceUnitsGrade6';
import { SCIENCE_UNITS_EXPANSION } from './scienceUnitsExpansion';
import { SCIENCE_UNITS_WAVE2 } from './scienceUnitsWave2';
import { SCIENCE_INQUIRY_WAVE3_BY_UNIT } from './scienceInquiryWave3';

export const SCIENCE_EXPLORE_UNITS: ExploreUnit[] = [
  ...SCIENCE_UNITS_G2_G3,
  ...SCIENCE_UNITS_G4_G5,
  ...SCIENCE_UNITS_GRADE6,
  ...SCIENCE_UNITS_EXPANSION,
  ...SCIENCE_UNITS_WAVE2,
].map((unit) => {
  const inquiryQ = SCIENCE_INQUIRY_WAVE3_BY_UNIT[unit.id];
  return inquiryQ ? { ...unit, questions: [...unit.questions, inquiryQ] } : unit;
});

export function getScienceUnitsByTier(tier: DifficultyTier): ExploreUnit[] {
  return SCIENCE_EXPLORE_UNITS.filter((u) => u.tier === tier);
}

export function getScienceUnitById(id: string): ExploreUnit | undefined {
  return SCIENCE_EXPLORE_UNITS.find((u) => u.id === id);
}
