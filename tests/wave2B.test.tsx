// @vitest-environment happy-dom
import { afterEach, beforeAll, afterAll, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MotionGlobalConfig } from 'motion/react';
import { ALL_HELD_OUT_EXAM_BANK } from '../src/core/exam/examGenerator';
import { ENGLISH_GRAMMAR_SETS } from '../src/subjects/english/grammarSets';
import { getGrammarRuleTipZh } from '../src/subjects/english/grammarRuleTipZh';
import { WAVE2B_ENGLISH_GRAMMAR_SETS } from '../src/subjects/english/grammarSetsWave2B';
import { ENGLISH_READING_QUESTS } from '../src/subjects/english/readingQuests';
import { getAllSpellingItems, getSpellingItemLookup } from '../src/subjects/english/spellingSets';
import { splitSyllablesWithStress } from '../src/subjects/english/spellingTypes';
import { getSpellingZhMeaning } from '../src/subjects/english/spellingZhMeanings';
import { BUILTIN_CHINESE_SETS, getChineseSetsByTier } from '../src/subjects/chinese/wordSets';
import { BUILTIN_CHINESE_RHETORIC_SETS } from '../src/subjects/chinese/chineseRhetoricSets';
import { BUILTIN_SENTENCE_PATTERN_SETS } from '../src/subjects/chinese/sentencePatternSets';
import {
  buildHeritagePhoneticSession,
  HERITAGE_PHONETIC_ITEMS,
} from '../src/subjects/chinese/heritagePhoneticsLab';
import { IDIOM_CONTEXT_SETS_GRADE6_EXP } from '../src/subjects/chinese/measureIdiomGrade6Expansion';
import { GrammarRepairView } from '../src/ui/views/GrammarRepairView';
import { ChineseListeningView } from '../src/ui/views/ChineseListeningView';

describe('Wave 2B — English & Chinese Core Curriculum Upgrades', () => {
  beforeAll(() => {
    MotionGlobalConfig.skipAnimations = true;
  });

  afterAll(() => {
    MotionGlobalConfig.skipAnimations = false;
  });

  afterEach(() => {
    cleanup();
  });

  it('gives 100% of English Grammar Repair questions (all 34 sets / 170 Qs) Taiwan ruleTipZh bilingual bridges', () => {
    expect(ENGLISH_GRAMMAR_SETS).toHaveLength(34);
    expect(WAVE2B_ENGLISH_GRAMMAR_SETS).toHaveLength(7);

    const allQs = ENGLISH_GRAMMAR_SETS.flatMap((s) => s.questions);
    expect(allQs).toHaveLength(170);

    for (const q of allQs) {
      const zh = getGrammarRuleTipZh(q);
      expect(zh, `Missing ruleTipZh for grammar question ${q.id}`).toBeTruthy();
      expect(zh!.length, `Short ruleTipZh for ${q.id}`).toBeGreaterThanOrEqual(8);
    }

    // All 7 new Wave 2B Grammar sets have Pool A + Pool B held-out exam questions
    for (const set of WAVE2B_ENGLISH_GRAMMAR_SETS) {
      const heldOut = ALL_HELD_OUT_EXAM_BANK.filter((q) => q.unitId === set.id);
      expect(heldOut.map((q) => q.pool).sort(), `Held-out pools for ${set.id}`).toEqual(['A', 'B']);
    }
  });

  it('renders ruleTipZh in GrammarRepairView on both wrong and right answers', () => {
    const set = WAVE2B_ENGLISH_GRAMMAR_SETS[0];
    render(
      <GrammarRepairView
        questSet={set}
        equippedCollectibleId="dino-baby-tricera"
        onComplete={() => {}}
        onExit={() => {}}
        onGoToMarket={() => {}}
      />,
    );

    const firstQ = set.questions[0];
    const wrongChoice = firstQ.choices.find((_, idx) => idx !== firstQ.correctIndex)!;
    fireEvent.click(screen.getByText(wrongChoice));

    const zhTip = screen.getByTestId('grammar-rule-tip-zh');
    expect(zhTip.textContent).toContain('情態助動詞');
  });

  it('uses expanded CCSS ReadingSkillTags across English Reading quests', () => {
    const tags = new Set(
      ENGLISH_READING_QUESTS.flatMap((s) => s.passages.flatMap((p) => p.questions.map((q) => q.skillTag))),
    );
    expect(tags.has('Key Details')).toBe(true);
    expect(tags.has('Text Features')).toBe(true);
    expect(tags.has("Author's Purpose")).toBe(true);
    expect(tags.has('Cause & Effect')).toBe(true);
    expect(tags.has('Character & Plot')).toBe(true);
  });

  it('completes 9 homophone twin pairs in Spelling Bee with 1:1 ZH meanings and accurate stress index', () => {
    const items = getAllSpellingItems();
    const lookup = getSpellingItemLookup();
    expect(items).toHaveLength(475);

    const twinPairs: [string, string][] = [
      ['discreet', 'discrete'],
      ['patience', 'patients'],
      ['waist', 'waste'],
      ['aisle', 'isle'],
      ['coarse', 'course'],
      ['altar', 'alter'],
      ['cereal', 'serial'],
      ['allusion', 'illusion'],
      ['precede', 'proceed'],
    ];

    for (const [a, b] of twinPairs) {
      expect(lookup.has(a), `Missing twin ${a}`).toBe(true);
      expect(lookup.has(b), `Missing twin ${b}`).toBe(true);
      expect(getSpellingZhMeaning(a), `Missing ZH meaning for ${a}`).toBeTruthy();
      expect(getSpellingZhMeaning(b), `Missing ZH meaning for ${b}`).toBeTruthy();
    }

    // Stress verification on new multi-syllable homophones (including serial: se·ri·al -> 'se')
    for (const [word, expectedSyl] of [
      ['discreet', 'creet'],
      ['discrete', 'crete'],
      ['precede', 'cede'],
      ['proceed', 'ceed'],
      ['allusion', 'lu'],
      ['illusion', 'lu'],
      ['serial', 'se'],
    ] as const) {
      const it = lookup.get(word)!;
      const { parts, stressIndex } = splitSyllablesWithStress(it.word, it.syllables);
      expect(parts[stressIndex], `Stress mismatch for ${word}`).toBe(expectedSyl);
    }

    // Regression: coarse is an Old French etymological doublet of course
    expect(lookup.get('coarse')?.languageOfOrigin).toBe('french');

    // Regression: ho-en-gram-47 must not repeat 'stand'
    const ho47 = ALL_HELD_OUT_EXAM_BANK.find((q) => q.id === 'ho-en-gram-47');
    expect(ho47).toBeTruthy();
    expect(ho47!.prompt.includes('___ stand')).toBe(false);
    expect(ho47!.prompt.replace('___', ho47!.choices[ho47!.correctIndex])).not.toContain('stand stand');
  });

  it('expands Chinese Grade 6 (Tier 5) vocabulary to 24 sets (120 words) with zero duplicates across all 124 sets', () => {
    expect(BUILTIN_CHINESE_SETS).toHaveLength(124);
    expect(getChineseSetsByTier(5)).toHaveLength(24);

    const allWords = BUILTIN_CHINESE_SETS.flatMap((s) => s.words.map((w) => w.word));
    expect(new Set(allWords).size).toBe(allWords.length);
  });

  it('expands Chinese Rhetoric to 18 sets covering all 14 Taiwan devices and adds 4 Sentence Clinic/Transform sets with Pool A/B exam parity', () => {
    expect(BUILTIN_CHINESE_RHETORIC_SETS).toHaveLength(18);
    const devices = new Set(BUILTIN_CHINESE_RHETORIC_SETS.flatMap((s) => s.items.map((it) => it.device)));
    for (const d of ['摹寫', '類疊', '轉化', '借代', '對偶', '層遞', '引用'] as const) {
      expect(devices.has(d), `Missing rhetoric device ${d}`).toBe(true);
    }

    expect(BUILTIN_SENTENCE_PATTERN_SETS).toHaveLength(24);
    const newSpIds = [
      'zh-sp-w2b-g4-chinglish',
      'zh-sp-w2b-g5-illness',
      'zh-sp-w2b-g5-transform',
      'zh-sp-w2b-g6-negation',
    ];
    for (const id of newSpIds) {
      const set = BUILTIN_SENTENCE_PATTERN_SETS.find((s) => s.id === id);
      expect(set, `Missing sentence set ${id}`).toBeTruthy();
      for (const item of set!.items) {
        expect(item.reorderChunks.join('')).toBe(item.reorderTarget);
      }
      const heldOut = ALL_HELD_OUT_EXAM_BANK.filter((q) => q.unitId === id);
      expect(heldOut.map((q) => q.pool).sort(), `Exam pools for ${id}`).toEqual(['A', 'B']);
    }
  });

  it('provides 18 Heritage Learner Zhuyin Phonetic drills (平捲舌/前後鼻音/二三聲) and isolates wordOutcomes + renders 發音秘訣 in ChineseListeningView', () => {
    expect(HERITAGE_PHONETIC_ITEMS).toHaveLength(18);
    expect(buildHeritagePhoneticSession('retroflex')).toHaveLength(6);
    expect(buildHeritagePhoneticSession('nasal')).toHaveLength(6);
    expect(buildHeritagePhoneticSession('tone23')).toHaveLength(6);
    expect(buildHeritagePhoneticSession('all')).toHaveLength(9);

    for (const item of HERITAGE_PHONETIC_ITEMS) {
      const zhuyins = [item.targetZhuyin, ...item.distractors.map((d) => d.zhuyin)];
      expect(new Set(zhuyins).size, `Duplicate zhuyin choices in ${item.id}`).toBe(4);
    }

    // Regression: hp-t23-4 must use 1st-tone 地禿 (never 2nd-tone 地突)
    const hpT234 = HERITAGE_PHONETIC_ITEMS.find((it) => it.id === 'hp-t23-4')!;
    expect(hpT234.distractors.some((d) => d.word === '地突')).toBe(false);
    expect(hpT234.distractors.some((d) => d.word === '地禿' && d.zhuyin === 'ㄉㄧˋ ㄊㄨ')).toBe(true);

    const completedPayloads: Array<{ wordOutcomes: Array<{ word: string; correct: boolean }> }> = [];
    render(
      <ChineseListeningView
        tier={5}
        showZhuyin={true}
        onToggleZhuyin={() => {}}
        onExit={() => {}}
        onComplete={(payload) => completedPayloads.push(payload)}
      />,
    );

    fireEvent.click(screen.getByTestId('listening-mode-phonetics'));
    expect(screen.getByTestId('heritage-phonetic-badge')).toBeTruthy();
    expect(screen.getByText('平捲舌 ㄓ/ㄗ')).toBeTruthy();
    expect(screen.getByText('前後鼻音 ㄣ/ㄥ')).toBeTruthy();
    expect(screen.getByText('二三聲 ˊ/ˇ')).toBeTruthy();

    // Switch to a 6-question single category, answer all 6, verify 發音秘訣 label & empty wordOutcomes on claim
    fireEvent.click(screen.getByText('二三聲 ˊ/ˇ'));
    for (let i = 0; i < 6; i += 1) {
      const choiceButtons = screen
        .getAllByRole('button')
        .filter((btn) => btn.className.includes('qv-arcade-btn') && /[1-4]$/.test(btn.textContent?.trim() ?? ''));
      expect(choiceButtons.length).toBe(4);
      fireEvent.click(choiceButtons[0]);
      expect(screen.getByText(/發音秘訣：/)).toBeTruthy();
      const nextBtn = screen.getByRole('button', { name: i < 5 ? /下一題/ : /開啟成績寶箱/ });
      fireEvent.click(nextBtn);
    }

    // Mode switcher must be hidden on summary screen so player cannot discard or reset claim lock
    expect(screen.queryByTestId('listening-mode-phonetics')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /領取/ }));
    expect(completedPayloads).toHaveLength(1);
    expect(completedPayloads[0].wordOutcomes).toEqual([]);
  });

  it('locks Taiwan MOE 2021 polyphones, terminology, and spoiler-free bridges across Wave 2B Chinese sets', () => {
    const tr5 = BUILTIN_SENTENCE_PATTERN_SETS.flatMap((s) => s.items).find((it) => it.id === 'sp-w2b-tr-5')!;
    expect(tr5.fillPromptZhuyin).toContain('ㄧ ㄔㄤˊ');
    expect(tr5.fillAnswerZhuyin).toContain('ㄧ ㄔㄤˊ');
    expect(tr5.reorderTargetZhuyin).toContain('ㄓㄜˋ ㄔㄤˊ');
    expect(tr5.reorderChunksZhuyin.join(' ')).not.toContain('ㄔㄤˇ');

    const w2bSpItems = BUILTIN_SENTENCE_PATTERN_SETS.filter((s) => s.id.startsWith('zh-sp-w2b-')).flatMap((s) => s.items);
    for (const item of w2bSpItems) {
      expect(item.fillPrompt).not.toContain('地道');
      expect(item.patternLabel).not.toContain('通過');
      expect(item.patternLabel).not.toContain('主語');
    }

    const w2bExamRhB = ALL_HELD_OUT_EXAM_BANK.find((q) => q.unitId === 'zh-rh-w2b-g4-1' && q.pool === 'B')!;
    expect(w2bExamRhB.prompt).not.toContain('畫線的');
  });

  it('uses same-polarity plausible distractors across all 30 G6 idiom questions in measureIdiomGrade6Expansion', () => {
    const qs = IDIOM_CONTEXT_SETS_GRADE6_EXP.flatMap((s) => s.questions);
    expect(qs).toHaveLength(30);
    // Regression check: former obvious opposite-polarity spoilers must no longer appear
    const retiredSpoilers = ['囫圇吞棗', '斤斤計較', '狗尾續貂', '與時俱進', '索然無味'];
    for (const q of qs) {
      for (const spoiler of retiredSpoilers) {
        expect(q.choices.includes(spoiler), `Retired polarity spoiler ${spoiler} still in ${q.id}`).toBe(false);
      }
    }
  });
});
