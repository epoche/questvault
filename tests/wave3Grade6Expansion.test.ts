// @vitest-environment happy-dom
import React from 'react';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MotionGlobalConfig } from 'motion/react';
import { getCollectibleById } from '../src/core/packs';
import { BUILTIN_CHAPTER_SERIES } from '../src/subjects/chinese/chapterStories';
import { CHAPTER_SERIES_GRADE6 } from '../src/subjects/chinese/chapterStoriesGrade6';
import { BUILTIN_RADICAL_FAMILIES } from '../src/subjects/chinese/radicalFamilies';
import { RADICAL_FAMILIES_GRADE6 } from '../src/subjects/chinese/radicalFamiliesGrade6';
import { BUILTIN_SENTENCE_PATTERN_SETS } from '../src/subjects/chinese/sentencePatternSets';
import { SENTENCE_PATTERN_SETS_GRADE6 } from '../src/subjects/chinese/sentencePatternSetsGrade6';
import {
  BUILTIN_MEASURE_IDIOM_SETS,
  IDIOM_CONTEXT_SETS,
  MEASURE_WORD_SETS,
} from '../src/subjects/chinese/measureIdiomSets';
import {
  IDIOM_CONTEXT_SETS_GRADE6_EXP,
  MEASURE_WORD_SETS_GRADE6,
} from '../src/subjects/chinese/measureIdiomGrade6Expansion';
import { BUILTIN_ENGLISH_CHAPTER_SERIES } from '../src/subjects/english/englishChapterStories';
import { ENGLISH_CHAPTER_SERIES_GRADE6 } from '../src/subjects/english/englishChapterStoriesGrade6';
import { ENGLISH_GRAMMAR_SETS } from '../src/subjects/english/grammarSets';
import { GRADE6_ENGLISH_GRAMMAR_EXPANSION } from '../src/subjects/english/grammarSetsGrade6Expansion';
import { BUILTIN_FIGURATIVE_SETS } from '../src/subjects/english/figurativeSets';
import { GRADE6_FIGURATIVE_EXPANSION } from '../src/subjects/english/figurativeSetsGrade6Expansion';
import { BUILTIN_MATH_SETS } from '../src/subjects/math/questSets';
import { getMathZhTerm, MATH_ZH_TERM_MAP } from '../src/subjects/math/mathZhTerms';
import {
  buildClockMeasureSession,
  CLOCK_MEASURE_UNITS,
} from '../src/subjects/math/clockMeasureEngine';
import { ClockMeasureSvg } from '../src/ui/artwork/ClockMeasureSvg';
import { MathRunView } from '../src/ui/views/MathRunView';

function countHanChars(text: string): number {
  return (text.match(/[\u4E00-\u9FFF]/g) || []).length;
}

describe('Wave 3 — Grade 6 Zero-Gap Bridge & Bilingual Math Terms', () => {
  beforeAll(() => {
    MotionGlobalConfig.skipAnimations = true;
  });

  afterAll(() => {
    MotionGlobalConfig.skipAnimations = false;
  });

  it('eliminates all Grade 6 (tier 5) zero-count gaps across Chinese, English, and Clock & Measure', () => {
    expect(BUILTIN_CHAPTER_SERIES.filter((s) => s.tier === 5)).toHaveLength(2);
    expect(BUILTIN_RADICAL_FAMILIES.filter((f) => f.tier === 5)).toHaveLength(4);
    expect(BUILTIN_SENTENCE_PATTERN_SETS.filter((s) => s.tier === 5)).toHaveLength(5);
    expect(MEASURE_WORD_SETS.filter((s) => s.tier === 5)).toHaveLength(2);
    expect(BUILTIN_ENGLISH_CHAPTER_SERIES.filter((s) => s.tier === 5)).toHaveLength(1);
    expect(ENGLISH_GRAMMAR_SETS.filter((s) => s.tier === 5)).toHaveLength(7);
    expect(BUILTIN_FIGURATIVE_SETS.filter((s) => s.tier === 5)).toHaveLength(6);
    expect(CLOCK_MEASURE_UNITS.filter((u) => u.tier === 5)).toHaveLength(3);
  });

  it('validates Grade 6 Chinese chapters 1:1 Han-to-Zhuyin parity, emblems, and 4-choice integrity', () => {
    expect(CHAPTER_SERIES_GRADE6).toHaveLength(2);
    for (const series of CHAPTER_SERIES_GRADE6) {
      expect(series.tier).toBe(5);
      expect(getCollectibleById(series.emblemCollectibleId)).toBeTruthy();
      expect(series.episodes).toHaveLength(5);
      for (const ep of series.episodes) {
        expect(countHanChars(ep.title)).toBe(ep.titleZhuyin.trim().split(/\s+/).length);
        expect(ep.sentences.length).toBe(ep.sentencesZhuyin.length);
        ep.sentences.forEach((sentence, idx) => {
          const hanCount = countHanChars(sentence);
          const zhuyinCount = ep.sentencesZhuyin[idx].trim().split(/\s+/).length;
          expect(zhuyinCount, `${ep.id} sentence ${idx + 1}: "${sentence}"`).toBe(hanCount);
        });
        for (const vocab of ep.spotlightVocab) {
          expect(countHanChars(vocab.word)).toBe(vocab.zhuyin.trim().split(/\s+/).length);
        }
        expect(ep.questions).toHaveLength(3);
        for (const q of ep.questions) {
          expect(new Set(q.choices).size).toBe(4);
          expect(q.correctIndex).toBeGreaterThanOrEqual(0);
          expect(q.correctIndex).toBeLessThanOrEqual(3);
        }
      }
    }
  });

  it('validates Grade 6 Chinese radical families, sentence patterns, literary measure words & 70+ unique idioms', () => {
    expect(RADICAL_FAMILIES_GRADE6).toHaveLength(4);
    for (const fam of RADICAL_FAMILIES_GRADE6) {
      expect(getCollectibleById(fam.emblemCollectibleId)).toBeTruthy();
      expect(fam.items).toHaveLength(5);
      for (const item of fam.items) {
        expect(item.blankSentence).toContain('___');
        expect(item.blankSentence).not.toContain(item.char);
        expect(countHanChars(item.sampleWord)).toBe(item.sampleWordZhuyin.trim().split(/\s+/).length);
      }
    }

    expect(SENTENCE_PATTERN_SETS_GRADE6).toHaveLength(4);
    for (const set of SENTENCE_PATTERN_SETS_GRADE6) {
      expect(getCollectibleById(set.emblemCollectibleId)).toBeTruthy();
      expect(set.items).toHaveLength(5);
      for (const item of set.items) {
        expect(new Set(item.fillChoices).size).toBe(4);
        expect(item.fillChoices).toContain(item.fillAnswer);
        expect(countHanChars(item.fillPrompt)).toBe(item.fillPromptZhuyin.trim().split(/\s+/).length);
        expect(countHanChars(item.fillAnswer)).toBe(item.fillAnswerZhuyin.trim().split(/\s+/).length);
        expect(item.reorderChunks.join('')).toBe(item.reorderTarget);
        expect(countHanChars(item.reorderTarget)).toBe(item.reorderTargetZhuyin.trim().split(/\s+/).length);
        expect(item.reorderChunks.length).toBe(item.reorderChunksZhuyin.length);
        item.reorderChunks.forEach((chunk, ci) => {
          expect(countHanChars(chunk), `${item.id} chunk ${ci}`).toBe(
            item.reorderChunksZhuyin[ci].trim().split(/\s+/).length,
          );
        });
      }
    }

    expect(MEASURE_WORD_SETS_GRADE6).toHaveLength(2);
    expect(IDIOM_CONTEXT_SETS_GRADE6_EXP).toHaveLength(6);
    const allIdiomAnswers = IDIOM_CONTEXT_SETS.flatMap((s) => s.questions.map((q) => q.targetAnswer));
    const uniqueIdioms = new Set(allIdiomAnswers);
    expect(uniqueIdioms.size).toBeGreaterThanOrEqual(69);

    // Every question in Wave 3 expansion has valid emblem, 4 unique choices, and 1:1 choiceZhuyins
    for (const set of [...MEASURE_WORD_SETS_GRADE6, ...IDIOM_CONTEXT_SETS_GRADE6_EXP]) {
      expect(getCollectibleById(set.emblemCollectibleId)).toBeTruthy();
      for (const q of set.questions) {
        expect(q.promptSentence).toContain('___');
        expect(new Set(q.choices).size).toBe(4);
        expect(q.choices[q.correctIndex]).toBe(q.targetAnswer);
        expect(q.choiceZhuyins).toHaveLength(4);
      }
    }
    expect(new Set(BUILTIN_MEASURE_IDIOM_SETS.map((s) => s.id)).size).toBe(BUILTIN_MEASURE_IDIOM_SETS.length);
  });

  it('validates Grade 6 English chapter novel (verbatim keyVocab), grammar expansion, and figurative expansion', () => {
    expect(ENGLISH_CHAPTER_SERIES_GRADE6).toHaveLength(1);
    for (const series of ENGLISH_CHAPTER_SERIES_GRADE6) {
      expect(getCollectibleById(series.emblemCollectibleId)).toBeTruthy();
      expect(series.episodes).toHaveLength(5);
      for (const ep of series.episodes) {
        const joined = ep.paragraphs.join(' ').toLowerCase();
        for (const v of ep.keyVocab) {
          expect(joined, `${ep.id} missing keyVocab "${v.word}"`).toContain(v.word.toLowerCase());
        }
        expect(ep.questions).toHaveLength(3);
        for (const q of ep.questions) {
          expect(new Set(q.choices).size).toBe(4);
        }
      }
    }

    expect(GRADE6_ENGLISH_GRAMMAR_EXPANSION).toHaveLength(3);
    for (const set of GRADE6_ENGLISH_GRAMMAR_EXPANSION) {
      expect(getCollectibleById(set.emblemCollectibleId)).toBeTruthy();
      expect(set.questions).toHaveLength(5);
      for (const q of set.questions) {
        expect(q.choices[q.correctIndex]).toBe(q.targetAnswer);
        expect(new Set(q.choices).size).toBe(4);
      }
    }

    expect(GRADE6_FIGURATIVE_EXPANSION).toHaveLength(3);
    for (const set of GRADE6_FIGURATIVE_EXPANSION) {
      expect(getCollectibleById(set.emblemCollectibleId)).toBeTruthy();
      expect(set.questions).toHaveLength(5);
      for (const q of set.questions) {
        expect(new Set(q.choices).size).toBe(4);
        expect(q.explanationZh.trim().length).toBeGreaterThan(8);
      }
    }
  });

  it('maps ALL 63 built-in Math Quest Sets to Taiwan Traditional Chinese textbook terminology', () => {
    expect(BUILTIN_MATH_SETS).toHaveLength(63);
    for (const set of BUILTIN_MATH_SETS) {
      const zh = getMathZhTerm(set.id);
      expect(zh, `Missing zhTerm for ${set.id}`).toBeTruthy();
      expect(MATH_ZH_TERM_MAP[set.id]).toBeTruthy();
    }
    expect(getMathZhTerm('math-t2-equiv-fractions', 'Equivalent Fractions')).toContain('等值分數');
    expect(getMathZhTerm('math-g6-gcd-lcm', 'Greatest Common Factor')).toContain('最大公因數');
  });

  it('renders ClockMeasureSvg G6 clock-angle & displacement-tank with zero spoilers before reveal and unique useId() defs', () => {
    const { container } = render(
      React.createElement(
        'div',
        null,
        React.createElement(ClockMeasureSvg, {
          spec: { kind: 'clock-angle', hour: 3, minute: 30, angleDeg: 75, label: '3:30' },
          revealed: false,
        }),
        React.createElement(ClockMeasureSvg, {
          spec: { kind: 'clock-angle', hour: 2, minute: 30, angleDeg: 105, label: '2:30' },
          revealed: false,
        }),
        React.createElement(ClockMeasureSvg, {
          spec: {
            kind: 'displacement-tank',
            unit: 'mL',
            maxVal: 1000,
            majorStep: 200,
            beforeVal: 350,
            afterVal: 600,
            objectEmoji: '🪨',
            objectLabel: 'Quartz Rock',
          },
          revealed: false,
        }),
        React.createElement(ClockMeasureSvg, {
          spec: {
            kind: 'displacement-tank',
            unit: 'mL',
            maxVal: 1000,
            majorStep: 200,
            beforeVal: 300,
            afterVal: 450,
            objectEmoji: '🐚',
            objectLabel: 'Sea Shell',
          },
          revealed: false,
        }),
      ),
    );

    // Anti-spoiler check: answer values 75°, 105°, +250 cm³, +150 cm³ must NOT appear when revealed=false
    const textContent = container.textContent ?? '';
    expect(textContent).not.toContain('75°');
    expect(textContent).not.toContain('105°');
    expect(textContent).not.toContain('+250 cm³');
    expect(textContent).not.toContain('+150 cm³');
    expect(textContent).toContain('?°');
    expect(textContent).toContain('ΔV = ? cm³');

    // Concurrent dual-instance unique SVG defs IDs
    const ids = [...container.querySelectorAll('[id]')].map((el) => el.getAttribute('id'));
    expect(ids.length).toBeGreaterThanOrEqual(6);
    expect(new Set(ids).size).toBe(ids.length);
    cleanup();
  });

  it('displays bilingual Taiwan textbook math term badge on MathRunView Stage 0 concept card', () => {
    const g6Set = BUILTIN_MATH_SETS.find((s) => s.id === 'math-g6-gcd-lcm')!;
    render(
      React.createElement(MathRunView, {
        questSet: g6Set,
        equippedCollectibleId: 'dino-baby-tricera',
        currentTotalTokens: 100,
        onExit: () => {},
        onCompleteRun: () => {},
        onGoToMarket: () => {},
      }),
    );

    const badge = screen.getByTestId('math-concept-zh-term');
    expect(badge.textContent).toContain('台灣課本對照：');
    cleanup();
  });

  it('generates clean Grade 6 Clock & Measure sessions for all 3 new units and guards Layer 2 regressions', () => {
    for (const id of [
      'clock-g6-angles-midnight',
      'measure-g6-tw-large-units',
      'measure-g6-volume-displacement',
    ] as const) {
      for (let seed = 1; seed <= 40; seed += 1) {
        const session = buildClockMeasureSession(id, 5, seed * 37);
        expect(session).toHaveLength(5);
        for (const q of session) {
          // Guard 1: Zero IEEE-754 float precision artifacts like 130.00000000000003°
          expect(q.correctChoice).not.toMatch(/000000/);
          expect(q.explanation).not.toMatch(/000000/);
          // Guard 2: Zero English article errors (An red-eye / An starlight)
          expect(q.prompt).not.toMatch(/\bAn (red-eye|starlight)\b/i);
          if (q.visual.kind === 'conversion-ladder') {
            expect(q.visual.ruleFormula.length).toBeLessThanOrEqual(20);
          }
        }
      }
    }

    // Guard 4: Anti-spoiler figurative questions omit highlightPhrase
    const spoilerGuardedIds = new Set(['en-fig-g6e-1-q1', 'en-fig-g6e-2-q3', 'en-fig-g6e-2-q4']);
    for (const set of GRADE6_FIGURATIVE_EXPANSION) {
      for (const q of set.questions) {
        if (spoilerGuardedIds.has(q.id)) {
          expect(q.highlightPhrase).toBeUndefined();
        }
      }
    }

    // Guard 5: mathZhTerms non-hijacking across key concept titles
    expect(getMathZhTerm('math-g3-circles-radius', 'Every Point Is Equal Distance from Center O')).toContain('圓心');
    expect(getMathZhTerm('math-g6-circles-sectors', 'Circumference = Diameter × 3.14')).toContain('圓周長');
    expect(getMathZhTerm('math-g6-circles-sectors', 'Area = Radius × Radius × 3.14')).toContain('圓面積');
    expect(getMathZhTerm('math-g4-quadrilaterals', 'Trapezoid (梯形): Exactly 1 Parallel Pair')).not.toContain('面積');
    expect(getMathZhTerm('math-g4-polygon-area', 'Two Copies Make a Parallelogram!')).toContain('三角形面積');
    expect(getMathZhTerm('math-g6-base-compare', 'Total = Base × (1 + ratio)')).toContain('基準量');
  });
});
