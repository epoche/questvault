import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Cloud,
  CloudOff,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Link2,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { pingCloudSync } from '../../../core/cloudSync';
import {
  buildParentQuickBookmarkUrl,
  createDefaultScriptOptions,
  encodeCloudPairingUrl,
  generateCloudSyncSecret,
  generateDeviceId,
  sanitizeCloudSyncEndpointUrl,
  sanitizeCloudSyncSecret,
  sanitizeDeviceName,
  type CloudSyncDeviceRole,
  type CloudSyncLocalConfig,
} from '../../../core/cloudSyncConfig';
import { buildUnifiedFamilyCloudAppsScript } from '../../../core/cloudSyncScript';
import type { PlayerState, WeeklyReportEmailConfig } from '../../../core/types';
import { parseRecipientsInput } from '../../../core/weeklyReportConfig';
import type { CloudSyncController } from '../../hooks/useCloudSync';
import { useSafeTimers } from '../../hooks/useSafeTimers';

export interface ParentCloudSyncPanelProps {
  player: PlayerState;
  cloudSync: CloudSyncController;
  onUpdateWeeklyReportEmailConfig?: (config: WeeklyReportEmailConfig | undefined) => void;
}

const DIGEST_HOUR_OPTIONS = [18, 19, 20, 21, 22, 23];

export const ParentCloudSyncPanel: React.FC<ParentCloudSyncPanelProps> = ({
  player,
  cloudSync,
  onUpdateWeeklyReportEmailConfig,
}) => {
  const { scheduleTimeout, unmountedRef } = useSafeTimers({ stopSpeechOnUnmount: false });
  const initialCfg = cloudSync.config;
  const defaultOpts = initialCfg?.scriptOptions ?? createDefaultScriptOptions();

  const [deviceRole, setDeviceRole] = useState<CloudSyncDeviceRole>(
    () => initialCfg?.deviceRole ?? 'child-primary',
  );
  const [deviceName, setDeviceName] = useState<string>(
    () => initialCfg?.deviceName ?? (initialCfg?.deviceRole === 'parent-remote' ? '家長手機' : '小孩主力電腦'),
  );
  const [endpointDraft, setEndpointDraft] = useState<string>(() => initialCfg?.endpointUrl ?? '');
  const [secretDraft, setSecretDraft] = useState<string>(
    () => initialCfg?.secret ?? generateCloudSyncSecret(32),
  );
  const [showSecret, setShowSecret] = useState<boolean>(false);
  const [recipientsDraft, setRecipientsDraft] = useState<string>(
    () => (player.weeklyReportEmailConfig?.recipients ?? []).join(', '),
  );
  const [autoSyncDraft, setAutoSyncDraft] = useState<boolean>(() => initialCfg?.autoSync ?? true);
  const [startInParentViewDraft, setStartInParentViewDraft] = useState<boolean>(
    () => initialCfg?.startInParentView ?? (initialCfg?.deviceRole === 'parent-remote'),
  );
  const [enableDailySheet, setEnableDailySheet] = useState<boolean>(defaultOpts.enableDailySheet);
  const [enableDailyEmail, setEnableDailyEmail] = useState<boolean>(defaultOpts.enableDailyEmail);
  const [dailyDigestHour, setDailyDigestHour] = useState<number>(defaultOpts.dailyDigestHour);
  const [notifyIfNoActivity, setNotifyIfNoActivity] = useState<boolean>(
    defaultOpts.notifyIfNoActivity,
  );
  const [alsoSyncWeeklyEmail, setAlsoSyncWeeklyEmail] = useState<boolean>(true);

  const [guideOpen, setGuideOpen] = useState<boolean>(() => !initialCfg?.enabled);
  const [copiedScript, setCopiedScript] = useState(false);
  const [copiedPairUrl, setCopiedPairUrl] = useState(false);
  const [copiedBookmark, setCopiedBookmark] = useState(false);
  const [testing, setTesting] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'ok' | 'warn' | 'err'; text: string } | null>(null);

  // Pairing QR generator state (reactively driven by [showPairQr, pairingUrl] to prevent stale secrets or frozen spinners)
  const [pairTargetRole, setPairTargetRole] = useState<CloudSyncDeviceRole>('parent-remote');
  const [pairTargetName, setPairTargetName] = useState<string>('媽媽手機');
  const [showPairQr, setShowPairQr] = useState(false);
  const [pairQrSvg, setPairQrSvg] = useState<{
    url: string;
    viewBoxSize: number;
    pathData: string;
    version: number;
  } | null>(null);
  const qrSeqRef = useRef(0);
  const busyRef = useRef(false);
  const latestCloudConfigRef = useRef<CloudSyncLocalConfig | null>(cloudSync.config);
  latestCloudConfigRef.current = cloudSync.config;

  // Sync local drafts when cloudSync.config identity updates externally (e.g., via CloudSyncPairModal)
  const externalConfigIdentity = cloudSync.config
    ? `${cloudSync.config.endpointUrl}|${cloudSync.config.secret}|${cloudSync.config.deviceRole}|${cloudSync.config.deviceName}|${cloudSync.config.enabled}|${cloudSync.config.autoSync}|${cloudSync.config.startInParentView}`
    : '';
  const prevExternalIdentityRef = useRef(externalConfigIdentity);
  useEffect(() => {
    if (externalConfigIdentity === prevExternalIdentityRef.current) return;
    prevExternalIdentityRef.current = externalConfigIdentity;
    const cfg = cloudSync.config;
    if (!cfg) {
      setEndpointDraft('');
      setShowPairQr(false);
      return;
    }
    setEndpointDraft(cfg.endpointUrl);
    setSecretDraft(cfg.secret);
    setDeviceRole(cfg.deviceRole);
    setDeviceName(cfg.deviceName);
    setAutoSyncDraft(cfg.autoSync);
    setStartInParentViewDraft(cfg.startInParentView);
    if (cfg.scriptOptions) {
      setEnableDailySheet(cfg.scriptOptions.enableDailySheet);
      setEnableDailyEmail(cfg.scriptOptions.enableDailyEmail);
      setDailyDigestHour(cfg.scriptOptions.dailyDigestHour);
      setNotifyIfNoActivity(cfg.scriptOptions.notifyIfNoActivity);
    }
    if (cfg.enabled) {
      setGuideOpen(false);
    }
  }, [cloudSync.config, externalConfigIdentity]);

  const parsedRecipients = useMemo(() => parseRecipientsInput(recipientsDraft), [recipientsDraft]);
  const cleanSecretDraft = sanitizeCloudSyncSecret(secretDraft);
  const scriptCode = useMemo(
    () =>
      buildUnifiedFamilyCloudAppsScript({
        secret: cleanSecretDraft,
        recipients: parsedRecipients.valid,
        options: {
          enableDailySheet,
          enableDailyEmail,
          dailyDigestHour,
          notifyIfNoActivity,
          timeZone: defaultOpts.timeZone,
        },
      }),
    [
      cleanSecretDraft,
      parsedRecipients.valid,
      enableDailySheet,
      enableDailyEmail,
      dailyDigestHour,
      notifyIfNoActivity,
      defaultOpts.timeZone,
    ],
  );

  const activeBaseHref =
    typeof window !== 'undefined' && window.location?.href
      ? window.location.href
      : 'https://epoche.github.io/questvault/';

  const pairingUrl = useMemo(() => {
    const activeUrl = sanitizeCloudSyncEndpointUrl(endpointDraft);
    if (!activeUrl || !cleanSecretDraft) return null;
    return encodeCloudPairingUrl(activeBaseHref, {
      endpointUrl: activeUrl,
      secret: cleanSecretDraft,
      deviceRole: pairTargetRole,
      deviceName: sanitizeDeviceName(
        pairTargetName,
        pairTargetRole === 'parent-remote' ? '家長裝置' : '小孩主力裝置',
      ),
    });
  }, [activeBaseHref, endpointDraft, cleanSecretDraft, pairTargetRole, pairTargetName]);

  // Reactive QR generation: regenerates cleanly whenever target name/role, endpoint, or secret changes
  useEffect(() => {
    if (!showPairQr || !pairingUrl) {
      setPairQrSvg(null);
      return;
    }
    const seq = ++qrSeqRef.current;
    setPairQrSvg((prev) => (prev && prev.url === pairingUrl ? prev : null));
    void import('../../../core/qrEncoder')
      .then(({ buildQrSvgPath, encodeQrMatrix }) => {
        if (unmountedRef.current || qrSeqRef.current !== seq) return;
        const matrix = encodeQrMatrix(pairingUrl);
        if (!matrix) {
          setShowPairQr(false);
          setNotice({ tone: 'warn', text: '配對連結較長，請改點「複製私密配對連結」傳送到家長手機。' });
          return;
        }
        const { viewBoxSize, pathData } = buildQrSvgPath(matrix, 4);
        setPairQrSvg({ url: pairingUrl, viewBoxSize, pathData, version: matrix.version });
      })
      .catch(() => {
        if (!unmountedRef.current && qrSeqRef.current === seq) {
          setShowPairQr(false);
          setNotice({ tone: 'warn', text: '無法產生 QR 碼，請直接使用「複製私密配對連結」。' });
        }
      });
  }, [pairingUrl, showPairQr, unmountedRef]);

  const parentBookmarkUrl = useMemo(
    () => buildParentQuickBookmarkUrl(activeBaseHref),
    [activeBaseHref],
  );

  const validateDraftInputs = (): { cleanUrl: string; cleanSec: string } | null => {
    const cleanUrl = sanitizeCloudSyncEndpointUrl(endpointDraft);
    if (!cleanUrl) {
      setNotice({
        tone: 'err',
        text: 'Apps Script 網址僅接受官方 Google Apps Script 端點（https://script.google.com/macros/s/.../exec），不接受其他第三方網域。',
      });
      return null;
    }
    if (!cleanSecretDraft) {
      setNotice({
        tone: 'err',
        text: '同步密鑰格式須為 16～64 碼英數字、底線（_）或連字號（-），建議直接點「重產 32 碼密鑰」。',
      });
      return null;
    }
    if (enableDailyEmail && parsedRecipients.invalid.length > 0) {
      setNotice({
        tone: 'err',
        text: `以下收件人 Email 格式有誤，請先修正：${parsedRecipients.invalid.join('、')}`,
      });
      return null;
    }
    return { cleanUrl, cleanSec: cleanSecretDraft };
  };

  const buildDraftConfigFromLive = (
    cleanUrl: string,
    cleanSec: string,
    opts?: { sheetUrlOverride?: string; markLocalDirty?: boolean },
  ): CloudSyncLocalConfig => {
    const existing = latestCloudConfigRef.current;
    const sameEndpoint = existing?.endpointUrl === cleanUrl && existing?.secret === cleanSec;
    const resolvedSheetUrl = opts?.sheetUrlOverride ?? (sameEndpoint ? existing?.sheetUrl : undefined);
    return {
      version: 1,
      enabled: true,
      endpointUrl: cleanUrl,
      secret: cleanSec,
      deviceId: existing?.deviceId ?? generateDeviceId(),
      deviceName: sanitizeDeviceName(
        deviceName,
        deviceRole === 'parent-remote' ? '家長裝置' : '小孩主力電腦',
      ),
      deviceRole,
      autoSync: autoSyncDraft,
      startInParentView: deviceRole === 'parent-remote' ? startInParentViewDraft : false,
      lastSyncedRev: sameEndpoint ? existing?.lastSyncedRev ?? 0 : 0,
      ...(sameEndpoint && existing?.lastSyncedAt ? { lastSyncedAt: existing.lastSyncedAt } : {}),
      ...(sameEndpoint && existing?.lastRemoteDeviceName
        ? { lastRemoteDeviceName: existing.lastRemoteDeviceName }
        : {}),
      ...(sameEndpoint && existing?.lastRemoteUpdatedAt
        ? { lastRemoteUpdatedAt: existing.lastRemoteUpdatedAt }
        : {}),
      hasLocalChanges: Boolean(
        (sameEndpoint ? existing?.hasLocalChanges : false) || opts?.markLocalDirty,
      ),
      localVaultTouched: Boolean(sameEndpoint ? existing?.localVaultTouched : false),
      pendingTokenDelta: sameEndpoint ? existing?.pendingTokenDelta ?? 0 : 0,
      pendingStarDustDelta: sameEndpoint ? existing?.pendingStarDustDelta ?? 0 : 0,
      ...(sameEndpoint && existing?.pendingMutationId
        ? { pendingMutationId: existing.pendingMutationId }
        : {}),
      ...(resolvedSheetUrl ? { sheetUrl: resolvedSheetUrl } : {}),
      scriptOptions: {
        enableDailySheet,
        enableDailyEmail,
        dailyDigestHour,
        notifyIfNoActivity,
        timeZone: defaultOpts.timeZone,
      },
    };
  };

  const applyWeeklyEmailSyncIfChecked = (cleanUrl: string, cleanSec: string): boolean => {
    if (!alsoSyncWeeklyEmail || !enableDailyEmail || !onUpdateWeeklyReportEmailConfig) return false;
    onUpdateWeeklyReportEmailConfig({
      recipients: parsedRecipients.valid,
      webhookUrl: cleanUrl,
      webhookSecret: cleanSec,
    });
    return true;
  };

  const handleTestAndEnable = async () => {
    if (busyRef.current) return;
    const valid = validateDraftInputs();
    if (!valid) return;
    busyRef.current = true;
    setTesting(true);
    setNotice({ tone: 'ok', text: '正在連線驗證家庭私有雲 Apps Script…' });
    try {
      const ping = await pingCloudSync(valid.cleanUrl, valid.cleanSec);
      if (unmountedRef.current) return;
      if (!ping.ok) {
        setNotice({ tone: 'err', text: ping.message });
        return;
      }
      const didMutateWeeklyCfg = applyWeeklyEmailSyncIfChecked(valid.cleanUrl, valid.cleanSec);
      const readyCfg = buildDraftConfigFromLive(valid.cleanUrl, valid.cleanSec, {
        sheetUrlOverride: ping.sheetUrl,
        markLocalDirty: didMutateWeeklyCfg,
      });
      const syncOutcome = await cloudSync.saveAndEnableConfig(readyCfg, { syncImmediately: true });
      if (unmountedRef.current) return;
      setGuideOpen(false);
      if (syncOutcome && !syncOutcome.ok) {
        setNotice({
          tone: 'warn',
          text: `${ping.message} 但首次同步暫時未完成：${syncOutcome.message}`,
        });
      } else {
        setNotice({
          tone: 'ok',
          text: `🎉 家庭私有雲已啟用！${syncOutcome?.message ?? ping.message}${
            didMutateWeeklyCfg ? '（已同步套用至每週總覽報告一鍵直寄）' : ''
          }`,
        });
      }
    } finally {
      busyRef.current = false;
      if (!unmountedRef.current) setTesting(false);
    }
  };

  const handleSaveLocalPreferencesOnly = () => {
    const valid = validateDraftInputs();
    if (!valid) return;
    const didMutateWeeklyCfg = applyWeeklyEmailSyncIfChecked(valid.cleanUrl, valid.cleanSec);
    const draftCfg = buildDraftConfigFromLive(valid.cleanUrl, valid.cleanSec, {
      markLocalDirty: didMutateWeeklyCfg,
    });
    void cloudSync.saveAndEnableConfig(draftCfg, { syncImmediately: false });
    setNotice({
      tone: 'ok',
      text: '已儲存本機家庭雲端同步設定（憑證僅存於本機，絕不寫入分享備份檔）。',
    });
  };

  const handleCopyText = async (
    text: string,
    onDone: () => void,
    okMsg: string,
    failMsg: string,
  ) => {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        if (unmountedRef.current) return;
        onDone();
        setNotice({ tone: 'ok', text: okMsg });
        return;
      }
    } catch {
      // Fallback notice below
    }
    setNotice({ tone: 'warn', text: failMsg });
  };

  const handleTogglePairQr = () => {
    if (!pairingUrl) {
      setNotice({
        tone: 'warn',
        text: '請先填妥上方的 Apps Script 網址與 32 碼安全密鑰，才能產生配對 QR 碼。',
      });
      return;
    }
    setShowPairQr((prev) => !prev);
  };

  const syncEnabled = Boolean(cloudSync.config?.enabled);

  return (
    <section
      data-testid="parent-cloud-sync-panel"
      className="qv-surface rounded-3xl p-4 sm:p-5 space-y-4 border-2 border-[#6EE7B7] bg-gradient-to-br from-[#F0FDF9] via-white to-[#EEF2FF]/40"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Cloud className="h-5 w-5 text-[#059669] shrink-0" />
            <h2 className="font-display text-base sm:text-lg font-extrabold text-[#1C1917]">
              家庭私有雲雙向同步（Google Drive ＋ 試算表 ＋ 每日日報）
            </h2>
            <span
              data-testid="cloud-sync-status-pill"
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${
                syncEnabled
                  ? 'border-[#6EE7B7] bg-[#ECFDF5] text-[#047857]'
                  : 'border-[#D6D3D1] bg-[#F5F5F4] text-[#57534E]'
              }`}
            >
              {syncEnabled
                ? `已啟用 · ${cloudSync.config?.deviceRole === 'parent-remote' ? '👀 家長遠端看板' : '👧 孩子主力裝置'}`
                : '尚未啟用（免費自託管）'}
            </span>
          </div>
          <p className="text-xs font-semibold text-[#57534E] leading-relaxed">
            進度 100% 存在你自己的 Google 雲端硬碟私人檔案（零第三方帳號、免費永久使用）。小孩做完關卡自動上傳，你在手機或其他電腦打開就看到最新進度，也能遠端排課／加單字／驗收 OneStudy+，還可設定每晚自動寄出今日學習日報！
          </p>
        </div>

        {syncEnabled && (
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              data-testid="cloud-sync-panel-sync-now-btn"
              disabled={cloudSync.status === 'syncing'}
              onClick={() => void cloudSync.syncNow('sync')}
              className="qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 border-[#4A3426] bg-[#059669] px-3.5 py-1.5 text-xs font-extrabold text-white disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${
                  cloudSync.status === 'syncing' ? 'animate-spin motion-reduce:animate-none' : ''
                }`}
              />
              <span>{cloudSync.status === 'syncing' ? '同步中…' : '立即同步'}</span>
            </button>
            {cloudSync.config?.sheetUrl && (
              <a
                href={cloudSync.config.sheetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="qv-btn inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[#A7F3D0] bg-white px-3 py-1.5 text-xs font-extrabold text-[#047857]"
              >
                <span>📊 每日試算表</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        )}
      </div>

      {/* Live Status Banner */}
      {notice && (
        <div
          role="status"
          data-testid="cloud-sync-panel-notice"
          className={`rounded-2xl border px-3.5 py-2.5 text-xs font-extrabold ${
            notice.tone === 'ok'
              ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]'
              : notice.tone === 'warn'
                ? 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]'
                : 'border-[#FECDD3] bg-[#FFF1F2] text-[#BE123C]'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Device Role & Name */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl border border-[#E5DFD3] bg-white p-3.5">
        <div className="space-y-1.5">
          <span className="block text-xs font-extrabold text-[#4A3426]">這台裝置的角色</span>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              data-testid="cloud-role-child-btn"
              aria-pressed={deviceRole === 'child-primary'}
              onClick={() => {
                setDeviceRole('child-primary');
                if (deviceName === '家長手機' || deviceName === '家長裝置') {
                  setDeviceName('小孩主力電腦');
                }
              }}
              className={`qv-btn min-h-[40px] rounded-xl border-2 px-2.5 py-1.5 text-xs font-extrabold transition-colors ${
                deviceRole === 'child-primary'
                  ? 'border-[#4A3426] bg-[#2563EB] text-white'
                  : 'border-[#E5DFD3] bg-[#FAF7F2] text-[#57534E]'
              }`}
            >
              👧 孩子主力裝置
            </button>
            <button
              type="button"
              data-testid="cloud-role-parent-btn"
              aria-pressed={deviceRole === 'parent-remote'}
              onClick={() => {
                setDeviceRole('parent-remote');
                setStartInParentViewDraft(true);
                if (deviceName === '小孩主力電腦') {
                  setDeviceName('家長手機');
                }
              }}
              className={`qv-btn min-h-[40px] rounded-xl border-2 px-2.5 py-1.5 text-xs font-extrabold transition-colors ${
                deviceRole === 'parent-remote'
                  ? 'border-[#4A3426] bg-[#4F46E5] text-white'
                  : 'border-[#E5DFD3] bg-[#FAF7F2] text-[#57534E]'
              }`}
            >
              👀 家長遠端看板
            </button>
          </div>
          <p className="text-[11px] font-semibold text-[#78716C]">
            {deviceRole === 'parent-remote'
              ? '打開自動拉取最新進度；遠端排課／加單字／驗收時安全推回，不誤覆寫小孩盲盒。'
              : '小孩完成關卡或回報看課後，背景自動防抖上傳並接收家長遠端排好的新課表。'}
          </p>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="cloud-device-name-input" className="block text-xs font-extrabold text-[#4A3426]">
            這台裝置名稱（同步紀錄顯示用）
          </label>
          <input
            id="cloud-device-name-input"
            data-testid="cloud-device-name-input"
            type="text"
            maxLength={24}
            value={deviceName}
            onChange={(e) => setDeviceName(e.target.value)}
            placeholder="例如：小孩書房電腦 / 媽媽 iPhone"
            className="w-full rounded-xl border border-[#D6C7B2] bg-[#FAF7F2] px-3 py-2 text-xs font-bold text-[#1C1917] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#059669]"
          />
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#4A3426] cursor-pointer">
              <input
                type="checkbox"
                checked={autoSyncDraft}
                onChange={(e) => setAutoSyncDraft(e.target.checked)}
                className="h-4 w-4 rounded accent-[#059669]"
              />
              <span>自動背景同步</span>
            </label>
            {deviceRole === 'parent-remote' && (
              <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#4A3426] cursor-pointer">
                <input
                  type="checkbox"
                  checked={startInParentViewDraft}
                  onChange={(e) => setStartInParentViewDraft(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#4F46E5]"
                />
                <span>開啟直接進家長檢視室</span>
              </label>
            )}
          </div>
        </div>
      </div>

      {/* Endpoint + Secret + Recipients + Options */}
      <div className="rounded-2xl border border-[#E5DFD3] bg-white p-3.5 space-y-3">
        <div>
          <label
            htmlFor="cloud-endpoint-url-input"
            className="block text-xs font-extrabold text-[#4A3426] mb-1"
          >
            Google Apps Script 網頁應用程式網址（部署後貼在這裡）
          </label>
          <input
            id="cloud-endpoint-url-input"
            data-testid="cloud-endpoint-url-input"
            type="url"
            value={endpointDraft}
            onChange={(e) => setEndpointDraft(e.target.value)}
            placeholder="https://script.google.com/macros/s/.../exec"
            className="w-full rounded-xl border border-[#D6C7B2] bg-[#FAF7F2] px-3 py-2 text-xs font-semibold text-[#1C1917] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#059669]"
          />
          <p className="mt-1 text-[11px] font-semibold text-[#78716C]">
            系統嚴格鎖定僅允許官方 <code className="font-mono">script.google.com</code> 端點；網址與密鑰獨立存放於本機（<code className="font-mono">questvault.cloudSync.v1</code>），絕不寫入雲端 JSON、匯出備份檔或緊急救援檔。
          </p>
        </div>

        <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5]/60 p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="cloud-secret-input"
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#065F46]"
            >
              <ShieldCheck className="h-4 w-4 text-[#059669]" />
              <span>家庭專屬 32 碼同步密鑰（預設遮罩保護，自動寫入下方 Apps Script）</span>
            </label>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                data-testid="cloud-toggle-secret-visibility-btn"
                aria-pressed={showSecret}
                aria-label={showSecret ? '隱藏同步密鑰' : '顯示同步密鑰'}
                onClick={() => setShowSecret((v) => !v)}
                className="qv-btn inline-flex items-center gap-1 rounded-lg border border-[#6EE7B7] bg-white hover:bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-extrabold text-[#047857]"
              >
                {showSecret ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                <span>{showSecret ? '隱藏密鑰' : '顯示密鑰'}</span>
              </button>
              <button
                type="button"
                data-testid="cloud-generate-secret-btn"
                onClick={() => {
                  setSecretDraft(generateCloudSyncSecret(32));
                  setGuideOpen(true);
                  setNotice({
                    tone: 'ok',
                    text: '已產生全新 32 碼同步密鑰並更新下方程式碼！記得同步貼到 Apps Script 部署新版本。',
                  });
                }}
                className="qv-btn inline-flex items-center gap-1 rounded-lg border border-[#6EE7B7] bg-white hover:bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-extrabold text-[#047857]"
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span>重產 32 碼密鑰</span>
              </button>
            </div>
          </div>
          <input
            id="cloud-secret-input"
            data-testid="cloud-secret-input"
            type={showSecret ? 'text' : 'password'}
            autoComplete="off"
            spellCheck={false}
            value={secretDraft}
            onChange={(e) => setSecretDraft(e.target.value)}
            className="w-full rounded-xl border border-[#6EE7B7] bg-white px-3 py-1.5 font-mono text-xs font-bold text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#059669]"
          />
        </div>

        {/* Script Add-ons: Daily Sheet + Nightly Email */}
        <div className="rounded-xl border border-[#E5DFD3] bg-[#FAF7F2] p-3 space-y-2.5">
          <div className="text-xs font-extrabold text-[#4A3426]">
            ⚙️ Apps Script 附加自動化功能（未勾選就不包含對應 API，維持最小 Google 權限）
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1C1917] cursor-pointer">
              <input
                type="checkbox"
                data-testid="cloud-opt-sheet-checkbox"
                checked={enableDailySheet}
                onChange={(e) => setEnableDailySheet(e.target.checked)}
                className="h-4 w-4 rounded accent-[#059669]"
              />
              <span>📊 自動更新「QuestVault 每日學習紀錄」Google 試算表</span>
            </label>
            <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1C1917] cursor-pointer">
              <input
                type="checkbox"
                data-testid="cloud-opt-email-checkbox"
                checked={enableDailyEmail}
                onChange={(e) => setEnableDailyEmail(e.target.checked)}
                className="h-4 w-4 rounded accent-[#4F46E5]"
              />
              <span>✉️ 啟用每晚自動日報 Email ＋ 每週報告一鍵直寄</span>
            </label>
          </div>

          {enableDailyEmail && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 border-t border-[#E5DFD3]">
              <div>
                <label
                  htmlFor="cloud-recipients-input"
                  className="block text-[11px] font-extrabold text-[#4A3426] mb-1"
                >
                  日報／週報收件白名單 Email（逗號分隔，鎖死於腳本中）
                </label>
                <input
                  id="cloud-recipients-input"
                  data-testid="cloud-recipients-input"
                  type="text"
                  value={recipientsDraft}
                  onChange={(e) => setRecipientsDraft(e.target.value)}
                  placeholder="mom@example.com, dad@example.com"
                  className="w-full rounded-xl border border-[#D6C7B2] bg-white px-3 py-1.5 text-xs font-semibold text-[#1C1917]"
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="cloud-digest-hour-select"
                    className="text-[11px] font-extrabold text-[#4A3426] whitespace-nowrap"
                  >
                    每晚自動寄信時段：
                  </label>
                  <select
                    id="cloud-digest-hour-select"
                    data-testid="cloud-digest-hour-select"
                    value={dailyDigestHour}
                    onChange={(e) => setDailyDigestHour(Number(e.target.value))}
                    className="rounded-lg border border-[#D6C7B2] bg-white px-2.5 py-1 text-xs font-bold text-[#1C1917]"
                  >
                    {DIGEST_HOUR_OPTIONS.map((h) => (
                      <option key={h} value={h}>
                        晚上 {h}:00–{h + 1}:00
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#57534E] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={notifyIfNoActivity}
                      onChange={(e) => setNotifyIfNoActivity(e.target.checked)}
                      className="h-3.5 w-3.5 rounded accent-[#4F46E5]"
                    />
                    <span>今日無紀錄也寄溫和提醒</span>
                  </label>
                  {onUpdateWeeklyReportEmailConfig && (
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#3730A3] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={alsoSyncWeeklyEmail}
                        onChange={(e) => setAlsoSyncWeeklyEmail(e.target.checked)}
                        className="h-3.5 w-3.5 rounded accent-[#4F46E5]"
                      />
                      <span>同步套用至每週報告直寄</span>
                    </label>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            data-testid="cloud-test-and-enable-btn"
            disabled={testing}
            onClick={() => void handleTestAndEnable()}
            className="qv-arcade-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#4A3426] bg-[#059669] px-4 py-2 font-display text-xs sm:text-sm font-extrabold text-white disabled:opacity-60"
            style={{ borderBottomColor: '#065F46' }}
          >
            <Cloud className="h-4 w-4" />
            <span>{testing ? '連線驗證中…' : '測試連線並啟用同步'}</span>
          </button>

          <button
            type="button"
            data-testid="cloud-save-only-btn"
            onClick={handleSaveLocalPreferencesOnly}
            className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#4A3426] bg-white px-3.5 py-2 text-xs font-extrabold text-[#1C1917]"
          >
            <span>儲存本機設定</span>
          </button>

          <button
            type="button"
            data-testid="cloud-guide-toggle-btn"
            onClick={() => setGuideOpen((v) => !v)}
            className="qv-btn inline-flex min-h-[44px] items-center gap-1 rounded-2xl border border-[#C7D2FE] bg-[#EEF2FF] px-3.5 py-2 text-xs font-extrabold text-[#3730A3]"
          >
            <span>{guideOpen ? '收合部署教學與程式碼' : '展開 3 分鐘部署教學與程式碼'}</span>
            {guideOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>

          {cloudSync.config && (
            <button
              type="button"
              data-testid="cloud-disable-clear-btn"
              onClick={() => {
                if (!confirmClear) {
                  setConfirmClear(true);
                  return;
                }
                cloudSync.disableSync(true);
                setEndpointDraft('');
                setConfirmClear(false);
                setShowPairQr(false);
                setNotice({
                  tone: 'ok',
                  text: '已停用並清除本機雲端同步憑證（本機學習進度完整保留）。',
                });
              }}
              className="qv-btn ml-auto inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[#FECDD3] bg-[#FFF1F2] px-3 py-1.5 text-xs font-extrabold text-[#BE123C]"
            >
              {confirmClear ? <Trash2 className="h-3.5 w-3.5" /> : <CloudOff className="h-3.5 w-3.5" />}
              <span>{confirmClear ? '再點一次確認清除' : '停用並清除'}</span>
            </button>
          )}
        </div>

        {/* Collapsible 3-Minute Setup Guide & Hardened Script Drawer (iPad landscape scroll-safe) */}
        {guideOpen && (
          <div
            data-testid="cloud-sync-gas-guide"
            className="rounded-2xl border border-[#C7D2FE] bg-[#EEF2FF]/70 p-3.5 space-y-2.5 max-h-[58vh] overflow-y-auto text-xs text-[#334155]"
          >
            <ol className="list-decimal list-inside space-y-1 font-semibold">
              <li>
                先確認上方密鑰與收件人 Email，點右側「複製整合版 Apps Script」。
              </li>
              <li>
                前往 <span className="font-mono font-bold text-[#3730A3]">script.google.com</span> 建立新專案（命名為「QuestVault 家庭雲端」），貼上程式碼並存檔。
              </li>
              <li>
                點右上角「部署」→「新增部署作業」→ 類型選「網頁應用程式」、執行身分選「<strong>我</strong>」、誰可以存取選「<strong>任何人</strong>」→ 授權後複製 <span className="font-mono font-bold">https://script.google.com/macros/s/.../exec</span> 貼到上方並按「測試連線並啟用同步」。
              </li>
              {enableDailyEmail && (
                <li>
                  <strong>（選配）啟用每晚自動日報信</strong>：在 Apps Script 上方工具列的函式下拉選單選擇{' '}
                  <code className="rounded bg-white px-1.5 py-0.5 font-mono font-bold text-[#3730A3]">
                    setupDailyEmailTrigger
                  </code>{' '}
                  按「執行」一次，以後每晚晚上 {dailyDigestHour}:00 左右就會自動寄信！想立刻試寄可執行{' '}
                  <code className="rounded bg-white px-1.5 py-0.5 font-mono font-bold text-[#047857]">
                    testDailyDigestNow
                  </code>
                  。
                </li>
              )}
            </ol>

            <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-2.5 text-[11px] leading-relaxed text-[#78350F]">
              <strong>🔒 關於 Google「未驗證應用程式」提示：</strong>
              這支腳本建在<strong>您本人 Google 帳號</strong>下且不會上架公開商店，因此 Google 會一律顯示標準確認畫面。點左下角「<strong>進階 (Advanced) → 前往專案</strong>」授權給自己的腳本即可；資料僅存在您私人雲端硬碟的 <code className="font-mono">QuestVault Family Sync</code> 資料夾。
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-[11px] font-extrabold text-[#312E81]">
                家庭私有雲整合版 Apps Script（Drive 同步＋N-1 備份{enableDailySheet ? '＋每日試算表' : ''}{enableDailyEmail ? '＋每晚日報＆週報' : ''}）
              </span>
              <button
                type="button"
                data-testid="cloud-copy-script-btn"
                onClick={() =>
                  void handleCopyText(
                    scriptCode,
                    () => {
                      setCopiedScript(true);
                      scheduleTimeout(() => setCopiedScript(false), 2500);
                    },
                    '✅ 已複製整合版安全 Apps Script 程式碼！請貼到 script.google.com 部署。',
                    '瀏覽器限制自動複製，請點選下方程式碼框手動全選複製。',
                  )
                }
                className="qv-btn inline-flex items-center gap-1 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] px-3 py-1.5 text-[11px] font-extrabold text-white"
              >
                {copiedScript ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedScript ? '已複製程式碼' : '複製整合版 Apps Script'}</span>
              </button>
            </div>

            <pre
              data-testid="cloud-sync-gas-code"
              className="rounded-xl bg-[#0F172A] text-[#F1F5F9] p-3 text-[11px] leading-relaxed overflow-x-auto select-all"
            >
              <code>{scriptCode}</code>
            </pre>
          </div>
        )}
      </div>

      {/* Pair Second Device (Parent Phone / Another Computer) */}
      {pairingUrl && (
        <div
          data-testid="cloud-sync-pairing-card"
          className="rounded-2xl border-2 border-[#C7D2FE] bg-[#F8FAFF] p-3.5 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Smartphone className="h-4 w-4 text-[#4F46E5] shrink-0" />
              <h3 className="font-display text-sm sm:text-base font-extrabold text-[#1E1B4B]">
                1 秒綁定家長手機／另一台電腦（免重貼網址與密鑰）
              </h3>
            </div>
            <span className="rounded-full border border-[#A5B4FC] bg-white px-2.5 py-0.5 text-[10px] font-extrabold text-[#4338CA]">
              憑證放 #hash，不經伺服器
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="cloud-pair-target-name"
                className="block text-[11px] font-extrabold text-[#3730A3] mb-1"
              >
                新裝置名稱
              </label>
              <input
                id="cloud-pair-target-name"
                data-testid="cloud-pair-target-name"
                type="text"
                maxLength={24}
                value={pairTargetName}
                onChange={(e) => setPairTargetName(e.target.value)}
                placeholder="例如：媽媽手機 / 爸爸公司電腦"
                className="w-full rounded-xl border border-[#C7D2FE] bg-white px-3 py-1.5 text-xs font-bold text-[#1C1917]"
              />
            </div>
            <div>
              <span className="block text-[11px] font-extrabold text-[#3730A3] mb-1">
                新裝置角色
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setPairTargetRole('parent-remote')}
                  className={`qv-btn min-h-[36px] rounded-xl border px-2 text-xs font-extrabold ${
                    pairTargetRole === 'parent-remote'
                      ? 'border-[#4F46E5] bg-[#4F46E5] text-white'
                      : 'border-[#C7D2FE] bg-white text-[#4338CA]'
                  }`}
                >
                  👀 家長遠端看板
                </button>
                <button
                  type="button"
                  onClick={() => setPairTargetRole('child-primary')}
                  className={`qv-btn min-h-[36px] rounded-xl border px-2 text-xs font-extrabold ${
                    pairTargetRole === 'child-primary'
                      ? 'border-[#2563EB] bg-[#2563EB] text-white'
                      : 'border-[#C7D2FE] bg-white text-[#1D4ED8]'
                  }`}
                >
                  👧 孩子練習裝置
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="cloud-toggle-pair-qr-btn"
              onClick={handleTogglePairQr}
              className="qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 border-[#4A3426] bg-[#4F46E5] px-3.5 py-1.5 text-xs font-extrabold text-white"
            >
              <QrCode className="h-4 w-4" />
              <span>{showPairQr ? '收合配對 QR 碼' : '顯示手機掃描 QR 碼'}</span>
            </button>

            <button
              type="button"
              data-testid="cloud-copy-pair-url-btn"
              onClick={() =>
                void handleCopyText(
                  pairingUrl,
                  () => {
                    setCopiedPairUrl(true);
                    scheduleTimeout(() => setCopiedPairUrl(false), 2500);
                  },
                  '✅ 已複製私密配對連結！請只傳給家人自己點開，請勿公開分享。',
                  '無法自動複製配對連結，請改用 QR 碼掃描。',
                )
              }
              className="qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#A5B4FC] bg-white px-3 py-1.5 text-xs font-extrabold text-[#3730A3]"
            >
              {copiedPairUrl ? <Check className="h-3.5 w-3.5 text-[#059669]" /> : <Link2 className="h-3.5 w-3.5" />}
              <span>{copiedPairUrl ? '已複製配對連結' : '複製私密配對連結'}</span>
            </button>

            <button
              type="button"
              data-testid="cloud-copy-bookmark-btn"
              onClick={() =>
                void handleCopyText(
                  parentBookmarkUrl,
                  () => {
                    setCopiedBookmark(true);
                    scheduleTimeout(() => setCopiedBookmark(false), 2500);
                  },
                  '✅ 已複製「家長快速入口書籤網址（?view=parent）」，可存到手機桌面！',
                  '無法自動複製書籤網址。',
                )
              }
              className="qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#D6C7B2] bg-white px-3 py-1.5 text-xs font-extrabold text-[#4A3426]"
            >
              {copiedBookmark ? <Check className="h-3.5 w-3.5 text-[#059669]" /> : <Bookmark className="h-3.5 w-3.5" />}
              <span>{copiedBookmark ? '已複製家長書籤' : '複製家長快速入口網址'}</span>
            </button>
          </div>

          {showPairQr && (
            <div
              data-testid="cloud-pair-qr-box"
              className="rounded-2xl border border-[#C7D2FE] bg-white p-4 text-center space-y-2"
            >
              {pairQrSvg ? (
                <>
                  <div className="mx-auto inline-block rounded-2xl border-2 border-[#4A3426] bg-white p-2.5 shadow-xs">
                    <svg
                      role="img"
                      aria-label={`QuestVault 家庭雲端配對 QR 碼（Version ${pairQrSvg.version}）`}
                      viewBox={`0 0 ${pairQrSvg.viewBoxSize} ${pairQrSvg.viewBoxSize}`}
                      className="h-48 w-48 sm:h-56 sm:w-56"
                      shapeRendering="crispEdges"
                    >
                      <rect
                        width={pairQrSvg.viewBoxSize}
                        height={pairQrSvg.viewBoxSize}
                        fill="#FFFFFF"
                      />
                      <path d={pairQrSvg.pathData} fill="#4A3426" />
                    </svg>
                  </div>
                  <p className="text-[11px] font-bold text-[#57534E]">
                    📷 用家長手機相機掃描打開，點「確認綁定並立即拉取進度」就完成！（連結含家庭同步密鑰，請勿分享給外人）
                  </p>
                </>
              ) : (
                <p className="text-xs font-bold text-[#57534E]">正在產生離線配對 QR 碼…</p>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
