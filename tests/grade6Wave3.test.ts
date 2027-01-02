import { describe, expect, it } from 'vitest';
import { getCollectibleById } from '../src/core/packs';
import type { ReadingSkillTag } from '../src/core/readingTypes';
import { SUBJECTS } from '../src/core/registry';
import { BUILTIN_FIGURATIVE_SETS, getFigurativeSetsByTier } from '../src/subjects/english/figurativeSets';
import { GRADE6_FIGURATIVE_SETS } from '../src/subjects/english/figurativeSetsGrade6';
import { ENGLISH_GRAMMAR_SETS, getEnglishGrammarSetsByTier } from '../src/subjects/english/grammarSets';
import { GRADE6_ENGLISH_GRAMMAR_SETS } from '../src/subjects/english/grammarSetsGrade6';
import { createPlacementSession, submitPlacementAnswer } from '../src/subjects/english/placement';
import { ENGLISH_READING_QUESTS, getEnglishReadingByTier } from '../src/subjects/english/readingQuests';
import { GRADE6_ENGLISH_READING_QUESTS } from '../src/subjects/english/readingQuestsGrade6';
import {
  buildEnglishRootBuilderQuestions,
  buildEnglishRootSprintQuestions,
} from '../src/subjects/english/rootEngine';
import { ENGLISH_ROOT_FAMILIES, getEnglishRootFamiliesByTier } from '../src/subjects/english/rootFamilies';
import { GRADE6_ENGLISH_ROOT_FAMILIES } from '../src/subjects/english/rootFamiliesGrade6';
import { buildEnglishRun } from '../src/subjects/english/runEngine';
import { BUILTIN_WORD_SETS, getTierWordCounts, getWordSetsByTier } from '../src/subjects/english/wordSets';
import { GRADE6_ENGLISH_SETS } from '../src/subjects/english/wordSetsGrade6';
import { evaluateWritingSubmission } from '../src/subjects/english/writingChecks';

const VALID_EN_SKILL_TAGS = new Set<ReadingSkillTag>([
  'Main Idea',
  'Inference',
  'Context Clues',
  'Figurative',
  'Key Details',
  'Text Features',
  "Author's Purpose",
  'Cause & Effect',
  'Character & Plot',
]);

const STRICT_SIMPLIFIED_RE =
  /[这为发点气让们个时说语读记纸练组线结银铁钟镜针课请访纺红蓝画体乐车马风鱼鸟龙龟爱学国来对关开见觉亲听头买卖边远进还过动写书贝飞长门问间电云欢从错认给谢样实产场厂广应庆历压厌厅厕厨厦双变叠叶叹吓吗员园圆图团围坚块坏坛坝坟坠垫垦墙声处备复够夸夹夺奋奖妆妇妈婴孙宁审宽宾宝么会乌篮辩办厉输决华丽]/;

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

describe('Grade 6 Wave 3 — English ELA Expansion (Word Sets, Reading, Grammar, Roots & Figurative)', () => {
  it('ships 12 Grade 6 English Word Sets (60 unique words -> 112 sets / 560 words) with zero collisions, zero leaks, and valid runs', () => {
    expect(SUBJECTS.find((s) => s.id === 'english')?.gradeTag).toBe('G2–G6');
    expect(GRADE6_ENGLISH_SETS).toHaveLength(12);
    expect(getWordSetsByTier(5)).toHaveLength(12);
    expect(BUILTIN_WORD_SETS).toHaveLength(112);

    const tierCounts = getTierWordCounts();
    expect(tierCounts[5]).toBe(60);
    const totalWords = Object.values(tierCounts).reduce((a, b) => a + b, 0);
    expect(totalWords).toBe(560);

    // Global word uniqueness across all 560 English words
    const allWords = new Set<string>();
    for (const set of BUILTIN_WORD_SETS) {
      for (const w of set.words) {
        const key = w.word.toLowerCase();
        expect(allWords.has(key), `Duplicate English word: ${w.word}`).toBe(false);
        allWords.add(key);
      }
    }

    for (const set of GRADE6_ENGLISH_SETS) {
      expect(set.tier).toBe(5);
      expect(set.subjectId).toBe('english');
      expect(getCollectibleById(set.emblemCollectibleId)).toBeDefined();
      expect(set.words).toHaveLength(5);
      expect((set.starterChips ?? []).length).toBeGreaterThanOrEqual(3);

      for (const w of set.words) {
        expect(w.tier).toBe(5);
        expect(w.contextSentence.split('___')).toHaveLength(2);
        expect(w.sprintSentence?.split('___')).toHaveLength(2);
        expect(w.sprintSentence).not.toBe(w.contextSentence);
        expect(w.contextSentence.toLowerCase().includes(w.word.toLowerCase())).toBe(false);
        expect((w.sprintSentence ?? '').toLowerCase().includes(w.word.toLowerCase())).toBe(false);
        expect(w.upgradeBefore).toBeTruthy();
        expect(w.upgradePlainSpan).toBeTruthy();
        expect(w.upgradeAfter).toBeTruthy();

        // Automated Stage 2 pre- and post-substitution sanity: zero adjacent duplicate words & valid a/an articles
        const preSentence = `${w.upgradeBefore}${w.upgradePlainSpan}${w.upgradeAfter}`;
        const postSentence = `${w.upgradeBefore}${w.word}${w.upgradeAfter}`;
        for (const [label, sent] of [
          ['pre-upgrade', preSentence],
          ['post-upgrade', postSentence],
        ] as const) {
          expect(
            /\b([a-z’']+)\s+\1\b/i.test(sent),
            `Adjacent duplicate word in ${w.word} (${label}): "${sent}"`,
          ).toBe(false);
          expect(
            /\ban\s+[bcdfgjklmnpqrstvwxyz]/i.test(sent),
            `"an" before consonant in ${w.word} (${label}): "${sent}"`,
          ).toBe(false);
          expect(
            /\ba\s+(?!uni|use|eur|one)[aeiou]/i.test(sent),
            `"a" before vowel in ${w.word} (${label}): "${sent}"`,
          ).toBe(false);
        }
      }

      // Run engine generates complete Stage 0/1/2/3 plan cleanly
      const run = buildEnglishRun(set, mulberry32(42));
      expect(run.spotlightWords).toHaveLength(5);
      expect(run.sprintQuestions).toHaveLength(5);
      expect(run.upgradeQuestions.length).toBeGreaterThanOrEqual(3);
      for (const q of run.sprintQuestions) {
        expect(q.choices).toHaveLength(4);
        expect(new Set(q.choices).size).toBe(4);
        expect(q.choices).toContain(q.correctWord);
      }

      // Verify starter chips block cheese & accept real continuations
      const targets = set.words.map((w) => w.word);
      for (const chip of set.starterChips ?? []) {
        expect(
          evaluateWritingSubmission(`${chip}${targets[0]}.`, targets, set.forgeScenario, set.starterChips).canUnlockChest,
          `Cheese passed in ${set.id}: ${chip}`,
        ).toBe(false);
        expect(
          evaluateWritingSubmission(
            `${chip}two clever scientists happily saw ${targets[0]} near the bright museum!`,
            targets,
            set.forgeScenario,
            set.starterChips,
          ).canUnlockChest,
          `Genuine failed in ${set.id}: ${chip}`,
        ).toBe(true);
      }
    }
  });

  it('ships 4 Grade 6 English Reading Quests (8 passages / 24 Qs -> 16+ total) with canonical skillTags and zero leaks', () => {
    expect(GRADE6_ENGLISH_READING_QUESTS).toHaveLength(4);
    expect(getEnglishReadingByTier(5).length).toBeGreaterThanOrEqual(4);
    expect(ENGLISH_READING_QUESTS.length).toBeGreaterThanOrEqual(16);

    const seenPIds = new Set<string>();
    const seenQIds = new Set<string>();
    for (const set of GRADE6_ENGLISH_READING_QUESTS) {
      expect(set.tier).toBe(5);
      expect(set.subjectId).toBe('english');
      expect(getCollectibleById(set.emblemCollectibleId)).toBeDefined();
      expect(set.passages).toHaveLength(2);
      for (const p of set.passages) {
        expect(seenPIds.has(p.id)).toBe(false);
        seenPIds.add(p.id);
        expect(p.sentences.length).toBeGreaterThanOrEqual(3);
        expect(p.spotlightVocab.length).toBeGreaterThanOrEqual(2);
        expect(p.questions).toHaveLength(3);
        for (const q of p.questions) {
          expect(seenQIds.has(q.id)).toBe(false);
          seenQIds.add(q.id);
          expect(VALID_EN_SKILL_TAGS.has(q.skillTag)).toBe(true);
          expect(q.choices).toHaveLength(4);
          expect(new Set(q.choices).size).toBe(4);
          expect(q.correctIndex).toBeGreaterThanOrEqual(0);
          expect(q.correctIndex).toBeLessThanOrEqual(3);
        }
      }
    }
    expect(seenPIds.size).toBe(8);
    expect(seenQIds.size).toBe(24);
  });

  it('ships 4 Grade 6 Grammar Repair Sets (20 Qs -> 20+ total) with exact single blank and spoken alignment', () => {
    expect(GRADE6_ENGLISH_GRAMMAR_SETS).toHaveLength(4);
    expect(getEnglishGrammarSetsByTier(5).length).toBeGreaterThanOrEqual(4);
    expect(ENGLISH_GRAMMAR_SETS.length).toBeGreaterThanOrEqual(20);

    const seenQIds = new Set<string>();
    for (const set of GRADE6_ENGLISH_GRAMMAR_SETS) {
      expect(set.tier).toBe(5);
      expect(getCollectibleById(set.emblemCollectibleId)).toBeDefined();
      expect(set.questions).toHaveLength(5);
      for (const q of set.questions) {
        expect(seenQIds.has(q.id)).toBe(false);
        seenQIds.add(q.id);
        expect(q.promptSentence.split('___')).toHaveLength(2);
        expect(q.promptSentence.replace('___', q.targetAnswer)).toBe(q.spokenFullSentence);
        expect(q.choices).toHaveLength(4);
        expect(new Set(q.choices).size).toBe(4);
        expect(q.choices[q.correctIndex]).toBe(q.targetAnswer);
      }
    }
    expect(seenQIds.size).toBe(20);
  });

  it('ships 4 Grade 6 Root Families (20 unique words -> 30 families / 150 words) and 3+ Grade 6 Figurative Sets', () => {
    expect(GRADE6_ENGLISH_ROOT_FAMILIES).toHaveLength(4);
    expect(getEnglishRootFamiliesByTier(5).length).toBeGreaterThanOrEqual(4);
    expect(ENGLISH_ROOT_FAMILIES).toHaveLength(30);

    const seenRootWords = new Set<string>();
    for (const fam of ENGLISH_ROOT_FAMILIES) {
      for (const item of fam.items) {
        const key = item.word.toLowerCase();
        expect(seenRootWords.has(key), `Duplicate root word: ${item.word}`).toBe(false);
        seenRootWords.add(key);
      }
    }
    expect(seenRootWords.size).toBe(150);

    for (const fam of GRADE6_ENGLISH_ROOT_FAMILIES) {
      expect(fam.tier).toBe(5);
      expect(getCollectibleById(fam.emblemCollectibleId)).toBeDefined();
      const buildQs = buildEnglishRootBuilderQuestions(fam);
      const sprintQs = buildEnglishRootSprintQuestions(fam);
      expect(buildQs).toHaveLength(5);
      expect(sprintQs).toHaveLength(5);
      for (const q of sprintQs) {
        expect(q.choices).toHaveLength(4);
        expect(new Set(q.choices.map((c) => c.word)).size).toBe(4);
        expect(q.choices.filter((c) => c.isCorrect)).toHaveLength(1);
      }
    }

    // Figurative sets
    expect(GRADE6_FIGURATIVE_SETS).toHaveLength(3);
    expect(getFigurativeSetsByTier(5).length).toBeGreaterThanOrEqual(3);
    expect(BUILTIN_FIGURATIVE_SETS.length).toBeGreaterThanOrEqual(15);

    for (const set of GRADE6_FIGURATIVE_SETS) {
      expect(set.tier).toBe(5);
      expect(getCollectibleById(set.emblemCollectibleId)).toBeDefined();
      expect(set.questions).toHaveLength(5);
      for (const q of set.questions) {
        expect(q.choices).toHaveLength(4);
        expect(new Set(q.choices).size).toBe(4);
        if (q.highlightPhrase) {
          expect(q.passage.includes(q.highlightPhrase), `Highlight missing in ${q.id}`).toBe(true);
        }
        expect(q.explanationEn.trim().length).toBeGreaterThan(15);
        expect(q.explanationZh.trim().length).toBeGreaterThan(10);
        expect(STRICT_SIMPLIFIED_RE.test(q.explanationZh)).toBe(false);
        expect(/[濕秘嚐佈佔]/.test(q.explanationZh), `Non-MOE char in ${q.id}`).toBe(false);
      }
    }
  });

  it('climbs to Tier 5 (Grade 6 Middle School Bridge) in English Placement on mastery across multiple seeds', () => {
    for (const seed of [7, 29, 103]) {
      let session = createPlacementSession(BUILTIN_WORD_SETS, mulberry32(seed));
      while (!session.completed && session.currentQuestion) {
        session = submitPlacementAnswer(session, session.currentQuestion.correctWord);
      }
      expect(session.recommendedTier).toBe(5);
      expect(session.recommendationReason).toContain('Grade 6');
    }
  });
});
