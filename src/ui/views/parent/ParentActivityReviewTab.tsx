import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Clock,
  Headphones,
  HeartPulse,
  Mic,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  buildWeeklyReviewChineseSet,
  buildWeeklyReviewEnglishSet,
  getWeakSpotRadar,
  type WeakSpotItem,
  type WeakSpotRadarFilter,
} from '../../../core/analytics';
import { getLocalDateKey } from '../../../core/date';
import { resolveQuestLaunchAction } from '../../../core/focusPlanner';
import type { MistakeClinicSubjectFilter } from '../../../core/mixedWarmupEngine';
import { resolveQuestCatalogMeta } from '../../../core/parentSoloCheck';
import {
  detectRunSignals,
  isSoloCheckableSubjectQuest,
  listPendingSoloChecks,
} from '../../../core/soloCheck';
import type { PlayerState, SubjectId } from '../../../core/types';
import { getChineseListeningMistakeStats } from '../../../subjects/chinese/listeningMistakeHelpers';
import type { ChineseWordSet } from '../../../subjects/chinese/types';
import { getSpellingNeedReviewStats } from '../../../subjects/english/spellingStateHelpers';
import type { WordSet } from '../../../subjects/english/types';
import type { LogicModuleId } from '../../../subjects/logic/logicTypes';
import { getRedMathFactStats, parseFactHeatmapKey } from '../../../subjects/math/factFluencyEngine';
import { HandwritingGalleryCard } from '../../components/HandwritingGalleryCard';
import { VoiceMemoPlayerButton } from '../../components/VoiceMemoPlayerButton';

interface ParentActivityReviewTabProps {
  player: PlayerState;
  onStartEnglishRun: (wordSet: WordSet) => void;
  onStartChineseRun: (wordSet: ChineseWordSet) => void;
  onStartSpellingMistakeRetest?: (scope: 'today' | 'all') => void;
  onOpenSpellingPronouncerWeak?: () => void;
  onStartMistakeClinic?: (opts: {
    subjectFilter?: MistakeClinicSubjectFilter;
    todayOnly?: boolean;
    prioritizeKey?: string;
  }) => void;
  onStartMathFluencyWeak?: () => void;
  onStartChineseListeningRetest?: (scope: 'today' | 'all') => void;
  onLaunchBarModelUnit?: (unitId: string) => void;
  onLaunchLogicModule?: (moduleId: LogicModuleId) => void;
  onToggleRunGuided?: (runId: string) => void;
  onRemoveSoloCheck?: (questSetId: string) => void;
  onLaunchQuestById?: (questSetId: string) => void;
  onDeleteHandwritingRecord?: (recordId: string, memoId?: string) => void;
}

type ActivityFilter = 'all' | SubjectId | 'guided';
type RadarTabId = 'all' | WeakSpotRadarFilter;

const RADAR_TABS: readonly { id: RadarTabId; label: string }[] = [
  { id: 'all', label: '全部' },
  { id: 'english', label: 'English' },
  { id: 'chinese', label: '中文' },
  { id: 'math', label: 'Math' },
  { id: 'explore', label: '自然社會' },
  { id: 'logic', label: '邏輯' },
];

const PAGE_SIZE = 15;

function subjectTagLabel(subjectId: SubjectId): { label: string; cls: string } {
  if (subjectId === 'chinese') {
    return { label: '中文', cls: 'bg-[#FDF2F8] border-[#FBCFE8] text-[#BE185D]' };
  }
  if (subjectId === 'math') {
    return { label: 'Math', cls: 'bg-[#ECFDF5] border-[#A7F3D0] text-[#047857]' };
  }
  return { label: 'EN', cls: 'bg-[#EFF6FF] border-[#BFDBFE] text-[#1D4ED8]' };
}

function radarBadgeLabel(item: WeakSpotItem): string {
  if (item.radarGroup === 'explore') return '自然社會';
  if (item.radarGroup === 'logic') return '邏輯';
  if (item.nativeLaunch?.kind === 'bar-model') return '線段圖';
  if (item.subjectId === 'chinese') return '中文';
  if (item.subjectId === 'math') return 'Math';
  return 'EN';
}

function formatRunDateTime(iso: string): string {
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return iso.slice(0, 10);
  const d = new Date(ts);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${mm}/${dd} ${hh}:${min}`;
}

export const ParentActivityReviewTab: React.FC<ParentActivityReviewTabProps> = ({
  player,
  onStartEnglishRun,
  onStartChineseRun,
  onStartSpellingMistakeRetest,
  onOpenSpellingPronouncerWeak,
  onStartMistakeClinic,
  onStartMathFluencyWeak,
  onStartChineseListeningRetest,
  onLaunchBarModelUnit,
  onLaunchLogicModule,
  onToggleRunGuided,
  onRemoveSoloCheck,
  onLaunchQuestById,
  onDeleteHandwritingRecord,
}) => {
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>('all');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [radarSubject, setRadarSubject] = useState<RadarTabId>('all');

  const todayKey = getLocalDateKey();
  const pendingSoloChecks = useMemo(() => listPendingSoloChecks(player), [player]);
  const enWeeklySet = useMemo(() => buildWeeklyReviewEnglishSet(player), [player]);
  const zhWeeklySet = useMemo(() => buildWeeklyReviewChineseSet(player), [player]);
  const spellingMistakeStats = useMemo(
    () => getSpellingNeedReviewStats(player, todayKey),
    [player.spellingWordFlags, player.spellingVerifiedWords, todayKey],
  );
  const listeningMistakeStats = useMemo(
    () => getChineseListeningMistakeStats(player, todayKey),
    [player.chineseListeningMistakes, todayKey],
  );
  const redMathStats = useMemo(
    () => getRedMathFactStats(player.mathFactMastery),
    [player.mathFactMastery],
  );
  const weakSpots = useMemo(
    () =>
      getWeakSpotRadar(
        player.wordMastery,
        radarSubject === 'all' ? undefined : radarSubject,
        12,
        radarSubject !== 'chinese',
        player.spellingVerifiedWords,
        player.customWordSets,
        todayKey,
        player.weeklyMistakeEvents,
      ),
    [
      player.wordMastery,
      player.spellingVerifiedWords,
      player.customWordSets,
      player.weeklyMistakeEvents,
      radarSubject,
      todayKey,
    ],
  );
  const todayWeakCount = useMemo(
    () => weakSpots.filter((item) => item.missedToday).length,
    [weakSpots],
  );

  const filteredRuns = useMemo(() => {
    return player.runHistory.filter((run) => {
      if (activityFilter === 'all') return true;
      if (activityFilter === 'guided') return Boolean(run.assisted);
      return run.subjectId === activityFilter;
    });
  }, [player.runHistory, activityFilter]);

  const shownRuns = filteredRuns.slice(0, visibleCount);

  return (
    <div
      id="parent-panel-activity"
      role="tabpanel"
      aria-labelledby="parent-tab-activity"
      className="space-y-6"
      data-testid="parent-tab-panel-activity"
    >
      {/* 1. Pending Solo Verification Queue */}
      <section
        data-testid="parent-solo-check-queue"
        className="qv-surface rounded-3xl p-5 sm:p-6 space-y-4 border-2 border-[#FDE68A] bg-[#FFFDF7]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="inline-flex items-center gap-2 font-display text-lg font-extrabold text-[#1C1917]">
              <Users className="h-5 w-5 text-[#D97706]" />
              <span>待孩子「獨立複驗」清單（{pendingSoloChecks.length} 關）</span>
            </h2>
            <p className="text-xs font-semibold text-[#57534E]">
              親子共學完成的關卡會保留全部代幣，並自動排上首頁主按鈕「⭐ 獨立挑戰 · 100%」，讓孩子自己再過一次才算真正精熟。
            </p>
          </div>
        </div>

        {pendingSoloChecks.length === 0 ? (
          <div className="rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-3 text-xs sm:text-sm font-bold text-[#047857]">
            ✅ 目前沒有待獨立複驗的關卡！如果剛才陪孩子一起完成了某一關，可在下方「最近練習明細」一鍵標記「🤝 標為親子共學」。
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {pendingSoloChecks.map((item) => {
              const subjMeta = subjectTagLabel(item.subjectId);
              const canLaunch =
                Boolean(onLaunchQuestById) &&
                resolveQuestLaunchAction(item.questSetId, player) !== null;
              return (
                <div
                  key={item.questSetId}
                  className="rounded-2xl border-2 border-[#FDE68A] bg-white px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${subjMeta.cls}`}
                      >
                        {subjMeta.label}
                        {item.tier ? ` · G${item.tier + 1}` : ''}
                      </span>
                      <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-extrabold text-[#92400E]">
                        🤝 共學過 · 待獨立挑戰
                      </span>
                    </div>
                    <div className="font-display text-sm font-extrabold text-[#1C1917] truncate">
                      {item.title}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {canLaunch && onLaunchQuestById && (
                      <button
                        type="button"
                        onClick={() => onLaunchQuestById(item.questSetId)}
                        className="qv-btn inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-[#1C1917] bg-[#F59E0B] px-3 py-1 text-xs font-extrabold text-[#1C1917]"
                      >
                        <Play className="h-3 w-3 fill-current" />
                        <span>獨立開考</span>
                      </button>
                    )}
                    {onRemoveSoloCheck && (
                      <button
                        type="button"
                        aria-label={`移出待複驗：${item.title}`}
                        onClick={() => onRemoveSoloCheck(item.questSetId)}
                        className="qv-btn inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#E5DFD3] bg-[#FAF7F2] text-[#78716C] hover:text-[#1C1917]"
                        title="確認已獨立掌握，移出清單"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 2. Recent Run Activity Log with Retroactive Guided Toggle, Zhuyin & Duration Signals */}
      <section
        data-testid="parent-run-history-log"
        className="qv-surface rounded-3xl p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="inline-flex items-center gap-2 font-display text-lg font-extrabold text-[#1C1917]">
              <Clock className="h-5 w-5 text-[#2563EB]" />
              <span>最近練習明細（共 {player.runHistory.length} 筆）</span>
            </h2>
            <p className="text-xs font-semibold text-[#57534E]">
              可檢視每關的年級、作答耗時、中文是否開注音，並可事後一鍵標記「🤝 親子共學（待獨立複驗）」
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: '全部' },
                { id: 'english', label: 'English' },
                { id: 'math', label: 'Math' },
                { id: 'chinese', label: '中文' },
                { id: 'guided', label: '🤝 親子共學' },
              ] as const
            ).map((tab) => {
              const active = activityFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActivityFilter(tab.id);
                    setVisibleCount(PAGE_SIZE);
                  }}
                  className={`qv-btn min-h-[34px] rounded-xl border px-3 py-1 text-xs font-extrabold ${
                    active
                      ? 'border-[#1C1917] bg-[#1C1917] text-white'
                      : 'border-[#E5DFD3] bg-white text-[#57534E]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {shownRuns.length === 0 ? (
          <div className="rounded-2xl border border-[#E5DFD3] bg-[#FAF7F2] p-4 text-xs sm:text-sm font-semibold text-[#57534E]">
            {activityFilter === 'guided'
              ? '目前沒有標記為「親子共學」的練習紀錄。'
              : '這個分類還沒有練習紀錄，完成關卡後就會自動記錄在這裡！'}
          </div>
        ) : (
          <div className="space-y-2.5">
            {shownRuns.map((run) => {
              const subjMeta = subjectTagLabel(run.subjectId);
              const signals = detectRunSignals(run);
              const resolvedTier =
                run.tier ?? resolveQuestCatalogMeta(run.questSetId, run.subjectId).tier;
              const canToggleGuided =
                Boolean(onToggleRunGuided) &&
                isSoloCheckableSubjectQuest(run.questSetId, run.subjectId);

              return (
                <div
                  key={run.id}
                  data-testid={`parent-run-row-${run.id}`}
                  className={`rounded-2xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    run.assisted
                      ? 'border-[#F59E0B] bg-[#FFFBEB]/80'
                      : 'border-[#E5DFD3] bg-[#FAF7F2]'
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${subjMeta.cls}`}
                      >
                        {subjMeta.label}
                        {resolvedTier ? ` · G${resolvedTier + 1}` : ''}
                      </span>

                      {run.assisted ? (
                        <span className="rounded-full bg-[#FEF3C7] border border-[#F59E0B] px-2 py-0.5 text-[10px] font-extrabold text-[#92400E]">
                          🤝 親子共學（待獨立複驗）
                        </span>
                      ) : (
                        <span className="rounded-full bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 text-[10px] font-extrabold text-[#047857]">
                          ⭐ 獨立完成
                        </span>
                      )}

                      {signals.zhuyinBadge === 'hanzi-only' && (
                        <span className="rounded-full bg-[#ECFDF5] border border-[#6EE7B7] px-2 py-0.5 text-[10px] font-extrabold text-[#047857]">
                          純漢字
                        </span>
                      )}
                      {signals.zhuyinBadge === 'zhuyin-on' && (
                        <span className="rounded-full bg-[#FFF7ED] border border-[#FED7AA] px-2 py-0.5 text-[10px] font-extrabold text-[#C2410C]">
                          含注音
                        </span>
                      )}

                      {signals.paceBadge === 'slow-maybe-assisted' && (
                        <span className="rounded-full bg-[#FEF3C7] border border-[#FDE68A] px-2 py-0.5 text-[10px] font-extrabold text-[#92400E]">
                          ⏱️ 耗時較長（留意是否需協助）
                        </span>
                      )}
                      {signals.paceBadge === 'fast-guessing' && (
                        <span className="rounded-full bg-[#FEF2F2] border border-[#FECACA] px-2 py-0.5 text-[10px] font-extrabold text-[#DC2626]">
                          ⚡ 作答偏快（留意猜題）
                        </span>
                      )}
                    </div>

                    <div className="font-display text-sm font-extrabold text-[#1C1917] truncate">
                      {run.questSetTitle}
                    </div>
                    <div className="text-[11px] font-semibold text-[#57534E] tabular-nums flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                      <span>{formatRunDateTime(run.completedAt)}</span>
                      <span>正確率 {run.accuracyPct}%</span>
                      {signals.durationLabel && <span>耗時 {signals.durationLabel}</span>}
                      <span>+{run.tokensEarned} Tokens</span>
                    </div>
                  </div>

                  {canToggleGuided && onToggleRunGuided && (
                    <button
                      type="button"
                      onClick={() => onToggleRunGuided(run.id)}
                      className={`qv-btn shrink-0 inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold ${
                        run.assisted
                          ? 'border-[#10B981] bg-white text-[#047857]'
                          : 'border-[#F59E0B] bg-white text-[#B45309]'
                      }`}
                    >
                      {run.assisted ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>改回獨立完成</span>
                        </>
                      ) : (
                        <>
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>標為親子共學</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              );
            })}

            {filteredRuns.length > visibleCount && (
              <div className="pt-1 text-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
                  className="qv-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#E5DFD3] bg-white px-4 py-1.5 text-xs font-extrabold text-[#57534E]"
                >
                  顯示更多紀錄（剩餘 {filteredRuns.length - visibleCount} 筆）
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 3. One-Click Weekly Review Launchers */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="qv-surface rounded-3xl p-5 flex items-center justify-between gap-4 border-2 border-[#BFDBFE]">
          <div className="space-y-1 min-w-0">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-extrabold text-[#1D4ED8]">
              <Sparkles className="h-3 w-3" /> 1.5× Weekly Review
            </span>
            <h3 className="font-display text-lg font-extrabold text-[#1C1917]">
              英文每週錯題複習考
            </h3>
            <p className="text-xs font-semibold text-[#57534E] truncate">
              精選詞：{enWeeklySet.words.map((w) => w.word).join(', ')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onStartEnglishRun(enWeeklySet)}
            className="qv-arcade-btn inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#2563EB] px-4 py-2 font-display text-sm font-extrabold text-white"
            style={{ borderBottomColor: '#1E3A8A' }}
          >
            <Play className="h-4 w-4 fill-current" />
            <span>立即開考</span>
          </button>
        </div>

        <div className="qv-surface rounded-3xl p-5 flex items-center justify-between gap-4 border-2 border-[#FBCFE8]">
          <div className="space-y-1 min-w-0">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FDF2F8] px-2.5 py-0.5 text-[11px] font-extrabold text-[#BE185D]">
              <Sparkles className="h-3 w-3" /> 1.5× 每週特訓
            </span>
            <h3 className="font-display text-lg font-extrabold text-[#1C1917]">
              中文每週錯題複習考
            </h3>
            <p className="text-xs font-semibold text-[#57534E] truncate">
              精選詞：{zhWeeklySet.words.map((w) => w.word).join('、')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onStartChineseRun(zhWeeklySet)}
            className="qv-arcade-btn inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#DB2777] px-4 py-2 font-display text-sm font-extrabold text-white"
            style={{ borderBottomColor: '#9D174D' }}
          >
            <Play className="h-4 w-4 fill-current" />
            <span>立即開考</span>
          </button>
        </div>
      </section>

      {/* 4. Weak-Spot Radar + Recent Writing Showcase */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="qv-surface rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="inline-flex items-center gap-2 font-display text-lg font-extrabold text-[#1C1917]">
              <AlertTriangle className="h-5 w-5 text-[#EA580C]" />
              <span>弱點雷達（最常錯 Top 12）</span>
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {RADAR_TABS.map((tab) => {
                const active = radarSubject === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    data-testid={`parent-radar-tab-${tab.id}`}
                    aria-pressed={active}
                    onClick={() => setRadarSubject(tab.id)}
                    className={`qv-btn min-h-[32px] rounded-xl border px-2.5 py-1 text-xs font-extrabold ${
                      active
                        ? 'border-[#1C1917] bg-[#1C1917] text-white'
                        : 'border-[#E5DFD3] bg-white text-[#57534E]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dedicated Spelling Bee Dual-Track Card (separated from 4-choice general radar) */}
          {spellingMistakeStats.totalCount > 0 &&
            (radarSubject === 'all' || radarSubject === 'english') && (
              <div
                data-testid="parent-radar-spelling-card"
                className="rounded-2xl border-2 border-[#FDBA74] bg-gradient-to-br from-[#FFF7ED] via-white to-[#FFFBEB] p-3.5 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-extrabold text-[#9A3412]">
                    🐝 Spelling Bee 待補考錯字（不混入下方閱讀／選擇題）
                  </div>
                  <span className="rounded-full border border-[#FDBA74] bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-[#C2410C] tabular-nums">
                    {spellingMistakeStats.todayCount > 0
                      ? `今日 ${spellingMistakeStats.todayCount} 詞 · 共 ${spellingMistakeStats.totalCount} 詞`
                      : `共 ${spellingMistakeStats.totalCount} 詞`}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {spellingMistakeStats.allNeedReviewKeys.slice(0, 12).map((wordKey) => {
                    const rec = player.spellingVerifiedWords?.[wordKey];
                    const isToday = spellingMistakeStats.todayMissedKeys.includes(wordKey);
                    return (
                      <span
                        key={wordKey}
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${
                          isToday
                            ? 'border-[#FB923C] bg-[#FFEDD5] text-[#9A3412]'
                            : 'border-[#FDE68A] bg-white text-[#78350F]'
                        }`}
                      >
                        <span>{wordKey}</span>
                        {(rec?.missedCount ?? 0) > 0 && (
                          <span className="text-[10px] text-[#DC2626] tabular-nums">
                            錯 {rec!.missedCount}×
                          </span>
                        )}
                        {isToday && <span className="text-[10px]">🔥</span>}
                      </span>
                    );
                  })}
                  {spellingMistakeStats.totalCount > 12 && (
                    <span className="text-[11px] font-bold text-[#9A3412] self-center">
                      …等共 {spellingMistakeStats.totalCount} 詞
                    </span>
                  )}
                </div>
                {(onStartSpellingMistakeRetest || onOpenSpellingPronouncerWeak) && (
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    {onStartSpellingMistakeRetest && (
                      <button
                        type="button"
                        data-testid="parent-radar-spelling-retest-btn"
                        onClick={() =>
                          onStartSpellingMistakeRetest(
                            spellingMistakeStats.todayCount > 0 ? 'today' : 'all',
                          )
                        }
                        className="qv-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border-2 border-[#1C1917] bg-[#EA580C] px-3 py-1 text-xs font-extrabold text-white"
                      >
                        <Target className="h-3.5 w-3.5" />
                        <span>
                          📖 先重背再拼字重考（
                          {spellingMistakeStats.todayCount > 0
                            ? `今日 ${spellingMistakeStats.todayCount}`
                            : `全部 ${spellingMistakeStats.totalCount}`}
                          ）
                        </span>
                      </button>
                    )}
                    {onOpenSpellingPronouncerWeak && (
                      <button
                        type="button"
                        data-testid="parent-radar-spelling-pronouncer-btn"
                        onClick={onOpenSpellingPronouncerWeak}
                        className="qv-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border-2 border-[#1C1917] bg-[#1E1B4B] px-3 py-1 text-xs font-extrabold text-[#FDE047]"
                      >
                        <Mic className="h-3.5 w-3.5" />
                        <span>🎙️ 多語音口考錯字</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

          {/* Dedicated Chinese Listening Dual-Track Card (audio-first, separated from reading mastery) */}
          {listeningMistakeStats.totalCount > 0 &&
            (radarSubject === 'all' || radarSubject === 'chinese') && (
              <div
                data-testid="parent-radar-listening-card"
                className="rounded-2xl border-2 border-[#F9A8D4] bg-gradient-to-br from-[#FDF2F8] via-white to-[#FFF1F2] p-3.5 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-extrabold text-[#9D174D]">
                    🎧 中文聽音辨字待重聽（原味聽力複習，不混入紙本閱讀）
                  </div>
                  <span className="rounded-full border border-[#F9A8D4] bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-[#BE185D] tabular-nums">
                    {listeningMistakeStats.todayCount > 0
                      ? `今日 ${listeningMistakeStats.todayCount} 題 · 共 ${listeningMistakeStats.totalCount} 題`
                      : `共 ${listeningMistakeStats.totalCount} 題`}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {listeningMistakeStats.allEntries.slice(0, 12).map((entry) => {
                    const { key, record: rec, isToday } = entry;
                    const display =
                      key.startsWith('hp:') || key.startsWith('phonetic:')
                        ? '華裔辨音題'
                        : key;
                    return (
                      <span
                        key={key}
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${
                          isToday
                            ? 'border-[#F472B6] bg-[#FCE7F3] text-[#9D174D]'
                            : 'border-[#FBCFE8] bg-white text-[#831843]'
                        }`}
                      >
                        <span>{display}</span>
                        {rec.missedCount > 0 && (
                          <span className="text-[10px] text-[#DC2626] tabular-nums">
                            錯 {rec.missedCount}×
                          </span>
                        )}
                        {isToday && <span className="text-[10px]">🔥</span>}
                      </span>
                    );
                  })}
                  {listeningMistakeStats.totalCount > 12 && (
                    <span className="text-[11px] font-bold text-[#9D174D] self-center">
                      …等共 {listeningMistakeStats.totalCount} 題
                    </span>
                  )}
                </div>
                {onStartChineseListeningRetest && (
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      data-testid="parent-radar-listening-retest-btn"
                      onClick={() =>
                        onStartChineseListeningRetest(
                          listeningMistakeStats.todayCount > 0 ? 'today' : 'all',
                        )
                      }
                      className="qv-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border-2 border-[#1C1917] bg-[#DB2777] px-3 py-1 text-xs font-extrabold text-white"
                    >
                      <Headphones className="h-3.5 w-3.5" />
                      <span>
                        先複習發音 → 重聽錯題（
                        {listeningMistakeStats.todayCount > 0
                          ? `今日 ${listeningMistakeStats.todayCount}`
                          : `全部 ${listeningMistakeStats.totalCount}`}
                        ）
                      </span>
                    </button>
                  </div>
                )}
              </div>
            )}

          {/* Dedicated Math Fact Fluency Red-Facts Card */}
          {redMathStats.totalRedCount > 0 &&
            (radarSubject === 'all' || radarSubject === 'math') && (
              <div
                data-testid="parent-radar-fluency-card"
                className="rounded-2xl border-2 border-[#6EE7B7] bg-gradient-to-br from-[#ECFDF5] via-white to-[#F0FDF4] p-3.5 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-extrabold text-[#065F46]">
                    ⚡ 心算道場紅字弱點（進原味速度考重衝）
                  </div>
                  <span className="rounded-full border border-[#6EE7B7] bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-[#047857] tabular-nums">
                    共 {redMathStats.totalRedCount} 題紅字
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {redMathStats.redKeys.slice(0, 10).map((factKey) => {
                    const parsed = parseFactHeatmapKey(factKey);
                    const expr = parsed
                      ? parsed.op === 'multiplication'
                        ? `${parsed.a} × ${parsed.b}`
                        : `${parsed.a * parsed.b} ÷ ${parsed.a}`
                      : factKey;
                    return (
                      <span
                        key={factKey}
                        className="inline-flex items-center gap-1 rounded-full border border-[#FCA5A5] bg-[#FEF2F2] px-2.5 py-0.5 text-[11px] font-extrabold text-[#B91C1C] tabular-nums"
                      >
                        {expr}
                      </span>
                    );
                  })}
                  {redMathStats.totalRedCount > 10 && (
                    <span className="text-[11px] font-bold text-[#065F46] self-center">
                      …等共 {redMathStats.totalRedCount} 題
                    </span>
                  )}
                </div>
                {onStartMathFluencyWeak && (
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      data-testid="parent-radar-fluency-weak-btn"
                      onClick={onStartMathFluencyWeak}
                      className="qv-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border-2 border-[#1C1917] bg-[#059669] px-3 py-1 text-xs font-extrabold text-white"
                    >
                      <Zap className="h-3.5 w-3.5" />
                      <span>只衝紅字心算（{redMathStats.totalRedCount} 題）</span>
                    </button>
                  </div>
                )}
              </div>
            )}

          {/* One-click Mistake Clinic Launcher for the currently selected radar tab */}
          {onStartMistakeClinic && weakSpots.length > 0 && (
            <div
              data-testid="parent-radar-clinic-bar"
              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#FED7AA] bg-[#FFF7ED] px-3.5 py-2.5"
            >
              <span className="text-xs font-extrabold text-[#9A3412]">
                🏥 直接開啟錯題診所（{RADAR_TABS.find((t) => t.id === radarSubject)?.label ?? '全部'}）
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {todayWeakCount > 0 && (
                  <button
                    type="button"
                    data-testid="parent-radar-clinic-today-btn"
                    onClick={() =>
                      onStartMistakeClinic({
                        subjectFilter: radarSubject,
                        todayOnly: true,
                      })
                    }
                    className="qv-btn inline-flex min-h-[34px] items-center gap-1 rounded-xl border-2 border-[#1C1917] bg-[#F59E0B] px-3 py-1 text-xs font-extrabold text-[#1C1917]"
                  >
                    <span>🔥 只考今日剛錯（{todayWeakCount}）</span>
                  </button>
                )}
                <button
                  type="button"
                  data-testid="parent-radar-clinic-launch-btn"
                  onClick={() =>
                    onStartMistakeClinic({
                      subjectFilter: radarSubject,
                      todayOnly: false,
                    })
                  }
                  className="qv-btn inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border-2 border-[#1C1917] bg-[#EA580C] px-3 py-1 text-xs font-extrabold text-white"
                >
                  <HeartPulse className="h-3.5 w-3.5" />
                  <span>一鍵分科重考</span>
                </button>
              </div>
            </div>
          )}

          {weakSpots.length === 0 ? (
            <div className="rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] p-4 text-xs sm:text-sm font-bold text-[#047857]">
              {spellingMistakeStats.totalCount > 0 ||
              listeningMistakeStats.totalCount > 0 ||
              redMathStats.totalRedCount > 0
                ? '一般英、數、中閱讀與計算題目前無常錯弱點！上方仍有專屬模式的待補考卡片可直接原味開考。'
                : '目前沒有常錯題目！小朋友表現非常穩定，可以直接點選上方「每週錯題複習考」做定期鞏固。'}
            </div>
          ) : (
            <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
              {weakSpots.map((item) => {
                const canNativeBarModel =
                  item.nativeLaunch?.kind === 'bar-model' && Boolean(onLaunchBarModelUnit);
                const canNativeLogic =
                  item.nativeLaunch?.kind === 'logic' && Boolean(onLaunchLogicModule);
                const canClinicPin =
                  !item.nativeLaunch && Boolean(onStartMistakeClinic) && Boolean(item.clinicKey);
                const badge = radarBadgeLabel(item);
                return (
                  <div
                    key={`${item.radarGroup ?? item.subjectId}-${item.clinicKey ?? item.word}`}
                    className="flex items-center justify-between gap-2.5 rounded-2xl border border-[#E5DFD3] bg-[#FAF7F2] px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-display text-sm sm:text-base font-extrabold text-[#1C1917] truncate">
                          {item.word}
                        </span>
                        <span className="rounded-full bg-white border border-[#E5DFD3] px-2 py-0.5 text-[10px] font-extrabold text-[#57534E]">
                          {badge} · G{item.tier + 1}
                        </span>
                        {item.missedToday && (
                          <span className="rounded-full bg-[#FFEDD5] border border-[#FB923C] px-2 py-0.5 text-[10px] font-extrabold text-[#9A3412]">
                            🔥 今日
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-semibold text-[#57534E] tabular-nums">
                        {item.nativeLaunch
                          ? `本週待補強紀錄 ${item.missed} 筆 · 建議原關卡重練`
                          : `練習 ${item.seen} 次 · 首次正確率 ${item.accuracyPct}% · 熟練度 Lv.${item.srsLevel}`}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="rounded-full bg-[#FEF2F2] border border-[#FECACA] px-2 py-0.5 text-[11px] font-extrabold text-[#DC2626] tabular-nums">
                        錯 {item.missed} 次
                      </span>
                      {canNativeBarModel && item.nativeLaunch?.kind === 'bar-model' && (
                        <button
                          type="button"
                          data-testid={`parent-radar-row-native-${item.nativeLaunch.unitId}`}
                          onClick={() => onLaunchBarModelUnit!(item.nativeLaunch!.kind === 'bar-model' ? item.nativeLaunch!.unitId : '')}
                          className="qv-btn inline-flex min-h-[32px] items-center gap-1 rounded-xl border border-[#1C1917] bg-[#059669] px-2.5 py-1 text-[11px] font-extrabold text-white"
                        >
                          <Play className="h-3 w-3 fill-current" />
                          <span>原關卡重練</span>
                        </button>
                      )}
                      {canNativeLogic && item.nativeLaunch?.kind === 'logic' && (
                        <button
                          type="button"
                          data-testid={`parent-radar-row-native-${item.nativeLaunch.moduleId}`}
                          onClick={() => onLaunchLogicModule!(item.nativeLaunch!.kind === 'logic' ? item.nativeLaunch!.moduleId : 'iso-cubes')}
                          className="qv-btn inline-flex min-h-[32px] items-center gap-1 rounded-xl border border-[#1C1917] bg-[#7C3AED] px-2.5 py-1 text-[11px] font-extrabold text-white"
                        >
                          <Play className="h-3 w-3 fill-current" />
                          <span>原關卡重練</span>
                        </button>
                      )}
                      {canClinicPin && item.clinicKey && (
                        <button
                          type="button"
                          data-testid={`parent-radar-row-retest-${item.clinicKey}`}
                          onClick={() =>
                            onStartMistakeClinic!({
                              subjectFilter: item.radarGroup ?? item.subjectId,
                              todayOnly: false,
                              prioritizeKey: item.clinicKey,
                            })
                          }
                          className="qv-btn inline-flex min-h-[32px] items-center gap-1 rounded-xl border border-[#1C1917] bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#1C1917] hover:bg-[#FEF3C7]"
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span>重考</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="qv-surface rounded-3xl p-5 sm:p-6 space-y-4">
          <h2 className="inline-flex items-center gap-2 font-display text-lg font-extrabold text-[#1C1917]">
            <BookOpen className="h-5 w-5 text-[#2563EB]" />
            <span>近期造句作品集（最新 8 篇）</span>
          </h2>

          {player.writingLog.length === 0 ? (
            <p className="rounded-2xl bg-[#FAF7F2] border border-[#E5DFD3] p-4 text-xs font-semibold text-[#57534E]">
              小朋友完成英文或中文 Stage 3 造句寶箱後，句子會自動收錄在這裡讓家長檢閱！
            </p>
          ) : (
            <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
              {player.writingLog.slice(0, 8).map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-2xl border border-[#E5DFD3] bg-[#FAF7F2] px-4 py-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold text-[#57534E]">
                    <span>
                      {entry.subjectId === 'chinese' ? '中文' : 'English'} · {entry.questSetTitle}
                    </span>
                    <span className="tabular-nums">{entry.createdAt.slice(0, 10)}</span>
                  </div>
                  <p className="text-sm font-bold text-[#1C1917] leading-relaxed">
                    {entry.sentence}
                  </p>
                  {entry.voiceMemoId && (
                    <VoiceMemoPlayerButton
                      voiceMemoId={entry.voiceMemoId}
                      durationSec={entry.voiceDurationSec}
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* 4. Chinese Mi-zi-ge Handwriting Showcase for Parents */}
      <HandwritingGalleryCard
        records={player.handwritingLog ?? []}
        title="孩子中文米字格手寫作品牆"
        emptyHint="小朋友在中文生字、形近字對比或米字格練寫本完成盲寫對照後，親筆字跡縮圖會自動收藏於此供家長檢閱與下載 PNG！"
        maxVisible={8}
        onDeleteRecord={onDeleteHandwritingRecord}
      />
    </div>
  );
};
