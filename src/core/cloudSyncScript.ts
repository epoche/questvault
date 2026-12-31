import {
  createDefaultScriptOptions,
  sanitizeCloudSyncSecret,
  type CloudSyncScriptOptions,
} from './cloudSyncConfig';
import { MAX_WEEKLY_REPORT_RECIPIENTS, sanitizeEmailAddress } from './weeklyReportConfig';

export interface UnifiedAppsScriptParams {
  secret?: string;
  recipients?: readonly string[];
  options?: Partial<CloudSyncScriptOptions>;
}

/**
 * Generates a self-contained, single-deployment hardened Google Apps Script Web App
 * hosted inside the parent's own Google account:
 * - Private Google Drive folder `QuestVault Family Sync` (never shared publicly)
 *   storing `questvault-family-sync.json` + automatic N-1 rollback `questvault-family-sync.prev.json`
 * - Optimistic concurrency control (`LockService` + monotonic `rev` + `mutationId` idempotency)
 * - Optional Google Sheet `QuestVault 每日學習紀錄` (1 row per local date, formula-injection-safe & Date-parse-safe)
 * - Optional Nightly Daily Progress Digest email (`setupDailyEmailTrigger` pinned to `FAMILY_TIMEZONE`,
 *   `sendNightlyDailyDigest`, `testDailyDigestNow`) with full HTML escaping & type coercion
 * - Full backward compatibility with WeeklyReportModal direct HTML email webhook
 * - Strictly omits SpreadsheetApp / MailApp code when disabled so Google asks for minimal OAuth scopes
 */
export function buildUnifiedFamilyCloudAppsScript(params: UnifiedAppsScriptParams = {}): string {
  const defaults = createDefaultScriptOptions();
  const enableDailySheet = params.options?.enableDailySheet ?? defaults.enableDailySheet;
  const enableDailyEmail = params.options?.enableDailyEmail ?? defaults.enableDailyEmail;
  const dailyDigestHour =
    typeof params.options?.dailyDigestHour === 'number' &&
    Number.isFinite(params.options.dailyDigestHour)
      ? Math.max(0, Math.min(23, Math.floor(params.options.dailyDigestHour)))
      : defaults.dailyDigestHour;
  const notifyIfNoActivity = params.options?.notifyIfNoActivity ?? defaults.notifyIfNoActivity;
  const timeZone =
    typeof params.options?.timeZone === 'string' && params.options.timeZone.trim()
      ? params.options.timeZone.trim()
      : defaults.timeZone;

  const cleanSecret = sanitizeCloudSyncSecret(params.secret) ?? 'REPLACE_WITH_YOUR_32_CHAR_SECRET';
  const cleanRecipients = Array.from(
    new Set(
      (params.recipients ?? [])
        .map((r) => sanitizeEmailAddress(r))
        .filter((r): r is string => Boolean(r)),
    ),
  ).slice(0, MAX_WEEKLY_REPORT_RECIPIENTS);
  const allowlist = cleanRecipients.length > 0 ? cleanRecipients : ['your-email@example.com'];

  const sheetHelpers = enableDailySheet
    ? `
// ─── 每日學習紀錄 Google 試算表（防公式注入、防 3/5 誤轉日期、同日就地更新）───
function safeSheetText_(val, maxLen, forceText) {
  var s = String(val === null || val === undefined ? '' : val)
    .replace(/[\\r\\n\\t]+/g, ' ')
    .trim()
    .slice(0, maxLen || 60);
  if (!s) return '';
  if (forceText || /^[=+\\-@]/.test(s)) {
    return "'" + s;
  }
  return s;
}

function getOrCreateDailySheet_(folder) {
  var props = PropertiesService.getScriptProperties();
  var cachedId = props.getProperty('QV_SHEET_ID');
  var ss = null;
  if (cachedId) {
    try { ss = SpreadsheetApp.openById(cachedId); } catch (e) { ss = null; }
  }
  if (!ss) {
    var files = folder.getFilesByName(DAILY_SHEET_NAME);
    if (files.hasNext()) {
      ss = SpreadsheetApp.openById(files.next().getId());
    } else {
      ss = SpreadsheetApp.create(DAILY_SHEET_NAME);
      try {
        DriveApp.getFileById(ss.getId()).moveTo(folder);
      } catch (e) {
        // Fallback if Drive moveTo is unavailable in legacy runtime
      }
    }
    props.setProperty('QV_SHEET_ID', ss.getId());
  }
  var sheet = ss.getSheets()[0];
  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      '日期', '小朋友', '今日課表', 'QuestVault 關卡', '獨立/陪練',
      '獨立正確率', 'OneStudy+ 看課', '拼字練習詞數', '本週把關考卷',
      '連勝天數', '今日獲得代幣', '最後同步時間', '來源裝置'
    ]);
    try { sheet.setFrozenRows(1); } catch (e) {}
  }
  return { ss: ss, sheet: sheet, url: ss.getUrl() };
}

function upsertDailySheetRow_(folder, summary, syncedAtIso, deviceName) {
  if (!summary || typeof summary !== 'object') return '';
  var dateKey = String(summary.dateKey || '').trim().slice(0, 10);
  if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(dateKey)) return '';
  var info = getOrCreateDailySheet_(folder);
  var sheet = info.sheet;
  var soloAcc = summary.soloAvgAccuracyTodayPct;
  var avgAcc = summary.avgAccuracyTodayPct;
  var accVal = (typeof soloAcc === 'number' && isFinite(soloAcc))
    ? String(safeNonNegInt_(soloAcc)) + '%'
    : ((typeof avgAcc === 'number' && isFinite(avgAcc))
        ? String(safeNonNegInt_(avgAcc)) + '%'
        : '—');
  var schedTotal = safeNonNegInt_(summary.scheduleTotal);
  var schedDone = safeNonNegInt_(summary.scheduleCompleted);
  var schedText = schedTotal > 0 ? String(schedDone) + '/' + String(schedTotal) : '未排課';
  var soloCount = safeNonNegInt_(summary.soloRunsToday);
  var assistedCount = safeNonNegInt_(summary.assistedRunsToday);
  var rowValues = [
    safeSheetText_(dateKey, 10, true),
    safeSheetText_(summary.displayName || '小朋友', 32, false),
    safeSheetText_(schedText, 24, true),
    safeNonNegInt_(summary.runsToday),
    safeSheetText_(String(soloCount) + ' / ' + String(assistedCount), 24, true),
    safeSheetText_(accVal, 12, false),
    safeNonNegInt_(summary.oneStudyWatchedToday),
    safeNonNegInt_(summary.spellingWordsPracticedToday),
    safeSheetText_(summary.weeklyExamStatusZh || '—', 40, false),
    safeNonNegInt_(summary.streakDays),
    safeNonNegInt_(summary.tokensEarnedToday),
    safeSheetText_(Utilities.formatDate(new Date(syncedAtIso || Date.now()), FAMILY_TIMEZONE, 'yyyy-MM-dd HH:mm'), 24, true),
    safeSheetText_(deviceName || '', 24, false)
  ];
  var lastRow = sheet.getLastRow();
  var targetRow = -1;
  if (lastRow >= 2) {
    var existingDates = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = existingDates.length - 1; i >= 0; i--) {
      var cellVal = existingDates[i][0];
      var cellKey = cellVal instanceof Date
        ? Utilities.formatDate(cellVal, FAMILY_TIMEZONE, 'yyyy-MM-dd')
        : String(cellVal || '').replace(/^'/, '').trim().slice(0, 10);
      if (cellKey === dateKey) {
        targetRow = i + 2;
        break;
      }
    }
  }
  if (targetRow > 0) {
    sheet.getRange(targetRow, 1, 1, rowValues.length).setValues([rowValues]);
  } else {
    sheet.appendRow(rowValues);
  }
  return info.url;
}
`
    : `
function upsertDailySheetRow_() { return ''; }
`;

  const emailHelpers = enableDailyEmail
    ? `
// ─── 三層安全寄信核心（鎖死 ALLOWED_TO 白名單＋每日上限＋主旨強制前綴）───
function getCleanAllowedRecipients_() {
  return ALLOWED_TO.map(function (addr) {
    return String(addr || '').trim().toLowerCase();
  }).filter(function (clean) {
    return clean && clean !== 'your-email@example.com';
  });
}

function sendHardenedEmail_(requestedRecipients, rawSubject, prefixTag, textBody, htmlBody) {
  var cleanAllow = getCleanAllowedRecipients_();
  if (cleanAllow.length === 0) {
    return { ok: false, error: '請先在 ALLOWED_TO 填入收件人 Email' };
  }
  var requested = Array.isArray(requestedRecipients)
    ? requestedRecipients.map(function (x) { return String(x || '').trim().toLowerCase(); }).filter(Boolean)
    : [];
  var safeTargets = requested.length === 0
    ? cleanAllow
    : cleanAllow.filter(function (clean) { return requested.indexOf(clean) !== -1; });
  if (safeTargets.length === 0) {
    return { ok: false, error: '收件人不在 Apps Script ALLOWED_TO 白名單內，請先更新白名單並部署新版本' };
  }

  var props = PropertiesService.getScriptProperties();
  var dayKey = 'qv_sent_' + Utilities.formatDate(new Date(), FAMILY_TIMEZONE, 'yyyy-MM-dd');
  var sentToday = Number(props.getProperty(dayKey) || '0');
  if (sentToday >= MAX_EMAILS_PER_DAY) {
    return { ok: false, error: '今日寄信已達上限（每日最多 ' + MAX_EMAILS_PER_DAY + ' 封）' };
  }

  var cleanedSubj = String(rawSubject || 'QuestVault 學習進度').replace(/[\\r\\n]+/g, ' ').trim().slice(0, 140);
  var safeSubject = cleanedSubj.indexOf(prefixTag) === 0 ? cleanedSubj : prefixTag + cleanedSubj;
  var safeText = String(textBody || '').slice(0, 30000);
  var safeHtml = String(htmlBody || '').slice(0, 60000);

  MailApp.sendEmail({
    to: safeTargets.join(', '),
    subject: safeSubject,
    body: safeText,
    htmlBody: safeHtml
  });
  props.setProperty(dayKey, String(sentToday + 1));
  return { ok: true, to: safeTargets };
}

function escapeHtmlGas_(s) {
  return String(s === null || s === undefined ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeStringList_(arr, maxItems) {
  if (!Array.isArray(arr)) return [];
  var out = [];
  for (var i = 0; i < arr.length && out.length < (maxItems || 10); i++) {
    var item = String(arr[i] || '').replace(/[\\r\\n]+/g, ' ').trim().slice(0, 60);
    if (item) out.push(item);
  }
  return out;
}

// ─── 每晚自動學習日報（在 Apps Script 選 setupDailyEmailTrigger 按執行一次即可啟用！）───
function sendNightlyDailyDigest(forceTest) {
  var folder = getOrCreateSyncFolder_();
  var env = readSyncEnvelope_(folder);
  if (!env) {
    return { ok: false, error: '尚未有任何同步存檔' };
  }
  var todayKey = Utilities.formatDate(new Date(), FAMILY_TIMEZONE, 'yyyy-MM-dd');
  var props = PropertiesService.getScriptProperties();
  var dedupeKey = 'qv_daily_digest_' + todayKey;
  if (!forceTest && props.getProperty(dedupeKey) === '1') {
    return { ok: true, skipped: 'already-sent-today' };
  }

  var summary = (env.dailySummary && typeof env.dailySummary === 'object') ? env.dailySummary : null;
  var isTodaySynced = Boolean(summary && String(summary.dateKey || '') === todayKey && summary.hasActivity === true);
  if (!isTodaySynced && !NOTIFY_IF_NO_ACTIVITY && !forceTest) {
    return { ok: true, skipped: 'no-activity-muted' };
  }

  var childName = String((summary && summary.displayName) || '小朋友').replace(/[\\r\\n]+/g, ' ').trim().slice(0, 32);
  var sheetId = props.getProperty('QV_SHEET_ID') || '';
  var sheetUrl = sheetId ? 'https://docs.google.com/spreadsheets/d/' + sheetId : '';

  var runsToday = safeNonNegInt_(summary && summary.runsToday);
  var soloRunsToday = safeNonNegInt_(summary && summary.soloRunsToday);
  var assistedRunsToday = safeNonNegInt_(summary && summary.assistedRunsToday);
  var tokensEarnedToday = safeNonNegInt_(summary && summary.tokensEarnedToday);
  var schedDone = safeNonNegInt_(summary && summary.scheduleCompleted);
  var schedTotal = safeNonNegInt_(summary && summary.scheduleTotal);
  var oneStudyCount = safeNonNegInt_(summary && summary.oneStudyWatchedToday);
  var spellingCount = safeNonNegInt_(summary && summary.spellingWordsPracticedToday);
  var streakDays = safeNonNegInt_(summary && summary.streakDays);
  var pendingVoice = safeNonNegInt_(summary && summary.pendingVoiceReviewCount);
  var pendingTitles = safeStringList_(summary && summary.schedulePendingTitles, 10);
  var oneStudyTitles = safeStringList_(summary && summary.oneStudyTitlesToday, 10);
  var examStatus = String((summary && summary.weeklyExamStatusZh) || '—').slice(0, 48);

  var subject = isTodaySynced
    ? '[QuestVault 日報] ' + childName + ' ' + todayKey + ' 今日進度：' +
      (schedTotal > 0 ? '課表 ' + schedDone + '/' + schedTotal + ' · ' : '') +
      runsToday + ' 關' +
      (oneStudyCount > 0 ? ' · OneStudy+ ' + oneStudyCount + ' 堂' : '')
    : '[QuestVault 日報] ' + childName + ' ' + todayKey + ' 今日尚無同步學習紀錄';

  var textLines = ['QuestVault 每日學習日報 — ' + childName + '（' + todayKey + '）', ''];
  var bodyHtml = '';
  if (isTodaySynced) {
    var soloAcc = summary && summary.soloAvgAccuracyTodayPct;
    var avgAcc = summary && summary.avgAccuracyTodayPct;
    var accLabel = (typeof soloAcc === 'number' && isFinite(soloAcc))
      ? safeNonNegInt_(soloAcc) + '%'
      : ((typeof avgAcc === 'number' && isFinite(avgAcc)) ? safeNonNegInt_(avgAcc) + '%' : '—');
    textLines.push('• QuestVault 今日關卡：' + runsToday + ' 關（獨立 ' + soloRunsToday + ' / 陪練 ' + assistedRunsToday + '，正確率 ' + accLabel + '，獲得 ' + tokensEarnedToday + ' 代幣）');
    if (schedTotal > 0) {
      textLines.push('• 今日課表：' + schedDone + '/' + schedTotal + ' 項');
      if (pendingTitles.length > 0) {
        textLines.push('  ▸ 尚未完成：' + pendingTitles.join('、'));
      }
    }
    textLines.push('• OneStudy+ 看課：' + oneStudyCount + ' 堂｜拼字練習：' + spellingCount + ' 詞｜連勝：' + streakDays + ' 天');
    textLines.push('• 本週把關考卷：' + examStatus);
    if (pendingVoice > 0) {
      textLines.push('• 待家長抽聽小老師語音：' + pendingVoice + ' 則');
    }
    var pendingHtml = pendingTitles.length > 0
      ? '<div style="margin-top:12px;background:#FFFBEB;border:1px solid #FDE68A;border-radius:10px;padding:10px 14px;font-size:13px;color:#92400E;"><strong>今日尚未完成項目：</strong>' + escapeHtmlGas_(pendingTitles.join('、')) + '</div>'
      : '';
    var oneStudyHtml = oneStudyTitles.length > 0
      ? '<p style="margin:8px 0 0;font-size:13px;color:#475569;"><strong>今日 OneStudy+ 看課：</strong>' + escapeHtmlGas_(oneStudyTitles.join('、')) + '</p>'
      : '';
    bodyHtml =
      '<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-bottom:12px;">' +
        '<div style="background:#EFF6FF;border:1px solid #BFDBFE;border-radius:12px;padding:12px;"><div style="font-size:11px;color:#1D4ED8;font-weight:700;">QuestVault 今日闖關</div><div style="font-size:20px;font-weight:800;color:#1E3A8A;">' + escapeHtmlGas_(runsToday) + ' 關</div><div style="font-size:11px;color:#1D4ED8;">正確率 ' + escapeHtmlGas_(accLabel) + ' · +' + escapeHtmlGas_(tokensEarnedToday) + ' 代幣</div></div>' +
        '<div style="background:#ECFDF5;border:1px solid #A7F3D0;border-radius:12px;padding:12px;"><div style="font-size:11px;color:#047857;font-weight:700;">今日課表 / OneStudy+</div><div style="font-size:20px;font-weight:800;color:#065F46;">' + escapeHtmlGas_(schedTotal > 0 ? schedDone + '/' + schedTotal + ' 項' : oneStudyCount + ' 堂') + '</div><div style="font-size:11px;color:#047857;">OneStudy+ ' + escapeHtmlGas_(oneStudyCount) + ' 堂 · 拼字 ' + escapeHtmlGas_(spellingCount) + ' 詞</div></div>' +
      '</div>' +
      '<p style="margin:6px 0;font-size:13px;color:#334155;">🔥 連勝：<strong>' + escapeHtmlGas_(streakDays) + ' 天</strong>｜📝 本週把關考卷：<strong>' + escapeHtmlGas_(examStatus) + '</strong></p>' +
      oneStudyHtml + pendingHtml;
  } else {
    var lastActive = (summary && typeof summary.lastActiveDate === 'string' && summary.lastActiveDate)
      ? summary.lastActiveDate.slice(0, 16)
      : '尚無紀錄';
    var revNum = safeNonNegInt_(env.rev);
    textLines.push('• 截至目前尚未收到今天的 QuestVault 學習同步紀錄。');
    textLines.push('• 上次活躍日期：' + lastActive + '｜最後同步裝置：' + String(env.updatedByDevice || '未知'));
    bodyHtml =
      '<div style="background:#FFF7ED;border:1px solid #FED7AA;border-radius:12px;padding:14px;font-size:14px;color:#9A3412;">' +
        '<strong>今日尚無新的學習同步紀錄</strong><br/>' +
        '<span style="font-size:12px;color:#7C2D12;">上次活躍日期：' + escapeHtmlGas_(lastActive) + '｜最後同步版本：#' + escapeHtmlGas_(revNum) + '（' + escapeHtmlGas_(env.updatedByDevice || '未知裝置') + '）</span>' +
      '</div>';
  }

  var footerLinks =
    '<p style="margin:16px 0 0;font-size:12px;color:#64748B;">' +
      '<a href="https://epoche.github.io/questvault/?view=parent" style="color:#4F46E5;font-weight:700;">👉 開啟 QuestVault 家長檢視室</a>' +
      (sheetUrl ? ' ｜ <a href="' + escapeHtmlGas_(sheetUrl) + '" style="color:#047857;font-weight:700;">📊 開啟每日學習試算表</a>' : '') +
    '</p>';
  var htmlBody =
    '<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8" /></head>' +
    '<body style="margin:0;padding:16px;background:#FAF7F2;font-family:-apple-system,BlinkMacSystemFont,PingFang TC,Noto Sans TC,sans-serif;color:#1C1917;">' +
      '<div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E5DFD3;border-radius:16px;overflow:hidden;">' +
        '<div style="background:#312E81;color:#FFFFFF;padding:16px 20px;">' +
          '<div style="font-size:11px;opacity:0.85;">QUESTVAULT 家庭私有雲每日日報</div>' +
          '<h1 style="margin:4px 0 0;font-size:20px;">' + escapeHtmlGas_(childName) + ' · ' + escapeHtmlGas_(todayKey) + '</h1>' +
        '</div>' +
        '<div style="padding:18px 20px;">' + bodyHtml + footerLinks + '</div>' +
      '</div>' +
    '</body></html>';

  var res = sendHardenedEmail_([], subject, '[QuestVault 日報] ', textLines.join('\\n'), htmlBody);
  if (res.ok && !forceTest) {
    props.setProperty(dedupeKey, '1');
  }
  return res;
}

// 在上方工具列選取「setupDailyEmailTrigger」按「執行」一次，即可啟用每晚自動寄信（鎖定家庭時區）！
function setupDailyEmailTrigger() {
  removeDailyEmailTrigger();
  var builder = ScriptApp.newTrigger('sendNightlyDailyDigest')
    .timeBased()
    .everyDays(1)
    .atHour(DAILY_DIGEST_HOUR);
  if (typeof builder.inTimezone === 'function') {
    builder = builder.inTimezone(FAMILY_TIMEZONE);
  }
  builder.create();
  return { ok: true, hour: DAILY_DIGEST_HOUR, timeZone: FAMILY_TIMEZONE };
}

function removeDailyEmailTrigger() {
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'sendNightlyDailyDigest') {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }
  return { ok: true };
}

// 在編輯器內點「執行」即可立刻寄出一封測試日報到 ALLOWED_TO 信箱！
function testDailyDigestNow() {
  return sendNightlyDailyDigest(true);
}
`
    : '';

  const emailDispatchBranch = enableDailyEmail
    ? `
    if (action === 'sendWeeklyReport' || (!action && (data.htmlBody || data.textBody || data.subject))) {
      var mailRes = sendHardenedEmail_(
        data.recipients,
        data.subject || 'QuestVault 每週學習總覽',
        '[QuestVault 週報] ',
        data.textBody || '',
        data.htmlBody || ''
      );
      return jsonOut(mailRes);
    }
`
    : `
    if (action === 'sendWeeklyReport' || (!action && (data.htmlBody || data.textBody || data.subject))) {
      return jsonOut({ ok: false, error: '此腳本尚未啟用寄信功能，請在設定頁勾選「啟用每晚日報／週報直寄」後重新部署。' });
    }
`;

  return `// =========================================================================
// QuestVault 家庭私有雲同步站（整合版 v2）
// 貼到 https://script.google.com/ 新專案 -> 部署為「網頁應用程式」
// 執行身分：我 ｜ 誰可以存取：任何人
// 🛡️ 安全防護：32 碼專屬密鑰 + 私人 Google Drive 存檔 + N-1 自動備份 + LockService 冪等鎖
// =========================================================================
var SYNC_SECRET = ${JSON.stringify(cleanSecret)};
var ALLOWED_TO = ${JSON.stringify(allowlist)};
var FAMILY_TIMEZONE = ${JSON.stringify(timeZone)};
var DAILY_DIGEST_HOUR = ${dailyDigestHour};
var NOTIFY_IF_NO_ACTIVITY = ${notifyIfNoActivity ? 'true' : 'false'};
var MAX_EMAILS_PER_DAY = 8;
var MAX_STATE_CHARS = 1500000;
var SYNC_FOLDER_NAME = 'QuestVault Family Sync';
var SYNC_FILE_NAME = 'questvault-family-sync.json';
var PREV_FILE_NAME = 'questvault-family-sync.prev.json';
var DAILY_SHEET_NAME = 'QuestVault 每日學習紀錄';

function safeNonNegInt_(v) {
  var n = Number(v);
  return isFinite(n) && n > 0 ? Math.round(n) : 0;
}

function doPost(e) {
  try {
    var data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (!SYNC_SECRET || SYNC_SECRET.indexOf('REPLACE_') === 0 || String(data.secret || '') !== SYNC_SECRET) {
      return jsonOut({ ok: false, error: 'Unauthorized: 密鑰未設定或驗證失敗' });
    }
    var action = String(data.action || '').trim();
${emailDispatchBranch}
    var folder = getOrCreateSyncFolder_();
    var cachedSheetId = PropertiesService.getScriptProperties().getProperty('QV_SHEET_ID') || '';
    var sheetUrl = cachedSheetId ? 'https://docs.google.com/spreadsheets/d/' + cachedSheetId : '';

    if (action === 'ping') {
      var pingEnv = readSyncEnvelope_(folder);
      return jsonOut({
        ok: true,
        scriptVersion: 2,
        hasData: Boolean(pingEnv && pingEnv.rev > 0),
        rev: pingEnv ? Number(pingEnv.rev || 0) : 0,
        updatedAt: pingEnv ? pingEnv.updatedAt : '',
        updatedByDevice: pingEnv ? pingEnv.updatedByDevice : '',
        sheetUrl: sheetUrl
      });
    }

    if (action === 'pull') {
      var env = readSyncEnvelope_(folder);
      if (!env || !env.stateJson) {
        return jsonOut({ ok: true, empty: true, rev: 0, sheetUrl: sheetUrl });
      }
      var curRev = Number(env.rev || 0);
      var reqRev = Number(data.ifNoneMatchRev || 0);
      if (reqRev > 0 && reqRev === curRev) {
        return jsonOut({
          ok: true,
          unchanged: true,
          rev: curRev,
          updatedAt: env.updatedAt || '',
          updatedByDevice: env.updatedByDevice || '',
          sheetUrl: sheetUrl
        });
      }
      return jsonOut({
        ok: true,
        rev: curRev,
        updatedAt: env.updatedAt || '',
        updatedByDevice: env.updatedByDevice || '',
        stateJson: env.stateJson,
        sheetUrl: sheetUrl
      });
    }

    if (action === 'push') {
      var rawStateJson = String(data.stateJson || '');
      if (!rawStateJson || rawStateJson.length > MAX_STATE_CHARS) {
        return jsonOut({ ok: false, error: '存檔內容為空或超過安全大小上限' });
      }
      var parsedCheck;
      try {
        parsedCheck = JSON.parse(rawStateJson);
      } catch (parseErr) {
        return jsonOut({ ok: false, error: '存檔 JSON 格式無效' });
      }
      if (!parsedCheck || parsedCheck.version !== 1 || typeof parsedCheck.tokens !== 'number') {
        return jsonOut({ ok: false, error: '非有效的 QuestVault 存檔格式' });
      }

      var lock = LockService.getScriptLock();
      if (!lock.tryLock(10000)) {
        return jsonOut({ ok: false, error: '雲端同步忙碌中，請稍後再試' });
      }
      try {
        var currentEnv = readSyncEnvelope_(folder);
        var currentRev = currentEnv ? Number(currentEnv.rev || 0) : 0;
        var reqMutationId = data.mutationId ? String(data.mutationId).trim().slice(0, 64) : '';
        if (currentEnv && reqMutationId && currentEnv.mutationId && currentEnv.mutationId === reqMutationId) {
          return jsonOut({
            ok: true,
            idempotent: true,
            rev: currentRev,
            updatedAt: currentEnv.updatedAt || '',
            updatedByDevice: currentEnv.updatedByDevice || '',
            stateJson: currentEnv.stateJson || '',
            sheetUrl: sheetUrl
          });
        }
        var baseRev = Number(data.baseRev || 0);
        if (!data.force && currentRev > 0 && baseRev !== currentRev) {
          return jsonOut({
            ok: false,
            conflict: true,
            rev: currentRev,
            updatedAt: currentEnv.updatedAt || '',
            updatedByDevice: currentEnv.updatedByDevice || '',
            stateJson: currentEnv.stateJson || '',
            sheetUrl: sheetUrl
          });
        }
        var nextRev = currentRev + 1;
        var nowIso = new Date().toISOString();
        var deviceName = String(data.deviceName || 'QuestVault 裝置').replace(/[\\r\\n]+/g, ' ').trim().slice(0, 24);
        var nextEnvelope = {
          schemaVersion: 2,
          rev: nextRev,
          mutationId: reqMutationId,
          updatedAt: nowIso,
          updatedByDevice: deviceName,
          stateJson: rawStateJson,
          dailySummary: data.dailySummary || null
        };
        writeSyncEnvelope_(folder, nextEnvelope, currentEnv);
        var updatedSheetUrl = sheetUrl;
        try {
          updatedSheetUrl = upsertDailySheetRow_(folder, data.dailySummary, nowIso, deviceName) || sheetUrl;
        } catch (sheetErr) {
          // Best-effort Sheet update must never fail an already-committed Drive sync
        }
        return jsonOut({
          ok: true,
          rev: nextRev,
          updatedAt: nowIso,
          updatedByDevice: deviceName,
          sheetUrl: updatedSheetUrl
        });
      } finally {
        lock.releaseLock();
      }
    }

    return jsonOut({ ok: false, error: '未知的操作類型：' + action });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}

function getOrCreateSyncFolder_() {
  var props = PropertiesService.getScriptProperties();
  var cachedId = props.getProperty('QV_FOLDER_ID');
  if (cachedId) {
    try { return DriveApp.getFolderById(cachedId); } catch (e) {}
  }
  var iter = DriveApp.getFoldersByName(SYNC_FOLDER_NAME);
  var folder = iter.hasNext() ? iter.next() : DriveApp.createFolder(SYNC_FOLDER_NAME);
  props.setProperty('QV_FOLDER_ID', folder.getId());
  return folder;
}

function getFileByName_(folder, fileName) {
  var files = folder.getFilesByName(fileName);
  return files.hasNext() ? files.next() : null;
}

function readSyncEnvelope_(folder) {
  var file = getFileByName_(folder, SYNC_FILE_NAME);
  if (!file) return null;
  try {
    var raw = file.getBlob().getDataAsString('UTF-8');
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

function writeSyncEnvelope_(folder, nextEnvelope, prevEnvelope) {
  if (prevEnvelope) {
    var prevJson = JSON.stringify(prevEnvelope);
    var prevFile = getFileByName_(folder, PREV_FILE_NAME);
    if (prevFile) {
      prevFile.setContent(prevJson);
    } else {
      folder.createFile(PREV_FILE_NAME, prevJson, 'application/json');
    }
  }
  var nextJson = JSON.stringify(nextEnvelope);
  var file = getFileByName_(folder, SYNC_FILE_NAME);
  if (file) {
    file.setContent(nextJson);
  } else {
    folder.createFile(SYNC_FILE_NAME, nextJson, 'application/json');
  }
}
${sheetHelpers}${emailHelpers}
function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}`;
}
