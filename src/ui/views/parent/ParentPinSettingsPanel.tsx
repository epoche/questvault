import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Download,
  GitMerge,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Upload,
} from 'lucide-react';
import { isBackupOverdue, PARENT_RECOVERY_HASH_RE } from '../../../core/analytics';
import {
  exportPlayerStateJson,
  importPlayerStateJson,
  loadRollbackSnapshot,
} from '../../../core/repository';
import { mergePlayerStates } from '../../../core/stateMerge';
import type { PlayerState } from '../../../core/types';
import { useSafeTimers } from '../../hooks/useSafeTimers';

interface ParentPinSettingsPanelProps {
  player: PlayerState;
  hasSavedPin: boolean;
  unlockedViaMathReset: boolean;
  onSetParentPin: (pin: string | undefined, recoveryPhrase?: string) => void;
  onPinUpdated: () => void;
  onRecordBackup?: () => void;
  onImportState?: (state: PlayerState) => void;
  isIosSafariNonPwa?: boolean;
}

export const ParentPinSettingsPanel: React.FC<ParentPinSettingsPanelProps> = ({
  player,
  hasSavedPin,
  unlockedViaMathReset,
  onSetParentPin,
  onPinUpdated,
  onRecordBackup,
  onImportState,
  isIosSafariNonPwa = false,
}) => {
  const { scheduleTimeout } = useSafeTimers({ stopSpeechOnUnmount: false });
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [newPinInput, setNewPinInput] = useState('');
  const [recoveryInput, setRecoveryInput] = useState('');
  const [pinStatusMsg, setPinStatusMsg] = useState<string | null>(null);
  const [pendingJsonRestore, setPendingJsonRestore] = useState<PlayerState | null>(null);
  const [pendingRollback, setPendingRollback] = useState<PlayerState | null>(null);
  const [backupSavedNotice, setBackupSavedNotice] = useState<{
    tone: 'ok' | 'warn';
    text: string;
  } | null>(null);

  const backupStatus = useMemo(() => isBackupOverdue(player), [player]);
  const hasRecoveryPhrase = Boolean(
    player.parentRecoveryHash && PARENT_RECOVERY_HASH_RE.test(player.parentRecoveryHash),
  );
  const hasRollbackAvailable = useMemo(() => Boolean(loadRollbackSnapshot()), [player]);

  const handleQuickExportBackup = () => {
    try {
      const nowIso = new Date().toISOString();
      const json = exportPlayerStateJson({ ...player, lastBackupAt: nowIso });
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `questvault-backup-${player.displayName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
      a.click();
      scheduleTimeout(() => URL.revokeObjectURL(url), 1000);
      onRecordBackup?.();
      setBackupSavedNotice({ tone: 'ok', text: '✅ JSON 備份檔已下載！本機備份日期已更新。' });
    } catch {
      setBackupSavedNotice({
        tone: 'warn',
        text: '⚠️ 目前沙盒環境限制自動下載，請使用下方 QV1 跨裝置同步碼備份。',
      });
    }
  };

  const handleFileRestoreChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const raw = typeof reader.result === 'string' ? reader.result : '';
      const parsed = importPlayerStateJson(raw);
      if (parsed.ok) {
        setPendingRollback(null);
        setPendingJsonRestore(parsed.state);
        setBackupSavedNotice(null);
      } else {
        setBackupSavedNotice({ tone: 'warn', text: `⚠️ 檔案無法讀取：${parsed.error}` });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleRequestRollback = () => {
    const snap = loadRollbackSnapshot();
    if (!snap) {
      setBackupSavedNotice({ tone: 'warn', text: '目前找不到可復原的上一份自動備份快照。' });
      return;
    }
    setPendingJsonRestore(null);
    setPendingRollback(snap);
  };

  const handleSaveNewPin = () => {
    if (!/^\d{4}$/.test(newPinInput)) {
      setPinStatusMsg('請輸入 4 位數字（例如 0824）！');
      return;
    }
    const trimmedRecovery = recoveryInput.trim();
    if (!hasRecoveryPhrase && trimmedRecovery.length < 2) {
      setPinStatusMsg('請同時設定「家長復原暗號」（至少 2 字，例如爸媽紀念地或暗號），忘記 PIN 時才能安全重設！');
      return;
    }
    onSetParentPin(newPinInput, trimmedRecovery.length >= 2 ? trimmedRecovery : undefined);
    setNewPinInput('');
    setRecoveryInput('');
    onPinUpdated();
    setPinStatusMsg(
      trimmedRecovery.length >= 2
        ? '✅ 已儲存 4 位數家長 PIN 碼與復原暗號（已關閉數學題後門）！'
        : '✅ 已更新 4 位數家長 PIN 碼（沿用原有復原暗號）！',
    );
  };

  const handleClearPin = () => {
    onSetParentPin(undefined, undefined);
    setNewPinInput('');
    setRecoveryInput('');
    onPinUpdated();
    setPinStatusMsg('已清除 PIN 碼與復原暗號，將恢復使用預設國中數學題解鎖。');
  };

  return (
    <div className="space-y-5">
      {/* iOS Safari Non-PWA 7-Day ITP Warning */}
      {isIosSafariNonPwa && (
        <section
          data-testid="ios-safari-itp-warning"
          className="rounded-3xl border-2 border-[#EA580C] bg-[#FFF7ED] p-4 sm:p-5 space-y-1.5"
        >
          <div className="flex items-center gap-2 font-display text-sm sm:text-base font-extrabold text-[#9A3412]">
            <Smartphone className="h-4 w-4 shrink-0" />
            <span>⚠️ 目前在 Safari 分頁執行：超過 7 天未開可能被 iOS 清除進度！</span>
          </div>
          <p className="text-xs font-semibold text-[#9A3412] leading-relaxed">
            請點選 Safari 分享鈕 →「加入主畫面」，並從主畫面圖示開啟 QuestVault，即可大幅降低 iOS 7 天自動清理風險；同時建議每週匯出一份 JSON 備份。
          </p>
        </section>
      )}

      {/* Local JSON Backup & PIN-Protected Restore Card */}
      <section
        className={`rounded-3xl border-2 p-5 space-y-4 ${
          backupSavedNotice?.tone === 'ok'
            ? 'border-[#10B981] bg-[#ECFDF5]'
            : backupStatus.overdue
              ? 'border-[#F59E0B] bg-[#FFFBEB]'
              : 'border-[#E5DFD3] bg-white'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-display text-sm sm:text-base font-extrabold text-[#1C1917]">
              <AlertTriangle
                className={`h-4 w-4 shrink-0 ${
                  backupSavedNotice?.tone === 'ok'
                    ? 'text-[#059669]'
                    : backupStatus.overdue
                      ? 'text-[#D97706]'
                      : 'text-[#2563EB]'
                }`}
              />
              <span>
                {backupSavedNotice
                  ? backupSavedNotice.text
                  : backupStatus.daysSinceBackup === null
                    ? `本機 JSON 備份（已完成 ${player.runHistory.length} 關，尚未匯出過）`
                    : backupStatus.overdue
                      ? `距離上次匯出備份已經過 ${backupStatus.daysSinceBackup} 天，建議立刻備份！`
                      : `最近一次備份於 ${backupStatus.daysSinceBackup} 天前（狀態良好）`}
              </span>
            </div>
            <p className="text-xs font-semibold text-[#57534E]">
              為防盲盒反覆還原重抽或誤覆蓋，備份還原與快照復原已統一收斂於家長檢視室內操作，並自動保留本機 PIN 與寄信設定。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleQuickExportBackup}
              className="qv-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border-2 border-[#4A3426] bg-[#F59E0B] px-4 py-2 text-xs sm:text-sm font-extrabold text-[#1C1917]"
            >
              <Download className="h-4 w-4" />
              <span>匯出 JSON 備份</span>
            </button>
            {onImportState && (
              <>
                <button
                  type="button"
                  data-testid="parent-json-restore-btn"
                  onClick={() => fileInputRef.current?.click()}
                  className="qv-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border-2 border-[#E5DFD3] bg-white px-3.5 py-2 text-xs sm:text-sm font-extrabold text-[#1C1917]"
                >
                  <Upload className="h-4 w-4 text-[#2563EB]" />
                  <span>還原 JSON</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={handleFileRestoreChange}
                />
                {hasRollbackAvailable && (
                  <button
                    type="button"
                    data-testid="parent-rollback-restore-btn"
                    onClick={handleRequestRollback}
                    className="qv-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border-2 border-[#E5DFD3] bg-[#FAF7F2] px-3.5 py-2 text-xs sm:text-sm font-extrabold text-[#57534E]"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>復原上一份快照</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {(pendingJsonRestore || pendingRollback) && onImportState && (
          <div
            data-testid="json-restore-confirm-box"
            className="rounded-2xl border-2 border-[#D97706] bg-[#FFFBEB] p-4 space-y-3"
          >
            <p className="text-xs sm:text-sm font-extrabold text-[#92400E]">
              {pendingRollback
                ? '↩ 確認復原到上一次還原前的自動備份快照？（本機家長 PIN 與復原暗號會保留）'
                : '✨ 建議點「智慧合併雙邊進度」，可同時保留兩台裝置的新盲盒、過關進度、OneStudy+ 與最新課表！（本機 PIN 與自動還原快照皆會保留）'}
            </p>
            {(() => {
              const target = pendingRollback ?? pendingJsonRestore!;
              const mergePreview = pendingJsonRestore
                ? mergePlayerStates(player, pendingJsonRestore)
                : null;
              return (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs font-bold">
                    <div className="rounded-xl border border-[#FDE68A] bg-white p-3 text-[#57534E]">
                      <div className="text-[#92400E]">目前本機</div>
                      <div>
                        {player.displayName} · {player.tokens} Tokens · {Object.keys(player.vault).length} Vault
                      </div>
                    </div>
                    <div className="rounded-xl border border-[#6EE7B7] bg-[#ECFDF5] p-3 text-[#065F46]">
                      <div className="text-[#047857]">即將載入</div>
                      <div>
                        {target.displayName} · {target.tokens} Tokens · {Object.keys(target.vault).length} Vault
                      </div>
                    </div>
                  </div>
                  {mergePreview && (
                    <div
                      data-testid="parent-json-merge-summary"
                      className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#A7F3D0] bg-white px-3 py-2 text-[11px] font-extrabold text-[#065F46]"
                    >
                      <span>智慧合併預覽：</span>
                      <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 tabular-nums">
                        盲盒 +{mergePreview.summary.newCollectiblesCount}
                      </span>
                      <span className="rounded-full bg-[#EFF6FF] text-[#1D4ED8] px-2 py-0.5 tabular-nums">
                        過關 +{mergePreview.summary.newCompletedQuestsCount}
                      </span>
                      {mergePreview.summary.mergedExternalLessonsCount > 0 && (
                        <span className="rounded-full bg-[#FDF2F8] text-[#BE185D] px-2 py-0.5 tabular-nums">
                          OneStudy+ +{mergePreview.summary.mergedExternalLessonsCount} 堂
                        </span>
                      )}
                      {mergePreview.summary.mergedSchedulesCount > 0 && (
                        <span className="rounded-full bg-[#EEF2FF] text-[#4338CA] px-2 py-0.5 tabular-nums">
                          課表 {mergePreview.summary.mergedSchedulesCount} 週
                        </span>
                      )}
                      <span className="rounded-full bg-[#FFFBEB] text-[#92400E] px-2 py-0.5 tabular-nums">
                        代幣 → {mergePreview.summary.tokensAfter}
                      </span>
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    {mergePreview && (
                      <button
                        type="button"
                        data-testid="confirm-parent-json-merge-btn"
                        onClick={() => {
                          onImportState(mergePreview.merged);
                          setBackupSavedNotice({
                            tone: 'ok',
                            text: `✅ 智慧合併完成！盲盒 +${mergePreview.summary.newCollectiblesCount}、過關 +${mergePreview.summary.newCompletedQuestsCount}，雙方進度已無損融合。`,
                          });
                          setPendingJsonRestore(null);
                          setPendingRollback(null);
                        }}
                        className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-[#4A3426] bg-[#059669] px-4 py-2 text-xs font-extrabold text-white"
                      >
                        <GitMerge className="h-3.5 w-3.5" />
                        <span>✨ 智慧合併雙邊進度（推薦）</span>
                      </button>
                    )}
                    <button
                      type="button"
                      data-testid="confirm-parent-json-restore-btn"
                      onClick={() => {
                        onImportState(target);
                        setBackupSavedNotice({
                          tone: 'ok',
                          text: pendingRollback ? '✅ 已成功復原至上一份自動快照！' : '✅ 已成功覆蓋還原 JSON 備份！',
                        });
                        setPendingJsonRestore(null);
                        setPendingRollback(null);
                      }}
                      className={`qv-btn min-h-[44px] rounded-xl border-2 px-4 py-2 text-xs font-extrabold ${
                        mergePreview
                          ? 'border-[#D97706] bg-white text-[#92400E]'
                          : 'border-[#4A3426] bg-[#059669] text-white'
                      }`}
                    >
                      {pendingRollback ? '確認復原快照' : '確認覆蓋還原'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPendingJsonRestore(null);
                        setPendingRollback(null);
                      }}
                      className="qv-btn min-h-[44px] rounded-xl border border-[#E7E2D8] bg-white px-4 py-2 text-xs font-bold text-[#57534E]"
                    >
                      取消
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        )}
      </section>

      {/* Parent Gate Security & 4-Digit Quick PIN + Recovery Passphrase Settings */}
      <section
        className={`qv-surface rounded-3xl p-5 sm:p-6 space-y-4 ${
          unlockedViaMathReset ? 'border-2 border-[#2563EB] bg-[#F0F9FF]' : ''
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#0F766E]" />
            <h2 className="font-display text-lg font-extrabold text-[#1C1917]">
              家長鎖定設定（4 位數 PIN 碼 ＋ 復原暗號）
            </h2>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-extrabold ${
              hasSavedPin
                ? 'bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857]'
                : 'bg-[#FEF3C7] border border-[#FDE68A] text-[#92400E]'
            }`}
          >
            {hasSavedPin
              ? hasRecoveryPhrase
                ? '已啟用 PIN 鎖 ＋ 復原暗號'
                : '已啟用 PIN 鎖（建議補設復原暗號）'
              : '目前使用預設國中數學題'}
          </span>
        </div>

        <p className="text-xs sm:text-sm font-semibold text-[#57534E]">
          {unlockedViaMathReset
            ? '您剛才透過家長復原暗號解鎖！現在可以直接設定新的 4 位數 PIN 碼與新復原暗號。'
            : '設定 4 位數 PIN 碼並綁定「家長復原暗號」後，鎖定畫面將關閉數學題後門（避免孩子用計算機解鎖），連續答錯也會啟動持久化冷卻。所有雜湊僅存本機，不會寫入匯出檔。'}
        </p>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="password"
            inputMode="numeric"
            maxLength={4}
            value={newPinInput}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
              setNewPinInput(digits);
              setPinStatusMsg(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSaveNewPin();
            }}
            placeholder={hasSavedPin ? '輸入新 4 位數 PIN' : '輸入 4 位數 PIN'}
            aria-label="設定新 4 位數家長 PIN 碼"
            className="w-44 rounded-xl border-2 border-[#4A3426] bg-white px-3.5 py-2 text-center font-display text-base font-extrabold tracking-[0.25em] text-[#1C1917] tabular-nums focus:ring-2 focus:ring-[#2563EB] focus:outline-none"
          />
          <input
            type="text"
            maxLength={40}
            value={recoveryInput}
            onChange={(e) => {
              setRecoveryInput(e.target.value);
              setPinStatusMsg(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSaveNewPin();
            }}
            placeholder={
              hasRecoveryPhrase ? '更新復原暗號（留空沿用）' : '設定家長復原暗號（必填）'
            }
            aria-label="家長復原暗號"
            data-testid="parent-recovery-setting-input"
            className="min-w-[200px] flex-1 rounded-xl border-2 border-[#E5DFD3] bg-white px-3.5 py-2 text-base font-bold text-[#1C1917] focus:border-[#4A3426] focus:outline-none"
          />
          <button
            type="button"
            disabled={newPinInput.length < 4}
            onClick={handleSaveNewPin}
            className={`qv-btn min-h-[44px] rounded-xl border-2 px-4 py-2 text-xs sm:text-sm font-extrabold ${
              newPinInput.length === 4
                ? 'border-[#4A3426] bg-[#0F766E] text-white'
                : 'border-[#DDD5C7] bg-[#EFECE4] text-[#9A948A] cursor-not-allowed'
            }`}
          >
            {hasSavedPin ? '更新 PIN 碼' : '儲存 PIN 碼'}
          </button>
          {hasSavedPin && (
            <button
              type="button"
              onClick={handleClearPin}
              className="qv-btn min-h-[44px] rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2 text-xs font-extrabold text-[#DC2626]"
            >
              清除 PIN 碼（改回數學題）
            </button>
          )}
        </div>

        {pinStatusMsg && (
          <p className="text-xs font-extrabold text-[#047857]">{pinStatusMsg}</p>
        )}
      </section>
    </div>
  );
};
