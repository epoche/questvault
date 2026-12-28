import { describe, expect, it, vi } from 'vitest';
import { createInitialPlayerState } from '../src/core/economy';
import {
  completeExternalLessonCheckIn,
  setReturnTaiwanTargetDate,
  upsertExternalCourseTrack,
} from '../src/core/externalCourses';
import {
  instantiateExternalTemplate,
  TAIWAN_EXTERNAL_COURSE_TEMPLATES,
} from '../src/core/externalCourseTemplates';
import { buildParentActionAlerts } from '../src/core/parentSoloCheck';
import { getIsoWeekKey } from '../src/core/playerHelpers';
import {
  exportPlayerStateCompactJson,
  exportPlayerStateJson,
  importPlayerStateJson,
  mergePreservedLocalSecurity,
} from '../src/core/repository';
import { addSoloCheckToPlayer } from '../src/core/soloCheck';
import type { PlayerState, WeeklySchedule } from '../src/core/types';
import {
  buildWeeklyReportMailtoUrl,
  buildWeeklySummaryReport,
  escapeHtml,
  formatWeeklyReportHtmlEmail,
  formatWeeklyReportPlainText,
  GOOGLE_APPS_SCRIPT_TEMPLATE,
  MAX_MAILTO_URL_CHARS,
  parseRecipientsInput,
  sanitizeEmailAddress,
  sanitizeWebhookUrl,
  sanitizeWeeklyReportEmailConfig,
  sendWeeklyReportViaWebhook,
  setWeeklyReportEmailConfig,
} from '../src/core/weeklyReport';
import { getNextIsoWeekKey, saveWeeklySchedule } from '../src/core/weeklySchedule';

function makeWednesday(): Date {
  // 2026-12-30 is Wednesday of 2026-W53
  return new Date(2026, 11, 30, 14, 0, 0, 0);
}

describe('Weekly Summary Report Engine & Secure Email Config', () => {
  it('validates & parses recipient emails and strictly enforces HTTPS non-SSRF webhook URLs', () => {
    expect(sanitizeEmailAddress('  Mom@Example.COM ')).toBe('mom@example.com');
    expect(sanitizeEmailAddress('bad<script>@x.com')).toBeNull();
    expect(sanitizeEmailAddress('not-an-email')).toBeNull();

    const parsed = parseRecipientsInput(
      'mom@example.com, DAD@example.com、invalid-addr ; mom@example.com a@b.co c@d.co e@f.co g@h.co i@j.co',
    );
    expect(parsed.valid).toEqual([
      'mom@example.com',
      'dad@example.com',
      'a@b.co',
      'c@d.co',
      'e@f.co',
    ]);
    expect(parsed.invalid).toEqual(['invalid-addr']);

    expect(sanitizeWebhookUrl('https://script.google.com/macros/s/abc123/exec')).toBe(
      'https://script.google.com/macros/s/abc123/exec',
    );
    // Reject non-HTTPS, credentials, localhost/local/internal domains, IPv4, and IPv6 literals
    expect(sanitizeWebhookUrl('http://script.google.com/macros/s/abc/exec')).toBeUndefined();
    expect(sanitizeWebhookUrl('javascript:alert(1)')).toBeUndefined();
    expect(sanitizeWebhookUrl('https://localhost/exec')).toBeUndefined();
    expect(sanitizeWebhookUrl('https://foo.localhost/exec')).toBeUndefined();
    expect(sanitizeWebhookUrl('https://printer.local/exec')).toBeUndefined();
    expect(sanitizeWebhookUrl('https://metadata.google.internal/exec')).toBeUndefined();
    expect(sanitizeWebhookUrl('https://127.0.0.1/exec')).toBeUndefined();
    expect(sanitizeWebhookUrl('https://169.254.169.254/latest/meta-data/')).toBeUndefined();
    expect(sanitizeWebhookUrl('https://192.168.1.1/admin')).toBeUndefined();
    expect(sanitizeWebhookUrl('https://10.0.0.1/exec')).toBeUndefined();
    expect(sanitizeWebhookUrl('https://[::ffff:127.0.0.1]/exec')).toBeUndefined();
    expect(sanitizeWebhookUrl('https://user:secret@script.google.com/macros/s/x/exec')).toBeUndefined();
  });

  it('aggregates all 4 report sections accurately: current week + delays, next week, OneStudy+ & weak spots', () => {
    const now = makeWednesday();
    const curWeek = getIsoWeekKey(now);
    const nextWeek = getNextIsoWeekKey(now);
    let player: PlayerState = createInitialPlayerState('Mina <Test>');

    // Add OneStudy+ Chinese G4-1 course & complete lesson 1 this week
    const zhTpl = TAIWAN_EXTERNAL_COURSE_TEMPLATES.find((t) => t.id === 'os115-nani-chinese-g4-1')!;
    const track = instantiateExternalTemplate(zhTpl, player, '2026-12-28T08:00:00.000Z');
    player = upsertExternalCourseTrack(player, track);
    player = setReturnTaiwanTargetDate(player, '2029-07-15', '2026-12-30');
    const checkIn = completeExternalLessonCheckIn(player, {
      courseId: track.id,
      lessonId: track.lessons[0].id,
      selfRating: 'got-it',
      teachBackNote: '我學會了新詞與段意',
      now: new Date(2026, 11, 29, 10, 0, 0, 0),
    });
    player = checkIn.state;

    // Add current week schedule: 1 done (Mon), 1 overdue/rolled over (Tue), 1 deferred to weekend (Mon), 1 upcoming (Thu)
    const curSched: WeeklySchedule = {
      weekKey: curWeek,
      pace: 'steady',
      createdAt: '2026-12-28T08:00:00.000Z',
      updatedAt: '2026-12-28T08:00:00.000Z',
      items: [
        {
          id: 'cur-1',
          questSetId: 'en-g4-1',
          subjectId: 'english',
          title: 'English Unit 1',
          dayIndex: 1,
          source: 'auto',
          completedAt: new Date(2026, 11, 28, 16, 0, 0, 0).toISOString(),
        },
        {
          id: 'cur-2',
          questSetId: 'math-g4-1',
          subjectId: 'math',
          title: '分數乘法練習',
          dayIndex: 2,
          source: 'auto',
        },
        {
          id: 'cur-3',
          questSetId: `ext:${track.id}:${track.lessons[1].id}`,
          subjectId: 'chinese',
          title: track.lessons[1].title,
          dayIndex: 1,
          originalDayIndex: 1,
          deferredToWeekend: true,
          source: 'external-course',
          kind: 'external',
          externalCourseId: track.id,
          externalLessonId: track.lessons[1].id,
        },
        {
          id: 'cur-4',
          questSetId: 'zh-g4-1',
          subjectId: 'chinese',
          title: '國語第四課生字',
          dayIndex: 4,
          source: 'parent',
        },
      ],
    };
    player = saveWeeklySchedule(player, curSched);

    // Add next week schedule with both QuestVault and OneStudy+ items
    const nextSched: WeeklySchedule = {
      weekKey: nextWeek,
      pace: 'steady',
      createdAt: '2026-12-30T08:00:00.000Z',
      updatedAt: '2026-12-30T08:00:00.000Z',
      items: [
        {
          id: 'nxt-1',
          questSetId: 'en-g4-2',
          subjectId: 'english',
          title: 'English Unit 2',
          dayIndex: 1,
          source: 'auto',
        },
        {
          id: 'nxt-2',
          questSetId: `ext:${track.id}:${track.lessons[2].id}`,
          subjectId: 'chinese',
          title: track.lessons[2].title,
          dayIndex: 3,
          source: 'external-course',
          kind: 'external',
          externalCourseId: track.id,
          externalLessonId: track.lessons[2].id,
        },
      ],
    };
    player = saveWeeklySchedule(player, nextSched);

    // Add QuestVault runs, pending solo check, weak spots & writing log
    player = {
      ...player,
      runHistory: [
        {
          id: 'run-1',
          subjectId: 'english',
          questSetId: 'en-g4-1',
          questSetTitle: 'English Unit 1',
          tokensEarned: 35,
          maxCombo: 5,
          accuracyPct: 90,
          completedAt: new Date(2026, 11, 28, 16, 0, 0, 0).toISOString(),
        },
        {
          id: 'run-2',
          subjectId: 'chinese',
          questSetId: 'zh-g4-0',
          questSetTitle: '國語預習',
          tokensEarned: 25,
          maxCombo: 3,
          accuracyPct: 80,
          assisted: true,
          completedAt: new Date(2026, 11, 29, 16, 0, 0, 0).toISOString(),
        },
      ],
      wordMastery: {
        'zh:璀璨': {
          word: '璀璨',
          subjectId: 'chinese',
          tier: 3,
          seen: 4,
          correctFirstTry: 1,
          missed: 3,
          usedInWriting: 0,
          lastSeenAt: now.toISOString(),
        },
      },
      writingLog: [
        {
          id: 'w-1',
          subjectId: 'english',
          questSetId: 'en-g4-1',
          questSetTitle: 'English Unit 1',
          targetWords: ['curious'],
          sentence: 'She is curious about stars.',
          createdAt: new Date(2026, 11, 29, 17, 0, 0, 0).toISOString(),
        },
      ],
    };
    player = addSoloCheckToPlayer(player, {
      questSetId: 'zh-g4-0',
      subjectId: 'chinese',
      title: '國語預習 <alert>',
      addedAt: now.toISOString(),
      reason: 'guided',
    });

    const report = buildWeeklySummaryReport(player, now);
    expect(report.weekKey).toBe(curWeek);
    expect(report.nextWeekKey).toBe(nextWeek);
    expect(report.currentWeek.totalCount).toBe(4);
    expect(report.currentWeek.completedCount).toBe(1);
    expect(report.currentWeek.pct).toBe(25);
    expect(report.currentWeek.rolledOverOrOverdueCount).toBe(1);
    expect(report.currentWeek.rolledOverOrOverdueItems[0].title).toBe('分數乘法練習');
    expect(report.currentWeek.deferredToWeekendCount).toBe(1);
    expect(report.currentWeek.upcomingCount).toBe(1);
    expect(report.currentWeek.questVault.runsThisWeek).toBe(2);
    expect(report.currentWeek.questVault.soloRuns).toBe(1);
    expect(report.currentWeek.questVault.assistedRuns).toBe(1);
    expect(report.currentWeek.questVault.avgAccuracyPct).toBe(85);

    expect(report.nextWeek.hasSchedule).toBe(true);
    expect(report.nextWeek.totalItems).toBe(2);
    expect(report.nextWeek.questVaultCount).toBe(1);
    expect(report.nextWeek.oneStudyCount).toBe(1);

    expect(report.oneStudy.watchedThisWeek).toBe(1);
    expect(report.oneStudy.pendingVoiceCount).toBe(1);
    expect(report.oneStudy.returnTaiwan.targetDate).toBe('2029-07-15');

    expect(report.attention.pendingSoloCheckTotal).toBe(1);
    expect(report.attention.weakSpots[0].word).toBe('璀璨');
    expect(report.attention.writingCountThisWeek).toBe(1);

    // Plain text includes all 4 sections
    const plain = formatWeeklyReportPlainText(report);
    expect(plain).toContain('【一、本週課表完成度與學習紀錄】');
    expect(plain).toContain('【二、下週課表安排：');
    expect(plain).toContain('【三、OneStudy+ 本週進度與返台銜接狀態】');
    expect(plain).toContain('【四、本週弱點雷達與待孩子獨立複驗】');
    expect(plain).toContain('分數乘法練習');
    expect(plain).toContain('璀璨');

    // HTML escapes all untrusted user strings against XSS
    const html = formatWeeklyReportHtmlEmail(report);
    expect(html).not.toContain('Mina <Test>');
    expect(html).toContain('Mina &lt;Test&gt;');
    expect(html).not.toContain('<alert>');
    expect(html).toContain('&lt;alert&gt;');
    expect(escapeHtml(`a&b"c'd<e>`)).toBe('a&amp;b&quot;c&#39;d&lt;e&gt;');
  });

  it('builds safe mailto URL with recipient validation and long-body truncation guard', () => {
    const now = makeWednesday();
    let player = createInitialPlayerState('Mina');
    const items = Array.from({ length: 28 }, (_, i) => ({
      id: `item-${i}`,
      questSetId: `q-${i}`,
      subjectId: 'chinese' as const,
      title: `超長課程名稱測試項目編號第${i + 1}課深入閱讀理解與寫作練習與延伸補充教材重點整理篇`,
      dayIndex: ((i % 5) + 1) as 1 | 2 | 3 | 4 | 5,
      source: 'parent' as const,
    }));
    player = saveWeeklySchedule(player, {
      weekKey: getIsoWeekKey(now),
      pace: 'sprint',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      items: items.map((it) => ({ ...it, id: `cur-${it.id}`, deferredToWeekend: true })),
    });
    player = saveWeeklySchedule(player, {
      weekKey: getNextIsoWeekKey(now),
      pace: 'sprint',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      items,
    });

    const report = buildWeeklySummaryReport(player, now);
    const built = buildWeeklyReportMailtoUrl(report, ['mom@example.com', 'invalid', 'dad@example.com']);
    expect(built.validRecipients).toEqual(['mom@example.com', 'dad@example.com']);
    expect(built.url.startsWith('mailto:mom%40example.com,dad%40example.com?subject=')).toBe(true);
    expect(built.truncated).toBe(true);
    // Crucial: actual encoded ASCII mailto URI must stay safely under iPad/Apple Mail 2,000-char limit!
    expect(built.url.length).toBeLessThanOrEqual(MAX_MAILTO_URL_CHARS);
    const bodyParam = decodeURIComponent(built.url.split('&body=')[1]);
    expect(bodyParam).toContain('匯出 PDF');
  });

  it('respects weekend-buffer rolloverPolicy, keeps future-day carryover in upcoming, and excludes skipped lessons', () => {
    const now = makeWednesday(); // day 3 (Wed)
    const curWeek = getIsoWeekKey(now);
    let player = createInitialPlayerState('Mina');

    // Add OneStudy+ course with 1 skipped lesson that also has a stale completedAt timestamp
    const zhTpl = TAIWAN_EXTERNAL_COURSE_TEMPLATES.find((t) => t.id === 'os115-nani-chinese-g4-1')!;
    const track = instantiateExternalTemplate(zhTpl, player, '2026-12-28T08:00:00.000Z');
    track.lessons[0] = {
      ...track.lessons[0],
      skipped: true,
      completedAt: new Date(2026, 11, 29, 10, 0, 0, 0).toISOString(),
    };
    player = upsertExternalCourseTrack(player, track);

    // Policy = weekend-buffer: Mon unfinished item -> deferredToWeekendItems (NOT red overdue);
    // Thu prior-week carryover -> upcomingItems (NOT falsely flagged overdue on Wednesday!)
    player = saveWeeklySchedule(player, {
      weekKey: curWeek,
      pace: 'steady',
      rolloverPolicy: 'weekend-buffer',
      createdAt: '2026-12-28T08:00:00.000Z',
      updatedAt: '2026-12-28T08:00:00.000Z',
      items: [
        {
          id: 'wb-mon',
          questSetId: 'math-g4-1',
          subjectId: 'math',
          title: '週一未完成數學',
          dayIndex: 1,
          source: 'auto',
        },
        {
          id: 'carry-thu',
          questSetId: 'zh-g4-2',
          subjectId: 'chinese',
          title: '上週順延排在週四的國語',
          dayIndex: 4,
          originalDayIndex: 5,
          carriedFromWeekKey: '2026-W52',
          source: 'carryover',
        },
      ],
    });

    const report = buildWeeklySummaryReport(player, now);
    expect(report.currentWeek.deferredToWeekendCount).toBe(1);
    expect(report.currentWeek.deferredToWeekendItems[0].title).toBe('週一未完成數學');
    expect(report.currentWeek.rolledOverOrOverdueCount).toBe(0);
    expect(report.currentWeek.upcomingCount).toBe(1);
    expect(report.currentWeek.upcomingItems[0].title).toBe('上週順延排在週四的國語');
    expect(report.oneStudy.watchedThisWeek).toBe(0);
  });

  it('sends HTML report via Google Apps Script webhook with text/plain header and handles errors', async () => {
    const now = makeWednesday();
    const report = buildWeeklySummaryReport(createInitialPlayerState('Mina'), now);

    // Rejects non-HTTPS webhook
    const badProto = await sendWeeklyReportViaWebhook(
      'http://evil.example.com/hook',
      ['mom@example.com'],
      report,
    );
    expect(badProto.ok).toBe(false);

    // Sends POST with Content-Type: text/plain;charset=utf-8 to bypass CORS preflight
    const mockFetch = vi.fn(async () => ({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ ok: true }),
    })) as unknown as typeof fetch;

    const okRes = await sendWeeklyReportViaWebhook(
      'https://script.google.com/macros/s/demo123/exec',
      ['mom@example.com'],
      report,
      mockFetch,
    );
    expect(okRes.ok).toBe(true);
    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [calledUrl, calledInit] = (mockFetch as unknown as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(calledUrl).toBe('https://script.google.com/macros/s/demo123/exec');
    expect((calledInit as RequestInit).method).toBe('POST');
    expect((calledInit as RequestInit).headers).toEqual({
      'Content-Type': 'text/plain;charset=utf-8',
    });
    const sentBody = JSON.parse(String((calledInit as RequestInit).body));
    expect(sentBody.to).toBe('mom@example.com');
    expect(sentBody.htmlBody).toContain('<!DOCTYPE html>');
    expect(GOOGLE_APPS_SCRIPT_TEMPLATE).toContain('MailApp.sendEmail');

    // Surfaces Apps Script { ok: false, error } cleanly
    const failFetch = vi.fn(async () => ({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ ok: false, error: 'Daily quota exceeded' }),
    })) as unknown as typeof fetch;
    const failRes = await sendWeeklyReportViaWebhook(
      'https://script.google.com/macros/s/demo123/exec',
      ['mom@example.com'],
      report,
      failFetch,
    );
    expect(failRes.ok).toBe(false);
    expect(failRes.message).toContain('Daily quota exceeded');
  });

  it('strips private webhookUrl from JSON & compact QV1 exports and preserves local webhook on restore', () => {
    let local = createInitialPlayerState('Mina');
    local = setWeeklyReportEmailConfig(local, {
      recipients: ['mom@example.com'],
      webhookUrl: 'https://script.google.com/macros/s/SECRET_TOKEN/exec',
    });

    const jsonExport = exportPlayerStateJson(local);
    const compactExport = exportPlayerStateCompactJson(local);
    expect(jsonExport).toContain('mom@example.com');
    expect(jsonExport).not.toContain('SECRET_TOKEN');
    expect(compactExport).toContain('mom@example.com');
    expect(compactExport).not.toContain('SECRET_TOKEN');

    // Importing an untrusted backup attempting to plant a malicious webhookUrl cannot overwrite local webhookUrl
    const imported = importPlayerStateJson(
      JSON.stringify({
        ...createInitialPlayerState('Mina'),
        weeklyReportEmailConfig: {
          recipients: ['dad@example.com'],
          webhookUrl: 'https://attacker.example.com/steal',
        },
      }),
    );
    expect(imported.ok).toBe(true);
    if (imported.ok) {
      const merged = mergePreservedLocalSecurity(local, imported.state);
      expect(merged.weeklyReportEmailConfig?.recipients).toEqual(['dad@example.com']);
      expect(merged.weeklyReportEmailConfig?.webhookUrl).toBe(
        'https://script.google.com/macros/s/SECRET_TOKEN/exec',
      );
    }

    // Sanitizer rejects invalid configs cleanly
    expect(
      sanitizeWeeklyReportEmailConfig({ recipients: ['bad'], webhookUrl: 'http://bad.com' }),
    ).toBeUndefined();
  });

  it('routes Return-to-Taiwan and OneStudy+ voice alerts to the dedicated onestudy tab', () => {
    let player = createInitialPlayerState('Mina');
    const zhTpl = TAIWAN_EXTERNAL_COURSE_TEMPLATES.find((t) => t.id === 'os115-nani-chinese-g4-1')!;
    const track = instantiateExternalTemplate(zhTpl, player, '2026-12-28T08:00:00.000Z');
    player = upsertExternalCourseTrack(player, { ...track, lessonsPerWeek: 0.5 });
    player = setReturnTaiwanTargetDate(player, '2029-07-15', '2026-12-28');
    player = completeExternalLessonCheckIn(player, {
      courseId: track.id,
      lessonId: track.lessons[0].id,
      selfRating: 'got-it',
      now: new Date(2026, 11, 28, 12, 0, 0, 0),
    }).state;

    const alerts = buildParentActionAlerts(player, '2026-12-28T12:00:00Z');
    const rtAlert = alerts.find((a) => a.id === 'return-taiwan-behind');
    const voiceAlert = alerts.find((a) => a.id === 'external-voice-reviews');
    expect(rtAlert?.actionTab).toBe('onestudy');
    expect(voiceAlert?.actionTab).toBe('onestudy');
  });
});
