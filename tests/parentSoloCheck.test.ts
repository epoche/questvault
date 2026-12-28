import { describe, expect, it } from 'vitest';
import { computeWeeklySnapshot, formatWeeklyReportText } from '../src/core/analytics';
import { createInitialPlayerState, getQuestRewardPolicy } from '../src/core/economy';
import { pickFocusRecommendation, resolveQuestLaunchAction } from '../src/core/focusPlanner';
import { getMasteryKey } from '../src/core/mastery';
import {
  buildParentActionAlerts,
  computeWeeklyGradeDistribution,
  toggleRunGuidedStatus,
} from '../src/core/parentSoloCheck';
import {
  applyExploreUnitCompletion,
  applyLogicModuleCompletion,
} from '../src/core/playerActions';
import { completeQuestRun } from '../src/core/questCompletion';
import {
  exportPlayerStateJson,
  importPlayerStateJson,
} from '../src/core/repository';
import { detectRunSignals, isSoloCheckableSubjectQuest } from '../src/core/soloCheck';
import { BUILTIN_CHAPTER_SERIES } from '../src/subjects/chinese/chapterStories';
import { ENGLISH_SPELLING_SETS } from '../src/subjects/english/spellingSets';

describe('Parent Corner Guided-vs-Solo Verification & Telemetry', () => {
  const TODAY = '2026-12-28';
  const NOW_ISO = '2026-12-28T10:00:00.000Z';

  it('guided completion preserves full tokens, avoids completedQuestSetIds, keeps SRS due, and queues pendingSoloChecks', () => {
    const base = createInitialPlayerState('Mia');
    const res = completeQuestRun(base, {
      subjectId: 'chinese',
      questSetId: 'zh-t2-tricky-homophone-1',
      questSetTitle: '高頻同音易錯字 1',
      completionField: 'completedQuestSetIds',
      rawTokensEarned: 50,
      accuracyPct: 100,
      maxCombo: 5,
      todayKey: TODAY,
      nowIso: NOW_ISO,
      assisted: true,
      tier: 2,
      durationSec: 480,
      zhuyinOn: true,
      wordsInSet: ['因為', '應該'],
      wordOutcomes: [
        { word: '因為', subjectId: 'chinese', tier: 2, outcome: 'clean' },
        { word: '應該', subjectId: 'chinese', tier: 2, outcome: 'clean' },
      ],
    });

    // Tokens & streak preserved for child encouragement
    expect(res.awardedTokens).toBe(50);
    expect(res.state.tokens).toBe(base.tokens + 50);

    // Not counted as solo-cleared, queued for independent solo verification
    expect(res.state.completedQuestSetIds).not.toContain('zh-t2-tricky-homophone-1');
    expect(res.state.pendingSoloChecks?.['zh-t2-tricky-homophone-1']).toBeDefined();
    expect(res.state.pendingSoloChecks?.['zh-t2-tricky-homophone-1']?.reason).toBe('guided');

    // Mastery exposure logged without inflating solo clean hits or SRS level
    const rec = res.state.wordMastery[getMasteryKey('因為', 'chinese')];
    expect(rec.seen).toBe(1);
    expect(rec.correctFirstTry).toBe(0);
    expect(rec.srsLevel).toBe(0);

    // RunSummary carries guided + telemetry fields
    const latestRun = res.state.runHistory[0];
    expect(latestRun.assisted).toBe(true);
    expect(latestRun.tier).toBe(2);
    expect(latestRun.durationSec).toBe(480);
    expect(latestRun.zhuyinOn).toBe(true);

    // Hero recommendation immediately surfaces the pending solo verification quest
    const heroRec = pickFocusRecommendation(res.state, 'chinese');
    expect(heroRec?.isSoloCheck).toBe(true);
    expect(heroRec?.badgeZh).toContain('獨立挑戰');

    // Reward policy grants 100% full-solo-check on the independent retry (even same day!)
    const retryPolicy = getQuestRewardPolicy(res.state, {
      questSetId: 'zh-t2-tricky-homophone-1',
      kind: 'static',
      subjectId: 'chinese',
      todayKey: TODAY,
    });
    expect(retryPolicy.tier).toBe('full-solo-check');
    expect(retryPolicy.multiplier).toBe(1);

    // Independent completion clears pendingSoloChecks, marks completed, and prevents 3rd same-day farming
    const soloRes = completeQuestRun(res.state, {
      subjectId: 'chinese',
      questSetId: 'zh-t2-tricky-homophone-1',
      questSetTitle: '高頻同音易錯字 1',
      completionField: 'completedQuestSetIds',
      rawTokensEarned: 50,
      accuracyPct: 90,
      maxCombo: 4,
      todayKey: TODAY,
      nowIso: '2026-12-28T11:00:00.000Z',
      assisted: false,
      tier: 2,
      durationSec: 95,
      zhuyinOn: false,
      wordsInSet: ['因為', '應該'],
      wordOutcomes: [
        { word: '因為', subjectId: 'chinese', tier: 2, outcome: 'clean' },
        { word: '應該', subjectId: 'chinese', tier: 2, outcome: 'clean' },
      ],
    });

    expect(soloRes.awardedTokens).toBe(50);
    expect(soloRes.state.pendingSoloChecks).toBeUndefined();
    expect(soloRes.state.completedQuestSetIds).toContain('zh-t2-tricky-homophone-1');
    expect(soloRes.state.wordMastery[getMasteryKey('因為', 'chinese')].srsLevel).toBe(1);

    // Same-day 3rd attempt is strictly capped at 0% practice
    const thirdPolicy = getQuestRewardPolicy(soloRes.state, {
      questSetId: 'zh-t2-tricky-homophone-1',
      kind: 'static',
      subjectId: 'chinese',
      todayKey: TODAY,
    });
    expect(thirdPolicy.tier).toBe('practice-0');
    expect(thirdPolicy.multiplier).toBe(0);
  });

  it('toggleRunGuidedStatus retroactively marks & unmarks a run without deducting tokens', () => {
    const base = createInitialPlayerState('Mia');
    const solo = completeQuestRun(base, {
      subjectId: 'chinese',
      questSetId: 'zh-t2-tricky-homophone-1',
      questSetTitle: '高頻同音易錯字 1',
      completionField: 'completedQuestSetIds',
      rawTokensEarned: 45,
      accuracyPct: 100,
      maxCombo: 5,
      todayKey: TODAY,
      nowIso: NOW_ISO,
      tier: 2,
      wordOutcomes: [{ word: '因為', subjectId: 'chinese', tier: 2, outcome: 'clean' }],
    }).state;

    const runId = solo.runHistory[0].id;
    const tokensBefore = solo.tokens;
    expect(solo.completedQuestSetIds).toContain('zh-t2-tricky-homophone-1');
    expect(solo.wordMastery[getMasteryKey('因為', 'chinese')].srsLevel).toBe(1);

    // Parent marks run as guided
    const marked = toggleRunGuidedStatus(solo, runId, NOW_ISO);
    expect(marked.tokens).toBe(tokensBefore); // Never deducts tokens!
    expect(marked.runHistory[0].assisted).toBe(true);
    expect(marked.completedQuestSetIds).not.toContain('zh-t2-tricky-homophone-1');
    expect(marked.pendingSoloChecks?.['zh-t2-tricky-homophone-1']).toBeDefined();
    expect(marked.wordMastery[getMasteryKey('因為', 'chinese')].srsLevel).toBe(0);

    // Parent unmarks back to solo
    const unmarked = toggleRunGuidedStatus(marked, runId, NOW_ISO);
    expect(unmarked.tokens).toBe(tokensBefore);
    expect(unmarked.runHistory[0].assisted).toBeUndefined();
    expect(unmarked.pendingSoloChecks).toBeUndefined();
    expect(unmarked.completedQuestSetIds).toContain('zh-t2-tricky-homophone-1');
  });

  it('detects Zhuyin, slow-pace, and fast-guessing signals plus weekly G2-G5 grade distribution', () => {
    const slowZh = detectRunSignals({
      id: 'r1',
      subjectId: 'chinese',
      questSetId: 'zh-t2-tricky-homophone-1',
      questSetTitle: '高頻同音易錯字 1',
      tokensEarned: 40,
      maxCombo: 4,
      accuracyPct: 100,
      completedAt: NOW_ISO,
      durationSec: 450,
      zhuyinOn: true,
    });
    expect(slowZh.zhuyinBadge).toBe('zhuyin-on');
    expect(slowZh.paceBadge).toBe('slow-maybe-assisted');
    expect(slowZh.durationLabel).toBe('7 分 30 秒');

    const fastGuess = detectRunSignals({
      id: 'r2',
      subjectId: 'chinese',
      questSetId: 'zh-t2-tricky-homophone-1',
      questSetTitle: '高頻同音易錯字 1',
      tokensEarned: 15,
      maxCombo: 1,
      accuracyPct: 40,
      completedAt: NOW_ISO,
      durationSec: 12,
      zhuyinOn: false,
    });
    expect(fastGuess.zhuyinBadge).toBe('hanzi-only');
    expect(fastGuess.paceBadge).toBe('fast-guessing');

    // Weekly grade distribution flags heavy low-grade farming for a Grade 4 student
    const p = createInitialPlayerState('Mia');
    p.activeTier = 3; // G4
    p.subjectTiers = { english: 3, math: 3, chinese: 3 };
    p.runHistory = [
      {
        id: 'g2-1',
        subjectId: 'chinese',
        questSetId: 'zh-t2-tricky-homophone-1',
        questSetTitle: '易錯1',
        tokensEarned: 30,
        maxCombo: 3,
        accuracyPct: 95,
        completedAt: NOW_ISO,
        tier: 1,
      },
      {
        id: 'g2-2',
        subjectId: 'english',
        questSetId: 'en-g2-set',
        questSetTitle: 'G2 Set',
        tokensEarned: 30,
        maxCombo: 3,
        accuracyPct: 100,
        completedAt: NOW_ISO,
        tier: 1,
      },
      {
        id: 'g2-3',
        subjectId: 'math',
        questSetId: 'math-g2-set',
        questSetTitle: 'G2 Math',
        tokensEarned: 30,
        maxCombo: 3,
        accuracyPct: 100,
        completedAt: NOW_ISO,
        tier: 1,
        assisted: true,
      },
      {
        id: 'g4-1',
        subjectId: 'english',
        questSetId: 'en-g4-set',
        questSetTitle: 'G4 Set',
        tokensEarned: 40,
        maxCombo: 5,
        accuracyPct: 85,
        completedAt: NOW_ISO,
        tier: 3,
      },
    ];

    const dist = computeWeeklyGradeDistribution(p, NOW_ISO);
    expect(dist.totalTaggedRuns).toBe(4);
    expect(dist.belowTargetRuns).toBe(3);
    expect(dist.belowTargetPct).toBe(75);
    expect(dist.mostlyBelowTarget).toBe(true);

    const snap = computeWeeklySnapshot(p, NOW_ISO);
    expect(snap.soloRuns).toBe(3);
    expect(snap.assistedRuns).toBe(1);
    expect(snap.soloAvgAccuracyPct).toBe(Math.round((95 + 100 + 85) / 3));

    const alerts = buildParentActionAlerts(p, NOW_ISO);
    expect(alerts.some((a) => a.id === 'low-grade-bias')).toBe(true);

    const report = formatWeeklyReportText(p, NOW_ISO);
    expect(report).toContain('獨立 3｜親子共學 1');
  });

  it('roundtrips & sanitizes new RunSummary telemetry and pendingSoloChecks in JSON backups', () => {
    const base = createInitialPlayerState('Mia');
    const guided = completeQuestRun(base, {
      subjectId: 'chinese',
      questSetId: 'zh-t2-tricky-homophone-1',
      questSetTitle: '高頻同音易錯字 1',
      completionField: 'completedQuestSetIds',
      rawTokensEarned: 40,
      accuracyPct: 90,
      maxCombo: 4,
      todayKey: TODAY,
      nowIso: NOW_ISO,
      assisted: true,
      tier: 2,
      durationSec: 125,
      zhuyinOn: false,
    }).state;

    const exported = exportPlayerStateJson(guided);
    const importedRes = importPlayerStateJson(exported);
    expect(importedRes.ok).toBe(true);
    if (!importedRes.ok) return;
    const imported = importedRes.state;
    expect(imported.runHistory[0].assisted).toBe(true);
    expect(imported.runHistory[0].tier).toBe(2);
    expect(imported.runHistory[0].durationSec).toBe(125);
    expect(imported.runHistory[0].zhuyinOn).toBe(false);
    expect(imported.pendingSoloChecks?.['zh-t2-tricky-homophone-1']?.reason).toBe('guided');

    // Tampered payload sanitization
    const tampered = JSON.parse(exported);
    tampered.runHistory[0].durationSec = 999999;
    tampered.runHistory[0].tier = 99;
    tampered.pendingSoloChecks.bad = { questSetId: '', subjectId: 'hack', addedAt: 'invalid' };
    const sanitizedRes = importPlayerStateJson(JSON.stringify(tampered));
    expect(sanitizedRes.ok).toBe(true);
    if (!sanitizedRes.ok) return;
    const sanitized = sanitizedRes.state;
    expect(sanitized.runHistory[0].durationSec).toBe(7200);
    expect(sanitized.runHistory[0].tier).toBeUndefined();
    expect(sanitized.pendingSoloChecks?.['zh-t2-tricky-homophone-1']).toBeDefined();
    expect(sanitized.pendingSoloChecks?.bad).toBeUndefined();
  });

  it('blocks infinite Explore +35 token farming and Plan A already-completed guided bypass (Audit Bugs #1 & #2)', () => {
    // 1. Explore Lab: repeated guided runs on an uncompleted unit must NOT keep awarding uncapped +35
    const base = createInitialPlayerState('Mia');
    const exploreInput = {
      unitId: 'sci-g2-plants',
      unitTitle: '植物的成長',
      domain: 'science' as const,
      tier: 1 as const,
      firstTryCorrect: 5,
      totalQuestions: 6,
      outcomes: [{ questionId: 'q1', correct: true }],
      assisted: true,
      durationSec: 120,
      zhuyinOn: true,
    };
    const r1 = applyExploreUnitCompletion(base, exploreInput, TODAY, NOW_ISO);
    expect(r1.tokensAwarded).toBe(35);
    expect(r1.state.completedExploreUnitIds ?? []).not.toContain('sci-g2-plants');
    expect(r1.state.pendingSoloChecks?.['sci-g2-plants']).toBeDefined();

    // 2nd guided run same day routes through capped replay (+15), not uncapped +35
    const r2 = applyExploreUnitCompletion(r1.state, exploreInput, TODAY, '2026-12-28T10:15:00.000Z');
    expect(r2.tokensAwarded).toBe(15);
    expect(r2.state.completedExploreUnitIds ?? []).not.toContain('sci-g2-plants');

    // 2. Plan A static quest: solo pass -> guided replay MUST NOT re-queue pendingSoloChecks or unlock another 100% run
    const soloFirst = completeQuestRun(base, {
      subjectId: 'chinese',
      questSetId: 'zh-t2-tricky-homophone-1',
      questSetTitle: '高頻同音易錯字 1',
      completionField: 'completedQuestSetIds',
      rawTokensEarned: 50,
      accuracyPct: 100,
      maxCombo: 5,
      todayKey: TODAY,
      nowIso: NOW_ISO,
      tier: 2,
    }).state;

    const guidedReplay = completeQuestRun(soloFirst, {
      subjectId: 'chinese',
      questSetId: 'zh-t2-tricky-homophone-1',
      questSetTitle: '高頻同音易錯字 1',
      completionField: 'completedQuestSetIds',
      rawTokensEarned: 50,
      accuracyPct: 100,
      maxCombo: 5,
      todayKey: TODAY,
      nowIso: '2026-12-28T10:30:00.000Z',
      assisted: true,
      tier: 2,
    });
    expect(guidedReplay.awardedTokens).toBe(0);
    expect(guidedReplay.state.pendingSoloChecks).toBeUndefined();
    const policyAfter = getQuestRewardPolicy(guidedReplay.state, {
      questSetId: 'zh-t2-tricky-homophone-1',
      kind: 'static',
      subjectId: 'chinese',
      todayKey: TODAY,
    });
    expect(policyAfter.tier).toBe('practice-0');
    expect(policyAfter.multiplier).toBe(0);
  });

  it('toggleRunGuidedStatus preserves newer solo clears and never falsely completes failed Logic runs (Audit Bug #3)', () => {
    const base = createInitialPlayerState('Mia');
    // Older run (Run1) then newer passing solo run (Run2)
    const afterRun1 = completeQuestRun(base, {
      subjectId: 'chinese',
      questSetId: 'zh-t2-tricky-homophone-1',
      questSetTitle: '高頻同音易錯字 1',
      completionField: 'completedQuestSetIds',
      rawTokensEarned: 45,
      accuracyPct: 90,
      maxCombo: 4,
      todayKey: '2026-12-27',
      nowIso: '2026-12-27T10:00:00.000Z',
      tier: 2,
    }).state;
    const olderRunId = afterRun1.runHistory[0].id;

    const afterRun2 = completeQuestRun(afterRun1, {
      subjectId: 'chinese',
      questSetId: 'zh-t2-tricky-homophone-1',
      questSetTitle: '高頻同音易錯字 1',
      completionField: 'completedQuestSetIds',
      rawTokensEarned: 45,
      accuracyPct: 100,
      maxCombo: 5,
      todayKey: TODAY,
      nowIso: NOW_ISO,
      tier: 2,
    }).state;

    // Marking OLDER Run1 as guided must keep completedQuestSetIds intact because Run2 is a newer solo pass
    const toggledOld = toggleRunGuidedStatus(afterRun2, olderRunId, NOW_ISO);
    expect(toggledOld.completedQuestSetIds).toContain('zh-t2-tricky-homophone-1');
    expect(toggledOld.pendingSoloChecks).toBeUndefined();
    expect(toggledOld.runHistory.find((r) => r.id === olderRunId)?.assisted).toBe(true);

    // Failed Logic run (2/5 = 40% < 60%): toggling guided -> solo must NOT grant completedLogicModuleIds
    const failedLogic = applyLogicModuleCompletion(
      base,
      'cube-nets',
      2,
      5,
      TODAY,
      NOW_ISO,
      { assisted: true, tier: 3, durationSec: 80, zhTitle: '正方體展開圖' },
    ).state;
    expect(failedLogic.completedLogicModuleIds ?? []).not.toContain('cube-nets');
    expect(failedLogic.pendingSoloChecks?.['logic-cube-nets']?.title).toContain('正方體展開圖');

    const logicRunId = failedLogic.runHistory[0].id;
    const unmarkedFailed = toggleRunGuidedStatus(failedLogic, logicRunId, NOW_ISO);
    expect(unmarkedFailed.completedLogicModuleIds ?? []).not.toContain('cube-nets');
    expect(unmarkedFailed.pendingSoloChecks).toBeUndefined();
  });

  it('excludes ephemeral/non-launchable IDs from solo-check and resolves spelling/chapters/custom sets (Audit Bug #5)', () => {
    expect(isSoloCheckableSubjectQuest('math-fluency-mixed', 'math')).toBe(false);
    expect(isSoloCheckableSubjectQuest('zh-listening-t3', 'chinese')).toBe(false);
    expect(isSoloCheckableSubjectQuest('en-tricky-rematch', 'english')).toBe(false);
    expect(isSoloCheckableSubjectQuest('zh-srs-review', 'chinese')).toBe(false);
    expect(isSoloCheckableSubjectQuest('weekly-parent-review-zh', 'chinese')).toBe(false);
    expect(isSoloCheckableSubjectQuest('zh-t2-tricky-homophone-1', 'chinese')).toBe(true);

    // Custom English word set resolves when player is supplied
    const p = createInitialPlayerState('Mia');
    p.customWordSets = [
      {
        id: 'custom-en-demo',
        subjectId: 'english',
        title: 'Mom Weekly List',
        createdAt: NOW_ISO,
        words: [
          {
            word: 'lantern',
            definition: 'a glowing lamp you can carry',
            example: 'We held a bright lantern during the night walk.',
          },
        ],
      },
    ];
    expect(resolveQuestLaunchAction('custom-en-demo', p)?.kind).toBe('english-word');
    expect(resolveQuestLaunchAction(ENGLISH_SPELLING_SETS[0].id, p)?.kind).toBe('spelling-set');
    expect(resolveQuestLaunchAction(BUILTIN_CHAPTER_SERIES[0].episodes[0].id, p)?.kind).toBe(
      'chinese-chapter',
    );
  });
});
