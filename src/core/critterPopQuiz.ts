import { BUILTIN_CHINESE_SETS } from '../subjects/chinese/wordSets';
import { BUILTIN_WORD_SETS } from '../subjects/english/wordSets';
import { COLLECTIBLES, getCollectibleById } from './packs';
import type { Collectible, PlayerState } from './types';

export interface CritterPopQuiz {
  id: string;
  subject: 'english' | 'chinese';
  word: string;
  zhuyin?: string;
  prompt: string;
  speakText: string;
  speakLang: 'en-US' | 'zh-TW';
  choices: [string, string];
  correctIndex: 0 | 1;
  tip: string;
  /** True when generated from one of the 96 Storybook Edition bilingual lore cards */
  isStorybookTrivia?: boolean;
}

type InferredPos = 'verb' | 'noun' | 'adj' | 'other';

/** Infers coarse grammatical POS from kid-friendly English definitions so distractors match structure. */
export function inferDefinitionPos(definition: string): InferredPos {
  const clean = definition.trim().toLowerCase();
  if (/^to\s+[a-z]/.test(clean)) return 'verb';
  if (/^(a|an|the|someone|something|one|a group|a person|a place)\b/.test(clean)) return 'noun';
  if (
    /^(very|having|feeling|full of|able to|showing|ready to|likely to|made of|easy to|hard to|not |being |bright|calm|kind|brave|gentle|quick|quiet|careful|clever|eager|strong|tiny|huge)/.test(
      clean,
    )
  ) {
    return 'adj';
  }
  return 'other';
}

const STORYBOOK_LORE_COLLECTIBLES: readonly Collectible[] = COLLECTIBLES.filter((c) =>
  Boolean(c.lore && c.lore.zh && c.lore.en),
);

function buildStorybookLoreQuiz(col: Collectible, safeSeed: number): CritterPopQuiz | null {
  const lore = col.lore;
  if (!lore || !lore.zh || !lore.en || STORYBOOK_LORE_COLLECTIBLES.length < 2) return null;

  const startIdx = (safeSeed * 7 + 3) % STORYBOOK_LORE_COLLECTIBLES.length;
  const samePackFirst = STORYBOOK_LORE_COLLECTIBLES.find(
    (c, idx) =>
      idx >= startIdx &&
      c.id !== col.id &&
      c.packId === col.packId &&
      c.lore?.zh !== lore.zh &&
      c.lore?.en !== lore.en,
  );
  const distractor =
    samePackFirst ??
    STORYBOOK_LORE_COLLECTIBLES.find(
      (c) =>
        c.id !== col.id &&
        c.packId === col.packId &&
        c.lore?.zh !== lore.zh &&
        c.lore?.en !== lore.en,
    ) ??
    STORYBOOK_LORE_COLLECTIBLES.find(
      (c, idx) =>
        idx >= startIdx &&
        c.id !== col.id &&
        c.lore?.zh !== lore.zh &&
        c.lore?.en !== lore.en,
    ) ??
    STORYBOOK_LORE_COLLECTIBLES.find(
      (c) => c.id !== col.id && c.lore?.zh !== lore.zh && c.lore?.en !== lore.en,
    );

  if (!distractor?.lore) return null;

  const flip = safeSeed % 2 === 1;
  const useChinesePrompt = Math.floor(safeSeed / 2) % 2 === 0;

  if (useChinesePrompt) {
    // Cross-language matching: read Chinese title (with Zhuyin & zh-TW audio) → pick matching English encyclopedia fact (zero character-matching spoiler)
    const correctText = lore.en;
    const wrongText = distractor.lore.en;
    const choices: [string, string] = flip ? [wrongText, correctText] : [correctText, wrongText];
    return {
      id: `room-quiz-sb-zh-${col.id}-${safeSeed}`,
      subject: 'chinese',
      word: lore.zhName,
      zhuyin: lore.zhNameZhuyin,
      prompt: '🎨 繪本夥伴小百科：哪句英文介紹說的是這位夥伴？',
      speakText: lore.zhName,
      speakLang: 'zh-TW',
      choices,
      correctIndex: flip ? 1 : 0,
      tip: `🎨 ${lore.zhName}（${lore.originTag}）：${lore.zh}`,
      isStorybookTrivia: true,
    };
  }

  // Cross-language matching: read English title → pick matching Traditional Chinese encyclopedia fact
  const correctText = lore.zh;
  const wrongText = distractor.lore.zh;
  const choices: [string, string] = flip ? [wrongText, correctText] : [correctText, wrongText];
  return {
    id: `room-quiz-sb-en-${col.id}-${safeSeed}`,
    subject: 'english',
    word: col.name,
    prompt: '🎨 繪本夥伴小百科：哪句中文介紹說的是這位夥伴？',
    speakText: col.name,
    speakLang: 'en-US',
    choices,
    correctIndex: flip ? 1 : 0,
    tip: `🎨 ${col.name}（${lore.zhName} · ${lore.originTag}）：${lore.en}`,
    isStorybookTrivia: true,
  };
}

/**
 * Builds a fast, kid-friendly 2-choice pop quiz bubble from:
 * 1. Storybook Edition bilingual lore trivia (when interacting with one of the 96 Storybook buddies), or
 * 2. The player's weak/practiced English (with same-POS distractor matching) or Traditional Chinese words.
 * Lives in its own module so App.tsx can import critterCare state updaters without pulling
 * the full English & Chinese word catalogs into the eager entry chunk.
 */
export function buildCritterPopQuiz(
  player: PlayerState,
  seed: number = Date.now(),
  critterId?: string,
): CritterPopQuiz {
  const safeSeed = Math.abs(Math.floor(Number.isFinite(seed) ? seed : 1));

  // If the interacted room buddy is one of the 96 Storybook Edition collectibles, mix in bilingual lore trivia (~67%)
  if (critterId && safeSeed % 3 !== 2) {
    const col = getCollectibleById(critterId);
    if (col?.lore) {
      const sbQuiz = buildStorybookLoreQuiz(col, safeSeed);
      if (sbQuiz) return sbQuiz;
    }
  }

  const enWords = BUILTIN_WORD_SETS.flatMap((s) => s.words);
  const zhWords = BUILTIN_CHINESE_SETS.flatMap((s) => s.words);

  const enByWord = new Map(enWords.map((w) => [w.word.toLowerCase(), w]));
  const zhByWord = new Map(zhWords.map((w) => [w.word, w]));

  // Gather weak or practiced candidates first
  const candidates: { subject: 'english' | 'chinese'; key: string; score: number }[] = [];
  for (const rec of Object.values(player.wordMastery)) {
    if (rec.subjectId === 'english') {
      const hit = enByWord.get(rec.word.toLowerCase());
      if (hit) {
        candidates.push({
          subject: 'english',
          key: hit.word.toLowerCase(),
          score: rec.missed * 4 + (rec.srsLevel === 0 ? 2 : 1),
        });
      }
    } else if (rec.subjectId === 'chinese') {
      const hit = zhByWord.get(rec.word);
      if (hit) {
        candidates.push({
          subject: 'chinese',
          key: hit.word,
          score: rec.missed * 4 + (rec.srsLevel === 0 ? 2 : 1),
        });
      }
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  const topPool = candidates.slice(0, 12);

  let chosenSubject: 'english' | 'chinese';
  let chosenEn = enWords[safeSeed % enWords.length];
  let chosenZh = zhWords[safeSeed % zhWords.length];

  if (topPool.length > 0) {
    const picked = topPool[safeSeed % topPool.length];
    chosenSubject = picked.subject;
    if (picked.subject === 'english') {
      chosenEn = enByWord.get(picked.key) ?? chosenEn;
    } else {
      chosenZh = zhByWord.get(picked.key) ?? chosenZh;
    }
  } else {
    chosenSubject = safeSeed % 2 === 0 ? 'english' : 'chinese';
  }

  const flip = safeSeed % 2 === 1;

  if (chosenSubject === 'english') {
    const resolveEnglishWordPos = (w: (typeof enWords)[number]): InferredPos => {
      const pos = w.partOfSpeech?.toLowerCase();
      if (pos === 'verb') return 'verb';
      if (pos === 'noun') return 'noun';
      if (pos === 'adjective') return 'adj';
      return inferDefinitionPos(w.definition);
    };

    const targetPos = resolveEnglishWordPos(chosenEn);
    const startIdx = (safeSeed * 7 + 3) % enWords.length;

    const isValidDistractor = (w: (typeof enWords)[number], requireSamePos: boolean) =>
      w.word.toLowerCase() !== chosenEn.word.toLowerCase() &&
      w.definition.toLowerCase() !== chosenEn.definition.toLowerCase() &&
      (!requireSamePos || targetPos === 'other' || resolveEnglishWordPos(w) === targetPos);

    // Prefer same-POS distractors so choices cannot be guessed by grammar structure
    const distractor =
      enWords.find((w, idx) => idx >= startIdx && isValidDistractor(w, true)) ??
      enWords.find((w) => isValidDistractor(w, true)) ??
      enWords.find((w, idx) => idx >= startIdx && isValidDistractor(w, false)) ??
      enWords.find((w) => isValidDistractor(w, false)) ??
      enWords.find((w) => w.word.toLowerCase() !== chosenEn.word.toLowerCase())!;

    const correctText = chosenEn.definition;
    const wrongText = distractor.definition;
    const choices: [string, string] = flip ? [wrongText, correctText] : [correctText, wrongText];
    return {
      id: `room-quiz-en-${chosenEn.word}-${safeSeed}`,
      subject: 'english',
      word: chosenEn.word,
      prompt: `What does “${chosenEn.word}” mean?`,
      speakText: chosenEn.word,
      speakLang: 'en-US',
      choices,
      correctIndex: flip ? 1 : 0,
      tip: `${chosenEn.word} = ${chosenEn.definition} (${chosenEn.plainBridge})`,
    };
  }

  const startZhIdx = (safeSeed * 7 + 5) % zhWords.length;
  const distractorZh =
    zhWords.find(
      (w, idx) =>
        idx >= startZhIdx &&
        w.word !== chosenZh.word &&
        w.englishBridge.toLowerCase() !== chosenZh.englishBridge.toLowerCase() &&
        w.plainBridge !== chosenZh.plainBridge,
    ) ??
    zhWords.find(
      (w) =>
        w.word !== chosenZh.word &&
        w.englishBridge.toLowerCase() !== chosenZh.englishBridge.toLowerCase() &&
        w.plainBridge !== chosenZh.plainBridge,
    ) ??
    zhWords.find((w) => w.word !== chosenZh.word)!;

  const correctText = `${chosenZh.englishBridge}（${chosenZh.plainBridge}）`;
  const wrongText = `${distractorZh.englishBridge}（${distractorZh.plainBridge}）`;
  const choices: [string, string] = flip ? [wrongText, correctText] : [correctText, wrongText];
  return {
    id: `room-quiz-zh-${chosenZh.word}-${safeSeed}`,
    subject: 'chinese',
    word: chosenZh.word,
    zhuyin: chosenZh.zhuyin,
    prompt: `這個中文詞是什麼意思？`,
    speakText: chosenZh.word,
    speakLang: 'zh-TW',
    choices,
    correctIndex: flip ? 1 : 0,
    tip: `${chosenZh.word}：${chosenZh.plainBridge}（${chosenZh.englishBridge}）`,
  };
}
