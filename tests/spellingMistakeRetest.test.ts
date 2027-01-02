import { describe, expect, it } from 'vitest';
import { getWeakSpotRadar } from '../src/core/analytics';
import { createInitialPlayerState } from '../src/core/economy';
import { recordWordOutcome } from '../src/core/mastery';
import { completeQuestRun } from '../src/core/questCompletion';
import { exportPlayerStateJson, importPlayerStateJson } from '../src/core/repository';
import type { CustomSpellingSetRecord, CustomWordSetRecord } from '../src/core/types';
import {
  buildNeedReviewFocusSet,
  buildSpellingMistakeRetestItems,
  getGlobalSpellingFlagCounts,
} from '../src/subjects/english/spellingDiagnosticEngine';
import {
  buildPronouncerQueue,
  buildUnenrichedWordsAiPrompt,
} from '../src/subjects/english/spellingExamEngine';
import {
  applySpellingWordOutcomes,
  getSpellingNeedReviewStats,
  recordSpellingDiagnosticSessionFromItems,
  setSpellingWordFlag,
} from '../src/subjects/english/spellingStateHelpers';
import { BUILTIN_WORD_SETS } from '../src/subjects/english/wordSets';

describe('Spelling Bee Mistake Retest Engine & Dual-Track Separation', () => {
  const TODAY = '2027-01-02';
  const YESTERDAY = '2027-01-01';
  const TODAY_ISO = '2027-01-02T10:15:00.000Z';
  const YESTERDAY_ISO = '2027-01-01T10:15:00.000Z';

  it('graduates need-review words in 1 pass on blind keyboard / oral, and requires 2 consecutive passes on letter tiles', () => {
    let player = createInitialPlayerState('Chloe');

    // Miss two words today
    const missRes = applySpellingWordOutcomes(
      player,
      [
        { word: 'rhythm', firstTryCorrect: false },
        { word: 'island', firstTryCorrect: false },
      ],
      'daily-prep',
      TODAY_ISO,
      { todayKey: TODAY },
    );
    player = missRes.state;
    expect(player.spellingWordFlags?.rhythm).toBe('need-review');
    expect(player.spellingWordFlags?.island).toBe('need-review');

    // 1) Blind keyboard pass on 'rhythm' -> graduates immediately (1 pass), clears tileOnly, schedules SRS >= tomorrow
    const blindRes = applySpellingWordOutcomes(
      player,
      [{ word: 'rhythm', firstTryCorrect: true, usedTiles: false }],
      'mistake-retest',
      TODAY_ISO,
      { todayKey: TODAY },
    );
    expect(blindRes.graduatedWords).toEqual(['rhythm']);
    expect(blindRes.progressedWords).toEqual([]);
    expect(blindRes.state.spellingWordFlags?.rhythm).toBeUndefined();
    expect(blindRes.state.spellingVerifiedWords?.rhythm?.verified).toBe(true);
    expect(blindRes.state.spellingVerifiedWords?.rhythm?.tileOnly).toBeUndefined();
    expect((blindRes.state.spellingVerifiedWords?.rhythm?.nextReviewDate ?? '') > TODAY).toBe(true);

    // 2) Letter-tile 1st pass on 'island' -> stays need-review with consecutiveCorrect=1 & reported in progressedWords
    const tile1Res = applySpellingWordOutcomes(
      blindRes.state,
      [{ word: 'island', firstTryCorrect: true, usedTiles: true }],
      'mistake-retest',
      TODAY_ISO,
      { todayKey: TODAY },
    );
    expect(tile1Res.graduatedWords).toEqual([]);
    expect(tile1Res.progressedWords).toEqual(['island']);
    expect(tile1Res.state.spellingWordFlags?.island).toBe('need-review');
    expect(tile1Res.state.spellingVerifiedWords?.island?.verified).toBe(false);
    expect(tile1Res.state.spellingVerifiedWords?.island?.consecutiveCorrect).toBe(1);

    // 3) Letter-tile 2nd consecutive pass on 'island' -> graduates with tileOnly: true
    const tile2Res = applySpellingWordOutcomes(
      tile1Res.state,
      [{ word: 'island', firstTryCorrect: true, usedTiles: true }],
      'mistake-retest',
      TODAY_ISO,
      { todayKey: TODAY },
    );
    expect(tile2Res.graduatedWords).toEqual(['island']);
    expect(tile2Res.progressedWords).toEqual([]);
    expect(tile2Res.state.spellingWordFlags?.island).toBeUndefined();
    expect(tile2Res.state.spellingVerifiedWords?.island?.verified).toBe(true);
    expect(tile2Res.state.spellingVerifiedWords?.island?.tileOnly).toBe(true);
  });

  it('graduates a tile 1/2 word immediately if the child switches to blind keyboard or oral retest', () => {
    let player = createInitialPlayerState('Chloe');
    player = applySpellingWordOutcomes(
      player,
      [{ word: 'broccoli', firstTryCorrect: false }],
      'daily-prep',
      TODAY_ISO,
      { todayKey: TODAY },
    ).state;
    player = applySpellingWordOutcomes(
      player,
      [{ word: 'broccoli', firstTryCorrect: true, usedTiles: true }],
      'mistake-retest',
      TODAY_ISO,
      { todayKey: TODAY },
    ).state;
    expect(player.spellingWordFlags?.broccoli).toBe('need-review');

    const blindUpgrade = applySpellingWordOutcomes(
      player,
      [{ word: 'broccoli', firstTryCorrect: true, usedTiles: false }],
      'mistake-retest',
      TODAY_ISO,
      { todayKey: TODAY },
    );
    expect(blindUpgrade.graduatedWords).toEqual(['broccoli']);
    expect(blindUpgrade.state.spellingWordFlags?.broccoli).toBeUndefined();
    expect(blindUpgrade.state.spellingVerifiedWords?.broccoli?.tileOnly).toBeUndefined();
  });

  it('separates today misses from older accumulated misses and sorts today + highest missedCount first', () => {
    let player = createInitialPlayerState('Chloe');
    // Yesterday: miss 'calendar' twice, 'library' once
    player = applySpellingWordOutcomes(
      player,
      [
        { word: 'calendar', firstTryCorrect: false },
        { word: 'library', firstTryCorrect: false },
      ],
      'daily-prep',
      YESTERDAY_ISO,
      { todayKey: YESTERDAY },
    ).state;
    player = applySpellingWordOutcomes(
      player,
      [{ word: 'calendar', firstTryCorrect: false }],
      'daily-prep',
      YESTERDAY_ISO,
      { todayKey: YESTERDAY },
    ).state;
    // Today: miss 'awkward' once
    player = applySpellingWordOutcomes(
      player,
      [{ word: 'awkward', firstTryCorrect: false }],
      'daily-prep',
      TODAY_ISO,
      { todayKey: TODAY },
    ).state;

    const stats = getSpellingNeedReviewStats(player, TODAY);
    expect(stats.todayCount).toBe(1);
    expect(stats.totalCount).toBe(3);
    expect(stats.todayMissedKeys).toEqual(['awkward']);
    // Today first, then higher missedCount ('calendar' 2x before 'library' 1x)
    expect(stats.allNeedReviewKeys).toEqual(['awkward', 'calendar', 'library']);

    const todayBatch = buildSpellingMistakeRetestItems(player, {
      scope: 'today',
      todayKey: TODAY,
    });
    expect(todayBatch.effectiveScope).toBe('today');
    expect(todayBatch.items.map((i) => i.word)).toEqual(['awkward']);

    const allBatch = buildSpellingMistakeRetestItems(player, {
      scope: 'all',
      todayKey: TODAY,
    });
    expect(allBatch.effectiveScope).toBe('all');
    expect(allBatch.items.map((i) => i.word)).toEqual(['awkward', 'calendar', 'library']);

    // When checking on a future day with 0 misses today, scope='today' gracefully falls back to 'all'
    const fallbackBatch = buildSpellingMistakeRetestItems(player, {
      scope: 'today',
      todayKey: '2027-01-05',
    });
    expect(fallbackBatch.todayCount).toBe(0);
    expect(fallbackBatch.effectiveScope).toBe('all');
    expect(fallbackBatch.items).toHaveLength(3);
  });

  it('includes parent-imported custom 500-word school list mistakes in global counts, focus review, and mistake retest', () => {
    const customList: CustomSpellingSetRecord = {
      id: 'custom-school-bee-2027',
      title: '2027 School Official 500',
      kind: 'competition',
      createdAt: TODAY_ISO,
      words: [
        { word: 'xylophony', zhMeaning: '木琴聲' },
        { word: 'quasar', zhMeaning: '類星體' },
      ],
    };

    let player: import('../src/core/types').PlayerState = {
      ...createInitialPlayerState('Chloe'),
      customSpellingSets: [customList],
    };

    player = applySpellingWordOutcomes(
      player,
      [{ word: 'xylophony', firstTryCorrect: false }],
      'daily-prep',
      TODAY_ISO,
      { todayKey: TODAY },
    ).state;

    // Previously invisible in getGlobalSpellingFlagCounts & buildNeedReviewFocusSet!
    const globalCounts = getGlobalSpellingFlagCounts(player);
    expect(globalCounts.needReview).toBe(1);

    const focusSet = buildNeedReviewFocusSet(player, 'all', 8, 1);
    expect(focusSet).not.toBeNull();
    expect(focusSet?.items.map((i) => i.word)).toContain('xylophony');

    const retest = buildSpellingMistakeRetestItems(player, {
      scope: 'today',
      todayKey: TODAY,
    });
    expect(retest.items.map((i) => i.word)).toEqual(['xylophony']);
    expect(retest.items[0].zhMeaning).toBe('木琴聲');

    // Even if custom list is later deleted, fallback item prevents silent drop/crash
    const afterDelete = buildSpellingMistakeRetestItems(
      { ...player, customSpellingSets: [] },
      { scope: 'today', todayKey: TODAY },
    );
    expect(afterDelete.items.map((i) => i.word)).toEqual(['xylophony']);
  });

  it('filters legacy spelling-only English keys out of getWeakSpotRadar while preserving real reading weak spots', () => {
    let player = createInitialPlayerState('Chloe');
    const readingWord = BUILTIN_WORD_SETS[0].words[0].word;

    // Simulate legacy save where both a pure Spelling Bee word ('xylophony') and a reading word were in wordMastery
    let mastery = recordWordOutcome(player.wordMastery, {
      word: 'xylophony',
      subjectId: 'english',
      tier: 3,
      outcome: 'missed',
      nowIso: TODAY_ISO,
    });
    mastery = recordWordOutcome(mastery, {
      word: readingWord,
      subjectId: 'english',
      tier: 2,
      outcome: 'missed',
      nowIso: TODAY_ISO,
    });
    player = {
      ...player,
      wordMastery: mastery,
    };
    player = applySpellingWordOutcomes(
      player,
      [{ word: 'xylophony', firstTryCorrect: false }],
      'daily-prep',
      TODAY_ISO,
      { todayKey: TODAY },
    ).state;

    const filteredRadar = getWeakSpotRadar(
      player.wordMastery,
      'english',
      10,
      true,
      player.spellingVerifiedWords,
    );
    expect(filteredRadar.map((r) => r.word.toLowerCase())).toContain(readingWord.toLowerCase());
    expect(filteredRadar.map((r) => r.word.toLowerCase())).not.toContain('xylophony');
  });

  it('mistake-retest session settlement returns graduated & progressed lists without unlocking Bee level trophy certification', () => {
    let player = createInitialPlayerState('Chloe');
    player = applySpellingWordOutcomes(
      player,
      [
        { word: 'rhythm', firstTryCorrect: false },
        { word: 'island', firstTryCorrect: false },
      ],
      'daily-prep',
      TODAY_ISO,
      { todayKey: TODAY },
    ).state;

    const res = recordSpellingDiagnosticSessionFromItems(
      player,
      [{ word: 'rhythm' }, { word: 'island' }],
      {
        level: 'one-bee',
        mode: 'mistake-retest',
        outcomes: [
          { word: 'rhythm', firstTryCorrect: true, usedTiles: false },
          { word: 'island', firstTryCorrect: true, usedTiles: true },
        ],
        todayKey: TODAY,
        nowIso: TODAY_ISO,
      },
    );

    expect(res.newlyUnlockedTier).toBeNull();
    expect(res.certificationBonusAwarded).toBe(0);
    expect(res.graduatedWords).toEqual(['rhythm']);
    expect(res.progressedWords).toEqual(['island']);
  });

  it('tracks, persists, and exports hyphenated, multi-word, apostrophe, and 25-30 char custom school list words without dropping them', () => {
    const trickyCustomWords = [
      'cul-de-sac',
      'a cappella',
      "jack-o'-lantern",
      'electroencephalograph',
      'counterrevolutionaries',
    ];
    let player = createInitialPlayerState('Chloe');

    // Manual flag with curly apostrophe / en-dash still normalizes and persists
    player = setSpellingWordFlag(player, 'jack-o’-lantern', 'need-review');
    expect(player.spellingWordFlags?.["jack-o'-lantern"]).toBe('need-review');

    // Invalid keys remain rejected
    const unchanged = setSpellingWordFlag(player, 'bad key!', 'need-review');
    expect(unchanged.spellingWordFlags?.['bad key!']).toBeUndefined();

    // Missing all tricky custom words records need-review + lastMissedAt
    player = applySpellingWordOutcomes(
      player,
      trickyCustomWords.map((word) => ({ word, firstTryCorrect: false })),
      'daily-prep',
      TODAY_ISO,
      { todayKey: TODAY },
    ).state;

    const stats = getSpellingNeedReviewStats(player, TODAY);
    for (const w of trickyCustomWords) {
      expect(stats.todayMissedKeys).toContain(w);
    }

    // Export -> import JSON round-trip preserves every tricky custom key
    const exported = exportPlayerStateJson(player);
    const imported = importPlayerStateJson(exported);
    expect(imported.ok).toBe(true);
    if (!imported.ok) return;
    for (const w of trickyCustomWords) {
      expect(imported.state.spellingWordFlags?.[w]).toBe('need-review');
      expect(imported.state.spellingVerifiedWords?.[w]?.missedCount).toBe(1);
    }

    // AI enrichment prompt includes hyphenated & multi-word custom words
    const prompt = buildUnenrichedWordsAiPrompt(trickyCustomWords);
    expect(prompt).toContain('cul-de-sac');
    expect(prompt).toContain('a cappella');
    expect(prompt).toContain("jack-o'-lantern");
  });

  it('preserves Word Roots, Grammar Lab, Figurative Lab, and Custom WordSet weak spots in getWeakSpotRadar even when verified in Spelling Bee', () => {
    let player = createInitialPlayerState('Chloe');
    const customEnSets: CustomWordSetRecord[] = [
      {
        id: 'custom-en-sci',
        subjectId: 'english',
        title: 'Space Reading',
        createdAt: TODAY_ISO,
        words: [{ word: 'nebula', definition: 'a cloud of gas and dust in space' }],
      },
    ];
    let mastery = player.wordMastery;
    for (const w of ['perimeter', 'caught', 'camouflage', 'nebula', 'xylophony']) {
      mastery = recordWordOutcome(mastery, {
        word: w,
        subjectId: 'english',
        tier: 3,
        outcome: 'missed',
        nowIso: TODAY_ISO,
      });
    }
    player = { ...player, wordMastery: mastery, customWordSets: customEnSets };
    // Mark all 5 as verified in Spelling Bee so none of them appear in the Spelling Bee mistake card
    player = applySpellingWordOutcomes(
      player,
      ['perimeter', 'caught', 'camouflage', 'nebula', 'xylophony'].map((word) => ({
        word,
        firstTryCorrect: true,
        usedTiles: false,
      })),
      'daily-prep',
      TODAY_ISO,
      { todayKey: TODAY },
    ).state;

    const radar = getWeakSpotRadar(
      player.wordMastery,
      'english',
      10,
      true,
      player.spellingVerifiedWords,
      player.customWordSets,
    );
    const words = radar.map((r) => r.word.toLowerCase());
    expect(words).toContain('perimeter'); // Word Roots
    expect(words).toContain('caught'); // Grammar Lab
    expect(words).toContain('camouflage'); // Figurative Lab
    expect(words).toContain('nebula'); // Custom WordSet
    expect(words).not.toContain('xylophony'); // Pure Spelling Bee legacy key
  });

  it('logs exact missedItemKeys and preserves RunSummary.tier without polluting wordMastery on standard Spelling Bee completion', () => {
    const player = createInitialPlayerState('Chloe');
    const res = completeQuestRun(player, {
      subjectId: 'english',
      questSetId: 'en-spell-1',
      questSetTitle: 'Spelling Bee: Silent Letters',
      completionField: 'completedSpellingIds',
      rawTokensEarned: 25,
      accuracyPct: 80,
      maxCombo: 4,
      todayKey: TODAY,
      nowIso: TODAY_ISO,
      runIdPrefix: 'en-spell',
      tier: 2,
      wordsInSet: ['knight', 'thumb', 'castle', 'island', 'rhythm'],
      wordOutcomes: [],
      missedItemKeys: ['rhythm'],
    });

    expect(res.state.runHistory[0]?.tier).toBe(2);
    expect(res.state.wordMastery.rhythm).toBeUndefined();
    expect(res.state.weeklyMistakeEvents?.some((ev) => ev.itemKey === 'rhythm')).toBe(true);
  });

  it('prioritizes active need-review words (including deleted custom lists) ahead of historical verified trouble words in buildPronouncerQueue and buildNeedReviewFocusSet', () => {
    let player = createInitialPlayerState('Chloe');
    // Seed 25 already-verified historical trouble words so baseHistorical exceeds the queue cap
    const historicalWords = [
      'knight', 'castle', 'thumb', 'island', 'listen',
      'honest', 'answer', 'autumn', 'column', 'doubt',
      'crumb', 'wrist', 'gnat', 'gnome', 'knack',
      'kneel', 'knife', 'knock', 'knot', 'known',
      'lamb', 'limb', 'numb', 'palm', 'psalm',
    ];
    player = applySpellingWordOutcomes(
      player,
      historicalWords.map((word) => ({ word, firstTryCorrect: false })),
      'daily-prep',
      YESTERDAY_ISO,
      { todayKey: YESTERDAY },
    ).state;
    player = applySpellingWordOutcomes(
      player,
      historicalWords.map((word) => ({ word, firstTryCorrect: true, usedTiles: false })),
      'daily-prep',
      YESTERDAY_ISO,
      { todayKey: YESTERDAY },
    ).state;

    // Now miss a deleted custom-list word today ('xylophony')
    player = applySpellingWordOutcomes(
      player,
      [{ word: 'xylophony', firstTryCorrect: false }],
      'daily-prep',
      TODAY_ISO,
      { todayKey: TODAY },
    ).state;

    // Pronouncer weak-and-trouble queue MUST include active need-review 'xylophony' even with 25 historical trouble words
    const pronouncerQueue = buildPronouncerQueue(player, 'weak-and-trouble', 5, TODAY, 1);
    expect(pronouncerQueue.map((i) => i.word)).toContain('xylophony');

    // Focus review set ('all') MUST also resolve deleted custom-list fallback word
    const focusSet = buildNeedReviewFocusSet(player, 'all', 8, 1);
    expect(focusSet).not.toBeNull();
    expect(focusSet?.items.map((i) => i.word)).toContain('xylophony');
  });
});
