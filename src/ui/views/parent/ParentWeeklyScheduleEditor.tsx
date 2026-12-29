import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { computeReturnTaiwanProgress } from '../../../core/externalCourses';
import { getIsoWeekKey, getNextWeekStartTimestamp, getWeekStartTimestamp } from '../../../core/playerHelpers';
import type {
  SchedulableQuestOption,
  WeeklyScheduleRecap,
} from '../../../core/scheduleGenerator';
import type {
  DifficultyTier,
  PlayerState,
  ScheduleDayIndex,
  SchedulePaceId,
  ScheduleRolloverPolicy,
  SubjectId,
  WeeklySchedule,
  WeeklyScheduleItem,
} from '../../../core/types';
import {
  createScheduleItemId,
  getBaselineTierForSubject,
  getNextIsoWeekKey,
  getScheduledItemCompletion,
  getWeekdayIndex,
  getWeeklyScheduleByKey,
  MAX_ITEMS_PER_WEEKLY_SCHEDULE,
  SCHEDULE_DAY_LABELS,
  SCHEDULE_DAYS,
  SCHEDULE_PACE_CATALOG,
} from '../../../core/weeklySchedule';
import { useDialogA11y } from '../../hooks/useDialogA11y';

interface ParentWeeklyScheduleEditorProps {
  player: PlayerState;
  onSetBaselineTier?: (subjectId: SubjectId, tier: DifficultyTier) => void;
  onSaveWeeklySchedule?: (schedule: WeeklySchedule) => void;
  onDeleteWeeklySchedule?: (weekKey: string) => void;
  onSetRolloverPolicy?: (policy: ScheduleRolloverPolicy) => void;
  onToggleDeferToWeekend?: (weekKey: string, itemId: string) => void;
  onApplyRecommendedPaces?: () => void;
  onOpenOneStudyTab?: () => void;
  /** Incremented by ParentExternalCoursesPanel sync button to switch view to current week */
  focusCurrentWeekSignal?: number;
  externalSyncSummary?: string | null;
}

const SUBJECT_META: Record<SubjectId, { label: string; badgeBg: string; badgeText: string; dot: string }> = {
  english: { label: 'English', badgeBg: '#EFF6FF', badgeText: '#1D4ED8', dot: '#2563EB' },
  math: { label: 'Math', badgeBg: '#ECFDF5', badgeText: '#047857', dot: '#059669' },
  chinese: { label: '中文', badgeBg: '#FDF2F8', badgeText: '#BE185D', dot: '#DB2777' },
};

const TIER_PILLS: { tier: DifficultyTier; label: string }[] = [
  { tier: 1, label: 'G2 小二' },
  { tier: 2, label: 'G3 小三' },
  { tier: 3, label: 'G4 小四' },
  { tier: 4, label: 'G5 小五' },
  { tier: 5, label: 'G6 小六' },
];

export const ParentWeeklyScheduleEditor: React.FC<ParentWeeklyScheduleEditorProps> = ({
  player,
  onSetBaselineTier,
  onSaveWeeklySchedule,
  onDeleteWeeklySchedule,
  onSetRolloverPolicy,
  onToggleDeferToWeekend,
  onApplyRecommendedPaces,
  onOpenOneStudyTab,
  focusCurrentWeekSignal = 0,
  externalSyncSummary,
}) => {
  const now = useMemo(() => new Date(), []);
  const currentWeekKey = useMemo(() => getIsoWeekKey(now), [now]);
  const nextWeekKey = useMemo(() => getNextIsoWeekKey(now), [now]);
  const weekday = useMemo(() => getWeekdayIndex(now), [now]);
  const returnTaiwanSummary = useMemo(
    () => (player.returnTaiwanTargetDate ? computeReturnTaiwanProgress(player) : null),
    [player],
  );

  // On Fri–Sun, default to planning Next Week if current week already has a schedule
  const [selectedTarget, setSelectedTarget] = useState<'current' | 'next'>(() => {
    const hasCur = Boolean(getWeeklyScheduleByKey(player, currentWeekKey)?.items.length);
    return weekday >= 5 && hasCur ? 'next' : 'current';
  });
  const targetWeekKey = selectedTarget === 'current' ? currentWeekKey : nextWeekKey;

  const [pace, setPace] = useState<SchedulePaceId>('steady');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'questvault' | 'onestudy'>('all');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [catalog, setCatalog] = useState<SchedulableQuestOption[] | null>(null);
  const [recap, setRecap] = useState<WeeklyScheduleRecap | null>(null);
  const [generatorMod, setGeneratorMod] = useState<
    typeof import('../../../core/scheduleGenerator') | null
  >(null);

  useEffect(() => {
    if (focusCurrentWeekSignal > 0) {
      setSelectedTarget('current');
      setSourceFilter('all');
      if (externalSyncSummary) {
        setStatusMsg(externalSyncSummary);
      }
    }
  }, [focusCurrentWeekSignal, externalSyncSummary]);

  // Add-quest picker modal state
  const [pickerDay, setPickerDay] = useState<ScheduleDayIndex | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState<'all' | SubjectId>('all');
  const [tierFilter, setTierFilter] = useState<0 | DifficultyTier>(0);
  const [onlyIncomplete, setOnlyIncomplete] = useState(true);

  const pickerDialogRef = useDialogA11y<HTMLDivElement>({
    open: pickerDay !== null,
    onClose: () => setPickerDay(null),
  });

  // Lazily load scheduleGenerator so it never pulls heavy subject catalogs into Home entry
  useEffect(() => {
    let active = true;
    void import('../../../core/scheduleGenerator')
      .then((mod) => {
        if (!active) return;
        setGeneratorMod(mod);
        setCatalog(mod.listAllSchedulableQuests(player));
        setRecap(mod.computeWeeklyScheduleRecap(player));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [player]);

  const activeSchedule = useMemo(
    () => getWeeklyScheduleByKey(player, targetWeekKey),
    [player, targetWeekKey],
  );

  useEffect(() => {
    if (activeSchedule?.pace) {
      setPace(activeSchedule.pace);
    }
  }, [activeSchedule?.pace]);

  const weekStartMs = useMemo(() => getWeekStartTimestamp(now), [now]);
  const weekEndMs = useMemo(() => getNextWeekStartTimestamp(now), [now]);

  const sourceCounts = useMemo(() => {
    let questvault = 0;
    let onestudy = 0;
    for (const item of activeSchedule?.items ?? []) {
      if (item.kind === 'external' || item.kind === 'delayed-review') {
        onestudy += 1;
      } else {
        questvault += 1;
      }
    }
    return { all: questvault + onestudy, questvault, onestudy };
  }, [activeSchedule]);

  const itemsByDay = useMemo(() => {
    const map: Record<ScheduleDayIndex, WeeklyScheduleItem[]> = {
      1: [],
      2: [],
      3: [],
      4: [],
      5: [],
    };
    for (const item of activeSchedule?.items ?? []) {
      const isExt = item.kind === 'external' || item.kind === 'delayed-review';
      if (sourceFilter === 'questvault' && isExt) continue;
      if (sourceFilter === 'onestudy' && !isExt) continue;
      map[item.dayIndex].push(item);
    }
    return map;
  }, [activeSchedule, sourceFilter]);

  const scheduledQuestIds = useMemo(
    () => new Set((activeSchedule?.items ?? []).map((i) => i.questSetId)),
    [activeSchedule],
  );

  const filteredCatalog = useMemo(() => {
    if (!catalog) return [];
    const q = searchQuery.trim().toLowerCase();
    return catalog
      .filter((opt) => {
        if (subjectFilter !== 'all' && opt.subjectId !== subjectFilter) return false;
        if (tierFilter !== 0 && opt.tier !== tierFilter) return false;
        if (onlyIncomplete && opt.completed) return false;
        if (q) {
          return (
            opt.title.toLowerCase().includes(q) ||
            opt.categoryZh.toLowerCase().includes(q) ||
            opt.questSetId.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .slice(0, 60);
  }, [catalog, searchQuery, subjectFilter, tierFilter, onlyIncomplete]);

  const handleGenerateSmartSchedule = (
    overrideWeek?: 'current' | 'next',
    includeCarryover = true,
  ) => {
    if (!generatorMod) return;
    const wk =
      overrideWeek === 'next'
        ? nextWeekKey
        : overrideWeek === 'current'
          ? currentWeekKey
          : targetWeekKey;
    if (overrideWeek) setSelectedTarget(overrideWeek);
    const nextSched = generatorMod.generateSmartWeeklySchedule(player, {
      targetWeekKey: wk,
      pace,
      includeCarryoverAndWeaknesses: includeCarryover,
    });
    onSaveWeeklySchedule?.(nextSched);
    setStatusMsg(
      `✅ 已智慧排好 ${wk}（週一～週五共 ${nextSched.items.length} 關）！小朋友首頁「今日任務」會自動照順序顯示並順延未完成項目。`,
    );
  };

  const commitItems = (nextItems: WeeklyScheduleItem[], message?: string) => {
    const nowIso = new Date().toISOString();
    const preservedPolicy = activeSchedule?.rolloverPolicy ?? player.scheduleRolloverPolicy;
    const nextSchedule: WeeklySchedule = {
      weekKey: targetWeekKey,
      pace,
      ...(preservedPolicy ? { rolloverPolicy: preservedPolicy } : {}),
      createdAt: activeSchedule?.createdAt ?? nowIso,
      updatedAt: nowIso,
      items: nextItems.slice(0, MAX_ITEMS_PER_WEEKLY_SCHEDULE),
    };
    onSaveWeeklySchedule?.(nextSchedule);
    if (message) setStatusMsg(message);
  };

  const handleAddQuestToDay = (opt: SchedulableQuestOption) => {
    if (!pickerDay) return;
    const currentItems = activeSchedule?.items ?? [];
    if (currentItems.length >= MAX_ITEMS_PER_WEEKLY_SCHEDULE) {
      setStatusMsg(`每週最多排 ${MAX_ITEMS_PER_WEEKLY_SCHEDULE} 關，請先移除部分關卡再新增。`);
      return;
    }
    const newItem: WeeklyScheduleItem = {
      id: createScheduleItemId(targetWeekKey, opt.questSetId, Date.now() % 100000),
      questSetId: opt.questSetId,
      subjectId: opt.subjectId,
      title: opt.title,
      tag: opt.categoryZh,
      tier: opt.tier,
      dayIndex: pickerDay,
      source: 'parent',
    };
    commitItems(
      [...currentItems, newItem],
      `✅ 已將「${opt.title}」加入 ${SCHEDULE_DAY_LABELS[pickerDay].zh}（享 100% 課表獎勵）！`,
    );
    setPickerDay(null);
  };

  const handleRemoveItem = (itemId: string) => {
    const next = (activeSchedule?.items ?? []).filter((i) => i.id !== itemId);
    commitItems(next);
  };

  const handleMoveItemDay = (itemId: string, delta: -1 | 1) => {
    const next = (activeSchedule?.items ?? []).map((item) => {
      if (item.id !== itemId) return item;
      const targetDay = Math.max(1, Math.min(5, item.dayIndex + delta)) as ScheduleDayIndex;
      const isPriorCarryover = Boolean(item.carriedFromWeekKey || item.source === 'carryover');
      const moved: WeeklyScheduleItem = { ...item, dayIndex: targetDay };
      if (!isPriorCarryover && !item.deferredToWeekend) {
        delete moved.originalDayIndex;
      }
      return moved;
    });
    commitItems(next);
  };

  const totalItems = activeSchedule?.items.length ?? 0;

  return (
    <div className="space-y-5">
      {/* Bonus Idea B: Sunday Evening Weekly Schedule Recap Card */}
      {recap && recap.hasData && (
        <section
          data-testid="parent-weekly-recap-card"
          className="qv-surface rounded-3xl p-5 sm:p-6 space-y-3 border-2 border-[#93C5FD] bg-gradient-to-br from-[#EFF6FF] to-[#F8FAFC]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="h-5 w-5 shrink-0 text-[#2563EB]" />
              <h2 className="font-display text-lg font-extrabold text-[#1C1917]">
                {recap.isLastWeek ? '上週' : '本週'}課表複盤卡（{recap.weekKey}）
              </h2>
            </div>
            {recap.totalItems > 0 && (
              <span className="rounded-full bg-white border border-[#93C5FD] px-3 py-1 text-xs font-extrabold text-[#1D4ED8] tabular-nums">
                達成 {recap.completedItems} / {recap.totalItems} 關（{recap.pct}%）
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-bold text-[#44403C]">
            {recap.unfinishedItems.length > 0 && (
              <div className="rounded-2xl border border-[#BFDBFE] bg-white p-3 space-y-1.5">
                <div className="text-[#1D4ED8] font-extrabold">
                  ↪️ 尚未完成（可自動帶入下週）：{recap.unfinishedItems.length} 關
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {recap.unfinishedItems.slice(0, 4).map((it) => (
                    <span
                      key={it.id}
                      className="rounded-lg bg-[#EFF6FF] px-2 py-0.5 text-[11px] font-bold text-[#1E40AF]"
                    >
                      {it.title}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {recap.weakestQuests.length > 0 && (
              <div className="rounded-2xl border border-[#FDE68A] bg-white p-3 space-y-1.5">
                <div className="text-[#B45309] font-extrabold">
                  🩺 近 7 天正確率較低（建議安排複習）：
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {recap.weakestQuests.map((w) => (
                    <span
                      key={w.questSetId}
                      className="rounded-lg bg-[#FFFBEB] px-2 py-0.5 text-[11px] font-bold text-[#92400E]"
                    >
                      {w.title} ({w.accuracyPct}%)
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-xs font-semibold text-[#57534E]">
              {recap.totalItems > 0
                ? `準時完成 ${recap.onTimeCount} 關・順延補完 ${recap.carryoverDoneCount} 關`
                : '系統已偵測近 7 天弱項，可直接帶入下週課表優先補強。'}
            </span>
            <button
              type="button"
              onClick={() => handleGenerateSmartSchedule('next', true)}
              disabled={!generatorMod}
              className="qv-arcade-btn inline-flex items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#2563EB] px-4 py-2 font-display text-xs sm:text-sm font-extrabold text-white disabled:opacity-50"
              style={{ borderBottomColor: '#1E3A8A' }}
            >
              <Sparkles className="h-4 w-4" />
              <span>帶入未完成與弱項，智慧排下週課表</span>
            </button>
          </div>
        </section>
      )}

      {/* Subject Baseline Grade Selector (Anti-Farming & Spiral Path Anchor) */}
      <section
        data-testid="parent-baseline-tier-section"
        className="qv-surface rounded-3xl p-5 sm:p-6 space-y-4 border-2 border-[#A7F3D0] bg-[#F7FEF9]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5 shrink-0 text-[#059669]" />
            <h2 className="font-display text-lg font-extrabold text-[#1C1917]">
              分科基準年級（循序路徑 ＋ 防刷低年級代幣）
            </h2>
          </div>
        </div>
        <p className="text-xs sm:text-sm font-semibold text-[#57534E]">
          英文、數學、中文可分開設定基準年級。符合基準年級享 <strong>100%</strong>（往上跳級 <strong>120%</strong>）、低 1 級為 <strong>30% 暖身</strong>（每日共享上限 25 幣）、低 2 級以上為<strong>純熱身練習 (+0 幣)</strong>；但<strong>排進本週課表的補強關永遠享 100%</strong>！
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {(['english', 'math', 'chinese'] as const).map((subj) => {
            const baseline = getBaselineTierForSubject(player, subj);
            const meta = SUBJECT_META[subj];
            return (
              <div
                key={subj}
                className="rounded-2xl border-2 border-[#E5DFD3] bg-white p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-display text-sm font-extrabold text-[#1C1917]">
                    {meta.label} 基準年級
                  </span>
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[11px] font-extrabold"
                    style={{ backgroundColor: meta.badgeBg, color: meta.badgeText }}
                  >
                    目前 G{baseline + 1}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {TIER_PILLS.map((tp) => {
                    const active = baseline === tp.tier;
                    return (
                      <button
                        key={tp.tier}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onSetBaselineTier?.(subj, tp.tier)}
                        className={`qv-btn rounded-xl border-2 px-2.5 py-1.5 text-xs font-extrabold transition-colors ${
                          active
                            ? 'border-[#1C1917] bg-[#ECFDF5] text-[#065F46]'
                            : 'border-[#E7E2D8] bg-[#FAF7F2] text-[#57534E] hover:border-[#A8A29E]'
                        }`}
                      >
                        {tp.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Mon–Fri Weekly Schedule Builder */}
      <section
        data-testid="parent-weekly-schedule-section"
        className="qv-surface rounded-3xl p-5 sm:p-6 space-y-4 border-2 border-[#1C1917] bg-white"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5 shrink-0 text-[#2563EB]" />
            <h2 className="font-display text-lg font-extrabold text-[#1C1917]">
              每週星期課表排課器（週一～週五 · 未完成自動順延）
            </h2>
          </div>
          <div className="inline-flex rounded-2xl border-2 border-[#E5DFD3] bg-[#F3EFE7] p-1">
            <button
              type="button"
              onClick={() => setSelectedTarget('current')}
              className={`qv-btn rounded-xl px-3 py-1.5 text-xs font-extrabold transition-colors ${
                selectedTarget === 'current'
                  ? 'bg-[#1C1917] text-white'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              本週（{currentWeekKey}）
            </button>
            <button
              type="button"
              onClick={() => setSelectedTarget('next')}
              className={`qv-btn rounded-xl px-3 py-1.5 text-xs font-extrabold transition-colors ${
                selectedTarget === 'next'
                  ? 'bg-[#2563EB] text-white'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              下週（{nextWeekKey}）
            </button>
          </div>
        </div>

        {/* Pace templates + One-click Smart Generate */}
        <div className="rounded-2xl border-2 border-[#E5DFD3] bg-[#FAF7F2] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-extrabold text-[#1C1917]">
              選擇學習節奏，一鍵自動依基準年級排好下週順序：
            </span>
            <span className="text-xs font-extrabold text-[#57534E] tabular-nums">
              已排 {totalItems} / {MAX_ITEMS_PER_WEEKLY_SCHEDULE} 關
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {SCHEDULE_PACE_CATALOG.map((p) => {
              const selected = pace === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setPace(p.id)}
                  className={`qv-btn rounded-2xl border-2 p-3 text-left transition-colors ${
                    selected
                      ? 'border-[#1C1917] bg-[#EFF6FF]'
                      : 'border-[#E5DFD3] bg-white hover:border-[#A8A29E]'
                  }`}
                >
                  <div className="font-display text-sm font-extrabold text-[#1C1917]">
                    {p.emoji} {p.labelZh}
                  </div>
                  <div className="text-[11px] font-semibold text-[#57534E] mt-0.5">
                    {p.subtitleZh}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              data-testid="smart-generate-schedule-btn"
              onClick={() => handleGenerateSmartSchedule(undefined, true)}
              disabled={!generatorMod}
              className="qv-arcade-btn inline-flex items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#16A34A] px-4 py-2.5 font-display text-xs sm:text-sm font-extrabold text-white disabled:opacity-50"
              style={{ borderBottomColor: '#166534' }}
            >
              <Sparkles className="h-4 w-4" />
              <span>
                一鍵智慧排好{selectedTarget === 'current' ? '本週' : '下週'}課表
              </span>
            </button>
            {totalItems > 0 && (
              <button
                type="button"
                onClick={() => {
                  onDeleteWeeklySchedule?.(targetWeekKey);
                  setStatusMsg(`已清除 ${targetWeekKey} 課表（首頁將改用自動循序推薦）。`);
                }}
                className="qv-btn inline-flex items-center gap-1.5 rounded-2xl border-2 border-[#E5DFD3] bg-white px-3.5 py-2 text-xs font-extrabold text-[#DC2626] hover:border-[#FCA5A5]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>清空這週課表</span>
              </button>
            )}
          </div>
          {/* Rollover Policy & Weekend Buffer Switch */}
          {onSetRolloverPolicy && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E5DFD3]">
              <div className="text-[11px] font-extrabold text-[#57534E]">
                ⏳ 平日未完成課程順延方式：
              </div>
              <div className="inline-flex flex-wrap gap-1.5">
                {(
                  [
                    {
                      id: 'next-day' as const,
                      label: '⏳ 順延至隔天（標註原訂週幾，週末補完）',
                    },
                    {
                      id: 'weekend-buffer' as const,
                      label: '🌴 直接進週末緩衝區（隔天不加壓）',
                    },
                  ] as const
                ).map((opt) => {
                  const activePolicy =
                    activeSchedule?.rolloverPolicy ?? player.scheduleRolloverPolicy ?? 'next-day';
                  const selected = activePolicy === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`rollover-policy-${opt.id}`}
                      aria-pressed={selected}
                      onClick={() => {
                        onSetRolloverPolicy(opt.id);
                        setStatusMsg(
                          opt.id === 'weekend-buffer'
                            ? '已切換為「直接進週末緩衝區」：平日沒做完的課不會擠到隔天，會自動集中在週六～週日補完！'
                            : '已切換為「順延至隔天」：平日未完成的課會加上「原訂週幾・已順延」標籤，並可隨時單課移到週末緩衝。',
                        );
                      }}
                      className={`rounded-xl border-2 px-2.5 py-1 text-[11px] font-extrabold transition-colors ${
                        selected
                          ? 'border-[#1C1917] bg-[#1C1917] text-white'
                          : 'border-[#E5DFD3] bg-white text-[#57534E] hover:bg-[#FAF7F2]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {returnTaiwanSummary &&
          returnTaiwanSummary.remainingLessons > 0 &&
          returnTaiwanSummary.effectiveStudyWeeks !== null && (
            <div
              data-testid="planner-return-taiwan-alert"
              className={`rounded-2xl border-2 px-4 py-3 flex flex-wrap items-center justify-between gap-2.5 ${
                returnTaiwanSummary.paceStatus === 'behind'
                  ? 'border-[#FCA5A5] bg-[#FEF2F2] text-[#991B1B]'
                  : returnTaiwanSummary.paceStatus === 'ahead'
                    ? 'border-[#86EFAC] bg-[#ECFDF5] text-[#065F46]'
                    : 'border-[#93C5FD] bg-[#EFF6FF] text-[#1E40AF]'
              }`}
            >
              <div className="space-y-0.5 text-xs font-extrabold">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span>
                    {returnTaiwanSummary.paceStatus === 'behind'
                      ? '🚨 返台排課警示：'
                      : returnTaiwanSummary.paceStatus === 'ahead'
                        ? '🚀 返台排課超前：'
                        : '🎯 返台排課節奏：'}
                  </span>
                  <span>
                    距離 {returnTaiwanSummary.targetDate} 有效排課剩{' '}
                    {returnTaiwanSummary.effectiveStudyWeeks} 週（已扣假期與返台前{' '}
                    {returnTaiwanSummary.bufferMeta.preMoveBufferWeeks} 週緩衝）
                  </span>
                </div>
                <div className="text-[11px] font-bold opacity-90">
                  剩餘 {returnTaiwanSummary.remainingLessons} 堂 → 建議每週共排 OneStudy+{' '}
                  <strong>{returnTaiwanSummary.totalRecommendedWeeklySlots} 堂</strong>（
                  {returnTaiwanSummary.bySubject
                    .filter((s) => s.remainingLessons > 0)
                    .map((s) => `${s.labelZh} ${s.recommendedWeeklySlot}`)
                    .join('、')}
                  ）
                  {returnTaiwanSummary.paceStatus === 'behind' &&
                  (returnTaiwanSummary.weeksAheadOrBehind === null ||
                    returnTaiwanSummary.weeksAheadOrBehind >= -1.5) ? (
                    <>
                      {' · '}
                      優先補強低於基準線科目：
                      {returnTaiwanSummary.bySubject
                        .filter((s) => s.status === 'behind')
                        .map((s) => s.labelZh)
                        .join('、') || '請檢視各科進度'}
                    </>
                  ) : returnTaiwanSummary.weeksAheadOrBehind !== null ? (
                    <>
                      {' · '}
                      {returnTaiwanSummary.weeksAheadOrBehind < -1.5
                        ? `目前設定速度約落後 ${Math.abs(Math.round(returnTaiwanSummary.weeksAheadOrBehind))} 週`
                        : returnTaiwanSummary.weeksAheadOrBehind >= 3
                          ? `目前設定速度超前約 ${Math.round(returnTaiwanSummary.weeksAheadOrBehind)} 週`
                          : '目前設定節奏準時達標'}
                    </>
                  ) : null}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {onApplyRecommendedPaces && returnTaiwanSummary.hasCourses && (
                  <button
                    type="button"
                    onClick={() => {
                      onApplyRecommendedPaces();
                      setStatusMsg(
                        '✨ 已依返台有效週數自動調整各科 OneStudy+ 每週建議堂數，點上方「一鍵智慧排好課表」即可套用！',
                      );
                    }}
                    className="qv-btn shrink-0 rounded-xl border-2 border-[#1C1917] bg-white px-3 py-1.5 text-[11px] font-extrabold text-[#1C1917]"
                  >
                    ✨ 套用建議節奏
                  </button>
                )}
                {onOpenOneStudyTab && (
                  <button
                    type="button"
                    onClick={onOpenOneStudyTab}
                    data-testid="planner-jump-onestudy-btn"
                    className="qv-btn shrink-0 rounded-xl border border-[#1C1917]/25 bg-white/90 px-3 py-1.5 text-[11px] font-extrabold text-[#1C1917]"
                  >
                    📺 管理 OneStudy+ 課表 →
                  </button>
                )}
              </div>
            </div>
          )}

        {statusMsg && (
          <div
            data-testid="weekly-schedule-status-banner"
            className="rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-2.5 text-xs font-extrabold text-[#065F46]"
          >
            {statusMsg}
          </div>
        )}

        {/* Quick Source Filter Pills (All / QuestVault / OneStudy+) */}
        <div
          data-testid="schedule-source-filter-bar"
          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E5DFD3] bg-[#FAF7F2] px-3.5 py-2"
        >
          <span className="text-[11px] font-extrabold text-[#57534E]">
            🔍 篩選課表來源（檢視用，小朋友首頁仍會整合為一份今日清單）：
          </span>
          <div className="inline-flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all' as const, label: `全部 (${sourceCounts.all})` },
                { id: 'questvault' as const, label: `🎮 QuestVault (${sourceCounts.questvault})` },
                { id: 'onestudy' as const, label: `📺 OneStudy+ (${sourceCounts.onestudy})` },
              ] as const
            ).map((pill) => {
              const active = sourceFilter === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  data-testid={`schedule-source-filter-${pill.id}`}
                  aria-pressed={active}
                  onClick={() => setSourceFilter(pill.id)}
                  className={`qv-btn rounded-xl border-2 px-2.5 py-1 text-[11px] font-extrabold transition-colors ${
                    active
                      ? pill.id === 'onestudy'
                        ? 'border-[#6D28D9] bg-[#F5F3FF] text-[#5B21B6]'
                        : pill.id === 'questvault'
                          ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1E40AF]'
                          : 'border-[#1C1917] bg-[#1C1917] text-white'
                      : 'border-[#E5DFD3] bg-white text-[#57534E] hover:bg-white/80'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Mon–Fri 5-Day Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          {SCHEDULE_DAYS.map((day) => {
            const dayItems = itemsByDay[day];
            const isTodayColumn = selectedTarget === 'current' && weekday === day;
            const effectivePolicy =
              activeSchedule?.rolloverPolicy ?? player.scheduleRolloverPolicy ?? 'next-day';
            const isPastDay = selectedTarget === 'current' && (weekday >= 6 || day < weekday);
            return (
              <div
                key={day}
                data-testid={`schedule-day-col-${day}`}
                className={`rounded-2xl border-2 p-3 flex flex-col justify-between gap-2.5 ${
                  isTodayColumn
                    ? 'border-[#2563EB] bg-[#F8FBFF]'
                    : 'border-[#E5DFD3] bg-[#FAF7F2]/60'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-extrabold text-[#1C1917]">
                      {SCHEDULE_DAY_LABELS[day].zh}
                    </span>
                    {isTodayColumn && (
                      <span className="rounded-full bg-[#2563EB] px-2 py-0.5 text-[10px] font-extrabold text-white">
                        今天
                      </span>
                    )}
                  </div>

                  {dayItems.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-[#D6D3D1] bg-white/70 p-2.5 text-[11px] font-semibold text-[#78716C] text-center">
                      {sourceFilter === 'all' ? '尚未安排關卡' : '此篩選下無項目'}
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {dayItems.map((item) => {
                        const subj = SUBJECT_META[item.subjectId];
                        const status =
                          selectedTarget === 'current'
                            ? getScheduledItemCompletion(item, player, weekStartMs, weekEndMs)
                            : { done: false, assisted: false };
                        const origDayLabel =
                          SCHEDULE_DAY_LABELS[item.originalDayIndex ?? item.dayIndex]?.shortZh ??
                          `週${item.dayIndex}`;
                        const isPriorWeekRollover = Boolean(
                          item.carriedFromWeekKey || item.source === 'carryover',
                        );
                        const isDeferred = Boolean(item.deferredToWeekend && !status.done);
                        const isRolledOverToday = Boolean(
                          !status.done && !isDeferred && isPastDay,
                        );
                        return (
                          <div
                            key={item.id}
                            className={`rounded-xl border p-2.5 space-y-1.5 ${
                              status.done
                                ? 'border-[#A7F3D0] bg-[#ECFDF5]'
                                : isDeferred
                                  ? 'border-[#86EFAC] bg-[#F0FDF4]'
                                  : isRolledOverToday
                                    ? 'border-[#FCD34D] bg-[#FFFBEB]'
                                    : 'border-[#E5DFD3] bg-white'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-1.5">
                              <span
                                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold"
                                style={{ backgroundColor: subj.badgeBg, color: subj.badgeText }}
                              >
                                <span
                                  className="h-1.5 w-1.5 rounded-full"
                                  style={{ backgroundColor: subj.dot }}
                                />
                                {subj.label}
                              </span>
                              {status.done && (
                                <CheckCircle2
                                  className="h-4 w-4 shrink-0 text-[#059669]"
                                  aria-label="已完成"
                                />
                              )}
                            </div>

                            {/* Explicit Rollover / Weekend Buffer Provenance Badges */}
                            {!status.done && (isPriorWeekRollover || isDeferred || isRolledOverToday) && (
                              <div className="flex flex-wrap gap-1">
                                {isPriorWeekRollover && (
                                  <span className="rounded-full border border-[#FDBA74] bg-[#FFF7ED] px-1.5 py-0.5 text-[10px] font-extrabold text-[#C2410C]">
                                    🔁 上週順延（原{origDayLabel}）
                                  </span>
                                )}
                                {isDeferred ? (
                                  <span className="rounded-full border border-[#86EFAC] bg-[#DCFCE7] px-1.5 py-0.5 text-[10px] font-extrabold text-[#15803D]">
                                    🌴 已移至週末緩衝
                                  </span>
                                ) : isRolledOverToday ? (
                                  <span className="rounded-full border border-[#FCD34D] bg-[#FEF3C7] px-1.5 py-0.5 text-[10px] font-extrabold text-[#B45309]">
                                    {weekday >= 6 || effectivePolicy === 'weekend-buffer'
                                      ? '🌴 待週末緩衝補完'
                                      : `⏳ 未完成・已順延`}
                                  </span>
                                ) : null}
                              </div>
                            )}

                            <div className="font-display text-xs font-extrabold text-[#1C1917] leading-snug">
                              {item.title}
                            </div>
                            {item.tag && (
                              <div className="text-[10px] font-bold text-[#78716C]">
                                {item.tag}
                              </div>
                            )}
                            <div className="flex items-center justify-between gap-0.5 pt-1 border-t border-[#F3EFE7]">
                              <div className="inline-flex items-center gap-0.5 min-w-0">
                                <button
                                  type="button"
                                  disabled={day === 1}
                                  onClick={() => handleMoveItemDay(item.id, -1)}
                                  aria-label={`把 ${item.title} 移到前一天`}
                                  className="qv-btn shrink-0 rounded-lg border border-[#E5DFD3] bg-[#FAF7F2] p-1 text-[#57534E] disabled:opacity-30"
                                >
                                  <ArrowLeft className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={day === 5}
                                  onClick={() => handleMoveItemDay(item.id, 1)}
                                  aria-label={`把 ${item.title} 移到後一天`}
                                  className="qv-btn shrink-0 rounded-lg border border-[#E5DFD3] bg-[#FAF7F2] p-1 text-[#57534E] disabled:opacity-30"
                                >
                                  <ArrowRight className="h-3 w-3" />
                                </button>
                                {!status.done && onToggleDeferToWeekend && (
                                  <button
                                    type="button"
                                    data-testid={`defer-weekend-btn-${item.id}`}
                                    title={isDeferred ? '移回原訂平日' : '先移到週末緩衝區補完'}
                                    onClick={() => onToggleDeferToWeekend(targetWeekKey, item.id)}
                                    className={`qv-btn shrink-0 whitespace-nowrap rounded-lg border px-1.5 py-0.5 text-[10px] font-extrabold ${
                                      isDeferred
                                        ? 'border-[#86EFAC] bg-[#DCFCE7] text-[#15803D]'
                                        : 'border-[#E5DFD3] bg-[#FAF7F2] text-[#57534E] hover:border-[#86EFAC]'
                                    }`}
                                  >
                                    {isDeferred ? '↩平日' : '🌴週末'}
                                  </button>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => handleRemoveItem(item.id)}
                                aria-label={`移除 ${item.title}`}
                                className="qv-btn shrink-0 rounded-lg p-1 text-[#A8A29E] hover:text-[#DC2626]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setPickerDay(day);
                  }}
                  className="qv-btn w-full inline-flex items-center justify-center gap-1 rounded-xl border-2 border-dashed border-[#CBD5E1] bg-white py-2 text-xs font-extrabold text-[#2563EB] hover:border-[#2563EB]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>加關卡</span>
                </button>
              </div>
            );
          })}
        </div>

        {/* Dedicated Sat–Sun Weekend Buffer Zone */}
        {(() => {
          const allTargetItems = activeSchedule?.items ?? [];
          const effectivePolicy =
            activeSchedule?.rolloverPolicy ?? player.scheduleRolloverPolicy ?? 'next-day';
          const bufferItems = allTargetItems.filter((it) => {
            const st =
              selectedTarget === 'current'
                ? getScheduledItemCompletion(it, player, weekStartMs, weekEndMs)
                : { done: false };
            if (st.done) return false;
            if (it.deferredToWeekend) return true;
            if (selectedTarget === 'current') {
              if (weekday >= 6) return true;
              if (effectivePolicy === 'weekend-buffer' && it.dayIndex < weekday) return true;
            }
            return false;
          });
          return (
            <div
              data-testid="weekend-buffer-zone"
              className="rounded-2xl border-2 border-[#BBF7D0] bg-[#F0FDF4]/80 p-3.5 sm:p-4 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-display text-sm font-extrabold text-[#15803D]">
                  🌴 週末緩衝補完區（週六～週日）· 目前待補 {bufferItems.length} 關
                </div>
                <span className="text-[11px] font-bold text-[#166534]">
                  週六／週日首頁自動切換為「週末緩衝補完日」，補完就不會堆積進下週！
                </span>
              </div>
              {bufferItems.length === 0 ? (
                <p className="text-xs font-semibold text-[#166534]/80">
                  目前沒有堆積到週末的未完成任務！平日若有臨時忙碌的一天，隨時點任一關卡上的「🌴 週末」就能移來這裡緩衝。
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {bufferItems.map((it) => {
                    const origLabel =
                      SCHEDULE_DAY_LABELS[it.originalDayIndex ?? it.dayIndex]?.shortZh ??
                      `週${it.dayIndex}`;
                    return (
                      <div
                        key={it.id}
                        className="inline-flex items-center gap-2 rounded-xl border border-[#86EFAC] bg-white px-3 py-1.5 text-xs font-extrabold text-[#1C1917]"
                      >
                        <span className="rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[10px] text-[#15803D]">
                          原訂{origLabel}
                        </span>
                        <span>{it.title}</span>
                        {it.deferredToWeekend && onToggleDeferToWeekend && (
                          <button
                            type="button"
                            onClick={() => onToggleDeferToWeekend(targetWeekKey, it.id)}
                            className="rounded-lg border border-[#E5DFD3] bg-[#FAF7F2] px-1.5 py-0.5 text-[10px] font-extrabold text-[#57534E] hover:text-[#1C1917]"
                          >
                            ↩ 移回平日
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}
      </section>

      {/* Accessible Quest Picker Modal */}
      {pickerDay !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPickerDay(null);
          }}
        >
          <div
            ref={pickerDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="schedule-picker-title"
            className="w-full max-w-2xl max-h-[85vh] overflow-hidden rounded-3xl border-2 border-[#1C1917] bg-white shadow-2xl flex flex-col"
          >
            <div className="flex items-center justify-between gap-2 border-b-2 border-[#F3EFE7] px-5 py-4 bg-[#FAF7F2]">
              <div>
                <h3
                  id="schedule-picker-title"
                  className="font-display text-base sm:text-lg font-extrabold text-[#1C1917]"
                >
                  新增關卡到 {SCHEDULE_DAY_LABELS[pickerDay].zh}（{targetWeekKey}）
                </h3>
                <p className="text-xs font-semibold text-[#57534E]">
                  可自由搜尋任何年級或自訂生字；排入課表的關卡一律享 100% 完整獎勵！
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerDay(null)}
                aria-label="關閉選單"
                className="qv-btn rounded-xl border border-[#E5DFD3] bg-white p-2 text-[#57534E]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-4 border-b border-[#F3EFE7] space-y-2.5">
              <div className="relative">
                <Search className="h-4 w-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="搜尋單元名稱、分類或自訂生字（例如：Fractions、改錯字、Spelling）..."
                  className="w-full rounded-xl border-2 border-[#E5DFD3] bg-[#FAF7F2] pl-9 pr-3 py-2 text-sm font-bold text-[#1C1917] focus:border-[#2563EB] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(['all', 'english', 'math', 'chinese'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSubjectFilter(s)}
                    className={`qv-btn rounded-lg px-2.5 py-1 text-xs font-extrabold ${
                      subjectFilter === s
                        ? 'bg-[#1C1917] text-white'
                        : 'bg-[#F3EFE7] text-[#57534E]'
                    }`}
                  >
                    {s === 'all' ? '全部科目' : SUBJECT_META[s].label}
                  </button>
                ))}
                <span className="mx-1 text-[#D6D3D1]">|</span>
                {([0, 1, 2, 3, 4, 5] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTierFilter(t)}
                    className={`qv-btn rounded-lg px-2.5 py-1 text-xs font-extrabold ${
                      tierFilter === t
                        ? 'bg-[#2563EB] text-white'
                        : 'bg-[#F3EFE7] text-[#57534E]'
                    }`}
                  >
                    {t === 0 ? '全部年級' : `G${t + 1}`}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setOnlyIncomplete((v) => !v)}
                  className={`qv-btn ml-auto rounded-lg px-2.5 py-1 text-xs font-extrabold border ${
                    onlyIncomplete
                      ? 'border-[#059669] bg-[#ECFDF5] text-[#047857]'
                      : 'border-[#E5DFD3] bg-white text-[#57534E]'
                  }`}
                >
                  {onlyIncomplete ? '✓ 只看未完成' : '顯示全部（含已過關）'}
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {filteredCatalog.length === 0 ? (
                <p className="py-8 text-center text-sm font-bold text-[#78716C]">
                  找不到符合條件的關卡，請放寬篩選條件再試試。
                </p>
              ) : (
                filteredCatalog.map((opt) => {
                  const alreadyInWeek = scheduledQuestIds.has(opt.questSetId);
                  const subj = SUBJECT_META[opt.subjectId];
                  return (
                    <div
                      key={opt.questSetId}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-[#E5DFD3] bg-white px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className="rounded-full px-2 py-0.5 text-[10px] font-extrabold"
                            style={{ backgroundColor: subj.badgeBg, color: subj.badgeText }}
                          >
                            {opt.categoryZh}
                          </span>
                          {opt.completed && (
                            <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-extrabold text-[#047857]">
                              已通關
                            </span>
                          )}
                          {alreadyInWeek && (
                            <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-extrabold text-[#B45309]">
                              本週已排
                            </span>
                          )}
                        </div>
                        <div className="font-display text-sm font-extrabold text-[#1C1917] truncate mt-0.5">
                          {opt.title}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={alreadyInWeek}
                        onClick={() => handleAddQuestToDay(opt)}
                        className={`qv-btn shrink-0 inline-flex items-center gap-1 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold ${
                          alreadyInWeek
                            ? 'border-[#D6D3D1] bg-[#F3EFE7] text-[#78716C] cursor-not-allowed'
                            : 'border-[#1C1917] bg-[#2563EB] text-white'
                        }`}
                      >
                        {alreadyInWeek ? (
                          <span>✓ 已排入</span>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" />
                            <span>加入</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
