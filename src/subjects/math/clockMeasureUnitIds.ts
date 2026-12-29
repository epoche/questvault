/**
 * Tiny zero-dependency leaf list of valid Clock & Measurement unit IDs.
 * Imported by `src/core/repository.ts` so `shared-core` does not eagerly bundle
 * the 99 kB `clockMeasureEngine.ts` generator on initial Home load.
 */
export const CLOCK_MEASURE_UNIT_IDS = [
  'clock-basic',
  'clock-exact',
  'clock-elapsed',
  'clock-schedule',
  'measure-ruler',
  'measure-unit-sense',
  'measure-beaker-scale',
  'measure-conversions',
  'clock-24h-duration',
  'measure-multi-step',
  'clock-g6-angles-midnight',
  'measure-g6-tw-large-units',
  'measure-g6-volume-displacement',
] as const;

export const VALID_CLOCK_MEASURE_UNIT_IDS: ReadonlySet<string> = new Set(CLOCK_MEASURE_UNIT_IDS);
