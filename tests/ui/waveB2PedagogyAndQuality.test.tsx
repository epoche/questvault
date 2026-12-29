// @vitest-environment happy-dom
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import { recordWordOutcome, isItemDueForReview, getMasteryKey } from '../../src/core/mastery';
import { createInitialPlayerState } from '../../src/core/economy';
import { ENGLISH_SPELLING_SETS } from '../../src/subjects/english/spellingSets';
import { SOCIAL_UNITS_GRADE6 } from '../../src/subjects/explore/socialUnitsGrade6';
import { SCIENCE_UNITS_GRADE6 } from '../../src/subjects/explore/scienceUnitsGrade6';
import { HELD_OUT_SOCIAL_EXAM_BANK } from '../../src/core/exam/heldOutBanks/exploreSocialExamBank';
import { GRADE6_CHINESE_READING_QUESTS } from '../../src/subjects/chinese/readingQuestsGrade6';
import { ExploreLabView } from '../../src/ui/views/ExploreLabView';
import { SpellingDiagnosticView } from '../../src/ui/views/SpellingDiagnosticView';
import fs from 'node:fs';
import path from 'node:path';

afterEach(() => cleanup());

function strictlyLongestRate(items: ReadonlyArray<{ choices: readonly string[]; correctIndex: number }>): number {
  let hits = 0;
  for (const item of items) {
    const correctLen = item.choices[item.correctIndex]?.length ?? 0;
    const maxOther = Math.max(
      ...item.choices.filter((_, idx) => idx !== item.correctIndex).map((c) => c.length),
    );
    if (correctLen > maxOther) hits += 1;
  }
  return items.length === 0 ? 0 : hits / items.length;
}

describe('Wave B2 — Pedagogy, SRS Integrity & Content Quality', () => {
  it('blocks same-day SRS cramming from jumping levels while allowing spaced due reviews to advance', () => {
    const t0 = new Date(Date.UTC(2026, 4, 1, 10, 0, 0)).toISOString();
    const key = getMasteryKey('cautious', 'english');
    // First-ever correct advances 0 -> 1
    const afterFirst = recordWordOutcome({}, { word: 'cautious', subjectId: 'english', tier: 3, outcome: 'clean', nowIso: t0 });
    expect(afterFirst[key]!.srsLevel).toBe(1);

    // Cramming 10 minutes later should NOT advance srsLevel beyond 1
    const t10m = new Date(Date.UTC(2026, 4, 1, 10, 10, 0)).toISOString();
    expect(isItemDueForReview(afterFirst[key]!, t10m)).toBe(false);
    const afterCram = recordWordOutcome(afterFirst, { word: 'cautious', subjectId: 'english', tier: 3, outcome: 'clean', nowIso: t10m });
    expect(afterCram[key]!.srsLevel).toBe(1);
    expect(afterCram[key]!.correctFirstTry).toBe(2);

    // Spaced review 25 hours later IS due and advances 1 -> 2
    const nextDay = new Date(Date.UTC(2026, 4, 2, 11, 0, 0)).toISOString();
    expect(isItemDueForReview(afterCram[key]!, nextDay)).toBe(true);
    const afterSpaced = recordWordOutcome(afterCram, { word: 'cautious', subjectId: 'english', tier: 3, outcome: 'clean', nowIso: nextDay });
    expect(afterSpaced[key]!.srsLevel).toBe(2);
  });

  it('defaults showZhuyin to true for US-raised learners', () => {
    const fresh = createInitialPlayerState();
    expect(fresh.showZhuyin).toBe(true);
  });

  it('preserves all 460 Spelling Bee competition words (92 sets) and renders zh-prompt disambiguation cue', () => {
    expect(ENGLISH_SPELLING_SETS.length).toBe(92);
    const totalWords = ENGLISH_SPELLING_SETS.reduce((sum, s) => sum + s.items.length, 0);
    expect(totalWords).toBe(460);

    const player = createInitialPlayerState();
    const { getByTestId } = render(
      <SpellingDiagnosticView
        player={player}
        equippedCollectibleId={player.equippedCollectibleId}
        onChangePreferredSessionSize={() => {}}
        onCompleteSession={() => ({} as never)}
        onStartWeakDrill={() => {}}
        onExit={() => {}}
        onGoToMarket={() => {}}
      />,
    );

    // Start diagnostic session, then switch to zh-prompt mode
    fireEvent.click(getByTestId('diagnostic-start-btn'));
    fireEvent.click(getByTestId('diagnostic-voice-mid-zh-prompt'));

    const cue = getByTestId('diagnostic-zh-disambiguation');
    expect(cue.textContent).toMatch(/[A-Z]\s+_/);
    expect(cue.textContent).toMatch(/\(\d+\s*letters\)/i);
  });

  it('provides per-choice zh-TW TTS speaker buttons on ExploreLabView quiz choices', () => {
    const unit = SOCIAL_UNITS_GRADE6[0]!;
    const player = createInitialPlayerState();
    const { getByRole, getAllByRole } = render(
      <ExploreLabView
        player={player}
        todayKey="2026-05-01"
        showZhuyin={true}
        initialDomain="social"
        initialTier={5}
        initialUnitId={unit.id}
        onToggleZhuyin={() => {}}
        onCompleteUnit={() => ({ tokensAwarded: 40, isFirstClear: true, remainingDailyReplayCap: 120 })}
        onExit={() => {}}
      />,
    );

    // Advance past the 3 study cards into quiz stage
    for (let i = 0; i < unit.cards.length; i += 1) {
      fireEvent.click(getByRole('button', { name: /下一張圖卡|開始視覺快答/ }));
    }

    const choiceSpeakers = getAllByRole('button', { name: /朗讀選項/ });
    expect(choiceSpeakers.length).toBe(4);
  });

  it('keeps strictly-longest-choice rate <= 40% across rebalanced G6 and held-out social banks', () => {
    const socG6 = SOCIAL_UNITS_GRADE6.flatMap((u) => u.questions);
    const sciG6 = SCIENCE_UNITS_GRADE6.flatMap((u) => u.questions);
    const readG6 = GRADE6_CHINESE_READING_QUESTS.flatMap((s) => s.passages.flatMap((p) => p.questions));

    expect(strictlyLongestRate(socG6)).toBeLessThanOrEqual(0.4);
    expect(strictlyLongestRate(sciG6)).toBeLessThanOrEqual(0.4);
    expect(strictlyLongestRate(HELD_OUT_SOCIAL_EXAM_BANK)).toBeLessThanOrEqual(0.4);
    expect(strictlyLongestRate(readG6)).toBeLessThanOrEqual(0.4);
  });

  it('keeps Mainland terms 點擊 / 生詞 / 錯題本 out of src/', () => {
    const srcRoot = path.resolve(__dirname, '../../src');
    const forbidden = /點擊|生詞|錯題本/;
    const hits: string[] = [];

    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.(ts|tsx)$/.test(entry.name)) {
          const content = fs.readFileSync(full, 'utf8');
          if (forbidden.test(content)) hits.push(path.relative(srcRoot, full));
        }
      }
    };
    walk(srcRoot);
    expect(hits).toEqual([]);
  });
});
