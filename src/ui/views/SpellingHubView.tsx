import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Filter,
  Gift,
  Mic,
  Printer,
  Settings2,
  Sparkles,
  Stethoscope,
  Target,
  Trash2,
  Trophy,
  Zap,
} from 'lucide-react';
import { getLocalDateKey } from '../../core/date';
import { getQuestRewardPolicy } from '../../core/economy';
import type {
  DifficultyTier,
  PlayerState,
  SpellingExamMilestonePct,
} from '../../core/types';
import {
  computeBeeLevelMastery,
  getGlobalSpellingFlagCounts,
  getSpellingSetMasteryCounts,
  type SpellingDiagnosticMode,
} from '../../subjects/english/spellingDiagnosticEngine';
import { computeSpellingExamSnapshot } from '../../subjects/english/spellingExamEngine';
import {
  getSpellingNeedReviewStats,
  SPELLING_EXAM_MILESTONES,
  SPELLING_EXAM_MILESTONE_REWARDS,
} from '../../subjects/english/spellingStateHelpers';
import { BEE_LEVEL_META, type SpellingBeeLevel } from '../../subjects/english/spellingOrigins';
import {
  ENGLISH_SPELLING_SETS,
  getSpellingItemLookup,
  getSpellingSetsByBeeLevel,
  getSpellingSetsByTier,
} from '../../subjects/english/spellingSets';
import { customSpellingRecordToSet, type SpellingSet } from '../../subjects/english/spellingTypes';
import { QuestCard } from '../components/QuestCard';
import type { SpellingBeeMode } from './SpellingBeeView';

interface SpellingHubViewProps {
  player: PlayerState;
  activeTier: DifficultyTier;
  onStartSpellingSet: (set: SpellingSet, initialMode?: SpellingBeeMode) => void;
  onOpenStudyList: () => void;
  onStartSpellOff: () => void;
  onOpenCustomImporter: (initialKind?: 'weekly' | 'competition') => void;
  onDeleteCustomSet: (id: string) => void;
  onOpenDiagnostic?: (level?: SpellingBeeLevel, mode?: SpellingDiagnosticMode) => void;
  onStartFocusReview?: (levelFilter: 'all' | SpellingBeeLevel) => void;
  onStartMistakeRetest?: (scope: 'today' | 'all') => void;
  onOpenExamSetup?: () => void;
  onStartDailyExamPrep?: () => void;
  onStartMockBee?: () => void;
  onOpenPronouncer?: () => void;
  onOpenPrintPrepSheet?: () => void;
  onClaimExamMilestone?: (milestone: SpellingExamMilestonePct) => void;
  onExit: () => void;
}

type HubFilter = 'grade' | SpellingBeeLevel | 'all';

const BEE_LEVELS: readonly SpellingBeeLevel[] = ['one-bee', 'two-bee', 'three-bee'];

/**
 * Dedicated lazy-loaded Spelling Bee Arena lobby (launched from the Home Hero quick-launch dock).
 * Unifies the 92-set / 460-word Scripps SLSL catalog, date-bound Exam Countdown & Exam-Aware SRS
 * command center, Multi-Voice Computer Pronouncer oral drills, Mock Bee stage, 500-word Official
 * School List importer, Study List handbook, and 90-second Spell-Off tiebreaker.
 */
export const SpellingHubView: React.FC<SpellingHubViewProps> = ({
  player,
  activeTier,
  onStartSpellingSet,
  onOpenStudyList,
  onStartSpellOff,
  onOpenCustomImporter,
  onDeleteCustomSet,
  onOpenDiagnostic,
  onStartFocusReview,
  onStartMistakeRetest,
  onOpenExamSetup,
  onStartDailyExamPrep,
  onStartMockBee,
  onOpenPronouncer,
  onOpenPrintPrepSheet,
  onClaimExamMilestone,
  onExit,
}) => {
  const [hubFilter, setHubFilter] = useState<HubFilter>('grade');
  const [hideCompleted, setHideCompleted] = useState(false);
  const [onlyWeakSets, setOnlyWeakSets] = useState(false);

  const todayKey = getLocalDateKey();
  const completedIdSet = useMemo(
    () => new Set(player.completedSpellingIds ?? []),
    [player.completedSpellingIds],
  );

  const gradeSets = useMemo(() => getSpellingSetsByTier(activeTier), [activeTier]);
  const oneBeeSets = useMemo(() => getSpellingSetsByBeeLevel('one-bee'), []);
  const twoBeeSets = useMemo(() => getSpellingSetsByBeeLevel('two-bee'), []);
  const threeBeeSets = useMemo(() => getSpellingSetsByBeeLevel('three-bee'), []);
  const spellingLookup = useMemo(() => getSpellingItemLookup(), []);

  const globalFlagCounts = useMemo(() => getGlobalSpellingFlagCounts(player), [player]);
  const mistakeStats = useMemo(
    () => getSpellingNeedReviewStats(player, todayKey),
    [player.spellingWordFlags, player.spellingVerifiedWords, todayKey],
  );
  const examSnap = useMemo(
    () => computeSpellingExamSnapshot(player, todayKey),
    [player, todayKey],
  );

  const beeMasteries = useMemo(
    () => ({
      'one-bee': computeBeeLevelMastery('one-bee', player),
      'two-bee': computeBeeLevelMastery('two-bee', player),
      'three-bee': computeBeeLevelMastery('three-bee', player),
    }),
    [player],
  );

  const setMasteryMap = useMemo(() => {
    const map = new Map<string, ReturnType<typeof getSpellingSetMasteryCounts>>();
    for (const sp of ENGLISH_SPELLING_SETS) {
      map.set(sp.id, getSpellingSetMasteryCounts(sp, player));
    }
    return map;
  }, [player]);

  const stats = useMemo(() => {
    const countDone = (sets: readonly SpellingSet[]) =>
      sets.reduce((acc, s) => acc + (completedIdSet.has(s.id) ? 1 : 0), 0);
    const totalSets = ENGLISH_SPELLING_SETS.length;
    const totalWords = ENGLISH_SPELLING_SETS.reduce((acc, s) => acc + s.items.length, 0);
    const doneOne = countDone(oneBeeSets);
    const doneTwo = countDone(twoBeeSets);
    const doneThree = countDone(threeBeeSets);
    const doneSets = doneOne + doneTwo + doneThree;
    const doneWords = ENGLISH_SPELLING_SETS.reduce(
      (acc, s) => acc + (completedIdSet.has(s.id) ? s.items.length : 0),
      0,
    );
    return {
      totalSets,
      totalWords,
      doneSets,
      doneWords,
      doneOne,
      doneTwo,
      doneThree,
      pct: Math.round((doneSets / Math.max(1, totalSets)) * 100),
    };
  }, [completedIdSet, oneBeeSets, twoBeeSets, threeBeeSets]);

  const baseDisplayedSets = useMemo(() => {
    if (hubFilter === 'grade') return gradeSets;
    if (hubFilter === 'one-bee') return oneBeeSets;
    if (hubFilter === 'two-bee') return twoBeeSets;
    if (hubFilter === 'three-bee') return threeBeeSets;
    return ENGLISH_SPELLING_SETS;
  }, [hubFilter, gradeSets, oneBeeSets, twoBeeSets, threeBeeSets]);

  const weakSetsInScopeCount = useMemo(
    () =>
      baseDisplayedSets.reduce(
        (acc, sp) => acc + ((setMasteryMap.get(sp.id)?.needReview ?? 0) > 0 ? 1 : 0),
        0,
      ),
    [baseDisplayedSets, setMasteryMap],
  );

  const displayedSets = useMemo(
    () =>
      baseDisplayedSets.filter((sp) => {
        if (hideCompleted && completedIdSet.has(sp.id)) return false;
        if (onlyWeakSets && (setMasteryMap.get(sp.id)?.needReview ?? 0) === 0) return false;
        return true;
      }),
    [baseDisplayedSets, hideCompleted, onlyWeakSets, completedIdSet, setMasteryMap],
  );

  const customLists = player.customSpellingSets ?? [];

  return (
    <div data-testid="spelling-hub-view" className="space-y-5 pb-10">
      {/* Top Return Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onExit}
          className="qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border-2 border-[#E5DFD3] bg-white px-3.5 py-1.5 text-xs sm:text-sm font-extrabold text-[#57534E]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Home</span>
        </button>

        <div className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-1 text-xs font-extrabold text-[#B45309] tabular-nums">
          <Trophy className="h-3.5 w-3.5 text-[#D97706]" />
          <span>
            {stats.doneSets}/{stats.totalSets} Sets · {stats.doneWords}/{stats.totalWords} Words · ✅{' '}
            {globalFlagCounts.verified} Verified
          </span>
        </div>
      </div>

      {/* Exam Countdown Command Center (or 1-Tap Setup Prompt) */}
      {examSnap ? (
        <section
          data-testid="hub-exam-countdown-card"
          className="rounded-3xl border-3 border-[#1C1917] bg-gradient-to-br from-[#FEF3C7]/85 via-white to-[#EEF2FF]/70 p-4 sm:p-5 shadow-[0_6px_0_#1C1917] space-y-3.5"
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full border border-[#F59E0B] bg-[#FEF3C7] px-2.5 py-0.5 text-[11px] font-extrabold text-[#92400E] tabular-nums">
                  <CalendarClock className="h-3.5 w-3.5" />
                  <span>
                    {examSnap.daysUntilExam > 0
                      ? `倒數 ${examSnap.daysUntilExam} 天 · ${examSnap.plan.examDate}`
                      : examSnap.daysUntilExam === 0
                        ? `🌟 今天就是比賽日！(${examSnap.plan.examDate})`
                        : `🏆 完賽紀錄 (${examSnap.plan.examDate})`}
                  </span>
                </span>
                <span className="rounded-full border border-[#DDD6FE] bg-[#F5F3FF] px-2.5 py-0.5 text-[11px] font-extrabold text-[#6D28D9]">
                  {examSnap.phaseLabelZh}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${
                    examSnap.paceStatus === 'behind'
                      ? 'border-[#FDBA74] bg-[#FFF7ED] text-[#C2410C]'
                      : examSnap.paceStatus === 'ahead' || examSnap.paceStatus === 'completed'
                        ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]'
                        : 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]'
                  }`}
                >
                  {examSnap.paceStatus === 'behind'
                    ? '⚡ 節奏偏緊'
                    : examSnap.paceStatus === 'completed'
                      ? '👑 準備就緒'
                      : examSnap.paceStatus === 'ahead'
                        ? '✨ 超前進度'
                        : '✅ 穩定跟上'}
                </span>
              </div>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#1C1917]">
                🎯 {examSnap.plan.title}
                <span className="ml-2 text-xs sm:text-sm font-bold text-[#57534E]">
                  {examSnap.scopeLabelZh} · {examSnap.totalWords} 詞
                </span>
              </h2>
            </div>

            {onOpenExamSetup && (
              <button
                type="button"
                data-testid="hub-edit-exam-plan"
                onClick={onOpenExamSetup}
                className="qv-btn inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-xl border-2 border-[#E5DFD3] bg-white px-3 py-1 text-xs font-extrabold text-[#57534E]"
              >
                <Settings2 className="h-3.5 w-3.5" />
                <span>調整考期／字表</span>
              </button>
            )}
          </div>

          {/* Honest Readiness Progress Bar + Milestones */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold tabular-nums">
              <span className="text-[#5B21B6]">
                備戰就緒度：{examSnap.readinessPct}%（今日目標 {examSnap.todayProgress.practiced}/{examSnap.dailyQuota.totalTarget} 詞）
              </span>
              <span className="text-[#57534E]">
                ✅ 穩固 {examSnap.freshVerifiedCount} · 🔄 到期 {examSnap.dueReviewCount} · 🟠 不熟{' '}
                {examSnap.needReviewCount} · ⬜ 未考 {examSnap.untestedCount}
              </span>
            </div>
            <div className="relative h-3 w-full overflow-hidden rounded-full bg-[#E7E5E4]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#7C3AED] via-[#2563EB] to-[#059669] transition-all duration-300"
                style={{ width: `${Math.max(examSnap.readinessPct > 0 ? 4 : 0, examSnap.readinessPct)}%` }}
              />
              {examSnap.expectedReadinessPct > 0 && examSnap.expectedReadinessPct < 100 && (
                <div
                  title={`預期進度基準 ${examSnap.expectedReadinessPct}%`}
                  className="absolute top-0 bottom-0 w-0.5 bg-[#1C1917]/75"
                  style={{ left: `${examSnap.expectedReadinessPct}%` }}
                />
              )}
            </div>

            {/* Milestone Strip */}
            <div className="flex flex-wrap items-center gap-1.5">
              {SPELLING_EXAM_MILESTONES.map((ms) => {
                const claimed = examSnap.claimedMilestones.includes(ms);
                const claimable = examSnap.claimableMilestones.includes(ms);
                return claimable && onClaimExamMilestone ? (
                  <button
                    key={ms}
                    type="button"
                    data-testid={`hub-claim-milestone-${ms}`}
                    onClick={() => onClaimExamMilestone(ms)}
                    className="qv-arcade-btn inline-flex items-center gap-1 rounded-full border-2 border-[#1C1917] bg-[#F59E0B] px-2.5 py-0.5 text-[11px] font-extrabold text-[#1C1917] tabular-nums"
                    style={{ borderBottomColor: '#B45309' }}
                  >
                    <Gift className="h-3 w-3" />
                    <span>
                      領 {ms}% (+{SPELLING_EXAM_MILESTONE_REWARDS[ms]})
                    </span>
                  </button>
                ) : (
                  <span
                    key={ms}
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums ${
                      claimed
                        ? 'border-[#34D399] bg-[#ECFDF5] text-[#047857]'
                        : 'border-[#E5DFD3] bg-white/80 text-[#78716C]'
                    }`}
                  >
                    {claimed ? '✓' : '○'} {ms}% (+{SPELLING_EXAM_MILESTONE_REWARDS[ms]})
                  </span>
                );
              })}
            </div>
          </div>

          {examSnap.dailyQuota.exceedsComfortableCap && (
            <div className="flex items-center gap-1.5 rounded-2xl border border-[#F59E0B] bg-[#FFFBEB] px-3 py-1.5 text-xs font-extrabold text-[#92400E]">
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#D97706]" />
              <span>
                剩餘未考新字較多（每天需新掃 {examSnap.dailyQuota.requiredNewPerStudyDay} 詞），可點「調整考期／字表」或加練一次多語音口考！
              </span>
            </div>
          )}

          {/* 4 Core Exam Prep Actions */}
          <div className="flex flex-wrap items-center gap-2">
            {onStartDailyExamPrep && (
              <button
                type="button"
                data-testid="hub-start-daily-exam-prep"
                onClick={onStartDailyExamPrep}
                className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#7C3AED] px-4 py-2 font-display text-xs sm:text-sm font-extrabold text-white shadow-[0_3px_0_#4C1D95]"
              >
                <Sparkles className="h-4 w-4 shrink-0" />
                <span>
                  {examSnap.todayProgress.goalMet
                    ? '今日配額已達標 · 再加練'
                    : `今日備賽配額 (${examSnap.todayProgress.remaining || examSnap.dailyQuota.totalTarget} 詞)`}
                </span>
              </button>
            )}

            {onStartMistakeRetest && mistakeStats.totalCount > 0 && (
              <button
                type="button"
                data-testid="hub-exam-retest-mistakes"
                onClick={() =>
                  onStartMistakeRetest(mistakeStats.todayCount > 0 ? 'today' : 'all')
                }
                className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#EA580C] px-4 py-2 font-display text-xs sm:text-sm font-extrabold text-white tabular-nums"
              >
                <Target className="h-4 w-4 shrink-0" />
                <span>
                  {mistakeStats.todayCount > 0
                    ? `錯字重背重考 (今日 ${mistakeStats.todayCount} / 共 ${mistakeStats.totalCount})`
                    : `錯字重背重考 (${mistakeStats.totalCount} 詞)`}
                </span>
              </button>
            )}

            {onOpenPronouncer && (
              <button
                type="button"
                data-testid="hub-open-pronouncer"
                onClick={onOpenPronouncer}
                className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#1E1B4B] px-4 py-2 font-display text-xs sm:text-sm font-extrabold text-[#FDE047]"
              >
                <Mic className="h-4 w-4 shrink-0" />
                <span>多語音發音官口考</span>
              </button>
            )}

            {onStartMockBee && (
              <button
                type="button"
                data-testid="hub-start-mock-bee"
                onClick={onStartMockBee}
                className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#2563EB] px-4 py-2 font-display text-xs sm:text-sm font-extrabold text-white"
              >
                <Trophy className="h-4 w-4 shrink-0" />
                <span>全真上台模擬賽</span>
              </button>
            )}

            {onOpenPrintPrepSheet && (
              <button
                type="button"
                data-testid="hub-open-print-prep"
                onClick={onOpenPrintPrepSheet}
                className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-white px-3.5 py-2 font-display text-xs sm:text-sm font-extrabold text-[#1C1917]"
              >
                <Printer className="h-4 w-4 shrink-0 text-[#57534E]" />
                <span>印高危小抄</span>
              </button>
            )}
          </div>
        </section>
      ) : (
        onOpenExamSetup && (
          <section
            data-testid="hub-exam-setup-cta"
            className="rounded-3xl border-2 border-dashed border-[#F59E0B] bg-gradient-to-r from-[#FFFBEB] to-[#FEF3C7]/60 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="space-y-0.5 min-w-0">
              <h2 className="font-display text-sm sm:text-base font-extrabold text-[#92400E]">
                📅 準備參加學校 Spelling Bee 比賽？設定比賽日期自動算出每日複習配額！
              </h2>
              <p className="text-xs font-semibold text-[#78350F]">
                支援內建 460 詞或匯入學校 500 詞官方字表，結合考前記憶曲線（SRS）與多語音電腦發音官口考。
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                data-testid="hub-open-exam-setup-btn"
                onClick={onOpenExamSetup}
                className="qv-arcade-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#F59E0B] px-3.5 py-1.5 font-display text-xs font-extrabold text-[#1C1917]"
                style={{ borderBottomColor: '#B45309' }}
              >
                <CalendarClock className="h-4 w-4" />
                <span>設定備賽倒數</span>
              </button>
              {onOpenPronouncer && (
                <button
                  type="button"
                  data-testid="hub-open-pronouncer"
                  onClick={onOpenPronouncer}
                  className="qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#1E1B4B] px-3 py-1.5 font-display text-xs font-extrabold text-[#FDE047]"
                >
                  <Mic className="h-3.5 w-3.5" />
                  <span>多語音口考</span>
                </button>
              )}
            </div>
          </section>
        )
      )}

      {/* Hero Arena Card (Single semantic H1 + Core Actions + 3-Level 4-Color Progress) */}
      <section className="rounded-3xl border-3 border-[#1C1917] bg-gradient-to-br from-[#FFFBEB] via-white to-[#FEF3C7]/60 p-4 sm:p-5 shadow-[0_6px_0_#1C1917] space-y-3.5">
        <div className="flex flex-col gap-3">
          <div className="space-y-1 min-w-0">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1C1917]">
              🐝 Spelling Bee Arena
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-[#57534E]">
              {stats.totalSets} Sets · {stats.totalWords} Scripps-Style Words — run a{' '}
              <strong>Level Test / Full Sweep</strong> to find tricky words fast, then drill only what you need!
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenDiagnostic && (
              <button
                type="button"
                data-testid="hub-open-diagnostic"
                onClick={() => onOpenDiagnostic('one-bee', 'sweep')}
                className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#7C3AED] px-4 py-2 font-display text-xs sm:text-sm font-extrabold text-white shadow-[0_3px_0_#4C1D95]"
              >
                <Stethoscope className="h-4 w-4" />
                <span>Level Test / Full Sweep</span>
              </button>
            )}

            {(onStartMistakeRetest || onStartFocusReview) && (
              <button
                type="button"
                data-testid="hub-start-focus-review"
                disabled={Math.max(globalFlagCounts.needReview, mistakeStats.totalCount) === 0}
                onClick={() => {
                  if (onStartMistakeRetest) {
                    onStartMistakeRetest(mistakeStats.todayCount > 0 ? 'today' : 'all');
                  } else {
                    onStartFocusReview?.('all');
                  }
                }}
                className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#EA580C] px-4 py-2 font-display text-xs sm:text-sm font-extrabold text-white disabled:opacity-45 tabular-nums"
              >
                <Target className="h-4 w-4" />
                <span>
                  Review Weak Words ({Math.max(globalFlagCounts.needReview, mistakeStats.totalCount)})
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenStudyList}
              className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#EFF6FF] px-4 py-2 font-display text-xs sm:text-sm font-extrabold text-[#1D4ED8]"
            >
              <BookOpen className="h-4 w-4 text-[#2563EB]" />
              <span>Study List ({stats.totalWords})</span>
            </button>

            <button
              type="button"
              onClick={onStartSpellOff}
              className="qv-arcade-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#F59E0B] px-4 py-2 font-display text-xs sm:text-sm font-extrabold text-[#1C1917]"
              style={{ borderBottomColor: '#B45309' }}
            >
              <Zap className="h-4 w-4 fill-current" />
              <span>
                90s Spell-Off
                {(player.bestSpellOffScore ?? 0) > 0
                  ? ` · Best ${player.bestSpellOffScore}`
                  : ''}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenCustomImporter('weekly')}
              className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-white px-4 py-2 font-display text-xs sm:text-sm font-extrabold text-[#1C1917]"
            >
              <ClipboardList className="h-4 w-4 text-[#2563EB]" />
              <span>Import Weekly List / Official Bee</span>
            </button>
          </div>
        </div>

        {/* 3-Level 4-Color Progress & Trophy Dashboard */}
        <div
          data-testid="hub-bee-mastery-grid"
          className="grid grid-cols-1 md:grid-cols-3 gap-3"
        >
          {BEE_LEVELS.map((lvl) => {
            const meta = BEE_LEVEL_META[lvl];
            const m = beeMasteries[lvl];
            const total = Math.max(1, m.totalWords);
            const verifiedW = (m.verifiedCount / total) * 100;
            const selfKnownW = (m.selfKnownCount / total) * 100;
            const needReviewW = (m.needReviewCount / total) * 100;

            return (
              <div
                key={lvl}
                data-testid={`hub-mastery-card-${lvl}`}
                className="rounded-2xl border-2 border-[#E5DFD3] bg-white/95 p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="font-display text-sm font-extrabold"
                    style={{ color: meta.accentHex }}
                  >
                    {meta.bees} {meta.label}
                  </span>
                  {m.earnedTier === 'crown' ? (
                    <span className="rounded-full border border-[#F59E0B] bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-extrabold text-[#92400E]">
                      👑 Gold Crown
                    </span>
                  ) : m.earnedTier === 'trophy' ? (
                    <span className="rounded-full border border-[#34D399] bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-extrabold text-[#047857]">
                      🏅 Trophy
                    </span>
                  ) : (
                    <span className="text-[10px] font-extrabold text-[#78716C] tabular-nums">
                      Tested {m.testedCount}/{m.totalWords} ({m.testedPct}%)
                    </span>
                  )}
                </div>

                {/* 4-Color Stacked Mastery Bar */}
                <div
                  className="h-2.5 w-full overflow-hidden rounded-full bg-[#E7E5E4] flex"
                  aria-label={`${meta.label}: ${m.verifiedCount} verified, ${m.selfKnownCount} self-known, ${m.needReviewCount} need review`}
                >
                  {verifiedW > 0 && (
                    <div
                      className="h-full bg-[#059669] transition-all duration-300"
                      style={{ width: `${verifiedW}%` }}
                    />
                  )}
                  {selfKnownW > 0 && (
                    <div
                      className="h-full bg-[#0284C7] transition-all duration-300"
                      style={{ width: `${selfKnownW}%` }}
                    />
                  )}
                  {needReviewW > 0 && (
                    <div
                      className="h-full bg-[#EA580C] transition-all duration-300"
                      style={{ width: `${needReviewW}%` }}
                    />
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-extrabold tabular-nums">
                  <span className="text-[#059669]">✅ {m.verifiedCount}</span>
                  <span className="text-[#0284C7]">👀 {m.selfKnownCount}</span>
                  <span className="text-[#EA580C]">🟠 {m.needReviewCount}</span>
                  <span className="text-[#78716C]">⬜ {m.unseenCount}</span>
                </div>

                {onOpenDiagnostic && (
                  <div className="flex items-center gap-1.5 pt-0.5">
                    <button
                      type="button"
                      data-testid={`hub-diag-quick-${lvl}`}
                      onClick={() => onOpenDiagnostic(lvl, 'quick')}
                      className="qv-btn flex-1 min-h-[30px] rounded-xl border border-[#DDD6FE] bg-[#F5F3FF] px-2 py-1 text-[11px] font-extrabold text-[#6D28D9]"
                    >
                      🩺 小測
                    </button>
                    <button
                      type="button"
                      data-testid={`hub-diag-sweep-${lvl}`}
                      onClick={() => onOpenDiagnostic(lvl, 'sweep')}
                      className="qv-btn flex-1 min-h-[30px] rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-2 py-1 text-[11px] font-extrabold text-[#1D4ED8]"
                    >
                      {m.untestedCount > 0
                        ? `🏁 考新字 (${m.untestedCount})`
                        : m.verifiedCount < m.totalWords
                          ? `🔥 重考錯字 (${m.totalWords - m.verifiedCount})`
                          : '👑 冠軍複習'}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* 4-Color Legend + Global Set Progress */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-[#78350F]">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-[#059669]" />
              考過已會
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-[#0284C7]" />
              自己勾會
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-[#EA580C]" />
              不熟待複習
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-[#D6D3D1]" />
              還沒碰過
            </span>
          </div>
          <span className="tabular-nums">
            全館關卡過關：{stats.doneSets}/{stats.totalSets} 組 ({stats.pct}%)
          </span>
        </div>
      </section>

      {/* Parent Imported Weekly & Official Competition Spelling Lists */}
      {customLists.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#57534E]">
            📋 My School & Official Spelling Lists ({customLists.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {customLists.map((rec) => {
              const playableSet = customSpellingRecordToSet(rec, spellingLookup);
              const done = completedIdSet.has(rec.id);
              const isCompetition = rec.kind === 'competition';
              return (
                <div
                  key={rec.id}
                  className={`rounded-3xl border-2 border-[#1C1917] bg-white p-4 shadow-[0_4px_0_#1C1917] flex flex-col justify-between gap-3 ${
                    isCompetition ? 'ring-2 ring-[#FDE68A]' : ''
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${
                          isCompetition
                            ? 'bg-[#FEF3C7] border-[#F59E0B] text-[#92400E]'
                            : 'bg-[#EFF6FF] border-[#BFDBFE] text-[#1D4ED8]'
                        }`}
                      >
                        {isCompetition ? '🏆 Official List' : '📋 Weekly List'} · {rec.words.length} words
                      </span>
                      {done && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 text-[10px] font-extrabold text-[#047857]">
                          <CheckCircle2 className="h-3 w-3" />
                          Spelled
                        </span>
                      )}
                    </div>
                    <h3 className="font-display text-base font-extrabold text-[#1C1917] truncate">
                      {rec.title}
                    </h3>
                    <p className="text-xs font-semibold text-[#57534E] truncate">
                      {rec.words.map((w) => w.word).join(', ')}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onStartSpellingSet(playableSet, 'practice')}
                      className="qv-btn flex-1 min-h-[38px] rounded-xl border-2 border-[#1C1917] bg-[#FEF3C7] px-2.5 py-1.5 text-xs font-extrabold text-[#92400E]"
                    >
                      {done ? '📝 Practice' : '📖 Study & Practice'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartSpellingSet(playableSet, 'stage')}
                      className="qv-btn flex-1 min-h-[38px] inline-flex items-center justify-center gap-1 rounded-xl border-2 border-[#1C1917] bg-[#1E1B4B] px-2.5 py-1.5 text-xs font-extrabold text-[#FDE047]"
                    >
                      <Mic className="h-3.5 w-3.5" />
                      <span>Stage Bee</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${rec.title}`}
                      onClick={() => onDeleteCustomSet(rec.id)}
                      className="qv-btn inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl border border-[#FECACA] bg-white text-[#DC2626]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Bee Level & Grade Filter Strip */}
      <section className="space-y-4">
        <div className="rounded-3xl border-2 border-[#E5DFD3] bg-white p-3.5 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              aria-pressed={hubFilter === 'grade'}
              onClick={() => setHubFilter('grade')}
              className={`qv-btn min-h-[36px] rounded-full border-2 px-3 py-1 text-xs font-extrabold ${
                hubFilter === 'grade'
                  ? 'border-[#1C1917] bg-[#1C1917] text-white'
                  : 'border-[#E5DFD3] bg-white text-[#57534E]'
              }`}
            >
              Grade {activeTier + 1} ({gradeSets.length})
            </button>
            <button
              type="button"
              aria-pressed={hubFilter === 'one-bee'}
              onClick={() => setHubFilter('one-bee')}
              className={`qv-btn min-h-[36px] rounded-full border-2 px-3 py-1 text-xs font-extrabold ${
                hubFilter === 'one-bee'
                  ? 'border-[#059669] bg-[#059669] text-white'
                  : 'border-[#A7F3D0] bg-white text-[#047857]'
              }`}
            >
              🐝 One Bee ({oneBeeSets.length})
            </button>
            <button
              type="button"
              aria-pressed={hubFilter === 'two-bee'}
              onClick={() => setHubFilter('two-bee')}
              className={`qv-btn min-h-[36px] rounded-full border-2 px-3 py-1 text-xs font-extrabold ${
                hubFilter === 'two-bee'
                  ? 'border-[#D97706] bg-[#D97706] text-white'
                  : 'border-[#FDE68A] bg-white text-[#B45309]'
              }`}
            >
              🐝🐝 Two Bee ({twoBeeSets.length})
            </button>
            <button
              type="button"
              aria-pressed={hubFilter === 'three-bee'}
              onClick={() => setHubFilter('three-bee')}
              className={`qv-btn min-h-[36px] rounded-full border-2 px-3 py-1 text-xs font-extrabold ${
                hubFilter === 'three-bee'
                  ? 'border-[#7C3AED] bg-[#7C3AED] text-white'
                  : 'border-[#DDD6FE] bg-white text-[#6D28D9]'
              }`}
            >
              🐝🐝🐝 Three Bee ({threeBeeSets.length})
            </button>
            <button
              type="button"
              aria-pressed={hubFilter === 'all'}
              onClick={() => setHubFilter('all')}
              className={`qv-btn min-h-[36px] rounded-full border-2 px-3 py-1 text-xs font-extrabold ${
                hubFilter === 'all'
                  ? 'border-[#2563EB] bg-[#2563EB] text-white'
                  : 'border-[#BFDBFE] bg-white text-[#1D4ED8]'
              }`}
            >
              All ({stats.totalSets})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              data-testid="hub-filter-weak-sets"
              aria-pressed={onlyWeakSets}
              onClick={() => setOnlyWeakSets((v) => !v)}
              className={`qv-btn inline-flex min-h-[34px] items-center gap-1.5 rounded-full border-2 px-3 py-1 text-xs font-extrabold ${
                onlyWeakSets
                  ? 'border-[#EA580C] bg-[#EA580C] text-white'
                  : 'border-[#FED7AA] bg-[#FFF7ED] text-[#C2410C]'
              }`}
            >
              <span>🟠 只看有不熟字的關卡 ({weakSetsInScopeCount})</span>
            </button>

            <button
              type="button"
              aria-pressed={hideCompleted}
              onClick={() => setHideCompleted((v) => !v)}
              className={`qv-btn inline-flex min-h-[34px] items-center gap-1.5 rounded-full border-2 px-3 py-1 text-xs font-extrabold ${
                hideCompleted
                  ? 'border-[#059669] bg-[#ECFDF5] text-[#047857]'
                  : 'border-[#E5DFD3] bg-[#FAF8F4] text-[#57534E]'
              }`}
            >
              <Filter className="h-3.5 w-3.5" />
              <span>{hideCompleted ? 'Showing To-Learn Only' : 'Hide Completed'}</span>
            </button>
          </div>
        </div>

        {/* Built-in Graded Spelling Bee Sets */}
        {displayedSets.length === 0 ? (
          (() => {
            const weakHiddenByCompleted =
              onlyWeakSets && hideCompleted && weakSetsInScopeCount > 0;
            return (
              <div className="rounded-3xl border-2 border-[#A7F3D0] bg-[#ECFDF5] p-8 text-center space-y-3">
                <p className="font-display text-lg font-extrabold text-[#065F46]">
                  {weakHiddenByCompleted
                    ? `🟠 本分級有 ${weakSetsInScopeCount} 個含不熟字的關卡，但目前已過關並被「Hide Completed」隱藏`
                    : onlyWeakSets
                      ? '🎉 這個分級目前沒有標記不熟的關卡喔！'
                      : '🎉 這個分級的題組你已經全部過關囉！'}
                </p>
                <p className="text-xs sm:text-sm font-semibold text-[#047857]">
                  {weakHiddenByCompleted
                    ? '點下方按鈕就能顯示這些雖然過關但還有不熟字的關卡，把不熟的字練熟！'
                    : onlyWeakSets
                      ? '可以先到 Study List 快速分類，或開啟「分級測驗／考全部」找出想多練的單字！'
                      : '可以點「Show Completed Sets」複習，或挑戰更高階的 Two Bee / Three Bee 冠軍題組！'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    if (weakHiddenByCompleted) {
                      setHideCompleted(false);
                    } else {
                      setHideCompleted(false);
                      setOnlyWeakSets(false);
                    }
                  }}
                  className="qv-btn inline-flex min-h-[40px] items-center rounded-2xl border-2 border-[#1C1917] bg-white px-4 py-1.5 text-xs font-extrabold text-[#1C1917]"
                >
                  {weakHiddenByCompleted
                    ? '顯示已過關的不熟關卡'
                    : onlyWeakSets
                      ? '顯示全部關卡'
                      : 'Show Completed Sets'}
                </button>
              </div>
            );
          })()
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {displayedSets.map((sp) => {
              const done = completedIdSet.has(sp.id);
              const beeMeta = BEE_LEVEL_META[sp.beeLevel];
              const mc = setMasteryMap.get(sp.id);
              const policy = getQuestRewardPolicy(player, {
                questSetId: sp.id,
                kind: 'static',
                subjectId: 'english',
                todayKey,
                completedIds: player.completedSpellingIds ?? [],
                words: sp.items.map((it) => it.word),
              });
              return (
                <QuestCard
                  key={sp.id}
                  emblemCollectibleId={sp.emblemCollectibleId}
                  bgHex={beeMeta.bgHex}
                  accentHex={beeMeta.accentHex}
                  tag={`${beeMeta.bees} ${beeMeta.label} · ${sp.badge}`}
                  done={done}
                  policy={policy}
                  doneDefaultLabel="Spelled"
                  rewardRange="+25–35"
                  title={sp.title}
                  subtitle={sp.subtitle}
                  onClick={() => onStartSpellingSet(sp, 'practice')}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-extrabold">
                    <span className="text-[#57534E]">
                      ✅ {mc?.verified ?? 0}/{mc?.total ?? sp.items.length} 已會
                    </span>
                    {(mc?.needReview ?? 0) > 0 ? (
                      <span className="rounded-full border border-[#FDBA74] bg-[#FFF7ED] px-2 py-0.5 text-[10px] font-extrabold text-[#C2410C]">
                        🟠 剩 {mc!.needReview} 個不熟字
                      </span>
                    ) : (
                      <span className="text-[#78716C]">📖 Study · Stage Bee</span>
                    )}
                  </div>
                </QuestCard>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
