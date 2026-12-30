import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FileText,
  KeyRound,
  Mail,
  Printer,
  Send,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import { getLocalDateKey } from '../../core/date';
import { EXTERNAL_GRADE_LABELS } from '../../core/externalCourses';
import { getNextWeekStartTimestamp, getWeekStartTimestamp } from '../../core/playerHelpers';
import type { PlayerState, WeeklyReportEmailConfig } from '../../core/types';
import {
  buildHardenedAppsScriptTemplate,
  buildWeeklyReportMailtoUrl,
  buildWeeklySummaryReport,
  formatWeeklyReportPlainText,
  generateWebhookSecret,
  parseRecipientsInput,
  sanitizeWebhookSecret,
  sanitizeWebhookUrl,
  sendWeeklyReportViaWebhook,
} from '../../core/weeklyReport';
import { buildWeeklyReportSpellingExamSummary } from '../../subjects/english/spellingExamEngine';
import { getSpellingZhMeaning } from '../../subjects/english/spellingZhMeanings';
import { useDialogA11y } from '../hooks/useDialogA11y';
import { useSafeTimers } from '../hooks/useSafeTimers';

export interface WeeklyReportModalProps {
  open: boolean;
  onClose: () => void;
  player: PlayerState;
  onSaveEmailConfig: (config: WeeklyReportEmailConfig | undefined) => void;
  initialOpenSettings?: boolean;
  /** Optional deterministic timestamp override (used by tests) */
  now?: Date;
}

const PACE_STATUS_BADGE: Record<
  'no-target' | 'completed' | 'ahead' | 'on-track' | 'behind',
  { labelZh: string; cls: string }
> = {
  ahead: { labelZh: '🚀 進度超前', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  'on-track': { labelZh: '🎯 符合節奏', cls: 'bg-sky-100 text-sky-800 border-sky-200' },
  behind: { labelZh: '🚨 進度落後', cls: 'bg-rose-100 text-rose-800 border-rose-200' },
  completed: { labelZh: '🏆 全部完成', cls: 'bg-amber-100 text-amber-800 border-amber-200' },
  'no-target': { labelZh: '尚未設定返台日', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
};

export const WeeklyReportModal: React.FC<WeeklyReportModalProps> = ({
  open,
  onClose,
  player,
  onSaveEmailConfig,
  initialOpenSettings = false,
  now,
}) => {
  const { scheduleTimeout, unmountedRef } = useSafeTimers({ stopSpeechOnUnmount: false });
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const sendingRef = useRef(false);

  const dialogRef = useDialogA11y<HTMLDivElement>({
    open,
    onClose,
    initialFocusRef: closeBtnRef,
  });

  const [settingsOpen, setSettingsOpen] = useState(initialOpenSettings);
  const [guideOpen, setGuideOpen] = useState(false);
  const [recipientsDraft, setRecipientsDraft] = useState(
    () => (player.weeklyReportEmailConfig?.recipients ?? []).join(', '),
  );
  const [webhookDraft, setWebhookDraft] = useState(
    () => player.weeklyReportEmailConfig?.webhookUrl ?? '',
  );
  const [webhookSecretDraft, setWebhookSecretDraft] = useState(
    () => player.weeklyReportEmailConfig?.webhookSecret ?? '',
  );
  const [statusNotice, setStatusNotice] = useState<{
    tone: 'ok' | 'warn' | 'err';
    text: string;
  } | null>(null);
  const [copiedText, setCopiedText] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);
  const [sendingWebhook, setSendingWebhook] = useState(false);

  // Reset drafts & drawer state ONLY when modal transitions from closed -> open
  // (never slam drawer shut or wipe confirmation toast when saving settings while already open!)
  const prevOpenRef = useRef(false);
  const savedRecipientsJoined = (player.weeklyReportEmailConfig?.recipients ?? []).join(', ');
  const savedWebhook = player.weeklyReportEmailConfig?.webhookUrl ?? '';
  const savedWebhookSecret = player.weeklyReportEmailConfig?.webhookSecret ?? '';
  useEffect(() => {
    const justOpened = open && !prevOpenRef.current;
    prevOpenRef.current = open;
    if (!justOpened) return;
    setRecipientsDraft(savedRecipientsJoined);
    setWebhookDraft(savedWebhook);
    setWebhookSecretDraft(savedWebhookSecret);
    setSettingsOpen(initialOpenSettings);
    setStatusNotice(null);
    setCopiedText(false);
    setCopiedScript(false);
  }, [open, savedRecipientsJoined, savedWebhook, savedWebhookSecret, initialOpenSettings]);

  // Keep body.qv-printing-report attached for the entire open lifetime of the modal
  // (matches PrintableCertificateModal: supports both button click AND Cmd+P with zero timer race)
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (!open) {
      document.body.classList.remove('qv-printing-report');
      return;
    }
    document.body.classList.add('qv-printing-report');
    return () => {
      document.body.classList.remove('qv-printing-report');
    };
  }, [open]);

  const report = useMemo(() => {
    const refNow = now ?? new Date();
    const spellingExam = player.spellingExamPlan
      ? buildWeeklyReportSpellingExamSummary(
          player,
          getWeekStartTimestamp(refNow),
          getNextWeekStartTimestamp(refNow),
          getLocalDateKey(refNow),
          getSpellingZhMeaning,
        )
      : undefined;
    return buildWeeklySummaryReport(player, refNow, { spellingExam });
  }, [player, now]);

  const parsedDraftRecipients = useMemo(
    () => parseRecipientsInput(recipientsDraft),
    [recipientsDraft],
  );
  const effectiveScriptRecipients = parsedDraftRecipients.valid;
  const effectiveScriptSecret = sanitizeWebhookSecret(webhookSecretDraft);
  const hardenedScript = useMemo(
    () => buildHardenedAppsScriptTemplate(effectiveScriptRecipients, effectiveScriptSecret),
    [effectiveScriptRecipients, effectiveScriptSecret],
  );

  if (!open || typeof document === 'undefined') return null;

  const handlePrintPdf = () => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    document.body.classList.add('qv-printing-report');
    try {
      window.print();
    } catch {
      setStatusNotice({
        tone: 'err',
        text: '此瀏覽器環境不支援直接列印，可改用「複製文字」或「開啟郵件 App」。',
      });
    }
  };

  const handleCopyPlainText = async () => {
    const text = formatWeeklyReportPlainText(report);
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        if (unmountedRef.current) return;
        setCopiedText(true);
        setStatusNotice({ tone: 'ok', text: '已複製完整週報文字，可直接貼到 LINE、簡訊或 Email！' });
        scheduleTimeout(() => setCopiedText(false), 2500);
        return;
      }
    } catch {
      // Fallback below
    }
    setStatusNotice({
      tone: 'warn',
      text: '瀏覽器限制自動複製，請改用「匯出 PDF」或「開啟郵件 App」。',
    });
  };

  const handleCopyAppsScript = async () => {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(hardenedScript);
        if (unmountedRef.current) return;
        setCopiedScript(true);
        setStatusNotice({
          tone: 'ok',
          text: '已複製含「收件白名單＋專屬密鑰＋每日上限」的三層安全 Apps Script 程式碼！',
        });
        scheduleTimeout(() => setCopiedScript(false), 2500);
        return;
      }
    } catch {
      // Fallback below
    }
    setStatusNotice({
      tone: 'warn',
      text: '無法自動複製，請直接點選下方程式碼區塊手動全選複製。',
    });
  };

  const handleOpenMailto = () => {
    const parsedDraft = parseRecipientsInput(recipientsDraft);
    if (parsedDraft.invalid.length > 0) {
      setSettingsOpen(true);
      setStatusNotice({
        tone: 'err',
        text: `以下收件人 Email 格式有誤，請修正後再開啟郵件 App：${parsedDraft.invalid.join('、')}`,
      });
      return;
    }
    const targets = parsedDraft.valid;
    const { url, truncated } = buildWeeklyReportMailtoUrl(report, targets);
    try {
      window.location.href = url;
    } catch {
      // Fallback via synthetic anchor click if location assignment is blocked
      const a = document.createElement('a');
      a.href = url;
      a.click();
    }
    if (targets.length === 0) {
      setStatusNotice({
        tone: 'warn',
        text: '已開啟郵件 App（尚未設定收件 Email，可在郵件中手動填寫，或展開下方設定儲存常用信箱）。',
      });
    } else if (truncated) {
      setStatusNotice({
        tone: 'ok',
        text: `已帶入收件人（${targets.join('、')}）開啟郵件 App；因內容較長已精簡摘要，完整版可搭配匯出 PDF。`,
      });
    } else {
      setStatusNotice({
        tone: 'ok',
        text: `已帶入收件人（${targets.join('、')}）開啟郵件 App，檢查後按寄出即可！`,
      });
    }
  };

  const handleSaveSettings = () => {
    const { valid, invalid } = parseRecipientsInput(recipientsDraft);
    if (invalid.length > 0) {
      setStatusNotice({
        tone: 'err',
        text: `以下 Email 格式有誤，請修正後再儲存：${invalid.join('、')}`,
      });
      return;
    }
    const trimmedHook = webhookDraft.trim();
    let cleanWebhook: string | undefined;
    if (trimmedHook) {
      cleanWebhook = sanitizeWebhookUrl(trimmedHook);
      if (!cleanWebhook) {
        setStatusNotice({
          tone: 'err',
          text: 'Apps Script 網址格式不正確，須為 https:// 開頭的正式網域網址（不可為本機／內網 IP 或含帳密）。',
        });
        return;
      }
    }
    const trimmedSecret = webhookSecretDraft.trim();
    let cleanSecret: string | undefined;
    if (trimmedSecret) {
      cleanSecret = sanitizeWebhookSecret(trimmedSecret);
      if (!cleanSecret) {
        setStatusNotice({
          tone: 'err',
          text: '專屬寄信密鑰格式須為 12～64 碼英數字、底線（_）或連字號（-），建議直接點「產生 24 碼密鑰」。',
        });
        return;
      }
    }
    onSaveEmailConfig(
      valid.length > 0 || cleanWebhook || cleanSecret
        ? {
            recipients: valid,
            ...(cleanWebhook ? { webhookUrl: cleanWebhook } : {}),
            ...(cleanSecret ? { webhookSecret: cleanSecret } : {}),
          }
        : undefined,
    );
    setStatusNotice({
      tone: 'ok',
      text: cleanWebhook
        ? cleanSecret
          ? '已儲存收件 Email、Apps Script 網址與 24 碼安全密鑰！（網址與密鑰僅存於本機，絕不寫入分享備份檔）'
          : '已儲存收件 Email 與 Apps Script 網址（強烈建議補上安全密鑰並鎖死白名單，防止網址外洩被盜寄）。'
        : valid.length > 0
          ? `已儲存 ${valid.length} 位收件人 Email！`
          : '已清除週報寄信設定。',
    });
  };

  const handleDirectWebhookSend = async () => {
    if (sendingRef.current) return;
    const draftParsed = parseRecipientsInput(recipientsDraft);
    if (draftParsed.invalid.length > 0) {
      setSettingsOpen(true);
      setStatusNotice({
        tone: 'err',
        text: `以下收件人 Email 格式有誤，請修正後再寄送：${draftParsed.invalid.join('、')}`,
      });
      return;
    }
    const trimmedHook = webhookDraft.trim();
    let activeWebhook: string | undefined;
    if (trimmedHook) {
      activeWebhook = sanitizeWebhookUrl(trimmedHook);
      if (!activeWebhook) {
        setSettingsOpen(true);
        setStatusNotice({
          tone: 'err',
          text: 'Apps Script 網址格式不正確，須為 https:// 開頭的正式網域網址。',
        });
        return;
      }
    }

    const trimmedSecret = webhookSecretDraft.trim();
    let activeSecret: string | undefined;
    if (trimmedSecret) {
      activeSecret = sanitizeWebhookSecret(trimmedSecret);
      if (!activeSecret) {
        setSettingsOpen(true);
        setStatusNotice({
          tone: 'err',
          text: '專屬寄信密鑰格式有誤（須 12～64 碼英數／_／-），請修正或重新產生後再寄送。',
        });
        return;
      }
    }

    const targets = draftParsed.valid;

    if (!activeWebhook) {
      setSettingsOpen(true);
      setStatusNotice({
        tone: 'warn',
        text: '尚未設定 Google Apps Script 網址，請展開下方設定貼上部署網址。',
      });
      return;
    }
    if (targets.length === 0) {
      setSettingsOpen(true);
      setStatusNotice({
        tone: 'warn',
        text: '請先填入至少一個收件人 Email。',
      });
      return;
    }

    sendingRef.current = true;
    setSendingWebhook(true);
    setStatusNotice({ tone: 'ok', text: '正在背景寄出精排版 HTML 週報…' });
    try {
      const result = await sendWeeklyReportViaWebhook(
        activeWebhook,
        targets,
        report,
        undefined,
        activeSecret,
      );
      if (unmountedRef.current) return;
      setStatusNotice({
        tone: result.ok ? 'ok' : 'err',
        text: result.message,
      });
    } finally {
      sendingRef.current = false;
      if (!unmountedRef.current) {
        setSendingWebhook(false);
      }
    }
  };

  const rt = report.oneStudy.returnTaiwan;
  const rtBadge = PACE_STATUS_BADGE[rt.paceStatus];
  const hasWebhookReady = Boolean(sanitizeWebhookUrl(webhookDraft));

  const modalContent = (
    <div
      className="qv-weekly-report-portal fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-5 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="weekly-report-modal-title"
        data-testid="weekly-report-modal"
        className="qv-weekly-report-dialog w-full max-w-4xl max-h-[92vh] bg-white rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden"
      >
        {/* Top Action Bar (hidden in A4 print) */}
        <div className="qv-print-hidden flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 bg-indigo-950 text-white shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileText className="w-5 h-5 text-indigo-300 shrink-0" />
            <div className="min-w-0">
              <h2 id="weekly-report-modal-title" className="text-base sm:text-lg font-black leading-tight truncate">
                每週學習總覽報告（PDF / Email）
              </h2>
              <p className="text-[11px] text-indigo-200 font-semibold">
                {report.weekKey}（{report.weekRangeLabel}）· 可列印 A4 PDF 或寄給指定信箱
              </p>
            </div>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            data-testid="weekly-report-close-btn"
            aria-label="關閉每週總覽報告"
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Export & Email Toolbar (hidden in A4 print) */}
        <div className="qv-print-hidden px-5 py-3 bg-slate-50 border-b border-slate-200 space-y-2.5 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handlePrintPdf}
              data-testid="weekly-report-print-btn"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-xs transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              匯出 / 列印 PDF
            </button>
            <button
              type="button"
              onClick={handleOpenMailto}
              data-testid="weekly-report-mailto-btn"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-black shadow-xs transition cursor-pointer"
            >
              <Mail className="w-3.5 h-3.5" />
              郵件 App 寄出
            </button>
            <button
              type="button"
              onClick={handleDirectWebhookSend}
              disabled={sendingWebhook}
              data-testid="weekly-report-webhook-send-btn"
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black shadow-xs transition cursor-pointer disabled:opacity-60 ${
                hasWebhookReady
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              {sendingWebhook ? '寄送中…' : '背景直寄 HTML'}
            </button>
            <button
              type="button"
              onClick={handleCopyPlainText}
              data-testid="weekly-report-copy-text-btn"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-bold transition cursor-pointer"
            >
              {copiedText ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedText ? '已複製文字' : '複製文字（LINE）'}
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen((v) => !v)}
              data-testid="weekly-report-settings-toggle"
              className="ml-auto inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-bold transition cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" />
              寄信設定
              {settingsOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>

          {statusNotice && (
            <div
              role="status"
              data-testid="weekly-report-status-notice"
              className={`rounded-xl px-3.5 py-2 text-xs font-bold border ${
                statusNotice.tone === 'ok'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : statusNotice.tone === 'warn'
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-rose-50 text-rose-800 border-rose-200'
              }`}
            >
              {statusNotice.text}
            </div>
          )}

          {/* Collapsible Email & Google Apps Script Setup Drawer */}
          {settingsOpen && (
            <div
              data-testid="weekly-report-settings-panel"
              className="rounded-2xl bg-white border border-slate-200 p-3.5 space-y-3 max-h-[58vh] overflow-y-auto"
            >
              <div>
                <label
                  htmlFor="weekly-report-recipients-input"
                  className="block text-xs font-extrabold text-slate-700 mb-1"
                >
                  收件人 Email（最多 5 組，逗號分隔）
                </label>
                <input
                  id="weekly-report-recipients-input"
                  data-testid="weekly-report-recipients-input"
                  type="text"
                  value={recipientsDraft}
                  onChange={(e) => setRecipientsDraft(e.target.value)}
                  placeholder="mom@example.com, dad@example.com"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                />
                <p className="mt-1 text-[11px] text-slate-500 font-semibold">
                  「郵件 App 寄出」會直接帶入這組名單，完全不需設定 Google Apps Script。
                </p>
              </div>

              <details
                open={Boolean(hasWebhookReady || webhookDraft.trim() || guideOpen)}
                data-testid="weekly-report-advanced-gas"
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5"
              >
                <summary className="cursor-pointer select-none text-xs font-extrabold text-slate-700">
                  ⚙️ 進階選填：設定 Google Apps Script 一鍵背景直寄（不設定也能正常使用 PDF／郵件 App／LINE）
                </summary>
                <div className="pt-2 space-y-2.5">
                  <div>
                    <label
                      htmlFor="weekly-report-webhook-input"
                      className="block text-xs font-extrabold text-slate-700 mb-1"
                    >
                      Google Apps Script 網頁應用程式網址（選填，背景一鍵直寄用）
                    </label>
                    <input
                      id="weekly-report-webhook-input"
                      data-testid="weekly-report-webhook-input"
                      type="url"
                      value={webhookDraft}
                      onChange={(e) => setWebhookDraft(e.target.value)}
                      placeholder="https://script.google.com/macros/s/.../exec"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                    />
                    <p className="mt-1 text-[11px] text-slate-500 font-semibold">
                      僅存於本機瀏覽器，匯出備份檔／QV1 同步碼時會自動隱藏以防外洩。
                    </p>
                  </div>

                  {/* Layer 1 + 2 Security: Shared Secret Token & Hardened Allowlist */}
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor="weekly-report-secret-input"
                        className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-950"
                      >
                        <ShieldCheck className="w-4 h-4 text-emerald-700" />
                        <span>專屬寄信密鑰（24 碼安全憑證，防網址外洩被盜寄）</span>
                      </label>
                      <button
                        type="button"
                        data-testid="weekly-report-generate-secret-btn"
                        onClick={() => {
                          const nextSecret = generateWebhookSecret();
                          setWebhookSecretDraft(nextSecret);
                          setGuideOpen(true);
                          setStatusNotice({
                            tone: 'ok',
                            text: '已產生全新 24 碼隨機密鑰並自動填入下方 Apps Script！請記得複製新版程式碼並點「儲存寄信設定」。',
                          });
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white hover:bg-emerald-100 px-2.5 py-1 text-[11px] font-black text-emerald-800 cursor-pointer"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>產生 24 碼安全密鑰</span>
                      </button>
                    </div>
                    <input
                      id="weekly-report-secret-input"
                      data-testid="weekly-report-secret-input"
                      type="text"
                      value={webhookSecretDraft}
                      onChange={(e) => setWebhookSecretDraft(e.target.value)}
                      placeholder="點右側按鈕自動產生（12～64 碼英數），會自動帶入下方 Apps Script"
                      className="w-full rounded-xl border border-emerald-300 bg-white px-3 py-1.5 font-mono text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                    />
                    <p className="text-[11px] font-semibold text-emerald-900">
                      {effectiveScriptSecret && effectiveScriptRecipients.length > 0
                        ? `🛡️ 三層防護已套用至下方程式碼：1) 鎖死收件白名單（${effectiveScriptRecipients.join('、')}）2) 核對 24 碼專屬密鑰 3) 每日上限 5 封＋主旨前綴鎖定。即使網址外洩，外人也無法冒名寄信給陌生人！`
                        : '💡 先填妥上方「收件人 Email」並點「產生 24 碼安全密鑰」，下方 Apps Script 會自動把白名單與密鑰寫死在程式碼內！'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setGuideOpen((v) => !v)}
                    data-testid="weekly-report-gas-guide-toggle"
                    className="text-xs font-extrabold text-indigo-700 hover:text-indigo-900 underline cursor-pointer"
                  >
                    {guideOpen ? '收合安全版 Apps Script 教學與 Google 提醒說明' : '展開安全版 Apps Script 教學（含 Google「未驗證」提醒說明）'}
                  </button>
                </div>
              </details>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleSaveSettings}
                  data-testid="weekly-report-save-settings-btn"
                  className="px-4 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black transition cursor-pointer"
                >
                  儲存寄信設定
                </button>
              </div>

              {guideOpen && (
                <div
                  data-testid="weekly-report-gas-guide"
                  className="rounded-xl bg-indigo-50/70 border border-indigo-200 p-3 space-y-2.5 text-xs text-slate-700"
                >
                  <ol className="list-decimal list-inside space-y-1 font-semibold">
                    <li>先在上方填入收件 Email 並點「產生 24 碼安全密鑰」，再複製下方已自動鎖定白名單的程式碼。</li>
                    <li>前往 <span className="font-mono font-bold text-indigo-800">script.google.com</span> 建立新專案（或覆蓋舊專案），貼上程式碼並存檔。</li>
                    <li>點右上角「部署」→「新增部署作業」（若更新舊專案請選「管理部署作業 → 編輯 → 新版本」）→ 類型選「網頁應用程式」、執行身分選「我」、誰可以存取選「任何人」。</li>
                    <li>複製產生的 <span className="font-mono font-bold">https://script.google.com/macros/s/.../exec</span> 網址貼到上方並按「儲存寄信設定」即可！</li>
                  </ol>

                  <div
                    data-testid="weekly-report-unverified-faq"
                    className="rounded-lg border border-amber-200 bg-amber-50/90 p-2.5 text-[11px] leading-relaxed text-amber-950 space-y-1"
                  >
                    <p className="font-black">
                      🔒 為什麼 Google 授權時會顯示「The app is requesting access... Until the developer (您的信箱) verifies this app」？
                    </p>
                    <p className="font-semibold">
                      因為這段程式碼是由<strong>您本人帳號</strong>建立的個人專用腳本，沒有花費上架公開審核，所以 Google 會一律顯示標準提醒（括號內的開發者信箱正是您自己）。本腳本僅使用 <span className="font-mono font-bold">MailApp</span> <strong>單向寄信</strong>，無法讀取您的信件或雲端檔案；點左下角「<strong>進階 (Advanced) → 前往專案（不安全）</strong>」即可授權給自己的腳本。若完全不想開啟 Google 授權，隨時可用零權限的「<strong>開啟郵件 App</strong>」或「<strong>匯出 PDF</strong>」！
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] font-extrabold text-indigo-900">三層防護安全版 Apps Script（鎖死收件白名單＋密鑰＋每日上限 5 封）</span>
                    <button
                      type="button"
                      onClick={handleCopyAppsScript}
                      data-testid="weekly-report-copy-script-btn"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-black cursor-pointer"
                    >
                      {copiedScript ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      {copiedScript ? '已複製安全版程式碼' : '複製安全版程式碼'}
                    </button>
                  </div>
                  <pre
                    data-testid="weekly-report-gas-code"
                    className="rounded-lg bg-slate-900 text-slate-100 p-2.5 text-[11px] leading-relaxed overflow-x-auto select-all"
                  >
                    <code>{hardenedScript}</code>
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Printable A4 Report Body */}
        <div className="qv-printable-weekly-report flex-1 overflow-y-auto px-5 sm:px-7 py-5 space-y-5 bg-white">
          {/* Print Header Banner */}
          <div className="qv-print-section rounded-2xl bg-gradient-to-r from-indigo-900 to-indigo-700 text-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-extrabold tracking-widest uppercase text-indigo-200">
                  QuestVault Weekly Learning Summary
                </div>
                <p className="text-xl sm:text-2xl font-black mt-1">
                  {report.displayName} 的每週學習總覽報告
                </p>
                <p className="text-xs sm:text-sm text-indigo-100 font-semibold mt-1">
                  本週期間：{report.weekKey}（{report.weekRangeLabel}）｜報表日期：{report.todayKey}
                </p>
              </div>
              <div className="rounded-xl bg-white/15 px-3.5 py-2 text-right">
                <div className="text-[11px] text-indigo-100 font-bold">本週課表完成率</div>
                <div className="text-2xl font-black tabular-nums">
                  {report.currentWeek.hasSchedule ? `${report.currentWeek.pct}%` : '—'}
                </div>
                <div className="text-[11px] text-indigo-100 font-semibold">
                  {report.currentWeek.hasSchedule
                    ? `${report.currentWeek.completedCount} / ${report.currentWeek.totalCount} 項`
                    : '尚未排本週課表'}
                </div>
              </div>
            </div>
          </div>

          {/* Section 1: Current Week Completion, Rollover & QuestVault */}
          <section
            data-testid="weekly-report-section-current"
            className="qv-print-section rounded-2xl border border-slate-200 p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
              <h3 className="text-sm sm:text-base font-black text-slate-900">
                一、本週課表完成度、延後清單與 QuestVault 表現
              </h3>
              {report.currentWeek.paceLabelZh && (
                <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                  節奏：{report.currentWeek.paceLabelZh}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3">
                <div className="text-[11px] font-bold text-emerald-700">課表已完成</div>
                <div className="text-xl font-black text-emerald-900 tabular-nums mt-0.5">
                  {report.currentWeek.completedCount}
                  <span className="text-xs font-bold text-emerald-700">
                    /{report.currentWeek.totalCount}
                  </span>
                </div>
              </div>
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-3">
                <div className="text-[11px] font-bold text-rose-700">順延／逾期未完成</div>
                <div className="text-xl font-black text-rose-900 tabular-nums mt-0.5">
                  {report.currentWeek.rolledOverOrOverdueCount}
                </div>
              </div>
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3">
                <div className="text-[11px] font-bold text-amber-800">週末緩衝區</div>
                <div className="text-xl font-black text-amber-900 tabular-nums mt-0.5">
                  {report.currentWeek.deferredToWeekendCount}
                </div>
              </div>
              <div className="rounded-xl bg-sky-50 border border-sky-200 p-3">
                <div className="text-[11px] font-bold text-sky-800">QuestVault 實做</div>
                <div className="text-xl font-black text-sky-900 tabular-nums mt-0.5">
                  {report.currentWeek.questVault.runsThisWeek} 關
                </div>
                <div className="text-[10px] font-bold text-sky-700">
                  獨立 {report.currentWeek.questVault.soloRuns} · 陪練 {report.currentWeek.questVault.assistedRuns} · {report.currentWeek.questVault.avgAccuracyPct}%
                </div>
              </div>
            </div>

            {/* Delayed / Deferred explicit list */}
            {(report.currentWeek.rolledOverOrOverdueItems.length > 0 ||
              report.currentWeek.deferredToWeekendItems.length > 0) && (
              <div className="rounded-xl bg-rose-50/60 border border-rose-200 p-3 space-y-2">
                <div className="text-xs font-black text-rose-900">
                  📌 本週延後／週末緩衝明細（需留意補強）
                </div>
                <ul className="space-y-1.5 text-xs">
                  {report.currentWeek.rolledOverOrOverdueItems.map((it) => (
                    <li key={it.id} className="flex flex-wrap items-center gap-1.5 text-rose-900">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-black ${
                          it.isExternal
                            ? 'bg-purple-100 text-purple-800'
                            : 'bg-indigo-100 text-indigo-800'
                        }`}
                      >
                        {it.isExternal ? 'OneStudy+' : 'QuestVault'}
                      </span>
                      <span className="font-bold">{it.title}</span>
                      <span className="text-[11px] text-rose-700 font-semibold">
                        ({it.rolloverBadgeZh ?? `原排 ${it.originalDayLabelZh}`})
                      </span>
                    </li>
                  ))}
                  {report.currentWeek.deferredToWeekendItems.map((it) => (
                    <li key={it.id} className="flex flex-wrap items-center gap-1.5 text-amber-900">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-black ${
                          it.isExternal
                            ? 'bg-purple-100 text-purple-800'
                            : 'bg-indigo-100 text-indigo-800'
                        }`}
                      >
                        {it.isExternal ? 'OneStudy+' : 'QuestVault'}
                      </span>
                      <span className="font-bold">{it.title}</span>
                      <span className="text-[11px] text-amber-700 font-semibold">
                        (🌴 移至週末緩衝 · 原排 {it.originalDayLabelZh})
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="text-xs text-slate-600 font-semibold">
              QuestVault 本週活躍 {report.currentWeek.questVault.activeDays} 天，完成英文 {report.currentWeek.questVault.bySubject.english} 關、數學 {report.currentWeek.questVault.bySubject.math} 關、中文 {report.currentWeek.questVault.bySubject.chinese} 關，累積獲得 {report.currentWeek.questVault.tokensEarned} Tokens。
            </div>
          </section>

          {/* Section 2: Next Week Schedule */}
          <section
            data-testid="weekly-report-section-next-week"
            className="qv-print-section rounded-2xl border border-slate-200 p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
              <h3 className="text-sm sm:text-base font-black text-slate-900">
                二、下週課表安排（{report.nextWeekKey} · {report.nextWeekRangeLabel}）
              </h3>
              {report.nextWeek.hasSchedule && (
                <span className="text-[11px] font-extrabold text-slate-600">
                  共 {report.nextWeek.totalItems} 項（QV {report.nextWeek.questVaultCount} · OneStudy+ {report.nextWeek.oneStudyCount}）
                </span>
              )}
            </div>

            {report.nextWeek.hasSchedule ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-600">
                      <th className="py-2 px-3 font-extrabold border-b border-slate-200 w-20">星期</th>
                      <th className="py-2 px-3 font-extrabold border-b border-slate-200">預計課程項目</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.nextWeek.days.map((day) => (
                      <tr key={day.dayIndex} className="border-b border-slate-100 last:border-b-0">
                        <td className="py-2 px-3 font-black text-slate-800 align-top">
                          {day.shortZh}
                        </td>
                        <td className="py-2 px-3">
                          {day.items.length === 0 ? (
                            <span className="text-slate-400 font-semibold">尚未排課</span>
                          ) : (
                            <div className="flex flex-wrap gap-1.5">
                              {day.items.map((it) => (
                                <span
                                  key={it.id}
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[11px] font-bold ${
                                    it.isExternal
                                      ? 'bg-purple-50 text-purple-900 border-purple-200'
                                      : 'bg-indigo-50 text-indigo-900 border-indigo-200'
                                  }`}
                                >
                                  <span className="text-[10px] font-black opacity-75">
                                    {it.isExternal ? '📺' : '🎮'}
                                  </span>
                                  {it.title}
                                  {it.rolloverBadgeZh && (
                                    <span className="text-[10px] text-orange-700 font-extrabold">
                                      · {it.rolloverBadgeZh}
                                    </span>
                                  )}
                                </span>
                              ))}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="rounded-xl bg-slate-50 border border-dashed border-slate-300 p-3.5 text-xs text-slate-600 font-semibold">
                下週（{report.nextWeekKey}）尚未排課。可回到「🗓️ 每週排課」頁籤點選「一鍵產生下週課表」或從 OneStudy+ 匯入下週影片課程。
              </div>
            )}
          </section>

          {/* Section 3: OneStudy+ & Return-to-Taiwan Pacing */}
          <section
            data-testid="weekly-report-section-onestudy"
            className="qv-print-section rounded-2xl border border-slate-200 p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
              <h3 className="text-sm sm:text-base font-black text-slate-900">
                三、OneStudy+ 本週進度與返台銜接狀態
              </h3>
              <span className={`text-[11px] font-black px-2.5 py-0.5 rounded-full border ${rtBadge.cls}`}>
                {rtBadge.labelZh}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="rounded-xl bg-purple-50 border border-purple-200 p-2.5">
                <div className="text-[11px] font-bold text-purple-800">本週看課回報</div>
                <div className="text-lg font-black text-purple-950 tabular-nums">
                  {report.oneStudy.watchedThisWeek} 堂
                </div>
              </div>
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-2.5">
                <div className="text-[11px] font-bold text-emerald-800">家長本週驗收</div>
                <div className="text-lg font-black text-emerald-950 tabular-nums">
                  {report.oneStudy.verifiedThisWeek} 堂
                </div>
              </div>
              <div className="rounded-xl bg-sky-50 border border-sky-200 p-2.5">
                <div className="text-[11px] font-bold text-sky-800">待抽聽小老師語音</div>
                <div className="text-lg font-black text-sky-950 tabular-nums">
                  {report.oneStudy.pendingVoiceCount} 則
                </div>
              </div>
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5">
                <div className="text-[11px] font-bold text-amber-800">到期 3 天抽考</div>
                <div className="text-lg font-black text-amber-950 tabular-nums">
                  {report.oneStudy.dueDelayedReviewCount} 題
                </div>
              </div>
            </div>

            {rt.totalLessons > 0 ? (
              <div className="space-y-2.5">
                <div className="text-xs text-slate-700 font-semibold">
                  返台藍圖範圍：
                  <strong className="text-slate-900">
                    {rt.blueprint.mode === 'imported-only'
                      ? '僅計已匯入課程'
                      : `${EXTERNAL_GRADE_LABELS[rt.blueprint.startGrade]}～${EXTERNAL_GRADE_LABELS[rt.blueprint.endGrade]}`}
                  </strong>
                  ，總完成度 <strong className="text-indigo-700">{rt.completedLessons}/{rt.totalLessons} 堂（{rt.overallPct}%）</strong>
                  {rt.targetDate && rt.effectiveStudyWeeks !== null && (
                    <>
                      ；目標返台日 <strong>{rt.targetDate}</strong>，扣除假期與返台前 {rt.bufferMeta.preMoveBufferWeeks} 週緩衝後，有效排課剩{' '}
                      <strong className="text-indigo-700">{rt.effectiveStudyWeeks} 週</strong>（建議每週共排{' '}
                      <strong>{rt.totalRecommendedWeeklySlots} 堂</strong>）。
                    </>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {rt.bySubject
                    .filter((s) => s.totalLessons > 0)
                    .map((s) => (
                      <div
                        key={s.subjectId}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="font-black text-slate-800">
                          {s.emoji} {s.labelZh}
                        </span>
                        <span className="font-bold text-slate-700 tabular-nums">
                          {s.completedLessons}/{s.totalLessons} 堂（{s.pct}%）
                        </span>
                        <span className="text-[11px] font-extrabold text-indigo-700">
                          建議 {s.recommendedWeeklySlot} 堂/週
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500 font-semibold">
                尚未匯入 OneStudy+ 課程或啟用返台藍圖。
              </p>
            )}
          </section>

          {/* Section 4: Weak Spots & Pending Solo Checks */}
          <section
            data-testid="weekly-report-section-attention"
            className="qv-print-section rounded-2xl border border-slate-200 p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
              <h3 className="text-sm sm:text-base font-black text-slate-900">
                四、弱點雷達、待獨立複驗與本週寫作
              </h3>
              <span className="text-[11px] font-bold text-slate-500">
                本週造句／寫作：{report.attention.writingCountThisWeek} 則
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-3 space-y-1.5">
                <div className="text-xs font-black text-amber-900">
                  🤝 待孩子獨立複驗（共 {report.attention.pendingSoloCheckTotal} 項）
                </div>
                {report.attention.pendingSoloChecks.length > 0 ? (
                  <ul className="space-y-1 text-xs text-amber-950 font-semibold list-disc list-inside">
                    {report.attention.pendingSoloChecks.map((c) => (
                      <li key={c.questSetId}>{c.title}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-amber-800/80 font-semibold">目前無待獨立複驗項目，太棒了！</p>
                )}
              </div>

              <div className="rounded-xl bg-rose-50/70 border border-rose-200 p-3 space-y-1.5">
                <div className="text-xs font-black text-rose-900">
                  🩺 弱點雷達常錯詞彙／題目（共 {report.attention.weakSpotTotal} 項）
                </div>
                {report.attention.weakSpots.length > 0 ? (
                  <ul className="space-y-1 text-xs text-rose-950 font-semibold">
                    {report.attention.weakSpots.map((w) => (
                      <li key={`${w.subjectId}-${w.word}`} className="flex items-center justify-between gap-2">
                        <span className="truncate font-bold">{w.word}</span>
                        <span className="text-[11px] text-rose-700 shrink-0 tabular-nums">
                          {w.subjectLabelZh} · 錯 {w.missed} 次（{w.accuracyPct}%）
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-rose-800/80 font-semibold">目前尚無累積易錯項目。</p>
                )}
              </div>
            </div>
          </section>

          {/* Section 5: Weekly Gatekeeper Exam Summary */}
          <section
            data-testid="weekly-report-section-exam"
            className="qv-print-section rounded-2xl border border-slate-200 p-4 space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
              <h3 className="text-sm sm:text-base font-black text-slate-900">
                五、本週把關考卷紀錄
              </h3>
              <span
                className={`text-[11px] font-black px-2.5 py-0.5 rounded-full border ${
                  report.weeklyExam.crown
                    ? 'bg-amber-100 text-amber-900 border-amber-300'
                    : report.weeklyExam.passed
                      ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                      : report.weeklyExam.hasAttempt
                        ? 'bg-rose-100 text-rose-900 border-rose-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}
              >
                {report.weeklyExam.crown
                  ? `👑 皇冠通過（${report.weeklyExam.bestScorePct}%）`
                  : report.weeklyExam.passed
                    ? `🏅 已過關（${report.weeklyExam.bestScorePct}%）`
                    : report.weeklyExam.hasAttempt
                      ? `📝 挑戰中（最高 ${report.weeklyExam.bestScorePct}% / 門檻 ${report.weeklyExam.passThresholdPct}%）`
                      : '尚未測驗'}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-2.5">
                <div className="text-[11px] font-bold text-amber-800">本週正式考</div>
                <div className="text-base font-black text-amber-950 tabular-nums">
                  {report.weeklyExam.officialAttempts} 次
                </div>
              </div>
              <div className="rounded-xl bg-sky-50/70 border border-sky-200 p-2.5">
                <div className="text-[11px] font-bold text-sky-800">考前複習卷</div>
                <div className="text-base font-black text-sky-950 tabular-nums">
                  {report.weeklyExam.reviewAttempts} 次
                </div>
              </div>
              <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-2.5">
                <div className="text-[11px] font-bold text-emerald-800">累積過關週數</div>
                <div className="text-base font-black text-emerald-950 tabular-nums">
                  {report.weeklyExam.totalPassedWeeks} 週（👑 {report.weeklyExam.totalCrownWeeks}）
                </div>
              </div>
              <div className="rounded-xl bg-purple-50/70 border border-purple-200 p-2.5">
                <div className="text-[11px] font-bold text-purple-800">OneStudy+ 盲區課</div>
                <div className="text-base font-black text-purple-950 tabular-nums">
                  {report.weeklyExam.blindSpotCount} 堂
                </div>
              </div>
            </div>
          </section>

          {/* Section 6: Spelling Bee Exam Countdown & Risk Words (rendered when exam plan active) */}
          {report.spellingExam && (
            <section
              data-testid="weekly-report-section-spelling-exam"
              className="qv-print-section rounded-2xl border border-amber-200 bg-amber-50/30 p-4 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-100 pb-2">
                <h3 className="text-sm sm:text-base font-black text-slate-900">
                  六、🐝 Spelling Bee 備賽進度與本週重點口考字
                </h3>
                <span
                  className={`text-[11px] font-black px-2.5 py-0.5 rounded-full border ${
                    PACE_STATUS_BADGE[report.spellingExam.paceStatus].cls
                  }`}
                >
                  {report.spellingExam.daysUntilExam > 0
                    ? `倒數 ${report.spellingExam.daysUntilExam} 天`
                    : report.spellingExam.daysUntilExam === 0
                      ? '🌟 今天比賽'
                      : '已過考期'}{' '}
                  · 備戰度 {report.spellingExam.readinessPct}%
                </span>
              </div>

              <div className="text-xs font-bold text-slate-700">
                {report.spellingExam.title}（{report.spellingExam.scopeLabelZh} ·{' '}
                {report.spellingExam.totalWords} 詞）｜比賽日 {report.spellingExam.examDate}｜建議每日{' '}
                {report.spellingExam.dailyTarget} 詞
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs tabular-nums">
                <div className="rounded-xl bg-white border border-emerald-200 p-2.5">
                  <div className="text-[11px] font-bold text-emerald-700">✅ 穩固已會</div>
                  <div className="text-base font-black text-emerald-950">
                    {report.spellingExam.freshVerifiedCount} 詞
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-amber-200 p-2.5">
                  <div className="text-[11px] font-bold text-amber-800">🔄 SRS 到期 / 🟠 不熟</div>
                  <div className="text-base font-black text-amber-950">
                    {report.spellingExam.dueReviewCount} / {report.spellingExam.needReviewCount}
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-sky-200 p-2.5">
                  <div className="text-[11px] font-bold text-sky-700">本週實測 / 驗證</div>
                  <div className="text-base font-black text-sky-950">
                    {report.spellingExam.testedInWeek} / {report.spellingExam.verifiedInWeek} 詞
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-purple-200 p-2.5">
                  <div className="text-[11px] font-bold text-purple-700">本週口考 ／ 模擬賽</div>
                  <div className="text-base font-black text-purple-950">
                    {report.spellingExam.mockCountInWeek} 場
                    {report.spellingExam.bestMockAccuracyInWeek !== null
                      ? ` (${report.spellingExam.bestMockAccuracyInWeek}%)`
                      : ''}
                  </div>
                </div>
              </div>

              {report.spellingExam.topTroubleWords.length > 0 && (
                <div className="rounded-xl bg-white border border-amber-200 p-3 space-y-1.5">
                  <div className="text-xs font-black text-amber-900">
                    🎙️ 本週最需家長口頭抽考的高危字（前 {report.spellingExam.topTroubleWords.length} 詞）：
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {report.spellingExam.topTroubleWords.map((tw) => (
                      <span
                        key={tw.word}
                        className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-950"
                      >
                        <span>{tw.word}</span>
                        <span className="font-mono text-[10px] text-slate-500">({tw.syllables})</span>
                        {tw.zhMeaning && <span className="text-amber-800">{tw.zhMeaning}</span>}
                        {tw.missedCount > 0 && (
                          <span className="text-rose-700">錯{tw.missedCount}×</span>
                        )}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};
