import React, { useMemo, useState } from 'react';
import {
  Check,
  Cloud,
  CloudOff,
  Copy,
  ExternalLink,
  RefreshCw,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import {
  buildDailyProgressDigest,
  formatDailyDigestPlainText,
} from '../../../core/dailyProgressDigest';
import type { PlayerState } from '../../../core/types';
import type { CloudSyncController } from '../../hooks/useCloudSync';
import { useSafeTimers } from '../../hooks/useSafeTimers';

export interface ParentTodayDigestCardProps {
  player: PlayerState;
  cloudSync?: CloudSyncController;
  onOpenCloudSettings: () => void;
  onJumpToTab?: (tab: 'onestudy' | 'planner' | 'exam' | 'activity') => void;
  now?: Date;
}

function formatSyncTimestampZh(iso?: string): string {
  if (!iso) return '尚未同步';
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '剛剛';
  const d = new Date(ms);
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  if (sameDay) return `今天 ${hh}:${mm}`;
  const mon = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${mon}/${day} ${hh}:${mm}`;
}

export const ParentTodayDigestCard: React.FC<ParentTodayDigestCardProps> = ({
  player,
  cloudSync,
  onOpenCloudSettings,
  onJumpToTab,
  now,
}) => {
  const { scheduleTimeout, unmountedRef } = useSafeTimers({ stopSpeechOnUnmount: false });
  const [copiedDigest, setCopiedDigest] = useState(false);

  const digest = useMemo(() => buildDailyProgressDigest(player, now), [player, now]);
  const syncEnabled = Boolean(cloudSync?.config?.enabled);
  const isSyncing = cloudSync?.status === 'syncing';
  const isOffline = cloudSync?.status === 'offline';
  const isError = cloudSync?.status === 'error';
  const sheetUrl = cloudSync?.config?.sheetUrl;

  const handleCopyDailyDigest = async () => {
    const text = formatDailyDigestPlainText(digest);
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        if (unmountedRef.current) return;
        setCopiedDigest(true);
        scheduleTimeout(() => setCopiedDigest(false), 2200);
      }
    } catch {
      // Best-effort clipboard copy
    }
  };

  return (
    <section
      data-testid="parent-today-digest-card"
      className="qv-surface rounded-3xl border-2 border-[#A7F3D0] bg-gradient-to-br from-[#F0FDF9] via-white to-[#FFFDF8] p-4 sm:p-5 space-y-3.5"
    >
      {/* Header & Cloud Sync Strip */}
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <h2 className="font-display text-base sm:text-lg font-extrabold text-[#1C1917]">
              📅 今日進度速覽（{digest.dateKey} {digest.weekdayLabelZh}）
            </h2>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${
                digest.hasActivity
                  ? 'border-[#6EE7B7] bg-[#ECFDF5] text-[#047857]'
                  : 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]'
              }`}
            >
              {digest.hasActivity ? '✅ 今日已學習' : '⏳ 今日尚無紀錄'}
            </span>
          </div>

          {syncEnabled && cloudSync?.config ? (
            <div
              data-testid="today-digest-sync-meta"
              className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-[#57534E]"
            >
              {isOffline ? (
                <span className="inline-flex items-center gap-1 text-[#B45309]">
                  <WifiOff className="h-3.5 w-3.5" />
                  <span>目前離線（恢復連線後自動同步）</span>
                </span>
              ) : isError ? (
                <span className="inline-flex items-center gap-1 text-[#BE123C]">
                  <CloudOff className="h-3.5 w-3.5" />
                  <span>{cloudSync.lastError ?? '同步發生異常，請點右側重試'}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[#047857]">
                  <Cloud className="h-3.5 w-3.5" />
                  <span>
                    {isSyncing
                      ? '正在與家庭雲端同步…'
                      : `已同步 · ${formatSyncTimestampZh(cloudSync.config.lastSyncedAt)}`}
                  </span>
                </span>
              )}
              {cloudSync.config.lastRemoteDeviceName && (
                <span className="text-[#78716C]">
                  · 最新來源：{cloudSync.config.lastRemoteDeviceName}
                  {cloudSync.config.lastSyncedRev > 0 ? ` (#${cloudSync.config.lastSyncedRev})` : ''}
                </span>
              )}
              {cloudSync.config.hasLocalChanges && !isSyncing && (
                <span className="rounded-full bg-[#FEF3C7] border border-[#F59E0B] px-2 py-0.5 text-[10px] font-extrabold text-[#92400E]">
                  有待上傳變更
                </span>
              )}
            </div>
          ) : (
            <p className="text-[11px] font-semibold text-[#57534E]">
              想在手機或其他電腦隨時看這張每日進度卡、或每晚自動收日報信？可到設定開啟免費「家庭私有雲同步」。
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {syncEnabled && cloudSync ? (
            <button
              type="button"
              data-testid="today-digest-sync-now-btn"
              disabled={isSyncing}
              onClick={() => void cloudSync.syncNow('sync')}
              className="qv-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border-2 border-[#4A3426] bg-[#059669] px-3 py-1.5 text-xs font-extrabold text-white disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin motion-reduce:animate-none' : ''}`} />
              <span>{isSyncing ? '同步中…' : '立即同步'}</span>
            </button>
          ) : (
            <button
              type="button"
              data-testid="today-digest-setup-cloud-btn"
              onClick={onOpenCloudSettings}
              className="qv-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border-2 border-[#4A3426] bg-[#EEF2FF] px-3 py-1.5 text-xs font-extrabold text-[#3730A3]"
            >
              <Cloud className="h-3.5 w-3.5" />
              <span>設定跨裝置同步</span>
            </button>
          )}

          {sheetUrl && (
            <a
              href={sheetUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="today-digest-sheet-link"
              className="qv-btn inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#A7F3D0] bg-white px-2.5 py-1.5 text-xs font-extrabold text-[#047857] hover:bg-[#ECFDF5]"
            >
              <span>📊 每日試算表</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          )}

          <button
            type="button"
            data-testid="today-digest-copy-btn"
            onClick={() => void handleCopyDailyDigest()}
            className="qv-btn inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#D6C7B2] bg-white px-2.5 py-1.5 text-xs font-extrabold text-[#4A3426] hover:bg-[#FAF7F2]"
          >
            {copiedDigest ? (
              <Check className="h-3.5 w-3.5 text-[#059669]" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>{copiedDigest ? '已複製日報' : '複製今日摘要'}</span>
          </button>
        </div>
      </div>

      {/* 4 Today KPI Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <button
          type="button"
          onClick={() => onJumpToTab?.('planner')}
          className="qv-btn rounded-2xl border border-[#A7F3D0] bg-white p-3 text-left hover:border-[#059669]"
        >
          <div className="text-[11px] font-bold text-[#047857]">今日課表進度</div>
          <div className="mt-0.5 font-display text-xl font-extrabold text-[#065F46] tabular-nums">
            {digest.scheduleTotal > 0
              ? `${digest.scheduleCompleted}/${digest.scheduleTotal}`
              : '未排課'}
          </div>
          <div className="mt-0.5 text-[10px] font-semibold text-[#57534E] truncate">
            {digest.scheduleTotal > 0
              ? digest.schedulePendingTitles.length === 0
                ? '🎉 今日任務全部達標'
                : `尚餘 ${digest.schedulePendingTitles.length} 項`
              : '可到排課頁一鍵排課'}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onJumpToTab?.('activity')}
          className="qv-btn rounded-2xl border border-[#BFDBFE] bg-white p-3 text-left hover:border-[#2563EB]"
        >
          <div className="text-[11px] font-bold text-[#1D4ED8]">QuestVault 今日關卡</div>
          <div className="mt-0.5 font-display text-xl font-extrabold text-[#1E3A8A] tabular-nums">
            {digest.runsToday} 關
          </div>
          <div className="mt-0.5 text-[10px] font-semibold text-[#57534E] tabular-nums truncate">
            {digest.runsToday > 0
              ? `獨立 ${digest.soloRunsToday} · 均分 ${digest.soloAvgAccuracyTodayPct ?? digest.avgAccuracyTodayPct ?? 0}% · +${digest.tokensEarnedToday}幣`
              : `連勝 ${digest.streakDays} 天 · 今日 +${digest.tokensEarnedToday} 幣`}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onJumpToTab?.('onestudy')}
          className="qv-btn rounded-2xl border border-[#FBCFE8] bg-white p-3 text-left hover:border-[#DB2777]"
        >
          <div className="text-[11px] font-bold text-[#BE185D]">OneStudy+ 今日看課</div>
          <div className="mt-0.5 font-display text-xl font-extrabold text-[#9D174D] tabular-nums">
            {digest.oneStudyWatchedToday} 堂
          </div>
          <div className="mt-0.5 text-[10px] font-semibold text-[#57534E] tabular-nums truncate">
            {digest.pendingVoiceReviewCount > 0
              ? `待抽聽語音 ${digest.pendingVoiceReviewCount} 則`
              : digest.dueDelayedReviewCount > 0
                ? `到期 3 天抽考 ${digest.dueDelayedReviewCount} 項`
                : '無待驗收項目'}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onJumpToTab?.('exam')}
          className="qv-btn rounded-2xl border border-[#FDE68A] bg-white p-3 text-left hover:border-[#D97706]"
        >
          <div className="text-[11px] font-bold text-[#B45309]">拼字練習 ＆ 把關考</div>
          <div className="mt-0.5 font-display text-xl font-extrabold text-[#92400E] tabular-nums">
            {digest.spellingWordsPracticedToday} 詞
          </div>
          <div className="mt-0.5 text-[10px] font-semibold text-[#57534E] truncate">
            {digest.weeklyExamStatusZh}
          </div>
        </button>
      </div>

      {/* Today's Activity Feed or Calm Empty State */}
      {digest.hasActivity ? (
        <div className="rounded-2xl border border-[#E5DFD3] bg-white/90 px-3.5 py-2.5 space-y-2">
          {digest.recentRunsToday.length > 0 && (
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#4A3426]">
                <Sparkles className="h-3.5 w-3.5 text-[#D97706]" />
                <span>今日完成紀錄（最新 {Math.min(5, digest.recentRunsToday.length)} 筆）</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {digest.recentRunsToday.slice(0, 5).map((run) => (
                  <span
                    key={run.id}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#E5DFD3] bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-bold text-[#1C1917] tabular-nums"
                  >
                    <span className="text-[#78716C]">{run.timeLabel}</span>
                    <span>[{run.subjectLabelZh}]</span>
                    <span className="max-w-[160px] truncate">{run.title}</span>
                    <span
                      className={`font-extrabold ${
                        run.accuracyPct >= 85 ? 'text-[#047857]' : 'text-[#B45309]'
                      }`}
                    >
                      {run.accuracyPct}%
                    </span>
                    {run.assisted && (
                      <span className="rounded bg-[#FEF3C7] px-1 text-[10px] text-[#92400E]">陪練</span>
                    )}
                  </span>
                ))}
              </div>
            </div>
          )}

          {digest.oneStudyTitlesToday.length > 0 && (
            <div className="text-xs font-semibold text-[#9D174D]">
              🎬 今日 OneStudy+：{digest.oneStudyTitlesToday.join('、')}
            </div>
          )}

          {(digest.writingCountToday > 0 || digest.handwritingCountToday > 0) && (
            <div className="text-[11px] font-semibold text-[#57534E]">
              ✍️ 今日產出：英文造句 {digest.writingCountToday} 則 · 中文手寫 {digest.handwritingCountToday} 字
            </div>
          )}

          {digest.schedulePendingTitles.length > 0 && (
            <div className="text-[11px] font-bold text-[#B45309]">
              📌 今日尚待完成：{digest.schedulePendingTitles.join('、')}
            </div>
          )}
        </div>
      ) : (
        <div
          data-testid="today-digest-empty-notice"
          className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB]/80 px-3.5 py-2.5 text-xs font-semibold text-[#92400E] space-y-1"
        >
          <div>
            今天（{digest.dateKey}）尚未有新的學習完成紀錄
            {digest.lastActiveDate ? `（上次活躍：${digest.lastActiveDate}）` : ''}。
          </div>
          {digest.schedulePendingTitles.length > 0 && (
            <div className="text-[11px] font-bold text-[#78350F]">
              今日排定任務：{digest.schedulePendingTitles.join('、')}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
