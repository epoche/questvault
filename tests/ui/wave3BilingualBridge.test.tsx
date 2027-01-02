// @vitest-environment happy-dom
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MotionGlobalConfig } from 'motion/react';
import { createInitialPlayerState } from '../../src/core/economy';
import { importPlayerStateJson } from '../../src/core/repository';
import { mergePlayerStates } from '../../src/core/stateMerge';
import { BUILTIN_MATH_SETS } from '../../src/subjects/math/questSets';
import {
  MATH_ZH_UNIT_EXAM_BRIEFS,
  buildMathZhWordProblemBridge,
  hasMathZhWordProblemBridge,
} from '../../src/subjects/math/mathZhWordProblems';
import { BAR_MODEL_UNITS, buildBarModelSession } from '../../src/subjects/math/barModelEngine';
import { SCIENCE_EXPLORE_UNITS } from '../../src/subjects/explore/scienceUnits';
import { SCIENCE_INQUIRY_WAVE3_BY_UNIT } from '../../src/subjects/explore/scienceInquiryWave3';
import { HELD_OUT_SCIENCE_EXAM_BANK } from '../../src/core/exam/heldOutBanks/exploreScienceExamBank';
import { HELD_OUT_SOCIAL_EXAM_BANK } from '../../src/core/exam/heldOutBanks/exploreSocialExamBank';
import { HELD_OUT_CHINESE_EXAM_BANK } from '../../src/core/exam/heldOutBanks/chineseExamBank';
import {
  HELD_OUT_EXAM_PROMPT_ZHUYIN,
  resolveHeldOutExamPromptZhuyin,
} from '../../src/core/exam/heldOutBanks/examZhuyinMap';
import {
  COMMON_EASY_G1_G3_CHARS,
  shouldShowZhuyinForChar,
} from '../../src/subjects/chinese/commonEasyChars';
import { CHINESE_READING_QUESTS } from '../../src/subjects/chinese/readingQuests';
import { WAVE3_CHINESE_READING_QUESTS } from '../../src/subjects/chinese/readingQuestsWave3';
import { applySpellingWordOutcomes } from '../../src/subjects/english/spellingStateHelpers';
import { computeSpellingExamSnapshot } from '../../src/subjects/english/spellingExamEngine';
import { ENGLISH_SPELLING_SETS } from '../../src/subjects/english/spellingSets';
import { ExploreScienceSvg } from '../../src/ui/artwork/ExploreScienceSvg';
import { RubySentence } from '../../src/ui/components/RubySentence';
import { SpellingExamBanner } from '../../src/ui/components/SpellingExamBanner';
import { BarModelQuestView } from '../../src/ui/views/BarModelQuestView';
import { MathRunView } from '../../src/ui/views/MathRunView';
import { ReadingRunView } from '../../src/ui/views/ReadingRunView';
import { ChildLangProvider } from '../../src/ui/i18n/ChildLangContext';

const CJK_RE = /[\u4E00-\u9FFF]/;
const countCjk = (text: string) => Array.from(text).filter((ch) => CJK_RE.test(ch)).length;

let prevSkipAnimations: boolean | undefined;

beforeAll(() => {
  prevSkipAnimations = MotionGlobalConfig.skipAnimations;
  MotionGlobalConfig.skipAnimations = true;
});

afterAll(() => {
  MotionGlobalConfig.skipAnimations = prevSkipAnimations;
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('Wave 3: Return-to-Taiwan Bilingual Bridge (Math-Zh, Science Inquiry, Exam Zhuyin & Weaning, Spelling Calibration)', () => {
  describe('Pillar 3.1 — Math-Zh Word Problem Bridge', () => {
    it('covers 100% of G4–G6 (tier >= 3) Math units with Taiwan monthly-exam briefs and preserves dynamic numbers without leaking answers', () => {
      const g4ToG6Units = BUILTIN_MATH_SETS.filter((s) => s.tier >= 3);
      expect(g4ToG6Units.length).toBeGreaterThanOrEqual(42);

      for (const unit of g4ToG6Units) {
        expect(hasMathZhWordProblemBridge(unit.id), `Missing Math-Zh brief for ${unit.id}`).toBe(true);
        const brief = MATH_ZH_UNIT_EXAM_BRIEFS[unit.id];
        expect(brief.examKeywordsZh.length).toBeGreaterThanOrEqual(2);
        expect(brief.examTipZh.length).toBeGreaterThan(8);
        expect(brief.examTipZh).not.toMatch(/進一法|去尾法/);

        const sample = unit.items[0];
        const bridge = buildMathZhWordProblemBridge(unit.id, sample.sprintPrompt);
        expect(/[\u4E00-\u9FFF]/.test(bridge.zhPrompt)).toBe(true);
        expect(bridge.zhPrompt.length).toBeGreaterThan(6);
      }

      // Live dynamic numbers preserved across discount / markup / rate / fraction-remainder prompts
      const disc = buildMathZhWordProblemBridge(
        'math-g4-percent-pie',
        'A jacket costs $800 and is 25% off. What is the sale price?',
      );
      expect(disc.zhPrompt).toContain('800');
      expect(disc.zhPrompt).toContain('七五折');
      expect(disc.zhPrompt).not.toContain('600');

      const rem = buildMathZhWordProblemBridge(
        'math-g6-frac-remainder-sectors',
        'How much of the 2 1/2 liters of juice is left over?',
      );
      expect(rem.zhPrompt).toContain('2 1/2');
    });

    it('generates dynamic Traditional Chinese prompts across all Bar Model units and toggles in BarModelQuestView & MathRunView', async () => {
      for (const unit of BAR_MODEL_UNITS) {
        const qs = buildBarModelSession(unit.id, 1337);
        expect(qs.length).toBeGreaterThan(0);
        for (const q of qs) {
          expect(/[\u4E00-\u9FFF]/.test(q.storyPromptZh ?? '')).toBe(true);
          expect(/[\u4E00-\u9FFF]/.test(q.step1QuestionZh ?? '')).toBe(true);
          expect(/[\u4E00-\u9FFF]/.test(q.explanationZh ?? '')).toBe(true);
        }
      }

      // BarModelQuestView toggle
      render(
        <ChildLangProvider value="en-bilingual">
          <BarModelQuestView
            unit={BAR_MODEL_UNITS[0]}
            equippedCollectibleId="owl-sage"
            onExit={vi.fn()}
            onComplete={vi.fn()}
            onGoToMarket={vi.fn()}
          />
        </ChildLangProvider>,
      );
      const barToggle = screen.getByTestId('bar-model-zh-toggle');
      fireEvent.click(barToggle);
      expect(barToggle.getAttribute('aria-pressed')).toBe('true');
      cleanup();

      // MathRunView toggle on a G6 unit
      const g6Math = BUILTIN_MATH_SETS.find((s) => s.tier === 5)!;
      render(
        <ChildLangProvider value="en-bilingual">
          <MathRunView
            questSet={g6Math}
            equippedCollectibleId="owl-sage"
            currentTotalTokens={100}
            onExit={vi.fn()}
            onCompleteRun={vi.fn()}
            onGoToMarket={vi.fn()}
          />
        </ChildLangProvider>,
      );
      // Advance past Stage 0 concept cards into Stage 1 Sprint
      for (let i = 0; i < g6Math.items.length; i += 1) {
        const nextBtn = screen.getByRole('button', {
          name: /Got It! Next Trick|Ready! Start Sprint!|看懂了！下一個秘訣|準備好了！開始快答衝刺/i,
        });
        fireEvent.click(nextBtn);
        if (i + 1 < g6Math.items.length) {
          await waitFor(() =>
            expect(screen.getByText(new RegExp(`${i + 2}/${g6Math.items.length}`))).toBeTruthy(),
          );
        }
      }
      const zhToggle = await screen.findByTestId('math-zh-toggle');
      fireEvent.click(zhToggle);
      const zhBox = await waitFor(() => screen.getByTestId('math-zh-prompt-box'));
      expect(/[\u4E00-\u9FFF]/.test(zhBox.textContent ?? '')).toBe(true);
    });
  });

  describe('Pillar 3.2 — Science Experimental Variables & Data Graph Literacy', () => {
    it('ensures 100% of G4–G6 Science units include >= 1 experimental variable or data-graph inquiry question', () => {
      const g4ToG6Sci = SCIENCE_EXPLORE_UNITS.filter((u) => u.tier >= 3);
      expect(g4ToG6Sci.length).toBe(22);
      expect(Object.keys(SCIENCE_INQUIRY_WAVE3_BY_UNIT)).toHaveLength(20);

      for (const unit of g4ToG6Sci) {
        const hasInquiry = unit.questions.some(
          (q) =>
            /操縱變因|控制變因|應變變因|對照組|折線圖|數據|長條圖|實驗/.test(
              `${q.conceptKey}${q.prompt}${q.explanation}`,
            ) || q.visual?.kind === 'experiment-graph',
        );
        expect(hasInquiry, `Missing inquiry question in ${unit.id}`).toBe(true);
      }

      // Guard against MOE polyphone regressions on Wave 3 inquiry items
      const allInquiryZhuyin = Object.values(SCIENCE_INQUIRY_WAVE3_BY_UNIT)
        .filter((q): q is NonNullable<typeof q> => Boolean(q))
        .map((q) => [q.promptZhuyin, ...(q.choiceZhuyin ?? []), q.explanationZhuyin].join(' '))
        .join(' ');
      expect(allInquiryZhuyin).not.toMatch(/ㄘㄜˋ ˙ㄉㄜ|ㄅㄧㄢˋ ㄓㄤˇ|ㄅㄤˋ ㄗˇ|ㄐㄧㄚ ㄓㄤˇ|ㄐㄧㄚˋ ㄕㄨㄛ|˙ㄉㄜ ㄓㄥˋ|ㄗㄨㄟˋ ㄓㄤˇ|ㄉㄥˇ ㄓㄤˇ|ㄉㄧㄠˋ ㄨㄟˊ/);

      // Held-out Science exam bank contains >= 6 experiment-graph inquiry items
      const examInquiryItems = HELD_OUT_SCIENCE_EXAM_BANK.filter(
        (item) => item.exploreVisual?.kind === 'experiment-graph',
      );
      expect(examInquiryItems.length).toBeGreaterThanOrEqual(6);
    });

    it('renders ExploreScienceSvg experiment-graph cleanly in all 3 modes with strict anti-spoiler gating', () => {
      const modes = ['fair-test', 'line-trend', 'compare-groups'] as const;
      for (const mode of modes) {
        const { container, rerender } = render(
          <ExploreScienceSvg
            spec={{
              kind: 'experiment-graph',
              mode,
              xLabel: '操作條件',
              yLabel: '觀測數值',
              caption: '實驗圖表測試',
              answerLabel: 'SECRET_ANSWER_TOKEN',
            }}
            revealed={false}
          />,
        );
        expect(container.querySelector('svg')).toBeTruthy();
        expect(container.textContent).not.toContain('SECRET_ANSWER_TOKEN');
        if (mode === 'fair-test') {
          expect(container.textContent).not.toContain('實驗組 A');
          expect(container.textContent).not.toContain('對照組 B');
        }

        rerender(
          <ExploreScienceSvg
            spec={{
              kind: 'experiment-graph',
              mode,
              xLabel: '操作條件',
              yLabel: '觀測數值',
              caption: '實驗圖表測試',
              answerLabel: 'SECRET_ANSWER_TOKEN',
            }}
            revealed
          />,
        );
        expect(container.textContent).toContain('SECRET_ANSWER_TOKEN');
        if (mode === 'fair-test') {
          expect(container.textContent).toContain('實驗組 A');
          expect(container.textContent).toContain('對照組 B');
        }
        cleanup();
      }
    });
  });

  describe('Pillar 3.3 — 388 Held-Out Exam Zhuyin, G5–G6 Progressive Zhuyin Weaning & 350–500 Char Long Texts', () => {
    it('provides 1:1 MOE 2021 Zhuyin for EVERY CJK prompt across Chinese, Science, and Social held-out exam banks', () => {
      const allCjkItems = [
        ...HELD_OUT_CHINESE_EXAM_BANK,
        ...HELD_OUT_SCIENCE_EXAM_BANK,
        ...HELD_OUT_SOCIAL_EXAM_BANK,
      ].filter((item) => CJK_RE.test(item.prompt));

      expect(allCjkItems.length).toBe(388);
      for (const item of allCjkItems) {
        const zy = HELD_OUT_EXAM_PROMPT_ZHUYIN[item.id];
        expect(zy, `Missing Zhuyin for held-out exam item ${item.id}`).toBeTruthy();
        expect(zy).not.toContain('?');
        const syls = zy.trim().split(/\s+/).filter(Boolean);
        expect(syls.length, `1:1 Hanzi-Zhuyin count mismatch on ${item.id}`).toBe(
          countCjk(item.prompt),
        );
        // Resolver handles both raw id and exam-ho-<id>-<seq>
        expect(resolveHeldOutExamPromptZhuyin(`exam-ho-${item.id}-3`)).toBe(zy);
      }

      // High-risk MOE 2021 polyphone regression guards across examZhuyinMap
      expect(HELD_OUT_EXAM_PROMPT_ZHUYIN['ho-zh-rd-44']).toContain('ㄗˋ ㄖㄢˊ ㄉㄧˋ ㄌㄧˇ');
      expect(HELD_OUT_EXAM_PROMPT_ZHUYIN['ho-soc-05a']).toMatch(/ㄈㄤ ㄢˋ ㄉㄜˊ ㄆㄧㄠˋ.*ㄈㄤ ㄢˋ ㄉㄜˊ ㄆㄧㄠˋ/);
      expect(HELD_OUT_EXAM_PROMPT_ZHUYIN['ho-sci-23a']).toContain('ㄊㄧㄠˊ ˙ㄉㄜ ㄩㄝˋ ㄐㄧㄣˇ');
      expect(HELD_OUT_EXAM_PROMPT_ZHUYIN['ho-zh-la-39']).toContain('ㄏㄜˊ ㄕˋ');
      expect(HELD_OUT_EXAM_PROMPT_ZHUYIN['ho-zh-mi-58']).toContain('ㄗˋ ㄌㄧˇ ㄏㄤˊ ㄐㄧㄢ');
      expect(HELD_OUT_EXAM_PROMPT_ZHUYIN['ho-zh-rh-25']).toMatch(/ㄔㄨˋ ㄐㄩㄝˊ.*ㄨㄟˋ ㄐㄩㄝˊ/);
      expect(HELD_OUT_EXAM_PROMPT_ZHUYIN['ho-zh-sp-35']).toContain('ㄔㄥ ㄨㄟˊ ㄕㄣˊ ˙ㄇㄜ');
      expect(HELD_OUT_EXAM_PROMPT_ZHUYIN['ho-zh-mi-63']).toContain('ㄍㄥˋ ㄊㄧˋ ㄑㄩㄢˊ ㄨㄣˊ');
      expect(HELD_OUT_EXAM_PROMPT_ZHUYIN['ho-zh-la-15']).toContain('ㄔㄨㄢ ˙ㄓㄜ');
    });

    it('hides common G1–G3 non-polyphone chars in hard-only mode while ALWAYS keeping Zhuyin on polyphones and G4–G6 characters', () => {
      // Easy chars hidden in hard-only
      expect(COMMON_EASY_G1_G3_CHARS.has('天')).toBe(true);
      expect(shouldShowZhuyinForChar('天', 'hard-only')).toBe(false);
      expect(shouldShowZhuyinForChar('天', 'full')).toBe(true);
      expect(shouldShowZhuyinForChar('天', 'off')).toBe(false);

      // Polyphones MUST NEVER be hidden in hard-only mode
      for (const poly of ['長', '行', '重', '為', '得', '地', '數', '量', '樂', '說', '艘', '場', '從', '答', '假', '惡', '喝', '與']) {
        expect(COMMON_EASY_G1_G3_CHARS.has(poly), `Polyphone ${poly} must not be in easy set`).toBe(
          false,
        );
        expect(shouldShowZhuyinForChar(poly, 'hard-only')).toBe(true);
      }

      // RubySentence renders fewer <rt> tags in hard-only than full, and 0 in off or showZhuyin={false}
      const sampleText = '今天我們觀察大稻埕的歷史';
      const sampleZy = 'ㄐㄧㄣ ㄊㄧㄢ ㄨㄛˇ ˙ㄇㄣ ㄍㄨㄢ ㄔㄚˊ ㄉㄚˋ ㄉㄠˋ ㄔㄥˊ ˙ㄉㄜ ㄌㄧˋ ㄕˇ';

      const fullRender = render(
        <RubySentence text={sampleText} zhuyin={sampleZy} showZhuyin zhuyinMode="full" />,
      );
      const fullRtCount = fullRender.container.querySelectorAll('rt').length;
      expect(fullRtCount).toBe(countCjk(sampleText));
      cleanup();

      const hardRender = render(
        <RubySentence text={sampleText} zhuyin={sampleZy} showZhuyin zhuyinMode="hard-only" />,
      );
      const hardRtCount = hardRender.container.querySelectorAll('rt').length;
      expect(hardRtCount).toBeGreaterThan(0);
      expect(hardRtCount).toBeLessThan(fullRtCount);
      expect(hardRender.container.textContent).toContain('ㄔㄥˊ'); // 埕 keeps Zhuyin
      cleanup();

      const offRender = render(
        <RubySentence text={sampleText} zhuyin={sampleZy} showZhuyin={false} zhuyinMode="off" />,
      );
      expect(offRender.container.querySelectorAll('rt').length).toBe(0);
      cleanup();

      // Explicit showZhuyin={false} MUST override zhuyinMode="hard-only" / "full"
      const forcedOffRender = render(
        <RubySentence text={sampleText} zhuyin={sampleZy} showZhuyin={false} zhuyinMode="hard-only" />,
      );
      expect(forcedOffRender.container.querySelectorAll('rt').length).toBe(0);
    });

    it('sanitizes and merges zhuyinMode cleanly across repository.ts and stateMerge.ts', () => {
      const base = createInitialPlayerState('Chloe');
      const loaded = importPlayerStateJson(
        JSON.stringify({ ...base, zhuyinMode: 'hard-only', showZhuyin: true }),
      );
      expect(loaded.ok).toBe(true);
      if (loaded.ok) {
        expect(loaded.state.zhuyinMode).toBe('hard-only');
        expect(loaded.state.showZhuyin).toBe(true);
      }

      // Mismatched showZhuyin:false + zhuyinMode:'hard-only' normalizes to 'off'
      const mismatched = importPlayerStateJson(
        JSON.stringify({ ...base, zhuyinMode: 'hard-only', showZhuyin: false }),
      );
      expect(mismatched.ok).toBe(true);
      if (mismatched.ok) {
        expect(mismatched.state.showZhuyin).toBe(false);
        expect(mismatched.state.zhuyinMode).toBe('off');
      }

      const invalid = importPlayerStateJson(
        JSON.stringify({ ...base, zhuyinMode: 'bogus-mode' }),
      );
      expect(invalid.ok).toBe(true);
      if (invalid.ok) {
        expect(invalid.state.zhuyinMode).toBeUndefined();
      }

      const inheritedRes = mergePlayerStates(
        { ...base, showZhuyin: true, zhuyinMode: undefined },
        { ...base, showZhuyin: true, zhuyinMode: 'hard-only' },
      );
      expect(inheritedRes.merged.zhuyinMode).toBe('hard-only');
      expect(inheritedRes.merged.showZhuyin).toBe(true);

      // Merging local showZhuyin:false with incoming zhuyinMode:'hard-only' enforces invariant
      const offInvariantRes = mergePlayerStates(
        { ...base, showZhuyin: false, zhuyinMode: undefined },
        { ...base, showZhuyin: true, zhuyinMode: 'hard-only' },
      );
      expect(offInvariantRes.merged.showZhuyin).toBe(false);
      expect(offInvariantRes.merged.zhuyinMode).toBe('off');

      const localWinsRes = mergePlayerStates(
        { ...base, showZhuyin: true, zhuyinMode: 'full' },
        { ...base, showZhuyin: true, zhuyinMode: 'hard-only' },
      );
      expect(localWinsRes.merged.zhuyinMode).toBe('full');
    });

    it('validates all 4 Wave 3 G5–G6 long reading passages (350–500 CJK chars, 1:1 MOE Zhuyin) and renders 3-step weaning pill in ReadingRunView', () => {
      expect(WAVE3_CHINESE_READING_QUESTS).toHaveLength(2);
      expect(CHINESE_READING_QUESTS.length).toBe(22);

      for (const set of WAVE3_CHINESE_READING_QUESTS) {
        expect(set.tier).toBeGreaterThanOrEqual(4);
        for (const p of set.passages) {
          const totalCjk = p.sentences.reduce((sum, s) => sum + countCjk(s), 0);
          expect(totalCjk, `Passage ${p.id} length`).toBeGreaterThanOrEqual(350);
          expect(totalCjk, `Passage ${p.id} length`).toBeLessThanOrEqual(500);
          expect(p.sentencesZhuyin?.length).toBe(p.sentences.length);
          p.sentences.forEach((s, idx) => {
            const syls = (p.sentencesZhuyin?.[idx] ?? '').trim().split(/\s+/).filter(Boolean);
            expect(syls.length, `1:1 Zhuyin mismatch in ${p.id} sentence ${idx}`).toBe(countCjk(s));
          });
        }
      }

      // Factual Kaohsiung transit & MOE polyphone regression checks
      const timetablePassage = WAVE3_CHINESE_READING_QUESTS[0].passages[1];
      expect(timetablePassage.sentences.join('')).toContain('轉乘台鐵區間車直達科工館站');
      expect(WAVE3_CHINESE_READING_QUESTS[1].passages[1].sentencesZhuyin?.join(' ')).toContain(
        'ㄐㄧㄠ ㄓ ˙ㄓㄜ',
      );

      const onChangeMode = vi.fn();
      render(
        <ChildLangProvider value="en-bilingual">
          <ReadingRunView
            questSet={WAVE3_CHINESE_READING_QUESTS[1]}
            equippedCollectibleId="owl-sage"
            showZhuyin
            zhuyinMode="full"
            onToggleZhuyin={vi.fn()}
            onChangeZhuyinMode={onChangeMode}
            onExit={vi.fn()}
            onCompleteReading={vi.fn()}
            onGoToMarket={vi.fn()}
          />
        </ChildLangProvider>,
      );

      expect(screen.getByTestId('zhuyin-weaning-group')).toBeTruthy();
      const hardBtn = screen.getByTestId('zhuyin-mode-hard-only');
      fireEvent.click(hardBtn);
      expect(onChangeMode).toHaveBeenCalledWith('hard-only');
    });
  });

  describe('Pillar 3.4 — Spelling Bee Readiness Calibration (tileOnly cap <= 65%)', () => {
    it('caps tile-only standard practice readiness at 65% until blind typing or oral stage verifies, and merges monotonically', async () => {
      const oneBeeWords = ENGLISH_SPELLING_SETS.filter((s) => s.beeLevel === 'one-bee')
        .flatMap((s) => s.items.map((i) => i.word));
      expect(oneBeeWords.length).toBeGreaterThan(20);

      let state = createInitialPlayerState('Chloe');
      state = {
        ...state,
        spellingExamPlan: {
          title: '2027 School Bee',
          examDate: '2027-02-15',
          planStartDate: '2027-01-01',
          scopeMode: 'one-bee',
          builtInLevels: ['one-bee'],
          taperBufferDays: 3,
          studyDaysPerWeek: 5,
        },
      };

      // Verify ALL One Bee words ONLY via 'standard' tile-tap mode
      const tileOutcomes = oneBeeWords.map((word) => ({ word, firstTryCorrect: true }));
      const afterTile = applySpellingWordOutcomes(
        state,
        tileOutcomes,
        'standard',
        '2027-01-01T12:00:00.000Z',
        { todayKey: '2027-01-01', examDate: '2027-02-15' },
      ).state;

      const tileSnap = computeSpellingExamSnapshot(afterTile, '2027-01-01');
      expect(tileSnap).toBeTruthy();
      expect(tileSnap!.tileOnlyVerifiedCount).toBe(oneBeeWords.length);
      expect(tileSnap!.readinessPct).toBeLessThanOrEqual(65);
      expect(tileSnap!.readinessPct).toBeGreaterThanOrEqual(60);

      // Banner shows tile-only blind-check badge
      render(
        <ChildLangProvider value="en-bilingual">
          <SpellingExamBanner
            player={afterTile}
            onStartDailyPrep={vi.fn()}
            onOpenPronouncer={vi.fn()}
          />
        </ChildLangProvider>,
      );
      expect(await screen.findByTestId('home-spelling-tile-only-badge')).toBeTruthy();
      cleanup();

      // Blind typing ('daily-prep') upgrades words out of tileOnly -> reaches 100%
      const afterBlind = applySpellingWordOutcomes(
        afterTile,
        tileOutcomes,
        'daily-prep',
        '2027-01-01T13:00:00.000Z',
        { todayKey: '2027-01-01', examDate: '2027-02-15' },
      ).state;
      const blindSnap = computeSpellingExamSnapshot(afterBlind, '2027-01-01');
      expect(blindSnap!.tileOnlyVerifiedCount).toBe(0);
      expect(blindSnap!.readinessPct).toBe(100);

      // Monotonic stateMerge: once either device clears tileOnly, merged state stays blind-verified
      const mergedRes = mergePlayerStates(afterTile, afterBlind);
      const firstKey = oneBeeWords[0].toLowerCase();
      expect(mergedRes.merged.spellingVerifiedWords?.[firstKey]?.tileOnly).toBeUndefined();

      // Sanitizer preserves tileOnly: true cleanly
      const sanitizedRes = importPlayerStateJson(JSON.stringify(afterTile));
      expect(sanitizedRes.ok).toBe(true);
      if (sanitizedRes.ok) {
        expect(sanitizedRes.state.spellingVerifiedWords?.[firstKey]?.tileOnly).toBe(true);
      }
    });
  });
});
