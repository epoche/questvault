import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  computeWeeklySnapshot,
  formatWeeklyReportText,
  hashParentRecoveryPhrase,
  verifyParentRecoveryPhrase,
} from '../src/core/analytics';
import { createInitialPlayerState } from '../src/core/economy';
import {
  computeWeeklyGoalProgress,
  hashParentPin,
  isArcadeQuestSetId,
} from '../src/core/playerHelpers';
import {
  createLocalStorageRepository,
  exportPlayerStateCompactJson,
  exportPlayerStateJson,
  mergePreservedLocalSecurity,
  ROLLBACK_STORAGE_KEY,
  saveRollbackSnapshot,
  STORAGE_KEY,
  type KeyValueStorage,
} from '../src/core/repository';
import { isSoloCheckableSubjectQuest } from '../src/core/soloCheck';
import { buildWeeklySummaryReport } from '../src/core/weeklyReport';

function createMemStorage(): KeyValueStorage & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

describe('Wave A — Security, Honesty, Storage Safety & PWA Dual-Cache', () => {
  it('hashes, verifies, strips, and preserves parentRecoveryHash securely across all export/restore paths', () => {
    const recHash = hashParentRecoveryPhrase('Taipei 101!');
    expect(recHash).toMatch(/^r1:[0-9a-f]{16}$/);
    expect(verifyParentRecoveryPhrase('  taipei   101! ', recHash)).toBe(true);
    expect(verifyParentRecoveryPhrase('wrong phrase', recHash)).toBe(false);
    expect(verifyParentRecoveryPhrase('a', recHash)).toBe(false);

    const local = {
      ...createInitialPlayerState('Chloe'),
      parentPinHash: hashParentPin('2468'),
      parentRecoveryHash: recHash,
    };

    const json = exportPlayerStateJson(local);
    expect(json).not.toContain('parentRecoveryHash');
    expect(json).not.toContain(recHash);

    const compact = exportPlayerStateCompactJson(local);
    expect(compact).not.toContain('parentRecoveryHash');

    const incoming = {
      ...createInitialPlayerState('Restored'),
      parentPinHash: hashParentPin('9999'),
      parentRecoveryHash: hashParentRecoveryPhrase('attacker'),
    };
    const merged = mergePreservedLocalSecurity(local, incoming);
    expect(merged.parentPinHash).toBe(local.parentPinHash);
    expect(merged.parentRecoveryHash).toBe(recHash);
  });

  it('prevents arcade runs from inflating weekly goal coupons, weekly snapshot, weekly report, and fixes arcade- soloCheck bug', () => {
    expect(isArcadeQuestSetId('arcade-blitz-english')).toBe(true);
    expect(isArcadeQuestSetId('blitz-en')).toBe(true);
    expect(isArcadeQuestSetId('g4-s1')).toBe(false);
    expect(isSoloCheckableSubjectQuest('arcade-blitz-english', 'english')).toBe(false);
    expect(isSoloCheckableSubjectQuest('arcade-cafe-math', 'math')).toBe(false);

    const now = new Date(2026, 4, 15, 14, 0, 0); // Fri May 15, 2026
    const nowIso = now.toISOString();
    const base = createInitialPlayerState('Chloe');
    const state = {
      ...base,
      weeklyGoal: {
        enTarget: 2,
        zhTarget: 1,
        mathTarget: 1,
        rewardText: '🧋 珍奶',
      },
      runHistory: [
        {
          id: 'r-arcade-1',
          subjectId: 'english' as const,
          questSetId: 'arcade-blitz-english',
          questSetTitle: 'Endless Blitz',
          tokensEarned: 35,
          maxCombo: 10,
          accuracyPct: 100,
          completedAt: nowIso,
        },
        {
          id: 'r-arcade-2',
          subjectId: 'math' as const,
          questSetId: 'arcade-cafe-math',
          questSetTitle: 'Boba Café',
          tokensEarned: 40,
          maxCombo: 8,
          accuracyPct: 100,
          completedAt: nowIso,
        },
        {
          id: 'r-formal-1',
          subjectId: 'english' as const,
          questSetId: 'g4-s1',
          questSetTitle: 'G4 Set 1',
          tokensEarned: 60,
          maxCombo: 5,
          accuracyPct: 80,
          completedAt: nowIso,
        },
      ],
    };

    const goal = computeWeeklyGoalProgress(state, now);
    expect(goal.enDone).toBe(1);
    expect(goal.mathDone).toBe(0);
    expect(goal.isMet).toBe(false);

    const snap = computeWeeklySnapshot(state, nowIso);
    expect(snap.totalRuns).toBe(1);
    expect(snap.arcadeRuns).toBe(2);
    expect(snap.avgAccuracyPct).toBe(80);
    expect(snap.tokensEarned).toBe(135);

    const report = buildWeeklySummaryReport(state, now);
    expect(report.currentWeek.questVault.runsThisWeek).toBe(1);
    expect(report.currentWeek.questVault.avgAccuracyPct).toBe(80);
  });

  it('prints 小六 instead of 小五 (G6) when Chinese tier is Grade 6 (tier 5)', () => {
    const base = createInitialPlayerState('Chloe');
    const g6State = {
      ...base,
      subjectTiers: { english: 5 as const, math: 5 as const, chinese: 5 as const },
    };
    const text = formatWeeklyReportText(g6State);
    expect(text).toContain('小六');
    expect(text).not.toContain('小五 (G6)');
  });

  it('protects corrupt localStorage JSON from silent overwrite, auto-recovers from rollback, and reports errors when storage is unavailable', () => {
    // 1. Corrupt primary WITH rollback -> auto-recovers rollback & flags diagnostics
    const storage1 = createMemStorage();
    const good = { ...createInitialPlayerState('Chloe'), tokens: 777 };
    saveRollbackSnapshot(good, storage1);
    storage1.setItem(STORAGE_KEY, '{corrupt json!!!');

    const repo1 = createLocalStorageRepository(storage1);
    const loaded1 = repo1.load();
    expect(loaded1.tokens).toBe(777);
    expect(repo1.getDiagnostics?.().recoveredFromRollback).toBe(true);

    // 2. Corrupt primary WITHOUT rollback -> engages corruptLock, refusing to wipe raw save
    const storage2 = createMemStorage();
    storage2.setItem(STORAGE_KEY, '{"broken":true');
    const repo2 = createLocalStorageRepository(storage2);
    const loaded2 = repo2.load();
    expect(loaded2.tokens).toBe(25);
    expect(repo2.getDiagnostics?.().corruptRawBackup).toBe('{"broken":true');
    const blockedSave = repo2.save({ ...loaded2, tokens: 30 });
    expect(blockedSave.ok).toBe(false);
    expect(storage2.getItem(STORAGE_KEY)).toBe('{"broken":true');

    // Explicit clearCorruptLock allows future writes (e.g. after parent restore)
    repo2.clearCorruptLock?.();
    const unblockedSave = repo2.save({ ...loaded2, tokens: 30 });
    expect(unblockedSave.ok).toBe(true);

    // 3. Null storage no longer lies with { ok: true }
    const nullRepo = createLocalStorageRepository(null);
    const nullSave = nullRepo.save(createInitialPlayerState('Chloe'));
    expect(nullSave.ok).toBe(false);
  });

  it('returns compactedState on quota fallback and frees rollback key first', () => {
    const map = new Map<string, string>();
    map.set(ROLLBACK_STORAGE_KEY, 'old-rollback-copy');
    let attempts = 0;
    const tightStorage: KeyValueStorage = {
      getItem: (k) => map.get(k) ?? null,
      removeItem: (k) => {
        map.delete(k);
      },
      setItem: (k, v) => {
        attempts += 1;
        // Fail first 2 full writes, succeed on compacted 3rd write
        if (attempts <= 2) {
          throw new DOMException('QuotaExceededError', 'QuotaExceededError');
        }
        map.set(k, v);
      },
    };
    const big = createInitialPlayerState('Chloe');
    for (let i = 0; i < 35; i += 1) {
      big.runHistory.push({
        id: `r-${i}`,
        subjectId: 'english',
        questSetId: 'g4-s1',
        questSetTitle: 'Set 1',
        tokensEarned: 10,
        maxCombo: 3,
        accuracyPct: 90,
        completedAt: new Date(2026, 4, 1, 10, i).toISOString(),
      });
    }
    const repo = createLocalStorageRepository(tightStorage);
    const res = repo.save(big);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.compacted).toBe(true);
      expect(res.compactedState?.runHistory.length).toBe(20);
    }
    expect(map.has(ROLLBACK_STORAGE_KEY)).toBe(false);
  });

  it('splits public/sw.js into dual code & art caches with Cache-First /assets/ and incremental art precache', () => {
    const sw = fs.readFileSync(path.resolve(process.cwd(), 'public/sw.js'), 'utf8');
    expect(sw).toContain("const ART_CACHE_NAME = '__QV_ART_CACHE_NAME__'");
    expect(sw).toContain("k.startsWith('questvault-art-') && k !== ART_CACHE_NAME");
    expect(sw).toContain('if (existing) return;');
    expect(sw).toContain("if (url.pathname.includes('/assets/'))");
    expect(sw).not.toContain("cache: 'reload'");
  });
});
