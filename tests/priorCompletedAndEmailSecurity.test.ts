import { describe, expect, it, vi } from 'vitest';
import { createInitialPlayerState } from '../src/core/economy';
import {
  buildEffectiveDailyLog,
  foldExternalCourseIntoArchivedLog,
} from '../src/core/dailyLedger';
import {
  completeExternalLessonCheckIn,
  computeReturnTaiwanProgress,
  deleteExternalCourseTrack,
  getNextUncompletedLessonsForCourse,
  getPendingVoiceReviewLessons,
  isExternalLessonDone,
  markExternalLessonsPriorCompletedUpTo,
  sanitizeExternalCourseTrack,
  setCourseAllPriorCompleted,
  setReturnTaiwanTargetDate,
  togglePriorCompletedExternalLesson,
  toggleSkipExternalLesson,
  upsertExternalCourseTrack,
} from '../src/core/externalCourses';
import {
  instantiateExternalTemplate,
  TAIWAN_EXTERNAL_COURSE_TEMPLATES,
} from '../src/core/externalCourseTemplates';
import { getIsoWeekKey } from '../src/core/playerHelpers';
import {
  exportPlayerStateCompactJson,
  exportPlayerStateJson,
  importPlayerStateJson,
  mergePreservedLocalSecurity,
} from '../src/core/repository';
import { generateSmartWeeklySchedule } from '../src/core/scheduleGenerator';
import type { PlayerState, WeeklySchedule } from '../src/core/types';
import {
  buildHardenedAppsScriptTemplate,
  buildWeeklySummaryReport,
  generateWebhookSecret,
  sanitizeWebhookSecret,
  sanitizeWeeklyReportEmailConfig,
  sendWeeklyReportViaWebhook,
  setWeeklyReportEmailConfig,
} from '../src/core/weeklyReport';
import {
  computeTodayMissions,
  getScheduledItemCompletion,
  saveWeeklySchedule,
  verifyDailyMissionChestEligibility,
} from '../src/core/weeklySchedule';

function setupOneStudyCourse(): { player: PlayerState; courseId: string; lessonIds: string[] } {
  let player = createInitialPlayerState('Mina');
  const tpl = TAIWAN_EXTERNAL_COURSE_TEMPLATES.find((t) => t.id === 'os115-nani-chinese-g4-1')!;
  const track = instantiateExternalTemplate(tpl, player, '2026-12-01T08:00:00.000Z');
  player = upsertExternalCourseTrack(player, track);
  player = setReturnTaiwanTargetDate(player, '2029-07-15', '2026-12-30');
  return {
    player,
    courseId: track.id,
    lessonIds: track.lessons.map((l) => l.id),
  };
}

describe('OneStudy+ Prior-Completed (先前已上過) Single & Batch Marking', () => {
  it('toggles single priorCompleted without awarding tokens, delayed reviews, or polluting daily trends / weekly reports', () => {
    const { player: base, courseId, lessonIds } = setupOneStudyCourse();
    const initialTokens = base.tokens;
    const now = new Date(2026, 11, 30, 14, 0, 0, 0);

    // Toggle lesson 0 as priorCompleted
    const p1 = togglePriorCompletedExternalLesson(base, courseId, lessonIds[0]);
    const lesson0 = p1.externalCourses![0].lessons[0];
    expect(lesson0.priorCompleted).toBe(true);
    expect(lesson0.completedAt).toBeUndefined();
    expect(isExternalLessonDone(lesson0)).toBe(true);

    // Zero token inflation, zero delayed reviews, zero pending voice reviews
    expect(p1.tokens).toBe(initialTokens);
    expect(p1.delayedReviews ?? []).toHaveLength(0);
    expect(getPendingVoiceReviewLessons(p1)).toHaveLength(0);

    // Zero daily ledger / archived log inflation (even if deleted later)
    const effectiveLog = buildEffectiveDailyLog(p1);
    expect(Object.keys(effectiveLog)).toHaveLength(0);
    const archivedAfterFold = foldExternalCourseIntoArchivedLog(undefined, p1.externalCourses![0]);
    expect(archivedAfterFold).toBeUndefined();
    const deletedState = deleteExternalCourseTrack(p1, courseId);
    expect(Object.keys(buildEffectiveDailyLog(deletedState))).toHaveLength(0);

    // Counts toward Return-to-Taiwan progress & reduces remaining, NEVER inflates 8-week recent pace
    const rtBefore = computeReturnTaiwanProgress(base, '2026-12-30');
    const rtAfter = computeReturnTaiwanProgress(p1, '2026-12-30');
    expect(rtAfter.completedLessons).toBe(rtBefore.completedLessons + 1);
    expect(rtAfter.verifiedLessons).toBe(rtBefore.verifiedLessons + 1);
    expect(rtAfter.remainingLessons).toBe(rtBefore.remainingLessons - 1);
    expect(rtAfter.actualRecentTotalPerWeek).toBe(0);

    // Weekly report excludes priorCompleted from watchedThisWeek
    const report = buildWeeklySummaryReport(p1, now);
    expect(report.oneStudy.watchedThisWeek).toBe(0);
    expect(report.oneStudy.watchedLessonsThisWeek).toHaveLength(0);

    // Next uncompleted lessons & weekly schedule automatically skip priorCompleted lesson 0
    const nextLessons = getNextUncompletedLessonsForCourse(p1.externalCourses![0], 3);
    expect(nextLessons[0].id).toBe(lessonIds[1]);

    // Toggle back off cleanly
    const p2 = togglePriorCompletedExternalLesson(p1, courseId, lessonIds[0]);
    expect(p2.externalCourses![0].lessons[0].priorCompleted).toBeUndefined();
    expect(isExternalLessonDone(p2.externalCourses![0].lessons[0])).toBe(false);
  });

  it('batch-marks up to target lesson (#1..N) and whole course while preserving real kid check-ins', () => {
    const { player: base, courseId, lessonIds } = setupOneStudyCourse();
    const checkInTime = new Date(2026, 11, 29, 10, 0, 0, 0);

    // Child genuinely checks in lesson #2 (index 1)
    const checkInRes = completeExternalLessonCheckIn(base, {
      courseId,
      lessonId: lessonIds[1],
      selfRating: 'got-it',
      teachBackNote: '孩子真的看完並講解了',
      now: checkInTime,
    });
    const tokensAfterKidCheckIn = checkInRes.state.tokens;
    const delayedCountAfterKidCheckIn = (checkInRes.state.delayedReviews ?? []).length;

    // Parent marks #1..#4 (indices 0..3) as prior completed
    const afterUpTo = markExternalLessonsPriorCompletedUpTo(
      checkInRes.state,
      courseId,
      lessonIds[3],
    );
    const lessonsUpTo = afterUpTo.externalCourses![0].lessons;
    expect(lessonsUpTo[0].priorCompleted).toBe(true);
    expect(lessonsUpTo[0].completedAt).toBeUndefined();
    // Real kid check-in at index 1 MUST stay intact (not overwritten with priorCompleted!)
    expect(lessonsUpTo[1].completedAt).toBe(checkInTime.toISOString());
    expect(lessonsUpTo[1].priorCompleted).toBeUndefined();
    expect(lessonsUpTo[1].teachBackNote).toBe('孩子真的看完並講解了');
    expect(lessonsUpTo[2].priorCompleted).toBe(true);
    expect(lessonsUpTo[3].priorCompleted).toBe(true);
    expect(lessonsUpTo[4].priorCompleted).toBeUndefined();

    // Still zero extra tokens or delayed reviews
    expect(afterUpTo.tokens).toBe(tokensAfterKidCheckIn);
    expect((afterUpTo.delayedReviews ?? []).length).toBe(delayedCountAfterKidCheckIn);

    // Mark entire course as prior completed
    const afterAll = setCourseAllPriorCompleted(afterUpTo, courseId, true);
    const allLessons = afterAll.externalCourses![0].lessons;
    expect(allLessons.every((l) => isExternalLessonDone(l))).toBe(true);
    expect(allLessons[1].completedAt).toBe(checkInTime.toISOString());
    expect(allLessons[1].priorCompleted).toBeUndefined();
    expect(getNextUncompletedLessonsForCourse(afterAll.externalCourses![0], 5)).toHaveLength(0);

    // Undo whole-course prior completed: clears priorCompleted flags, keeps real kid check-in!
    const afterUndoAll = setCourseAllPriorCompleted(afterAll, courseId, false);
    const undoneLessons = afterUndoAll.externalCourses![0].lessons;
    expect(undoneLessons[0].priorCompleted).toBeUndefined();
    expect(undoneLessons[1].completedAt).toBe(checkInTime.toISOString());
    expect(undoneLessons[3].priorCompleted).toBeUndefined();
  });

  it('keeps priorCompleted mutually exclusive with skipped and marks existing scheduled item done cleanly', () => {
    const { player: base, courseId, lessonIds } = setupOneStudyCourse();
    const now = new Date(2026, 11, 30, 14, 0, 0, 0);
    const weekKey = getIsoWeekKey(now);

    // Skip lesson 0, then mark priorCompleted -> skipped clears
    const skipped = toggleSkipExternalLesson(base, courseId, lessonIds[0]);
    expect(skipped.externalCourses![0].lessons[0].skipped).toBe(true);
    const prior = togglePriorCompletedExternalLesson(skipped, courseId, lessonIds[0]);
    expect(prior.externalCourses![0].lessons[0].priorCompleted).toBe(true);
    expect(prior.externalCourses![0].lessons[0].skipped).toBeUndefined();

    // Schedule lesson 1, then parent marks lesson 1 as priorCompleted -> schedule item reports done without fake completedAt
    const sched: WeeklySchedule = {
      weekKey,
      pace: 'steady',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      items: [
        {
          id: 'ext-item-1',
          questSetId: `ext:${courseId}:${lessonIds[1]}`,
          subjectId: 'chinese',
          title: base.externalCourses![0].lessons[1].title,
          dayIndex: 2,
          source: 'external-course',
          kind: 'external',
          externalCourseId: courseId,
          externalLessonId: lessonIds[1],
        },
      ],
    };
    let scheduledPlayer = saveWeeklySchedule(prior, sched);
    scheduledPlayer = togglePriorCompletedExternalLesson(scheduledPlayer, courseId, lessonIds[1]);
    const weekStartMs = new Date(2026, 11, 28, 0, 0, 0, 0).getTime();
    const weekEndMs = weekStartMs + 7 * 86_400_000;
    const completion = getScheduledItemCompletion(
      sched.items[0],
      scheduledPlayer,
      weekStartMs,
      weekEndMs,
    );
    expect(completion.done).toBe(true);
    expect(completion.completedAt).toBeUndefined();

    // Fresh weekly schedule generation skips priorCompleted lessons 0 & 1 and picks lesson 2+
    const generated = generateSmartWeeklySchedule(scheduledPlayer, {
      targetWeekKey: weekKey,
      pace: 'steady',
      now,
    });
    const extItems = generated.items.filter((i) => i.externalCourseId === courseId);
    expect(extItems.every((i) => i.externalLessonId !== lessonIds[0] && i.externalLessonId !== lessonIds[1])).toBe(
      true,
    );
  });

  it('preserves priorCompleted across JSON backup round-trip and sanitizes conflicting flags', () => {
    const { player: base, courseId, lessonIds } = setupOneStudyCourse();
    const marked = markExternalLessonsPriorCompletedUpTo(base, courseId, lessonIds[2]);

    const json = exportPlayerStateJson(marked);
    const imported = importPlayerStateJson(json);
    expect(imported.ok).toBe(true);
    if (!imported.ok) return;
    expect(imported.state.externalCourses![0].lessons[0].priorCompleted).toBe(true);
    expect(imported.state.externalCourses![0].lessons[2].priorCompleted).toBe(true);
    expect(imported.state.externalCourses![0].lessons[3].priorCompleted).toBeUndefined();

    // Conflicting raw payload: completedAt wins over skipped & priorCompleted; skipped wins over priorCompleted
    const sanitized = sanitizeExternalCourseTrack({
      id: 'c-tampered',
      platformName: 'OneStudy+',
      subjectId: 'chinese',
      gradeLevel: 'g4-1',
      title: '測試課',
      lessonsPerWeek: 2,
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
      lessons: [
        {
          id: 'l-both-done',
          title: '真實完成優先',
          completedAt: '2026-12-20T10:00:00.000Z',
          skipped: true,
          priorCompleted: true,
        },
        {
          id: 'l-both-skip',
          title: '略過優先',
          skipped: true,
          priorCompleted: true,
        },
        {
          id: 'l-prior-only',
          title: '先前已上過',
          priorCompleted: true,
        },
      ],
    });
    expect(sanitized).not.toBeNull();
    expect(sanitized!.lessons[0].completedAt).toBe('2026-12-20T10:00:00.000Z');
    expect(sanitized!.lessons[0].skipped).toBeUndefined();
    expect(sanitized!.lessons[0].priorCompleted).toBeUndefined();

    expect(sanitized!.lessons[1].skipped).toBe(true);
    expect(sanitized!.lessons[1].priorCompleted).toBeUndefined();

    expect(sanitized!.lessons[2].priorCompleted).toBe(true);
  });

  it('Bug #3 & #6 regressions: never unlocks Daily Mission Chest from priorCompleted-only schedule and preserves skipped lessons on batch mark', () => {
    const { player: base, courseId, lessonIds } = setupOneStudyCourse();
    const now = new Date(2026, 11, 30, 14, 0, 0, 0); // Wednesday (dayIndex 3)
    const weekKey = getIsoWeekKey(now);

    // Bug #6: Explicitly skip lesson #1 (index 1), then batch-mark up to #3 and whole course -> lesson #1 MUST stay skipped!
    let p = toggleSkipExternalLesson(base, courseId, lessonIds[1]);
    p = markExternalLessonsPriorCompletedUpTo(p, courseId, lessonIds[3]);
    expect(p.externalCourses![0].lessons[0].priorCompleted).toBe(true);
    expect(p.externalCourses![0].lessons[1].skipped).toBe(true);
    expect(p.externalCourses![0].lessons[1].priorCompleted).toBeUndefined();
    expect(p.externalCourses![0].lessons[2].priorCompleted).toBe(true);
    p = setCourseAllPriorCompleted(p, courseId, true);
    expect(p.externalCourses![0].lessons[1].skipped).toBe(true);
    expect(p.externalCourses![0].lessons[1].priorCompleted).toBeUndefined();

    // Bug #3: Schedule ONLY one OneStudy+ lesson for today (Wednesday, dayIndex 3) and mark it priorCompleted
    const onlyPriorSched: WeeklySchedule = {
      weekKey,
      pace: 'steady',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      items: [
        {
          id: 'today-prior-only',
          questSetId: `ext:${courseId}:${lessonIds[0]}`,
          subjectId: 'chinese',
          title: base.externalCourses![0].lessons[0].title,
          dayIndex: 3,
          source: 'external-course',
          kind: 'external',
          externalCourseId: courseId,
          externalLessonId: lessonIds[0],
        },
      ],
    };
    const pOnlyPrior = saveWeeklySchedule(p, onlyPriorSched);
    const snapOnlyPrior = computeTodayMissions(pOnlyPrior, now);
    expect(snapOnlyPrior.todayTotal).toBe(1);
    expect(snapOnlyPrior.todayCompleted).toBe(1);
    expect(snapOnlyPrior.canClaimChest).toBe(false);
    expect(verifyDailyMissionChestEligibility(pOnlyPrior, now)).toBe(false);

    // Adding 1 genuinely completed QuestVault quest today alongside the priorCompleted lesson unlocks chest fairly
    const mixedSched: WeeklySchedule = {
      ...onlyPriorSched,
      items: [
        ...onlyPriorSched.items,
        {
          id: 'today-real-qv',
          questSetId: 'en-g4-1',
          subjectId: 'english',
          title: 'English Unit 1',
          dayIndex: 3,
          source: 'auto',
        },
      ],
    };
    const pMixed: PlayerState = {
      ...saveWeeklySchedule(p, mixedSched),
      runHistory: [
        {
          id: 'run-real-1',
          subjectId: 'english',
          questSetId: 'en-g4-1',
          questSetTitle: 'English Unit 1',
          tokensEarned: 35,
          maxCombo: 4,
          accuracyPct: 90,
          completedAt: now.toISOString(),
        },
      ],
    };
    const snapMixed = computeTodayMissions(pMixed, now);
    expect(snapMixed.canClaimChest).toBe(true);
    expect(verifyDailyMissionChestEligibility(pMixed, now)).toBe(true);
  });
});

describe('Google Apps Script 3-Layer Hardened Email Security', () => {
  it('generates and validates 24-char cryptographic webhook secrets safely', () => {
    const s1 = generateWebhookSecret();
    const s2 = generateWebhookSecret();
    expect(s1).toHaveLength(24);
    expect(s2).toHaveLength(24);
    expect(s1).not.toBe(s2);
    expect(sanitizeWebhookSecret(s1)).toBe(s1);

    // Reject weak / malformed / injection strings
    expect(sanitizeWebhookSecret('short')).toBeUndefined();
    expect(sanitizeWebhookSecret('has space inside 123456')).toBeUndefined();
    expect(sanitizeWebhookSecret('bad"quote;alert(1)12345')).toBeUndefined();
    expect(sanitizeWebhookSecret('a'.repeat(65))).toBeUndefined();

    const cfg = sanitizeWeeklyReportEmailConfig({
      recipients: ['mom@example.com'],
      webhookUrl: 'https://script.google.com/macros/s/abc/exec',
      webhookSecret: s1,
    });
    expect(cfg?.webhookSecret).toBe(s1);
  });

  it('strips both webhookUrl AND webhookSecret from portable JSON/QV1 exports and preserves local device secrets on restore', () => {
    const secret = generateWebhookSecret();
    let local = createInitialPlayerState('Mina');
    local = setWeeklyReportEmailConfig(local, {
      recipients: ['mom@example.com'],
      webhookUrl: 'https://script.google.com/macros/s/local-secret/exec',
      webhookSecret: secret,
    });

    const prettyJson = exportPlayerStateJson(local);
    const compactJson = exportPlayerStateCompactJson(local);
    expect(prettyJson).not.toContain('local-secret');
    expect(prettyJson).not.toContain(secret);
    expect(compactJson).not.toContain('local-secret');
    expect(compactJson).not.toContain(secret);

    // Restoring an incoming backup with a spoofed webhook/secret MUST preserve local device's secret and ignore incoming
    const incoming = setWeeklyReportEmailConfig(createInitialPlayerState('Mina'), {
      recipients: ['mom@example.com', 'dad@example.com'],
      webhookUrl: 'https://evil.example.com/steal',
      webhookSecret: 'SPOOFED_INCOMING_SECRET_999',
    });
    const merged = mergePreservedLocalSecurity(local, incoming);
    expect(merged.weeklyReportEmailConfig).toEqual({
      recipients: ['mom@example.com', 'dad@example.com'],
      webhookUrl: 'https://script.google.com/macros/s/local-secret/exec',
      webhookSecret: secret,
    });
  });

  it('passes webhookSecret in POST payload when sending via webhook', async () => {
    const secret = generateWebhookSecret();
    const report = buildWeeklySummaryReport(
      createInitialPlayerState('Mina'),
      new Date(2026, 11, 30, 14, 0, 0, 0),
    );
    const fetchSpy = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
      const parsed = JSON.parse(String(init?.body ?? '{}'));
      expect(parsed.secret).toBe(secret);
      expect(parsed.recipients).toEqual(['mom@example.com']);
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ ok: true }),
      } as Response;
    });

    const res = await sendWeeklyReportViaWebhook(
      'https://script.google.com/macros/s/abc123/exec',
      ['mom@example.com'],
      report,
      fetchSpy as unknown as typeof fetch,
      secret,
    );
    expect(res.ok).toBe(true);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('executes generated hardened Apps Script doPost and enforces all 3 security layers in sandbox', () => {
    const secret = 'QvSec_2026_TestToken_9999';
    const scriptCode = buildHardenedAppsScriptTemplate(
      ['mom@example.com', 'dad@example.com'],
      secret,
    );

    const sentEmails: Array<{ to: string; subject: string; body: string; htmlBody: string }> = [];
    const propStore = new Map<string, string>();
    const mocks = {
      MailApp: {
        sendEmail: (opts: { to: string; subject: string; body: string; htmlBody: string }) => {
          sentEmails.push(opts);
        },
      },
      PropertiesService: {
        getScriptProperties: () => ({
          getProperty: (k: string) => propStore.get(k) ?? null,
          setProperty: (k: string, v: string) => {
            propStore.set(k, v);
          },
        }),
      },
      Utilities: {
        formatDate: () => '2026-12-30',
      },
      Session: {
        getScriptTimeZone: () => 'America/Los_Angeles',
      },
      ContentService: {
        MimeType: { JSON: 'application/json' },
        createTextOutput: (txt: string) => ({
          _raw: txt,
          setMimeType: () => ({ _raw: txt }),
        }),
      },
    };

    // Instantiate the generated Apps Script in an isolated function scope
    const factory = new Function(
      'MailApp',
      'PropertiesService',
      'Utilities',
      'Session',
      'ContentService',
      `${scriptCode}\nreturn { doPost: doPost, ALLOWED_TO: ALLOWED_TO, SECRET_TOKEN: SECRET_TOKEN, MAX_PER_DAY: MAX_PER_DAY };`,
    );
    const gas = factory(
      mocks.MailApp,
      mocks.PropertiesService,
      mocks.Utilities,
      mocks.Session,
      mocks.ContentService,
    ) as {
      doPost: (e: { postData: { contents: string } }) => { _raw: string };
      ALLOWED_TO: string[];
      SECRET_TOKEN: string;
      MAX_PER_DAY: number;
    };

    expect(gas.ALLOWED_TO).toEqual(['mom@example.com', 'dad@example.com']);
    expect(gas.SECRET_TOKEN).toBe(secret);
    expect(gas.MAX_PER_DAY).toBe(5);

    const invoke = (payload: Record<string, unknown>) =>
      JSON.parse(gas.doPost({ postData: { contents: JSON.stringify(payload) } })._raw) as {
        ok: boolean;
        error?: string;
      };

    // Layer 1: Missing or wrong secret is strictly rejected
    const badRes = invoke({
      secret: 'WRONG_SECRET',
      recipients: ['mom@example.com'],
      subject: 'Hello',
    });
    expect(badRes.ok).toBe(false);
    expect(sentEmails).toHaveLength(0);

    // Layer 2 (Bug #5): Attacker passing ONLY unlisted external email is REJECTED (zero misdelivery!)
    const spoofedRecipientRes = invoke({
      secret,
      recipients: ['hacker@evil.com'],
      subject: 'Wire me $10000',
      textBody: 'phish',
      htmlBody: '<p>phish</p>',
    });
    expect(spoofedRecipientRes.ok).toBe(false);
    expect(spoofedRecipientRes.error).toContain('白名單');
    expect(sentEmails).toHaveLength(0);

    // Omitting recipients sends to full ALLOWED_TO; CRLF & loose "[QuestVault Urgent]" prefix are sanitized & forced to "[QuestVault 週報] "
    const defaultAllowRes = invoke({
      secret,
      subject: '[QuestVault Urgent]\r\nBcc: evil@x.com',
      textBody: 'ok',
      htmlBody: '<p>ok</p>',
    });
    expect(defaultAllowRes.ok).toBe(true);
    expect(sentEmails).toHaveLength(1);
    expect(sentEmails[0].to).toBe('mom@example.com, dad@example.com');
    expect(sentEmails[0].subject).toBe('[QuestVault 週報] [QuestVault Urgent] Bcc: evil@x.com');

    // Valid subset of ALLOWED_TO ignores unlisted addresses and sends ONLY to allowed address
    const subsetRes = invoke({
      secret,
      recipients: ['dad@example.com', 'stranger@evil.com'],
      subject: '[QuestVault 週報] W53',
      textBody: 'ok',
      htmlBody: '<p>ok</p>',
    });
    expect(subsetRes.ok).toBe(true);
    expect(sentEmails[1].to).toBe('dad@example.com');
    expect(sentEmails[1].subject).toBe('[QuestVault 週報] W53');

    // Layer 3: Daily rate limit MAX_PER_DAY = 5 blocks the 6th email on the same day
    for (let i = 0; i < 3; i++) {
      expect(invoke({ secret, recipients: ['mom@example.com'], subject: '[QuestVault 週報] ok' }).ok).toBe(
        true,
      );
    }
    expect(sentEmails).toHaveLength(5);
    const sixth = invoke({ secret, recipients: ['mom@example.com'], subject: '[QuestVault 週報] 6th' });
    expect(sixth.ok).toBe(false);
    expect(sixth.error).toContain('上限');
    expect(sentEmails).toHaveLength(5);
  });
});
