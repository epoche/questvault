import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ClipboardPlus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { getLocalDateKey } from '../../core/date';
import type {
  PlayerState,
  SpellingExamPlan,
  SpellingExamScopeMode,
} from '../../core/types';
import { computeSpellingExamSnapshot } from '../../subjects/english/spellingExamEngine';
import {
  addDaysToSpellingDateKey,
  isValidSpellingDateKey,
} from '../../subjects/english/spellingStateHelpers';
import { useDialogA11y } from '../hooks/useDialogA11y';

interface SpellingExamSetupModalProps {
  open: boolean;
  player: PlayerState;
  preselectedCustomSetId?: string | null;
  onClose: () => void;
  onSavePlan: (plan: SpellingExamPlan) => void;
  onClearPlan?: () => void;
  onOpenCompetitionListImporter?: () => void;
}

const SCOPE_OPTIONS: ReadonlyArray<{
  id: SpellingExamScopeMode;
  label: string;
  desc: string;
}> = [
  { id: 'one-bee', label: '🐝 One Bee (160 詞)', desc: '小二～小三基礎賽程' },
  { id: 'one-two-bee', label: '🐝🐝 One + Two Bee (360 詞)', desc: '小四校內賽最常見範圍' },
  { id: 'all-builtin', label: '🏆 內建全部三級 (460 詞)', desc: '含 Three Bee 區域決賽難詞' },
  { id: 'custom-list', label: '📋 學校官方比賽字表', desc: '只針對匯入的學校名單排程' },
  { id: 'combined', label: '🔀 內建分級＋學校字表合併', desc: '同時涵蓋學校名單與內建詞庫' },
];

const BUFFER_OPTIONS = [3, 5, 7, 10] as const;
const STUDY_DAYS_OPTIONS: readonly (4 | 5 | 6)[] = [4, 5, 6];
const DAILY_CAP_OPTIONS = [10, 15, 20, 25, 30] as const;

/**
 * Sandbox-safe modal (zero HTML form tags) for configuring a date-bound Spelling Bee
 * competition countdown, target word universe (built-in Bee levels and/or 3–500 word school lists),
 * taper review buffer, weekly practice frequency, and Mission Board integration.
 */
export const SpellingExamSetupModal: React.FC<SpellingExamSetupModalProps> = ({
  open,
  player,
  preselectedCustomSetId = null,
  onClose,
  onSavePlan,
  onClearPlan,
  onOpenCompetitionListImporter,
}) => {
  const todayKey = getLocalDateKey();
  const defaultExamDate = useMemo(() => addDaysToSpellingDateKey(todayKey, 28), [todayKey]);

  const [title, setTitle] = useState('School Spelling Bee');
  const [examDate, setExamDate] = useState(defaultExamDate);
  const [scopeMode, setScopeMode] = useState<SpellingExamScopeMode>('one-two-bee');
  const [builtInLevels, setBuiltInLevels] = useState<('one-bee' | 'two-bee' | 'three-bee')[]>([
    'one-bee',
    'two-bee',
  ]);
  const [selectedCustomIds, setSelectedCustomIds] = useState<string[]>([]);
  const [taperBufferDays, setTaperBufferDays] = useState<number>(5);
  const [studyDaysPerWeek, setStudyDaysPerWeek] = useState<4 | 5 | 6>(5);
  const [dailyWordCap, setDailyWordCap] = useState<number>(15);
  const [autoScheduleInMissions, setAutoScheduleInMissions] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const savingRef = useRef(false);
  const customSets = player.customSpellingSets ?? [];

  // Hydrate live drafts ONLY when modal opens (never silently fallback to saved values after edits)
  useEffect(() => {
    if (!open) return;
    savingRef.current = false;
    setErrorMsg(null);
    setConfirmClear(false);

    const existing = player.spellingExamPlan;
    if (preselectedCustomSetId) {
      const matched = customSets.find((c) => c.id === preselectedCustomSetId);
      setTitle(existing?.title || matched?.title || 'School Spelling Bee');
      setExamDate(existing?.examDate || defaultExamDate);
      setScopeMode('custom-list');
      setBuiltInLevels(existing?.builtInLevels ?? ['one-bee', 'two-bee']);
      setSelectedCustomIds([preselectedCustomSetId]);
      setTaperBufferDays(existing?.taperBufferDays ?? 5);
      setStudyDaysPerWeek(existing?.studyDaysPerWeek ?? 5);
      setDailyWordCap(existing?.dailyWordCap ?? 15);
      setAutoScheduleInMissions(existing?.autoScheduleInMissions ?? true);
      return;
    }

    if (existing) {
      setTitle(existing.title);
      setExamDate(existing.examDate);
      setScopeMode(existing.scopeMode);
      setBuiltInLevels(existing.builtInLevels ?? ['one-bee', 'two-bee']);
      setSelectedCustomIds(existing.customSetIds ?? []);
      setTaperBufferDays(existing.taperBufferDays);
      setStudyDaysPerWeek(existing.studyDaysPerWeek);
      setDailyWordCap(existing.dailyWordCap ?? 15);
      setAutoScheduleInMissions(existing.autoScheduleInMissions ?? true);
    } else {
      const firstComp = customSets.find((c) => c.kind === 'competition') ?? customSets[0];
      setTitle('Grade 4 School Spelling Bee');
      setExamDate(defaultExamDate);
      setScopeMode(firstComp?.kind === 'competition' ? 'custom-list' : 'one-two-bee');
      setBuiltInLevels(['one-bee', 'two-bee']);
      setSelectedCustomIds(firstComp ? [firstComp.id] : []);
      setTaperBufferDays(5);
      setStudyDaysPerWeek(5);
      setDailyWordCap(15);
      setAutoScheduleInMissions(true);
    }
  }, [open, preselectedCustomSetId]); // eslint-disable-line react-hooks/exhaustive-deps

  const dialogRef = useDialogA11y<HTMLDivElement>({
    open,
    onClose,
  });

  const needsCustomList = scopeMode === 'custom-list' || scopeMode === 'combined';

  const draftPlan: SpellingExamPlan | null = useMemo(() => {
    if (!isValidSpellingDateKey(examDate)) return null;
    const cleanTitle = title.trim().slice(0, 60) || 'School Spelling Bee';
    const existing = player.spellingExamPlan;
    const isSameExistingEvent =
      Boolean(existing) &&
      existing!.examDate === examDate &&
      existing!.title.trim().toLowerCase() === cleanTitle.toLowerCase();
    return {
      title: cleanTitle,
      examDate,
      planStartDate: isSameExistingEvent && existing ? existing.planStartDate : todayKey,
      scopeMode,
      ...(scopeMode === 'combined' ? { builtInLevels } : {}),
      ...(needsCustomList ? { customSetIds: selectedCustomIds } : {}),
      taperBufferDays,
      studyDaysPerWeek,
      dailyWordCap,
      autoScheduleInMissions,
    };
  }, [
    examDate,
    title,
    player.spellingExamPlan,
    todayKey,
    scopeMode,
    builtInLevels,
    needsCustomList,
    selectedCustomIds,
    taperBufferDays,
    studyDaysPerWeek,
    dailyWordCap,
    autoScheduleInMissions,
  ]);

  const livePreviewSnap = useMemo(() => {
    if (!draftPlan) return null;
    return computeSpellingExamSnapshot(
      {
        spellingExamPlan: draftPlan,
        spellingWordFlags: player.spellingWordFlags,
        spellingVerifiedWords: player.spellingVerifiedWords,
        customSpellingSets: player.customSpellingSets,
        spellingExamDailyBonusDateKey: player.spellingExamDailyBonusDateKey,
        spellingExamMilestoneClaimedDates: player.spellingExamMilestoneClaimedDates,
      },
      todayKey,
    );
  }, [
    draftPlan,
    player.spellingWordFlags,
    player.spellingVerifiedWords,
    player.customSpellingSets,
    player.spellingExamDailyBonusDateKey,
    player.spellingExamMilestoneClaimedDates,
    todayKey,
  ]);

  if (!open) return null;

  const toggleCustomId = (id: string) => {
    setSelectedCustomIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const toggleBuiltInLevel = (lvl: 'one-bee' | 'two-bee' | 'three-bee') => {
    setBuiltInLevels((prev) => {
      if (prev.includes(lvl)) {
        return prev.length > 1 ? prev.filter((x) => x !== lvl) : prev;
      }
      return [...prev, lvl];
    });
  };

  const handleSave = () => {
    if (savingRef.current) return;
    if (!draftPlan || !isValidSpellingDateKey(examDate)) {
      setErrorMsg('請選擇有效的比賽日期（YYYY-MM-DD）。');
      return;
    }
    if (!title.trim()) {
      setErrorMsg('請填寫比賽名稱（例如：School Spelling Bee）。');
      return;
    }
    if (needsCustomList && selectedCustomIds.length === 0) {
      setErrorMsg('請至少勾選 1 份學校比賽字表，或先點下方匯入學校字表！');
      return;
    }
    savingRef.current = true;
    setErrorMsg(null);
    onSavePlan(draftPlan);
  };

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Spelling Bee Exam Countdown Setup"
      tabIndex={-1}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1C1917]/55 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-t-3xl sm:rounded-3xl border-2 border-[#1C1917] bg-[#FAF7F2] p-5 sm:p-6 shadow-2xl max-h-[90dvh] overflow-y-auto space-y-4"
        style={{ paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom, 0px))' }}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] border border-[#FDE68A] px-2.5 py-0.5 text-[11px] font-extrabold text-[#92400E] mb-1">
              <CalendarClock className="h-3.5 w-3.5" />
              <span>Spelling Bee 倒數配速 ＆ Exam-Aware SRS</span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#1C1917]">
              🐝 設定 Spelling Bee 備賽倒數計畫
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm font-medium text-[#57534E]">
              設定比賽日期與目標字表後，系統會自動預留考前總複習緩衝期、動態算出每天該練幾個新字與記憶曲線複習字！
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="qv-btn inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border-2 border-[#E5DFD3] bg-white text-[#57534E]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Title & Exam Date */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="spelling-exam-title-input"
              className="block text-xs font-extrabold text-[#44403C] mb-1"
            >
              比賽名稱
            </label>
            <input
              id="spelling-exam-title-input"
              type="text"
              maxLength={60}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setErrorMsg(null);
              }}
              placeholder="例如：Grade 4 School Spelling Bee"
              className="w-full rounded-2xl border-2 border-[#E5DFD3] bg-white px-3.5 py-2.5 text-base font-bold text-[#1C1917] focus:border-[#1C1917] focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="spelling-exam-date-input"
              className="block text-xs font-extrabold text-[#44403C] mb-1"
            >
              比賽日期
            </label>
            <input
              id="spelling-exam-date-input"
              type="date"
              value={examDate}
              onChange={(e) => {
                setExamDate(e.target.value);
                setErrorMsg(null);
              }}
              className="w-full rounded-2xl border-2 border-[#E5DFD3] bg-white px-3.5 py-2.5 text-base font-bold text-[#1C1917] focus:border-[#1C1917] focus:outline-none"
            />
          </div>
        </div>

        {/* Scope Selector */}
        <div className="space-y-2">
          <div className="text-xs font-extrabold text-[#44403C]">考試字表範圍</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {SCOPE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                data-testid={`exam-scope-${opt.id}`}
                aria-pressed={scopeMode === opt.id}
                onClick={() => {
                  setScopeMode(opt.id);
                  setErrorMsg(null);
                }}
                className={`qv-btn rounded-2xl border-2 px-3 py-2 text-left transition-colors ${
                  scopeMode === opt.id
                    ? 'border-[#1C1917] bg-[#FFFBEB] text-[#92400E]'
                    : 'border-[#E5DFD3] bg-white text-[#57534E]'
                }`}
              >
                <div className="text-xs font-extrabold">{opt.label}</div>
                <div className="text-[11px] font-semibold opacity-80">{opt.desc}</div>
              </button>
            ))}
          </div>

          {scopeMode === 'combined' && (
            <div className="rounded-2xl border border-[#E5DFD3] bg-white p-3 space-y-1.5">
              <div className="text-[11px] font-extrabold text-[#44403C]">
                要合併的內建分級：
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(['one-bee', 'two-bee', 'three-bee'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    aria-pressed={builtInLevels.includes(lvl)}
                    onClick={() => toggleBuiltInLevel(lvl)}
                    className={`qv-btn rounded-full border-2 px-3 py-1 text-xs font-extrabold ${
                      builtInLevels.includes(lvl)
                        ? 'border-[#1C1917] bg-[#1C1917] text-white'
                        : 'border-[#E5DFD3] bg-[#FAF8F4] text-[#57534E]'
                    }`}
                  >
                    {lvl === 'one-bee'
                      ? '🐝 One Bee'
                      : lvl === 'two-bee'
                        ? '🐝🐝 Two Bee'
                        : '🐝🐝🐝 Three Bee'}
                  </button>
                ))}
              </div>
            </div>
          )}

          {needsCustomList && (
            <div className="rounded-2xl border-2 border-[#DDD6FE] bg-[#F5F3FF]/60 p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#5B21B6]">
                  勾選已匯入的學校字表（可複選）：
                </span>
                {onOpenCompetitionListImporter && (
                  <button
                    type="button"
                    data-testid="exam-setup-import-custom-btn"
                    onClick={onOpenCompetitionListImporter}
                    className="qv-btn inline-flex items-center gap-1 rounded-xl border border-[#7C3AED] bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#6D28D9]"
                  >
                    <ClipboardPlus className="h-3.5 w-3.5" />
                    <span>＋ 匯入學校比賽大字表</span>
                  </button>
                )}
              </div>
              {customSets.length === 0 ? (
                <p className="text-xs font-semibold text-[#6D28D9]">
                  目前還沒有匯入任何學校字表，請點右上方「＋ 匯入學校比賽大字表」（支援一次貼上最多 500 詞）！
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {customSets.map((cs) => {
                    const active = selectedCustomIds.includes(cs.id);
                    return (
                      <button
                        key={cs.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleCustomId(cs.id)}
                        className={`qv-btn rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold ${
                          active
                            ? 'border-[#6D28D9] bg-[#6D28D9] text-white'
                            : 'border-[#DDD6FE] bg-white text-[#5B21B6]'
                        }`}
                      >
                        {cs.kind === 'competition' ? '🏆 ' : '📋 '}
                        {cs.title} ({cs.words.length} 詞)
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Buffer, Study Days, Daily Comfort Cap */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl border border-[#E5DFD3] bg-white p-3 space-y-1.5">
            <div className="text-xs font-extrabold text-[#44403C]">考前總複習緩衝期</div>
            <div className="flex flex-wrap gap-1">
              {BUFFER_OPTIONS.map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-pressed={taperBufferDays === d}
                  onClick={() => setTaperBufferDays(d)}
                  className={`qv-btn flex-1 min-w-[44px] rounded-xl border px-2 py-1 text-xs font-extrabold ${
                    taperBufferDays === d
                      ? 'border-[#1C1917] bg-[#1C1917] text-white'
                      : 'border-[#E5DFD3] bg-[#FAF8F4] text-[#57534E]'
                  }`}
                >
                  {d} 天
                </button>
              ))}
            </div>
            <p className="text-[10px] font-semibold text-[#78716C]">
              考前最後幾天專攻弱字與模擬賽，不趕新字
            </p>
          </div>

          <div className="rounded-2xl border border-[#E5DFD3] bg-white p-3 space-y-1.5">
            <div className="text-xs font-extrabold text-[#44403C]">每週練習天數</div>
            <div className="flex gap-1">
              {STUDY_DAYS_OPTIONS.map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-pressed={studyDaysPerWeek === d}
                  onClick={() => setStudyDaysPerWeek(d)}
                  className={`qv-btn flex-1 rounded-xl border px-2 py-1 text-xs font-extrabold ${
                    studyDaysPerWeek === d
                      ? 'border-[#1C1917] bg-[#1C1917] text-white'
                      : 'border-[#E5DFD3] bg-[#FAF8F4] text-[#57534E]'
                  }`}
                >
                  {d} 天
                </button>
              ))}
            </div>
            <p className="text-[10px] font-semibold text-[#78716C]">
              預留旅遊／忙日彈性空檔
            </p>
          </div>

          <div className="rounded-2xl border border-[#E5DFD3] bg-white p-3 space-y-1.5">
            <div className="text-xs font-extrabold text-[#44403C]">每日舒適上限</div>
            <div className="flex flex-wrap gap-1">
              {DAILY_CAP_OPTIONS.map((cap) => (
                <button
                  key={cap}
                  type="button"
                  aria-pressed={dailyWordCap === cap}
                  onClick={() => setDailyWordCap(cap)}
                  className={`qv-btn flex-1 min-w-[38px] rounded-xl border px-1.5 py-1 text-xs font-extrabold ${
                    dailyWordCap === cap
                      ? 'border-[#1C1917] bg-[#1C1917] text-white'
                      : 'border-[#E5DFD3] bg-[#FAF8F4] text-[#57534E]'
                  }`}
                >
                  {cap}
                </button>
              ))}
            </div>
            <p className="text-[10px] font-semibold text-[#78716C]">
              約 8–12 分鐘不造成疲乏
            </p>
          </div>
        </div>

        {/* Auto-Schedule Toggle */}
        <button
          type="button"
          data-testid="exam-setup-autoschedule-toggle"
          aria-pressed={autoScheduleInMissions}
          onClick={() => setAutoScheduleInMissions((v) => !v)}
          className={`qv-btn w-full rounded-2xl border-2 px-3.5 py-2.5 flex items-center justify-between gap-3 text-left ${
            autoScheduleInMissions
              ? 'border-[#059669] bg-[#ECFDF5] text-[#065F46]'
              : 'border-[#E5DFD3] bg-white text-[#57534E]'
          }`}
        >
          <div>
            <div className="text-xs sm:text-sm font-extrabold">
              📅 自動排入首頁「今日課表任務（Today&apos;s Missions）」
            </div>
            <div className="text-[11px] font-semibold opacity-85">
              開啟後，孩子每天開 App 一眼就會看到今日 Spelling Bee 備賽配額並計入今日寶箱！
            </div>
          </div>
          <span
            className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-extrabold ${
              autoScheduleInMissions ? 'bg-[#059669] text-white' : 'bg-[#E7E5E4] text-[#57534E]'
            }`}
          >
            {autoScheduleInMissions ? '已開啟' : '關閉'}
          </span>
        </button>

        {/* Live Pacing Preview Card */}
        {livePreviewSnap && (
          <div
            data-testid="exam-setup-live-preview"
            className={`rounded-2xl border-2 p-3.5 space-y-1.5 ${
              livePreviewSnap.dailyQuota.exceedsComfortableCap
                ? 'border-[#F59E0B] bg-[#FFFBEB]'
                : 'border-[#A7F3D0] bg-[#ECFDF5]/80'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold">
              <span className="inline-flex items-center gap-1.5 text-[#1C1917]">
                {livePreviewSnap.dailyQuota.exceedsComfortableCap ? (
                  <AlertTriangle className="h-4 w-4 text-[#D97706]" />
                ) : (
                  <Sparkles className="h-4 w-4 text-[#059669]" />
                )}
                <span>
                  即時配速試算：{livePreviewSnap.totalWords} 詞 ·{' '}
                  {livePreviewSnap.daysUntilExam > 0
                    ? `倒數 ${livePreviewSnap.daysUntilExam} 天`
                    : livePreviewSnap.daysUntilExam === 0
                      ? '今天就是比賽日！'
                      : '此日期已過'}
                </span>
              </span>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-[#1D4ED8] border border-[#BFDBFE] tabular-nums">
                目前備戰度 {livePreviewSnap.readinessPct}%
              </span>
            </div>
            <p className="text-xs font-semibold text-[#44403C]">
              尚有 <strong>{livePreviewSnap.untestedCount}</strong> 個未考新字、
              <strong>{livePreviewSnap.needReviewCount + livePreviewSnap.dueReviewCount}</strong>{' '}
              個不熟／到期複習字。建議每日練習 <strong>{livePreviewSnap.dailyQuota.totalTarget} 詞</strong>
              （新掃約 {livePreviewSnap.dailyQuota.newWordsTarget} 詞＋複習 {livePreviewSnap.dailyQuota.reviewWordsTarget} 詞）
              {livePreviewSnap.dailyQuota.exceedsComfortableCap && (
                <span className="text-[#B45309] font-extrabold">
                  {' '}
                  — 超過目前每日上限 {livePreviewSnap.dailyQuota.comfortableCap} 詞，建議提高每週天數或每日上限！
                </span>
              )}
            </p>
          </div>
        )}

        {errorMsg && (
          <div className="rounded-2xl border-2 border-[#FCA5A5] bg-[#FEF2F2] p-3 text-xs font-extrabold text-[#B91C1C]">
            {errorMsg}
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div>
            {player.spellingExamPlan && onClearPlan && (
              confirmClear ? (
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="exam-setup-confirm-clear"
                    onClick={() => {
                      onClearPlan();
                      onClose();
                    }}
                    className="qv-btn rounded-xl border-2 border-[#DC2626] bg-[#DC2626] px-3 py-1.5 text-xs font-extrabold text-white"
                  >
                    確定停用倒數
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="qv-btn rounded-xl border border-[#E5DFD3] bg-white px-2.5 py-1.5 text-xs font-extrabold text-[#57534E]"
                  >
                    返回
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  data-testid="exam-setup-clear-btn"
                  onClick={() => setConfirmClear(true)}
                  className="qv-btn inline-flex items-center gap-1 rounded-xl border border-[#FECACA] bg-white px-3 py-1.5 text-xs font-extrabold text-[#DC2626]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>封存／停用倒數</span>
                </button>
              )
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="qv-btn min-h-[44px] rounded-2xl border-2 border-[#E5DFD3] bg-white px-4 py-2 text-sm font-extrabold text-[#57534E]"
            >
              取消
            </button>
            <button
              type="button"
              data-testid="exam-setup-save-btn"
              onClick={handleSave}
              className="qv-arcade-btn inline-flex min-h-[46px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#F59E0B] px-5 py-2 font-display text-sm font-extrabold text-[#1C1917]"
              style={{ borderBottomColor: '#B45309' }}
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>儲存備賽計畫！</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
