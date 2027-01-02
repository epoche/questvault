import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { createInitialPlayerState } from '../src/core/economy';
import { HELD_OUT_CHINESE_EXAM_BANK } from '../src/core/exam/heldOutBanks/chineseExamBank';
import { HELD_OUT_ENGLISH_EXAM_BANK } from '../src/core/exam/heldOutBanks/englishExamBank';
import { HELD_OUT_SCIENCE_EXAM_BANK } from '../src/core/exam/heldOutBanks/exploreScienceExamBank';
import { HELD_OUT_SOCIAL_EXAM_BANK } from '../src/core/exam/heldOutBanks/exploreSocialExamBank';
import {
  applyParentOralGrades,
  settlePreExamReviewPaper,
  settleWeeklyOfficialExam,
} from '../src/core/exam/weeklyExamLedger';
import {
  autoMatchQuestVaultPair,
  instantiateExternalTemplate,
  TAIWAN_EXTERNAL_COURSE_TEMPLATES,
} from '../src/core/externalCourseTemplates';
import { classifyWordMastery, recordWordOutcome } from '../src/core/mastery';
import { buildMistakeClinicSession } from '../src/core/mixedWarmupEngine';
import { getClassicPackZhAlias } from '../src/core/packSearchAliases';
import { COLLECTIBLES, MYSTERY_PACKS } from '../src/core/packs';
import { estimatePlacementTier, stepAdaptiveTier } from '../src/core/placementScoring';
import { buildTestOutQuiz, listAllSchedulableQuests } from '../src/core/scheduleGenerator';
import type { ExamQuestion } from '../src/core/exam/examTypes';
import type { DifficultyTier } from '../src/core/types';
import { BUILTIN_CHAPTER_SERIES } from '../src/subjects/chinese/chapterStories';
import { BUILTIN_CHINESE_RHETORIC_SETS } from '../src/subjects/chinese/chineseRhetoricSets';
import { evaluateChineseWriting } from '../src/subjects/chinese/chineseWritingChecks';
import { BUILTIN_LOOK_ALIKE_SETS } from '../src/subjects/chinese/lookAlikeSets';
import { BUILTIN_MEASURE_IDIOM_SETS } from '../src/subjects/chinese/measureIdiomSets';
import { BUILTIN_RADICAL_FAMILIES } from '../src/subjects/chinese/radicalFamilies';
import { CHINESE_READING_QUESTS } from '../src/subjects/chinese/readingQuests';
import { BUILTIN_SENTENCE_PATTERN_SETS } from '../src/subjects/chinese/sentencePatternSets';
import { BUILTIN_SHORT_ESSAY_PROMPTS } from '../src/subjects/chinese/shortEssayPrompts';
import { BUILTIN_TYPO_PUNCTUATION_SETS } from '../src/subjects/chinese/typoPunctuationSets';
import { BUILTIN_CHINESE_SETS } from '../src/subjects/chinese/wordSets';
import { BUILTIN_ENGLISH_CHAPTER_SERIES } from '../src/subjects/english/englishChapterStories';
import { BUILTIN_FIGURATIVE_SETS } from '../src/subjects/english/figurativeSets';
import { ENGLISH_GRAMMAR_SETS } from '../src/subjects/english/grammarSets';
import { ENGLISH_READING_QUESTS } from '../src/subjects/english/readingQuests';
import { SPELLING_ORIGIN_GUIDES } from '../src/subjects/english/spellingOrigins';
import {
  ENGLISH_SPELLING_SETS,
  getAllSpellingItems,
  getSpellingItemLookup,
} from '../src/subjects/english/spellingSets';
import {
  buildVocabularyRoundQuestions,
  CUSTOM_SPELLING_WORD_RE,
  normalizeCustomSpellingWord,
  parseCustomSpellingList,
} from '../src/subjects/english/spellingTypes';
import {
  getSpellingZhMeaning,
  SPELLING_ZH_MEANINGS,
} from '../src/subjects/english/spellingZhMeanings';
import { BUILTIN_WORD_SETS } from '../src/subjects/english/wordSets';
import { evaluateWritingSubmission } from '../src/subjects/english/writingChecks';
import { SCIENCE_EXPLORE_UNITS } from '../src/subjects/explore/scienceUnits';
import { SOCIAL_EXPLORE_UNITS } from '../src/subjects/explore/socialUnits';
import { buildLogicReasoningSession } from '../src/subjects/logic/logicReasoningEngine';
import {
  LOGIC_REASONING_MODULES,
  type LogicReasoningModuleId,
  SPATIAL_MODULES,
  type SpatialModuleId,
} from '../src/subjects/logic/logicTypes';
import { buildSpatialSession } from '../src/subjects/logic/spatialEngine';
import { BAR_MODEL_UNITS, buildBarModelSession } from '../src/subjects/math/barModelEngine';
import {
  buildClockMeasureSession,
  CLOCK_MEASURE_UNITS,
  formatZhDuration,
  makeSeededRng,
} from '../src/subjects/math/clockMeasureEngine';
import { buildMathCoachPlan } from '../src/subjects/math/mathCoach';
import {
  hydrateDynamicMathSet,
  validateMathItemInvariants,
} from '../src/subjects/math/mathGenerator';
import { getMathZhTerm } from '../src/subjects/math/mathZhTerms';
import { BUILTIN_MATH_SETS, getAllMathSkills } from '../src/subjects/math/questSets';
import { ExploreScienceSvg } from '../src/ui/artwork/ExploreScienceSvg';
import { ExploreSocialSvg } from '../src/ui/artwork/ExploreSocialSvg';
import { MathVisual } from '../src/ui/artwork/MathVisual';

const SRC_ROOT = path.resolve(process.cwd(), 'src');

function collectSourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectSourceFiles(full));
    } else if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

const CJK_CHAR_RE = /[\u4E00-\u9FFF]/g;
const VALID_ZHUYIN_TOKEN_RE = /^(?:˙)?[ㄅ-ㄩ]+(?:[ˊˇˋ])?$/;

function extractCjkChars(text: string): string[] {
  return text.match(CJK_CHAR_RE) ?? [];
}

function checkZhuyinAlignment(
  label: string,
  zhText: string,
  zhuyinText: string,
  errors: string[],
) {
  const chars = extractCjkChars(zhText);
  const tokens = zhuyinText.trim().split(/\s+/).filter(Boolean);
  if (chars.length !== tokens.length) {
    errors.push(
      `[Zhuyin 1:1] ${label}: CJK=${chars.length} vs Zhuyin=${tokens.length} ("${zhText.slice(0, 40)}")`,
    );
    return;
  }
  for (let i = 0; i < tokens.length; i += 1) {
    if (!VALID_ZHUYIN_TOKEN_RE.test(tokens[i])) {
      errors.push(`[Zhuyin format] ${label}[${i}] ("${chars[i]}"): invalid token "${tokens[i]}"`);
    }
  }
  // Guard against common PRC / pre-1999 / outdated MOE misreadings (aligned with MOE 簡編本 2021)
  const pairs: readonly { word: string; badZhuyin: string }[] = [
    { word: '下載', badZhuyin: 'ㄒㄧㄚˋ ㄗㄞˋ' },
    { word: '塑膠', badZhuyin: 'ㄙㄨㄛˋ ㄐㄧㄠ' },
    { word: '分泌', badZhuyin: 'ㄈㄣ ㄅㄧˋ' },
    { word: '悄悄', badZhuyin: 'ㄑㄧㄠ ㄑㄧㄠ' },
    { word: '法國', badZhuyin: 'ㄈㄚˋ ㄍㄨㄛˊ' },
    { word: '法文', badZhuyin: 'ㄈㄚˋ ㄨㄣˊ' },
    { word: '法鬥', badZhuyin: 'ㄈㄚˋ ㄉㄡˋ' },
    { word: '熱鬧', badZhuyin: 'ㄖㄜˋ ㄋㄠˋ' },
    { word: '東亞', badZhuyin: 'ㄉㄨㄥ ㄧㄚˇ' },
    { word: '東南亞', badZhuyin: 'ㄉㄨㄥ ㄋㄢˊ ㄧㄚˇ' },
    { word: '亞利桑那', badZhuyin: 'ㄧㄚˇ ㄌㄧˋ ㄙㄤ ㄋㄚˋ' },
    { word: '阿卡迪亞', badZhuyin: 'ㄚ ㄎㄚˇ ㄉㄧˊ ㄧㄚˇ' },
    { word: '角色', badZhuyin: 'ㄐㄧㄠˇ ㄙㄜˋ' },
    { word: '參與', badZhuyin: 'ㄘㄢ ㄩˇ' },
    { word: '公轉', badZhuyin: 'ㄍㄨㄥ ㄓㄨㄢˇ' },
    { word: '擁有', badZhuyin: 'ㄩㄥ ㄧㄡˇ' },
    { word: '發酵', badZhuyin: 'ㄈㄚ ㄐㄧㄠˋ' },
    { word: '酵母', badZhuyin: 'ㄐㄧㄠˋ ㄇㄨˇ' },
    { word: '檜木', badZhuyin: 'ㄎㄨㄞˋ ㄇㄨˋ' },
    { word: '紅檜', badZhuyin: 'ㄏㄨㄥˊ ㄎㄨㄞˋ' },
    { word: '高麗菜', badZhuyin: 'ㄍㄠ ㄌㄧˋ ㄘㄞˋ' },
    { word: '馴鹿', badZhuyin: 'ㄒㄩㄣˋ ㄌㄨˋ' },
    { word: '間歇', badZhuyin: 'ㄐㄧㄢ ㄒㄧㄝ' },
    { word: '友誼', badZhuyin: 'ㄧㄡˇ ㄧˋ' },
    { word: '玫瑰', badZhuyin: 'ㄇㄟˊ ㄍㄨㄟˋ' },
    { word: '說服', badZhuyin: 'ㄕㄨㄟˋ ㄈㄨˊ' },
    { word: '傍晚', badZhuyin: 'ㄅㄤˋ ㄨㄢˇ' },
    { word: '壓軸', badZhuyin: 'ㄧㄚ ㄓㄡˋ' },
    { word: '刻畫', badZhuyin: 'ㄎㄜˋ ㄏㄨㄚˋ' },
    { word: '播種', badZhuyin: 'ㄅㄛ ㄓㄨㄥˋ' },
    { word: '自轉', badZhuyin: 'ㄗˋ ㄓㄨㄢˇ' },
    { word: '馬偕', badZhuyin: 'ㄇㄚˇ ㄒㄧㄝ' },
    { word: '暈船', badZhuyin: 'ㄩㄣ ㄔㄨㄢˊ' },
    { word: '花會結果', badZhuyin: 'ㄏㄨㄚ ㄏㄨㄟˋ ㄐㄧㄝˊ ㄍㄨㄛˇ' },
  ];
  const paddedZhuyin = ` ${zhuyinText.trim()} `;
  for (const { word, badZhuyin } of pairs) {
    if (zhText.includes(word) && paddedZhuyin.includes(` ${badZhuyin} `)) {
      errors.push(`[MOE Zhuyin] ${label}: "${word}" must not use "${badZhuyin}"`);
    }
  }
  // Exact character-aligned check for 「種植」 (verb ㄓㄨㄥˋ ㄓˊ) without matching 「一種植物」 (classifier 種 ㄓㄨㄥˇ + 植物 ㄓˊ ㄨˋ)
  for (let i = 0; i + 1 < chars.length; i += 1) {
    if (chars[i] === '種' && chars[i + 1] === '植' && chars[i + 2] !== '物') {
      if (tokens[i] === 'ㄓㄨㄥˇ' && tokens[i + 1] === 'ㄓˊ') {
        errors.push(`[MOE Zhuyin] ${label}: "種植" must not use "ㄓㄨㄥˇ ㄓˊ"`);
      }
    }
  }
  // Guard against sandhi ㄅㄨˊ instead of base tone ㄅㄨˋ for 不, plus 攜/暫/凸/酵/辱/艘 PRC readings
  for (let i = 0; i < chars.length; i += 1) {
    if (chars[i] === '不' && tokens[i] === 'ㄅㄨˊ') {
      errors.push(`[MOE Zhuyin] ${label}: 「不」should use base tone ㄅㄨˋ (found ㄅㄨˊ)`);
    }
    if (chars[i] === '攜' && tokens[i] === 'ㄒㄧㄝˊ') {
      errors.push(`[MOE Zhuyin] ${label}: 「攜」must be ㄒㄧ (found ㄒㄧㄝˊ)`);
    }
    if (chars[i] === '暫' && tokens[i] === 'ㄗㄢˋ') {
      errors.push(`[MOE Zhuyin] ${label}: 「暫」must be ㄓㄢˋ (found ㄗㄢˋ)`);
    }
    if (chars[i] === '雌' && tokens[i] === 'ㄘˊ') {
      errors.push(`[MOE Zhuyin] ${label}: 「雌」must be ㄘ (found ㄘˊ)`);
    }
    if (chars[i] === '凸' && tokens[i] === 'ㄊㄨ') {
      errors.push(`[MOE Zhuyin] ${label}: 「凸」must be ㄊㄨˊ (found ㄊㄨ)`);
    }
    if (chars[i] === '酵' && tokens[i] === 'ㄐㄧㄠˋ') {
      errors.push(`[MOE Zhuyin] ${label}: 「酵」must be ㄒㄧㄠˋ (found ㄐㄧㄠˋ)`);
    }
    if (chars[i] === '辱' && tokens[i] === 'ㄖㄨˇ') {
      errors.push(`[MOE Zhuyin] ${label}: 「辱」must be ㄖㄨˋ (found ㄖㄨˇ)`);
    }
    if (chars[i] === '艘' && tokens[i] === 'ㄙㄠ') {
      errors.push(`[MOE Zhuyin] ${label}: 「艘」must be ㄙㄡ (found ㄙㄠ)`);
    }
  }
}

describe('Content Quality Guard (Permanent Audit Protection)', () => {
  it('enforces zero Simplified Chinese & zero banned Mainland/inappropriate terms across src/', () => {
    // Strictly Simplified-only characters (never standard Taiwan Traditional)
    const SIMPLIFIED_ONLY_RE =
      /[这们个国学说对时会来发动过进还从现实经开关点体机电车书听写读语词题错练习复视频网络优联欢爱猫龙鱼鸟树]/;

    // Banned Mainland / internet / inappropriate / non-Taiwan terms in UI & content
    const BANNED_TERMS: readonly { term: string; re: RegExp }[] = [
      { term: '單詞', re: /單詞/ },
      { term: '摸底', re: /摸底/ },
      { term: '清倉', re: /清倉/ },
      { term: '網絡', re: /網絡/ },
      { term: '小夥伴', re: /小夥伴/ },
      { term: '學霸', re: /學霸/ },
      { term: '打卡', re: /打卡/ },
      { term: '重刷', re: /重刷/ },
      { term: '校驗', re: /校驗/ },
      { term: '燒腦', re: /燒腦/ },
      { term: '萌寵', re: /萌寵/ },
      { term: '大灰狼', re: /大灰狼/ },
      { term: '作業本', re: /作業本/ },
      { term: '叫床', re: /叫床/ },
      { term: '高鐵去花東', re: /高鐵去花東/ },
      { term: '少女的酥胸', re: /少女的酥胸/ },
      { term: '全制霸', re: /全制霸/ },
      { term: '市級', re: /市級/ },
      { term: '一次性', re: /一次性/ },
      { term: '刷新最高', re: /刷新最高/ },
      { term: '恢復排課', re: /恢復排課/ },
      { term: '高頻錯', re: /高頻錯/ },
      { term: '高頻易錯', re: /高頻易錯/ },
      { term: '高頻混淆', re: /高頻混淆/ },
      { term: '通關', re: /通關(?!密語)/ },
      { term: '話劇', re: /話劇/ },
      { term: '幼稚園', re: /幼稚園/ },
      { term: '刮風下雨', re: /刮風下雨/ },
      { term: '陽臺', re: /陽臺/ },
      { term: '優化', re: /優化/ },
      { term: '聯繫', re: /聯繫/ },
      { term: '當前', re: /當前/ },
      { term: '烘培', re: /烘培/ },
      { term: '高亮處', re: /高亮處/ },
      { term: '麵團', re: /麵團/ },
      { term: '潮濕', re: /潮濕/ },
      { term: '濕潤', re: /濕潤/ },
      { term: '花崗岩', re: /花崗岩/ },
      { term: '象形統計圖', re: /象形統計圖/ },
      { term: '平面直角座標', re: /平面直角座標/ },
      { term: '走之底', re: /走之底/ },
      { term: '提土旁', re: /提土旁/ },
      { term: '進一法', re: /進一法/ },
      { term: '去尾法', re: /去尾法/ },
    ];

    const violations: string[] = [];
    for (const file of collectSourceFiles(SRC_ROOT)) {
      const rel = path.relative(process.cwd(), file);
      const lines = fs.readFileSync(file, 'utf8').split('\n');
      lines.forEach((rawLine, idx) => {
        const line = rawLine.trim();
        // Skip pure comments (code-level developer notes)
        if (line.startsWith('//') || line.startsWith('*') || line.startsWith('/*')) return;
        // Allowlist: audio.ts explicitly filters out Simplified/Cantonese TTS voice names
        if (rel === 'src/core/audio.ts' && (line.includes('粤语') || line.includes('粵語'))) return;

        if (SIMPLIFIED_ONLY_RE.test(line)) {
          violations.push(`${rel}:${idx + 1} Simplified char: ${line.slice(0, 80)}`);
        }
        for (const { term, re } of BANNED_TERMS) {
          if (re.test(line)) {
            violations.push(`${rel}:${idx + 1} Banned term "${term}": ${line.slice(0, 80)}`);
          }
        }
      });
    }

    expect(violations, violations.slice(0, 20).join('\n')).toEqual([]);
  });

  it('enforces 100% 1:1 CJK-to-Zhuyin alignment and Taiwan MOE pronunciation across all Chinese, Explore & Storybook catalogs', () => {
    const errors: string[] = [];

    for (const set of BUILTIN_CHINESE_SETS) {
      for (const w of set.words) {
        checkZhuyinAlignment(`zh-word:${set.id}:${w.word}`, w.word, w.zhuyin, errors);
      }
    }

    for (const q of CHINESE_READING_QUESTS) {
      for (const p of q.passages) {
        if (p.titleZhuyin) {
          checkZhuyinAlignment(`zh-read:${q.id}:${p.id}:title`, p.title, p.titleZhuyin, errors);
        }
        if (p.sentencesZhuyin) {
          expect(p.sentences.length).toBe(p.sentencesZhuyin.length);
          p.sentences.forEach((s, i) =>
            checkZhuyinAlignment(`zh-read:${q.id}:${p.id}:s${i}`, s, p.sentencesZhuyin![i], errors),
          );
        }
      }
    }

    for (const series of BUILTIN_CHAPTER_SERIES) {
      for (const ep of series.episodes) {
        checkZhuyinAlignment(`zh-ch:${ep.id}:title`, ep.title, ep.titleZhuyin, errors);
        expect(ep.sentences.length).toBe(ep.sentencesZhuyin.length);
        ep.sentences.forEach((s, i) =>
          checkZhuyinAlignment(`zh-ch:${ep.id}:s${i}`, s, ep.sentencesZhuyin[i], errors),
        );
      }
    }

    for (const set of BUILTIN_LOOK_ALIKE_SETS) {
      for (const item of set.questions) {
        checkZhuyinAlignment(
          `zh-la:${set.id}:${item.targetChar}`,
          item.targetChar,
          item.targetZhuyin,
          errors,
        );
      }
    }

    for (const set of BUILTIN_MEASURE_IDIOM_SETS) {
      for (const q of set.questions) {
        checkZhuyinAlignment(`zh-mi:${set.id}:${q.id}:ans`, q.targetAnswer, q.targetZhuyin, errors);
        q.choices.forEach((ch, idx) => {
          const zy = q.choiceZhuyins?.[idx];
          if (zy) checkZhuyinAlignment(`zh-mi:${set.id}:${q.id}:c${idx}`, ch, zy, errors);
        });
      }
    }

    for (const fam of BUILTIN_RADICAL_FAMILIES) {
      for (const item of fam.items) {
        checkZhuyinAlignment(`zh-rad:${fam.id}:${item.char}`, item.char, item.zhuyin, errors);
      }
    }

    for (const set of BUILTIN_SENTENCE_PATTERN_SETS) {
      for (const item of set.items) {
        checkZhuyinAlignment(
          `zh-sp:${set.id}:${item.id}:fill`,
          item.fillPrompt,
          item.fillPromptZhuyin,
          errors,
        );
        checkZhuyinAlignment(
          `zh-sp:${set.id}:${item.id}:reorder`,
          item.reorderTarget,
          item.reorderTargetZhuyin,
          errors,
        );
      }
    }

    for (const set of BUILTIN_TYPO_PUNCTUATION_SETS) {
      for (const item of set.items) {
        checkZhuyinAlignment(
          `zh-tp:${set.id}:${item.id}:corrected`,
          item.correctedSentence,
          item.sentenceZhuyin,
          errors,
        );
        checkZhuyinAlignment(
          `zh-tp:${set.id}:${item.id}:focus`,
          item.focusWord,
          item.focusZhuyin,
          errors,
        );
      }
    }

    for (const set of BUILTIN_CHINESE_RHETORIC_SETS) {
      for (const guide of set.guides) {
        checkZhuyinAlignment(
          `zh-rh:${set.id}:guide:${guide.name}`,
          guide.name,
          guide.zhuyin,
          errors,
        );
      }
    }

    for (const prompt of BUILTIN_SHORT_ESSAY_PROMPTS) {
      for (const v of prompt.vocabBank) {
        checkZhuyinAlignment(
          `zh-essay:${prompt.id}:vocab:${v.word}`,
          v.word,
          v.zhuyin,
          errors,
        );
      }
    }

    for (const unit of [...SCIENCE_EXPLORE_UNITS, ...SOCIAL_EXPLORE_UNITS]) {
      checkZhuyinAlignment(`explore:${unit.id}:title`, unit.title, unit.titleZhuyin, errors);
      unit.cards.forEach((c, i) => {
        checkZhuyinAlignment(`explore:${unit.id}:card${i}:title`, c.title, c.titleZhuyin, errors);
        checkZhuyinAlignment(`explore:${unit.id}:card${i}:kp`, c.keyPoint, c.keyPointZhuyin, errors);
      });
      unit.questions.forEach((q) => {
        checkZhuyinAlignment(`explore:${unit.id}:${q.id}`, q.prompt, q.promptZhuyin, errors);
      });
    }

    const storybookCards = COLLECTIBLES.filter((c) => c.artStyle === 'storybook');
    expect(storybookCards).toHaveLength(96);
    for (const card of storybookCards) {
      expect(card.lore, `${card.id} missing lore`).toBeDefined();
      if (card.lore) {
        checkZhuyinAlignment(`sb:${card.id}:name`, card.lore.zhName, card.lore.zhNameZhuyin, errors);
        checkZhuyinAlignment(`sb:${card.id}:zh`, card.lore.zh, card.lore.zhZhuyin, errors);
      }
    }

    expect(errors, errors.slice(0, 20).join('\n')).toEqual([]);
  });

  it('guarantees zero blank-masking spoilers, unique target words, and unique English set titles', () => {
    const errors: string[] = [];

    // Chinese 560 words
    const zhSeen = new Set<string>();
    for (const set of BUILTIN_CHINESE_SETS) {
      for (const w of set.words) {
        if (zhSeen.has(w.word)) errors.push(`Duplicate ZH word: ${w.word}`);
        zhSeen.add(w.word);
        if (!w.contextSentence.includes('___') || w.contextSentence.includes(w.word)) {
          errors.push(`ZH context spoiler/missing blank: ${set.id}:${w.word}`);
        }
        if (w.sprintSentence && (!w.sprintSentence.includes('___') || w.sprintSentence.includes(w.word))) {
          errors.push(`ZH sprint spoiler/missing blank: ${set.id}:${w.word}`);
        }
        if (w.upgradePlainSpan?.includes(w.word)) {
          errors.push(`ZH upgradePlainSpan leaks ${w.word}`);
        }
        if (w.word.length >= 2 && w.plainBridge.includes(w.word)) {
          errors.push(`ZH plainBridge leaks ${w.word}: "${w.plainBridge}"`);
        }
      }
    }
    expect(zhSeen.size).toBe(620);

    // English 560 words & unique 112 set titles
    const enSeen = new Set<string>();
    const enTitles = new Set<string>();
    for (const set of BUILTIN_WORD_SETS) {
      const titleKey = set.title.trim().toLowerCase();
      if (enTitles.has(titleKey)) errors.push(`Duplicate EN set title: "${set.title}"`);
      enTitles.add(titleKey);
      for (const w of set.words) {
        const key = w.word.toLowerCase();
        if (enSeen.has(key)) errors.push(`Duplicate EN word: ${w.word}`);
        enSeen.add(key);
        const wordBoundaryRe = new RegExp(`\\b${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
        if (!w.contextSentence.includes('___') || wordBoundaryRe.test(w.contextSentence)) {
          errors.push(`EN context spoiler/missing blank: ${set.id}:${w.word}`);
        }
        if (
          w.sprintSentence &&
          (!w.sprintSentence.includes('___') || wordBoundaryRe.test(w.sprintSentence))
        ) {
          errors.push(`EN sprint spoiler/missing blank: ${set.id}:${w.word}`);
        }
      }
    }
    expect(enSeen.size).toBe(560);
    expect(enTitles.size).toBe(112);

    // Spelling Bee 475 words + Taiwan ZH meanings
    const spSeen = new Set<string>();
    for (const set of ENGLISH_SPELLING_SETS) {
      for (const item of set.items) {
        const key = item.word.toLowerCase();
        if (spSeen.has(key)) errors.push(`Duplicate Spelling word: ${item.word}`);
        spSeen.add(key);
        const wordBoundaryRe = new RegExp(`\\b${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
        if (!item.contextSentence.includes('___') || wordBoundaryRe.test(item.contextSentence)) {
          errors.push(`Spelling context spoiler/missing blank: ${set.id}:${item.word}`);
        }
        const zh = getSpellingZhMeaning(item.word);
        if (!zh || zh.trim().length === 0) {
          errors.push(`Missing Spelling ZH meaning: ${item.word}`);
        }
      }
    }
    expect(spSeen.size).toBe(475);

    expect(errors, errors.slice(0, 20).join('\n')).toEqual([]);
  });

  it('validates unique choices and valid correctIndex across all static MCQs', () => {
    const errors: string[] = [];

    const checkMcq = (
      label: string,
      choices: readonly string[],
      correctIndex: number,
      caseSensitive = false,
    ) => {
      if (choices.length < 2) errors.push(`${label}: fewer than 2 choices`);
      if (correctIndex < 0 || correctIndex >= choices.length) {
        errors.push(`${label}: invalid correctIndex ${correctIndex}`);
      }
      const norm = choices.map((c) => (caseSensitive ? c.trim() : c.trim().toLowerCase()));
      if (new Set(norm).size !== norm.length) {
        errors.push(`${label}: duplicate choices [${choices.join(' | ')}]`);
      }
    };

    for (const r of CHINESE_READING_QUESTS) {
      for (const p of r.passages) {
        p.questions.forEach((q) => checkMcq(`zh-read:${r.id}:${p.id}:${q.id}`, q.choices, q.correctIndex));
      }
    }
    for (const s of BUILTIN_CHAPTER_SERIES) {
      for (const ep of s.episodes) {
        ep.questions.forEach((q) => checkMcq(`zh-ch:${ep.id}:${q.id}`, q.choices, q.correctIndex));
      }
    }
    for (const set of BUILTIN_MEASURE_IDIOM_SETS) {
      set.questions.forEach((q) => checkMcq(`zh-mi:${set.id}:${q.id}`, q.choices, q.correctIndex));
    }
    for (const set of BUILTIN_SENTENCE_PATTERN_SETS) {
      set.items.forEach((it) => {
        const idx = it.fillChoices.indexOf(it.fillAnswer);
        checkMcq(`zh-sp:${set.id}:${it.id}`, it.fillChoices, idx);
        if (it.reorderChunks.join('') !== it.reorderTarget) {
          errors.push(`zh-sp:${set.id}:${it.id}: reorderChunks join mismatch`);
        }
      });
    }
    for (const r of ENGLISH_READING_QUESTS) {
      for (const p of r.passages) {
        p.questions.forEach((q) => checkMcq(`en-read:${r.id}:${p.id}:${q.id}`, q.choices, q.correctIndex));
      }
    }
    for (const s of BUILTIN_ENGLISH_CHAPTER_SERIES) {
      for (const ep of s.episodes) {
        ep.questions.forEach((q) => checkMcq(`en-ch:${ep.id}:${q.id}`, q.choices, q.correctIndex));
      }
    }
    for (const set of ENGLISH_GRAMMAR_SETS) {
      // Grammar punctuation/capitalization questions legitimately test case differences
      set.questions.forEach((q) =>
        checkMcq(`en-gram:${set.id}:${q.id}`, q.choices, q.correctIndex, true),
      );
    }
    for (const set of BUILTIN_FIGURATIVE_SETS) {
      set.questions.forEach((q) => checkMcq(`en-fig:${set.id}:${q.id}`, q.choices, q.correctIndex));
    }
    for (const unit of [...SCIENCE_EXPLORE_UNITS, ...SOCIAL_EXPLORE_UNITS]) {
      unit.questions.forEach((q) => checkMcq(`explore:${unit.id}:${q.id}`, q.choices, q.correctIndex));
    }

    expect(errors, errors.slice(0, 20).join('\n')).toEqual([]);
  });

  it('guarantees 200 unique Math skillLabels and passes multi-seed Fuzz across Math, ClockMeasure, BarModel & Logic', () => {
    // 50 sets × 4 skills = 200 skills with zero Map key collisions
    expect(getAllMathSkills().size).toBe(BUILTIN_MATH_SETS.length * 4);

    const errors: string[] = [];
    for (const set of BUILTIN_MATH_SETS) {
      for (let seed = 1; seed <= 8; seed += 1) {
        const hydrated = hydrateDynamicMathSet(set, makeSeededRng(seed * 997 + set.id.length));
        for (const item of hydrated.items) {
          const errs = validateMathItemInvariants(item);
          if (errs.length > 0) errors.push(`math:${set.id}:${item.id}:s${seed}: ${errs.join('; ')}`);
        }
      }
    }

    for (const unit of CLOCK_MEASURE_UNITS) {
      for (let seed = 1; seed <= 6; seed += 1) {
        const qs = buildClockMeasureSession(unit.id, 6, seed * 131);
        for (const q of qs) {
          if (q.inputKind === 'mcq') {
            if (!q.choices.includes(q.correctChoice)) {
              errors.push(`clock:${unit.id}:${q.id}: correctChoice missing`);
            }
            if (new Set(q.choices).size !== q.choices.length) {
              errors.push(`clock:${unit.id}:${q.id}: duplicate choices`);
            }
          } else {
            if (
              q.targetHour === undefined ||
              q.targetHour < 1 ||
              q.targetHour > 12 ||
              q.targetMinute === undefined ||
              q.targetMinute < 0 ||
              q.targetMinute > 59
            ) {
              errors.push(`clock:${unit.id}:${q.id}: invalid set-clock target`);
            }
          }
        }
      }
    }

    for (const unit of BAR_MODEL_UNITS) {
      for (let seed = 1; seed <= 6; seed += 1) {
        const qs = buildBarModelSession(unit.id, 4, makeSeededRng(seed * 257));
        for (const q of qs) {
          if (!q.choices.includes(q.correctChoice)) {
            errors.push(`bar:${unit.id}:${q.id}: answer missing`);
          }
          if (new Set(q.choices).size !== q.choices.length) {
            errors.push(`bar:${unit.id}:${q.id}: duplicate choices`);
          }
        }
      }
    }

    for (const mod of SPATIAL_MODULES) {
      const qs = buildSpatialSession(mod.id as SpatialModuleId, 2026, 5);
      expect(qs).toHaveLength(5);
      for (const q of qs) {
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(q.choices.length);
      }
    }

    for (const mod of LOGIC_REASONING_MODULES) {
      const qs = buildLogicReasoningSession(mod.id as LogicReasoningModuleId, 2026, 5);
      expect(qs).toHaveLength(5);
      for (const q of qs) {
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(q.choices.length);
      }
    }

    expect(errors, errors.slice(0, 20).join('\n')).toEqual([]);
  });

  it('locks P0 regression fixes (MathVisual decimal number line & 12-col area-grid, ExploreScienceSvg moon orbit, writingChecks, OneStudy+ templates)', () => {
    // 1a. MathVisual decimal number-line with span < 1: value=3.67 on [3.6, 3.7] must plot to the RIGHT of midpoint (x > 160)
    const numLineSvg = renderToStaticMarkup(
      React.createElement(MathVisual, {
        spec: {
          kind: 'number-line-round',
          low: 3.6,
          mid: 3.65,
          high: 3.7,
          value: 3.67,
          showMid: true,
        },
      }),
    );
    const markerMatch = numLineSvg.match(/<circle[^>]*cx="([\d.]+)"[^>]*cy="46"/);
    expect(markerMatch).toBeTruthy();
    const markerX = Number(markerMatch![1]);
    // frac = 0.7 -> 36 + 0.7 * 248 = 209.6 (buggy Math.max(1, 0.1) would give 53.36!)
    expect(markerX).toBeGreaterThan(200);
    expect(markerX).toBeLessThan(284);

    // 1b. MathVisual area-grid must render exact 12 x 6 = 72 unit squares (no silent 9-col truncation)
    const areaGridSvg = renderToStaticMarkup(
      React.createElement(MathVisual, {
        spec: {
          kind: 'area-grid',
          width: 12,
          height: 6,
          unit: 'ft',
        },
      }),
    );
    expect(areaGridSvg.match(/<rect\b/g)?.length).toBe(72);

    // 2. ExploreScienceSvg moon orbit: both top & bottom moons have dark left arc (sweep-flag 0) facing away from Sun on right
    const moonSvg = renderToStaticMarkup(
      React.createElement(ExploreScienceSvg, {
        spec: { kind: 'moon-phase', phase: 'orbit-overview', caption: '月球公轉位置' },
        revealed: false,
      }),
    );
    expect(moonSvg).toContain('M 154 24 A 10 10 0 0 0 154 44 Z');
    expect(moonSvg).toContain('M 154 148 A 10 10 0 0 0 154 168 Z');
    expect(moonSvg).not.toContain('M 154 148 A 10 10 0 0 1 154 168 Z');

    // 3. writingChecks: accepts irregular verbs, doubled consonants, and valid 5-consonant words
    const r1 = evaluateWritingSubmission(
      'She unwrapped the sparkling gift carefully before dinner.',
      ['unwrap'],
    );
    expect(r1.allPassed).toBe(true);
    const r2 = evaluateWritingSubmission(
      'The young author wrote a fascinating adventure about strengths.',
      ['write'],
    );
    expect(r2.allPassed).toBe(true);
    const r3 = evaluateWritingSubmission(
      'We added a cheerful postscript at the bottom of the twelfths card.',
      ['cheerful'],
    );
    expect(r3.allPassed).toBe(true);

    // 4. formatZhDuration natural Taiwanese phrasing
    expect(formatZhDuration(45)).toBe('45 分鐘');
    expect(formatZhDuration(60)).toBe('1 小時');
    expect(formatZhDuration(95)).toBe('1 小時 35 分鐘');

    // 5. External course templates: zero duplicate lesson titles within any textbook volume & no 水溶液 -> sci-g4-water-move mismatch
    for (const tpl of TAIWAN_EXTERNAL_COURSE_TEMPLATES) {
      const titles = tpl.lessons.map((l) => l.title.trim());
      expect(new Set(titles).size, `Duplicate lesson in ${tpl.id}`).toBe(titles.length);
    }
    const catalog = listAllSchedulableQuests(createInitialPlayerState('Test'));
    const matched = autoMatchQuestVaultPair('第3單元 水溶液的性質', 'science', 'g5-1', catalog);
    expect(matched?.questSetId).toBe('sci-g3-solutions-acids');
    expect(autoMatchQuestVaultPair('第2單元 聲音與樂器', 'science', 'g4-1', catalog)?.questSetId).toBe(
      'sci-g4-sound-music',
    );
    expect(autoMatchQuestVaultPair('第3單元 光的反射與彩虹', 'science', 'g4-2', catalog)?.questSetId).toBe(
      'sci-g4-light-optics',
    );
    expect(autoMatchQuestVaultPair('第4單元 食品保存與微生物', 'science', 'g6-1', catalog)?.questSetId).toBe(
      'sci-g6-food-microbes',
    );
    expect(autoMatchQuestVaultPair('第1單元 台灣史前文化', 'social', 'g5-1', catalog)?.questSetId).toBe(
      'soc-g4-prehistoric-taiwan',
    );
    expect(autoMatchQuestVaultPair('第3單元 憲法與兒童權利公約', 'social', 'g6-2', catalog)?.questSetId).toBe(
      'soc-g6-constitution-crc',
    );

    // 6. Wave 1 ExploreScienceSvg & ExploreSocialSvg: strict anti-spoiler & zero duplicate defs IDs
    const hiddenSci = renderToStaticMarkup(
      React.createElement(
        React.Fragment,
        null,
        React.createElement(ExploreScienceSvg, {
          spec: { kind: 'acid-base', mode: 'litmus-test', caption: '檢測' },
          revealed: false,
        }),
        React.createElement(ExploreScienceSvg, {
          spec: { kind: 'sound-light', mode: 'prism-spectrum', caption: '稜鏡' },
          revealed: false,
        }),
        React.createElement(ExploreScienceSvg, {
          spec: { kind: 'microbe-lab', mode: 'mold-conditions', caption: '吐司' },
          revealed: false,
        }),
      ),
    );
    expect(hiddenSci).not.toContain('酸性：藍→紅');
    expect(hiddenSci).not.toContain('紅橙黃綠藍靛紫（色散）');
    expect(hiddenSci).not.toContain('容易長黴菌');
    const sciIds = [...hiddenSci.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
    expect(sciIds.length).toBeGreaterThanOrEqual(3);
    expect(new Set(sciIds).size).toBe(sciIds.length);

    const hiddenSoc = renderToStaticMarkup(
      React.createElement(
        React.Fragment,
        null,
        React.createElement(ExploreSocialSvg, {
          spec: { kind: 'taiwan-map', overlay: 'prehistoric', caption: '史前遺址' },
          revealed: false,
        }),
        React.createElement(ExploreSocialSvg, {
          spec: { kind: 'civic-diagram', mode: 'five-powers', caption: '五院分工' },
          revealed: false,
        }),
        React.createElement(ExploreSocialSvg, {
          spec: { kind: 'civic-diagram', mode: 'crc-rights', caption: '兒童權利' },
          revealed: false,
        }),
        React.createElement(ExploreSocialSvg, {
          spec: { kind: 'civic-diagram', mode: 'qing-beliefs', caption: '清代水利信仰' },
          revealed: false,
        }),
      ),
    );
    expect(hiddenSoc).not.toContain('十三行・大坌坑');
    expect(hiddenSoc).not.toContain('制定法律');
    expect(hiddenSoc).not.toContain('表意參與權');
    expect(hiddenSoc).not.toContain('八堡圳・瑠公圳');
    const socIds = [...hiddenSoc.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
    expect(socIds.length).toBeGreaterThanOrEqual(4);
    expect(new Set(socIds).size).toBe(socIds.length);

    // 7. Wave 2 MathVisual: strict anti-spoiler for circle-parts, quadrilateral-card, polygon-area, pie-percent & OneStudy+ pairing
    const hiddenMath = renderToStaticMarkup(
      React.createElement(
        React.Fragment,
        null,
        React.createElement(MathVisual, {
          spec: { kind: 'circle-parts', radius: 7, unit: 'cm', highlight: 'both', hideMeasure: 'diameter' },
          revealed: false,
        }),
        React.createElement(MathVisual, {
          spec: { kind: 'quadrilateral-card', shape: 'trapezoid', showName: false },
          revealed: false,
        }),
        React.createElement(MathVisual, {
          spec: { kind: 'polygon-area', shape: 'triangle', base: 10, height: 6, unit: 'cm', showArea: false },
          revealed: false,
        }),
        React.createElement(MathVisual, {
          spec: {
            kind: 'pie-percent',
            title: 'Drinks',
            slices: [
              { label: 'A', pct: 45, color: '#D97706' },
              { label: 'B', pct: 35, color: '#16A34A' },
              { label: 'C', pct: 20, color: '#2563EB' },
            ],
            hidePctIndex: 2,
          },
          revealed: false,
        }),
        React.createElement(MathVisual, {
          spec: { kind: 'tw-en-place-value', value: 480000, mode: 'compare' },
          revealed: false,
        }),
      ),
    );
    expect(hiddenMath).not.toContain('d = 14 cm');
    expect(hiddenMath).not.toContain('(直徑)');
    expect(hiddenMath).not.toContain('radius 7 cm');
    expect(hiddenMath).not.toContain('Trapezoid 梯形');
    expect(hiddenMath).toContain('Area = ?');
    expect(hiddenMath).not.toContain('Area = 30 sq cm');
    expect(hiddenMath).toContain('C: ?%');
    expect(hiddenMath).not.toContain('C: 20%');
    expect(hiddenMath).toContain('480,000');

    // Verify all English reading spotlightVocab words appear inside passage sentences
    for (const set of ENGLISH_READING_QUESTS) {
      for (const p of set.passages) {
        const body = p.sentences.join(' ').toLowerCase();
        for (const sv of p.spotlightVocab) {
          expect(body, `Missing spotlightVocab "${sv.word}" in ${p.id}`).toContain(sv.word.toLowerCase());
        }
      }
    }

    expect(autoMatchQuestVaultPair('第1單元 一億以內的數', 'math', 'g4-1', catalog)?.questSetId).toBe(
      'math-g4-large-numbers-tw',
    );
    expect(autoMatchQuestVaultPair('第4單元 四邊形', 'math', 'g4-2', catalog)?.questSetId).toBe(
      'math-g4-quadrilaterals',
    );
    expect(autoMatchQuestVaultPair('第5單元 圓', 'math', 'g3-1', catalog)?.questSetId).toBe(
      'math-g3-circles-radius',
    );
    expect(autoMatchQuestVaultPair('第6單元 圓形圖', 'math', 'g6-2', catalog)?.questSetId).toBe(
      'math-g4-percent-pie',
    );
    expect(autoMatchQuestVaultPair('第4單元 概數', 'math', 'g4-2', catalog)?.questSetId).toBe(
      'math-t3-rounding-big',
    );
    expect(autoMatchQuestVaultPair('第9單元 統計表', 'math', 'g3-2', catalog)?.questSetId).toBe(
      'math-g2-picture-bar-data',
    );
  });

  it('enforces Wave 1–4 learned quality guards (a/an & float fuzz, search placeholder hits, spelling origin sync, 臺/台 pairing parity, figurative highlightPhrase anti-spoiler, and zero stale UI counts)', () => {
    const errors: string[] = [];

    // ── Guard 1: English a/an article & IEEE-754 float-tail fuzz across dynamic Math, Clock/Measure, BarModel & Logic ──
    // Flags "An <consonant>" while allowing silent-h (hour/honest/honor/heir/herb), vowel-sound acronyms (x-ray, L-shape, etc.), and numbers (8/11/18/80/800)
    const BAD_AN_RE =
      /\b[Aa]n\s+(?!(?:hour|honest|honor|heir|herb|x-?ray|mri|fbi|nfl|8|11|18|80|800|[a-z](?:-|\b)))[bcdfghjklmnpqrstvwxyz][a-z]+/;
    const FLOAT_TAIL_RE = /\d+\.\d{5,}/;

    const checkGeneratedText = (ctx: string, text: string | undefined) => {
      if (!text) return;
      if (FLOAT_TAIL_RE.test(text)) errors.push(`IEEE-754 float noise in ${ctx}: "${text}"`);
      if (BAD_AN_RE.test(text)) errors.push(`Suspicious "an + consonant" in ${ctx}: "${text}"`);
    };

    for (let seed = 1; seed <= 15; seed++) {
      for (const set of BUILTIN_MATH_SETS) {
        const hydrated = hydrateDynamicMathSet(set, makeSeededRng(seed * 997 + set.id.length));
        for (const item of hydrated.items) {
          checkGeneratedText(`math:${set.id}:${item.id}:s${seed}`, item.conceptFormula);
          checkGeneratedText(`math:${set.id}:${item.id}:s${seed}`, item.sprintPrompt);
          checkGeneratedText(`math:${set.id}:${item.id}:s${seed}`, item.correctAnswer);
          for (const ch of item.distractors) checkGeneratedText(`math:${set.id}:${item.id}:s${seed}`, ch);
          checkGeneratedText(`math:${set.id}:${item.id}:s${seed}`, item.explanation);
          checkGeneratedText(`math:${set.id}:${item.id}:s${seed}`, item.wordProblemPrompt);
          checkGeneratedText(`math:${set.id}:${item.id}:s${seed}`, item.wordProblemAnswer);
          for (const ch of item.wordProblemDistractors) {
            checkGeneratedText(`math:${set.id}:${item.id}:s${seed}`, ch);
          }
        }
      }
      for (const u of CLOCK_MEASURE_UNITS) {
        const qs = buildClockMeasureSession(u.id, 6, seed * 131 + u.id.length);
        for (const q of qs) {
          checkGeneratedText(`clock:${u.id}:s${seed}`, q.prompt);
          checkGeneratedText(`clock:${u.id}:s${seed}`, q.explanation);
          for (const ch of q.choices) checkGeneratedText(`clock:${u.id}:s${seed}`, ch);
        }
      }
      for (const u of BAR_MODEL_UNITS) {
        const qs = buildBarModelSession(u.id, 4, makeSeededRng(seed * 257 + u.id.length));
        for (const q of qs) {
          checkGeneratedText(`bar:${u.id}:s${seed}`, q.storyPrompt);
          checkGeneratedText(`bar:${u.id}:s${seed}`, q.step1Question);
          checkGeneratedText(`bar:${u.id}:s${seed}`, q.explanation);
          for (const ch of q.choices) checkGeneratedText(`bar:${u.id}:s${seed}`, ch);
        }
      }
      for (const m of LOGIC_REASONING_MODULES) {
        const qs = buildLogicReasoningSession(m.id as LogicReasoningModuleId, seed * 37, 5);
        for (const q of qs) {
          checkGeneratedText(`logic:${m.id}:s${seed}`, q.promptEn);
          checkGeneratedText(`logic:${m.id}:s${seed}`, q.explanationEn);
          for (const ch of q.choices) checkGeneratedText(`logic:${m.id}:s${seed}`, ch.labelEn);
        }
      }
      for (const m of SPATIAL_MODULES) {
        const qs = buildSpatialSession(m.id as SpatialModuleId, seed * 41, 5);
        for (const q of qs) {
          checkGeneratedText(`spatial:${m.id}:s${seed}`, q.promptEn);
          checkGeneratedText(`spatial:${m.id}:s${seed}`, q.explanationEn);
          for (const ch of q.choices) checkGeneratedText(`spatial:${m.id}:s${seed}`, ch.labelEn);
        }
      }
    }

    // ── Guard 2: Every search placeholder example advertised to kids must match >= 1 live catalog entry ──
    const allSpellingItems = getAllSpellingItems();
    for (const kw of ['海嘯', '花道']) {
      const hits = allSpellingItems.filter((it) => (getSpellingZhMeaning(it.word) ?? '').includes(kw));
      if (hits.length === 0) errors.push(`Spelling placeholder example "${kw}" matched 0 built-in words`);
    }
    for (const kw of ['恐龍', '珍奶', '貓咪', '甜點']) {
      const packHits = MYSTERY_PACKS.filter((p) => {
        const hay = `${p.name} ${p.subtitle} ${getClassicPackZhAlias(p.id)}`.toLowerCase();
        return hay.includes(kw.toLowerCase());
      });
      if (packHits.length === 0) errors.push(`Market/Vault search example "${kw}" matched 0 packs`);
    }
    for (const kw of ['Fox', 'Chroma']) {
      const colHits = COLLECTIBLES.filter((c) =>
        `${c.name} ${c.rarity} ${c.tagline}`.toLowerCase().includes(kw.toLowerCase()),
      );
      if (colHits.length === 0) errors.push(`Vault search example "${kw}" matched 0 collectibles`);
    }

    // ── Guard 3: Spelling Origin exampleWords must stay synced with live catalog + strict 1:1 active ZH dictionary ──
    const spellingLookup = getSpellingItemLookup();
    expect(Object.keys(SPELLING_ZH_MEANINGS).length).toBe(allSpellingItems.length);
    for (const it of allSpellingItems) {
      if (!SPELLING_ZH_MEANINGS[it.word.toLowerCase()]) {
        errors.push(`Active Spelling word missing from active SPELLING_ZH_MEANINGS: "${it.word}"`);
      }
    }
    for (const [originId, guide] of Object.entries(SPELLING_ORIGIN_GUIDES)) {
      for (const ex of guide.exampleWords) {
        if (!spellingLookup.has(ex.toLowerCase())) {
          errors.push(`Spelling origin "${originId}" cites retired/missing exampleWord "${ex}"`);
        }
      }
    }

    // ── Guard 4: OneStudy+ 臺/台 equivalence & G6 Social Studies no drop-back to G3 shopping/class democracy ──
    const player = createInitialPlayerState('GuardKid');
    const catalog = listAllSchedulableQuests(player);
    const taiVariants: [string, string, 'social' | 'science', 'g5-1' | 'g6-1'][] = [
      ['第3單元 戰後臺灣經濟奇蹟與城鄉發展', '第3單元 戰後台灣經濟奇蹟與城鄉發展', 'social', 'g6-1'],
      ['第1單元 臺灣！我來了', '第1單元 台灣！我來了', 'social', 'g5-1'],
      ['第2單元 唐山到臺灣的開墾', '第2單元 唐山到台灣的開墾', 'social', 'g5-1'],
    ];
    for (const [v1, v2, subj, grade] of taiVariants) {
      const m1 = autoMatchQuestVaultPair(v1, subj, grade, catalog);
      const m2 = autoMatchQuestVaultPair(v2, subj, grade, catalog);
      expect(m1, `Expected match for ${v1}`).toBeDefined();
      expect(m1?.questSetId).toBe(m2?.questSetId);
    }

    for (const tpl of TAIWAN_EXTERNAL_COURSE_TEMPLATES) {
      if (tpl.subjectId !== 'social' || !tpl.gradeLevel.startsWith('g6')) continue;
      const track = instantiateExternalTemplate(tpl, player);
      for (const l of track.lessons) {
        if (l.pairedQuestSetId === 'soc-g3-smart-shopping' || l.pairedQuestSetId === 'soc-g3-class-democracy') {
          errors.push(`G6 Social mis-paired to G3 quest: ${tpl.id} "${l.title}" -> ${l.pairedQuestSetId}`);
        }
      }
    }

    // ── Guard 5: Figurative highlightPhrase must be exact substring of passage & never spoil "Which phrase..." Qs ──
    for (const set of BUILTIN_FIGURATIVE_SETS) {
      for (const q of set.questions) {
        if (!q.highlightPhrase) continue;
        if (!q.passage.includes(q.highlightPhrase)) {
          errors.push(`Figurative highlightPhrase not found verbatim in passage: ${set.id}:${q.id}`);
        }
        const correctChoice = q.choices[q.correctIndex]?.trim().toLowerCase() ?? '';
        const hl = q.highlightPhrase.trim().toLowerCase();
        const hlNotGivenInQuestion = !q.question.toLowerCase().includes(hl);
        if (
          hlNotGivenInQuestion &&
          correctChoice &&
          (correctChoice === hl ||
            correctChoice.includes(`"${hl}"`) ||
            correctChoice.includes(`“${hl}”`))
        ) {
          errors.push(`Figurative pre-answer highlightPhrase spoils answer choice: ${set.id}:${q.id}`);
        }
      }
    }

    // ── Guard 6: Zero stale hardcoded legacy Spelling Bee totals in rendered UI code under src/ui/ ──
    const uiFiles = collectSourceFiles(path.join(SRC_ROOT, 'ui'));
    const STALE_UI_COUNT_RE = /（450\s*詞）|450-word|\/\s*90\s*組|10\/450/;
    for (const file of uiFiles) {
      const raw = fs.readFileSync(file, 'utf8');
      // Strip single-line & block comments so historical comments don't trigger false positives
      const codeOnly = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
      const m = codeOnly.match(STALE_UI_COUNT_RE);
      if (m) {
        errors.push(`Stale hardcoded Spelling count "${m[0]}" in ${path.relative(process.cwd(), file)}`);
      }
    }

    expect(errors, errors.slice(0, 20).join('\n')).toEqual([]);
  });

  it('enforces Wave 1 Educator Audit psychometric, pedagogical, SRS/Exam loop, and visual accuracy guards', () => {
    // ── 1. Haladyna Double-Sided Choice-Length Balance (<= 45% strictLongest AND <= 45% strictShortest) across all 14 MCQ banks ──
    const assertHaladyna = (
      name: string,
      qs: ReadonlyArray<{ choices: readonly string[]; correctIndex: number }>,
    ) => {
      expect(qs.length, `${name} must be non-empty`).toBeGreaterThan(0);
      let longest = 0;
      let shortest = 0;
      for (const q of qs) {
        const lens = q.choices.map((c) => c.length);
        const ansLen = lens[q.correctIndex];
        const others = lens.filter((_, i) => i !== q.correctIndex);
        if (others.every((l) => ansLen > l)) longest += 1;
        if (others.every((l) => ansLen < l)) shortest += 1;
      }
      const longRate = longest / qs.length;
      const shortRate = shortest / qs.length;
      expect(
        longRate,
        `[Haladyna] ${name} strictLongest ${(longRate * 100).toFixed(1)}% (${longest}/${qs.length}) exceeds 45%`,
      ).toBeLessThanOrEqual(0.45);
      expect(
        shortRate,
        `[Haladyna] ${name} strictShortest ${(shortRate * 100).toFixed(1)}% (${shortest}/${qs.length}) exceeds 45%`,
      ).toBeLessThanOrEqual(0.45);
    };

    assertHaladyna(
      'Sci ALL',
      SCIENCE_EXPLORE_UNITS.flatMap((u) => u.questions),
    );
    assertHaladyna(
      'Sci G6',
      SCIENCE_EXPLORE_UNITS.filter((u) => u.id.startsWith('sci-g6-')).flatMap((u) => u.questions),
    );
    assertHaladyna(
      'Soc ALL',
      SOCIAL_EXPLORE_UNITS.flatMap((u) => u.questions),
    );
    assertHaladyna(
      'Soc G6',
      SOCIAL_EXPLORE_UNITS.filter((u) => u.id.startsWith('soc-g6-')).flatMap((u) => u.questions),
    );
    assertHaladyna('Exam Sci', HELD_OUT_SCIENCE_EXAM_BANK);
    assertHaladyna('Exam Soc', HELD_OUT_SOCIAL_EXAM_BANK);
    assertHaladyna('Exam EN', HELD_OUT_ENGLISH_EXAM_BANK);
    assertHaladyna('Exam ZH', HELD_OUT_CHINESE_EXAM_BANK);
    assertHaladyna(
      'EN reading',
      ENGLISH_READING_QUESTS.flatMap((r) => r.passages.flatMap((p) => p.questions)),
    );
    assertHaladyna(
      'EN chapter',
      BUILTIN_ENGLISH_CHAPTER_SERIES.flatMap((s) => s.episodes.flatMap((ep) => ep.questions)),
    );
    assertHaladyna(
      'EN figurative',
      BUILTIN_FIGURATIVE_SETS.flatMap((s) => s.questions),
    );
    assertHaladyna(
      'ZH reading',
      CHINESE_READING_QUESTS.flatMap((r) => r.passages.flatMap((p) => p.questions)),
    );
    assertHaladyna(
      'ZH reading G6',
      CHINESE_READING_QUESTS.filter((r) => r.tier === 5).flatMap((r) =>
        r.passages.flatMap((p) => p.questions),
      ),
    );
    assertHaladyna(
      'ZH chapter',
      BUILTIN_CHAPTER_SERIES.flatMap((s) => s.episodes.flatMap((ep) => ep.questions)),
    );

    // ── 2. Placement Scoring Monotonicity: 0/256 violations across all 8-item response bitstrings ──
    const evalBits = (bits: number): DifficultyTier => {
      let tier: DifficultyTier = 2;
      const history: { tier: DifficultyTier; correct: boolean }[] = [];
      for (let i = 0; i < 8; i += 1) {
        const correct = Boolean((bits >> i) & 1);
        history.push({ tier, correct });
        tier = stepAdaptiveTier(tier, correct, 5);
      }
      return estimatePlacementTier(history, 5);
    };
    const outcomes: DifficultyTier[] = [];
    for (let mask = 0; mask < 256; mask += 1) {
      outcomes.push(evalBits(mask));
    }
    let monotonicityViolations = 0;
    for (let mask = 0; mask < 256; mask += 1) {
      for (let bit = 0; bit < 8; bit += 1) {
        if ((mask & (1 << bit)) === 0) {
          const upgraded = mask | (1 << bit);
          if (outcomes[upgraded] < outcomes[mask]) {
            monotonicityViolations += 1;
          }
        }
      }
    }
    expect(monotonicityViolations).toBe(0);
    expect(evalBits(0)).toBe(1);
    expect(evalBits(255)).toBe(5);

    // ── 3. Zero full-elimination English a/an ___ grammatical spoilers in BUILTIN_WORD_SETS ──
    const startsWithVowelSound = (word: string): boolean => {
      const w = word.trim().toLowerCase();
      if (/^(hour|honest|honor|heir|herb)/.test(w)) return true;
      if (/^(uni[a-z]+|use|user|useful|usual|euro|one|once)/.test(w)) return false;
      return /^[aeiou]/.test(w);
    };
    const articleSpoilerErrors: string[] = [];
    for (const set of BUILTIN_WORD_SETS) {
      for (const item of set.words) {
        const others = set.words.filter((o) => o.word !== item.word);
        for (const [label, sentence] of [
          ['context', item.contextSentence],
          ['sprint', item.sprintSentence],
        ] as const) {
          if (!sentence) continue;
          const m = sentence.match(/\b(a|an)\s+___\b/i);
          if (!m) continue;
          const expectsVowel = m[1].toLowerCase() === 'an';
          const compatibleDistractors = others.filter(
            (o) => startsWithVowelSound(o.word) === expectsVowel,
          );
          if (compatibleDistractors.length === 0) {
            articleSpoilerErrors.push(
              `${set.id}:${item.word} (${label}): "${m[0]}" eliminates 100% of distractors`,
            );
          }
        }
      }
    }
    expect(articleSpoilerErrors, articleSpoilerErrors.join('\n')).toEqual([]);

    // ── 4. Grade 6 Spelling Tab non-empty, same-POS distractor priority & custom hyphen/apostrophe/space words ──
    expect(ENGLISH_SPELLING_SETS.filter((s) => s.tier === 5).length).toBeGreaterThanOrEqual(20);
    expect(normalizeCustomSpellingWord('ice-cream')).toBe('ice-cream');
    expect(normalizeCustomSpellingWord('ice cream')).toBe('ice cream');
    expect(normalizeCustomSpellingWord("o'clock")).toBe("o'clock");
    expect(CUSTOM_SPELLING_WORD_RE.test('ice-cream')).toBe(true);
    expect(CUSTOM_SPELLING_WORD_RE.test('ice cream')).toBe(true);
    expect(CUSTOM_SPELLING_WORD_RE.test("o'clock")).toBe(true);
    expect(CUSTOM_SPELLING_WORD_RE.test('123bad!')).toBe(false);

    const allSpelling = getAllSpellingItems();
    const sampleSet = ENGLISH_SPELLING_SETS[0];
    const vocabQs = buildVocabularyRoundQuestions(sampleSet, allSpelling, 3, 42);
    expect(vocabQs.length).toBeGreaterThan(0);
    for (const q of vocabQs) {
      expect(q.choices).toHaveLength(4);
      expect(new Set(q.choices.map((c) => c.toLowerCase())).size).toBe(4);
    }

    // ── 5. Weekly Exam zh-idiom-* held-out questions align with their mapped MeasureIdiomSet ──
    const idiomSetsById = new Map(BUILTIN_MEASURE_IDIOM_SETS.map((s) => [s.id, s]));
    for (const q of HELD_OUT_CHINESE_EXAM_BANK) {
      if (!q.unitId.startsWith('zh-idiom-')) continue;
      const set = idiomSetsById.get(q.unitId);
      expect(set, `Missing unit ${q.unitId} for ${q.id}`).toBeDefined();
      const setAnswers = new Set(set!.questions.map((it) => it.targetAnswer));
      const answerChoice = q.choices[q.correctIndex];
      const aligned =
        setAnswers.has(answerChoice) ||
        set!.questions.some((it) => q.prompt.includes(it.targetAnswer) || q.explanation.includes(it.targetAnswer));
      expect(aligned, `Held-out ${q.id} (${q.unitId}) answer "${answerChoice}" not aligned with unit`).toBe(true);
    }

    // ── 6. Writing checks: English -le/-ic adverbs & multi-word verb idiom inflections; Chinese years & English nouns ──
    expect(
      evaluateWritingSubmission('She gently placed the fragile lantern on the wooden table.', ['gentle'])
        .allPassed,
    ).toBe(true);
    expect(
      evaluateWritingSubmission('He basically solved the tricky riddle before noon.', ['basic']).allPassed,
    ).toBe(true);
    expect(
      evaluateWritingSubmission('Mia told a funny joke and broke the ice at camp.', ['break the ice']).allPassed,
    ).toBe(true);
    expect(
      evaluateWritingSubmission('Our team ran out of paint halfway through the poster.', ['run out of']).allPassed,
    ).toBe(true);
    expect(
      evaluateChineseWriting('1996年台灣舉辦首次總統直選，今天我們也用AI和GPS協助防災！', ['防災']).allPassed,
    ).toBe(true);

    // ── 7. SRS cross-day gate: same-day repeats must NOT double-advance srsLevel ──
    const day1Morning = '2026-05-10T09:00:00.000Z';
    const day1Evening = '2026-05-10T18:00:00.000Z';
    const day3Morning = '2026-05-13T09:00:00.000Z';
    let mastery = recordWordOutcome({}, { word: 'brisk', subjectId: 'english', tier: 2, outcome: 'clean', nowIso: day1Morning });
    const stageAfterFirst = mastery.brisk.srsLevel ?? 0;
    mastery = recordWordOutcome(mastery, { word: 'brisk', subjectId: 'english', tier: 2, outcome: 'clean', nowIso: day1Evening });
    expect(mastery.brisk.srsLevel ?? 0).toBe(stageAfterFirst);
    mastery = recordWordOutcome(mastery, { word: 'brisk', subjectId: 'english', tier: 2, outcome: 'clean', nowIso: day3Morning });
    expect(mastery.brisk.srsLevel ?? 0).toBe(stageAfterFirst + 1);

    // ── 8. Weekly Exam closed loop (math-fact mapping, pre-exam review mistakes, oral miss sync) + Test-Out & G6 Clinic ──
    const basePlayer = createInitialPlayerState('LoopKid');
    const examConfig = {
      questionCount: 12 as const,
      timeLimitMinutes: 15 as const,
      passThresholdPct: 80 as const,
      crownThresholdPct: 95 as const,
      includeOneStudy: true,
      includeSoloChecks: true,
      includeSpellingSelfKnown: true,
    };
    const mathFactQ: ExamQuestion = {
      id: 'q-math-fact',
      fingerprint: 'aaaa1111',
      subjectTag: 'math',
      format: 'mcq',
      tier: 3,
      sourceReason: 'weekly-learned',
      sourceBadgeZh: '本週所學',
      sourceQuestId: 'math-t2-mult-facts',
      prompt: 'What is 7 × 8?',
      choices: [
        { id: 'c0', label: '56' },
        { id: 'c1', label: '54' },
        { id: 'c2', label: '48' },
        { id: 'c3', label: '64' },
      ],
      correctIndex: 0,
      explanation: '7 × 8 = 56',
      masteryRef: { kind: 'math-fact', a: 7, b: 8 },
    };
    const oralQ: ExamQuestion = {
      id: 'exam-oral-course1-lesson1-0',
      fingerprint: 'bbbb2222',
      subjectTag: 'onestudy',
      format: 'oral-rubric',
      tier: 5,
      sourceReason: 'onestudy-oral',
      sourceBadgeZh: '家長口試',
      sourceQuestId: 'sci-g6-weather-fronts',
      prompt: '請說出冷鋒過境時台灣常見的天氣變化。',
      explanation: '冷鋒過境通常帶來氣溫驟降、風向轉偏北與短暫陣雨。',
      oralGuide: {
        courseId: 'course1',
        lessonId: 'lesson1',
        courseTitle: '六上自然',
        lessonTitle: '天氣變化與鋒面',
        subjectLabelZh: '自然',
        keyPoints: ['氣溫下降', '短暫陣雨'],
      },
    };

    const reviewRes = settlePreExamReviewPaper(basePlayer, {
      weekKey: '2026-W20',
      seed: 202620,
      config: examConfig,
      outcomes: [{ question: mathFactQ, firstTryCorrect: false }],
      elapsedSec: 60,
      nowIso: '2026-05-14T10:00:00.000Z',
    });
    expect(reviewRes.state.weeklyMistakeEvents?.some((e) => e.itemKey === '7x8')).toBe(true);
    expect(reviewRes.state.mathFactMastery?.['7x8']?.attempts).toBeGreaterThanOrEqual(1);
    expect(reviewRes.state.mathFactMastery?.['7x8']?.correct).toBe(0);

    const officialRes = settleWeeklyOfficialExam(basePlayer, {
      weekKey: '2026-W20',
      seed: 202620,
      config: examConfig,
      outcomes: [
        { question: mathFactQ, correct: false },
        { question: oralQ, correct: true },
      ],
      elapsedSec: 90,
      timedOut: false,
      todayKey: '2026-05-15',
      nowIso: '2026-05-15T10:00:00.000Z',
    });
    expect(officialRes.state.mathFactMastery?.['7x8']?.attempts).toBeGreaterThanOrEqual(1);
    expect(officialRes.state.mathFactMastery?.['7x8']?.correct).toBe(0);
    const oralGraded = applyParentOralGrades(
      officialRes.state,
      '2026-W20',
      officialRes.attempt.id,
      { 'exam-oral-course1-lesson1-0': 'miss' },
      '2026-05-15T11:00:00.000Z',
    );
    expect(
      oralGraded.state.weeklyMistakeEvents?.some(
        (e) => e.itemKey === 'exam-oral-course1-lesson1-0',
      ),
    ).toBe(true);

    const testOutMath = buildTestOutQuiz('math-t3-word-problems', makeSeededRng(7));
    expect(testOutMath).not.toBeNull();
    expect(testOutMath!.wordsInSet.length).toBe(4);
    expect(testOutMath!.wordsInSet.every((lbl) => !lbl.startsWith('m-t3-'))).toBe(true);

    const g6ClinicPlayer = {
      ...basePlayer,
      wordMastery: recordWordOutcome(
        {},
        {
          word: 'Cylinder Volume',
          subjectId: 'math',
          tier: 5,
          outcome: 'missed',
          nowIso: '2026-05-14T10:00:00.000Z',
        },
      ),
    };
    const clinicItems = buildMistakeClinicSession(g6ClinicPlayer, 99, 6);
    expect(clinicItems.length).toBeGreaterThanOrEqual(0);

    // ── 9. Wave 1 New Math, Science & Social SVGs: unique dual-instance IDs & strict anti-spoiler + physics accuracy ──
    const mathNewSvg = renderToStaticMarkup(
      React.createElement(
        React.Fragment,
        null,
        React.createElement(MathVisual, {
          spec: { kind: 'triangular-prism', triBase: 6, triHeight: 4, length: 10, unit: 'cm', showVolume: false },
          revealed: false,
        }),
        React.createElement(MathVisual, {
          spec: { kind: 'triangular-prism', triBase: 6, triHeight: 4, length: 10, unit: 'cm', showVolume: false },
          revealed: false,
        }),
        React.createElement(MathVisual, {
          spec: { kind: 'cylinder-volume', radius: 5, height: 8, unit: 'cm', showVolume: false },
          revealed: false,
        }),
        React.createElement(MathVisual, {
          spec: { kind: 'tree-interval', totalLength: 40, gap: 8, ends: 'both', unit: 'm', showCount: false },
          revealed: false,
        }),
        React.createElement(MathVisual, {
          spec: { kind: 'polygon-area', shape: 'parallelogram', base: 10, height: 6, slantSide: 7, unit: 'cm', showArea: false },
          revealed: false,
        }),
      ),
    );
    const mathNewText = mathNewSvg.replace(/<[^>]+>/g, ' ');
    expect(mathNewText).not.toContain('120');
    expect(mathNewText).not.toContain('628');
    expect(mathNewText).not.toContain('6 trees');
    expect(mathNewText).not.toContain('gaps + 1');
    expect(mathNewText).toContain('Both ends planted');
    expect(mathNewText).toContain('side = 7 cm');
    const mathNewIds = [...mathNewSvg.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(mathNewIds).size).toBe(mathNewIds.length);

    const sciNewSvg = renderToStaticMarkup(
      React.createElement(
        React.Fragment,
        null,
        React.createElement(ExploreScienceSvg, {
          spec: { kind: 'weather-front', mode: 'fronts-map', caption: '冷鋒觀察' },
          revealed: false,
        }),
        React.createElement(ExploreScienceSvg, {
          spec: { kind: 'earth-geology', mode: 'rock-acid-test', caption: '岩石分類' },
          revealed: false,
        }),
        React.createElement(ExploreScienceSvg, {
          spec: { kind: 'electromagnet-lab', mode: 'coil-nail', caption: '電磁鐵' },
          revealed: false,
        }),
        React.createElement(ExploreScienceSvg, {
          spec: { kind: 'simple-machine', mode: 'pulleys', caption: '滑輪與齒輪' },
          revealed: false,
        }),
        React.createElement(ExploreScienceSvg, {
          spec: { kind: 'acid-base', mode: 'litmus-test', caption: '石蕊試紙' },
          revealed: true,
        }),
      ),
    );
    expect(sciNewSvg).not.toContain('冷空氣推暖空氣→陣雨降溫');
    expect(sciNewSvg).toContain('中性：紅藍皆不變');
    const sciNewIds = [...sciNewSvg.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
    expect(sciNewIds.length).toBeGreaterThanOrEqual(4);
    expect(new Set(sciNewIds).size).toBe(sciNewIds.length);

    const socNewModes = [
      'japanese-modern',
      'world-continents',
      'world-culture',
      'media-literacy',
      'digital-safety',
      'ai-copyright',
    ] as const;
    const socNewSvg = renderToStaticMarkup(
      React.createElement(
        React.Fragment,
        null,
        ...socNewModes.map((mode) =>
          React.createElement(ExploreSocialSvg, {
            key: mode,
            spec: { kind: 'civic-diagram', mode, caption: `社會圖示-${mode}` },
            revealed: false,
          }),
        ),
      ),
    );
    expect(socNewSvg).not.toContain('八田與一');
    expect(socNewSvg).not.toContain('停・看・查');
    const socNewIds = [...socNewSvg.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
    expect(socNewIds.length).toBeGreaterThanOrEqual(6);
    expect(new Set(socNewIds).size).toBe(socNewIds.length);
  });

  it('locks all 12 Layer 2 independent white-box audit fixes against regression', () => {
    // L2-1: buildTestOutQuiz Chinese sets whose plainBridge leaks target char must never render "undefined"
    const trickyZhTestOut = buildTestOutQuiz('zh-t2-tricky-de-zai', makeSeededRng(11));
    expect(trickyZhTestOut).not.toBeNull();
    for (const q of trickyZhTestOut!.questions) {
      expect(q.prompt).not.toContain('undefined');
      expect(q.prompt.trim().length).toBeGreaterThan(4);
    }

    // L2-2: Legacy v1 mastered word (srsLevel undefined) must stay mastered after a clean first-try hit
    const legacyMastered = {
      brave: {
        word: 'brave',
        subjectId: 'english' as const,
        tier: 2 as const,
        seen: 3,
        correctFirstTry: 3,
        missed: 0,
        usedInWriting: 0,
        lastSeenAt: '2026-01-01T00:00:00.000Z',
      },
    };
    expect(classifyWordMastery(legacyMastered.brave)).toBe('mastered');
    const afterClean = recordWordOutcome(legacyMastered, {
      word: 'brave',
      subjectId: 'english',
      tier: 2,
      outcome: 'clean',
      nowIso: '2026-05-15T10:00:00.000Z',
    });
    expect(afterClean.brave.srsLevel).toBeGreaterThanOrEqual(2);
    expect(classifyWordMastery(afterClean.brave)).toBe('mastered');

    // L2-3: typhoon-spiral must hide '眼' and '中心平靜須警戒' when revealed === false
    const hiddenTyphoon = renderToStaticMarkup(
      React.createElement(ExploreScienceSvg, {
        spec: { kind: 'weather-front', mode: 'typhoon-spiral', caption: '颱風結構觀察' },
        revealed: false,
      }),
    );
    expect(hiddenTyphoon).not.toContain('>眼<');
    expect(hiddenTyphoon).not.toContain('中心平靜須警戒');
    expect(hiddenTyphoon).toContain('中心平靜 = ?');

    // L2-4: moon-phase orbit-overview revealed new-moon label sits above y < 65 (clear of Sun at cy=96, r=24)
    const revealedOrbit = renderToStaticMarkup(
      React.createElement(ExploreScienceSvg, {
        spec: { kind: 'moon-phase', phase: 'orbit-overview', caption: '月球公轉位置' },
        revealed: true,
      }),
    );
    expect(revealedOrbit).toContain('y="48"');
    expect(revealedOrbit).toContain('初一（新月）');
    expect(revealedOrbit).not.toContain('x="234" y="84"');

    // L2-5: applyParentOralGrades numeric suffix check avoids lesson ID prefix collision (u1 vs u1-extra)
    const baseP = createInitialPlayerState('OralPrefixKid');
    const pWithSiblingLessons = {
      ...baseP,
      externalCourses: [
        {
          id: 'c1',
          platformName: 'OneStudy+',
          title: '六上自然',
          subjectId: 'science' as const,
          gradeLevel: 'g6-1' as const,
          lessonsPerWeek: 2,
          createdAt: '2026-05-01T00:00:00.000Z',
          updatedAt: '2026-05-01T00:00:00.000Z',
          lessons: [
            { id: 'u1', title: '第1課 天氣', reviewStatus: 'verified-mastered' as const },
            { id: 'u1-extra', title: '第1課 延伸實驗', reviewStatus: 'verified-mastered' as const },
          ],
        },
      ],
    };
    const oralCfg = {
      questionCount: 12 as const,
      timeLimitMinutes: 15 as const,
      passThresholdPct: 80 as const,
      crownThresholdPct: 95 as const,
      includeOneStudy: true,
      includeSoloChecks: true,
      includeSpellingSelfKnown: true,
    };
    const extraOralQ: ExamQuestion = {
      id: 'exam-oral-c1-u1-extra-12',
      fingerprint: 'cccc3333',
      subjectTag: 'onestudy',
      format: 'oral-rubric',
      tier: 5,
      sourceReason: 'onestudy-oral',
      sourceBadgeZh: '家長口試',
      prompt: '說明延伸實驗觀察結果',
      explanation: '實驗觀察',
      oralGuide: {
        courseId: 'c1',
        lessonId: 'u1-extra',
        courseTitle: '六上自然',
        lessonTitle: '第1課 延伸實驗',
        subjectLabelZh: '自然',
        keyPoints: ['重點一'],
      },
    };
    const settledOral = settleWeeklyOfficialExam(pWithSiblingLessons, {
      weekKey: '2026-W21',
      seed: 202621,
      config: oralCfg,
      outcomes: [{ question: extraOralQ, correct: true }],
      elapsedSec: 30,
      timedOut: false,
      todayKey: '2026-05-20',
      nowIso: '2026-05-20T10:00:00.000Z',
    });
    const gradedOral = applyParentOralGrades(
      settledOral.state,
      '2026-W21',
      settledOral.attempt.id,
      { 'exam-oral-c1-u1-extra-12': 'miss' },
      '2026-05-20T11:00:00.000Z',
    );
    const updatedLessons = gradedOral.state.externalCourses?.[0]?.lessons ?? [];
    expect(updatedLessons.find((l) => l.id === 'u1')?.reviewStatus).toBe('verified-mastered');
    expect(updatedLessons.find((l) => l.id === 'u1-extra')?.reviewStatus).toBe('needs-review');

    // L2-6: wire-compass draws copper wire AFTER compass circle (higher z-order) and uses rotate(0) unrevealed
    const unrevealedWire = renderToStaticMarkup(
      React.createElement(ExploreScienceSvg, {
        spec: { kind: 'electromagnet-lab', mode: 'wire-compass', caption: '通電導線' },
        revealed: false,
      }),
    );
    expect(unrevealedWire).toContain('translate(196,92) rotate(0)');
    expect(unrevealedWire.indexOf('M 92 84 L 296 84')).toBeGreaterThan(
      unrevealedWire.indexOf('cx="196" cy="92" r="32"'),
    );

    // L2-7: mathZhTerms speed/distance/time regex precedence
    expect(getMathZhTerm('math-g6-speed-distance-time', 'Find Distance = Speed × Time')).toBe(
      '距離＝速率 × 時間',
    );
    expect(getMathZhTerm('math-g6-speed-distance-time', 'Find Time = Distance ÷ Speed')).toBe(
      '時間＝距離 ÷ 速率',
    );

    // L2-8: mathCoach clue2Zh must never contain broken/masked '?' or '？'
    const circleSet = BUILTIN_MATH_SETS.find((s) => s.id === 'math-g3-circles-radius')!;
    const circleItem = circleSet.items.find((it) => it.id === 'm-e2-circle-parts')!;
    const circlePlan = buildMathCoachPlan({
      setId: circleSet.id,
      setTitle: circleSet.title,
      item: circleItem,
      promptText: circleItem.sprintPrompt,
      correctAnswer: 'Radius (半徑)',
    });
    expect(circlePlan.clue2Zh).not.toMatch(/[?？]/);
    const primeSet = BUILTIN_MATH_SETS.find((s) => s.id === 'math-g6-prime-factors')!;
    const primePlan = buildMathCoachPlan({
      setId: primeSet.id,
      setTitle: primeSet.title,
      item: primeSet.items[0],
      promptText: primeSet.items[0].sprintPrompt,
      correctAnswer: '2 × 3 × 7',
    });
    expect(primePlan.clue2Zh).not.toMatch(/[?？]/);

    // L2-9: writingChecks NON_VERB_ING_ED entries must not be bypassed by COMMON_VERBS on verbless fragments
    expect(
      evaluateWritingSubmission('The amazing blue dragon in the big forest.', ['forest']).allPassed,
    ).toBe(false);
    expect(
      evaluateWritingSubmission('A fascinating ancient painting on the museum wall.', ['museum']).allPassed,
    ).toBe(false);

    // L2-10: chineseExamBank zh-read-t4-history-idioms uses Taiwan orthodox 恆心 (not Simplified 恒心)
    const ironRodQ = HELD_OUT_CHINESE_EXAM_BANK.find(
      (q) => q.unitId === 'zh-read-t4-history-idioms' && q.pool === 'A',
    );
    expect(ironRodQ?.explanation).toContain('恆心');
    expect(ironRodQ?.explanation).not.toContain('恒心');

    // L2-11: mathGeneratorGrade6 produces zero "A $80" / "a $8" / "A 8.4" article mismatches across 60 seeds
    const BAD_G6_ARTICLE_RE = /\b[Aa]\s+\$?(?:8|11|18|8\d|8\d\d)(?:\.\d+)?\b/;
    const g6Sets = BUILTIN_MATH_SETS.filter((s) => s.id.startsWith('math-g6-'));
    for (let seed = 1; seed <= 60; seed += 1) {
      for (const set of g6Sets) {
        const hydrated = hydrateDynamicMathSet(set, makeSeededRng(seed * 7919 + set.id.length));
        for (const it of hydrated.items) {
          expect(it.sprintPrompt, `${set.id}:${it.id}:s${seed}`).not.toMatch(BAD_G6_ARTICLE_RE);
          expect(it.wordProblemPrompt, `${set.id}:${it.id}:s${seed}`).not.toMatch(BAD_G6_ARTICLE_RE);
        }
      }
    }

    // L2-12: parseCustomSpellingList handles iPadOS curly apostrophes in "word - definition" lines
    const parsedCurly = parseCustomSpellingList(
      'Curly List',
      "jack-o’-lantern - a carved pumpkin\ncul-de-sac - a dead-end street\no’clock - by the clock",
      getSpellingItemLookup(),
    );
    expect(parsedCurly.ok).toBe(true);
    if (parsedCurly.ok) {
      expect(parsedCurly.record.words).toHaveLength(3);
      expect(parsedCurly.record.words[0].word).toBe("jack-o'-lantern");
      expect(parsedCurly.record.words[0].definition).toBe('a carved pumpkin');
    }
  });
});
