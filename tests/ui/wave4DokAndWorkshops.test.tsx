// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import {
  buildChineseArcadeQuestion,
  buildEnglishArcadeQuestion,
  buildMathArcadeQuestion,
  MAX_MATH_ARCADE_PROMPT_CHARS,
} from '../../src/core/arcadeQuestions';
import {
  awardMixedWarmupCompletion,
  createInitialPlayerState,
} from '../../src/core/economy';
import {
  computeExamMcqShare,
  DOK_MULTI_FORMAT_EXAM_BANK,
  formatExamCorrectAnswerLabel,
  isEquivalentNumericAnswer,
  isInlineTypoCorrect,
  isMultiSelectCorrect,
  isOrderingCorrect,
  parseNumericValue,
  tryConvertMathMcqToNumericInput,
} from '../../src/core/exam/examFormatUpgrades';
import {
  generatePreExamReviewPaper,
  generateWeeklyOfficialExam,
} from '../../src/core/exam/examGenerator';
import { recordWordOutcome } from '../../src/core/mastery';
import {
  buildMistakeClinicSession,
  countClinicPatients,
} from '../../src/core/mixedWarmupEngine';
import { exportPlayerStateJson, importPlayerStateJson } from '../../src/core/repository';
import { mergePlayerStates } from '../../src/core/stateMerge';
import { BUILTIN_SHORT_ESSAY_PROMPTS } from '../../src/subjects/chinese/shortEssayPrompts';
import { WAVE4_SHORT_ESSAY_PROMPTS } from '../../src/subjects/chinese/shortEssayPromptsWave4';
import { BUILTIN_FIGURATIVE_SETS } from '../../src/subjects/english/figurativeSets';
import { ENGLISH_GRAMMAR_SETS } from '../../src/subjects/english/grammarSets';
import { WAVE4_ENGLISH_GRAMMAR_SETS } from '../../src/subjects/english/grammarSetsWave4';
import { WAVE4_ENGLISH_READING_QUESTS } from '../../src/subjects/english/readingQuestsWave4';
import { ENGLISH_ROOT_FAMILIES } from '../../src/subjects/english/rootFamilies';
import {
  BAR_MODEL_UNITS,
  generateBarModelQuestion,
} from '../../src/subjects/math/barModelEngine';
import {
  generateFactFluencyQuestion,
  getFactHeatmapKey,
  recordFactAttempt,
} from '../../src/subjects/math/factFluencyEngine';
import {
  generateDynamicMathItem,
  validateMathItemInvariants,
} from '../../src/subjects/math/mathGenerator';
import { BUILTIN_MATH_SETS } from '../../src/subjects/math/questSets';
import { PrintableExamModal } from '../../src/ui/components/PrintableExamModal';
import { ChineseShortEssayView } from '../../src/ui/views/ChineseShortEssayView';
import { FactFluencyView } from '../../src/ui/views/FactFluencyView';
import { WeeklyExamView } from '../../src/ui/views/WeeklyExamView';

afterEach(() => cleanup());

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CJK_RE = /[\u4E00-\u9FFF]/;

describe('Wave 4: DOK 2-3 Multi-Format Exams, Bilingual Workshops & Engine Upgrades', () => {
  it('4.1 grades numeric/fraction equivalence, multi-select, ordering, and inline-typo accurately', () => {
    // Numeric equivalence
    expect(parseNumericValue('3/4')).toBeCloseTo(0.75);
    expect(parseNumericValue('1 1/2')).toBeCloseTo(1.5);
    expect(parseNumericValue('1,200 cm', 'cm')).toBe(1200);
    expect(parseNumericValue('1/0')).toBeNull();
    expect(isEquivalentNumericAnswer('0.75', '3/4')).toBe(true);
    expect(isEquivalentNumericAnswer('1.5', '1 1/2')).toBe(true);
    expect(isEquivalentNumericAnswer('1,200', '1200')).toBe(true);
    expect(isEquivalentNumericAnswer('12 cm', '12', 'cm')).toBe(true);
    expect(isEquivalentNumericAnswer('75', '75%', '%')).toBe(true);
    expect(isEquivalentNumericAnswer('0.74', '3/4')).toBe(false);

    // Multi-select exact set equality
    expect(isMultiSelectCorrect([2, 0], [0, 2])).toBe(true);
    expect(isMultiSelectCorrect([0], [0, 2])).toBe(false);
    expect(isMultiSelectCorrect([0, 1, 2], [0, 2])).toBe(false);

    // Ordering exact sequence equality
    expect(isOrderingCorrect([2, 0, 1], [2, 0, 1])).toBe(true);
    expect(isOrderingCorrect([2, 1, 0], [2, 0, 1])).toBe(false);

    // Inline typo exact char index + replacement
    expect(
      isInlineTypoCorrect(
        { charIndex: 5, replacement: '厲' },
        { inlineTypoWrongIndex: 5, inlineTypoCorrect: '厲' },
      ),
    ).toBe(true);
    expect(
      isInlineTypoCorrect(
        { charIndex: 4, replacement: '厲' },
        { inlineTypoWrongIndex: 5, inlineTypoCorrect: '厲' },
      ),
    ).toBe(false);

    // Every DOK seed has 1:1 MOE Zhuyin alignment & valid inline-typo target
    for (const seed of DOK_MULTI_FORMAT_EXAM_BANK) {
      const cjkCount = Array.from(seed.prompt).filter((c) => CJK_RE.test(c)).length;
      const sylCount = seed.promptZhuyin.trim().split(/\s+/).length;
      expect(sylCount, `Zhuyin alignment for ${seed.id}`).toBe(cjkCount);
      if (seed.format === 'inline-typo') {
        const chars = Array.from(seed.sentence);
        const matches = chars.filter((c) => c === seed.wrongChar).length;
        expect(matches, `Single wrongChar in ${seed.id}`).toBe(1);
        expect(seed.choices).toContain(seed.correctChar);
      }
    }
  });

  it('4.1 enforces pure 4-choice MCQ <= 65% across Weekly Official Exams & Pre-Exam Review Papers', () => {
    const player = createInitialPlayerState();
    player.activeTier = 4;

    for (let s = 1; s <= 15; s += 1) {
      const official = generateWeeklyOfficialExam(player, {
        weekKey: '2027-W01',
        seed: s * 997,
        configOverride: { questionCount: 20 },
      });
      const stats = computeExamMcqShare(official.questions);
      expect(stats.mcqShare, `Official exam seed ${s} MCQ share`).toBeLessThanOrEqual(0.65);
      // Must include multiple non-MCQ DOK 2-3 formats
      const nonMcqFormats = Object.keys(stats.formatCounts).filter(
        (f) => f !== 'mcq' && f !== 'oral-rubric',
      );
      expect(nonMcqFormats.length).toBeGreaterThanOrEqual(2);

      const review = generatePreExamReviewPaper(player, {
        weekKey: '2027-W01',
        seed: s * 313,
        maxQuestions: 10,
      });
      const revStats = computeExamMcqShare(review.questions);
      expect(revStats.mcqShare, `Review paper seed ${s} MCQ share`).toBeLessThanOrEqual(0.65);
    }
  });

  it('4.1 renders all 4 DOK formats in WeeklyExamView and PrintableExamModal (A4 student + key)', () => {
    const player = createInitialPlayerState();
    player.activeTier = 4;
    const paper = generateWeeklyOfficialExam(player, {
      weekKey: '2027-W01',
      seed: 202701,
      configOverride: { questionCount: 20 },
    });

    // Verify A4 PrintableExamModal renders student sheet + answer key for all formats
    render(
      <PrintableExamModal
        paper={paper}
        displayName="Maya"
        initialShowZhuyin
        allowAnswerKey
        onClose={() => {}}
      />,
    );
    expect(screen.getByTestId('printable-student-sheet')).toBeTruthy();
    expect(screen.getByTestId('printable-answer-key')).toBeTruthy();
    for (const q of paper.questions) {
      expect(formatExamCorrectAnswerLabel(q, true).length).toBeGreaterThan(0);
    }
    cleanup();

    // Verify WeeklyExamView launches Official Exam without crashing
    render(
      <WeeklyExamView
        player={player}
        initialMode="official"
        weekKey="2027-W01"
        showZhuyin
        onToggleZhuyin={() => {}}
        onSettleOfficialExam={vi.fn() as never}
        onSettleReviewPaper={vi.fn() as never}
        onGradeOralChecks={vi.fn() as never}
        onImportCustomQuestions={vi.fn() as never}
        onDeleteCustomQuestion={vi.fn()}
        onExit={() => {}}
        onGoToMarket={() => {}}
      />,
    );
    expect(screen.getByTestId('weekly-exam-official-runner')).toBeTruthy();
  });

  it('4.2 renders 4-step Chinese practical essay workshop with live automatic checks', () => {
    expect(BUILTIN_SHORT_ESSAY_PROMPTS.length).toBe(14);
    expect(WAVE4_SHORT_ESSAY_PROMPTS.map((p) => p.practicalFormat)).toEqual([
      'letter',
      'note',
      'book-report',
      'speech',
    ]);

    const letterPrompt = WAVE4_SHORT_ESSAY_PROMPTS[0];
    const onComplete = vi.fn();
    render(
      <ChineseShortEssayView
        prompt={letterPrompt}
        equippedCollectibleId="twnm-lantern-fox"
        showZhuyin
        onToggleZhuyin={() => {}}
        onComplete={onComplete}
        onExit={() => {}}
        onGoToMarket={() => {}}
      />,
    );

    // Must render 4 paragraph input boxes (起／承／轉／合) and live auto-checks panel
    expect(screen.getByTestId('essay-step-input-0')).toBeTruthy();
    expect(screen.getByTestId('essay-step-input-1')).toBeTruthy();
    expect(screen.getByTestId('essay-step-input-2')).toBeTruthy();
    expect(screen.getByTestId('essay-step-input-3')).toBeTruthy();
    expect(screen.getByTestId('essay-auto-checks')).toBeTruthy();

    // Fill all 4 steps via starter chips & check live auto-checks turn green
    fireEvent.click(screen.getByTestId('essay-chip-0-0'));
    fireEvent.click(screen.getByTestId('essay-chip-1-0'));
    fireEvent.click(screen.getByTestId('essay-chip-2-0'));
    fireEvent.click(screen.getByTestId('essay-chip-3-0'));

    const checksText = screen.getByTestId('essay-auto-checks').textContent ?? '';
    expect(checksText).toContain('已運用目標詞彙');
    expect(checksText).toContain('正確使用台灣全形標點符號');
    expect(checksText).toContain('稱謂與冒號');

    fireEvent.click(screen.getByTestId('essay-submit-btn'));
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete.mock.calls[0][0].promptId).toBe('zh-essay-w4-letter');
  });

  it('4.2 validates English Paragraph/Revision Lab, 200-400w Paired Passages, 10 Greek/Latin Roots, and Analogies', () => {
    // Paragraph & Revision Lab (4 sets × 5 Qs) with ruleTipZh
    const w4Gram = ENGLISH_GRAMMAR_SETS.filter((s) => s.id.startsWith('en-gram-w4-'));
    expect(w4Gram).toHaveLength(4);
    for (const s of w4Gram) {
      expect(s.questions).toHaveLength(5);
      for (const q of s.questions) {
        expect(q.ruleTipZh && q.ruleTipZh.length).toBeGreaterThan(8);
        expect(q.choices[q.correctIndex]).toBe(q.targetAnswer);
      }
    }

    // Paired Passages: each passage is 200–400 English words with Paired/Two-Part Evidence Qs
    expect(WAVE4_ENGLISH_READING_QUESTS).toHaveLength(2);
    for (const set of WAVE4_ENGLISH_READING_QUESTS) {
      expect(set.passages).toHaveLength(2);
      for (const p of set.passages) {
        const wordCount = p.sentences.join(' ').trim().split(/\s+/).length;
        expect(wordCount, `${p.id} word count`).toBeGreaterThanOrEqual(200);
        expect(wordCount, `${p.id} word count`).toBeLessThanOrEqual(400);
      }
      const allPrompts = set.passages.flatMap((p) => p.questions.map((q) => q.prompt)).join('\n');
      expect(allPrompts).toContain('Part A');
      expect(allPrompts).toContain('Part B');
      expect(allPrompts).toContain('Paired');
    }

    // 30 total English Root families (20 existing + 10 Wave 4 = 150 unique words)
    expect(ENGLISH_ROOT_FAMILIES).toHaveLength(30);
    const allRootWords = ENGLISH_ROOT_FAMILIES.flatMap((f) => f.items.map((it) => it.word.toLowerCase()));
    expect(new Set(allRootWords).size).toBe(150);

    // Word Analogies (2 sets × 5 Qs)
    const analogySets = BUILTIN_FIGURATIVE_SETS.filter((s) => s.category === 'analogy');
    expect(analogySets).toHaveLength(2);
    expect(analogySets.flatMap((s) => s.questions)).toHaveLength(10);
  });

  it('4.3 dynamically hydrates ALL 252 math word problems with zero invariant errors across seeds', () => {
    const allSkills = BUILTIN_MATH_SETS.flatMap((s) => s.items);
    expect(allSkills.length).toBe(252);

    let dynamicCount = 0;
    for (const skill of allSkills) {
      const seenPrompts = new Set<string>();
      for (let seed = 1; seed <= 8; seed += 1) {
        const hydrated = generateDynamicMathItem(skill, mulberry32(seed * 7919 + skill.id.length));
        const errs = validateMathItemInvariants(hydrated);
        expect(errs, `Invariant errors on ${skill.id} seed ${seed}`).toEqual([]);
        seenPrompts.add(hydrated.wordProblemPrompt);
      }
      if (seenPrompts.size >= 2 || !seenPrompts.has(skill.wordProblemPrompt)) {
        dynamicCount += 1;
      }
    }
    expect(dynamicCount).toBe(allSkills.length);
  });

  it('4.3 validates Singapore Math Before-After Transfer Invariant & TIMSS Reasoning Bar Models', () => {
    expect(BAR_MODEL_UNITS).toHaveLength(10);
    for (const kind of ['bm-before-after-invariant', 'bm-timss-reasoning'] as const) {
      const rng = mulberry32(4242);
      for (let i = 1; i <= 30; i += 1) {
        const q = generateBarModelQuestion(kind, i, rng);
        expect(q.choices).toHaveLength(4);
        expect(new Set(q.choices).size).toBe(4);
        expect(q.choices).toContain(q.correctChoice);
        expect(q.correctAnswer).toBeGreaterThan(0);
        expect(q.storyPromptZh.length).toBeGreaterThan(20);
      }
    }
  });

  it('4.3 routes ALL modules (Rhetoric, Typo, LookAlike, Measure, Roots, Grammar, Analogies, BarModel, Logic, DivFacts) into Mistake Clinic', () => {
    let player = createInitialPlayerState();
    // Seed tricky records across newly connected modules
    const wmEntries: { word: string; subjectId: 'english' | 'chinese' | 'math'; tier: 4 }[] = [
      { word: 'auditorium', subjectId: 'english', tier: 4 }, // English Roots (root-only)
      { word: 'In contrast', subjectId: 'english', tier: 4 }, // English Grammar Wave 4 (grammar-only)
      { word: 'PETAL : FLOWER', subjectId: 'english', tier: 4 }, // English Analogies
      { word: 'bm-before-after-invariant', subjectId: 'math', tier: 4 }, // Bar Model
    ];
    for (const e of wmEntries) {
      player.wordMastery = recordWordOutcome(player.wordMastery, {
        ...e,
        outcome: 'missed',
        nowIso: '2027-01-01T10:00:00.000Z',
      });
    }
    // Add weak division fact + Logic & Sentence Pattern weeklyMistakeEvents
    player.mathFactMastery = recordFactAttempt(
      player.mathFactMastery,
      getFactHeatmapKey(7, 8, 'division'),
      false,
      5500,
    );
    player.weeklyMistakeEvents = [
      {
        dateKey: '2027-01-01',
        weekKey: '2027-W01',
        subjectTag: 'logic',
        sourceQuestId: 'pattern-matrix',
        itemKey: 'pattern-matrix',
        tier: 4,
        missedAt: '2027-01-01T10:00:00.000Z',
      },
    ];

    expect(countClinicPatients(player)).toBeGreaterThanOrEqual(6);
    const session = buildMistakeClinicSession(player, 99, 10);
    expect(session.length).toBeGreaterThanOrEqual(6);
    expect(session.some((it) => it.id.startsWith('clinic-enroot-'))).toBe(true);
    expect(session.some((it) => it.id.startsWith('clinic-engram-'))).toBe(true);
    expect(session.some((it) => it.id.startsWith('clinic-enfig-'))).toBe(true);
    expect(session.some((it) => it.id.startsWith('clinic-bm-'))).toBe(true);
    expect(session.some((it) => it.id.startsWith('clinic-logic-'))).toBe(true);
    expect(session.some((it) => it.prompt === '56 ÷ 7 = ?')).toBe(true);

    // Healing a division fact in Mistake Clinic writes back to `div:7x8`, NOT `7x8`!
    const divItem = session.find((it) => it.prompt === '56 ÷ 7 = ?')!;
    const healed = awardMixedWarmupCompletion(
      player,
      'mistake-clinic',
      [{ correct: true, masteryRef: divItem.masteryRef }],
      '2027-01-01',
    );
    expect(healed.state.mathFactMastery?.['div:7x8']?.correct).toBe(1);
    expect(healed.state.mathFactMastery?.['7x8']).toBeUndefined();
  });

  it('4.3 enforces Math Arcade <= 70-char prompt filter & strict [tier-1, tier] grade lock', () => {
    const rng = mulberry32(2027);
    for (const tier of [1, 2, 3, 4, 5] as const) {
      const minTier = Math.max(1, tier - 1);
      for (let i = 0; i < 40; i += 1) {
        const mq = buildMathArcadeQuestion(tier, i, rng);
        expect(mq.prompt.length, `Math arcade prompt too long: "${mq.prompt}"`).toBeLessThanOrEqual(
          MAX_MATH_ARCADE_PROMPT_CHARS,
        );
        expect(mq.masteryTier).toBeGreaterThanOrEqual(minTier);
        expect(mq.masteryTier).toBeLessThanOrEqual(tier);

        const eq = buildEnglishArcadeQuestion(tier, i, rng);
        expect(eq.masteryTier).toBeGreaterThanOrEqual(minTier);
        expect(eq.masteryTier).toBeLessThanOrEqual(tier);

        const zq = buildChineseArcadeQuestion(tier, i, rng);
        expect(zq.masteryTier).toBeGreaterThanOrEqual(minTier);
        expect(zq.masteryTier).toBeLessThanOrEqual(tier);
      }
    }
  });

  it('4.3 splits Multiplication & Division heatmap keys with independent persistence, merge, and UI toggle', () => {
    expect(getFactHeatmapKey(7, 8, 'multiplication')).toBe('7x8');
    expect(getFactHeatmapKey(7, 8, 'division')).toBe('div:7x8');

    const divQ = generateFactFluencyQuestion('division', 1, undefined, mulberry32(101));
    expect(divQ.factKey.startsWith('div:')).toBe(true);
    const mulQ = generateFactFluencyQuestion('multiplication', 1, undefined, mulberry32(101));
    expect(mulQ.factKey).toMatch(/^\d+x\d+$/);

    // Repository export/import round-trip + stateMerge preserves BOTH 7x8 and div:7x8 independently
    const p1 = createInitialPlayerState();
    p1.mathFactMastery = {
      '7x8': { attempts: 3, correct: 3, avgMs: 2200 },
      'div:7x8': { attempts: 2, correct: 0, avgMs: 6100 },
    };
    const json = exportPlayerStateJson(p1);
    const parsed = importPlayerStateJson(json);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.state.mathFactMastery?.['7x8']?.correct).toBe(3);
      expect(parsed.state.mathFactMastery?.['div:7x8']?.attempts).toBe(2);
      expect(parsed.state.mathFactMastery?.['div:7x8']?.correct).toBe(0);
    }

    const p2 = createInitialPlayerState();
    p2.mathFactMastery = { 'div:6x9': { attempts: 4, correct: 4, avgMs: 2500 } };
    const { merged } = mergePlayerStates(p1, p2);
    expect(merged.mathFactMastery?.['7x8']?.correct).toBe(3);
    expect(merged.mathFactMastery?.['div:7x8']?.attempts).toBe(2);
    expect(merged.mathFactMastery?.['div:6x9']?.correct).toBe(4);

    // FactFluencyView renders independent Mul/Div heatmap toggle
    render(
      <FactFluencyView
        factMastery={p1.mathFactMastery}
        fluencyTokensToday={0}
        onComplete={() => ({ tokensAwarded: 20, remainingDailyCap: 40 })}
        onExit={() => {}}
        onGoToMarket={() => {}}
      />,
    );
    expect(screen.getByTestId('fact-heatmap-toggle-mul').getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByText(/1\/121 Mastered/)).toBeTruthy();

    fireEvent.click(screen.getByTestId('fact-heatmap-toggle-div'));
    expect(screen.getByTestId('fact-heatmap-toggle-div').getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByText(/0\/121 Mastered/)).toBeTruthy();
  });

  it('Layer 2 Audit Regressions: guards choice-dependent numeric conversion, Bar Model geometry, Clinic healing, Arcade SRS floor, Essay switch, and Haladyna balance', () => {
    // 1. tryConvertMathMcqToNumericInput rejects choice-dependent & simplest-form prompts
    const choiceDependentPrompts = [
      'Which number is EVEN?',
      'Which number is a FACTOR of 28?',
      'Which fraction equals 8/12 in simplest form?',
      'A secret code uses only prime numbers between 80 and 90. Which number fits the code?',
    ];
    for (const prompt of choiceDependentPrompts) {
      const converted = tryConvertMathMcqToNumericInput({
        id: 'test-q',
        fingerprint: 'fp-test',
        subjectTag: 'math',
        sourceReason: 'weekly-learned',
        sourceBadgeZh: '數學',
        tier: 3,
        format: 'mcq',
        prompt,
        choices: [
          { id: '0', label: '78' },
          { id: '1', label: '79' },
          { id: '2', label: '81' },
          { id: '3', label: '83' },
        ],
        correctIndex: 0,
        explanation: 'test',
      });
      expect(converted, `Should NOT convert "${prompt}"`).toBeNull();
    }

    // 2. Bar Model Wave 4 visuals: normalized widthRatio in (0, 1] and totalHidden anti-spoiler
    const rng = mulberry32(9988);
    for (const kind of ['bm-before-after-invariant', 'bm-timss-reasoning'] as const) {
      for (let seq = 1; seq <= 20; seq += 1) {
        const q = generateBarModelQuestion(kind, seq, rng);
        for (const seg of q.visual.segments) {
          if (seg.widthRatio !== undefined) {
            expect(seg.widthRatio).toBeGreaterThan(0);
            expect(seg.widthRatio).toBeLessThanOrEqual(1);
          }
        }
        if (q.visual.secondaryRow) {
          for (const seg of q.visual.secondaryRow.segments) {
            expect(seg.widthRatio).toBeDefined();
            expect(seg.widthRatio!).toBeGreaterThan(0);
            expect(seg.widthRatio!).toBeLessThan(1);
          }
        }
        if (kind === 'bm-timss-reasoning') {
          expect(q.visual.totalHidden).toBe(true);
        }
      }
    }

    // 3. Mistake Clinic heals weeklyMistakeEvents (Bar Model, Logic, Sentence Pattern) cleanly to 0 patients & deduplicates
    const p = createInitialPlayerState();
    p.weeklyMistakeEvents = [
      {
        dateKey: '2027-01-01',
        weekKey: '2027-W01',
        subjectTag: 'math',
        sourceQuestId: 'bm-before-after-invariant',
        itemKey: 'bm-before-after-invariant',
        tier: 4,
        missedAt: '2027-01-01T10:00:00.000Z',
      },
      {
        dateKey: '2027-01-01',
        weekKey: '2027-W01',
        subjectTag: 'logic',
        sourceQuestId: 'logic-pattern-matrix',
        itemKey: 'logic-pattern-matrix',
        tier: 4,
        missedAt: '2027-01-01T10:00:00.000Z',
      },
      {
        dateKey: '2027-01-01',
        weekKey: '2027-W01',
        subjectTag: 'chinese',
        sourceQuestId: 'zh-sp-t1-cause',
        itemKey: 'zh-sp-t1-cause',
        tier: 3,
        missedAt: '2027-01-01T10:00:00.000Z',
      },
    ];
    expect(countClinicPatients(p)).toBe(3);
    const clinicItems = buildMistakeClinicSession(p, 77, 10);
    expect(clinicItems).toHaveLength(3);
    expect(clinicItems.every((it) => it.masteryRef?.kind === 'weekly-event')).toBe(true);
    const healedRes = awardMixedWarmupCompletion(
      p,
      'mistake-clinic',
      clinicItems.map((it) => ({ correct: true, masteryRef: it.masteryRef })),
      '2027-01-01',
    );
    expect(healedRes.healedCount).toBe(3);
    expect(healedRes.tokensAwarded).toBe(9);
    expect(countClinicPatients(healedRes.state)).toBe(0);

    // 4. Arcade SRS injection strictly respects [tier-1, tier] floor (no Tier-1 leaking into Tier-5)
    let tier1WordMastery = createInitialPlayerState().wordMastery;
    tier1WordMastery = recordWordOutcome(tier1WordMastery, {
      word: 'whisper',
      subjectId: 'english',
      tier: 1,
      outcome: 'missed',
      nowIso: '2027-01-01T09:00:00.000Z',
    });
    tier1WordMastery = recordWordOutcome(tier1WordMastery, {
      word: '發現',
      subjectId: 'chinese',
      tier: 1,
      outcome: 'missed',
      nowIso: '2027-01-01T09:00:00.000Z',
    });
    const srsRng = mulberry32(12345);
    for (let i = 0; i < 40; i += 1) {
      expect(
        buildEnglishArcadeQuestion(5, i, srsRng, { wordMastery: tier1WordMastery }).masteryTier,
      ).toBeGreaterThanOrEqual(4);
      expect(
        buildChineseArcadeQuestion(5, i, srsRng, { wordMastery: tier1WordMastery }).masteryTier,
      ).toBeGreaterThanOrEqual(4);
      expect(
        buildMathArcadeQuestion(5, i, srsRng, { wordMastery: tier1WordMastery }).masteryTier,
      ).toBeGreaterThanOrEqual(4);
    }

    // 5. No duplicate-person name collisions in m-t3-times-as-many or m-t4-pro-fraction-left
    const allSkills = BUILTIN_MATH_SETS.flatMap((s) => s.items);
    const timesSkill = allSkills.find((s) => s.id === 'm-t3-times-as-many')!;
    const pizzaSkill = allSkills.find((s) => s.id === 'm-t4-pro-fraction-left')!;
    for (let s = 1; s <= 40; s += 1) {
      expect(generateDynamicMathItem(timesSkill, mulberry32(s * 17)).wordProblemPrompt).not.toMatch(
        /times as many books as Eli\. How many books did Eli read/,
      );
      expect(generateDynamicMathItem(pizzaSkill, mulberry32(s * 19)).wordProblemPrompt).not.toContain(
        'and Kai ate',
      );
    }

    // 6. All 4 Wave 4 Chinese practical essay samplePreviews pass 100% of formatChecklist regexes
    for (const ep of WAVE4_SHORT_ESSAY_PROMPTS) {
      for (const fc of ep.formatChecklist ?? []) {
        expect(
          new RegExp(fc.pattern, 'i').test(ep.samplePreview),
          `${ep.id} samplePreview failed ${fc.id}`,
        ).toBe(true);
      }
    }

    // 7. ChineseShortEssayView resets drafts cleanly when switching 4-step -> 3-step prompt
    const fourStep = WAVE4_SHORT_ESSAY_PROMPTS[0];
    const threeStep = BUILTIN_SHORT_ESSAY_PROMPTS.find((x) => x.steps.length === 3)!;
    const { rerender } = render(
      <ChineseShortEssayView
        prompt={fourStep}
        equippedCollectibleId="sweet-boba-bear"
        showZhuyin={false}
        onToggleZhuyin={() => {}}
        onComplete={() => {}}
        onExit={() => {}}
        onGoToMarket={() => {}}
      />,
    );
    expect(screen.getByText(/書信五要素工作坊/)).toBeTruthy();
    const areas4 = screen.getAllByRole('textbox') as HTMLTextAreaElement[];
    expect(areas4).toHaveLength(4);
    fireEvent.change(areas4[3], { target: { value: '第四段專屬文字不該殘留。' } });

    rerender(
      <ChineseShortEssayView
        prompt={threeStep}
        equippedCollectibleId="sweet-boba-bear"
        showZhuyin={false}
        onToggleZhuyin={() => {}}
        onComplete={() => {}}
        onExit={() => {}}
        onGoToMarket={() => {}}
      />,
    );
    const areas3 = screen.getAllByRole('textbox') as HTMLTextAreaElement[];
    expect(areas3).toHaveLength(3);
    expect(areas3.every((ta) => ta.value === '')).toBe(true);

    // 8. Haladyna choice-length balance <= 45% on Wave 4 Reading & Grammar banks independently
    const checkHaladyna = (qs: { choices: string[]; correctIndex: number }[], label: string) => {
      let strictLong = 0;
      let strictShort = 0;
      for (const q of qs) {
        const lens = q.choices.map((c) => c.length);
        const cLen = lens[q.correctIndex];
        const others = lens.filter((_, i) => i !== q.correctIndex);
        if (cLen > Math.max(...others)) strictLong += 1;
        if (cLen < Math.min(...others)) strictShort += 1;
      }
      expect(strictLong / qs.length, `${label} strictLongest`).toBeLessThanOrEqual(0.45);
      expect(strictShort / qs.length, `${label} strictShortest`).toBeLessThanOrEqual(0.45);
    };
    checkHaladyna(
      WAVE4_ENGLISH_READING_QUESTS.flatMap((s) => s.passages.flatMap((p) => p.questions)),
      'Wave 4 Reading',
    );
    checkHaladyna(
      WAVE4_ENGLISH_GRAMMAR_SETS.flatMap((s) => s.questions),
      'Wave 4 Grammar',
    );
  });
});
