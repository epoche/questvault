import { describe, expect, it } from 'vitest';
import { getWeakSpotRadar } from '../src/core/analytics';
import { createInitialPlayerState } from '../src/core/economy';
import { recordWordOutcome } from '../src/core/mastery';
import {
  buildMistakeClinicSession,
  countClinicPatients,
  summarizeClinicPatients,
} from '../src/core/mixedWarmupEngine';
import {
  applyLogicModuleCompletion,
  applyPartialClinicHealing,
  clearWeeklyMistakeEventsForQuest,
} from '../src/core/playerActions';
import { exportPlayerStateJson, importPlayerStateJson } from '../src/core/repository';
import { mergePlayerStates } from '../src/core/stateMerge';
import type { CustomWordSetRecord, PlayerState } from '../src/core/types';
import {
  buildHeritagePhoneticQuestionById,
  HERITAGE_PHONETIC_ITEMS,
} from '../src/subjects/chinese/heritagePhoneticsLab';
import { buildChineseListeningVocabRetestQuestions } from '../src/subjects/chinese/listeningEngine';
import {
  applyChineseListeningMistakeOutcomes,
  getChineseListeningMistakeStats,
  isChineseListeningMistakeActive,
} from '../src/subjects/chinese/listeningMistakeHelpers';
import { BUILTIN_CHINESE_SETS } from '../src/subjects/chinese/wordSets';
import { BUILTIN_WORD_SETS } from '../src/subjects/english/wordSets';
import { SCIENCE_EXPLORE_UNITS } from '../src/subjects/explore/scienceUnits';
import { BAR_MODEL_UNITS } from '../src/subjects/math/barModelEngine';
import {
  buildFactRoundFromKeys,
  buildWeakOnlyFactRound,
  getFactHeatmapKey,
  getRedMathFactStats,
  parseFactHeatmapKey,
  recordFactAttempt,
} from '../src/subjects/math/factFluencyEngine';

describe('All-Subjects Mistake Retest Optimization (Phases 1, 2A, 2B & 3)', () => {
  const TODAY = '2027-01-02';
  const YESTERDAY = '2027-01-01';
  const TODAY_ISO = '2027-01-02T12:00:00.000Z';
  const YESTERDAY_ISO = '2027-01-01T12:00:00.000Z';

  function buildRichMistakePlayer(): {
    player: PlayerState;
    enWordToday: string;
    enWordOld: string;
    zhWordToday: string;
    exploreUnitId: string;
    exploreQId: string;
    barModelUnitId: string;
  } {
    const enWordToday = BUILTIN_WORD_SETS[0].words[0].word;
    const enWordOld = BUILTIN_WORD_SETS[0].words[1].word;
    const zhWordToday = BUILTIN_CHINESE_SETS[0].words[0].word;
    const exploreUnit = SCIENCE_EXPLORE_UNITS[0];
    const exploreUnitId = exploreUnit.id;
    const exploreQId = exploreUnit.questions[0].id;
    const barModelUnitId = BAR_MODEL_UNITS[0].id;

    let player = createInitialPlayerState('Chloe');
    let wm = player.wordMastery;
    wm = recordWordOutcome(wm, {
      word: enWordToday,
      subjectId: 'english',
      tier: 3,
      outcome: 'missed',
      nowIso: TODAY_ISO,
    });
    wm = recordWordOutcome(wm, {
      word: enWordOld,
      subjectId: 'english',
      tier: 3,
      outcome: 'missed',
      nowIso: YESTERDAY_ISO,
    });
    wm = recordWordOutcome(wm, {
      word: zhWordToday,
      subjectId: 'chinese',
      tier: 3,
      outcome: 'missed',
      nowIso: TODAY_ISO,
    });
    wm = recordWordOutcome(wm, {
      word: `explore:${exploreUnitId}:${exploreQId}`,
      subjectId: 'chinese',
      tier: 3,
      outcome: 'missed',
      nowIso: TODAY_ISO,
    });

    // Add a red math fact (no timestamps on FactMasteryEntry)
    let mf = player.mathFactMastery;
    const key7x8 = getFactHeatmapKey(7, 8, 'multiplication');
    mf = recordFactAttempt(mf, key7x8, false, 4500);
    mf = recordFactAttempt(mf, key7x8, false, 5000);

    // Add Bar Model & Logic weeklyMistakeEvents (today + yesterday)
    player = {
      ...player,
      wordMastery: wm,
      mathFactMastery: mf,
      weeklyMistakeEvents: [
        {
          dateKey: YESTERDAY,
          weekKey: '2026-W53',
          missedAt: YESTERDAY_ISO,
          subjectTag: 'math',
          sourceQuestId: barModelUnitId,
          itemKey: 'q1',
          label: `Bar Model: ${BAR_MODEL_UNITS[0].title}`,
          tier: BAR_MODEL_UNITS[0].tier,
        },
        {
          dateKey: TODAY,
          weekKey: '2026-W53',
          missedAt: TODAY_ISO,
          subjectTag: 'math',
          sourceQuestId: barModelUnitId,
          itemKey: 'q2',
          label: `Bar Model: ${BAR_MODEL_UNITS[0].title}`,
          tier: BAR_MODEL_UNITS[0].tier,
        },
        {
          dateKey: TODAY,
          weekKey: '2026-W53',
          missedAt: TODAY_ISO,
          subjectTag: 'logic',
          sourceQuestId: 'logic-iso-cubes',
          itemKey: 'iso-cubes',
          label: '邏輯與空間：立體積木數數看',
          tier: 3,
        },
      ],
    };

    return {
      player,
      enWordToday,
      enWordOld,
      zhWordToday,
      exploreUnitId,
      exploreQId,
      barModelUnitId,
    };
  }

  // ── Phase 1: Mistake Clinic Subject Filter, Today Filter, Pinning, Partial Healing & Radar ──

  it('summarizeClinicPatients matches countClinicPatients and separates all 5 subjects + today counts accurately', () => {
    const { player } = buildRichMistakePlayer();
    const summary = summarizeClinicPatients(player, TODAY);
    const totalCount = countClinicPatients(player);

    expect(summary.total).toBe(totalCount);
    expect(summary.bySubject.english).toBe(2);
    expect(summary.bySubject.chinese).toBe(1);
    expect(summary.bySubject.explore).toBe(1);
    expect(summary.bySubject.math).toBe(2); // 1 red math fact + 1 Bar Model unit event
    expect(summary.bySubject.logic).toBe(1);

    // Truthful today filtering: enWordToday(1) + zhWordToday(1) + explore(1) + barModel(1, multi-event OR) + logic(1) = 5
    // Red math fact has no timestamp so it is NEVER fabricated as today!
    expect(summary.todayTotal).toBe(5);
    expect(summary.todayBySubject.english).toBe(1);
    expect(summary.todayBySubject.math).toBe(1);
    expect(summary.todayBySubject.chinese).toBe(1);
    expect(summary.todayBySubject.explore).toBe(1);
    expect(summary.todayBySubject.logic).toBe(1);
  });

  it('buildMistakeClinicSession filters by subjectFilter, todayOnly, prioritizeKey (including explore:<unitId>), and onlyKeys', () => {
    const { player, enWordToday, enWordOld, exploreUnitId } = buildRichMistakePlayer();

    // Subject filter: english only
    const enOnly = buildMistakeClinicSession(player, 12345, 10, {
      subjectFilter: 'english',
      todayKey: TODAY,
    });
    expect(enOnly.length).toBe(2);
    expect(enOnly.every((it) => it.subjectTag === 'english')).toBe(true);

    // Today filter + english -> only enWordToday
    const enToday = buildMistakeClinicSession(player, 12345, 10, {
      subjectFilter: 'english',
      todayOnly: true,
      todayKey: TODAY,
    });
    expect(enToday.length).toBe(1);
    expect(enToday[0].clinicKey).toBe(enWordToday.toLowerCase());

    // Pinning an older English word as Q1
    const pinnedOld = buildMistakeClinicSession(player, 12345, 10, {
      subjectFilter: 'english',
      prioritizeKey: enWordOld.toLowerCase(),
      todayKey: TODAY,
    });
    expect(pinnedOld[0].clinicKey).toBe(enWordOld.toLowerCase());

    // Pinning by Explore unit prefix (`explore:<unitId>`)
    const pinnedExplore = buildMistakeClinicSession(player, 12345, 10, {
      subjectFilter: 'all',
      prioritizeKey: `explore:${exploreUnitId}`,
      todayKey: TODAY,
    });
    expect(pinnedExplore[0].subjectTag).toBe('explore');
    expect(pinnedExplore[0].clinicKey?.startsWith(`explore:${exploreUnitId}:`)).toBe(true);

    // Post-round missed-only instant retest via `onlyKeys`
    const missedRetest = buildMistakeClinicSession(player, 12345, 10, {
      onlyKeys: [enWordOld.toLowerCase()],
      todayKey: TODAY,
    });
    expect(missedRetest.length).toBe(1);
    expect(missedRetest[0].clinicKey).toBe(enWordOld.toLowerCase());
  });

  it('collects customWordSets English & Chinese mistakes inside Mistake Clinic', () => {
    const customEn: CustomWordSetRecord = {
      id: 'custom-en-1',
      title: 'Week 5 Vocab',
      subjectId: 'english',
      createdAt: TODAY_ISO,
      words: [
        {
          word: 'zephyr',
          definition: 'a gentle mild breeze',
          example: 'A cool ___ blew across the meadow.',
        },
      ],
    };
    let player = createInitialPlayerState('Chloe');
    player = {
      ...player,
      customWordSets: [customEn],
      wordMastery: recordWordOutcome(player.wordMastery, {
        word: 'zephyr',
        subjectId: 'english',
        tier: 3,
        outcome: 'missed',
        nowIso: TODAY_ISO,
      }),
    };

    const items = buildMistakeClinicSession(player, 12345, 5, {
      subjectFilter: 'english',
      todayOnly: true,
      todayKey: TODAY,
    });
    expect(items.length).toBe(1);
    expect(items[0].clinicKey).toBe('zephyr');
  });

  it('applyPartialClinicHealing saves mid-round mastery healing & daily-capped tokens without polluting runHistory', () => {
    const { player, enWordToday } = buildRichMistakePlayer();
    const prevRunCount = player.runHistory.length;
    const prevTokens = player.tokens;

    const healed = applyPartialClinicHealing(
      player,
      [
        {
          correct: true,
          masteryRef: { kind: 'word', word: enWordToday, subjectId: 'english', tier: 3 },
        },
      ],
      TODAY,
      TODAY_ISO,
    );

    expect(healed.healedCount).toBe(1);
    expect(healed.tokensAwarded).toBeGreaterThan(0);
    expect(healed.state.tokens).toBe(prevTokens + healed.tokensAwarded);
    expect(healed.state.runHistory.length).toBe(prevRunCount);
  });

  it('getWeakSpotRadar separates explore from pure chinese and surfaces Bar Model & Logic with nativeLaunch', () => {
    const { player, zhWordToday, exploreUnitId, barModelUnitId } = buildRichMistakePlayer();

    const pureZh = getWeakSpotRadar(
      player.wordMastery,
      'chinese',
      10,
      false,
      player.spellingVerifiedWords,
      player.customWordSets,
      TODAY,
      player.weeklyMistakeEvents,
    );
    expect(pureZh.some((r) => r.word === zhWordToday)).toBe(true);
    expect(pureZh.every((r) => r.radarGroup !== 'explore')).toBe(true);

    const exploreOnly = getWeakSpotRadar(
      player.wordMastery,
      'explore',
      10,
      true,
      player.spellingVerifiedWords,
      player.customWordSets,
      TODAY,
      player.weeklyMistakeEvents,
    );
    expect(exploreOnly.length).toBe(1);
    expect(exploreOnly[0].radarGroup).toBe('explore');
    expect(exploreOnly[0].clinicKey).toBe(`explore:${exploreUnitId}`);
    expect(exploreOnly[0].missedToday).toBe(true);

    const mathRadar = getWeakSpotRadar(
      player.wordMastery,
      'math',
      10,
      true,
      player.spellingVerifiedWords,
      player.customWordSets,
      TODAY,
      player.weeklyMistakeEvents,
    );
    const bmRow = mathRadar.find((r) => r.nativeLaunch?.kind === 'bar-model');
    expect(bmRow).toBeDefined();
    expect(bmRow?.nativeLaunch).toEqual({ kind: 'bar-model', unitId: barModelUnitId });
    expect(bmRow?.missed).toBe(2);
    expect(bmRow?.missedToday).toBe(true);

    const logicRadar = getWeakSpotRadar(
      player.wordMastery,
      'logic',
      10,
      true,
      player.spellingVerifiedWords,
      player.customWordSets,
      TODAY,
      player.weeklyMistakeEvents,
    );
    expect(logicRadar.length).toBe(1);
    expect(logicRadar[0].radarGroup).toBe('logic');
    expect(logicRadar[0].nativeLaunch).toEqual({ kind: 'logic', moduleId: 'iso-cubes' });
    expect(logicRadar[0].missedToday).toBe(true);
  });

  // ── Phase 2A: Math Fact Fluency Weak-Only Blitz & Missed Retest ──

  it('getRedMathFactStats, buildWeakOnlyFactRound, and buildFactRoundFromKeys target exact red/missed facts', () => {
    let mastery: PlayerState['mathFactMastery'] = {};
    const redMul = getFactHeatmapKey(8, 7, 'multiplication');
    const redDiv = getFactHeatmapKey(6, 9, 'division');
    const greenMul = getFactHeatmapKey(2, 3, 'multiplication');

    mastery = recordFactAttempt(mastery, redMul, false, 4800);
    mastery = recordFactAttempt(mastery, redDiv, false, 5200);
    mastery = recordFactAttempt(mastery, greenMul, true, 1200);
    mastery = recordFactAttempt(mastery, greenMul, true, 1100);

    const stats = getRedMathFactStats(mastery);
    expect(stats.totalRedCount).toBe(2);
    expect(stats.multRedCount).toBe(1);
    expect(stats.divRedCount).toBe(1);
    expect(stats.redKeys).toContain(redMul);
    expect(stats.redKeys).toContain(redDiv);
    expect(parseFactHeatmapKey(redMul)).toEqual({ op: 'multiplication', a: 8, b: 7 });
    expect(parseFactHeatmapKey(redDiv)).toEqual({ op: 'division', a: 6, b: 9 });

    const weakRound = buildWeakOnlyFactRound(mastery, 12);
    expect(weakRound.length).toBe(2);
    expect(new Set(weakRound.map((q) => q.factKey))).toEqual(new Set([redMul, redDiv]));

    const exactRetest = buildFactRoundFromKeys([redDiv]);
    expect(exactRetest.length).toBe(1);
    expect(exactRetest[0].factKey).toBe(redDiv);
    expect(exactRetest[0].mode).toBe('division');
    expect(exactRetest[0].choices).toContain(exactRetest[0].correctAnswer);
  });

  // ── Phase 2B: Chinese Listening & Heritage Phonetics CRDT-Safe Mistake Loop ──

  it('tracks Chinese Listening & Heritage Phonetics mistakes independently, graduates cleanly, and merges CRDT-safely across devices', () => {
    const sampleVocab = BUILTIN_CHINESE_SETS[0].words[0].word;
    const samplePhonetic = HERITAGE_PHONETIC_ITEMS[0];

    let player = createInitialPlayerState('Chloe');

    // Miss 1 vocab word yesterday, 1 phonetic item today
    player = applyChineseListeningMistakeOutcomes(
      player,
      [{ key: sampleVocab, mode: 'vocab', correct: false, tier: 3 }],
      YESTERDAY_ISO,
    ).state;
    player = applyChineseListeningMistakeOutcomes(
      player,
      [
        {
          key: `hp:${samplePhonetic.id}`,
          mode: 'phonetics',
          itemId: samplePhonetic.id,
          correct: false,
          tier: 3,
        },
      ],
      TODAY_ISO,
    ).state;

    // Zero pollution of reading wordMastery
    expect(Object.keys(player.wordMastery)).toHaveLength(0);

    const statsBefore = getChineseListeningMistakeStats(player, TODAY);
    expect(statsBefore.totalCount).toBe(2);
    expect(statsBefore.todayCount).toBe(1);
    expect(statsBefore.todayEntries.map((e) => e.key)).toEqual([`hp:${samplePhonetic.id}`]);

    // Retest question builders reconstruct exact vocab & phonetic items
    const vocabQs = buildChineseListeningVocabRetestQuestions([sampleVocab]);
    expect(vocabQs.length).toBe(1);
    expect(vocabQs[0].targetWord.word).toBe(sampleVocab);
    expect(vocabQs[0].choices.some((c) => c.word === sampleVocab)).toBe(true);

    const phoneticQ = buildHeritagePhoneticQuestionById(samplePhonetic.id);
    expect(phoneticQ).not.toBeNull();
    expect(phoneticQ?.item.id).toBe(samplePhonetic.id);

    // Graduate vocab item on Device A later today
    const laterIso = '2027-01-02T15:00:00.000Z';
    const deviceA = applyChineseListeningMistakeOutcomes(
      player,
      [{ key: sampleVocab, mode: 'vocab', correct: true, tier: 3 }],
      laterIso,
    ).state;
    expect(isChineseListeningMistakeActive(deviceA.chineseListeningMistakes?.[sampleVocab])).toBe(
      false,
    );

    // CRDT merge with stale Device B (which still has vocab un-cleared from YESTERDAY) must NOT resurrect it!
    const merged = mergePlayerStates(deviceA, player).merged;
    expect(isChineseListeningMistakeActive(merged.chineseListeningMistakes?.[sampleVocab])).toBe(
      false,
    );
    expect(
      isChineseListeningMistakeActive(
        merged.chineseListeningMistakes?.[`hp:${samplePhonetic.id}`],
      ),
    ).toBe(true);

    // Re-missing the graduated vocab item even later reactivates it cleanly
    const reMissIso = '2027-01-03T10:00:00.000Z';
    const deviceC = applyChineseListeningMistakeOutcomes(
      merged,
      [{ key: sampleVocab, mode: 'vocab', correct: false, tier: 3 }],
      reMissIso,
    ).state;
    const mergedAgain = mergePlayerStates(merged, deviceC).merged;
    expect(isChineseListeningMistakeActive(mergedAgain.chineseListeningMistakes?.[sampleVocab])).toBe(
      true,
    );
    expect(mergedAgain.chineseListeningMistakes?.[sampleVocab]?.missedCount).toBe(2);

    // Export -> Import repository sanitization round-trip preserves chineseListeningMistakes
    const exported = exportPlayerStateJson(mergedAgain);
    const imported = importPlayerStateJson(exported);
    expect(imported.ok).toBe(true);
    if (imported.ok) {
      expect(imported.state.chineseListeningMistakes?.[sampleVocab]?.missedCount).toBe(2);
      expect(
        imported.state.chineseListeningMistakes?.[`hp:${samplePhonetic.id}`]?.itemId,
      ).toBe(samplePhonetic.id);
    }
  });

  // ── Phase 3: Bar Model & Logic & Spatial Auto-Clear on Independent Clean Pass ──

  it('auto-clears Logic & Bar Model weeklyMistakeEvents on independent >= 80% pass, but keeps them when guided or < 80%', () => {
    const { player, barModelUnitId } = buildRichMistakePlayer();

    // 1) Guided pass (100% but assisted) must NOT clear Logic weeklyMistakeEvents
    const guidedLogic = applyLogicModuleCompletion(player, 'iso-cubes', 5, 5, TODAY, TODAY_ISO, {
      assisted: true,
      zhTitle: '立體積木數數看',
    });
    expect(
      guidedLogic.state.weeklyMistakeEvents?.some((ev) => ev.sourceQuestId === 'logic-iso-cubes'),
    ).toBe(true);

    // 2) Independent pass with 3/5 (60% < 80%) must NOT clear Logic weeklyMistakeEvents
    const lowSoloLogic = applyLogicModuleCompletion(player, 'iso-cubes', 3, 5, TODAY, TODAY_ISO, {
      assisted: false,
      zhTitle: '立體積木數數看',
    });
    expect(
      lowSoloLogic.state.weeklyMistakeEvents?.some((ev) => ev.sourceQuestId === 'logic-iso-cubes'),
    ).toBe(true);

    // 3) Independent pass with 4/5 (80%) clears Logic weeklyMistakeEvents cleanly
    const passSoloLogic = applyLogicModuleCompletion(player, 'iso-cubes', 4, 5, TODAY, TODAY_ISO, {
      assisted: false,
      zhTitle: '立體積木數數看',
    });
    expect(
      passSoloLogic.state.weeklyMistakeEvents?.some((ev) => ev.sourceQuestId === 'logic-iso-cubes'),
    ).toBe(false);
    // Bar Model events remain untouched
    expect(
      passSoloLogic.state.weeklyMistakeEvents?.some((ev) => ev.sourceQuestId === barModelUnitId),
    ).toBe(true);

    // 4) clearWeeklyMistakeEventsForQuest clears Bar Model events cleanly
    const clearedBm = clearWeeklyMistakeEventsForQuest(passSoloLogic.state, [barModelUnitId]);
    expect(
      clearedBm.weeklyMistakeEvents?.some((ev) => ev.sourceQuestId === barModelUnitId),
    ).toBe(false);
  });

  // ── Layer 2 White-Box Audit Regressions (Bugs #1, #5, #6) ──

  it('audit regression #1: completeQuestRun preserves tier and suppresses ghost weeklyMistakeEvents when suppressFallbackMistakeEvent is true', async () => {
    const { completeQuestRun } = await import('../src/core/questCompletion');
    const base = {
      ...createInitialPlayerState('Chloe'),
      subjectTiers: { english: 4 as const, math: 4 as const, chinese: 4 as const },
    };
    // Playing G2 (tier 1) listening while baseline is G5 (tier 4): gradeDiff <= -2 => below-grade anti-farming (0x)
    const res = completeQuestRun(base, {
      subjectId: 'chinese',
      questSetId: 'zh-listening-t1',
      questSetTitle: '聽音辨字特訓 (第 1 階)',
      tier: 1,
      rawTokensEarned: 20,
      accuracyPct: 50,
      maxCombo: 2,
      todayKey: TODAY,
      runIdPrefix: 'zh-listen',
      wordOutcomes: [],
      suppressFallbackMistakeEvent: true,
      markDailySubject: true,
    });

    expect(res.awardedTokens).toBe(0);
    expect(res.state.runHistory[0]?.tier).toBe(1);
    expect(res.state.weeklyMistakeEvents ?? []).toHaveLength(0);
  });

  it('audit regression #5: mergePlayerStates bounds chineseListeningMistakes to 200 preserving active mistakes and rejects NaN/malformed fields', () => {
    expect(
      isChineseListeningMistakeActive({
        mode: 'vocab',
        missedCount: Number.NaN,
        lastMissedAt: TODAY_ISO,
      }),
    ).toBe(false);

    const localCleared: NonNullable<PlayerState['chineseListeningMistakes']> = {};
    for (let i = 0; i < 120; i += 1) {
      localCleared[`cleared-${i}`] = {
        mode: 'vocab',
        missedCount: 1,
        lastMissedAt: YESTERDAY_ISO,
        lastClearedAt: TODAY_ISO,
      };
    }
    const incomingActive: NonNullable<PlayerState['chineseListeningMistakes']> = {};
    for (let i = 0; i < 120; i += 1) {
      incomingActive[`active-${i}`] = {
        mode: 'vocab',
        missedCount: 2,
        lastMissedAt: TODAY_ISO,
      };
    }
    // Also inject a malformed lastClearedAt + NaN missedCount entry
    incomingActive['bad-clear'] = {
      mode: 'vocab',
      missedCount: 1,
      lastMissedAt: TODAY_ISO,
      lastClearedAt: 'not-a-valid-iso',
    };
    incomingActive['bad-nan'] = {
      mode: 'vocab',
      missedCount: Number.NaN,
      lastMissedAt: TODAY_ISO,
    };

    const devA: PlayerState = {
      ...createInitialPlayerState('Chloe'),
      chineseListeningMistakes: localCleared,
    };
    const devB: PlayerState = {
      ...createInitialPlayerState('Chloe'),
      chineseListeningMistakes: incomingActive,
    };

    const merged = mergePlayerStates(devA, devB).merged.chineseListeningMistakes ?? {};
    const keys = Object.keys(merged);
    expect(keys.length).toBeLessThanOrEqual(200);
    // All 120 active mistakes must survive over older cleared tombstones
    for (let i = 0; i < 120; i += 1) {
      expect(isChineseListeningMistakeActive(merged[`active-${i}`])).toBe(true);
    }
    expect(merged['bad-clear']?.lastClearedAt).toBeUndefined();
    expect(merged['bad-nan']).toBeUndefined();
  });

  it('audit regression #6: calculateFactFluencyRawTokens scales short retest/weak rounds proportionally while preserving 10-question payouts', async () => {
    const { calculateFactFluencyRawTokens } = await import('../src/subjects/math/factFluencyEngine');
    // Standard 10-question round unchanged
    expect(calculateFactFluencyRawTokens(10, 10)).toBe(20);
    expect(calculateFactFluencyRawTokens(9, 10)).toBe(20);
    expect(calculateFactFluencyRawTokens(7, 10)).toBe(15);
    expect(calculateFactFluencyRawTokens(5, 10)).toBe(10);
    expect(calculateFactFluencyRawTokens(4, 10)).toBe(0);
    // Short missed-retest / weak-only rounds scaled proportionally (no 1-click +20 farming)
    expect(calculateFactFluencyRawTokens(1, 1)).toBe(2);
    expect(calculateFactFluencyRawTokens(3, 3)).toBe(6);
    expect(calculateFactFluencyRawTokens(5, 5)).toBe(10);
    expect(calculateFactFluencyRawTokens(0, 1)).toBe(0);
  });
});
