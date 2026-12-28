import React, { useEffect, useMemo, useState } from 'react';
import { CalendarRange, History, TrendingUp } from 'lucide-react';
import { EXTERNAL_SUBJECT_META } from '../../../core/externalCourses';
import {
  computeFlexibleLearningTrend,
  type TrendRangePreset,
  type TrendScope,
} from '../../../core/learningTrends';
import type { ExternalSubjectId, PlayerState } from '../../../core/types';
import { FlexibleTrendSvg } from '../../artwork/ParentTrendSvg';

interface ParentTrendDashboardProps {
  player: PlayerState;
  initialScope?: TrendScope;
  /** Optional external scope override when user clicks a deep-link button (e.g., from OneStudy+ tab) */
  controlledScope?: TrendScope;
  onScopeChange?: (scope: TrendScope) => void;
  compact?: boolean;
}

const SCOPE_TABS: readonly { id: TrendScope; emoji: string; label: string }[] = [
  { id: 'combined', emoji: '✨', label: '雙軌合併' },
  { id: 'questvault', emoji: '🎮', label: 'QuestVault' },
  { id: 'onestudy', emoji: '📺', label: 'OneStudy+' },
];

const RANGE_PRESETS: readonly { id: Exclude<TrendRangePreset, 'custom'>; label: string }[] = [
  { id: '14d', label: '近 14 天' },
  { id: '30d', label: '近 30 天' },
  { id: '60d', label: '近 2 個月' },
  { id: '90d', label: '近 1 季' },
  { id: '180d', label: '近半年' },
  { id: 'all', label: '全部紀錄' },
];

const GRANULARITY_LABEL = {
  day: '按日顯示',
  week: '按週彙整',
  month: '按月彙整',
} as const;

export const ParentTrendDashboard: React.FC<ParentTrendDashboardProps> = ({
  player,
  initialScope = 'combined',
  controlledScope,
  onScopeChange,
  compact = false,
}) => {
  const [internalScope, setInternalScope] = useState<TrendScope>(initialScope);
  const scope = controlledScope ?? internalScope;
  const setScope = (next: TrendScope) => {
    setInternalScope(next);
    onScopeChange?.(next);
  };

  useEffect(() => {
    if (controlledScope) setInternalScope(controlledScope);
  }, [controlledScope]);

  const [preset, setPreset] = useState<TrendRangePreset>('14d');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  const trend = useMemo(
    () =>
      computeFlexibleLearningTrend(player, {
        scope,
        preset,
        customStartDate: customStart || undefined,
        customEndDate: customEnd || undefined,
      }),
    [player, scope, preset, customStart, customEnd],
  );

  // Sync custom date inputs smoothly whenever a preset is clicked
  const handleSelectPreset = (next: Exclude<TrendRangePreset, 'custom'>) => {
    setPreset(next);
    setCustomStart('');
    setCustomEnd('');
  };

  const handleCustomStartChange = (val: string) => {
    if (!val) {
      handleSelectPreset('14d');
      return;
    }
    setCustomStart(val);
    if (!customEnd) setCustomEnd(trend.endDate);
    setPreset('custom');
  };

  const handleCustomEndChange = (val: string) => {
    if (!val) {
      handleSelectPreset('14d');
      return;
    }
    setCustomEnd(val);
    if (!customStart) setCustomStart(trend.startDate);
    setPreset('custom');
  };

  const extSubjectsWithActivity = (
    ['chinese', 'math', 'science', 'social', 'life', 'english'] as ExternalSubjectId[]
  ).filter((s) => (trend.extBySubject[s] ?? 0) > 0);

  return (
    <section
      data-testid="parent-flexible-trend-dashboard"
      className={`rounded-3xl border-2 border-[#E5DFD3] bg-white shadow-sm space-y-3.5 ${
        compact ? 'p-4' : 'p-5'
      }`}
    >
      {/* Header + 3-Scope Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <h2 className="font-display text-base sm:text-lg font-extrabold text-[#1C1917] flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-[#2563EB]" />
            <span>長期學習趨勢曲線（彈性區間複盤）</span>
          </h2>
          <p className="text-[11px] font-bold text-[#78716C] mt-0.5 flex flex-wrap items-center gap-1.5">
            <History className="h-3.5 w-3.5 text-[#059669]" />
            <span>
              最長永久保存 2 年每日紀錄 · 區間 {trend.startDate} ～ {trend.endDate}（{trend.totalDays} 天 ·{' '}
              {GRANULARITY_LABEL[trend.granularity]}）
            </span>
          </p>
        </div>

        <div
          role="tablist"
          aria-label="切換學習趨勢來源"
          className="inline-flex rounded-2xl border-2 border-[#E5DFD3] bg-[#FAF7F2] p-1 gap-1"
        >
          {SCOPE_TABS.map((t) => {
            const active = scope === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`trend-scope-${t.id}`}
                onClick={() => setScope(t.id)}
                className={`rounded-xl px-2.5 py-1 text-xs font-extrabold transition-colors ${
                  active
                    ? t.id === 'onestudy'
                      ? 'bg-[#BE185D] text-white shadow-sm'
                      : 'bg-[#1C1917] text-white shadow-sm'
                    : 'text-[#57534E] hover:bg-white'
                }`}
              >
                {t.emoji} {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Flexible Period Presets + Custom Start/End Date Picker */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E5DFD3] bg-[#FAF7F2] px-3 py-2">
        <div className="flex flex-wrap items-center gap-1">
          {RANGE_PRESETS.map((p) => {
            const active = preset === p.id;
            return (
              <button
                key={p.id}
                type="button"
                data-testid={`trend-preset-${p.id}`}
                onClick={() => handleSelectPreset(p.id)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold border transition-colors ${
                  active
                    ? 'border-[#2563EB] bg-[#2563EB] text-white'
                    : 'border-[#E5DFD3] bg-white text-[#57534E] hover:bg-[#EFF6FF]'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold text-[#57534E]">
          <CalendarRange className="h-3.5 w-3.5 text-[#2563EB]" />
          <span>自訂：</span>
          <input
            type="date"
            aria-label="趨勢開始日期"
            data-testid="trend-custom-start"
            value={preset === 'custom' ? customStart : trend.startDate}
            onChange={(e) => handleCustomStartChange(e.target.value)}
            className="rounded-lg border border-[#E5DFD3] bg-white px-2 py-0.5 text-[11px] font-extrabold text-[#1C1917]"
          />
          <span>～</span>
          <input
            type="date"
            aria-label="趨勢結束日期"
            data-testid="trend-custom-end"
            value={preset === 'custom' ? customEnd : trend.endDate}
            onChange={(e) => handleCustomEndChange(e.target.value)}
            className="rounded-lg border border-[#E5DFD3] bg-white px-2 py-0.5 text-[11px] font-extrabold text-[#1C1917]"
          />
        </div>
      </div>

      {/* Period Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {scope === 'onestudy' ? (
          <>
            <div className="rounded-2xl border border-[#FBCFE8] bg-[#FDF2F8] px-3 py-2.5">
              <div className="text-[10px] font-extrabold text-[#9D174D]">觀看＋小老師回報</div>
              <div
                data-testid="trend-kpi-ext-lessons"
                className="font-display text-lg font-extrabold text-[#BE185D] tabular-nums"
              >
                {trend.totalExtLessons} 堂
              </div>
            </div>
            <div className="rounded-2xl border border-[#DDD6FE] bg-[#F5F3FF] px-3 py-2.5">
              <div className="text-[10px] font-extrabold text-[#5B21B6]">3 天延遲驗收完成</div>
              <div
                data-testid="trend-kpi-ext-delayed"
                className="font-display text-lg font-extrabold text-[#6D28D9] tabular-nums"
              >
                {trend.extDelayedDoneCount} 次
              </div>
            </div>
            <div className="rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-2.5">
              <div className="text-[10px] font-extrabold text-[#065F46]">
                {trend.extAvgQuizScorePct !== null ? '小考／抽考均分' : '家長真懂認證率'}
              </div>
              <div className="font-display text-lg font-extrabold text-[#047857] tabular-nums">
                {trend.extAvgQuizScorePct !== null
                  ? `${trend.extAvgQuizScorePct}%`
                  : trend.extVerifiedRatePct !== null
                    ? `${trend.extVerifiedRatePct}%`
                    : '—'}
              </div>
            </div>
            <div className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-2.5">
              <div className="text-[10px] font-extrabold text-[#1E40AF]">活躍天數／最長連續</div>
              <div className="font-display text-lg font-extrabold text-[#1D4ED8] tabular-nums">
                {trend.activeDays} 天 · {trend.longestStreakInRange}連
              </div>
            </div>
          </>
        ) : scope === 'questvault' ? (
          <>
            <div className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-2.5">
              <div className="text-[10px] font-extrabold text-[#1E40AF]">期間闖關數</div>
              <div
                data-testid="trend-kpi-qv-runs"
                className="font-display text-lg font-extrabold text-[#1D4ED8] tabular-nums"
              >
                {trend.totalQuestRuns} 關
              </div>
              <div className="text-[10px] font-bold text-[#3B82F6]">
                獨立 {trend.soloQuestRuns} · 共學 {trend.assistedQuestRuns}
              </div>
            </div>
            <div className="rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-2.5">
              <div className="text-[10px] font-extrabold text-[#065F46]">平均正確率</div>
              <div className="font-display text-lg font-extrabold text-[#047857] tabular-nums">
                {trend.questAvgAccuracyPct !== null ? `${trend.questAvgAccuracyPct}%` : '—'}
              </div>
            </div>
            <div className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2.5">
              <div className="text-[10px] font-extrabold text-[#92400E]">活躍天數／最長連續</div>
              <div className="font-display text-lg font-extrabold text-[#B45309] tabular-nums">
                {trend.activeDays} 天 · {trend.longestStreakInRange}連
              </div>
            </div>
            <div className="rounded-2xl border border-[#E5DFD3] bg-[#FAF7F2] px-3 py-2.5">
              <div className="text-[10px] font-extrabold text-[#57534E]">區間獲得代幣</div>
              <div className="font-display text-lg font-extrabold text-[#1C1917] tabular-nums">
                🪙 {trend.totalTokensEarned}
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-2.5">
              <div className="text-[10px] font-extrabold text-[#1E40AF]">QuestVault 闖關</div>
              <div className="font-display text-lg font-extrabold text-[#1D4ED8] tabular-nums">
                {trend.totalQuestRuns} 關
              </div>
            </div>
            <div className="rounded-2xl border border-[#FBCFE8] bg-[#FDF2F8] px-3 py-2.5">
              <div className="text-[10px] font-extrabold text-[#9D174D]">OneStudy+ 影音＆驗收</div>
              <div className="font-display text-lg font-extrabold text-[#BE185D] tabular-nums">
                {trend.totalExtLessons + trend.extDelayedDoneCount} 次
              </div>
              <div className="text-[10px] font-bold text-[#DB2777]">
                回報 {trend.totalExtLessons} · 驗收 {trend.extDelayedDoneCount}
              </div>
            </div>
            <div className="rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-2.5">
              <div className="text-[10px] font-extrabold text-[#065F46]">QuestVault 均分</div>
              <div className="font-display text-lg font-extrabold text-[#047857] tabular-nums">
                {trend.questAvgAccuracyPct !== null ? `${trend.questAvgAccuracyPct}%` : '—'}
              </div>
            </div>
            <div className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2.5">
              <div className="text-[10px] font-extrabold text-[#92400E]">活躍天數／最長連續</div>
              <div className="font-display text-lg font-extrabold text-[#B45309] tabular-nums">
                {trend.activeDays} 天 · {trend.longestStreakInRange}連
              </div>
            </div>
          </>
        )}
      </div>

      {/* Main Responsive SVG Chart */}
      <FlexibleTrendSvg trend={trend} />

      {/* Subject Breakdown Footer */}
      {(scope === 'onestudy' || scope === 'combined') && extSubjectsWithActivity.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#F3EFE7] text-[11px] font-extrabold text-[#57534E]">
          <span>OneStudy+ 區間科別分布：</span>
          {extSubjectsWithActivity.map((s) => {
            const meta = EXTERNAL_SUBJECT_META[s];
            return (
              <span
                key={s}
                className="rounded-full px-2.5 py-0.5 border"
                style={{
                  backgroundColor: meta.bgHex,
                  color: meta.accentHex,
                  borderColor: meta.borderHex,
                }}
              >
                {meta.emoji} {meta.labelZh} {trend.extBySubject[s]} 堂
              </span>
            );
          })}
        </div>
      )}
      {scope === 'questvault' && trend.totalQuestRuns > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#F3EFE7] text-[11px] font-extrabold text-[#57534E]">
          <span>QuestVault 區間科別分布：</span>
          <span className="rounded-full bg-[#EFF6FF] border border-[#BFDBFE] px-2.5 py-0.5 text-[#1D4ED8]">
            📘 English {trend.questBySubject.english} 關
          </span>
          <span className="rounded-full bg-[#ECFDF5] border border-[#A7F3D0] px-2.5 py-0.5 text-[#047857]">
            🧮 Math {trend.questBySubject.math} 關
          </span>
          <span className="rounded-full bg-[#FDF2F8] border border-[#FBCFE8] px-2.5 py-0.5 text-[#BE185D]">
            🏮 繁體中文 {trend.questBySubject.chinese} 關
          </span>
        </div>
      )}
    </section>
  );
};
