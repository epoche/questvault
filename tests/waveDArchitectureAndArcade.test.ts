import { describe, expect, it } from 'vitest';
import { CLOCK_MEASURE_UNITS } from '../src/subjects/math/clockMeasureEngine';
import { CLOCK_MEASURE_UNIT_IDS, VALID_CLOCK_MEASURE_UNIT_IDS } from '../src/subjects/math/clockMeasureUnitIds';
import { generateBarModelQuestion } from '../src/subjects/math/barModelEngine';
import { generateGrade6MathItem } from '../src/subjects/math/mathGeneratorGrade6';
import { BUILTIN_MATH_SETS } from '../src/subjects/math/questSets';

describe('Wave D — Architecture Decoupling, Taiwan Math Bridge & Multi-Template Bar Models', () => {
  it('keeps leaf CLOCK_MEASURE_UNIT_IDS 100% in sync with CLOCK_MEASURE_UNITS', () => {
    const liveIds = CLOCK_MEASURE_UNITS.map((u) => u.id);
    expect([...CLOCK_MEASURE_UNIT_IDS]).toEqual(liveIds);
    expect(VALID_CLOCK_MEASURE_UNIT_IDS.size).toBe(liveIds.length);
  });

  it('includes Taiwan discount terminology (打折) alongside US % off in G6 percent discount problems', () => {
    const g6DiscountSet = BUILTIN_MATH_SETS.find((s) => s.items.some((sk) => sk.id === 'm-g6-percent-discount'));
    expect(g6DiscountSet).toBeDefined();
    const skill = g6DiscountSet!.items.find((sk) => sk.id === 'm-g6-percent-discount');
    expect(skill).toBeDefined();

    const tpl = generateGrade6MathItem(skill!, () => 0.25);
    expect(tpl).not.toBeNull();
    expect(tpl!.sprintPrompt).toMatch(/打[六七八九]五?折/);
    expect(tpl!.wordProblemPrompt).toMatch(/打[六七八九]五?折/);
    expect(tpl!.explanation).toMatch(/打[六七八九]五?折/);
  });

  it('rotates multiple distinct story themes across replays in barModelEngine', () => {
    const q0 = generateBarModelQuestion('bm-mult-add', 0, () => 0.3);
    const q1 = generateBarModelQuestion('bm-mult-add', 1, () => 0.3);
    const q2 = generateBarModelQuestion('bm-mult-add', 2, () => 0.3);
    expect(new Set([q0.storyPrompt, q1.storyPrompt, q2.storyPrompt]).size).toBe(3);

    const s0 = generateBarModelQuestion('bm-mult-sub', 0, () => 0.4);
    const s1 = generateBarModelQuestion('bm-mult-sub', 1, () => 0.4);
    const s2 = generateBarModelQuestion('bm-mult-sub', 2, () => 0.4);
    expect(new Set([s0.storyPrompt, s1.storyPrompt, s2.storyPrompt]).size).toBe(3);
  });
});
