import { describe, expect, it } from 'vitest';
import { getCollectibleById } from '../src/core/packs';
import { buildChineseRun } from '../src/subjects/chinese/chineseEngine';
import { CHINESE_READING_QUESTS } from '../src/subjects/chinese/readingQuests';
import { PHASE11_CHINESE_READING_QUESTS } from '../src/subjects/chinese/readingQuestsPhase11';
import { BUILTIN_CHINESE_SETS } from '../src/subjects/chinese/wordSets';
import { PHASE11_CHINESE_SETS } from '../src/subjects/chinese/wordSetsPhase11';

const ZHUYIN_SYLLABLE_RE = /^˙?[ㄅ-ㄩ]+[ˊˇˋ]?$/;
const SIMPLIFIED_BAN_RE =
  /[国学发欢会时为这来进对动说点让给样觉题认谢们书读写听见实运变还连边远选达适迟遗]/;

function countHanChars(text: string): number {
  const m = text.match(/[\u4E00-\u9FFF]/g);
  return m ? m.length : 0;
}

describe('Phase 11C — Traditional Chinese Grade 2 & Grade 5 Expansion (100 Sets / 500 Words + 4 Tap-to-Read Quests)', () => {
  it('registers 20 new Chinese word sets (10 Grade 2 + 10 Grade 5 = 100 unique words) reaching 100 sets / 500 words with 1:1 MOE Zhuyin & zero Simplified', () => {
    expect(PHASE11_CHINESE_SETS).toHaveLength(20);
    expect(PHASE11_CHINESE_SETS.filter((s) => s.tier === 1)).toHaveLength(10);
    expect(PHASE11_CHINESE_SETS.filter((s) => s.tier === 4)).toHaveLength(10);
    expect(BUILTIN_CHINESE_SETS).toHaveLength(124);

    const totalWords = BUILTIN_CHINESE_SETS.reduce((acc, s) => acc + s.words.length, 0);
    expect(totalWords).toBe(620);

    const phase11Ids = new Set(PHASE11_CHINESE_SETS.map((s) => s.id));
    const priorWords = new Set<string>();
    for (const set of BUILTIN_CHINESE_SETS) {
      expect(getCollectibleById(set.emblemCollectibleId), `Invalid emblem on ${set.id}`).toBeDefined();
      if (!phase11Ids.has(set.id)) {
        for (const w of set.words) priorWords.add(w.word);
      }
    }

    const seenP11 = new Set<string>();
    for (const set of PHASE11_CHINESE_SETS) {
      expect(set.words).toHaveLength(5);
      expect(set.starterChips.length).toBeGreaterThanOrEqual(3);
      expect(SIMPLIFIED_BAN_RE.test(set.title), `Simplified in title: ${set.title}`).toBe(false);
      expect(SIMPLIFIED_BAN_RE.test(set.forgeScenario), `Simplified in forgeScenario: ${set.id}`).toBe(false);
      for (const chip of set.starterChips) {
        expect(SIMPLIFIED_BAN_RE.test(chip), `Simplified in starterChip: ${chip}`).toBe(false);
      }

      const run = buildChineseRun(set, () => 0.37);
      expect(run.sprintQuestions).toHaveLength(5);
      expect(run.upgradeQuestions).toHaveLength(3);

      for (const w of set.words) {
        expect(priorWords.has(w.word), `Phase 11C Chinese word collides with existing set: ${w.word}`).toBe(false);
        expect(seenP11.has(w.word), `Duplicate Chinese word in Phase 11C: ${w.word}`).toBe(false);
        seenP11.add(w.word);
        expect(w.tier).toBe(set.tier);

        // Strict 1-to-1 MOE Zhuyin alignment & valid Bopomofo syllables
        const syllables = w.zhuyin.trim().split(/\s+/);
        expect(syllables.length, `Zhuyin count mismatch for ${w.word}: ${w.zhuyin}`).toBe(countHanChars(w.word));
        for (const syl of syllables) {
          expect(ZHUYIN_SYLLABLE_RE.test(syl), `Invalid Zhuyin syllable "${syl}" on ${w.word}`).toBe(true);
        }

        // Zero Simplified Chinese anywhere
        const allText = `${w.word}${w.plainBridge}${w.contextSentence}${w.sprintSentence}${w.upgradeBefore ?? ''}${w.upgradePlainSpan ?? ''}${w.upgradeAfter ?? ''}`;
        expect(SIMPLIFIED_BAN_RE.test(allText), `Simplified Chinese found on ${w.word}`).toBe(false);

        // Fresh transfer sentence + strictly ONE blank + zero target word leak
        expect(w.contextSentence.split('___'), `Context blank count != 1 on ${w.word}`).toHaveLength(2);
        expect(w.sprintSentence.split('___'), `Sprint blank count != 1 on ${w.word}`).toHaveLength(2);
        expect(w.sprintSentence).not.toBe(w.contextSentence);
        expect(w.contextSentence.includes(w.word), `Context leaks ${w.word}`).toBe(false);
        expect(w.sprintSentence.includes(w.word), `Sprint leaks ${w.word}`).toBe(false);
        expect((w.upgradeBefore ?? '').includes(w.word), `upgradeBefore leaks ${w.word}`).toBe(false);
        expect((w.upgradePlainSpan ?? '').includes(w.word), `upgradePlainSpan leaks ${w.word}`).toBe(false);
        expect((w.upgradeAfter ?? '').includes(w.word), `upgradeAfter leaks ${w.word}`).toBe(false);
      }
    }
    expect(seenP11.size).toBe(100);
  });

  it('validates all 4 new Traditional Chinese tap-to-read Reading Quests (2 Grade 2 + 2 Grade 5) with exact 1-to-1 MOE sentencesZhuyin', () => {
    expect(PHASE11_CHINESE_READING_QUESTS).toHaveLength(4);
    expect(CHINESE_READING_QUESTS.length).toBeGreaterThanOrEqual(16);
    expect(PHASE11_CHINESE_READING_QUESTS.filter((r) => r.tier === 1)).toHaveLength(2);
    expect(PHASE11_CHINESE_READING_QUESTS.filter((r) => r.tier === 4)).toHaveLength(2);

    const seenSetIds = new Set<string>();
    for (const set of PHASE11_CHINESE_READING_QUESTS) {
      expect(seenSetIds.has(set.id)).toBe(false);
      seenSetIds.add(set.id);
      expect(getCollectibleById(set.emblemCollectibleId)).toBeDefined();
      expect(SIMPLIFIED_BAN_RE.test(set.title), `Simplified in reading set title: ${set.title}`).toBe(false);

      for (const p of set.passages) {
        expect(SIMPLIFIED_BAN_RE.test(p.title), `Simplified in passage title: ${p.title}`).toBe(false);
        expect(p.titleZhuyin).toBeTruthy();
        const titleSyl = p.titleZhuyin!.trim().split(/\s+/);
        expect(titleSyl.length, `titleZhuyin count mismatch on ${p.title}`).toBe(countHanChars(p.title));
        for (const s of titleSyl) {
          expect(ZHUYIN_SYLLABLE_RE.test(s), `Invalid title Zhuyin "${s}" on ${p.title}`).toBe(true);
        }

        expect(p.sentencesZhuyin).toBeTruthy();
        expect(p.sentencesZhuyin!.length).toBe(p.sentences.length);
        for (let i = 0; i < p.sentences.length; i += 1) {
          const sent = p.sentences[i];
          const zhuyin = p.sentencesZhuyin![i];
          expect(SIMPLIFIED_BAN_RE.test(sent), `Simplified in passage ${p.id} sentence ${i}`).toBe(false);
          const syls = zhuyin.trim().split(/\s+/);
          expect(
            syls.length,
            `1:1 Zhuyin mismatch on ${p.id} sentence ${i}: han=${countHanChars(sent)} vs syl=${syls.length}\n${sent}\n${zhuyin}`,
          ).toBe(countHanChars(sent));
          for (const s of syls) {
            expect(ZHUYIN_SYLLABLE_RE.test(s), `Invalid sentence Zhuyin "${s}" on ${p.id}`).toBe(true);
          }
        }

        expect(p.englishGist && p.englishGist.length > 20).toBe(true);
        for (const sv of p.spotlightVocab) {
          expect(SIMPLIFIED_BAN_RE.test(`${sv.word}${sv.hint}`), `Simplified in spotlightVocab ${sv.word}`).toBe(false);
          expect(sv.zhuyin).toBeTruthy();
          expect(sv.zhuyin!.trim().split(/\s+/).length).toBe(countHanChars(sv.word));
        }
        for (const q of p.questions) {
          expect(
            SIMPLIFIED_BAN_RE.test(`${q.prompt}${q.choices.join('')}${q.explanation}`),
            `Simplified in reading question ${q.id}`,
          ).toBe(false);
          expect(q.choices).toHaveLength(4);
          expect(new Set(q.choices).size).toBe(4);
          expect(q.correctIndex).toBeGreaterThanOrEqual(0);
          expect(q.correctIndex).toBeLessThan(4);
          if (q.choiceZhuyin) {
            expect(q.choiceZhuyin).toHaveLength(4);
            for (let ci = 0; ci < 4; ci += 1) {
              expect(q.choiceZhuyin[ci].trim().split(/\s+/).length).toBe(countHanChars(q.choices[ci]));
            }
          }
        }
      }
    }
  });
});
