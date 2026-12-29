import { describe, expect, it } from 'vitest';
import {
  compute14DayTrend,
  formatWeeklyReportText,
  getWeakSpotRadar,
} from '../src/core/analytics';
import {
  awardExploreUnitRewards,
  awardMixedWarmupCompletion,
  createInitialPlayerState,
} from '../src/core/economy';
import {
  FOCUS_TRACK_CATALOG,
  pickFocusRecommendation,
  toggleFocusTrack,
} from '../src/core/focusPlanner';
import { recordWordOutcome } from '../src/core/mastery';
import {
  buildMistakeClinicSession,
  countClinicPatients,
} from '../src/core/mixedWarmupEngine';
import { getCollectibleById } from '../src/core/packs';
import { exportPlayerStateJson, importPlayerStateJson } from '../src/core/repository';
import {
  EXPLORE_UNIT_META_LIST,
  SOCIAL_EXPLORE_UNIT_IDS,
} from '../src/subjects/explore/exploreTypes';
import { SCIENCE_EXPLORE_UNITS } from '../src/subjects/explore/scienceUnits';
import {
  getSocialUnitById,
  getSocialUnitsByTier,
  SOCIAL_EXPLORE_UNITS,
} from '../src/subjects/explore/socialUnits';

const CJK_RE = /[\u4E00-\u9FFF]/g;
const ZHUYIN_SYLLABLE_RE = /^˙?[ㄅ-ㄩ]+[ˊˇˋ]?$/;
const SIMPLIFIED_ONLY_RE =
  /[国学发欢会时为这来进对动说点让给样觉题认谢们书读写听见实运变还连边远选达适迟遗电线灯丝极态压锈导热风车鱼鸟马虫树叶阳阴铁]/;

function countCjk(text: string): number {
  return (text.match(CJK_RE) ?? []).length;
}

describe('Phase 12B — Taiwan 108 Curriculum Social Studies Lab & Full-App Closed Loop', () => {
  it('contains 24 unique Social Studies units (G2:4, G3:4, G4:5, G5:5, G6:6) and keeps EXPLORE_UNIT_META_LIST 100% synced across all 49 units', () => {
    expect(SOCIAL_EXPLORE_UNITS).toHaveLength(24);
    expect(new Set(SOCIAL_EXPLORE_UNITS.map((u) => u.id)).size).toBe(24);
    expect(SOCIAL_EXPLORE_UNITS.map((u) => u.id)).toEqual([...SOCIAL_EXPLORE_UNIT_IDS]);

    expect(getSocialUnitsByTier(1)).toHaveLength(4);
    expect(getSocialUnitsByTier(2)).toHaveLength(4);
    expect(getSocialUnitsByTier(3)).toHaveLength(5);
    expect(getSocialUnitsByTier(4)).toHaveLength(5);
    expect(getSocialUnitsByTier(5)).toHaveLength(6);
    expect(getSocialUnitById('soc-g5-age-of-sail')?.title).toContain('大航海');
    expect(getSocialUnitById('soc-g6-global-sdgs')?.title).toContain('全球');
    expect(getSocialUnitById('soc-g4-prehistoric-taiwan')?.title).toContain('史前');
    expect(getSocialUnitById('soc-g6-constitution-crc')?.title).toContain('憲法');

    const all49 = [...SCIENCE_EXPLORE_UNITS, ...SOCIAL_EXPLORE_UNITS];
    expect(EXPLORE_UNIT_META_LIST).toHaveLength(49);
    expect(EXPLORE_UNIT_META_LIST.map((m) => [m.id, m.domain, m.tier, m.title])).toEqual(
      all49.map((u) => [u.id, u.domain, u.tier, u.title]),
    );
  });

  it('enforces exact 1:1 Taiwan MOE Zhuyin alignment, zero Simplified chars, MOE orthography, and valid choices across all 24 Social units / 144 questions', () => {
    let totalCards = 0;
    let totalQuestions = 0;

    for (const unit of SOCIAL_EXPLORE_UNITS) {
      expect(unit.domain).toBe('social');
      expect(getCollectibleById(unit.emblemCollectibleId)).toBeDefined();

      const titleSyls = unit.titleZhuyin.trim().split(/\s+/);
      expect(titleSyls.length, `titleZhuyin mismatch in ${unit.id}`).toBe(countCjk(unit.title));
      for (const s of titleSyls) {
        expect(ZHUYIN_SYLLABLE_RE.test(s), `invalid zhuyin "${s}" in ${unit.id} title`).toBe(true);
      }

      expect(unit.cards).toHaveLength(3);
      for (const [ci, card] of unit.cards.entries()) {
        totalCards += 1;
        expect(card.englishTerm.trim().length).toBeGreaterThan(2);

        const ctSyls = card.titleZhuyin.trim().split(/\s+/);
        expect(ctSyls.length, `card ${ci} titleZhuyin mismatch in ${unit.id}`).toBe(
          countCjk(card.title),
        );
        for (const s of ctSyls) {
          expect(ZHUYIN_SYLLABLE_RE.test(s), `invalid card title zhuyin "${s}" in ${unit.id}`).toBe(
            true,
          );
        }

        const kpSyls = card.keyPointZhuyin.trim().split(/\s+/);
        expect(kpSyls.length, `card ${ci} keyPointZhuyin mismatch in ${unit.id}`).toBe(
          countCjk(card.keyPoint),
        );
        for (const s of kpSyls) {
          expect(ZHUYIN_SYLLABLE_RE.test(s), `invalid keyPoint zhuyin "${s}" in ${unit.id}`).toBe(
            true,
          );
        }

        const cardBlob = `${card.title}${card.keyPoint}${card.visual.caption ?? ''}${card.visual.answerLabel ?? ''}`;
        expect(SIMPLIFIED_ONLY_RE.test(cardBlob), `simplified char in ${unit.id} card ${ci}`).toBe(
          false,
        );
        expect(cardBlob).not.toMatch(/[濕秘嚐佈佔]/);
      }

      expect(unit.questions).toHaveLength(6);
      expect(unit.questions.filter((q) => q.stage === 'sprint')).toHaveLength(4);
      expect(unit.questions.filter((q) => q.stage === 'detective')).toHaveLength(2);
      const qIdSet = new Set<string>();

      for (const q of unit.questions) {
        totalQuestions += 1;
        expect(qIdSet.has(q.id)).toBe(false);
        qIdSet.add(q.id);

        const pSyls = q.promptZhuyin.trim().split(/\s+/);
        expect(pSyls.length, `promptZhuyin mismatch in ${unit.id}:${q.id}`).toBe(
          countCjk(q.prompt),
        );
        for (const s of pSyls) {
          expect(ZHUYIN_SYLLABLE_RE.test(s), `invalid prompt zhuyin "${s}" in ${unit.id}:${q.id}`).toBe(
            true,
          );
        }

        expect(q.choices).toHaveLength(4);
        expect(new Set(q.choices.map((c) => c.trim())).size).toBe(4);
        expect([0, 1, 2, 3]).toContain(q.correctIndex);
        expect(q.explanation.trim().length).toBeGreaterThan(8);

        const qBlob = `${q.prompt}${q.choices.join('')}${q.explanation}${q.visual?.caption ?? ''}${q.visual?.answerLabel ?? ''}`;
        expect(SIMPLIFIED_ONLY_RE.test(qBlob), `simplified char in ${unit.id}:${q.id}`).toBe(false);
        expect(qBlob).not.toMatch(/[濕秘嚐佈佔]/);
      }
    }

    expect(totalCards).toBe(72);
    expect(totalQuestions).toBe(144);
  });

  it('closes the Mistake Clinic loop for missed Science & Social Explore questions and heals them on correct answer', () => {
    let player = createInitialPlayerState('Chloe');
    const nowIso = '2026-12-07T10:00:00.000Z';

    // Miss one Science question and one Social question
    player = {
      ...player,
      wordMastery: recordWordOutcome(
        recordWordOutcome(player.wordMastery, {
          word: 'explore:sci-g4-circuits:q1',
          subjectId: 'chinese',
          tier: 3,
          outcome: 'missed',
          nowIso,
        }),
        {
          word: 'explore:soc-g5-age-of-sail:q1',
          subjectId: 'chinese',
          tier: 4,
          outcome: 'missed',
          nowIso,
        },
      ),
    };

    expect(countClinicPatients(player)).toBe(2);

    const clinicItems = buildMistakeClinicSession(player, 20261207);
    expect(clinicItems).toHaveLength(2);
    expect(clinicItems.every((it) => it.subjectTag === 'explore')).toBe(true);
    expect(clinicItems.every((it) => Boolean(it.exploreVisual))).toBe(true);
    expect(clinicItems.every((it) => it.speakLang === 'zh-TW')).toBe(true);
    // Anti-spoiler: subHint must NOT leak unit title keywords like 電路 or 西班牙
    expect(clinicItems.every((it) => !/電路|西班牙/.test(it.subHint ?? ''))).toBe(true);
    // Wave 3 closed loop: Parent Weak-Spot Radar surfaces Explore mistakes with human-readable titles (never raw `explore:` keys),
    // while vocab-only mode (`includeExplore = false`) strictly excludes them for weekly Chinese vocab review sets!
    const parentRadar = getWeakSpotRadar(player.wordMastery, 'chinese');
    expect(parentRadar).toHaveLength(2);
    expect(parentRadar.every((item) => !item.word.startsWith('explore:'))).toBe(true);
    expect(getWeakSpotRadar(player.wordMastery, 'chinese', 6, false)).toHaveLength(0);

    // Answering both correctly across 3 clinic rounds graduates them (clean >= missed + 2)
    let current = player;
    for (let round = 1; round <= 3; round += 1) {
      const healed = awardMixedWarmupCompletion(
        current,
        'mistake-clinic',
        clinicItems.map((it) => ({ correct: true, masteryRef: it.masteryRef })),
        `2026-12-0${6 + round}`,
        nowIso,
      );
      expect(healed.healedCount).toBe(2);
      current = healed.state;
    }
    expect(countClinicPatients(current)).toBe(0);
  });

  it('integrates explore-tw Weekly Focus, 5-hall 14-day Trend, weekly report text, and JSON backup round-trip', () => {
    expect(FOCUS_TRACK_CATALOG.some((t) => t.id === 'explore-tw')).toBe(true);

    let player = createInitialPlayerState('Chloe');
    player = {
      ...player,
      subjectTiers: { english: 3, math: 3, chinese: 3 },
      weeklyFocusTracks: toggleFocusTrack(undefined, 'explore-tw'),
    };
    expect(player.weeklyFocusTracks).toEqual(['explore-tw']);

    const rec = pickFocusRecommendation(player, 'chinese');
    expect(rec).not.toBeNull();
    expect(rec?.trackId).toBe('explore-tw');
    expect(rec?.action.kind).toBe('explore-lab');
    if (rec?.action.kind === 'explore-lab') {
      expect(rec.action.unitId).toBe('sci-g4-circuits');
    }

    // Complete 1 science + 1 social unit and check 5-hall trend & weekly report
    player = awardExploreUnitRewards(player, 'sci-g4-circuits', 6, 6, '2026-12-07').state;
    player = awardExploreUnitRewards(player, 'soc-g5-age-of-sail', 6, 6, '2026-12-07').state;

    const trend = compute14DayTrend(player, '2026-12-07');
    expect(trend.labCoverage).toHaveLength(5);
    const exploreBar = trend.labCoverage.find((l) => l.id === 'explore');
    expect(exploreBar).toBeDefined();
    expect(exploreBar?.completed).toBe(2);
    expect(exploreBar?.total).toBe(49);

    const reportText = formatWeeklyReportText(player, '2026-12-07T12:00:00.000Z');
    expect(reportText).toContain('自然＆台灣社會探索館：過關 2 / 49 單元（自然 1/25｜社會 1/24）');

    // JSON backup round-trip preserves explore-tw weeklyFocusTracks and completedExploreUnitIds
    const exported = exportPlayerStateJson(player);
    const reimported = importPlayerStateJson(exported);
    expect(reimported.ok).toBe(true);
    if (reimported.ok) {
      expect(reimported.state.weeklyFocusTracks).toEqual(['explore-tw']);
      expect(reimported.state.completedExploreUnitIds).toEqual([
        'sci-g4-circuits',
        'soc-g5-age-of-sail',
      ]);
    }
  });
});
