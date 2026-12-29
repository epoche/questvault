import { describe, expect, it } from 'vitest';
import { buildChineseArcadeQuestion } from '../src/core/arcadeQuestions';
import { buildChineseRun } from '../src/subjects/chinese/chineseEngine';
import {
  CONFUSABLE_DISTRACTORS,
  getConfusableDistractors,
  stripHanziSpoilerHint,
} from '../src/subjects/chinese/confusableDistractors';
import { buildChineseListeningSession } from '../src/subjects/chinese/listeningEngine';
import { BUILTIN_CHINESE_SETS } from '../src/subjects/chinese/wordSets';

// Accepted standard Taiwan variants that must NEVER be treated as wrong distractors
const FORBIDDEN_VALID_VARIANTS = new Set([
  '紀錄',
  '記錄',
  '須要',
  '清朗',
  '幽雅',
  '珮服',
  '璀燦',
  '斬新',
  '凜洌',
]);

describe('Chinese Confusable Proofreading & Listening Distractor Upgrades (12 sets / 60 words)', () => {
  const confusableSets = BUILTIN_CHINESE_SETS.filter((s) => s.shortTag === '易錯辨析');

  it('covers every single 易錯辨析 set (12 sets, 60 words) with 3 unique same-length Traditional distractors and exact-length typo spans', () => {
    expect(confusableSets.length).toBe(12);
    const totalWords = confusableSets.reduce((sum, s) => sum + s.words.length, 0);
    expect(totalWords).toBe(60);

    const allValidMultiCharWords = new Set(
      BUILTIN_CHINESE_SETS.flatMap((s) => s.words.map((w) => w.word)).filter(
        (w) => Array.from(w).length >= 2,
      ),
    );

    for (const set of confusableSets) {
      for (const entry of set.words) {
        const curated = CONFUSABLE_DISTRACTORS[entry.word];
        expect(curated, `Missing CONFUSABLE_DISTRACTORS for ${entry.word} (${set.id})`).toBeDefined();
        expect(curated.length).toBe(3);

        const uniqueSet = new Set(curated);
        expect(uniqueSet.size, `Duplicate distractors for ${entry.word}`).toBe(3);

        const targetLen = Array.from(entry.word).length;
        // Every 易錯辨析 word must use a same-length typo span (never a plain-Chinese definition)
        expect(
          entry.upgradePlainSpan,
          `Missing upgradePlainSpan for ${entry.word} (${set.id})`,
        ).toBeTruthy();
        expect(
          Array.from(entry.upgradePlainSpan!.trim()).length,
          `upgradePlainSpan length mismatch for ${entry.word}: "${entry.upgradePlainSpan}"`,
        ).toBe(targetLen);
        expect(
          entry.upgradePlainSpan!.trim(),
          `upgradePlainSpan must differ from target word ${entry.word}`,
        ).not.toBe(entry.word);

        for (const d of curated) {
          expect(Array.from(d).length, `Length mismatch: ${entry.word} vs ${d}`).toBe(targetLen);
          expect(d, `Distractor equals target: ${entry.word}`).not.toBe(entry.word);
          expect(
            d,
            `Distractor duplicates prompt typo span (${entry.upgradePlainSpan}) for ${entry.word}`,
          ).not.toBe(entry.upgradePlainSpan?.trim());
          expect(
            FORBIDDEN_VALID_VARIANTS.has(d),
            `Distractor ${d} is an accepted standard variant`,
          ).toBe(false);
          if (targetLen >= 2) {
            expect(
              allValidMultiCharWords.has(d),
              `Distractor ${d} collides with valid catalog word`,
            ).toBe(false);
          }
        }

        // getConfusableDistractors returns all 3 cleanly
        const resolved = getConfusableDistractors(entry.word, entry.upgradePlainSpan, 3);
        expect(resolved).toHaveLength(3);
      }
    }
  });

  it('Stage 2 proofreading produces 4 high-similarity choices with hideChoiceZhuyin=true for all 12 易錯辨析 sets', () => {
    for (const set of confusableSets) {
      const plan = buildChineseRun(set, () => 0.37);
      expect(plan.upgradeQuestions.length).toBeGreaterThanOrEqual(3);
      const otherWordsInSet = new Set(set.words.map((w) => w.word));

      for (const q of plan.upgradeQuestions) {
        expect(q.isProofread).toBe(true);
        expect(q.hideChoiceZhuyin).toBe(true);
        expect(q.choices).toHaveLength(4);
        const choiceWords = q.choices.map((c) => c.word);
        expect(choiceWords).toContain(q.correctWord);
        expect(new Set(choiceWords).size).toBe(4);

        const targetLen = Array.from(q.correctWord).length;
        for (const cw of choiceWords) {
          expect(Array.from(cw).length).toBe(targetLen);
          // For multi-char words, no unrelated sibling from the same 5-word set should leak in
          if (targetLen >= 2 && cw !== q.correctWord) {
            expect(otherWordsInSet.has(cw)).toBe(false);
          }
        }
      }
    }
  });

  it('Listening engine uses curated confusable distractors for 易錯辨析 entries', () => {
    const g5Confusable = confusableSets.find((s) => s.id === 'zh-p11-g5-confusables');
    expect(g5Confusable).toBeDefined();
    const session = buildChineseListeningSession(4, [g5Confusable!], () => 0.25);
    expect(session.questions.length).toBe(8);

    const confusableQs = session.questions.filter(
      (q) => Boolean(CONFUSABLE_DISTRACTORS[q.targetWord.word]),
    );
    expect(confusableQs.length).toBeGreaterThanOrEqual(5);

    for (const q of confusableQs) {
      expect(q.choices).toHaveLength(4);
      const targetLen = Array.from(q.targetWord.word).length;
      const curatedPool = new Set([
        q.targetWord.word,
        q.targetWord.upgradePlainSpan ?? '',
        ...(CONFUSABLE_DISTRACTORS[q.targetWord.word] ?? []),
      ]);
      for (const c of q.choices) {
        expect(Array.from(c.word).length).toBe(targetLen);
        expect(curatedPool.has(c.word)).toBe(true);
      }
    }

    // Audit Bug #6 regression: audio-only listening must NEVER inject valid exact homophones (代領/待領/載)
    // and CONFUSABLE_DISTRACTORS uses Taiwan MOE standard 祕 (never variant 秘)
    expect(CONFUSABLE_DISTRACTORS['必需品']).toContain('祕需品');
    expect(JSON.stringify(CONFUSABLE_DISTRACTORS)).not.toContain('秘');
    const homophoneSet = confusableSets.find((s) => s.id === 'zh-t2-tricky-homophone-1');
    const deZaiSet = confusableSets.find((s) => s.id === 'zh-t2-tricky-de-zai');
    const audioSession = buildChineseListeningSession(2, [homophoneSet!, deZaiSet!], () => 0.19);
    for (const q of audioSession.questions) {
      const choiceWords = q.choices.map((c) => c.word);
      if (q.targetWord.word === '帶領') {
        expect(choiceWords).not.toContain('代領');
        expect(choiceWords).not.toContain('待領');
      }
      if (q.targetWord.word === '在' || q.targetWord.word === '再') {
        expect(choiceWords).not.toContain('載');
      }
    }
  });

  it('stripHanziSpoilerHint removes parenthetical character-shape spoilers from plainBridge', () => {
    expect(stripHanziSpoilerHint('說明原因（用「因」原因，不是「應」）', '因為')).toBe('說明原因');
    expect(
      stripHanziSpoilerHint('繼續努力更上一層樓（注意是「厲」不是「勵」！）', '再接再厲'),
    ).toBe('繼續努力更上一層樓');
    expect(stripHanziSpoilerHint('天空無雲出太陽（與太陽有關，日字旁「晴」）', '晴朗')).toBe(
      '天空無雲出太陽',
    );

    // Arcade questions never leak "用「因」" or "不是「應」" in subHint
    for (let i = 0; i < 40; i += 1) {
      const q = buildChineseArcadeQuestion(2, i, () => (i * 0.13) % 1);
      if (q.subHint) {
        expect(q.subHint).not.toMatch(/用「|不是「|注意是/);
      }
    }
  });
});
