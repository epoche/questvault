import { BUILTIN_CHINESE_SETS } from '../subjects/chinese/wordSets';
import { BUILTIN_WORD_SETS } from '../subjects/english/wordSets';
import type { PlayerState } from './types';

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
}

/**
 * Builds a fast, kid-friendly 2-choice pop quiz bubble from the player's weak/practiced
 * English or Traditional Chinese words (falling back cleanly to built-in sets).
 * Lives in its own module so App.tsx can import critterCare state updaters without pulling
 * the full English & Chinese word catalogs into the eager entry chunk.
 */
export function buildCritterPopQuiz(
  player: PlayerState,
  seed: number = Date.now(),
): CritterPopQuiz {
  const safeSeed = Math.abs(Math.floor(Number.isFinite(seed) ? seed : 1));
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
    const startIdx = (safeSeed * 7 + 3) % enWords.length;
    const distractor =
      enWords.find(
        (w, idx) =>
          idx >= startIdx &&
          w.word.toLowerCase() !== chosenEn.word.toLowerCase() &&
          w.definition.toLowerCase() !== chosenEn.definition.toLowerCase(),
      ) ??
      enWords.find(
        (w) =>
          w.word.toLowerCase() !== chosenEn.word.toLowerCase() &&
          w.definition.toLowerCase() !== chosenEn.definition.toLowerCase(),
      ) ??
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
