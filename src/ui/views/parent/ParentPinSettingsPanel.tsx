import React, { useMemo, useState } from 'react';
import { AlertTriangle, Download, ShieldCheck } from 'lucide-react';
import { isBackupOverdue } from '../../../core/analytics';
import { exportPlayerStateJson } from '../../../core/repository';
import type { PlayerState } from '../../../core/types';
import { useSafeTimers } from '../../hooks/useSafeTimers';

interface ParentPinSettingsPanelProps {
  player: PlayerState;
  hasSavedPin: boolean;
  unlockedViaMathReset: boolean;
  onSetParentPin: (pin: string | undefined) => void;
  onPinUpdated: () => void;
  onRecordBackup?: () => void;
}

export const ParentPinSettingsPanel: React.FC<ParentPinSettingsPanelProps> = ({
  player,
  hasSavedPin,
  unlockedViaMathReset,
  onSetParentPin,
  onPinUpdated,
  onRecordBackup,
}) => {
  const { scheduleTimeout } = useSafeTimers({ stopSpeechOnUnmount: false });
  const [newPinInput, setNewPinInput] = useState('');
  const [pinStatusMsg, setPinStatusMsg] = useState<string | null>(null);
  const [backupSavedNotice, setBackupSavedNotice] = useState<{
    tone: 'ok' | 'warn';
    text: string;
  } | null>(null);

  const backupStatus = useMemo(() => isBackupOverdue(player), [player]);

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
        text: '⚠️ 當前沙盒環境限制自動下載，可於「Progress」分頁手動匯出。',
      });
    }
  };

  const handleSaveNewPin = () => {
    if (!/^\d{4}$/.test(newPinInput)) {
      setPinStatusMsg('請輸入 4 位數字（例如 0824）！');
      return;
    }
    onSetParentPin(newPinInput);
    setNewPinInput('');
    onPinUpdated();
    setPinStatusMsg('✅ 已儲存 4 位數家長 PIN 碼！下次可直接快速輸入解鎖。');
  };

  const handleClearPin = () => {
    onSetParentPin(undefined);
    setNewPinInput('');
    onPinUpdated();
    setPinStatusMsg('已清除 PIN 碼，將恢復使用預設國中數學題解鎖。');
  };

  return (
    <div className="space-y-5">
      {/* Local JSON Backup Card */}
      <section
        className={`rounded-3xl border-2 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          backupSavedNotice?.tone === 'ok'
            ? 'border-[#10B981] bg-[#ECFDF5]'
            : backupStatus.overdue
              ? 'border-[#F59E0B] bg-[#FFFBEB]'
              : 'border-[#E5DFD3] bg-white'
        }`}
      >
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
            iPad Safari 久未開啟可能清理快取，建議每週順手下載備份檔存進「檔案」或 iCloud，或使用下方 QV1 跨裝置同步碼。
          </p>
        </div>
        <button
          type="button"
          onClick={handleQuickExportBackup}
          className="qv-btn shrink-0 inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#F59E0B] px-4 py-2 text-xs sm:text-sm font-extrabold text-[#1C1917]"
        >
          <Download className="h-4 w-4" />
          <span>一鍵匯出 JSON 備份</span>
        </button>
      </section>

      {/* Parent Gate Security & 4-Digit Quick PIN Settings */}
      <section
        className={`qv-surface rounded-3xl p-5 sm:p-6 space-y-4 ${
          unlockedViaMathReset ? 'border-2 border-[#2563EB] bg-[#F0F9FF]' : ''
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#0F766E]" />
            <h2 className="font-display text-lg font-extrabold text-[#1C1917]">
              家長鎖定設定（4 位數快速 PIN 碼）
            </h2>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-extrabold ${
              hasSavedPin
                ? 'bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857]'
                : 'bg-[#FEF3C7] border border-[#FDE68A] text-[#92400E]'
            }`}
          >
            {hasSavedPin ? '已啟用 4 位數 PIN 快速登入' : '目前使用預設國中數學題'}
          </span>
        </div>

        <p className="text-xs sm:text-sm font-semibold text-[#57534E]">
          {unlockedViaMathReset
            ? '您剛才透過國中數學題解鎖！現在可以直接設定新的 4 位數 PIN 碼，或清除舊 PIN 碼改回數學題驗證。'
            : '設定 4 位數專屬 PIN 碼後，下次點開家長檢視室可直接快速輸入解鎖；PIN 碼僅以單向雜湊存於本機瀏覽器，且不會寫入匯出的備份檔。'}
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
            className="w-44 rounded-xl border-2 border-[#1C1917] bg-white px-3.5 py-2 text-center font-display text-base font-extrabold tracking-[0.25em] text-[#1C1917] tabular-nums focus:outline-none"
          />
          <button
            type="button"
            disabled={newPinInput.length < 4}
            onClick={handleSaveNewPin}
            className={`qv-btn min-h-[42px] rounded-xl border-2 px-4 py-2 text-xs sm:text-sm font-extrabold ${
              newPinInput.length === 4
                ? 'border-[#1C1917] bg-[#0F766E] text-white'
                : 'border-[#DDD5C7] bg-[#EFECE4] text-[#9A948A] cursor-not-allowed'
            }`}
          >
            {hasSavedPin ? '更新 PIN 碼' : '儲存 PIN 碼'}
          </button>
          {hasSavedPin && (
            <button
              type="button"
              onClick={handleClearPin}
              className="qv-btn min-h-[42px] rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2 text-xs font-extrabold text-[#DC2626]"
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
