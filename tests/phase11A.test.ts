import { describe, expect, it } from 'vitest';
import { formatWeeklyReportText } from '../src/core/analytics';
import { createInitialPlayerState } from '../src/core/economy';
import { recordWordOutcome } from '../src/core/mastery';
import { buildMistakeClinicSession, matchClockMeasureUnitFromSkillKey } from '../src/core/mixedWarmupEngine';
import { getCollectibleById } from '../src/core/packs';
import { CHINESE_TIER_META } from '../src/subjects/chinese/wordSets';
import { TIER_META } from '../src/subjects/english/wordSets';
import {
  buildClockMeasureSession,
  CLOCK_MEASURE_RUN_SIZE,
  CLOCK_MEASURE_UNITS,
} from '../src/subjects/math/clockMeasureEngine';
import { hydrateDynamicMathSet, validateMathItemInvariants } from '../src/subjects/math/mathGenerator';
import { BUILTIN_MATH_SETS, MATH_TIER_META } from '../src/subjects/math/questSets';
import { PHASE11_MATH_SETS } from '../src/subjects/math/questSetsPhase11';

function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

describe('Phase 11A — Grade 2–5 Architecture & Math G2/G5 Dynamic Engine (9,600+ Reverse-Verified Fuzz)', () => {
  it('exposes unified Grade 2–5 labels across English, Math, Chinese, and Parent Corner reports', () => {
    expect(TIER_META[1].shortLabel).toBe('Grade 2');
    expect(TIER_META[4].shortLabel).toBe('Grade 5');
    expect(MATH_TIER_META[1].shortLabel).toBe('Grade 2');
    expect(MATH_TIER_META[4].shortLabel).toBe('Grade 5');
    expect(CHINESE_TIER_META[1].shortLabel).toContain('小二');
    expect(CHINESE_TIER_META[4].shortLabel).toContain('小五');

    const p = createInitialPlayerState('Chloe');
    p.subjectTiers = { english: 3, math: 4, chinese: 1 };
    const report = formatWeeklyReportText(p, '2026-12-03T12:00:00.000Z');
    expect(report).toContain('英文 Grade 4');
    expect(report).toContain('數學 Grade 5');
    expect(report).toContain('中文 小二 (G2)');
  });

  it('registers 12 new Phase 11A Math units (6 Grade 2 + 6 Grade 5 = 48 skills) with valid emblems and unique IDs', () => {
    expect(PHASE11_MATH_SETS).toHaveLength(12);
    expect(PHASE11_MATH_SETS.filter((s) => s.tier === 1)).toHaveLength(6);
    expect(PHASE11_MATH_SETS.filter((s) => s.tier === 4)).toHaveLength(6);
    expect(BUILTIN_MATH_SETS.length).toBeGreaterThanOrEqual(50);

    const allIds = new Set<string>();
    for (const set of BUILTIN_MATH_SETS) {
      expect(getCollectibleById(set.emblemCollectibleId)).toBeDefined();
      for (const item of set.items) {
        expect(allIds.has(item.id), `Duplicate skill id: ${item.id}`).toBe(false);
        allIds.add(item.id);
      }
    }
    expect(allIds.size).toBe(BUILTIN_MATH_SETS.length * 4);
  });

  it('fuzz-verifies all 12 Phase 11A Math units across 200 seeds (9,600 generated items) with independent reverse arithmetic & anti-spoiler checks', () => {
    let totalChecked = 0;

    for (let seed = 1; seed <= 200; seed += 1) {
      const rng = makeRng(seed * 7919 + 41);
      for (const set of PHASE11_MATH_SETS) {
        const hydrated = hydrateDynamicMathSet(set, rng);
        for (const item of hydrated.items) {
          totalChecked += 1;
          const errs = validateMathItemInvariants(item);
          expect(errs, `Invariant errors on seed ${seed} ${item.id}`).toEqual([]);

          // Independent reverse arithmetic verification on key Phase 11A formulas:
          if (item.id === 'm-g2-add-regroup') {
            const m = item.sprintPrompt.match(/^What is (\d+) \+ (\d+)\?$/);
            expect(m).toBeTruthy();
            expect(item.correctAnswer).toBe(String(Number(m![1]) + Number(m![2])));
          }
          if (item.id === 'm-g2-sub-regroup') {
            const m = item.sprintPrompt.match(/^What is (\d+) − (\d+)\?$/);
            expect(m).toBeTruthy();
            expect(item.correctAnswer).toBe(String(Number(m![1]) - Number(m![2])));
          }
          if (item.id === 'm-g2-coin-count' && item.sprintVisual?.kind === 'us-money') {
            const coinVal = { quarter: 25, dime: 10, nickel: 5, penny: 1 };
            const sum = item.sprintVisual.coins.reduce((acc, c) => acc + coinVal[c], 0);
            expect(item.correctAnswer).toBe(`${sum}¢`);
          }
          if (item.id === 'm-g5-dec-add') {
            const m = item.sprintPrompt.match(/^What is (\d+(?:\.\d+)?) \+ (\d+(?:\.\d+)?)\?$/);
            expect(m).toBeTruthy();
            const sumH = Math.round(Number(m![1]) * 100) + Math.round(Number(m![2]) * 100);
            const expected = sumH % 100 === 0 ? String(sumH / 100) : (sumH / 100).toFixed(2).replace(/0+$/, '');
            expect(item.correctAnswer).toBe(expected);
            expect(item.correctAnswer).not.toMatch(/\.\d*0$/);
          }
          if (item.id === 'm-g5-dec-sub') {
            const m = item.sprintPrompt.match(/^What is (\d+(?:\.\d+)?) − (\d+(?:\.\d+)?)\?$/);
            expect(m).toBeTruthy();
            const diffH = Math.round(Number(m![1]) * 100) - Math.round(Number(m![2]) * 100);
            const expected = diffH % 100 === 0 ? String(diffH / 100) : (diffH / 100).toFixed(2).replace(/0+$/, '');
            expect(item.correctAnswer).toBe(expected);
            expect(item.correctAnswer).not.toMatch(/\.\d*0$/);
          }
          if (item.id === 'm-g5-vol-prism' && item.sprintVisual?.kind === 'volume-prism') {
            const { length, width, height, showVolume } = item.sprintVisual;
            expect(showVolume).toBe(false);
            expect(item.correctAnswer).toBe(`${length * width * height} cubic cm`);
          }
          if (item.id === 'm-g5-pemdas-basic') {
            const m = item.sprintPrompt.match(/^Evaluate: (\d+) \+ (\d+) × (\d+)$/);
            expect(m).toBeTruthy();
            expect(item.correctAnswer).toBe(String(Number(m![1]) + Number(m![2]) * Number(m![3])));
          }
          if (item.id === 'm-g2-doubles-plus' && item.visual?.kind === 'array') {
            expect(item.visual.caption).toBe(
              `${item.visual.cols} + ${item.visual.cols} = ${item.visual.cols * 2}`,
            );
          }
          if (item.id === 'm-g2-story-more') {
            for (const d of [...item.distractors, ...item.wordProblemDistractors]) {
              const num = Number(d.split(' ')[0]);
              expect(num, `Non-positive distractor ${d} on seed ${seed}`).toBeGreaterThan(0);
            }
          }
          if (item.id === 'm-g5-dec-place') {
            const m = item.wordProblemPrompt.match(/(\d+\.\d{3}) seconds/);
            expect(m).toBeTruthy();
            const digitsOnly = m![1].replace('.', '').split('');
            expect(
              new Set(digitsOnly).size,
              `Duplicate digits in ${m![1]} on seed ${seed}`,
            ).toBe(digitsOnly.length);
          }
          if (item.id === 'm-g5-pemdas-parens') {
            const m = item.sprintPrompt.match(/^Evaluate: \((\d+) \+ (\d+)\) × (\d+)$/);
            expect(m).toBeTruthy();
            expect(item.correctAnswer).toBe(String((Number(m![1]) + Number(m![2])) * Number(m![3])));
          }
        }
      }
    }

    expect(totalChecked).toBe(9600);
  });

  it('fuzz-verifies Grade 5 Clock & Measure units (2,000+ items) and Mistake Clinic routing with zero formula spoilers', () => {
    const g5Units = CLOCK_MEASURE_UNITS.filter((u) => u.tier === 4);
    expect(g5Units.map((u) => u.id)).toEqual(['clock-24h-duration', 'measure-multi-step']);

    let total = 0;
    for (const unit of g5Units) {
      for (let seed = 1; seed <= 200; seed += 1) {
        const qs = buildClockMeasureSession(unit.id, CLOCK_MEASURE_RUN_SIZE, seed * 131 + 7);
        expect(qs).toHaveLength(CLOCK_MEASURE_RUN_SIZE);
        for (const q of qs) {
          total += 1;
          expect(new Set(q.choices).size).toBe(4);
          expect(q.choices).toContain(q.correctChoice);
          expect(matchClockMeasureUnitFromSkillKey(q.skillKey)).toBe(unit.id);
        }
      }
    }
    expect(total).toBe(2000);

    // Mistake Clinic end-to-end check for missed G5 Clock & Measure skills
    let player = createInitialPlayerState('Chloe');
    player = {
      ...player,
      wordMastery: recordWordOutcome(
        recordWordOutcome(player.wordMastery, {
          word: '24h Time: 2:30 PM -> 14:30',
          subjectId: 'math',
          tier: 4,
          outcome: 'missed',
        }),
        {
          word: 'G5 Convert: 1 km = 1,000 m',
          subjectId: 'math',
          tier: 4,
          outcome: 'missed',
        },
      ),
    };
    const clinic = buildMistakeClinicSession(player, 5, 12345);
    expect(clinic.length).toBeGreaterThanOrEqual(2);
    const convItem = clinic.find(
      (it) => it.masteryRef?.kind === 'word' && it.masteryRef.word.startsWith('G5 Convert:'),
    );
    expect(convItem?.clockMeasureVisual?.kind).toBe('conversion-ladder');
    // Anti-spoiler check: subHint must not leak the exact numeric multiplier
    expect(convItem?.subHint).not.toContain('1,000');
  });
});
