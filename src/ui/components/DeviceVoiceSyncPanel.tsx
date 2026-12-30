import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  GitMerge,
  QrCode,
  Share,
  Share2,
  Smartphone,
  Sparkles,
  Upload,
  Volume2,
} from 'lucide-react';
import { audioService } from '../../core/audio';
import { exportPlayerStateJson } from '../../core/repository';
import { mergePlayerStates } from '../../core/stateMerge';
import { decodeSyncCode, encodeSyncCode } from '../../core/syncCode';
import type { PlayerState, SpeechRateMode } from '../../core/types';
import { useSafeTimers } from '../hooks/useSafeTimers';

interface DeviceVoiceSyncPanelProps {
  player: PlayerState;
  onImportState?: (nextState: PlayerState) => void;
  onRecordBackup?: () => void;
  onChangeSpeechRateMode?: (mode: SpeechRateMode) => void;
  compact?: boolean;
}

export const DeviceVoiceSyncPanel: React.FC<DeviceVoiceSyncPanelProps> = ({
  player,
  onImportState,
  onRecordBackup,
  onChangeSpeechRateMode,
  compact = false,
}) => {
  const { scheduleTimeout } = useSafeTimers({ stopSpeechOnUnmount: false });
  const pasteInputId = useId();
  const rateMode: SpeechRateMode = player.speechRateMode === 'slow' ? 'slow' : 'normal';
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [showQrPanel, setShowQrPanel] = useState(false);
  const [qrSvgData, setQrSvgData] = useState<{
    code: string;
    viewBoxSize: number;
    pathData: string;
    version: number;
    tooLarge?: boolean;
  } | null>(null);
  const [showRestoreBox, setShowRestoreBox] = useState(false);
  const [pasteInput, setPasteInput] = useState('');
  const [pendingRestore, setPendingRestore] = useState<PlayerState | null>(null);
  const [syncNotice, setSyncNotice] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const busyRef = useRef(false);
  const mountedRef = useRef(true);
  const qrSeqRef = useRef(0);
  const [offlineStatus, setOfflineStatus] = useState<'ready' | 'warming' | 'standalone'>('standalone');
  const [cachedAssetCount, setCachedAssetCount] = useState<number>(0);

  const pendingMergePreview = useMemo(
    () => (pendingRestore ? mergePlayerStates(player, pendingRestore) : null),
    [player, pendingRestore],
  );

  useEffect(() => {
    mountedRef.current = true;
    const probeOfflineCache = async () => {
      try {
        if (
          typeof navigator === 'undefined' ||
          !('serviceWorker' in navigator) ||
          typeof window === 'undefined' ||
          !('caches' in window)
        ) {
          return;
        }
        const reg = await navigator.serviceWorker.getRegistration();
        if (!mountedRef.current) return;
        if (!reg) {
          setOfflineStatus('standalone');
          return;
        }
        const names = await window.caches.keys();
        const qvCacheNames = names.filter((n) => n.startsWith('questvault-pwa-'));
        if (qvCacheNames.length === 0) {
          if (mountedRef.current) setOfflineStatus('warming');
          return;
        }
        const qvCacheName = qvCacheNames[qvCacheNames.length - 1];
        const cache = await window.caches.open(qvCacheName);
        const keys = await cache.keys();
        if (!mountedRef.current) return;
        const appBundleCount = keys.filter((req) => {
          try {
            return new URL(req.url).pathname.includes('/assets/');
          } catch {
            return false;
          }
        }).length;
        setCachedAssetCount(keys.length);
        // Only advertise offline readiness when actual JS/CSS app chunks are cached (not just shell icons)
        setOfflineStatus(reg.active && appBundleCount >= 10 ? 'ready' : 'warming');
      } catch {
        // Strict sandbox / blocked caches API: stay safely in standalone fallback
        if (mountedRef.current) setOfflineStatus('standalone');
      }
    };
    void probeOfflineCache();
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const refreshQrForCode = async (code: string) => {
    const seq = ++qrSeqRef.current;
    try {
      const { buildQrSvgPath, encodeQrMatrix } = await import('../../core/qrEncoder');
      if (!mountedRef.current || qrSeqRef.current !== seq) return;
      const matrix = encodeQrMatrix(code);
      if (!matrix) {
        setQrSvgData({ code, viewBoxSize: 0, pathData: '', version: 0, tooLarge: true });
        return;
      }
      const { viewBoxSize, pathData } = buildQrSvgPath(matrix, 4);
      setQrSvgData({ code, viewBoxSize, pathData, version: matrix.version });
    } catch {
      if (mountedRef.current && qrSeqRef.current === seq) {
        setQrSvgData({ code, viewBoxSize: 0, pathData: '', version: 0, tooLarge: true });
      }
    }
  };

  const handleGenerateCode = async (compactMode = false) => {
    if (busyRef.current) return;
    busyRef.current = true;
    qrSeqRef.current += 1;
    setSyncNotice(null);
    setCopiedCode(false);
    setQrSvgData(null);
    setShowQrPanel(false);
    try {
      const nowIso = new Date().toISOString();
      const code = await encodeSyncCode(
        { ...player, lastBackupAt: nowIso },
        { compact: compactMode },
      );
      if (!mountedRef.current) return;
      setGeneratedCode(code);
      onRecordBackup?.();
      let clipboardOk = false;
      try {
        if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(code);
          clipboardOk = true;
        }
      } catch {
        clipboardOk = false;
      }
      if (!mountedRef.current) return;
      setCopiedCode(clipboardOk);
      const lineLimitHint =
        code.length > 9500
          ? '（提醒：此進度已超過 9,500 字元，LINE 單則訊息可能截斷，建議點「精簡短碼」或改用「一鍵分享備份檔」透過 AirDrop 傳送。）'
          : compactMode
            ? '（精簡短碼模式：100% 保留全部盲盒、過關紀錄與詞彙進度，僅精簡較早期的歷史明細。）'
            : '';
      setSyncNotice({
        tone: 'ok',
        text: clipboardOk
          ? `✅ 已產生並複製跨裝置同步短碼（${code.length} 字元）！可貼到備忘錄、AirDrop 或另一台裝置智慧合併。${lineLimitHint}`
          : `✅ 已產生跨裝置同步短碼（${code.length} 字元）！請直接選取下方文字框複製。${lineLimitHint}`,
      });
    } catch (err) {
      if (!mountedRef.current) return;
      const tooLarge = err instanceof Error && err.message === 'SYNC_CODE_TOO_LARGE';
      setSyncNotice({
        tone: 'err',
        text: tooLarge
          ? '目前學習紀錄較豐富，同步短碼超過安全長度上限；請改用「精簡短碼」或「一鍵分享備份檔」跨裝置傳送（100% 完整保留）。'
          : '產生同步短碼時發生異常，請改用 JSON 備份檔匯出。',
      });
    } finally {
      busyRef.current = false;
    }
  };

  const handleToggleQr = async () => {
    if (!generatedCode) return;
    if (showQrPanel) {
      setShowQrPanel(false);
      return;
    }
    setShowQrPanel(true);
    if (!qrSvgData || qrSvgData.code !== generatedCode) {
      await refreshQrForCode(generatedCode);
    }
  };

  const handleShareBackupFile = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setSyncNotice(null);
    try {
      const nowIso = new Date().toISOString();
      const json = exportPlayerStateJson({ ...player, lastBackupAt: nowIso });
      const safeName =
        player.displayName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') ||
        'player';
      const fileName = `questvault-backup-${safeName}.json`;
      const blob = new Blob([json], { type: 'application/json' });

      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof File !== 'undefined'
      ) {
        const file = new File([blob], fileName, { type: 'application/json' });
        const canShareFiles =
          typeof navigator.canShare === 'function' ? navigator.canShare({ files: [file] }) : false;
        if (canShareFiles) {
          await navigator.share({
            title: `QuestVault 進度備份（${player.displayName}）`,
            text: '可在另一台裝置的家長檢視室選擇「智慧合併雙邊進度」。',
            files: [file],
          });
          if (!mountedRef.current) return;
          onRecordBackup?.();
          setSyncNotice({
            tone: 'ok',
            text: '✅ 已透過系統分享傳送 JSON 備份檔（已自動隱藏家長 PIN 與私有 Webhook）！',
          });
          return;
        }
      }

      // Graceful fallback on browsers without Web Share file support: download JSON file directly
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.click();
      scheduleTimeout(() => URL.revokeObjectURL(url), 1000);
      if (!mountedRef.current) return;
      onRecordBackup?.();
      setSyncNotice({
        tone: 'ok',
        text: '✅ 此瀏覽器不支援直接 AirDrop，已改為下載 JSON 備份檔，可傳給另一台裝置「智慧合併」！',
      });
    } catch (err) {
      if (!mountedRef.current) return;
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
      setSyncNotice({
        tone: 'err',
        text: '分享備份檔未完成，請改用「產生／複製同步短碼」。',
      });
    } finally {
      busyRef.current = false;
    }
  };

  const handleRestoreFromCode = async () => {
    if (busyRef.current || !onImportState) return;
    busyRef.current = true;
    setSyncNotice(null);
    setPendingRestore(null);
    try {
      const res = await decodeSyncCode(pasteInput);
      if (!mountedRef.current) return;
      if (!res.ok) {
        setSyncNotice({ tone: 'err', text: res.error });
        return;
      }
      setPendingRestore(res.state);
    } catch {
      if (!mountedRef.current) return;
      setSyncNotice({
        tone: 'err',
        text: '還原同步短碼時發生異常，請確認短碼完整或改用 JSON 備份檔還原。',
      });
    } finally {
      busyRef.current = false;
    }
  };

  const handleConfirmPendingMerge = () => {
    if (!pendingMergePreview || !onImportState) return;
    const { merged, summary } = pendingMergePreview;
    onImportState(merged);
    setPendingRestore(null);
    qrSeqRef.current += 1;
    setGeneratedCode(null);
    setCopiedCode(false);
    setShowQrPanel(false);
    setQrSvgData(null);
    setPasteInput('');
    setShowRestoreBox(false);
    const highlights = [
      summary.newCollectiblesCount > 0 ? `盲盒 +${summary.newCollectiblesCount} 隻` : null,
      summary.newCompletedQuestsCount > 0 ? `過關 +${summary.newCompletedQuestsCount} 關` : null,
      summary.mergedExternalLessonsCount > 0
        ? `OneStudy+ +${summary.mergedExternalLessonsCount} 堂`
        : null,
      summary.mergedSchedulesCount > 0 ? `課表更新 ${summary.mergedSchedulesCount} 週` : null,
    ].filter(Boolean);
    setSyncNotice({
      tone: 'ok',
      text: `🎉 智慧雙向合併完成！保留雙方最新進度（${highlights.length > 0 ? highlights.join('、') : '雙邊進度已對齊'}，代幣 ${summary.tokensAfter}，本機家長 PIN 碼已保留）。`,
    });
  };

  const handleConfirmPendingRestore = () => {
    if (!pendingRestore || !onImportState) return;
    const incoming = pendingRestore;
    onImportState(incoming);
    setPendingRestore(null);
    qrSeqRef.current += 1;
    setGeneratedCode(null);
    setCopiedCode(false);
    setShowQrPanel(false);
    setQrSvgData(null);
    setPasteInput('');
    setShowRestoreBox(false);
    setSyncNotice({
      tone: 'ok',
      text: `🎉 同步覆蓋還原成功！已載入「${incoming.displayName}」的進度（${incoming.tokens} Tokens，本機家長 PIN 碼已自動保留）。`,
    });
  };

  const handleRateChange = (nextMode: SpeechRateMode) => {
    audioService.setSpeechRateMode(nextMode);
    onChangeSpeechRateMode?.(nextMode);
    audioService.playToken();
  };

  return (
    <div className="space-y-4">
      {/* 1. iPad / Safari Natural Voice & Speech Rate Card */}
      <section className="qv-surface rounded-3xl p-4 sm:p-5 space-y-3 border-2 border-[#BFDBFE] bg-[#F8FBFF]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Volume2 className="h-5 w-5 text-[#2563EB]" />
            <h3 className="font-display text-base sm:text-lg font-extrabold text-[#1C1917]">
              🔊 語音朗讀與語速（iPad / Safari 最佳化）
            </h3>
          </div>
          <span className="rounded-full bg-[#EFF6FF] border border-[#93C5FD] px-2.5 py-0.5 text-[11px] font-extrabold text-[#1D4ED8]">
            優先台灣國語 Meijia · 美式 Samantha
          </span>
        </div>

        <p className="text-xs font-semibold text-[#57534E]">
          自動挑選裝置內最自然的繁體中文（台灣）與美式英文語音；若聽音辨字或生字朗讀太快，可切換「慢速練習 0.82×」。
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 rounded-2xl border border-[#CBD5E1] bg-white p-1">
            <button
              type="button"
              onClick={() => handleRateChange('normal')}
              aria-pressed={rateMode === 'normal'}
              className={`qv-btn min-h-[38px] rounded-xl px-3 py-1 text-xs font-extrabold transition-colors ${
                rateMode === 'normal'
                  ? 'bg-[#2563EB] text-white'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              標準語速 1.0×
            </button>
            <button
              type="button"
              onClick={() => handleRateChange('slow')}
              aria-pressed={rateMode === 'slow'}
              className={`qv-btn min-h-[38px] rounded-xl px-3 py-1 text-xs font-extrabold transition-colors ${
                rateMode === 'slow'
                  ? 'bg-[#059669] text-white'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              慢速練習 0.82×
            </button>
          </div>

          <button
            type="button"
            onClick={() => audioService.speak('Adventure awaits in QuestVault!', 'en-US')}
            className="qv-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border-2 border-[#1C1917] bg-white px-3 py-1.5 text-xs font-extrabold text-[#1C1917]"
          >
            <Volume2 className="h-3.5 w-3.5 text-[#2563EB]" />
            <span>試聽英文</span>
          </button>

          <button
            type="button"
            onClick={() =>
              audioService.speak('歡迎來到 QuestVault，一起開盲盒學中文吧！', 'zh-TW')
            }
            className="qv-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border-2 border-[#1C1917] bg-white px-3 py-1.5 text-xs font-extrabold text-[#1C1917]"
          >
            <Volume2 className="h-3.5 w-3.5 text-[#DB2777]" />
            <span>試聽台灣國語</span>
          </button>
        </div>
      </section>

      {/* 2. Serverless Portable Sync Code (QV1Z / QV1R) */}
      <section className="qv-surface rounded-3xl p-4 sm:p-5 space-y-3 border-2 border-[#C7D2FE] bg-[#F8FAFF]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#4F46E5]" />
            <h3 className="font-display text-base sm:text-lg font-extrabold text-[#1C1917]">
              📱 免伺服器跨裝置同步短碼（QV1）
            </h3>
          </div>
          <span className="rounded-full bg-[#EEF2FF] border border-[#A5B4FC] px-2.5 py-0.5 text-[11px] font-extrabold text-[#4338CA]">
            零帳號 · 自動防錯驗證
          </span>
        </div>

        <p className="text-xs font-semibold text-[#57534E]">
          家長手機排完課、孩子同時在 iPad 闖關？用「一鍵分享備份檔」或「同步短碼」傳到另一台裝置後，選「✨ 智慧合併」即可無損保留雙方進度（自動排除家長 PIN 碼與私有 Webhook，安全不外洩）。
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleGenerateCode(false)}
            className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#4A3426] bg-[#4F46E5] px-4 py-2 text-xs sm:text-sm font-extrabold text-white"
          >
            {copiedCode ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            <span>{copiedCode ? '已複製同步短碼！' : '產生／複製同步短碼'}</span>
          </button>

          <button
            type="button"
            data-testid="sync-share-file-btn"
            onClick={() => void handleShareBackupFile()}
            className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#4A3426] bg-[#F59E0B] px-3.5 py-2 text-xs sm:text-sm font-extrabold text-[#1C1917]"
          >
            <Share2 className="h-4 w-4" />
            <span>一鍵分享備份檔</span>
          </button>

          {(player.runHistory.length > 40 || player.writingLog.length > 30) && (
            <button
              type="button"
              onClick={() => void handleGenerateCode(true)}
              className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#6366F1] bg-[#EEF2FF] px-3.5 py-2 text-xs font-extrabold text-[#4338CA]"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>LINE 精簡短碼</span>
            </button>
          )}

          {onImportState && (
            <button
              type="button"
              onClick={() => {
                setShowRestoreBox((v) => !v);
                setPendingRestore(null);
                setSyncNotice(null);
              }}
              className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#4A3426] bg-white px-4 py-2 text-xs sm:text-sm font-extrabold text-[#1C1917]"
            >
              <Upload className="h-4 w-4 text-[#059669]" />
              <span>{showRestoreBox ? '收合貼上區' : '貼上同步短碼合併／還原'}</span>
            </button>
          )}
        </div>

        {generatedCode && (
          <div className="space-y-2 rounded-2xl border border-[#C7D2FE] bg-white p-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-extrabold text-[#4338CA]">
              <span>同步短碼（點一下全選複製 · 共 {generatedCode.length} 字元）</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-testid="sync-toggle-qr-btn"
                  onClick={() => void handleToggleQr()}
                  className="qv-btn inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-[#A5B4FC] bg-[#EEF2FF] px-2.5 py-1 text-[11px] font-extrabold text-[#4338CA]"
                >
                  <QrCode className="h-3.5 w-3.5" />
                  <span>{showQrPanel ? '收合 QR 碼' : '顯示離線 QR 碼'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    qrSeqRef.current += 1;
                    setGeneratedCode(null);
                    setShowQrPanel(false);
                    setQrSvgData(null);
                  }}
                  className="text-[#57534E] hover:text-[#1C1917]"
                >
                  隱藏
                </button>
              </div>
            </div>
            <textarea
              readOnly
              aria-label="Generated QuestVault sync code"
              value={generatedCode}
              rows={compact ? 2 : 3}
              onFocus={(e) => e.currentTarget.select()}
              className="w-full rounded-xl border border-[#E5DFD3] bg-[#FAF7F2] p-2.5 font-mono text-[11px] text-[#1C1917] break-all"
            />
            {showQrPanel && (
              <div
                data-testid="sync-qr-panel"
                className="rounded-2xl border border-[#E5DFD3] bg-[#FFFDF9] p-3.5 text-center space-y-2"
              >
                {qrSvgData && !qrSvgData.tooLarge && qrSvgData.pathData ? (
                  <>
                    <div className="mx-auto inline-block rounded-2xl border-2 border-[#4A3426] bg-white p-2.5 shadow-xs">
                      <svg
                        role="img"
                        aria-label={`QuestVault 離線同步 QR 碼（Version ${qrSvgData.version}）`}
                        viewBox={`0 0 ${qrSvgData.viewBoxSize} ${qrSvgData.viewBoxSize}`}
                        className="h-52 w-52 sm:h-60 sm:w-60"
                        shapeRendering="crispEdges"
                      >
                        <rect
                          width={qrSvgData.viewBoxSize}
                          height={qrSvgData.viewBoxSize}
                          fill="#FFFFFF"
                        />
                        <path d={qrSvgData.pathData} fill="#1C1917" />
                      </svg>
                    </div>
                    <p className="text-[11px] font-bold text-[#57534E]">
                      📷 用另一台手機／iPad 相機掃描複製文字（純離線 QR v{qrSvgData.version}），再貼到家長檢視室點「✨ 智慧合併」。
                    </p>
                  </>
                ) : qrSvgData?.tooLarge ? (
                  <p className="text-xs font-bold text-[#92400E]">
                    ⚠️ 此進度短碼共 {generatedCode.length} 字元，已超過相機舒適掃描的 QR 密度上限（1,273 位元組）；請直接點上方「一鍵分享備份檔（AirDrop）」或使用「LINE 精簡短碼」！
                  </p>
                ) : (
                  <p className="text-xs font-bold text-[#57534E]">正在產生離線 QR 碼…</p>
                )}
              </div>
            )}
          </div>
        )}

        {showRestoreBox && onImportState && (
          <div className="space-y-2 rounded-2xl border-2 border-[#A7F3D0] bg-[#ECFDF5] p-3">
            <label
              htmlFor={pasteInputId}
              className="block text-xs font-extrabold text-[#065F46]"
            >
              貼上從另一台裝置複製的同步短碼（QV1Z:... 或 QV1R:...）：
            </label>
            <textarea
              id={pasteInputId}
              aria-label="Paste QuestVault sync code"
              value={pasteInput}
              onChange={(e) => {
                setPasteInput(e.target.value);
                setPendingRestore(null);
              }}
              placeholder="在此貼上 QV1Z:... 或 QV1R:... 同步短碼"
              rows={3}
              className="w-full rounded-xl border border-[#6EE7B7] bg-white p-2.5 font-mono text-base text-[#1C1917]"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleRestoreFromCode()}
                className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-[#4A3426] bg-[#059669] px-4 py-1.5 text-xs font-extrabold text-white"
              >
                <Download className="h-3.5 w-3.5" />
                <span>立即驗證並預覽差異</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPasteInput('');
                  setPendingRestore(null);
                  setShowRestoreBox(false);
                }}
                className="qv-btn min-h-[44px] rounded-xl border border-[#D1D5DB] bg-white px-3 py-1.5 text-xs font-bold text-[#57534E]"
              >
                取消
              </button>
            </div>

            {pendingRestore && pendingMergePreview && (
              <div
                data-testid="sync-restore-confirm-box"
                className="mt-2 rounded-2xl border-2 border-[#D97706] bg-[#FFFBEB] p-3.5 space-y-3"
              >
                <p className="text-xs font-extrabold text-[#92400E]">
                  ✨ 建議選擇「智慧合併雙邊進度」：同時保留兩台裝置的新盲盒、過關紀錄、OneStudy+ 與最新課表，並自動保留本機家長 PIN 與自動還原快照。
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-bold">
                  <div className="rounded-xl border border-[#FDE68A] bg-white p-2.5 text-[#57534E]">
                    <div className="text-[#92400E]">目前本機</div>
                    <div>
                      {player.displayName} · {player.tokens} Tokens · 盲盒{' '}
                      {Object.keys(player.vault).length} 隻
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#6EE7B7] bg-[#ECFDF5] p-2.5 text-[#065F46]">
                    <div className="text-[#047857]">即將匯入的同步進度</div>
                    <div>
                      {pendingRestore.displayName} · {pendingRestore.tokens} Tokens · 盲盒{' '}
                      {Object.keys(pendingRestore.vault).length} 隻
                    </div>
                  </div>
                </div>
                <div
                  data-testid="sync-merge-summary-badges"
                  className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#A7F3D0] bg-white px-3 py-2 text-[11px] font-extrabold text-[#065F46]"
                >
                  <span>智慧合併預覽：</span>
                  <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 tabular-nums">
                    盲盒 +{pendingMergePreview.summary.newCollectiblesCount}
                  </span>
                  {pendingMergePreview.summary.newShinyCount > 0 && (
                    <span className="rounded-full bg-[#FEF3C7] text-[#92400E] px-2 py-0.5 tabular-nums">
                      閃卡 +{pendingMergePreview.summary.newShinyCount}
                    </span>
                  )}
                  <span className="rounded-full bg-[#EFF6FF] text-[#1D4ED8] px-2 py-0.5 tabular-nums">
                    過關 +{pendingMergePreview.summary.newCompletedQuestsCount}
                  </span>
                  {pendingMergePreview.summary.mergedExternalLessonsCount > 0 && (
                    <span className="rounded-full bg-[#FDF2F8] text-[#BE185D] px-2 py-0.5 tabular-nums">
                      OneStudy+ +{pendingMergePreview.summary.mergedExternalLessonsCount} 堂
                    </span>
                  )}
                  {pendingMergePreview.summary.mergedSchedulesCount > 0 && (
                    <span className="rounded-full bg-[#EEF2FF] text-[#4338CA] px-2 py-0.5 tabular-nums">
                      課表 {pendingMergePreview.summary.mergedSchedulesCount} 週
                    </span>
                  )}
                  {pendingMergePreview.summary.mergedCustomSetsCount > 0 && (
                    <span className="rounded-full bg-[#F5F3FF] text-[#6D28D9] px-2 py-0.5 tabular-nums">
                      自訂題庫 +{pendingMergePreview.summary.mergedCustomSetsCount}
                    </span>
                  )}
                  <span className="rounded-full bg-[#FFFBEB] text-[#92400E] px-2 py-0.5 tabular-nums">
                    代幣 → {pendingMergePreview.summary.tokensAfter}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-testid="sync-merge-confirm-btn"
                    onClick={handleConfirmPendingMerge}
                    className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-[#4A3426] bg-[#059669] px-4 py-1.5 text-xs font-extrabold text-white"
                  >
                    <GitMerge className="h-3.5 w-3.5" />
                    <span>✨ 智慧合併雙邊進度（推薦）</span>
                  </button>
                  <button
                    type="button"
                    data-testid="sync-restore-confirm-btn"
                    onClick={handleConfirmPendingRestore}
                    className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-[#D97706] bg-white px-3.5 py-1.5 text-xs font-extrabold text-[#92400E]"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>完整覆蓋還原</span>
                  </button>
                  <button
                    type="button"
                    data-testid="sync-restore-cancel-btn"
                    onClick={() => setPendingRestore(null)}
                    className="qv-btn min-h-[44px] rounded-xl border border-[#D1D5DB] bg-white px-3 py-1.5 text-xs font-bold text-[#57534E]"
                  >
                    取消不還原
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {syncNotice && (
          <div
            className={`rounded-2xl px-3.5 py-2.5 text-xs font-extrabold ${
              syncNotice.tone === 'ok'
                ? 'border border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]'
                : 'border border-[#FECDD3] bg-[#FFF1F2] text-[#BE123C]'
            }`}
          >
            {syncNotice.text}
          </div>
        )}
      </section>

      {/* 3. iPad Add-to-Home-Screen 3-Step Offline PWA Guide */}
      <section className="qv-surface rounded-3xl p-4 sm:p-5 space-y-3 border-2 border-[#FDE68A] bg-[#FFFDF7]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Smartphone className="h-5 w-5 text-[#D97706]" />
            <h3 className="font-display text-base sm:text-lg font-extrabold text-[#1C1917]">
              📲 iPad 加入主畫面（全螢幕 App 體驗 3 步驟）
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              data-testid="pwa-offline-status-badge"
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums ${
                offlineStatus === 'ready'
                  ? 'border-[#10B981] bg-[#ECFDF5] text-[#047857]'
                  : offlineStatus === 'warming'
                    ? 'border-[#60A5FA] bg-[#EFF6FF] text-[#1D4ED8]'
                    : 'border-[#D6D3D1] bg-[#F5F5F4] text-[#57534E]'
              }`}
            >
              {offlineStatus === 'ready'
                ? `📡 離線快取就緒（已快取 ${cachedAssetCount} 項資源）`
                : offlineStatus === 'warming'
                  ? '📡 離線快取同步中…'
                  : '📡 離線單檔 / 沙盒安全模式'}
            </span>
            <span className="rounded-full bg-[#FEF3C7] border border-[#F59E0B] px-2.5 py-0.5 text-[11px] font-extrabold text-[#92400E]">
              免下載商店 · 進度更穩固
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="rounded-2xl border border-[#FDE68A] bg-white p-3 space-y-1">
            <div className="flex items-center gap-1.5 font-display text-xs font-extrabold text-[#B45309]">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#F59E0B] text-[#1C1917] text-[11px]">
                1
              </span>
              <Share className="h-3.5 w-3.5" />
              <span>點選 Safari「分享」</span>
            </div>
            <p className="text-[11px] font-semibold text-[#57534E] leading-relaxed">
              用 iPad 內建 Safari 開啟 QuestVault，點選右上角「方框＋向上箭頭」分享按鈕。
            </p>
          </div>

          <div className="rounded-2xl border border-[#FDE68A] bg-white p-3 space-y-1">
            <div className="flex items-center gap-1.5 font-display text-xs font-extrabold text-[#B45309]">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#F59E0B] text-[#1C1917] text-[11px]">
                2
              </span>
              <span>選擇「加入主畫面」</span>
            </div>
            <p className="text-[11px] font-semibold text-[#57534E] leading-relaxed">
              選單往下滑點選「加入主畫面（Add to Home Screen）」並按右上角「新增」。
            </p>
          </div>

          <div className="rounded-2xl border border-[#FDE68A] bg-white p-3 space-y-1">
            <div className="flex items-center gap-1.5 font-display text-xs font-extrabold text-[#B45309]">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#F59E0B] text-[#1C1917] text-[11px]">
                3
              </span>
              <span>桌面一鍵全螢幕開玩</span>
            </div>
            <p className="text-[11px] font-semibold text-[#57534E] leading-relaxed">
              之後從 iPad 桌面圖示開啟，沒有網址列干擾，就像專屬學習 App 一樣流暢！
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
