// @vitest-environment happy-dom
import React from 'react';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MotionGlobalConfig } from 'motion/react';
import { buildCritterPopQuiz, inferDefinitionPos } from '../src/core/critterPopQuiz';
import { createInitialPlayerState } from '../src/core/economy';
import {
  instantiateExternalTemplate,
  TAIWAN_EXTERNAL_COURSE_TEMPLATES,
} from '../src/core/externalCourseTemplates';
import { recordWordOutcome } from '../src/core/mastery';
import { CLASSIC_PACK_ZH_ALIASES, getClassicPackZhAlias } from '../src/core/packSearchAliases';
import { COLLECTIBLES, MYSTERY_PACKS } from '../src/core/packs';
import { ENGLISH_SPELLING_SETS, getAllSpellingItems, getSpellingItemLookup } from '../src/subjects/english/spellingSets';
import { SPELLING_SETS_HOMOPHONES } from '../src/subjects/english/spellingSetsHomophones';
import { splitSyllablesWithStress } from '../src/subjects/english/spellingTypes';
import { getSpellingZhMeaning } from '../src/subjects/english/spellingZhMeanings';
import { BUILTIN_WORD_SETS } from '../src/subjects/english/wordSets';
import { ExternalLessonCheckInModal } from '../src/ui/components/ExternalLessonCheckInModal';
import { MarketView } from '../src/ui/views/MarketView';
import { ParentSpellingRadar } from '../src/ui/views/parent/ParentSpellingRadar';
import { SpellingStudyListView } from '../src/ui/views/SpellingStudyListView';
import { VaultView } from '../src/ui/views/VaultView';

describe('Wave 4 — Spelling Bee Upgrades, Storybook Critter Pop Quiz, OneStudy+ Real Social Units & Classic Pack ZH Search', () => {
  beforeAll(() => {
    MotionGlobalConfig.skipAnimations = true;
  });

  afterAll(() => {
    MotionGlobalConfig.skipAnimations = false;
  });

  it('expands Spelling Bee to 92 sets / 460 unique words with upgraded Three Bee words, Homophone Twins, ZH meanings, and accurate stress index', () => {
    expect(ENGLISH_SPELLING_SETS).toHaveLength(92);
    expect(SPELLING_SETS_HOMOPHONES).toHaveLength(2);
    const items = getAllSpellingItems();
    expect(items).toHaveLength(460);

    const words = new Set(items.map((it) => it.word.toLowerCase()));
    expect(words.size).toBe(460);

    // 5 upgraded Three Bee words present & easy words replaced
    for (const w of ['chihuahua', 'ikebana', 'juggernaut', 'veranda', 'maharaja']) {
      expect(words.has(w), `Missing upgraded Three Bee word ${w}`).toBe(true);
      expect(getSpellingZhMeaning(w)).toBeTruthy();
    }
    // 10 homophone twins present with Chinese meanings & non-spoiler sentences
    for (const w of [
      'stationary',
      'stationery',
      'principle',
      'capitol',
      'capital',
      'complement',
      'compliment',
      'counsel',
      'council',
      'discreet',
    ]) {
      expect(words.has(w), `Missing homophone word ${w}`).toBe(true);
      expect(getSpellingZhMeaning(w)).toBeTruthy();
    }

    // Legacy meanings preserved safely for backward compatibility
    for (const legacy of ['siesta', 'haiku', 'cheetah', 'jungle', 'avatar']) {
      expect(getSpellingZhMeaning(legacy)).toBeTruthy();
    }

    // Every item's syllables join back to exact word and stressIndex is in-bounds
    for (const it of items) {
      expect(it.syllables.replace(/-/g, '').toLowerCase()).toBe(it.word.toLowerCase());
      expect(it.contextSentence).toContain('___');
      expect(new RegExp(`\\b${it.word}\\b`, 'i').test(it.contextSentence)).toBe(false);
      const { parts, stressIndex } = splitSyllablesWithStress(it.word, it.syllables);
      expect(parts.length).toBeGreaterThanOrEqual(1);
      expect(stressIndex).toBeGreaterThanOrEqual(0);
      expect(stressIndex).toBeLessThan(parts.length);
    }

    // Layer 2 regression: verify exact stressed syllable for audited tricky words
    const lookup = getSpellingItemLookup();
    const expectedStressedSyllables: Record<string, string> = {
      committee: 'mit',
      etiquette: 'et',
      guardian: 'guard',
      courteous: 'cour',
      questionnaire: 'naire',
      onomatopoeia: 'poe',
      chrysanthemum: 'san',
      guitar: 'tar',
      spaghetti: 'ghet',
      vocabulary: 'cab',
      photosynthesis: 'syn',
      perimeter: 'rim',
      ikebana: 'ba',
      chihuahua: 'hua',
      maharaja: 'ra',
    };
    for (const [word, expectedSyl] of Object.entries(expectedStressedSyllables)) {
      const item = lookup.get(word);
      expect(item, `Missing lookup word ${word}`).toBeTruthy();
      const { parts, stressIndex } = splitSyllablesWithStress(item!.word, item!.syllables);
      expect(parts[stressIndex], `Wrong stressed syllable for ${word}`).toBe(expectedSyl);
    }
  });

  it('supports Chinese reverse search (including placeholder examples) and renders primary stress markers in SpellingStudyListView', () => {
    render(
      React.createElement(SpellingStudyListView, {
        completedSpellingIds: [],
        wordMastery: {},
        customSpellingSets: [],
        onPracticeSet: () => {},
        onExit: () => {},
      }),
    );

    const search = screen.getByLabelText('Search spelling words, definitions, or sets');
    // Both placeholder examples ("海嘯", "花道") must match built-in words!
    fireEvent.change(search, { target: { value: '海嘯' } });
    expect(screen.getByText(/tsunami/i)).toBeTruthy();

    fireEvent.change(search, { target: { value: '日本花道' } });
    expect(screen.getByText(/ikebana/i)).toBeTruthy();
    const stressed = document.querySelector('[data-stressed-syllable="true"]');
    expect(stressed?.textContent).toBe('ˈba');
    cleanup();
  });

  it('generates bilingual Storybook lore trivia when popping a Storybook critter & matches real verb POS distractors', () => {
    const player = createInitialPlayerState('Mia');
    const storybookBuddy = COLLECTIBLES.find((c) => Boolean(c.lore))!;

    // Seeds 0 (ZH title -> EN fact) and 3 (EN title -> ZH fact): both satisfy seed % 3 !== 2
    const zhTrivia = buildCritterPopQuiz(player, 0, storybookBuddy.id);
    expect(zhTrivia.isStorybookTrivia).toBe(true);
    expect(zhTrivia.subject).toBe('chinese');
    expect(zhTrivia.zhuyin).toBe(storybookBuddy.lore!.zhNameZhuyin);
    expect(zhTrivia.choices[zhTrivia.correctIndex]).toBe(storybookBuddy.lore!.en);
    expect(new Set(zhTrivia.choices).size).toBe(2);

    const enTrivia = buildCritterPopQuiz(player, 3, storybookBuddy.id);
    expect(enTrivia.isStorybookTrivia).toBe(true);
    expect(enTrivia.subject).toBe('english');
    expect(enTrivia.choices[enTrivia.correctIndex]).toBe(storybookBuddy.lore!.zh);
    expect(new Set(enTrivia.choices).size).toBe(2);

    // Layer 2 regression: real BUILTIN_WORD_SETS verbs must get verb distractors via partOfSpeech
    const allEnWords = BUILTIN_WORD_SETS.flatMap((s) => s.words);
    const defToPos = new Map(allEnWords.map((w) => [w.definition, w.partOfSpeech]));
    const verbWord = allEnWords.find((w) => w.partOfSpeech === 'verb')!;
    const verbPlayer = {
      ...player,
      wordMastery: recordWordOutcome(player.wordMastery, {
        word: verbWord.word,
        subjectId: 'english',
        tier: 1,
        outcome: 'missed',
      }),
    };
    const verbQuiz = buildCritterPopQuiz(verbPlayer, 2);
    expect(verbQuiz.subject).toBe('english');
    expect(verbQuiz.word.toLowerCase()).toBe(verbWord.word.toLowerCase());
    const wrongDef = verbQuiz.choices[verbQuiz.correctIndex === 0 ? 1 : 0];
    expect(defToPos.get(wrongDef)).toBe('verb');

    // Same-POS inference sanity
    expect(inferDefinitionPos('To leap gracefully over a tall wooden fence.')).toBe('verb');
    expect(inferDefinitionPos('A gentle breeze blowing off the ocean.')).toBe('noun');
    expect(inferDefinitionPos('Very bright and sparkling in the morning sun.')).toBe('adj');
  });

  it('replaces all 16 KangHsuan & Hanlin Social Studies placeholders with accurate 108 units, pairs accurately, and surfaces G6 starterFlashcards', () => {
    const khHlSocial = TAIWAN_EXTERNAL_COURSE_TEMPLATES.filter(
      (t) => (t.publisher === 'kanghsuan' || t.publisher === 'hanlin') && t.subjectId === 'social',
    );
    expect(khHlSocial).toHaveLength(16);
    for (const tpl of khHlSocial) {
      for (const lesson of tpl.lessons) {
        expect(/^第\d+單元$/.test(lesson.title.trim()), `Bare placeholder in ${tpl.id}: ${lesson.title}`).toBe(false);
        expect(lesson.title.length).toBeGreaterThanOrEqual(7);
      }
    }

    const player = createInitialPlayerState('Mia');
    // Layer 2 regression: verify Hanlin g6-1 L3, g6-2 L1 & L3, and g5-2 L5 auto-pair accurately
    const hlG61 = TAIWAN_EXTERNAL_COURSE_TEMPLATES.find(
      (t) => t.publisher === 'hanlin' && t.subjectId === 'social' && t.gradeLevel === 'g6-1',
    )!;
    const hlG61Track = instantiateExternalTemplate(hlG61, player);
    expect(hlG61Track.lessons[2].pairedQuestSetId).toBe('soc-g6-postwar-economy');

    const hlG62 = TAIWAN_EXTERNAL_COURSE_TEMPLATES.find(
      (t) => t.publisher === 'hanlin' && t.subjectId === 'social' && t.gradeLevel === 'g6-2',
    )!;
    const hlG62Track = instantiateExternalTemplate(hlG62, player);
    expect(hlG62Track.lessons[0].pairedQuestSetId).toBe('soc-g6-world-cultures');
    expect(hlG62Track.lessons[2].pairedQuestSetId).toBe('soc-g6-global-sdgs');

    const hlG52 = TAIWAN_EXTERNAL_COURSE_TEMPLATES.find(
      (t) => t.publisher === 'hanlin' && t.subjectId === 'social' && t.gradeLevel === 'g5-2',
    )!;
    const hlG52Track = instantiateExternalTemplate(hlG52, player);
    expect(hlG52Track.lessons[4].pairedQuestSetId).toBe('soc-g6-advanced-maps-econ');

    // G5/G6 starterFlashcards exist AND render in ExternalLessonCheckInModal even on paired-quest lessons
    const g5Zh = TAIWAN_EXTERNAL_COURSE_TEMPLATES.find((t) => t.id === 'tw-zh-g5-1');
    const g6Soc = TAIWAN_EXTERNAL_COURSE_TEMPLATES.find((t) => t.id === 'tw-soc-g6-1')!;
    expect(g5Zh?.lessons.some((l) => (l.starterFlashcards?.length ?? 0) > 0)).toBe(true);
    expect(g6Soc.lessons.some((l) => (l.starterFlashcards?.length ?? 0) > 0)).toBe(true);

    const g6SocTrack = instantiateExternalTemplate(g6Soc, player);
    expect(g6SocTrack.lessons[0].pairedQuestSetId).toBe('soc-g6-japanese-era');
    expect(g6SocTrack.lessons[0].customFlashcards?.length).toBeGreaterThan(0);

    render(
      React.createElement(ExternalLessonCheckInModal, {
        course: g6SocTrack,
        lesson: g6SocTrack.lessons[0],
        onClose: () => {},
        onSubmitCheckIn: () => ({
          awardedTokens: 0,
          dailyCapReached: false,
          alreadyRewarded: false,
        }),
      }),
    );
    expect(screen.getByTestId('lesson-starter-flashcards').textContent).toContain('嘉南大圳');
    cleanup();
  });

  it('displays live 460-word total in ParentSpellingRadar (no hardcoded 450)', () => {
    const player = createInitialPlayerState('Mia');
    render(React.createElement(ParentSpellingRadar, { player }));
    expect(screen.getByTestId('parent-spelling-diagnostic-radar').textContent).toContain('（460 詞）');
    cleanup();
  });

  it('covers all 48 Classic Mystery Packs with Chinese search aliases and surfaces them in MarketView & VaultView', () => {
    const classicPacks = MYSTERY_PACKS.filter((p) => p.category !== 'storybook');
    expect(classicPacks).toHaveLength(48);
    expect(Object.keys(CLASSIC_PACK_ZH_ALIASES)).toHaveLength(48);
    for (const p of classicPacks) {
      expect(getClassicPackZhAlias(p.id).trim().length, `Missing ZH alias for ${p.id}`).toBeGreaterThan(2);
    }

    const player = createInitialPlayerState('Mia');
    render(
      React.createElement(MarketView, {
        player,
        onOpenPack: () => {},
        onGoToQuests: () => {},
      }),
    );
    const marketInput = screen.getByPlaceholderText(/Search packs or critters|搜尋卡包或角色/);
    fireEvent.change(marketInput, { target: { value: '恐龍' } });
    expect(screen.getByText('Dino Pack')).toBeTruthy();
    cleanup();

    const vaultPlayer = {
      ...player,
      vault: { ...player.vault, 'dino-baby-tricera': 1 },
    };
    render(
      React.createElement(VaultView, {
        player: vaultPlayer,
        onEquipAvatar: () => {},
        onSellDuplicate: () => {},
        onCraftShiny: () => {},
        onMeltForStarDust: () => {},
        onWishUnlock: () => false,
        onFuseFiveUp: () => null,
        onToggleFavorite: () => {},
      }),
    );
    const vaultInput = screen.getByLabelText('Search Vault collectibles');
    fireEvent.change(vaultInput, { target: { value: '恐龍' } });
    expect(screen.getByText(/Hatchling Tricera/i)).toBeTruthy();
    cleanup();
  });
});
