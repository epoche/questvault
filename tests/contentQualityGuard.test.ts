import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { createInitialPlayerState } from '../src/core/economy';
import {
  autoMatchQuestVaultPair,
  instantiateExternalTemplate,
  TAIWAN_EXTERNAL_COURSE_TEMPLATES,
} from '../src/core/externalCourseTemplates';
import { getClassicPackZhAlias } from '../src/core/packSearchAliases';
import { COLLECTIBLES, MYSTERY_PACKS } from '../src/core/packs';
import { listAllSchedulableQuests } from '../src/core/scheduleGenerator';
import { BUILTIN_CHAPTER_SERIES } from '../src/subjects/chinese/chapterStories';
import { BUILTIN_CHINESE_RHETORIC_SETS } from '../src/subjects/chinese/chineseRhetoricSets';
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
import {
  hydrateDynamicMathSet,
  validateMathItemInvariants,
} from '../src/subjects/math/mathGenerator';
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
  // Guard against common PRC / pre-1999 MOE misreadings
  const pairs: readonly { word: string; badZhuyin: string }[] = [
    { word: '下載', badZhuyin: 'ㄒㄧㄚˋ ㄗㄞˋ' },
    { word: '塑膠', badZhuyin: 'ㄙㄨˋ ㄐㄧㄠ' },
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
    { word: '發酵', badZhuyin: 'ㄈㄚ ㄐㄧㄠˋ' },
    { word: '酵母', badZhuyin: 'ㄐㄧㄠˋ ㄇㄨˇ' },
    { word: '檜木', badZhuyin: 'ㄎㄨㄞˋ ㄇㄨˋ' },
    { word: '高麗菜', badZhuyin: 'ㄍㄠ ㄌㄧˋ ㄘㄞˋ' },
    { word: '馴鹿', badZhuyin: 'ㄒㄩㄣˋ ㄌㄨˋ' },
    { word: '間歇', badZhuyin: 'ㄐㄧㄢ ㄒㄧㄝ' },
    { word: '友誼', badZhuyin: 'ㄧㄡˇ ㄧˋ' },
    { word: '玫瑰', badZhuyin: 'ㄇㄟˊ ㄍㄨㄟˋ' },
  ];
  const paddedZhuyin = ` ${zhuyinText.trim()} `;
  for (const { word, badZhuyin } of pairs) {
    if (zhText.includes(word) && paddedZhuyin.includes(` ${badZhuyin} `)) {
      errors.push(`[MOE Zhuyin] ${label}: "${word}" must not use "${badZhuyin}"`);
    }
  }
  // Guard against sandhi ㄅㄨˊ instead of base tone ㄅㄨˋ for 不, plus 攜/暫/凸/酵/辱 PRC readings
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
    expect(zhSeen.size).toBe(560);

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

    // Spelling Bee 450 words + Taiwan ZH meanings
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
    expect(spSeen.size).toBe(460);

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
});
