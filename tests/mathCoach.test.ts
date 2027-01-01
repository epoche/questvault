import { describe, expect, it } from 'vitest';
import {
  buildMathCoachPlan,
  containsMathAnswerLeak,
  extractMathPromptGlossary,
  maskMathAnswer,
} from '../src/subjects/math/mathCoach';
import { buildMathRun } from '../src/subjects/math/mathEngine';
import { BUILTIN_MATH_SETS } from '../src/subjects/math/questSets';
import { getCommonChildLabels, isChildZh, pickChildCopy } from '../src/ui/i18n/childCopy';

const BANNED_MAINLAND_TERMS = ['單詞', '摸底', '清倉', '點擊', '生詞', '錯題本', '通關'];

describe('Wave E2: Math Step-by-Step Coach & Bilingual Copy Helpers', () => {
  it('masks trailing equations, bilingual labels, single-digit/mixed-number cores, and ellipsis/colon leaks cleanly', () => {
    expect(maskMathAnswer('6 × 4 = 24', '24')).toBe('6 × 4 = ?');
    expect(maskMathAnswer('Area = 8 × 3 = 24 cm²', '24 cm²')).toBe('Area = 8 × 3 = ?');
    expect(maskMathAnswer('Simplify 6/8 = 3/4', '3/4')).toBe('Simplify 6/8 = ?');
    expect(maskMathAnswer('Each side is 15 cm, total = 60 cm', '60 cm')).toBe(
      'Each side is 15 cm, total = ?',
    );
    expect(maskMathAnswer('Total distance = 120 km', '120 km')).toBe('Total distance = ?');
    expect(maskMathAnswer('Sum = 45', '45 apples')).toBe('Sum = ?');
    // Audit regression cases: single-digit, mixed numbers, bilingual parentheticals, arrows, colons, ellipsis
    expect(containsMathAnswerLeak(maskMathAnswer('Trapezoid (梯形): 1 pair', 'Trapezoid (梯形)'), 'Trapezoid (梯形)')).toBe(false);
    expect(containsMathAnswerLeak(maskMathAnswer('26 − 24 = 2 left over.', '2 apples'), '2 apples')).toBe(false);
    expect(containsMathAnswerLeak(maskMathAnswer('45 ÷ 5 = 9 per jar!', '9 shells'), '9 shells')).toBe(false);
    expect(containsMathAnswerLeak(maskMathAnswer('1 + 2/4 = 1 2/4.', '1 2/4 bottles'), '1 2/4 bottles')).toBe(false);
    expect(containsMathAnswerLeak(maskMathAnswer('keep sixths → 5/6.', '5/6 mile'), '5/6 mile')).toBe(false);
    expect(containsMathAnswerLeak(maskMathAnswer('round up to 700.', '700 books'), '700 books')).toBe(false);
    expect(containsMathAnswerLeak(maskMathAnswer('28, 35…', '35'), '35')).toBe(false);
    expect(containsMathAnswerLeak(maskMathAnswer('= 75 cents ($0.75)!', '$0.75 (75/100)'), '$0.75 (75/100)')).toBe(false);
    // Pass-2 audit regression checks: comparison words, angle qualifiers, comma clauses, garbled ? ?
    expect(containsMathAnswerLeak('786 is greater than 763', '>')).toBe(true);
    expect(containsMathAnswerLeak('dividing leaves 3/4 EQUAL!', '=')).toBe(true);
    expect(containsMathAnswerLeak('which is greater than ? (Obtuse)!', 'Obtuse angle (> 90°)')).toBe(true);
    expect(containsMathAnswerLeak('Square corner = ? ?!', 'Right angle (90°)')).toBe(true);
    expect(containsMathAnswerLeak('7 − 6 = 1 m left!', '4 strips, 1 m left')).toBe(true);
    expect(containsMathAnswerLeak('0.5 = 0.50 m, which beats 0.49 m', 'Frog A (0.5 m)')).toBe(true);
    expect(containsMathAnswerLeak('Lines that never cross are parallel.', 'Parallel lines')).toBe(true);
  });

  it('extracts relevant Taiwan 108 glossary pairs from math prompts (capped at 4)', () => {
    const pairs = extractMathPromptGlossary(
      'Find the perimeter and area of a rectangle. What is the remainder when divided, and what is 20% off the total?',
    );
    expect(pairs.length).toBeGreaterThanOrEqual(3);
    expect(pairs.length).toBeLessThanOrEqual(4);
    expect(pairs.some((p) => p.en === 'Perimeter' && p.zh.includes('周長'))).toBe(true);
    expect(pairs.some((p) => p.en === 'Area' && p.zh.includes('面積'))).toBe(true);

    const g6Pairs = extractMathPromptGlossary(
      'Calculate the speed in km/h, the circumference using radius, and the GCF of two numbers.',
    );
    expect(g6Pairs.some((p) => p.en === 'Speed' && p.zh.includes('速率'))).toBe(true);
    expect(g6Pairs.some((p) => p.en === 'GCF' && p.zh.includes('最大公因數'))).toBe(true);
  });

  it('fuzzes ALL 63 built-in Math sets verifying non-empty bilingual clues and STRICT zero answer leakage (full, parenthetical, CJK, fraction, mixed, single-digit)', () => {
    expect(BUILTIN_MATH_SETS.length).toBe(63);
    const leaks: string[] = [];

    for (const set of BUILTIN_MATH_SETS) {
      const plan = buildMathRun(set);
      const allQuestions = [
        ...plan.sprintQuestions.map((q) => ({
          kind: 'sprint',
          id: q.id,
          item: q.item,
          promptText: q.promptText,
          correctAnswer: q.correctAnswer,
          rawExplanation: q.explanation,
        })),
        ...plan.challengeQuestions.map((q) => ({
          kind: 'challenge',
          id: q.id,
          item: q.item,
          promptText: q.promptText,
          correctAnswer: q.correctAnswer,
          rawExplanation: q.stepHint,
        })),
      ];

      for (const q of allQuestions) {
        const coach = buildMathCoachPlan({
          setId: set.id,
          setTitle: set.title,
          item: q.item,
          promptText: q.promptText,
          correctAnswer: q.correctAnswer,
          rawExplanation: q.rawExplanation,
        });

        expect(coach.zhTerm.trim().length).toBeGreaterThan(0);
        expect(coach.clue1En.trim().length).toBeGreaterThan(10);
        expect(coach.clue1Zh.trim().length).toBeGreaterThan(8);
        expect(coach.clue2En.trim().length).toBeGreaterThan(10);
        expect(coach.clue2Zh.trim().length).toBeGreaterThan(8);

        for (const [label, field] of [
          ['clue1En', coach.clue1En],
          ['clue1Zh', coach.clue1Zh],
          ['clue2En', coach.clue2En],
          ['clue2Zh', coach.clue2Zh],
        ] as const) {
          if (containsMathAnswerLeak(field, q.correctAnswer)) {
            leaks.push(`${set.id}/${q.id} (${q.kind} ${label}, ans="${q.correctAnswer}") leaked in: ${field}`);
          }
          for (const banned of BANNED_MAINLAND_TERMS) {
            expect(field).not.toContain(banned);
          }
        }

        for (const pair of coach.glossaryPairs) {
          if (
            containsMathAnswerLeak(pair.en, q.correctAnswer) ||
            containsMathAnswerLeak(pair.zh, q.correctAnswer)
          ) {
            leaks.push(`${set.id}/${q.id} glossary leaked ans="${q.correctAnswer}" in: ${pair.en}=${pair.zh}`);
          }
        }
      }
    }

    expect(leaks).toEqual([]);
  });

  it('provides natural Taiwan Traditional Chinese labels in childCopy helpers without banned idioms', () => {
    expect(isChildZh('en-bilingual')).toBe(false);
    expect(isChildZh('zh-TW')).toBe(true);
    expect(pickChildCopy('en-bilingual', 'Exit', '離開')).toBe('Exit');
    expect(pickChildCopy('zh-TW', 'Exit', '離開')).toBe('離開');

    const enLabels = getCommonChildLabels('en-bilingual');
    const zhLabels = getCommonChildLabels('zh-TW');
    expect(enLabels.exit).toBe('Exit');
    expect(zhLabels.exit).toBe('離開');
    expect(zhLabels.openPacks).toContain('盲盒');

    const allZhText = Object.values(zhLabels).join(' ');
    for (const banned of BANNED_MAINLAND_TERMS) {
      expect(allZhText).not.toContain(banned);
    }
  });
});
