import { describe, expect, it, vi } from 'vitest';
import {
  executeBidirectionalCloudSync,
  isBlankStarterPlayerState,
  pingCloudSync,
  pullCloudSync,
  pushCloudSync,
} from '../src/core/cloudSync';
import {
  buildParentQuickBookmarkUrl,
  clearCloudSyncConfig,
  CLOUD_SYNC_STORAGE_KEY,
  decodeCloudPairingHash,
  encodeCloudPairingUrl,
  generateCloudSyncSecret,
  loadCloudSyncConfig,
  sanitizeCloudSyncConfig,
  sanitizeCloudSyncEndpointUrl,
  sanitizeCloudSyncSecret,
  sanitizeGoogleSheetUrl,
  saveCloudSyncConfig,
  type CloudSyncLocalConfig,
} from '../src/core/cloudSyncConfig';
import { buildUnifiedFamilyCloudAppsScript } from '../src/core/cloudSyncScript';
import {
  buildDailyProgressDigest,
  formatDailyDigestPlainText,
} from '../src/core/dailyProgressDigest';
import { createInitialPlayerState } from '../src/core/economy';
import {
  completeExternalLessonCheckIn,
  togglePriorCompletedExternalLesson,
  toggleSkipExternalLesson,
  upsertExternalCourseTrack,
} from '../src/core/externalCourses';
import {
  instantiateExternalTemplate,
  TAIWAN_EXTERNAL_COURSE_TEMPLATES,
} from '../src/core/externalCourseTemplates';
import { getIsoWeekKey, hashParentPin } from '../src/core/playerHelpers';
import {
  exportPlayerStateCompactJson,
  exportPlayerStateJson,
  scrubLocalSecretsFromRawJson,
  type KeyValueStorage,
} from '../src/core/repository';
import { mergePlayerStates } from '../src/core/stateMerge';
import type { PlayerState, WeeklySchedule } from '../src/core/types';
import { saveWeeklySchedule } from '../src/core/weeklySchedule';

function createMemoryStorage(): KeyValueStorage {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

function makeGasSandbox(scriptCode: string, currentDateStrRef: { value: string }) {
  const folders = new Map<
    string,
    { id: string; name: string; files: Map<string, { id: string; name: string; content: string }> }
  >();
  const filesById = new Map<string, { id: string; name: string; content: string; folderId?: string }>();
  const sheetsById = new Map<string, { id: string; name: string; rows: unknown[][]; frozenRows: number }>();
  const props = new Map<string, string>();
  const sentEmails: Array<{ to: string; subject: string; body: string; htmlBody: string }> = [];
  const triggers: Array<{ id: string; handler: string; hour: number; timeZone?: string }> = [];
  let idSeq = 1;
  let locked = false;

  const makeFileHandle = (rec: { id: string; name: string; content: string; folderId?: string }) => ({
    getId: () => rec.id,
    getName: () => rec.name,
    getBlob: () => ({
      getDataAsString: () => rec.content,
    }),
    setContent: (next: string) => {
      rec.content = next;
    },
    moveTo: (targetFolder: { getId: () => string }) => {
      const folder = folders.get(targetFolder.getId());
      if (folder) {
        rec.folderId = folder.id;
        folder.files.set(rec.name, rec);
      }
    },
  });

  const makeFolderHandle = (folder: {
    id: string;
    name: string;
    files: Map<string, { id: string; name: string; content: string }>;
  }) => ({
    getId: () => folder.id,
    getFilesByName: (name: string) => {
      const f = folder.files.get(name);
      let consumed = false;
      return {
        hasNext: () => Boolean(f && !consumed),
        next: () => {
          consumed = true;
          return makeFileHandle(f!);
        },
      };
    },
    createFile: (name: string, content: string) => {
      const rec = { id: `file_${idSeq++}`, name, content, folderId: folder.id };
      folder.files.set(name, rec);
      filesById.set(rec.id, rec);
      return makeFileHandle(rec);
    },
  });

  const makeSheetWrapper = (rec: { id: string; name: string; rows: unknown[][]; frozenRows: number }) => ({
    getId: () => rec.id,
    getUrl: () => `https://docs.google.com/spreadsheets/d/${rec.id}`,
    getSheets: () => [
      {
        getLastRow: () => rec.rows.length,
        appendRow: (row: unknown[]) => {
          rec.rows.push([...row]);
        },
        setFrozenRows: (n: number) => {
          rec.frozenRows = n;
        },
        getRange: (row1: number, col1: number, numRows: number, numCols: number) => ({
          getValues: () => {
            const out: unknown[][] = [];
            for (let r = 0; r < numRows; r += 1) {
              const src = rec.rows[row1 - 1 + r] ?? [];
              out.push(src.slice(col1 - 1, col1 - 1 + numCols));
            }
            return out;
          },
          setValues: (vals: unknown[][]) => {
            for (let r = 0; r < vals.length; r += 1) {
              const idx = row1 - 1 + r;
              while (rec.rows.length <= idx) rec.rows.push([]);
              for (let c = 0; c < vals[r].length; c += 1) {
                rec.rows[idx][col1 - 1 + c] = vals[r][c];
              }
            }
          },
        }),
      },
    ],
  });

  const DriveApp = {
    getFolderById: (id: string) => {
      const f = folders.get(id);
      if (!f) throw new Error('Folder not found');
      return makeFolderHandle(f);
    },
    getFoldersByName: (name: string) => {
      const match = Array.from(folders.values()).find((f) => f.name === name);
      let consumed = false;
      return {
        hasNext: () => Boolean(match && !consumed),
        next: () => {
          consumed = true;
          return makeFolderHandle(match!);
        },
      };
    },
    createFolder: (name: string) => {
      const folder = { id: `folder_${idSeq++}`, name, files: new Map() };
      folders.set(folder.id, folder);
      return makeFolderHandle(folder);
    },
    getFileById: (id: string) => {
      const rec = filesById.get(id);
      if (!rec) throw new Error('File not found');
      return makeFileHandle(rec);
    },
  };

  const SpreadsheetApp = {
    create: (name: string) => {
      const id = `sheet_${idSeq++}`;
      const rec = { id, name, rows: [], frozenRows: 0 };
      sheetsById.set(id, rec);
      filesById.set(id, { id, name, content: '' });
      return makeSheetWrapper(rec);
    },
    openById: (id: string) => {
      const rec = sheetsById.get(id);
      if (!rec) throw new Error('Sheet not found');
      return makeSheetWrapper(rec);
    },
  };

  const LockService = {
    getScriptLock: () => ({
      tryLock: () => {
        if (locked) return false;
        locked = true;
        return true;
      },
      releaseLock: () => {
        locked = false;
      },
    }),
  };

  const PropertiesService = {
    getScriptProperties: () => ({
      getProperty: (k: string) => props.get(k) ?? null,
      setProperty: (k: string, v: string) => {
        props.set(k, v);
      },
    }),
  };

  const MailApp = {
    sendEmail: (opts: { to: string; subject: string; body: string; htmlBody: string }) => {
      sentEmails.push(opts);
    },
  };

  const ScriptApp = {
    getProjectTriggers: () =>
      triggers.map((t) => ({
        _id: t.id,
        getHandlerFunction: () => t.handler,
      })),
    deleteTrigger: (trig: { _id: string }) => {
      const idx = triggers.findIndex((t) => t.id === trig._id);
      if (idx >= 0) triggers.splice(idx, 1);
    },
    newTrigger: (handler: string) => {
      let chosenHour = 0;
      let chosenTz: string | undefined;
      const clockBuilder = {
        everyDays: () => clockBuilder,
        atHour: (h: number) => {
          chosenHour = h;
          return clockBuilder;
        },
        inTimezone: (tz: string) => {
          chosenTz = tz;
          return clockBuilder;
        },
        create: () => {
          triggers.push({ id: `trig_${idSeq++}`, handler, hour: chosenHour, timeZone: chosenTz });
        },
      };
      return {
        timeBased: () => clockBuilder,
      };
    },
  };

  const Utilities = {
    formatDate: (_d: Date, _tz: string, fmt: string) =>
      fmt === 'yyyy-MM-dd' ? currentDateStrRef.value : `${currentDateStrRef.value} 21:00`,
  };
  const Session = {
    getScriptTimeZone: () => 'America/Los_Angeles',
  };
  const ContentService = {
    MimeType: { JSON: 'application/json' },
    createTextOutput: (txt: string) => ({
      _raw: txt,
      setMimeType: () => ({ _raw: txt }),
    }),
  };

  const factory = new Function(
    'DriveApp',
    'SpreadsheetApp',
    'LockService',
    'PropertiesService',
    'MailApp',
    'ScriptApp',
    'Utilities',
    'Session',
    'ContentService',
    `${scriptCode}\nreturn {
      doPost: typeof doPost === 'function' ? doPost : null,
      sendNightlyDailyDigest: typeof sendNightlyDailyDigest === 'function' ? sendNightlyDailyDigest : null,
      setupDailyEmailTrigger: typeof setupDailyEmailTrigger === 'function' ? setupDailyEmailTrigger : null,
      removeDailyEmailTrigger: typeof removeDailyEmailTrigger === 'function' ? removeDailyEmailTrigger : null,
      testDailyDigestNow: typeof testDailyDigestNow === 'function' ? testDailyDigestNow : null
    };`,
  );

  const exportsObj = factory(
    DriveApp,
    SpreadsheetApp,
    LockService,
    PropertiesService,
    MailApp,
    ScriptApp,
    Utilities,
    Session,
    ContentService,
  ) as {
    doPost: (e: { postData: { contents: string } }) => { _raw: string };
    sendNightlyDailyDigest: ((forceTest?: boolean) => Record<string, unknown>) | null;
    setupDailyEmailTrigger: (() => Record<string, unknown>) | null;
    removeDailyEmailTrigger: (() => Record<string, unknown>) | null;
    testDailyDigestNow: (() => Record<string, unknown>) | null;
  };

  return {
    post: (payload: Record<string, unknown>) =>
      JSON.parse(exportsObj.doPost({ postData: { contents: JSON.stringify(payload) } })._raw) as Record<
        string,
        unknown
      >,
    exportsObj,
    folders,
    sheetsById,
    sentEmails,
    triggers,
    props,
  };
}

describe('Cloud Sync Config, Isolation & #qv-pair QR Pairing', () => {
  it('generates 32-char secrets, validates HTTPS endpoints, and stores strictly outside PlayerState', () => {
    const s1 = generateCloudSyncSecret();
    const s2 = generateCloudSyncSecret();
    expect(s1).toHaveLength(32);
    expect(s1).not.toBe(s2);
    expect(sanitizeCloudSyncSecret(s1)).toBe(s1);
    expect(sanitizeCloudSyncSecret('too-short')).toBeUndefined();
    expect(sanitizeCloudSyncSecret('bad quote"123456789')).toBeUndefined();

    // Reject insecure or internal URLs
    expect(
      sanitizeCloudSyncConfig({
        endpointUrl: 'http://script.google.com/macros/s/abc/exec',
        secret: s1,
      }),
    ).toBeNull();
    expect(
      sanitizeCloudSyncConfig({
        endpointUrl: 'https://192.168.1.5/sync',
        secret: s1,
      }),
    ).toBeNull();
    expect(
      sanitizeCloudSyncConfig({
        endpointUrl: 'https://localhost:3000/sync',
        secret: s1,
      }),
    ).toBeNull();

    const store = createMemoryStorage();
    const valid = sanitizeCloudSyncConfig({
      endpointUrl: 'https://script.google.com/macros/s/family-abc/exec',
      secret: s1,
      deviceName: '小孩電腦',
      deviceRole: 'child-primary',
    })!;
    expect(saveCloudSyncConfig(valid, store)).toBe(true);
    expect(store.getItem(CLOUD_SYNC_STORAGE_KEY)).toContain('family-abc');
    const loaded = loadCloudSyncConfig(store);
    expect(loaded?.secret).toBe(s1);
    expect(loaded?.deviceRole).toBe('child-primary');

    // PlayerState exports & crash scrubs never contain cloudSync credentials
    const player = createInitialPlayerState('Mina');
    expect(exportPlayerStateJson(player)).not.toContain(s1);
    expect(exportPlayerStateCompactJson(player)).not.toContain(s1);
    expect(scrubLocalSecretsFromRawJson(JSON.stringify(player))).not.toContain(s1);

    clearCloudSyncConfig(store);
    expect(loadCloudSyncConfig(store)).toBeNull();
  });

  it('encodes & decodes UTF-8 #qv-pair pairing URLs cleanly and strips secrets from parent bookmark URLs', () => {
    const secret = generateCloudSyncSecret();
    const url = encodeCloudPairingUrl('https://epoche.github.io/questvault/', {
      endpointUrl: 'https://script.google.com/macros/s/test123/exec',
      secret,
      deviceRole: 'parent-remote',
      deviceName: '媽媽手機',
    });
    expect(url).toBeTruthy();
    const parsed = new URL(url!);
    expect(parsed.search).toBe('?view=parent');
    expect(parsed.hash.startsWith('#qv-pair=')).toBe(true);

    const decoded = decodeCloudPairingHash(parsed.hash);
    expect(decoded).toEqual({
      endpointUrl: 'https://script.google.com/macros/s/test123/exec',
      secret,
      deviceRole: 'parent-remote',
      deviceName: '媽媽手機',
    });

    // Reject tampered / wrong-prefix hashes
    expect(decodeCloudPairingHash('#other=123')).toBeNull();
    expect(decodeCloudPairingHash('#qv-pair=not-valid-base64!!!')).toBeNull();

    // Parent quick bookmark never carries hash credentials
    const bookmark = buildParentQuickBookmarkUrl(url!);
    expect(bookmark).toBe('https://epoche.github.io/questvault/?view=parent');
    expect(bookmark).not.toContain(secret);
  });
});

describe('Daily Progress Digest Engine', () => {
  it('accurately aggregates today activity while excluding priorCompleted/skipped OneStudy+ lessons', () => {
    const now = new Date(2026, 11, 31, 17, 30, 0, 0); // Thu 2026-12-31
    const weekKey = getIsoWeekKey(now);
    let player = createInitialPlayerState('Mina');
    const tpl = TAIWAN_EXTERNAL_COURSE_TEMPLATES.find((t) => t.id === 'os115-nani-chinese-g4-1')!;
    const track = instantiateExternalTemplate(tpl, player, '2026-12-01T08:00:00.000Z');
    player = upsertExternalCourseTrack(player, track);
    // Mark lesson 0 priorCompleted, lesson 1 skipped, and genuinely check in lesson 2 today
    player = togglePriorCompletedExternalLesson(player, track.id, track.lessons[0].id);
    player = toggleSkipExternalLesson(player, track.id, track.lessons[1].id);
    player = completeExternalLessonCheckIn(player, {
      courseId: track.id,
      lessonId: track.lessons[2].id,
      selfRating: 'got-it',
      now,
    }).state;

    const sched: WeeklySchedule = {
      weekKey,
      pace: 'steady',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      items: [
        {
          id: 'item-1',
          questSetId: 'en-g4-1',
          subjectId: 'english',
          title: 'English Unit 1',
          dayIndex: 4,
          source: 'parent',
        },
        {
          id: 'item-2',
          questSetId: 'math-g4-1',
          subjectId: 'math',
          title: 'Math Unit 1',
          dayIndex: 4,
          source: 'parent',
        },
      ],
    };
    player = saveWeeklySchedule(player, sched);
    player = {
      ...player,
      streakDays: 6,
      lastActiveDate: '2026-12-31',
      runHistory: [
        {
          id: 'run-1',
          subjectId: 'english',
          questSetId: 'en-g4-1',
          questSetTitle: 'English Unit 1',
          tokensEarned: 30,
          maxCombo: 5,
          accuracyPct: 92,
          completedAt: now.toISOString(),
        },
        {
          id: 'run-2',
          subjectId: 'math',
          questSetId: 'math-g4-2',
          questSetTitle: 'Math Assisted',
          tokensEarned: 20,
          maxCombo: 3,
          accuracyPct: 80,
          assisted: true,
          completedAt: now.toISOString(),
        },
      ],
      spellingVerifiedWords: {
        accommodate: {
          attempts: 2,
          verified: true,
          consecutiveCorrect: 2,
          missedCount: 0,
          lastTestedAt: now.toISOString(),
        },
      },
    };

    const digest = buildDailyProgressDigest(player, now);
    expect(digest.dateKey).toBe('2026-12-31');
    expect(digest.weekdayLabelZh).toBe('週四');
    expect(digest.hasActivity).toBe(true);
    expect(digest.scheduleTotal).toBe(2);
    expect(digest.scheduleCompleted).toBe(1);
    expect(digest.schedulePendingTitles).toEqual(['Math Unit 1']);
    expect(digest.runsToday).toBe(2);
    expect(digest.soloRunsToday).toBe(1);
    expect(digest.assistedRunsToday).toBe(1);
    expect(digest.soloAvgAccuracyTodayPct).toBe(92);
    expect(digest.tokensEarnedToday).toBe(50);
    // Only the 1 real check-in counts — priorCompleted & skipped are excluded!
    expect(digest.oneStudyWatchedToday).toBe(1);
    expect(digest.spellingWordsPracticedToday).toBe(1);

    const plain = formatDailyDigestPlainText(digest);
    expect(plain).toContain('Mina');
    expect(plain).toContain('今日課表進度：1/2 項');
    expect(plain).toContain('Math Unit 1');
  });
});

describe('PN-Counter Conflict Merge & Bidirectional Cloud Sync State Machine', () => {
  it('prevents token refund inflation, duplicate resurrection, and deleted preset/favorite resurrection (Bug #11)', () => {
    const base = createInitialPlayerState('Mina');
    const shared: PlayerState = {
      ...base,
      tokens: 100,
      starDust: 20,
      vault: { ...base.vault, 'classic-corgi': 3 },
      favoriteCollectibleIds: ['classic-corgi'],
      roomPresets: {
        'strawberry-cafe': [
          {
            id: 'preset-old',
            name: '舊佈置',
            slots: ['classic-corgi', null, null, null, null, null, null, null],
            decorIds: [],
            cozyLights: true,
            savedAt: 1000,
          },
        ],
      },
    };

    // Cloud (kid's computer): kid spent 35 tokens opening pack, melted 3 dupes -> 1 shiny (+10 dust),
    // unfavorited corgi, and deleted preset-old
    const cloudKid: PlayerState = {
      ...shared,
      tokens: 65,
      starDust: 30,
      vault: { ...base.vault, 'classic-corgi': 1, 'classic-shiba': 1 },
      shinyVault: { 'classic-corgi': true },
      favoriteCollectibleIds: [],
      roomPresets: {},
    };

    // Case 1: Parent edited ONLY next week's schedule offline (localTokenDelta = 0, localVaultTouched = false)
    const parentScheduleEdit: PlayerState = saveWeeklySchedule(shared, {
      weekKey: '2027-W01',
      pace: 'steady',
      createdAt: '2026-12-31T12:00:00.000Z',
      updatedAt: '2026-12-31T12:05:00.000Z',
      items: [
        {
          id: 'p-1',
          questSetId: 'en-g4-2',
          subjectId: 'english',
          title: 'Next Week English',
          dayIndex: 1,
          source: 'parent',
        },
      ],
    });
    const res1 = mergePlayerStates(parentScheduleEdit, cloudKid, {
      economyMode: 'delta-over-incoming',
      localTokenDelta: 0,
      localStarDustDelta: 0,
      trustIncomingVaultAndRoom: true,
    });
    expect(res1.merged.tokens).toBe(65); // ZERO token refund inflation!
    expect(res1.merged.starDust).toBe(30);
    expect(res1.merged.vault['classic-corgi']).toBe(1); // ZERO melted-dupe resurrection!
    expect(res1.merged.vault['classic-shiba']).toBe(1);
    expect(res1.merged.shinyVault?.['classic-corgi']).toBe(true);
    expect(res1.merged.favoriteCollectibleIds).toEqual([]); // ZERO deleted favorite resurrection!
    expect(res1.merged.roomPresets).toBeUndefined(); // ZERO deleted preset resurrection!
    expect(res1.merged.weeklySchedules?.['2027-W01']?.items).toHaveLength(1);

    // Case 2: Parent verified OneStudy+ (+15 tokens, localTokenDelta = +15) while kid spent -35 -> exact 80!
    const parentVerified: PlayerState = { ...shared, tokens: 115 };
    const res2 = mergePlayerStates(parentVerified, cloudKid, {
      economyMode: 'delta-over-incoming',
      localTokenDelta: 15,
      localStarDustDelta: 0,
      trustIncomingVaultAndRoom: true,
    });
    expect(res2.merged.tokens).toBe(80);

    // Case 3: Default manual merge (no options) stays 100% backward compatible (Math.max)
    const manualRes = mergePlayerStates(shared, cloudKid);
    expect(manualRes.merged.tokens).toBe(100);
    expect(manualRes.merged.vault['classic-corgi']).toBe(3);
  });

  it('fast-forwards blank parent phone without inflating tokens and resolves multi-step conflicts cleanly', async () => {
    const secret = generateCloudSyncSecret();
    const dateRef = { value: '2026-12-31' };
    const gas = makeGasSandbox(
      buildUnifiedFamilyCloudAppsScript({
        secret,
        recipients: ['mom@example.com'],
        options: { enableDailySheet: true, enableDailyEmail: true },
      }),
      dateRef,
    );

    const mockFetch = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
      const payload = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
      const out = gas.post(payload);
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify(out),
      } as Response;
    }) as unknown as typeof fetch;

    const endpointUrl = 'https://script.google.com/macros/s/family-sync/exec';

    // 1. Kid's primary device seeds cloud (rev 0 -> 1)
    let kidState: PlayerState = {
      ...createInitialPlayerState('Mina'),
      tokens: 100,
      parentPinHash: hashParentPin('1234'),
      completedQuestSetIds: ['en-g4-1'],
    };
    expect(isBlankStarterPlayerState(kidState)).toBe(false);

    let kidCfg: CloudSyncLocalConfig = {
      version: 1,
      enabled: true,
      endpointUrl,
      secret,
      deviceId: 'dev_kid_00000001',
      deviceName: '小孩電腦',
      deviceRole: 'child-primary',
      autoSync: true,
      startInParentView: false,
      lastSyncedRev: 0,
      hasLocalChanges: false,
      localVaultTouched: false,
      pendingTokenDelta: 0,
      pendingStarDustDelta: 0,
    };

    const seedOutcome = await executeBidirectionalCloudSync({
      config: kidCfg,
      localPlayer: kidState,
      mode: 'sync',
      now: new Date(2026, 11, 31, 15, 0, 0),
      fetchImpl: mockFetch,
    });
    expect(seedOutcome.ok).toBe(true);
    expect(seedOutcome.action).toBe('pushed');
    expect(seedOutcome.nextConfig.lastSyncedRev).toBe(1);
    expect(seedOutcome.nextConfig.sheetUrl).toContain('docs.google.com/spreadsheets');
    kidCfg = seedOutcome.nextConfig;

    // 2. Parent's brand-new blank phone pairs & pulls -> clean Fast-Forward (exact tokens = 100, local PIN untouched!)
    let parentState: PlayerState = {
      ...createInitialPlayerState('Player'),
      parentPinHash: hashParentPin('9999'),
    };
    let parentCfg: CloudSyncLocalConfig = {
      version: 1,
      enabled: true,
      endpointUrl,
      secret,
      deviceId: 'dev_mom_00000002',
      deviceName: '媽媽手機',
      deviceRole: 'parent-remote',
      autoSync: true,
      startInParentView: true,
      lastSyncedRev: 0,
      hasLocalChanges: false,
      localVaultTouched: false,
      pendingTokenDelta: 0,
      pendingStarDustDelta: 0,
    };

    const momFirstPull = await executeBidirectionalCloudSync({
      config: parentCfg,
      localPlayer: parentState,
      mode: 'sync',
      fetchImpl: mockFetch,
    });
    expect(momFirstPull.ok).toBe(true);
    expect(momFirstPull.action).toBe('fast-forward');
    expect(momFirstPull.nextPlayer?.displayName).toBe('Mina');
    expect(momFirstPull.nextPlayer?.tokens).toBe(100);
    // Parent device's local PIN must NEVER be overwritten by kid's device PIN
    expect(momFirstPull.nextPlayer?.parentPinHash).toBe(hashParentPin('9999'));
    parentState = momFirstPull.nextPlayer!;
    parentCfg = momFirstPull.nextConfig;

    // 3. Kid spends 35 tokens opening a pack -> pushes rev 2
    kidState = { ...kidState, tokens: 65 };
    kidCfg = { ...kidCfg, hasLocalChanges: true, localVaultTouched: true, pendingTokenDelta: -35 };
    const kidSpendSync = await executeBidirectionalCloudSync({
      config: kidCfg,
      localPlayer: kidState,
      mode: 'sync',
      now: new Date(2026, 11, 31, 16, 0, 0),
      fetchImpl: mockFetch,
    });
    expect(kidSpendSync.ok).toBe(true);
    expect(kidSpendSync.nextConfig.lastSyncedRev).toBe(2);
    kidCfg = kidSpendSync.nextConfig;

    // 4. Parent's phone offline adds a schedule + verifies a lesson (+15 tokens) -> conflicts with rev 2, resolves to EXACT 80 tokens, pushes rev 3!
    parentState = saveWeeklySchedule(
      { ...parentState, tokens: 115 },
      {
        weekKey: '2027-W01',
        pace: 'steady',
        createdAt: '2026-12-31T16:10:00.000Z',
        updatedAt: '2026-12-31T16:10:00.000Z',
        items: [
          {
            id: 'sched-mom-1',
            questSetId: 'zh-g4-1',
            subjectId: 'chinese',
            title: '中文第一課',
            dayIndex: 1,
            source: 'parent',
          },
        ],
      },
    );
    parentCfg = {
      ...parentCfg,
      hasLocalChanges: true,
      localVaultTouched: false,
      pendingTokenDelta: 15,
    };
    const momConflictSync = await executeBidirectionalCloudSync({
      config: parentCfg,
      localPlayer: parentState,
      mode: 'sync',
      now: new Date(2026, 11, 31, 16, 15, 0),
      fetchImpl: mockFetch,
    });
    expect(momConflictSync.ok).toBe(true);
    expect(momConflictSync.action).toBe('merged-and-pushed');
    expect(momConflictSync.nextConfig.lastSyncedRev).toBe(3);
    expect(momConflictSync.nextConfig.pendingTokenDelta).toBe(0);
    expect(momConflictSync.nextPlayer?.tokens).toBe(80); // 100 - 35 + 15 = 80!
    expect(momConflictSync.nextPlayer?.weeklySchedules?.['2027-W01']?.items).toHaveLength(1);

    // 5. Kid pulls -> Fast-Forward adopts rev 3 (80 tokens + Mom's new schedule!)
    const kidReceiveSchedule = await executeBidirectionalCloudSync({
      config: kidCfg,
      localPlayer: kidState,
      mode: 'pull-only',
      fetchImpl: mockFetch,
    });
    expect(kidReceiveSchedule.ok).toBe(true);
    expect(kidReceiveSchedule.action).toBe('fast-forward');
    expect(kidReceiveSchedule.nextPlayer?.tokens).toBe(80);
    expect(kidReceiveSchedule.nextPlayer?.weeklySchedules?.['2027-W01']?.items).toHaveLength(1);
    expect(kidReceiveSchedule.nextPlayer?.parentPinHash).toBe(hashParentPin('1234'));

    // 6. Bug #7 regression: pull-only with unsynced local changes MUST merge & preserve pendingTokenDelta (never clobber!)
    const kidLocalUnsynced = { ...kidReceiveSchedule.nextPlayer!, tokens: 105 };
    const kidUnsyncedCfg: CloudSyncLocalConfig = {
      ...kidReceiveSchedule.nextConfig,
      hasLocalChanges: true,
      pendingTokenDelta: 25,
    };
    // Meanwhile mom pushes rev 4 (tokens 95, +15 bonus)
    await pushCloudSync(
      endpointUrl,
      secret,
      {
        baseRev: 3,
        state: { ...kidReceiveSchedule.nextPlayer!, tokens: 95 },
        deviceName: '媽媽手機',
      },
      mockFetch,
    );
    const pullWhileDirty = await executeBidirectionalCloudSync({
      config: kidUnsyncedCfg,
      localPlayer: kidLocalUnsynced,
      mode: 'pull-only',
      fetchImpl: mockFetch,
    });
    expect(pullWhileDirty.ok).toBe(true);
    expect(pullWhileDirty.nextPlayer?.tokens).toBe(120); // 95 (cloud) + 25 (kid local) = 120!
    expect(pullWhileDirty.nextConfig.hasLocalChanges).toBe(true);
    expect(pullWhileDirty.nextConfig.pendingTokenDelta).toBe(25);
    expect(pullWhileDirty.nextConfig.lastSyncedRev).toBe(4);

    // 7. Verify ping & unchanged pull directly
    const pingRes = await pingCloudSync(endpointUrl, secret, mockFetch);
    expect(pingRes.ok).toBe(true);
    expect(pingRes.rev).toBe(4);
    const unchangedRes = await pullCloudSync(endpointUrl, secret, { ifNoneMatchRev: 4 }, mockFetch);
    expect(unchangedRes.ok && unchangedRes.status === 'unchanged').toBe(true);
  });
});

describe('Unified Hardened Google Apps Script Sandbox Execution', () => {
  it('executes full Drive sync + N-1 prev.json + mutationId idempotency + Sheet formula protection + Nightly Digest + Weekly Report 3-layer security', () => {
    const secret = 'QvFamilyCloud_2026_Secret_123456';
    const dateRef = { value: '2026-12-31' };
    const code = buildUnifiedFamilyCloudAppsScript({
      secret,
      recipients: ['mom@example.com', 'dad@example.com'],
      options: {
        enableDailySheet: true,
        enableDailyEmail: true,
        dailyDigestHour: 21,
        notifyIfNoActivity: true,
        timeZone: 'America/Los_Angeles',
      },
    });
    const gas = makeGasSandbox(code, dateRef);

    // 1. Unauthorized secret strictly rejected
    expect(gas.post({ action: 'ping', secret: 'WRONG_SECRET_VALUE_999' }).ok).toBe(false);

    // 2. Ping empty cloud
    const p0 = gas.post({ action: 'ping', secret });
    expect(p0.ok).toBe(true);
    expect(p0.rev).toBe(0);
    expect(p0.hasData).toBe(false);

    // 3. Push rev 1 + rev 2 on same day -> updates same Sheet row in place & writes prev.json
    const p1 = createInitialPlayerState('Mina');
    const summaryDay1 = buildDailyProgressDigest(
      {
        ...p1,
        runHistory: [
          {
            id: 'r1',
            subjectId: 'english',
            questSetId: 'en-g4-1',
            questSetTitle: 'Unit 1',
            tokensEarned: 25,
            maxCombo: 4,
            accuracyPct: 95,
            completedAt: '2026-12-31T20:00:00.000Z',
          },
        ],
      },
      new Date(2026, 11, 31, 12, 0, 0),
    );

    const push1 = gas.post({
      action: 'push',
      secret,
      baseRev: 0,
      mutationId: 'mut_first_00000001',
      deviceName: '+小孩電腦',
      stateJson: exportPlayerStateCompactJson(p1),
      dailySummary: {
        ...summaryDay1,
        displayName: '=HYPERLINK("evil")',
        scheduleCompleted: 3,
        scheduleTotal: 5,
      },
    });
    expect(push1.ok).toBe(true);
    expect(push1.rev).toBe(1);

    // Bug #5 regression: re-sending exact same mutationId (simulating client 15s timeout retry) MUST return ok + idempotent (NO self-conflict / double-charge!)
    const retrySameMut = gas.post({
      action: 'push',
      secret,
      baseRev: 0,
      mutationId: 'mut_first_00000001',
      deviceName: '+小孩電腦',
      stateJson: exportPlayerStateCompactJson(p1),
      dailySummary: summaryDay1,
    });
    expect(retrySameMut.ok).toBe(true);
    expect(retrySameMut.idempotent).toBe(true);
    expect(retrySameMut.rev).toBe(1);

    // Bug #6 regression: Sheet cells neutralize formula injection (= / +) AND quote 3/5 + dateKey as text!
    const sheetRec = Array.from(gas.sheetsById.values())[0];
    expect(sheetRec.rows).toHaveLength(2);
    expect(sheetRec.rows[1][0]).toBe("'2026-12-31");
    expect(sheetRec.rows[1][1]).toBe('\'=HYPERLINK("evil")');
    expect(sheetRec.rows[1][2]).toBe("'3/5"); // Never auto-parsed as Date 2026/03/05!
    expect(sheetRec.rows[1][12]).toBe("'+小孩電腦");

    const push2 = gas.post({
      action: 'push',
      secret,
      baseRev: 1,
      mutationId: 'mut_second_0000002',
      deviceName: '小孩電腦',
      stateJson: exportPlayerStateCompactJson({ ...p1, tokens: 125 }),
      dailySummary: { ...summaryDay1, runsToday: 2, tokensEarnedToday: 50 },
    });
    expect(push2.ok).toBe(true);
    expect(push2.rev).toBe(2);

    // Verify N-1 backup file exists in Drive folder
    const folder = Array.from(gas.folders.values())[0];
    expect(folder.files.has('questvault-family-sync.json')).toBe(true);
    expect(folder.files.has('questvault-family-sync.prev.json')).toBe(true);
    const prevParsed = JSON.parse(folder.files.get('questvault-family-sync.prev.json')!.content);
    expect(prevParsed.rev).toBe(1);

    // Verify Sheet STILL has ONLY header + 1 row for 2026-12-31 (updated in place despite leading apostrophe!)
    expect(sheetRec.rows).toHaveLength(2);
    expect(sheetRec.rows[1][0]).toBe("'2026-12-31");
    expect(sheetRec.rows[1][3]).toBe(2); // updated runsToday = 2

    // Stale baseRev with different mutationId triggers conflict
    const stalePush = gas.post({
      action: 'push',
      secret,
      baseRev: 1,
      mutationId: 'mut_other_device_3',
      deviceName: '舊手機',
      stateJson: exportPlayerStateCompactJson(p1),
    });
    expect(stalePush.ok).toBe(false);
    expect(stalePush.conflict).toBe(true);
    expect(stalePush.rev).toBe(2);

    // Next day appends a new Sheet row (total 3 rows)
    dateRef.value = '2027-01-01';
    const push3 = gas.post({
      action: 'push',
      secret,
      baseRev: 2,
      mutationId: 'mut_day2_000000004',
      deviceName: '小孩電腦',
      stateJson: exportPlayerStateCompactJson({ ...p1, tokens: 150 }),
      dailySummary: {
        ...summaryDay1,
        dateKey: '2027-01-01',
        runsToday: '<script>alert(1)</script>' as unknown as number,
        schedulePendingTitles: 'not-an-array' as unknown as string[],
      },
    });
    expect(push3.ok).toBe(true);
    expect(sheetRec.rows).toHaveLength(3);
    expect(sheetRec.rows[2][0]).toBe("'2027-01-01");

    // 4. Nightly Daily Digest Trigger pins FAMILY_TIMEZONE (Bug #11) & deduplicates
    expect(gas.exportsObj.setupDailyEmailTrigger?.()).toEqual({
      ok: true,
      hour: 21,
      timeZone: 'America/Los_Angeles',
    });
    expect(gas.triggers).toHaveLength(1);
    expect(gas.triggers[0].timeZone).toBe('America/Los_Angeles');
    gas.exportsObj.setupDailyEmailTrigger?.();
    expect(gas.triggers).toHaveLength(1);

    // Active day digest handles coerced/non-array hostile summary safely with ZERO raw HTML injection (Bug #6)
    const d1 = gas.exportsObj.sendNightlyDailyDigest?.();
    expect(d1?.ok).toBe(true);
    expect(gas.sentEmails).toHaveLength(1);
    expect(gas.sentEmails[0].to).toBe('mom@example.com, dad@example.com');
    expect(gas.sentEmails[0].subject).toContain('[QuestVault 日報]');
    expect(gas.sentEmails[0].htmlBody).not.toContain('<script>');

    const d1Dup = gas.exportsObj.sendNightlyDailyDigest?.();
    expect(d1Dup?.skipped).toBe('already-sent-today');
    expect(gas.sentEmails).toHaveLength(1);

    // testDailyDigestNow bypasses same-day dedup
    const dTest = gas.exportsObj.testDailyDigestNow?.();
    expect(dTest?.ok).toBe(true);
    expect(gas.sentEmails).toHaveLength(2);

    // Inactive day (2027-01-02 with no push) sends gentle reminder email
    dateRef.value = '2027-01-02';
    const dNoAct = gas.exportsObj.sendNightlyDailyDigest?.();
    expect(dNoAct?.ok).toBe(true);
    expect(gas.sentEmails).toHaveLength(3);
    expect(gas.sentEmails[2].subject).toContain('今日尚無同步學習紀錄');

    // 5. Legacy WeeklyReportModal compatibility & allowlist hardening
    const spoofed = gas.post({
      secret,
      recipients: ['attacker@evil.com'],
      subject: 'Phish',
      textBody: 'bad',
      htmlBody: '<p>bad</p>',
    });
    expect(spoofed.ok).toBe(false);
    expect(String(spoofed.error)).toContain('白名單');

    const validWeekly = gas.post({
      secret,
      recipients: ['dad@example.com'],
      subject: 'W01\r\nBcc: evil@x.com',
      textBody: 'weekly ok',
      htmlBody: '<p>weekly ok</p>',
    });
    expect(validWeekly.ok).toBe(true);
    expect(gas.sentEmails[3].to).toBe('dad@example.com');
    expect(gas.sentEmails[3].subject).toBe('[QuestVault 週報] W01 Bcc: evil@x.com');

    // removeDailyEmailTrigger clears scheduled trigger
    gas.exportsObj.removeDailyEmailTrigger?.();
    expect(gas.triggers).toHaveLength(0);
  });

  it('omits SpreadsheetApp and MailApp code when add-on toggles are disabled (minimal Google OAuth scopes)', () => {
    const minimal = buildUnifiedFamilyCloudAppsScript({
      secret: 'QvMinimalSecret_2026_1234567890',
      options: {
        enableDailySheet: false,
        enableDailyEmail: false,
      },
    });
    expect(minimal).not.toContain('SpreadsheetApp');
    expect(minimal).not.toContain('MailApp');
    expect(minimal).not.toContain('ScriptApp');
    expect(minimal).toContain('DriveApp');

    // Still executes ping & push cleanly in sandbox without SpreadsheetApp/MailApp globals!
    const gas = makeGasSandbox(minimal, { value: '2026-12-31' });
    const pushRes = gas.post({
      action: 'push',
      secret: 'QvMinimalSecret_2026_1234567890',
      baseRev: 0,
      deviceName: 'Test',
      stateJson: exportPlayerStateCompactJson(createInitialPlayerState('Mina')),
    });
    expect(pushRes.ok).toBe(true);
    expect(pushRes.rev).toBe(1);
    const mailBlocked = gas.post({
      action: 'sendWeeklyReport',
      secret: 'QvMinimalSecret_2026_1234567890',
      subject: 'Weekly',
    });
    expect(mailBlocked.ok).toBe(false);
  });

  it('surfaces clean error messages when network or invalid state occurs in pushCloudSync', async () => {
    const failingFetch = vi.fn(async () => ({
      ok: false,
      status: 403,
      text: async () => 'Forbidden',
    })) as unknown as typeof fetch;
    const res = await pushCloudSync(
      'https://script.google.com/macros/s/abc/exec',
      generateCloudSyncSecret(),
      {
        baseRev: 0,
        state: createInitialPlayerState('Mina'),
        deviceName: 'Test',
      },
      failingFetch,
    );
    expect(res.ok).toBe(false);
    if (!res.ok && !res.conflict) {
      expect(res.error).toContain('HTTP 403');
    }
  });

  it('Pass-2 Bug #3 Case B regression: idempotent retry after a conflict-merge timeout restores committed remote stateJson', async () => {
    const secret = generateCloudSyncSecret();
    const gas = makeGasSandbox(
      buildUnifiedFamilyCloudAppsScript({
        secret,
        options: { enableDailySheet: false, enableDailyEmail: false },
      }),
      { value: '2026-12-31' },
    );
    const endpointUrl = 'https://script.google.com/macros/s/idempotent-merge/exec';

    // Cloud already at rev 6 with parent's remote schedule & unit
    const remoteRev6: PlayerState = {
      ...createInitialPlayerState('Mina'),
      tokens: 100,
      completedQuestSetIds: ['parent-remote-unit'],
    };
    const seed = gas.post({
      action: 'push',
      secret,
      baseRev: 0,
      deviceName: '媽媽手機',
      mutationId: 'mut_seed',
      stateJson: exportPlayerStateCompactJson(remoteRev6),
    });
    expect(seed.ok).toBe(true);
    const serverRevAfterSeed = Number(seed.rev);

    // Local device is behind (rev 5, no parent-remote-unit) with +20 local tokens
    const localPlayer: PlayerState = {
      ...createInitialPlayerState('Mina'),
      tokens: 120,
      completedQuestSetIds: ['kid-local-unit'],
    };
    const baseCfg: CloudSyncLocalConfig = {
      version: 1,
      enabled: true,
      endpointUrl,
      secret,
      deviceId: 'dev_case_b',
      deviceName: '小孩電腦',
      deviceRole: 'child-primary',
      autoSync: false,
      startInParentView: false,
      lastSyncedRev: serverRevAfterSeed + 10, // force conflict against serverRevAfterSeed
      hasLocalChanges: true,
      localVaultTouched: false,
      pendingTokenDelta: 20,
      pendingStarDustDelta: 0,
    };

    // Call 1 returns conflict; Call 2 commits merged state to GAS then simulates client timeout!
    let callIdx = 0;
    const timeoutOnMergedPushFetch = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
      callIdx += 1;
      const payload = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
      const out = gas.post(payload);
      if (callIdx === 2) {
        // Server committed rev = serverRevAfterSeed + 1, but client hits timeout
        throw new Error('AbortError');
      }
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify(out),
      } as Response;
    }) as unknown as typeof fetch;

    const firstTry = await executeBidirectionalCloudSync({
      config: baseCfg,
      localPlayer,
      mode: 'sync',
      fetchImpl: timeoutOnMergedPushFetch,
    });
    expect(firstTry.ok).toBe(false);
    expect(firstTry.nextConfig.pendingMutationId).toBeTruthy();

    // Retry with persisted pendingMutationId against live GAS (now succeeds via idempotent match!)
    const normalFetch = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
      const payload = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
      const out = gas.post(payload);
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify(out),
      } as Response;
    }) as unknown as typeof fetch;

    const retryRes = await executeBidirectionalCloudSync({
      config: firstTry.nextConfig,
      localPlayer,
      mode: 'sync',
      fetchImpl: normalFetch,
    });
    expect(retryRes.ok).toBe(true);
    expect(retryRes.action).toBe('merged-and-pushed');
    expect(retryRes.nextPlayer?.completedQuestSetIds).toContain('parent-remote-unit');
    expect(retryRes.nextPlayer?.completedQuestSetIds).toContain('kid-local-unit');
    expect(retryRes.nextPlayer?.tokens).toBe(120);
  });

  it('Security hardening: strictly locks cloud endpoints to script.google.com, Sheet links to docs.google.com, and rejects GAS force overwrite', async () => {
    const secret = generateCloudSyncSecret();

    // 1. Official personal & Workspace GAS URLs are accepted
    expect(
      sanitizeCloudSyncEndpointUrl('https://script.google.com/macros/s/AKfycb12345_abc/exec'),
    ).toBe('https://script.google.com/macros/s/AKfycb12345_abc/exec');
    expect(
      sanitizeCloudSyncEndpointUrl(
        'https://script.google.com/a/macros/myfamily.org/s/AKfycb12345_abc/exec',
      ),
    ).toBe('https://script.google.com/a/macros/myfamily.org/s/AKfycb12345_abc/exec');

    // 2. Non-Google HTTPS phishing domains, suffix-spoofed domains, custom ports, query strings & non-/exec paths are rejected
    for (const badUrl of [
      'https://evil.example/macros/s/AKfycb12345/exec',
      'https://script.google.com.evil.example/macros/s/AKfycb12345/exec',
      'https://script.google.com:8443/macros/s/AKfycb12345/exec',
      'https://script.google.com/macros/s/AKfycb12345/dev',
      'https://script.google.com/macros/s/AKfycb12345/exec?x=1',
      'https://script.google.com/macros/s/AKfycb12345/exec#frag',
      'https://script.google.com/a/macros/bad..domain/s/AKfycb12345/exec',
      'https://script.google.com/home',
    ]) {
      expect(sanitizeCloudSyncEndpointUrl(badUrl)).toBeUndefined();
      expect(
        encodeCloudPairingUrl('https://epoche.github.io/questvault/', {
          endpointUrl: badUrl,
          secret,
          deviceRole: 'parent-remote',
          deviceName: 'Test',
        }),
      ).toBeNull();
    }

    // Crafted phishing #qv-pair= hash pointing to evil.example MUST be rejected by decodeCloudPairingHash
    const evilPayloadJson = JSON.stringify({
      v: 1,
      u: 'https://evil.example/macros/s/steal/exec',
      s: secret,
      r: 'parent-remote',
      n: 'Fake',
    });
    const evilHash =
      '#qv-pair=' +
      Buffer.from(evilPayloadJson, 'utf8')
        .toString('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
    expect(decodeCloudPairingHash(evilHash)).toBeNull();

    // pingCloudSync refuses to even call fetch for non-script.google.com endpoints
    const spyFetch = vi.fn();
    const blockedPing = await pingCloudSync(
      'https://evil.example/macros/s/steal/exec',
      secret,
      spyFetch as unknown as typeof fetch,
    );
    expect(blockedPing.ok).toBe(false);
    expect(spyFetch).not.toHaveBeenCalled();

    // 3. Google Sheet URL lock strictly allows docs.google.com/spreadsheets/d/... only
    expect(sanitizeGoogleSheetUrl('https://docs.google.com/spreadsheets/d/sheet_123')).toBe(
      'https://docs.google.com/spreadsheets/d/sheet_123',
    );
    expect(
      sanitizeGoogleSheetUrl('https://docs.google.com/spreadsheets/d/sheet_123/edit#gid=0'),
    ).toBe('https://docs.google.com/spreadsheets/d/sheet_123/edit#gid=0');
    expect(sanitizeGoogleSheetUrl('https://evil.example/spreadsheets/d/sheet_123')).toBeUndefined();
    expect(sanitizeGoogleSheetUrl('https://docs.google.com/document/d/sheet_123')).toBeUndefined();
    expect(
      sanitizeGoogleSheetUrl('https://docs.google.com/spreadsheets/d/sheet_123?redirect=evil'),
    ).toBeUndefined();

    // 4. Generated GAS strictly ignores `force: true` and still returns conflict when baseRev !== currentRev
    const script = buildUnifiedFamilyCloudAppsScript({
      secret,
      options: { enableDailySheet: false, enableDailyEmail: false },
    });
    expect(script).not.toContain('data.force');
    const gas = makeGasSandbox(script, { value: '2026-12-31' });
    const s1 = exportPlayerStateCompactJson({
      ...createInitialPlayerState('Mina'),
      tokens: 200,
    });
    const seed = gas.post({
      action: 'push',
      secret,
      baseRev: 0,
      deviceName: '小孩電腦',
      mutationId: 'mut_seed_1',
      stateJson: s1,
    });
    expect(seed.ok).toBe(true);
    expect(seed.rev).toBe(1);

    const attemptedForce = gas.post({
      action: 'push',
      secret,
      baseRev: 0,
      force: true,
      deviceName: 'Attacker',
      mutationId: 'mut_force_bad',
      stateJson: exportPlayerStateCompactJson(createInitialPlayerState('Wiped')),
    });
    expect(attemptedForce.ok).toBe(false);
    expect(attemptedForce.conflict).toBe(true);
    expect(attemptedForce.rev).toBe(1);
  });
});
