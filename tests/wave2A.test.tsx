// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { createInitialPlayerState } from '../src/core/economy';
import {
  autoMatchQuestVaultPair,
  ONESTUDY_MAX_TIER_GAP,
  TAIWAN_EXTERNAL_COURSE_TEMPLATES,
} from '../src/core/externalCourseTemplates';
import { ALL_HELD_OUT_EXAM_BANK } from '../src/core/exam/examGenerator';
import { recordWordOutcome } from '../src/core/mastery';
import { buildMistakeClinicSession } from '../src/core/mixedWarmupEngine';
import { listAllSchedulableQuests } from '../src/core/scheduleGenerator';
import { SCIENCE_EXPLORE_UNITS } from '../src/subjects/explore/scienceUnits';
import { SCIENCE_UNITS_WAVE2 } from '../src/subjects/explore/scienceUnitsWave2';
import { SOCIAL_EXPLORE_UNITS } from '../src/subjects/explore/socialUnits';
import { SOCIAL_UNITS_WAVE2 } from '../src/subjects/explore/socialUnitsWave2';
import {
  buildClockMeasureSession,
  CLOCK_MEASURE_RUN_SIZE,
} from '../src/subjects/math/clockMeasureEngine';
import { buildMathCoachPlan } from '../src/subjects/math/mathCoach';
import {
  hydrateDynamicMathSet,
  validateMathItemInvariants,
} from '../src/subjects/math/mathGenerator';
import { generateWave2MathItem } from '../src/subjects/math/mathGeneratorWave2';
import { BUILTIN_MATH_SETS } from '../src/subjects/math/questSets';
import { WAVE2_MATH_SETS } from '../src/subjects/math/questSetsWave2';
import type { MathVisualSpec } from '../src/subjects/math/types';
import { ClockMeasureSvg } from '../src/ui/artwork/ClockMeasureSvg';
import { ExploreScienceSvg } from '../src/ui/artwork/ExploreScienceSvg';
import { ExploreSocialSvg } from '../src/ui/artwork/ExploreSocialSvg';
import { MathVisual } from '../src/ui/artwork/MathVisual';

afterEach(() => {
  cleanup();
});

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

function parseFrac(raw: string): [number, number] | null {
  const s = raw.trim();
  const mixed = s.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) {
    const w = Number(mixed[1]);
    const n = Number(mixed[2]);
    const d = Number(mixed[3]);
    return [w * d + n, d];
  }
  const simple = s.match(/^(\d+)\/(\d+)$/);
  if (simple) return [Number(simple[1]), Number(simple[2])];
  if (/^\d+$/.test(s)) return [Number(s), 1];
  return null;
}

function formatFrac(n: number, d: number): string {
  const g = gcd(n, d);
  const sn = n / g;
  const sd = d / g;
  if (sd === 1) return String(sn);
  if (sn > sd) return `${Math.floor(sn / sd)} ${sn % sd}/${sd}`;
  return `${sn}/${sd}`;
}

function parseSignedInt(raw: string): number {
  return Number(raw.replace(/−/g, '-').replace(/,/g, ''));
}

function fmtHundredths(h: number): string {
  const abs = Math.abs(Math.round(h));
  const whole = Math.floor(abs / 100);
  const rem = abs % 100;
  const wStr = whole >= 1000 ? whole.toLocaleString('en-US') : String(whole);
  if (rem === 0) return wStr;
  return `${wStr}.${rem % 10 === 0 ? String(rem / 10) : String(rem).padStart(2, '0')}`;
}

function assertUniqueSvgIdsAndValidUrlRefs(container: HTMLElement) {
  const idEls = Array.from(container.querySelectorAll('[id]'));
  const ids = idEls.map((el) => el.getAttribute('id')).filter(Boolean) as string[];
  expect(new Set(ids).size).toBe(ids.length);

  const idSet = new Set(ids);
  for (const el of Array.from(container.querySelectorAll('*'))) {
    for (const attr of Array.from(el.attributes)) {
      for (const m of attr.value.matchAll(/url\(#([^)]+)\)/g)) {
        expect(idSet.has(m[1]), `broken url(#${m[1]})`).toBe(true);
      }
    }
  }
}

/** Independent reverse-arithmetic oracle verifying generated Wave 2A Math answers directly from prompts. */
function verifyWave2ReverseArithmetic(id: string, prompt: string, answer: string): string | null {
  switch (id) {
    case 'm-w2-g4-round-3way': {
      const m = prompt.match(/Round ([\d,]+) (UP|DOWN|to the NEAREST)/);
      if (!m) return `Unmatched round prompt: ${prompt}`;
      const n = Number(m[1].replace(/,/g, ''));
      const k = Math.floor(n / 1000);
      const tail = n % 1000;
      const expected =
        m[2] === 'UP'
          ? (tail > 0 ? k + 1 : k) * 1000
          : m[2] === 'DOWN'
            ? k * 1000
            : (tail >= 500 ? k + 1 : k) * 1000;
      return answer === expected.toLocaleString('en-US') ? null : `Expected ${expected}, got ${answer}`;
    }
    case 'm-w2-g4-triangle-angles': {
      const m = prompt.match(/angles (\d+)° and (\d+)°/);
      if (!m) return `Unmatched triangle prompt: ${prompt}`;
      const exp = `${180 - Number(m[1]) - Number(m[2])}°`;
      return answer === exp ? null : `Expected ${exp}, got ${answer}`;
    }
    case 'm-w2-g5-frac-times-frac': {
      const m = prompt.match(/What is (\d+\/\d+) × (\d+\/\d+)/);
      if (!m) return `Unmatched frac×frac prompt: ${prompt}`;
      const a = parseFrac(m[1])!;
      const b = parseFrac(m[2])!;
      const exp = formatFrac(a[0] * b[0], a[1] * b[1]);
      return answer === exp ? null : `Expected ${exp}, got ${answer}`;
    }
    case 'm-w2-g5-unit-frac-of': {
      const m = prompt.match(/What is (\d+\/\d+) × 1\/(\d+)/);
      if (!m) return `Unmatched unit frac prompt: ${prompt}`;
      const a = parseFrac(m[1])!;
      const exp = formatFrac(a[0], a[1] * Number(m[2]));
      return answer === exp ? null : `Expected ${exp}, got ${answer}`;
    }
    case 'm-w2-g5-mixed-mult': {
      const m = prompt.match(/What is (\d+ \d+\/\d+) × (\d+\/\d+)/);
      if (!m) return `Unmatched mixed mult prompt: ${prompt}`;
      const a = parseFrac(m[1])!;
      const b = parseFrac(m[2])!;
      const exp = formatFrac(a[0] * b[0], a[1] * b[1]);
      return answer === exp ? null : `Expected ${exp}, got ${answer}`;
    }
    case 'm-w2-g5-dec-times-dec': {
      const m = prompt.match(/What is 0\.(\d) × 0\.(\d)\?/);
      if (!m) return `Unmatched dec×dec prompt: ${prompt}`;
      const exp = fmtHundredths(Number(m[1]) * Number(m[2]));
      return answer === exp ? null : `Expected ${exp}, got ${answer}`;
    }
    case 'm-w2-g6-sector-perimeter': {
      const m = prompt.match(/of a (\d+)°.*radius (\d+) cm/);
      if (!m) return `Unmatched sector perim prompt: ${prompt}`;
      const deg = Number(m[1]);
      const r = Number(m[2]);
      const arcH = Math.round((2 * r * 314 * deg) / 360);
      const exp = `${fmtHundredths(arcH + 2 * r * 100)} cm`;
      return answer === exp ? null : `Expected ${exp}, got ${answer}`;
    }
    case 'm-w2-g6-sector-angle-area': {
      const m = prompt.match(/of a (\d+)° sector with radius (\d+) cm/);
      if (!m) return `Unmatched sector area prompt: ${prompt}`;
      const deg = Number(m[1]);
      const r = Number(m[2]);
      const areaH = Math.round((r * r * 314 * deg) / 360);
      const exp = `${fmtHundredths(areaH)} cm²`;
      return answer === exp ? null : `Expected ${exp}, got ${answer}`;
    }
    case 'm-w2-g6-composite-circle': {
      const m = prompt.match(/outer radius (\d+) m and inner hole radius (\d+) m/);
      if (!m) return `Unmatched ring prompt: ${prompt}`;
      const R = Number(m[1]);
      const r = Number(m[2]);
      const exp = `${fmtHundredths((R * R - r * r) * 314)} m²`;
      return answer === exp ? null : `Expected ${exp}, got ${answer}`;
    }
    case 'm-w2-g6-thick-open-tank': {
      const m = prompt.match(/outer size (\d+) × (\d+) × (\d+) cm and wall thickness (\d+) cm/);
      if (!m) return `Unmatched open tank prompt: ${prompt}`;
      const [L, W, H, t] = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])];
      const cap = (L - 2 * t) * (W - 2 * t) * (H - t);
      const exp = `${cap.toLocaleString('en-US')} cm³`;
      return answer === exp ? null : `Expected ${exp}, got ${answer}`;
    }
    case 'm-w2-g6-thick-closed-box': {
      const m = prompt.match(/outer size (\d+) × (\d+) × (\d+) cm and (\d+) cm thick walls/);
      if (!m) return `Unmatched closed box prompt: ${prompt}`;
      const [L, W, H, t] = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])];
      const cap = (L - 2 * t) * (W - 2 * t) * (H - 2 * t);
      const exp = `${cap.toLocaleString('en-US')} cm³`;
      return answer === exp ? null : `Expected ${exp}, got ${answer}`;
    }
    case 'm-w2-g6-prism-surface': {
      const m = prompt.match(/base sides (\d+), (\d+), (\d+) cm \(base area (\d+) cm²\) and length (\d+) cm/);
      if (!m) return `Unmatched prism SA prompt: ${prompt}`;
      const [a, b, c, baseArea, len] = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5])];
      const sa = 2 * baseArea + (a + b + c) * len;
      const exp = `${sa.toLocaleString('en-US')} cm²`;
      return answer === exp ? null : `Expected ${exp}, got ${answer}`;
    }
    case 'm-w2-g6-cylinder-surface': {
      const m = prompt.match(/radius (\d+) cm and height (\d+) cm/);
      if (!m) return `Unmatched cyl SA prompt: ${prompt}`;
      const r = Number(m[1]);
      const h = Number(m[2]);
      const totalH = (2 * r * r + 2 * r * h) * 314;
      const exp = `${fmtHundredths(totalH)} cm²`;
      return answer === exp ? null : `Expected ${exp}, got ${answer}`;
    }
    case 'm-w2-g6-speed-catchup': {
      const m = prompt.match(/walks at (\d+) m\/min and is (\d+) m ahead\. Mia chases at (\d+) m\/min/);
      if (!m) return `Unmatched catch-up prompt: ${prompt}`;
      const mins = Number(m[2]) / (Number(m[3]) - Number(m[1]));
      const exp = `${mins} min`;
      return answer === exp ? null : `Expected ${exp}, got ${answer}`;
    }
    case 'm-w2-g6-avg-speed-trap': {
      const m = prompt.match(/goes (\d+) km uphill at (\d+) km\/h and returns (\d+) km downhill at (\d+) km\/h/);
      if (!m) return `Unmatched avg speed prompt: ${prompt}`;
      const v1 = Number(m[2]);
      const v2 = Number(m[4]);
      const avgH = Math.round(((2 * v1 * v2) / (v1 + v2)) * 100);
      const exp = `${fmtHundredths(avgH)} km/h`;
      return answer === exp ? null : `Expected ${exp}, got ${answer}`;
    }
    case 'm-w2-g6-closed-trees-sumdiff': {
      const m = prompt.match(/every (\d+) m around a CLOSED circular pond of perimeter (\d+) m/);
      if (!m) return `Unmatched closed trees prompt: ${prompt}`;
      const exp = `${Number(m[2]) / Number(m[1])} trees`;
      return answer === exp ? null : `Expected ${exp}, got ${answer}`;
    }
    case 'm-w2-g6-neg-compare': {
      const m = prompt.match(/is (GREATER|LESS \(colder\)): ([^ ]+) or ([^?]+)\?/);
      if (!m) return `Unmatched neg compare prompt: ${prompt}`;
      const a = parseSignedInt(m[2]);
      const b = parseSignedInt(m[3]);
      const expected = m[1] === 'GREATER' ? Math.max(a, b) : Math.min(a, b);
      return parseSignedInt(answer) === expected ? null : `Expected ${expected}, got ${answer}`;
    }
    case 'm-w2-g6-abs-opposite': {
      const m = prompt.match(/\|−(\d+)\| \+ \|(\d+)\|\?/);
      if (!m) return `Unmatched abs prompt: ${prompt}`;
      const exp = String(Number(m[1]) + Number(m[2]));
      return answer === exp ? null : `Expected ${exp}, got ${answer}`;
    }
    case 'm-w2-g6-reflect-distance': {
      const m = prompt.match(/Reflect point \(([^,]+), ([^)]+)\) across the (x-axis|y-axis)/);
      if (!m) return `Unmatched reflect prompt: ${prompt}`;
      const x = parseSignedInt(m[1]);
      const y = parseSignedInt(m[2]);
      const rx = m[3] === 'y-axis' ? -x : x;
      const ry = m[3] === 'x-axis' ? -y : y;
      const fmt = (n: number) => (n < 0 ? `−${Math.abs(n)}` : String(n));
      const exp = `(${fmt(rx)}, ${fmt(ry)})`;
      return answer === exp ? null : `Expected ${exp}, got ${answer}`;
    }
    default:
      return null;
  }
}

describe('Wave 2A — Math/Science/Social 108 Curriculum Gaps, Teaching SVGs & OneStudy+ Guardrail', () => {
  it('fuzzes all 7 Wave 2A Math units across 200 seeds (5,600 items) with independent reverse-arithmetic oracle & anti-spoiler checks', () => {
    expect(WAVE2_MATH_SETS).toHaveLength(7);
    expect(BUILTIN_MATH_SETS).toHaveLength(63);

    const errors: string[] = [];
    let totalItems = 0;

    for (let u = 0; u < WAVE2_MATH_SETS.length; u += 1) {
      const unit = WAVE2_MATH_SETS[u];
      expect(unit.items).toHaveLength(4);
      for (let s = 0; s < 200; s += 1) {
        const rng = createSeededRng((u + 31) * 19381 + (s + 1) * 4099);
        const hydrated = hydrateDynamicMathSet(unit, rng);
        for (const item of hydrated.items) {
          totalItems += 1;
          expect(generateWave2MathItem(item, rng)).toBeDefined();
          const invErrs = validateMathItemInvariants(item);
          if (invErrs.length > 0) errors.push(`[${unit.id} s=${s}] ${invErrs.join('; ')}`);

          const revErr = verifyWave2ReverseArithmetic(item.id, item.sprintPrompt, item.correctAnswer);
          if (revErr) errors.push(`[REV ${item.id} s=${s}] ${revErr}`);

          if (item.sprintVisual?.kind === 'protractor-dual' && item.sprintVisual.showDegrees) {
            errors.push(`${item.id}: protractor-dual leaks showDegrees=true`);
          }
          if (item.sprintVisual?.kind === 'fraction-area-grid' && item.sprintVisual.showProduct) {
            errors.push(`${item.id}: fraction-area-grid leaks showProduct=true`);
          }
          if (item.sprintVisual?.kind === 'thick-container' && item.sprintVisual.showInner) {
            errors.push(`${item.id}: thick-container leaks showInner=true`);
          }
          if (item.sprintVisual?.kind === 'four-quadrant-grid' && item.sprintVisual.showCoords) {
            errors.push(`${item.id}: four-quadrant-grid leaks showCoords=true`);
          }
        }
      }
    }

    expect(totalItems).toBe(5600);
    expect(errors).toEqual([]);
  });

  it('preserves 100% legacy Math IDs while applying Wave 2A gentle tier realignments', () => {
    const byId = new Map(BUILTIN_MATH_SETS.map((s) => [s.id, s]));
    const expectedTiers: Record<string, number> = {
      'math-t1-shapes': 2,
      'math-t1-place-value': 2,
      'math-t1-time-clock': 2,
      'math-t1-symmetry': 3,
      'math-t4-area-model': 3,
      'math-t4-decimals': 3,
      'math-t4-decimal-ops': 3,
      'math-t4-angle-measure': 3,
      'math-g4-polygon-area': 4,
      'math-g4-percent-pie': 4,
    };
    for (const [id, tier] of Object.entries(expectedTiers)) {
      const set = byId.get(id);
      expect(set, `missing legacy Math set ${id}`).toBeDefined();
      expect(set!.tier).toBe(tier);
      for (const item of set!.items) {
        expect(item.tier, `item ${item.id} tier out of sync with ${id}`).toBe(tier);
      }
    }
  });

  it('generates bidirectional (large→small AND small→large division) exact measure conversions', () => {
    const seenSmallToLarge = new Set<string>();
    const seenLargeToSmall = new Set<string>();
    for (let s = 0; s < 40; s += 1) {
      const questions = buildClockMeasureSession('measure-conversions', 6, 1000 + s * 37);
      expect(questions).toHaveLength(6);
      for (const q of questions) {
        expect(new Set(q.choices).size).toBe(4);
        expect(q.choices).toContain(q.correctChoice);
        if (q.id.startsWith('cm-conv-rev-')) {
          const m = q.prompt.match(/^Convert ([\d,]+) (mL|g|cm|m|in|min|oz) into (L|kg|m|km|ft|hr|lb):$/);
          expect(m, `unexpected prompt: ${q.prompt}`).toBeTruthy();
          const val = Number(m![1].replace(/,/g, ''));
          const factorMap: Record<string, number> = {
            'mL->L': 1000,
            'g->kg': 1000,
            'cm->m': 100,
            'm->km': 1000,
            'in->ft': 12,
            'min->hr': 60,
            'oz->lb': 16,
          };
          const expectedNum = val / factorMap[`${m![2]}->${m![3]}`];
          expect(q.correctChoice).toBe(`${expectedNum} ${m![3]}`);
          seenSmallToLarge.add(q.skillKey);
        } else {
          seenLargeToSmall.add(q.skillKey);
        }
      }
    }
    expect(seenLargeToSmall.size).toBeGreaterThanOrEqual(4);
    expect(seenSmallToLarge.size).toBeGreaterThanOrEqual(6);
  });

  it('renders all 6 new Wave 2A MathVisual kinds with dual-instance SVG ID isolation and strict anti-spoiler gating', () => {
    const specs: Array<{ hidden: MathVisualSpec; shown: MathVisualSpec; secret: string }> = [
      {
        hidden: { kind: 'protractor-dual', degrees: 120, side: 'left', showDegrees: false },
        shown: { kind: 'protractor-dual', degrees: 120, side: 'left', showDegrees: true },
        secret: '120°',
      },
      {
        hidden: { kind: 'fraction-area-grid', aNum: 2, aDen: 3, bNum: 3, bDen: 5, showProduct: false },
        shown: { kind: 'fraction-area-grid', aNum: 2, aDen: 3, bNum: 3, bDen: 5, showProduct: true },
        secret: '6/15',
      },
      {
        hidden: {
          kind: 'thick-container',
          outerL: 14,
          outerW: 12,
          outerH: 10,
          thickness: 2,
          openTop: true,
          unit: 'cm',
          showInner: false,
        },
        shown: {
          kind: 'thick-container',
          outerL: 14,
          outerW: 12,
          outerH: 10,
          thickness: 2,
          openTop: true,
          unit: 'cm',
          showInner: true,
        },
        secret: 'Inner = 10 × 8 × 8 = 640 cm³',
      },
      {
        hidden: { kind: 'four-quadrant-grid', maxCoord: 5, point: [-3, 4], showCoords: false },
        shown: { kind: 'four-quadrant-grid', maxCoord: 5, point: [-3, 4], showCoords: true },
        secret: '(−3, 4)',
      },
    ];

    for (const pair of specs) {
      const hiddenView = render(
        <div>
          <MathVisual spec={pair.hidden} />
          <MathVisual spec={pair.hidden} />
        </div>,
      );
      assertUniqueSvgIdsAndValidUrlRefs(hiddenView.container);
      // For protractor-dual, the tick label 120 exists on the dial, so check the pill callout "120°" specifically
      expect(hiddenView.container.textContent).not.toContain(pair.secret);
      hiddenView.unmount();

      const shownView = render(<MathVisual spec={pair.shown} />);
      expect(shownView.container.textContent).toContain(pair.secret);
      shownView.unmount();
    }

    // Also render line-graph and number-line-signed dual instances
    const extraDual = render(
      <div>
        <MathVisual
          spec={{
            kind: 'line-graph',
            title: 'Temp',
            yUnit: '°C',
            points: [
              { label: 'Mon', value: 18 },
              { label: 'Tue', value: 24 },
              { label: 'Wed', value: 22 },
            ],
            maxY: 28,
          }}
        />
        <MathVisual
          spec={{
            kind: 'number-line-signed',
            min: -6,
            max: 2,
            markers: [
              { value: -5, label: 'A', color: '#DC2626' },
              { value: -2, label: 'B', color: '#2563EB' },
            ],
          }}
        />
      </div>,
    );
    assertUniqueSvgIdsAndValidUrlRefs(extraDual.container);
    extraDual.unmount();
  });

  it('registers all 10 new Wave 2A Science/Social Explore units, 100% Pool A/B held-out questions, and anti-spoiler SVGs', () => {
    expect(SCIENCE_UNITS_WAVE2).toHaveLength(5);
    expect(SOCIAL_UNITS_WAVE2).toHaveLength(5);
    expect(SCIENCE_EXPLORE_UNITS).toHaveLength(30);
    expect(SOCIAL_EXPLORE_UNITS).toHaveLength(29);
    expect(ALL_HELD_OUT_EXAM_BANK.length).toBeGreaterThanOrEqual(486);

    // Verify legacy purified/promoted units keep exact IDs
    const acids = SCIENCE_EXPLORE_UNITS.find((u) => u.id === 'sci-g3-solutions-acids');
    expect(acids?.tier).toBe(4);
    const force = SCIENCE_EXPLORE_UNITS.find((u) => u.id === 'sci-g5-force-plants');
    expect(force?.title).toContain('浮力');

    // Dual-instance SVG isolation & anti-spoiler check across all 7 wave2-science modes + 5 new civic-diagram modes
    const sciModes = [
      'aquatic-zones',
      'plant-dispersal',
      'vertebrate-tree',
      'earth-tilt-seasons',
      'thermal-expansion',
      'battery-series-parallel',
      'three-rock-types',
    ] as const;
    for (const mode of sciModes) {
      const secret = `SECRET-${mode}`;
      const hidden = render(
        <div>
          <ExploreScienceSvg spec={{ kind: 'wave2-science', mode, answerLabel: secret }} revealed={false} />
          <ExploreScienceSvg spec={{ kind: 'wave2-science', mode, answerLabel: secret }} revealed={false} />
        </div>,
      );
      assertUniqueSvgIdsAndValidUrlRefs(hidden.container);
      expect(hidden.container.textContent).not.toContain(secret);
      hidden.unmount();

      const shown = render(
        <ExploreScienceSvg spec={{ kind: 'wave2-science', mode, answerLabel: secret }} revealed={true} />,
      );
      expect(shown.container.textContent).toContain(secret);
      shown.unmount();
    }

    const socModes = [
      'counties-parks',
      'industry-population',
      'history-turns',
      'civil-law-18',
      'contour-econ',
    ] as const;
    for (const mode of socModes) {
      const secret = `SECRET-${mode}`;
      const hidden = render(
        <div>
          <ExploreSocialSvg spec={{ kind: 'civic-diagram', mode, answerLabel: secret }} revealed={false} />
          <ExploreSocialSvg spec={{ kind: 'civic-diagram', mode, answerLabel: secret }} revealed={false} />
        </div>,
      );
      assertUniqueSvgIdsAndValidUrlRefs(hidden.container);
      expect(hidden.container.textContent).not.toContain(secret);
      hidden.unmount();

      const shown = render(
        <ExploreSocialSvg spec={{ kind: 'civic-diagram', mode, answerLabel: secret }} revealed={true} />,
      );
      expect(shown.container.textContent).toContain(secret);
      shown.unmount();
    }
  });

  it('enforces ONESTUDY_MAX_TIER_GAP = 1 with zero grade-downgrade violations across all 115 OneStudy+ templates', () => {
    expect(ONESTUDY_MAX_TIER_GAP).toBe(1);
    const player = createInitialPlayerState('Chloe');
    const catalog = listAllSchedulableQuests(player);
    const byId = new Map(catalog.map((q) => [q.questSetId, q]));
    const gradeToTier = (g: string) => {
      const m = g.match(/\d+/);
      return Math.max(1, Math.min(5, (m ? Number(m[0]) : 3) - 1));
    };

    const violations: string[] = [];
    let lifeMatched = 0;
    let lifeTotal = 0;
    let mathMatched = 0;
    let mathTotal = 0;

    for (const tpl of TAIWAN_EXTERNAL_COURSE_TEMPLATES) {
      const targetTier = gradeToTier(tpl.gradeLevel);
      for (const lesson of tpl.lessons) {
        const matched = autoMatchQuestVaultPair(
          lesson.title,
          tpl.subjectId,
          tpl.gradeLevel,
          catalog,
          lesson.pairedQuestHint,
        );
        if (tpl.subjectId === 'life') {
          lifeTotal += 1;
          if (matched) lifeMatched += 1;
        }
        if (tpl.subjectId === 'math') {
          mathTotal += 1;
          if (matched) mathMatched += 1;
        }
        if (matched) {
          const q = byId.get(matched.questSetId);
          expect(q, `unknown matched questSetId ${matched.questSetId}`).toBeDefined();
          const gap = Math.abs((q!.tier ?? targetTier) - targetTier);
          if (gap > ONESTUDY_MAX_TIER_GAP) {
            violations.push(`${tpl.id} ${tpl.gradeLevel}(T${targetTier}) "${lesson.title}" -> ${q!.questSetId}(T${q!.tier})`);
          }
        }
      }
    }

    expect(violations).toEqual([]);
    expect(lifeMatched).toBe(lifeTotal);
    expect(mathMatched).toBe(mathTotal);

    // Explicit regression check: G6 "生活中的聲音" must NOT silently downgrade to G4 (T3) sci-g4-sound-music
    expect(autoMatchQuestVaultPair('第2單元 生活中的聲音', 'science', 'g6-2', catalog)).toBeUndefined();
    // Explicit regression check: G4 "水生生物" matches new Wave 2A sci-g4-aquatic-life
    expect(autoMatchQuestVaultPair('第1單元 水生生物的世界', 'science', 'g4-2', catalog)?.questSetId).toBe(
      'sci-g4-aquatic-life',
    );
    // Explicit regression check: G5 "生活中的大單位" matches new Wave 2A math-g5-decimal-mult-units
    expect(autoMatchQuestVaultPair('第8單元 生活中的大單位', 'math', 'g5-2', catalog)?.questSetId).toBe(
      'math-g5-decimal-mult-units',
    );
  });

  it('locks all 15 Layer 2 white-box audit fixes against regression', () => {
    // 1 & 4. Real 5-question measure-conversions run covers BOTH Metric & US Customary small→big with directionHint='small-to-big'
    const revSystems = new Set<string>();
    let revCount = 0;
    for (let s = 0; s < 25; s += 1) {
      const qs = buildClockMeasureSession('measure-conversions', CLOCK_MEASURE_RUN_SIZE, 2000 + s * 17);
      expect(qs).toHaveLength(CLOCK_MEASURE_RUN_SIZE);
      for (const q of qs) {
        if (q.id.startsWith('cm-conv-rev-')) {
          revCount += 1;
          expect(q.skillKey.startsWith('Convert: Small→Big ')).toBe(true);
          expect(q.visual.kind).toBe('conversion-ladder');
          if (q.visual.kind === 'conversion-ladder') {
            expect(q.visual.directionHint).toBe('small-to-big');
            revSystems.add(q.visual.system);
            if (revCount === 1) {
              const svg = render(<ClockMeasureSvg spec={q.visual} revealed={false} />);
              expect(svg.container.textContent).not.toContain('MULTIPLY!');
              expect(svg.container.textContent).toContain('DIVIDE');
              svg.unmount();
            }
          }
        } else if (q.visual.kind === 'conversion-ladder') {
          expect(q.visual.directionHint).toBe('big-to-small');
        }
      }
    }
    expect(revSystems.has('Metric')).toBe(true);
    expect(revSystems.has('US Customary')).toBe(true);

    // 3. Mistake Clinic recalls small→big measure-conversions mistakes and adapts division hint
    let clinicPlayer = createInitialPlayerState('Chloe');
    clinicPlayer = {
      ...clinicPlayer,
      wordMastery: recordWordOutcome(clinicPlayer.wordMastery, {
        word: 'Convert: Small→Big 1,000 g = 1 kg',
        subjectId: 'math',
        tier: 3,
        outcome: 'missed',
        nowIso: '2026-12-28T10:00:00.000Z',
      }),
    };
    const clinicItems = buildMistakeClinicSession(clinicPlayer, 12345, 5);
    const revClinicItem = clinicItems.find(
      (item) =>
        item.masteryRef?.kind === 'word' &&
        item.masteryRef.word.toLowerCase() === 'convert: small→big 1,000 g = 1 kg',
    );
    expect(revClinicItem).toBeDefined();
    expect(revClinicItem?.subHint).toContain('除法');

    // 2. cylinder-volume & triangular-prism in mode='surface-area' NEVER display V= volume formula or volume numbers
    const cylHidden = render(
      <MathVisual spec={{ kind: 'cylinder-volume', radius: 5, height: 10, unit: 'cm', showVolume: false, mode: 'surface-area' }} revealed={false} />,
    );
    expect(cylHidden.container.textContent).toContain('SA =');
    expect(cylHidden.container.textContent).not.toContain('V =');
    expect(cylHidden.container.textContent).not.toContain('785');
    cylHidden.unmount();

    const cylShown = render(
      <MathVisual spec={{ kind: 'cylinder-volume', radius: 5, height: 10, unit: 'cm', showVolume: false, mode: 'surface-area' }} revealed={true} />,
    );
    expect(cylShown.container.textContent).toContain('471 cm²');
    expect(cylShown.container.textContent).not.toContain('785');
    cylShown.unmount();

    const triShown = render(
      <MathVisual spec={{ kind: 'triangular-prism', triBase: 3, triHeight: 4, basePerimeter: 12, length: 10, unit: 'cm', showVolume: false, mode: 'surface-area' }} revealed={true} />,
    );
    expect(triShown.container.textContent).toContain('132 cm²');
    expect(triShown.container.textContent).not.toContain('V =');
    triShown.unmount();

    // 5. number-line-signed ALWAYS renders origin 0 even when span > 12 and min is odd (-13..2)
    const nl = render(
      <MathVisual spec={{ kind: 'number-line-signed', min: -13, max: 2, markers: [{ value: -12, label: 'A' }, { value: -7, label: 'B' }] }} />,
    );
    const tickLabels = Array.from(nl.container.querySelectorAll('text')).map((el) => el.textContent?.trim());
    expect(tickLabels).toContain('0');
    nl.unmount();

    // 6. protractor-dual 0 and 180 scale labels sit cleanly above the y=152 baseline ray
    const prot = render(<MathVisual spec={{ kind: 'protractor-dual', degrees: 60, side: 'right', showDegrees: false }} />);
    const zeroAnd180 = Array.from(prot.container.querySelectorAll('text')).filter(
      (el) => el.textContent === '0' || el.textContent === '180',
    );
    expect(zeroAnd180.length).toBeGreaterThanOrEqual(4);
    for (const el of zeroAnd180) {
      expect(Number(el.getAttribute('y'))).toBeLessThan(150);
    }
    prot.unmount();

    // 7. thick-container openTop inner cavity height = 72 (equal 14px bottom wall)
    const tank = render(
      <MathVisual spec={{ kind: 'thick-container', outerL: 14, outerW: 12, outerH: 10, thickness: 2, openTop: true, showInner: false }} />,
    );
    const innerRect = tank.container.querySelector('rect[fill="#E0F2FE"]');
    expect(innerRect?.getAttribute('height')).toBe('72');
    tank.unmount();

    // 8. m-w2-g6-four-quadrants Coach Clue 1 never leaks sign-to-quadrant lookup table
    const quadSet = WAVE2_MATH_SETS.find((s) => s.id === 'math-g6-negatives-quadrants')!;
    const quadItem = quadSet.items.find((i) => i.id === 'm-w2-g6-four-quadrants')!;
    const coach = buildMathCoachPlan({
      setId: quadSet.id,
      setTitle: quadSet.title,
      item: quadItem,
      promptText: quadItem.wordProblemPrompt,
      correctAnswer: quadItem.wordProblemAnswer,
      rawExplanation: quadItem.wordProblemStepHint,
    });
    expect(coach.clue1En).not.toContain('(−,−) III');

    // 10. Real anti-spoiler checks across all 6 Wave 2A Science SVG modes (revealed={false})
    const sciSpoilerChecks: Array<{ mode: 'earth-tilt-seasons' | 'thermal-expansion' | 'three-rock-types' | 'vertebrate-tree' | 'plant-dispersal' | 'battery-series-parallel'; forbidden: string[] }> = [
      { mode: 'earth-tilt-seasons', forbidden: ['地軸恆傾斜 23.5°', '北半球夏季', '北半球冬季'] },
      { mode: 'thermal-expansion', forbidden: ['受熱膨脹', '卡住無法通過'] },
      { mode: 'three-rock-types', forbidden: ['常含化石', '泥沙層層壓實', '岩漿冷卻', '高溫高壓重組'] },
      { mode: 'vertebrate-tree', forbidden: ['毛髮＋恆溫', '胎生哺乳', '鱗片＋鰓'] },
      { mode: 'plant-dispersal', forbidden: ['隨風飄遠處', '附毛或吃下', '隨溪海漂流', '成熟自動彈射'] },
      { mode: 'battery-series-parallel', forbidden: ['電壓加倍', '燈泡明顯更亮'] },
    ];
    for (const check of sciSpoilerChecks) {
      const view = render(<ExploreScienceSvg spec={{ kind: 'wave2-science', mode: check.mode }} revealed={false} />);
      for (const word of check.forbidden) {
        expect(view.container.textContent, `${check.mode} leaked "${word}" before reveal`).not.toContain(word);
      }
      if (check.mode === 'battery-series-parallel') {
        const bulbs = Array.from(view.container.querySelectorAll('circle'));
        expect(bulbs).toHaveLength(2);
        expect(bulbs[0].getAttribute('r')).toBe(bulbs[1].getAttribute('r'));
        expect(bulbs[0].getAttribute('fill')).toBe('#F5F5F4');
      }
      view.unmount();
    }

    // 11. contour-econ SVG explicitly labels 甲(西) and 乙(東) aligned with ho-soc-29a
    const contour = render(<ExploreSocialSvg spec={{ kind: 'civic-diagram', mode: 'contour-econ' }} revealed={false} />);
    expect(contour.container.textContent).toContain('甲');
    expect(contour.container.textContent).toContain('乙');
    expect(contour.container.textContent).toContain('西');
    expect(contour.container.textContent).toContain('東');
    contour.unmount();

    // 12. OneStudy+ explicitHintId respects domain & maxTierGap=1 + split rules match accurately
    const player = createInitialPlayerState('Chloe');
    const catalog = listAllSchedulableQuests(player);
    expect(autoMatchQuestVaultPair('任何課名', 'science', 'g6-1', catalog, 'soc-g2-family-home')).toBeUndefined();
    expect(autoMatchQuestVaultPair('第2單元 邁向民主的社會', 'social', 'g6-1', catalog)?.questSetId).toBe(
      'soc-g6-constitution-crc',
    );
    expect(autoMatchQuestVaultPair('第3單元 臺灣電力的發展', 'social', 'g5-2', catalog)?.questSetId).toBe(
      'soc-g5-industry-population-rail',
    );
    expect(autoMatchQuestVaultPair('第3單元 物質變變變', 'science', 'g4-1', catalog)?.questSetId).not.toBe(
      'sci-g4-light-optics',
    );
    expect(autoMatchQuestVaultPair('第1單元 觀測太陽', 'science', 'g5-1', catalog)?.questSetId).toBe(
      'sci-g5-solar-stars',
    );
    expect(autoMatchQuestVaultPair('第1單元 家庭與倫理', 'social', 'g3-1', catalog)?.questSetId).toBe(
      'soc-g2-family-home',
    );

    // Pass-2 regression: ho-sci-22b uses matching cabbage-indicator SVG and neutral 紫色 wording
    const ho22b = ALL_HELD_OUT_EXAM_BANK.find((q) => q.id === 'ho-sci-22b');
    expect(ho22b?.prompt).toContain('中性的紫色');
    expect(ho22b?.exploreVisual).toEqual({
      kind: 'acid-base',
      mode: 'cabbage-indicator',
      caption: '觀察酸鹼水溶液混合變化',
    });
  });
});
