/**
 * QuestVault Design System v2.0 — Canonical Semantic Tokens
 *
 * Single source of truth shared across UI surfaces, warm-cocoa vector illustrations,
 * and storybook-harmonized academic diagrams.
 *
 * Policy (see DESIGN.md):
 * - UI text keeps high-contrast Espresso Ink (#1C1917) over sunlit cream parchment (#FAF7F2).
 * - ALL illustrated artwork & diagrams under src/ui/artwork/ use Warm Cocoa Ink
 *   (#4A3426 / #5C4033) or hue-matched deep tones — NEVER stark pure black (#000 / #1C1917).
 */

export const QV_SURFACE_COLORS = {
  canvas: '#FAF7F2',
  surface: '#FFFFFF',
  surfaceWarm: '#FFFDF9',
  surfaceSubtle: '#F3EFE7',
  parchmentTint: '#FAF4E8',
  border: '#E7E2D8',
  borderWarm: '#E5DFD3',
} as const;

export const QV_INK_COLORS = {
  /** High-contrast ink reserved for UI typography and tabular readouts. */
  uiPrimary: '#1C1917',
  uiMuted: '#57534E',
  /** Canonical primary contour stroke for SVG illustrations & teaching diagrams. */
  cocoaDeep: '#4A3426',
  /** Storybook watercolor ink for pouches, medallions, and softer contours. */
  cocoaMid: '#5C4033',
  /** Secondary sketch details, axis ticks, and subtle callout leader lines. */
  cocoaSoft: '#7C5D4A',
  /** Warm ambient grounding shadow under figurines, plants, and diagram apparatuses. */
  cocoaShadow: 'rgba(74, 52, 38, 0.16)',
} as const;

export const QV_ACCENT_COLORS = {
  cobalt: '#2563EB',
  gold: '#F59E0B',
  emerald: '#059669',
  coral: '#E11D48',
  violet: '#7C3AED',
  teal: '#0D9488',
} as const;

export const QV_DIAGRAM_PALETTE = {
  paperBg: '#FFFDF9',
  paperPanel: '#FAF5EC',
  paperBorder: '#E5DAC8',
  ink: '#4A3426',
  inkMuted: '#6E5544',
  leaderLine: '#8C6E58',
  leafLight: '#86D693',
  leafMid: '#489F68',
  leafDeep: '#2D6E49',
  stem: '#5E9B52',
  petalSoft: '#F9A8BC',
  petalDeep: '#E45A7F',
  pollenGold: '#F6C445',
  soilLight: '#C59A72',
  soilMid: '#9B6F49',
  soilDeep: '#6B472B',
  waterLight: '#BAE6FD',
  waterMid: '#38BDF8',
  waterDeep: '#0284C7',
  sunGlow: '#FDE68A',
  sunCore: '#F59E0B',
} as const;

export const QV_WEBP_BUDGETS = {
  rooms: { width: 1600, height: 900, maxKb: 250, requireAlpha: false },
  decor: { longestEdge: 240, maxKb: 50, requireAlpha: true },
  packsClassic: { width: 360, height: 480, maxKb: 50, requireAlpha: false },
  packsStorybook: { width: 480, height: 720, maxKb: 50, requireAlpha: false },
  cards: { width: 540, height: 720, maxKb: 75, requireAlpha: false },
  figurines: { width: 288, height: 288, maxKb: 35, requireAlpha: true },
  scenes: { width: 1200, height: 675, maxKb: 200, requireAlpha: false },
} as const;

export const QV_STORYBOOK_SCENE_FILES = [
  'adventure-map.webp',
  'boba-cafe.webp',
  'deep-fishing.webp',
] as const;
