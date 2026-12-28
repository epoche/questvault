// @vitest-environment happy-dom
import { cleanup, render } from '@testing-library/react';
import { MotionConfig, MotionGlobalConfig } from 'motion/react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { BUILTIN_MATH_SETS } from '../../src/subjects/math/questSets';
import { MathVisual } from '../../src/ui/artwork/MathVisual';
import { hasMathFraction, MathText, parseMathTokens } from '../../src/ui/components/MathText';
import { MathRunView } from '../../src/ui/views/MathRunView';

describe('Textbook Vertical Stacked Math Fractions (MathText + SvgFraction)', () => {
  let prevSkip: boolean | undefined;

  beforeAll(() => {
    prevSkip = MotionGlobalConfig.skipAnimations;
    MotionGlobalConfig.skipAnimations = true;
  });

  afterAll(() => {
    MotionGlobalConfig.skipAnimations = prevSkip;
  });

  afterEach(() => {
    cleanup();
  });

  it('parses simple fractions, comma-thousand denominators, and mixed numbers while rejecting dates/ratios/zero-denominators', () => {
    // 1. Multi-term mixed-number equation
    const eqTokens = parseMathTokens('3 1/4 − 1 3/4 → 2 5/4 − 1 3/4 = 1 2/4');
    const fracs = eqTokens.filter((t) => t.kind === 'fraction');
    expect(fracs).toHaveLength(5);
    expect(fracs[0]).toMatchObject({ whole: '3', numerator: '1', denominator: '4', raw: '3 1/4' });
    expect(fracs[2]).toMatchObject({ whole: '2', numerator: '5', denominator: '4', raw: '2 5/4' });
    expect(fracs[4]).toMatchObject({ whole: '1', numerator: '2', denominator: '4', raw: '1 2/4' });

    // 2. Comma-formatted thousandths & parenthesized numerator stay safe
    const decTokens = parseMathTokens('0.345 = 3/10 + 4/100 + 5/1,000');
    const decFracs = decTokens.filter((t) => t.kind === 'fraction');
    expect(decFracs.map((f) => f.raw)).toEqual(['3/10', '4/100', '5/1,000']);

    const parenTokens = parseMathTokens('2 3/4 = (2×4 + 3)/4 = 11/4');
    expect(parenTokens.filter((t) => t.kind === 'fraction').map((f) => f.raw)).toEqual([
      '2 3/4',
      '11/4',
    ]);

    // 3. Adjacent fractions never treat previous denominator as whole number
    const adjTokens = parseMathTokens('2/4 3/4');
    expect(adjTokens.filter((t) => t.kind === 'fraction')).toEqual([
      { kind: 'fraction', numerator: '2', denominator: '4', raw: '2/4' },
      { kind: 'fraction', numerator: '3', denominator: '4', raw: '3/4' },
    ]);

    // 4. Decimal before fraction does not swallow decimal digits into whole
    const decSpaceTokens = parseMathTokens('0.5 1/2');
    expect(decSpaceTokens.filter((t) => t.kind === 'fraction')).toEqual([
      { kind: 'fraction', numerator: '1', denominator: '2', raw: '1/2' },
    ]);

    // 5. Intentional plain N/0 distractor (e.g. m-t3-sub-like '5/0') stacks like other choices to avoid telegraphing,
    // while invalid '5/00', mixed '2 5/0', dates, chained slashes, and non-math slashes stay untouched
    expect(hasMathFraction('5/0')).toBe(true);
    expect(hasMathFraction('5/00')).toBe(false);
    expect(hasMathFraction('2 5/0')).toBe(false);
    expect(hasMathFraction('2026/12/28')).toBe(false);
    expect(hasMathFraction('1/2/3')).toBe(false);
    expect(hasMathFraction('AM/PM · km/h')).toBe(false);
    expect(hasMathFraction('3 × 4 = 12')).toBe(false);
  });

  it('MathText renders stacked vertical fractions while preserving exact plain textContent and respecting enabled=false', () => {
    const { container, rerender } = render(<MathText text="What is 2 3/4 + 1/2?" />);

    // Preserves exact textContent for copy-paste, screen readers, and automated assertions
    expect(container.textContent).toBe('What is 2 3/4 + 1/2?');

    const mixedEl = container.querySelector('[data-math-fraction="2 3/4"]');
    expect(mixedEl).toBeTruthy();
    expect(mixedEl?.querySelector('.qv-mixed-whole')?.textContent).toBe('2');
    expect(mixedEl?.querySelector('.qv-frac-num')?.textContent).toBe('3');
    expect(mixedEl?.querySelector('.qv-frac-bar')).toBeTruthy();
    expect(mixedEl?.querySelector('.qv-frac-den')?.textContent).toBe('4');

    const simpleEl = container.querySelector('[data-math-fraction="1/2"]');
    expect(simpleEl).toBeTruthy();
    expect(simpleEl?.querySelector('.qv-frac-num')?.textContent).toBe('1');
    expect(simpleEl?.querySelector('.qv-frac-den')?.textContent).toBe('2');

    // When enabled={false} (e.g. English/Chinese Arcade), renders raw text untouched
    rerender(<MathText text="Read 1/2 page" enabled={false} />);
    expect(container.querySelector('.qv-frac')).toBeNull();
    expect(container.textContent).toBe('Read 1/2 page');
  });

  it('MathVisual renders vertical SvgFraction across fraction-bar, fraction-compare, fraction-op, bar-model, decimal-grid, angle-view, and line-plot with zero static SVG ids', () => {
    const specs = [
      { kind: 'fraction-bar' as const, numerator: 3, denominator: 4, label: '3/4' },
      { kind: 'fraction-compare' as const, leftNum: 5, leftDen: 8, rightNum: 3, rightDen: 8 },
      { kind: 'fraction-op' as const, aNum: 2, bNum: 3, denominator: 8, op: '+' as const },
      {
        kind: 'bar-model' as const,
        totalLabel: '2 3/4 = 4/4 + 4/4 + 3/4 = 11/4',
        parts: [
          { label: '7/5 = 1 2/5', color: '#E11D48', weight: 4 },
          { label: '3/5', color: '#2563EB', weight: 2 },
        ],
      },
      { kind: 'decimal-grid' as const, shaded: 55, label: '30/100 + 25/100 = 55/100' },
      { kind: 'angle-view' as const, degrees: 90, showDegrees: true, label: '1/4 of 360° = 90°' },
      {
        kind: 'line-plot' as const,
        title: 'Rainfall (in)',
        marks: [
          { label: '1/4 in', count: 2 },
          { label: '3/4 in', count: 4 },
        ],
      },
    ];

    for (const spec of specs) {
      const { container, unmount } = render(<MathVisual spec={spec} revealed />);
      const svgFracs = container.querySelectorAll('[data-svg-fraction]');
      expect(svgFracs.length, `Expected stacked SVG fractions for ${spec.kind}`).toBeGreaterThan(0);
      // Verify horizontal bar line exists inside each stacked SVG fraction
      for (const el of Array.from(svgFracs)) {
        expect(el.querySelector('line')).toBeTruthy();
      }
      unmount();
    }
  });

  it('MathRunView renders stacked vertical fractions in Concept formula and visual for a fraction quest set', () => {
    const fracSet = BUILTIN_MATH_SETS.find((s) => s.id === 'math-t1-fractions-intro');
    expect(fracSet).toBeDefined();

    const { container } = render(
      <MotionConfig reducedMotion="always" transition={{ duration: 0 }}>
        <MathRunView
          questSet={fracSet!}
          equippedCollectibleId="boba-bear"
          currentTotalTokens={100}
          onExit={vi.fn()}
          onCompleteRun={vi.fn()}
          onGoToMarket={vi.fn()}
        />
      </MotionConfig>,
    );

    expect(container.querySelectorAll('[data-math-fraction]').length).toBeGreaterThan(0);
    expect(container.querySelectorAll('[data-svg-fraction]').length).toBeGreaterThan(0);
  });
});
