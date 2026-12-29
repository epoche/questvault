import { describe, expect, it } from 'vitest';
import { getCollectibleById } from '../src/core/packs';
import { ENGLISH_GRAMMAR_SETS } from '../src/subjects/english/grammarSets';
import { PHASE11_ENGLISH_GRAMMAR_SETS } from '../src/subjects/english/grammarSetsPhase11';
import { ENGLISH_READING_QUESTS } from '../src/subjects/english/readingQuests';
import { PHASE11_ENGLISH_READING_QUESTS } from '../src/subjects/english/readingQuestsPhase11';
import { BUILTIN_WORD_SETS } from '../src/subjects/english/wordSets';
import { PHASE11_ENGLISH_SETS } from '../src/subjects/english/wordSetsPhase11';
import { evaluateWritingSubmission } from '../src/subjects/english/writingChecks';

describe('Phase 11B — English ELA Grade 2 & Grade 5 Expansion (100 Sets / 500 Words + Reading + Grammar)', () => {
  it('registers 20 new English word sets (10 Grade 2 + 10 Grade 5 = 100 unique words) reaching 100 sets / 500 words', () => {
    expect(PHASE11_ENGLISH_SETS).toHaveLength(20);
    expect(PHASE11_ENGLISH_SETS.filter((s) => s.tier === 1)).toHaveLength(10);
    expect(PHASE11_ENGLISH_SETS.filter((s) => s.tier === 4)).toHaveLength(10);
    expect(BUILTIN_WORD_SETS).toHaveLength(112);

    const totalWords = BUILTIN_WORD_SETS.reduce((acc, s) => acc + s.words.length, 0);
    expect(totalWords).toBe(560);

    // Every single Phase 11B word must be globally unique and NOT collide with any prior set
    const priorWords = new Set<string>();
    const phase11Ids = new Set(PHASE11_ENGLISH_SETS.map((s) => s.id));
    for (const set of BUILTIN_WORD_SETS) {
      expect(getCollectibleById(set.emblemCollectibleId), `Invalid emblem on ${set.id}`).toBeDefined();
      if (!phase11Ids.has(set.id)) {
        for (const w of set.words) priorWords.add(w.word.toLowerCase());
      }
    }

    const seenP11 = new Set<string>();
    for (const set of PHASE11_ENGLISH_SETS) {
      expect(set.words).toHaveLength(5);
      expect((set.starterChips ?? []).length).toBeGreaterThanOrEqual(3);
      for (const w of set.words) {
        const lower = w.word.toLowerCase();
        expect(priorWords.has(lower), `Phase 11B word collides with existing set: ${w.word}`).toBe(false);
        expect(seenP11.has(lower), `Duplicate word inside Phase 11B: ${w.word}`).toBe(false);
        seenP11.add(lower);
        expect(w.tier).toBe(set.tier);

        // Fresh transfer sentence + zero target-word leak
        expect(w.contextSentence).toContain('___');
        expect(w.sprintSentence).toContain('___');
        expect(w.sprintSentence).not.toBe(w.contextSentence);

        const wordBoundary = new RegExp(`\\b${lower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
        expect(wordBoundary.test(w.contextSentence), `Context leaks ${w.word}`).toBe(false);
        expect(wordBoundary.test(w.sprintSentence ?? ''), `Sprint leaks ${w.word}`).toBe(false);
        expect(wordBoundary.test(w.definition), `Definition leaks ${w.word}`).toBe(false);
        expect(wordBoundary.test(w.plainBridge ?? ''), `Plain bridge leaks ${w.word}`).toBe(false);
        expect(
          wordBoundary.test(`${w.upgradeBefore}${w.upgradePlainSpan}${w.upgradeAfter}`),
          `Upgrade leaks ${w.word}`,
        ).toBe(false);
      }
    }
    expect(seenP11.size).toBe(100);
  });

  it('validates every Phase 11B English verb in writingChecks and blocks starter-chip cheesing across all 100 sets', () => {
    for (const set of PHASE11_ENGLISH_SETS) {
      const targetWords = set.words.map((w) => w.word);
      const chips = set.starterChips ?? [];
      // 1. Starter-chip cheese attempt (starter + target word + ".") must ALWAYS fail!
      for (const chip of chips) {
        const cheese = `${chip.trim()} ${targetWords[0]}.`;
        const res = evaluateWritingSubmission(cheese, targetWords, set.forgeScenario, chips);
        expect(res.canUnlockChest, `Cheese unexpectedly passed on ${set.id}: "${cheese}"`).toBe(false);
      }

      // 2. Every verb in Phase 11B must pass writingChecks across base, -s/-es, -ed, and -ing forms
      for (const w of set.words) {
        if (w.partOfSpeech !== 'verb') continue;
        const base = w.word.toLowerCase();
        const forms =
          base === 'nap'
            ? ['nap', 'naps', 'napped', 'napping']
            : base === 'skip'
              ? ['skip', 'skips', 'skipped', 'skipping']
              : [
                  base,
                  /(?:s|sh|ch|x|z|o)$/.test(base) ? `${base}es` : `${base}s`,
                  base.endsWith('e') ? `${base}d` : `${base}ed`,
                  base.endsWith('e') ? `${base.slice(0, -1)}ing` : `${base}ing`,
                ];
        for (const form of forms) {
          const cleanSentence = `The brave fifth graders always ${form} carefully together today.`;
          const res = evaluateWritingSubmission(cleanSentence, targetWords, set.forgeScenario, chips);
          expect(
            res.canUnlockChest,
            `New Phase 11B verb form "${form}" failed writingChecks in "${cleanSentence}" -> ${JSON.stringify(res.checks)}`,
          ).toBe(true);
        }
      }
    }

    // 3. Irregular plural & starter-chip main-verb regression checks (Audit #11 & #12)
    expect(
      evaluateWritingSubmission(
        'Our science class studied bright northern phenomena during winter camp.',
        ['phenomenon'],
      ).canUnlockChest,
    ).toBe(true);
    expect(
      evaluateWritingSubmission(
        'Along the Pacific coast, engineers design renewable energy systems for every town.',
        ['renewable'],
        undefined,
        ['Along the Pacific coast, engineers design '],
      ).canUnlockChest,
    ).toBe(true);
    expect(
      evaluateWritingSubmission(
        'Earth scientists closely monitor our biosphere every single season now.',
        ['biosphere'],
        undefined,
        ['Earth scientists closely monitor our '],
      ).canUnlockChest,
    ).toBe(true);
    expect(
      evaluateWritingSubmission(
        'To protect wildlife habitats, towns invest in renewable coastal wind turbine farms.',
        ['renewable'],
        undefined,
        ['To protect wildlife habitats, towns invest in '],
      ).canUnlockChest,
    ).toBe(true);
  });

  it('validates all 4 new English Reading Quests (2 Grade 2 + 2 Grade 5) and 4 new Grammar Repair sets', () => {
    expect(PHASE11_ENGLISH_READING_QUESTS).toHaveLength(4);
    expect(ENGLISH_READING_QUESTS.length).toBeGreaterThanOrEqual(16);
    expect(PHASE11_ENGLISH_READING_QUESTS.filter((r) => r.tier === 1)).toHaveLength(2);
    expect(PHASE11_ENGLISH_READING_QUESTS.filter((r) => r.tier === 4)).toHaveLength(2);

    const readingIds = new Set<string>();
    for (const set of ENGLISH_READING_QUESTS) {
      expect(readingIds.has(set.id), `Duplicate reading set id: ${set.id}`).toBe(false);
      readingIds.add(set.id);
      expect(getCollectibleById(set.emblemCollectibleId)).toBeDefined();
      for (const p of set.passages) {
        expect(p.sentences.length).toBeGreaterThanOrEqual(3);
        expect(p.questions.length).toBeGreaterThanOrEqual(3);
        for (const q of p.questions) {
          expect(q.choices).toHaveLength(4);
          expect(new Set(q.choices).size).toBe(4);
          expect(q.correctIndex).toBeGreaterThanOrEqual(0);
          expect(q.correctIndex).toBeLessThan(4);
        }
      }
    }

    expect(PHASE11_ENGLISH_GRAMMAR_SETS).toHaveLength(4);
    expect(ENGLISH_GRAMMAR_SETS.length).toBeGreaterThanOrEqual(20);
    expect(PHASE11_ENGLISH_GRAMMAR_SETS.filter((g) => g.tier === 1)).toHaveLength(2);
    expect(PHASE11_ENGLISH_GRAMMAR_SETS.filter((g) => g.tier === 4)).toHaveLength(2);

    const gramIds = new Set<string>();
    const qIds = new Set<string>();
    for (const set of ENGLISH_GRAMMAR_SETS) {
      expect(gramIds.has(set.id), `Duplicate grammar set id: ${set.id}`).toBe(false);
      gramIds.add(set.id);
      expect(getCollectibleById(set.emblemCollectibleId)).toBeDefined();
      expect(set.questions).toHaveLength(5);
      for (const q of set.questions) {
        expect(qIds.has(q.id), `Duplicate grammar question id: ${q.id}`).toBe(false);
        qIds.add(q.id);
        expect(q.promptSentence.split('___')).toHaveLength(2);
        expect(q.choices).toHaveLength(4);
        expect(new Set(q.choices).size).toBe(4);
        expect(q.choices[q.correctIndex]).toBe(q.targetAnswer);
        expect(q.promptSentence.replace('___', q.targetAnswer)).toBe(q.spokenFullSentence);
      }
    }
  });
});
