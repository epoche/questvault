import { describe, expect, it } from 'vitest';
import { createInitialPlayerState } from '../src/core/economy';
import {
  gradeLevelToDifficultyTier,
  instantiateExternalTemplate,
  TAIWAN_EXTERNAL_COURSE_TEMPLATES,
} from '../src/core/externalCourseTemplates';
import { getCollectibleById } from '../src/core/packs';
import { buildChineseRun } from '../src/subjects/chinese/chineseEngine';
import {
  createChinesePlacementSession,
  submitChinesePlacementAnswer,
} from '../src/subjects/chinese/chinesePlacement';
import { IDIOM_CONTEXT_SETS_GRADE6 } from '../src/subjects/chinese/idiomContextSetsGrade6';
import { buildChineseListeningSession } from '../src/subjects/chinese/listeningEngine';
import {
  BUILTIN_LOOK_ALIKE_SETS,
  getLookAlikeSetsByTier,
} from '../src/subjects/chinese/lookAlikeSets';
import { LOOK_ALIKE_SETS_GRADE6 } from '../src/subjects/chinese/lookAlikeSetsGrade6';
import {
  BUILTIN_MEASURE_IDIOM_SETS,
  getMeasureIdiomSetsByTier,
} from '../src/subjects/chinese/measureIdiomSets';
import {
  CHINESE_READING_QUESTS,
  getChineseReadingByTier,
} from '../src/subjects/chinese/readingQuests';
import { GRADE6_CHINESE_READING_QUESTS } from '../src/subjects/chinese/readingQuestsGrade6';
import {
  BUILTIN_CHINESE_SETS,
  getChineseSetsByTier,
  getChineseTierWordCounts,
} from '../src/subjects/chinese/wordSets';
import { GRADE6_CHINESE_SETS } from '../src/subjects/chinese/wordSetsGrade6';

const ZHUYIN_SYLLABLE_RE = /^˙?[ㄅ-ㄩ]+[ˊˇˋ]?$/;
const SIMPLIFIED_BAN_RE =
  /[国学发欢会时为这来进对动说点让给样觉题认谢们书读写听见实运变还连边远选达适迟遗]/;
const MOE_ORTHO_BAN_RE = /[濕秘嚐佈佔]/;

function countHanChars(text: string): number {
  const m = text.match(/[\u4E00-\u9FFF]/g);
  return m ? m.length : 0;
}

function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

describe('Grade 6 Wave 2 — Traditional Chinese (12 Word Sets, 4 Reading Quests, 4 Look-Alike, 3 Idiom Sets & OneStudy+ Pairing)', () => {
  it('validates all 12 Grade 6 Chinese vocabulary sets (60 unique words): 1:1 MOE Zhuyin, zero collisions, zero Simplified/non-MOE, anti-leakage', () => {
    expect(GRADE6_CHINESE_SETS).toHaveLength(12);
    expect(getChineseSetsByTier(5)).toHaveLength(24);
    expect(BUILTIN_CHINESE_SETS).toHaveLength(124);

    const counts = getChineseTierWordCounts();
    expect(counts[5]).toBe(120);

    const g6Ids = new Set(GRADE6_CHINESE_SETS.map((s) => s.id));
    const priorWords = new Set<string>();
    for (const set of BUILTIN_CHINESE_SETS) {
      if (!g6Ids.has(set.id)) {
        for (const w of set.words) priorWords.add(w.word);
      }
    }

    const seenG6 = new Set<string>();
    for (const set of GRADE6_CHINESE_SETS) {
      expect(set.tier).toBe(5);
      expect(set.words).toHaveLength(5);
      expect(set.starterChips.length).toBeGreaterThanOrEqual(3);
      expect(getCollectibleById(set.emblemCollectibleId), `Invalid emblem on ${set.id}`).toBeDefined();

      const headerBlob = `${set.title}${set.forgeScenario}${set.starterChips.join('')}`;
      expect(SIMPLIFIED_BAN_RE.test(headerBlob), `Simplified char in ${set.id} header`).toBe(false);
      expect(MOE_ORTHO_BAN_RE.test(headerBlob), `Non-MOE char in ${set.id} header`).toBe(false);

      const run = buildChineseRun(set, mulberry32(42));
      expect(run.sprintQuestions).toHaveLength(5);
      expect(run.upgradeQuestions).toHaveLength(3);
      for (const sq of run.sprintQuestions) {
        expect(sq.choices).toHaveLength(4);
        expect(new Set(sq.choices.map((c) => c.word)).size).toBe(4);
      }

      for (const w of set.words) {
        expect(priorWords.has(w.word), `Grade 6 word collides with existing catalog: ${w.word}`).toBe(false);
        expect(seenG6.has(w.word), `Duplicate Grade 6 word: ${w.word}`).toBe(false);
        seenG6.add(w.word);
        expect(w.tier).toBe(5);

        const syls = w.zhuyin.trim().split(/\s+/);
        expect(syls.length, `Zhuyin count mismatch on ${w.word}: ${w.zhuyin}`).toBe(countHanChars(w.word));
        for (const s of syls) {
          expect(ZHUYIN_SYLLABLE_RE.test(s), `Invalid Zhuyin "${s}" on ${w.word}`).toBe(true);
        }

        const allText = `${w.word}${w.plainBridge}${w.contextSentence}${w.sprintSentence}${w.upgradeBefore ?? ''}${w.upgradePlainSpan ?? ''}${w.upgradeAfter ?? ''}`;
        expect(SIMPLIFIED_BAN_RE.test(allText), `Simplified char on ${w.word}`).toBe(false);
        expect(MOE_ORTHO_BAN_RE.test(allText), `Non-MOE char on ${w.word}`).toBe(false);

        expect(w.contextSentence.split('___')).toHaveLength(2);
        expect(w.sprintSentence.split('___')).toHaveLength(2);
        expect(w.sprintSentence).not.toBe(w.contextSentence);
        expect(w.contextSentence.includes(w.word)).toBe(false);
        expect(w.sprintSentence.includes(w.word)).toBe(false);
        expect((w.upgradeBefore ?? '').includes(w.word)).toBe(false);
        expect((w.upgradePlainSpan ?? '').includes(w.word)).toBe(false);
        expect((w.upgradeAfter ?? '').includes(w.word)).toBe(false);
      }
    }
    expect(seenG6.size).toBe(60);
  });

  it('validates all 4 Grade 6 Reading Quests (8 passages / 24 questions) with strict 1:1 MOE sentencesZhuyin', () => {
    expect(GRADE6_CHINESE_READING_QUESTS).toHaveLength(4);
    expect(getChineseReadingByTier(5)).toHaveLength(5);
    expect(CHINESE_READING_QUESTS.length).toBeGreaterThanOrEqual(16);

    let totalPassages = 0;
    let totalQuestions = 0;

    for (const set of GRADE6_CHINESE_READING_QUESTS) {
      expect(set.tier).toBe(5);
      expect(getCollectibleById(set.emblemCollectibleId)).toBeDefined();

      for (const p of set.passages) {
        totalPassages += 1;
        expect(p.titleZhuyin).toBeTruthy();
        const tSyls = p.titleZhuyin!.trim().split(/\s+/);
        expect(tSyls.length, `titleZhuyin mismatch on ${p.title}`).toBe(countHanChars(p.title));
        for (const s of tSyls) {
          expect(ZHUYIN_SYLLABLE_RE.test(s), `Invalid title Zhuyin "${s}" on ${p.title}`).toBe(true);
        }

        expect(p.sentencesZhuyin?.length).toBe(p.sentences.length);
        for (let i = 0; i < p.sentences.length; i += 1) {
          const sent = p.sentences[i];
          const z = p.sentencesZhuyin![i];
          expect(SIMPLIFIED_BAN_RE.test(sent), `Simplified in ${p.id}:${i}`).toBe(false);
          expect(MOE_ORTHO_BAN_RE.test(sent), `Non-MOE in ${p.id}:${i}`).toBe(false);
          const syls = z.trim().split(/\s+/);
          expect(
            syls.length,
            `1:1 Zhuyin mismatch in ${p.id} sentence ${i}: han=${countHanChars(sent)} vs syl=${syls.length}\n${sent}\n${z}`,
          ).toBe(countHanChars(sent));
          for (const s of syls) {
            expect(ZHUYIN_SYLLABLE_RE.test(s), `Invalid sentence Zhuyin "${s}" in ${p.id}`).toBe(true);
          }
        }

        for (const sv of p.spotlightVocab) {
          expect(sv.zhuyin).toBeTruthy();
          expect(sv.zhuyin!.trim().split(/\s+/).length).toBe(countHanChars(sv.word));
        }

        for (const q of p.questions) {
          totalQuestions += 1;
          const qBlob = `${q.prompt}${q.choices.join('')}${q.explanation}`;
          expect(SIMPLIFIED_BAN_RE.test(qBlob)).toBe(false);
          expect(MOE_ORTHO_BAN_RE.test(qBlob)).toBe(false);
          expect(q.choices).toHaveLength(4);
          expect(new Set(q.choices).size).toBe(4);
          expect(q.correctIndex).toBeGreaterThanOrEqual(0);
          expect(q.correctIndex).toBeLessThan(4);
        }
      }
    }

    expect(totalPassages).toBe(8);
    expect(totalQuestions).toBe(24);
  });

  it('validates all 4 Grade 6 Look-Alike Hanzi sets (20 Qs) & 3 Idiom Context sets (15 Qs) with 1:1 MOE Zhuyin', () => {
    expect(LOOK_ALIKE_SETS_GRADE6).toHaveLength(4);
    expect(getLookAlikeSetsByTier(5)).toHaveLength(4);
    expect(BUILTIN_LOOK_ALIKE_SETS).toHaveLength(20);

    for (const set of LOOK_ALIKE_SETS_GRADE6) {
      expect(set.tier).toBe(5);
      expect(getCollectibleById(set.emblemCollectibleId)).toBeDefined();
      expect(set.twins).toHaveLength(3);
      expect(set.questions).toHaveLength(5);

      for (const q of set.questions) {
        expect(q.promptSentence.split('___')).toHaveLength(2);
        const promptSyls = q.promptZhuyin.trim().split(/\s+/);
        expect(
          promptSyls.length,
          `promptZhuyin mismatch in ${q.id}: han=${countHanChars(q.promptSentence)} vs syl=${promptSyls.length}`,
        ).toBe(countHanChars(q.promptSentence));
        for (const s of promptSyls) {
          expect(ZHUYIN_SYLLABLE_RE.test(s), `Invalid promptZhuyin "${s}" in ${q.id}`).toBe(true);
        }
        expect(q.choices).toHaveLength(4);
        expect(new Set(q.choices).size).toBe(4);
        expect(q.choices[q.correctIndex]).toBe(q.targetChar);
        expect(q.choiceZhuyins).toHaveLength(4);
        const blob = `${q.promptSentence}${q.spokenFullSentence}${q.explanation}`;
        expect(SIMPLIFIED_BAN_RE.test(blob)).toBe(false);
        expect(MOE_ORTHO_BAN_RE.test(blob)).toBe(false);
      }
    }

    expect(IDIOM_CONTEXT_SETS_GRADE6).toHaveLength(3);
    expect(getMeasureIdiomSetsByTier(5).length).toBeGreaterThanOrEqual(3);
    expect(BUILTIN_MEASURE_IDIOM_SETS.length).toBeGreaterThanOrEqual(27);

    for (const set of IDIOM_CONTEXT_SETS_GRADE6) {
      expect(set.tier).toBe(5);
      expect(getCollectibleById(set.emblemCollectibleId)).toBeDefined();
      expect(set.questions).toHaveLength(5);
      for (const q of set.questions) {
        expect(q.promptSentence.split('___')).toHaveLength(2);
        expect(q.choices).toHaveLength(4);
        expect(new Set(q.choices).size).toBe(4);
        expect(q.choices[q.correctIndex]).toBe(q.targetAnswer);
        expect(q.targetZhuyin.trim().split(/\s+/).length).toBe(countHanChars(q.targetAnswer));
        for (let ci = 0; ci < 4; ci += 1) {
          expect(
            q.choiceZhuyins[ci].trim().split(/\s+/).length,
            `choiceZhuyin mismatch in ${q.id} choice ${ci}: ${q.choices[ci]}`,
          ).toBe(countHanChars(q.choices[ci]));
        }
      }
    }
  });

  it('supports Tier 5 in Chinese Placement, Chinese Listening Fuzz (50 seeds), and OneStudy+ Grade 6 Chinese pairing', () => {
    // Chinese Placement climbs to Tier 5 on mastery
    let placement = createChinesePlacementSession(BUILTIN_CHINESE_SETS, mulberry32(7));
    while (!placement.completed && placement.currentQuestion) {
      placement = submitChinesePlacementAnswer(placement, placement.currentQuestion.correctWord);
    }
    expect(placement.recommendedTier).toBe(5);

    // Chinese Listening Quest Tier 5 fuzz across 50 seeds (400 questions)
    for (let seed = 1; seed <= 50; seed += 1) {
      const session = buildChineseListeningSession(5, BUILTIN_CHINESE_SETS, mulberry32(seed * 313));
      expect(session.questions).toHaveLength(8);
      for (const q of session.questions) {
        expect(q.choices).toHaveLength(4);
        expect(new Set(q.choices.map((c) => c.word)).size).toBe(4);
        expect(q.choices.filter((c) => c.isTarget)).toHaveLength(1);
      }
    }

    // OneStudy+ Grade 6 Chinese pairing across 南一 / 康軒 / 翰林 & generic tw-zh-g6-1
    const player = createInitialPlayerState('Chloe');
    const genericG6 = TAIWAN_EXTERNAL_COURSE_TEMPLATES.find((t) => t.id === 'tw-zh-g6-1')!;
    const genericTrack = instantiateExternalTemplate(genericG6, player, '2026-12-28T08:00:00Z');
    expect(genericTrack.lessons.every((l) => Boolean(l.pairedQuestSetId))).toBe(true);

    const naniG61 = TAIWAN_EXTERNAL_COURSE_TEMPLATES.find((t) => t.id === 'os115-nani-chinese-g6-1')!;
    const nani61Track = instantiateExternalTemplate(naniG61, player, '2026-12-28T08:00:00Z');
    expect(nani61Track.lessons.find((l) => l.title.includes('客至'))?.pairedQuestSetId).toBe(
      'zh-read-g6-poetry-friendship',
    );
    expect(nani61Track.lessons.find((l) => l.title.includes('火燒連環船'))?.pairedQuestSetId).toBe(
      'zh-read-g6-three-kingdoms',
    );

    const khG61 = TAIWAN_EXTERNAL_COURSE_TEMPLATES.find((t) => t.id === 'os115-kanghsuan-chinese-g6-1')!;
    const kh61Track = instantiateExternalTemplate(khG61, player, '2026-12-28T08:00:00Z');
    expect(kh61Track.lessons.find((l) => l.title.includes('空城計'))?.pairedQuestSetId).toBe(
      'zh-read-g6-three-kingdoms',
    );

    const hlG62 = TAIWAN_EXTERNAL_COURSE_TEMPLATES.find((t) => t.id === 'os115-hanlin-chinese-g6-2')!;
    const hl62Track = instantiateExternalTemplate(hlG62, player, '2026-12-28T08:00:00Z');
    expect(hl62Track.lessons.find((l) => l.title.includes('王戎辨苦李'))?.pairedQuestSetId).toBe(
      'zh-read-g6-classical-wits',
    );

    // Ensure ZERO G2-G5 Chinese templates are ever hijacked to any Tier 5 (Grade 6) Chinese quest
    const tier5ChineseIds = new Set<string>([
      ...GRADE6_CHINESE_SETS.map((s) => s.id),
      ...GRADE6_CHINESE_READING_QUESTS.map((s) => s.id),
      ...LOOK_ALIKE_SETS_GRADE6.map((s) => s.id),
      ...IDIOM_CONTEXT_SETS_GRADE6.map((s) => s.id),
    ]);
    const g2ToG5ChineseTemplates = TAIWAN_EXTERNAL_COURSE_TEMPLATES.filter(
      (t) => t.subjectId === 'chinese' && gradeLevelToDifficultyTier(t.gradeLevel) <= 4,
    );
    expect(g2ToG5ChineseTemplates.length).toBeGreaterThan(0);
    for (const tpl of g2ToG5ChineseTemplates) {
      const track = instantiateExternalTemplate(tpl, player, '2026-12-28T08:00:00Z');
      for (const lesson of track.lessons) {
        expect(
          lesson.pairedQuestSetId ? tier5ChineseIds.has(lesson.pairedQuestSetId) : false,
          `${tpl.gradeLevel} template ${tpl.id} lesson "${lesson.title}" was hijacked to Tier 5 quest ${lesson.pairedQuestSetId}`,
        ).toBe(false);
      }
    }
  });
});
