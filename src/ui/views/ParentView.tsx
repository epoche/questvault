import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  CalendarClock,
  Check,
  ClipboardList,
  Copy,
  FileText,
  Flame,
  Lightbulb,
  Mail,
  Mic,
  Printer,
  Settings,
  Settings2,
  ShieldCheck,
  Sparkles,
  Target,
  Tv,
} from 'lucide-react';
import { getAdventureMapSnapshot } from '../../core/adventureMap';
import {
  compute14DayTrend,
  computeWeeklyGoalProgress,
  computeWeeklySnapshot,
  formatWeeklyReportText,
  isBackupOverdue,
  PARENT_PIN_HASH_RE,
} from '../../core/analytics';
import { getLocalDateKey } from '../../core/date';
import type { CustomExamQuestion, WeeklyExamConfig } from '../../core/exam/examTypes';
import { collectWeeklyExamScope } from '../../core/exam/weeklyScopeCollector';
import {
  buildParentActionAlerts,
  computeWeeklyGradeDistribution,
} from '../../core/parentSoloCheck';
import type {
  DifficultyTier,
  FocusTrackId,
  PlayerState,
  SpeechRateMode,
  SubjectId,
  WeeklyGoalConfig,
  WeeklyReportEmailConfig,
  WeeklySchedule,
} from '../../core/types';
import type { ChineseWordSet } from '../../subjects/chinese/types';
import { computeSpellingExamSnapshot } from '../../subjects/english/spellingExamEngine';
import type { SpellingSet } from '../../subjects/english/spellingTypes';
import type { WordSet } from '../../subjects/english/types';
import { DeviceVoiceSyncPanel } from '../components/DeviceVoiceSyncPanel';
import { getPendingVoiceReviewLessons } from '../../core/externalCourses';
import type { TrendScope } from '../../core/learningTrends';
import { getIsoWeekKey } from '../../core/playerHelpers';
import { SCHEDULE_DAY_LABELS } from '../../core/weeklySchedule';
import { PrintableCertificateModal } from '../components/PrintableCertificateModal';
import { WeeklyReportModal } from '../components/WeeklyReportModal';
import type { CloudSyncController } from '../hooks/useCloudSync';
import { useSafeTimers } from '../hooks/useSafeTimers';
import { ParentActivityReviewTab } from './parent/ParentActivityReviewTab';
import { ParentCustomListsPanel } from './parent/ParentCustomListsPanel';
import { ParentExternalCoursesPanel } from './parent/ParentExternalCoursesPanel';
import { ParentLabAccordion, type LabAccordionId } from './parent/ParentLabAccordion';
import { ParentPinGate } from './parent/ParentPinGate';
import { ParentPinSettingsPanel } from './parent/ParentPinSettingsPanel';
import { ParentTodayDigestCard } from './parent/ParentTodayDigestCard';
import { ParentTrendDashboard } from './parent/ParentTrendDashboard';
import { ParentWeeklyPlanner } from './parent/ParentWeeklyPlanner';
import { ParentWeeklyScheduleEditor } from './parent/ParentWeeklyScheduleEditor';

const ParentWeeklyExamPanel = lazy(() =>
  import('./parent/ParentWeeklyExamPanel').then((m) => ({ default: m.ParentWeeklyExamPanel })),
);
const ParentCloudSyncPanel = lazy(() =>
  import('./parent/ParentCloudSyncPanel').then((m) => ({ default: m.ParentCloudSyncPanel })),
);

export type ParentTabId = 'overview' | 'onestudy' | 'planner' | 'exam' | 'activity' | 'settings';

interface ParentViewProps {
  player: PlayerState;
  cloudSync?: CloudSyncController;
  onExit: () => void;
  onStartEnglishRun: (wordSet: WordSet) => void;
  onStartChineseRun: (wordSet: ChineseWordSet) => void;
  onStartSpellingSet?: (set: SpellingSet, initialMode?: 'practice' | 'stage') => void;
  onOpenCustomImporter: (subjectId: 'english' | 'chinese') => void;
  onDeleteCustomSet: (id: string) => void;
  onOpenCustomSpellingImporter?: (initialKind?: 'weekly' | 'competition') => void;
  onDeleteCustomSpellingSet?: (id: string) => void;
  onOpenSpellingExamSetup?: () => void;
  onOpenSpellingPronouncer?: () => void;
  onStartSpellingMistakeRetest?: (scope: 'today' | 'all') => void;
  onOpenSpellingPronouncerWeak?: () => void;
  onStartMistakeClinic?: (opts: {
    subjectFilter?: import('../../core/mixedWarmupEngine').MistakeClinicSubjectFilter;
    todayOnly?: boolean;
    prioritizeKey?: string;
  }) => void;
  onStartMathFluencyWeak?: () => void;
  onStartChineseListeningRetest?: (scope: 'today' | 'all') => void;
  onLaunchBarModelUnit?: (unitId: string) => void;
  onLaunchLogicModule?: (moduleId: import('../../subjects/logic/logicTypes').LogicModuleId) => void;
  onOpenSpellingPrintPrep?: () => void;
  onSetParentPin: (pin: string | undefined, recoveryPhrase?: string) => void;
  onUpdateWeeklyGoal?: (goal: WeeklyGoalConfig) => void;
  onUpdateWeeklyFocusTracks?: (tracks: FocusTrackId[]) => void;
  onRedeemWeeklyReward?: (weekKey: string) => void;
  onSetBaselineTier?: (subjectId: SubjectId, tier: DifficultyTier) => void;
  onSaveWeeklySchedule?: (schedule: WeeklySchedule) => void;
  onDeleteWeeklySchedule?: (weekKey: string) => void;
  onSetScheduleRolloverPolicy?: (policy: import('../../core/types').ScheduleRolloverPolicy) => void;
  onToggleDeferScheduleItemToWeekend?: (weekKey: string, itemId: string) => void;
  onUpsertExternalCourse?: (track: import('../../core/types').ExternalCourseTrack) => void;
  onDeleteExternalCourse?: (courseId: string) => void;
  onUpdateExternalCoursePace?: (courseId: string, lessonsPerWeek: number) => void;
  onToggleSkipExternalLesson?: (courseId: string, lessonId: string) => void;
  onTogglePriorCompletedExternalLesson?: (courseId: string, lessonId: string) => void;
  onMarkExternalLessonsPriorCompletedUpTo?: (courseId: string, lessonId: string) => void;
  onSetCourseAllPriorCompleted?: (courseId: string, markDone: boolean) => void;
  onRemoveExternalLesson?: (courseId: string, lessonId: string) => void;
  onUpdateExternalLessonFlashcards?: (
    courseId: string,
    lessonId: string,
    cards: import('../../core/types').ExternalCustomFlashcard[],
  ) => void;
  onRenameExternalLesson?: (courseId: string, lessonId: string, newTitle: string) => void;
  onSetReturnTaiwanTargetDate?: (dateKey: string | undefined) => void;
  onUpdateReturnTaiwanBlueprint?: (
    patch: Partial<import('../../core/types').ReturnTaiwanBlueprintConfig>,
  ) => void;
  onApplyRecommendedPaces?: () => void;
  onReviewExternalLesson?: (
    courseId: string,
    lessonId: string,
    decision: 'verified-mastered' | 'needs-review',
    note?: string,
  ) => void;
  onUpdateWeeklyReportEmailConfig?: (config: WeeklyReportEmailConfig | undefined) => void;
  onUpdateWeeklyExamConfig?: (patch: Partial<WeeklyExamConfig>) => void;
  onImportCustomExamQuestions?: (questions: CustomExamQuestion[]) => { addedCount: number };
  onDeleteCustomExamQuestion?: (questionId: string) => void;
  onOpenWeeklyExam?: (initialMode?: 'lobby' | 'review' | 'official') => void;
  onLaunchPlacement?: (subjectId: SubjectId) => void;
  onRecordBackup?: () => void;
  onImportState?: (nextState: PlayerState) => void;
  onChangeSpeechRateMode?: (mode: SpeechRateMode) => void;
  onToggleRunGuided?: (runId: string) => void;
  onRemoveSoloCheck?: (questSetId: string) => void;
  onLaunchQuestById?: (questSetId: string) => void;
  onDeleteHandwritingRecord?: (recordId: string, memoId?: string) => void;
}

const LAB_ID_TO_ACCORDION: Record<string, LabAccordionId> = {
  english: 'spelling',
  math: 'subject-labs',
  chinese: 'subject-labs',
  logic: 'logic',
  explore: 'explore',
};

export const ParentView: React.FC<ParentViewProps> = ({
  player,
  cloudSync,
  onExit,
  onStartEnglishRun,
  onStartChineseRun,
  onStartSpellingSet,
  onOpenCustomImporter,
  onDeleteCustomSet,
  onOpenCustomSpellingImporter,
  onDeleteCustomSpellingSet,
  onOpenSpellingExamSetup,
  onOpenSpellingPronouncer,
  onStartSpellingMistakeRetest,
  onOpenSpellingPronouncerWeak,
  onStartMistakeClinic,
  onStartMathFluencyWeak,
  onStartChineseListeningRetest,
  onLaunchBarModelUnit,
  onLaunchLogicModule,
  onOpenSpellingPrintPrep,
  onSetParentPin,
  onUpdateWeeklyGoal,
  onUpdateWeeklyFocusTracks,
  onRedeemWeeklyReward,
  onSetBaselineTier,
  onSaveWeeklySchedule,
  onDeleteWeeklySchedule,
  onSetScheduleRolloverPolicy,
  onToggleDeferScheduleItemToWeekend,
  onUpsertExternalCourse,
  onDeleteExternalCourse,
  onUpdateExternalCoursePace,
  onToggleSkipExternalLesson,
  onTogglePriorCompletedExternalLesson,
  onMarkExternalLessonsPriorCompletedUpTo,
  onSetCourseAllPriorCompleted,
  onRemoveExternalLesson,
  onUpdateExternalLessonFlashcards,
  onRenameExternalLesson,
  onSetReturnTaiwanTargetDate,
  onUpdateReturnTaiwanBlueprint,
  onApplyRecommendedPaces,
  onReviewExternalLesson,
  onUpdateWeeklyReportEmailConfig,
  onUpdateWeeklyExamConfig,
  onImportCustomExamQuestions,
  onDeleteCustomExamQuestion,
  onOpenWeeklyExam,
  onLaunchPlacement,
  onRecordBackup,
  onImportState,
  onChangeSpeechRateMode,
  onToggleRunGuided,
  onRemoveSoloCheck,
  onLaunchQuestById,
  onDeleteHandwritingRecord,
}) => {
  const { scheduleTimeout } = useSafeTimers({ stopSpeechOnUnmount: false });
  const hasSavedPin = Boolean(
    player.parentPinHash && PARENT_PIN_HASH_RE.test(player.parentPinHash),
  );
  const isAutoUnlockParentRemote = Boolean(
    !hasSavedPin &&
      cloudSync?.config?.enabled &&
      cloudSync.config.deviceRole === 'parent-remote',
  );
  const [unlocked, setUnlocked] = useState<boolean>(() => isAutoUnlockParentRemote);
  useEffect(() => {
    if (isAutoUnlockParentRemote) {
      setUnlocked(true);
    }
  }, [isAutoUnlockParentRemote]);
  const [unlockedViaMathReset, setUnlockedViaMathReset] = useState(false);
  const [activeTab, setActiveTab] = useState<ParentTabId>('overview');
  const [focusedAccordion, setFocusedAccordion] = useState<LabAccordionId | null>(null);
  const [showCertificate, setShowCertificate] = useState(false);
  const [weeklyReportOpen, setWeeklyReportOpen] = useState(false);
  const [weeklyReportInitialSettings, setWeeklyReportInitialSettings] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyFallbackText, setCopyFallbackText] = useState<string | null>(null);

  const cloudSyncRef = useRef(cloudSync);
  cloudSyncRef.current = cloudSync;
  const didMountSyncRef = useRef(false);
  useEffect(() => {
    if (didMountSyncRef.current) return;
    const cs = cloudSyncRef.current;
    if (!cs?.config?.enabled) return;
    didMountSyncRef.current = true;
    void cs.syncNow(cs.config.hasLocalChanges ? 'sync' : 'pull-only');
  }, []);

  const openWeeklyReportModal = (openSettings = false) => {
    setWeeklyReportInitialSettings(openSettings);
    setWeeklyReportOpen(true);
  };

  const snapshot = useMemo(() => computeWeeklySnapshot(player), [player]);
  const trend14d = useMemo(() => compute14DayTrend(player, getLocalDateKey()), [player]);
  const gradeDist = useMemo(() => computeWeeklyGradeDistribution(player), [player]);
  const actionAlerts = useMemo(() => buildParentActionAlerts(player), [player]);
  const weeklyGoalProgress = useMemo(() => computeWeeklyGoalProgress(player), [player]);
  const backupStatus = useMemo(() => isBackupOverdue(player), [player]);
  const reportText = useMemo(() => formatWeeklyReportText(player), [player]);
  const pendingVoiceCount = useMemo(() => getPendingVoiceReviewLessons(player).length, [player]);
  const weeklyExamBlindSpotCount = useMemo(
    () => collectWeeklyExamScope(player, getIsoWeekKey()).blindSpotLessons.length,
    [player],
  );
  const spellingExamSnap = useMemo(
    () => computeSpellingExamSnapshot(player, getLocalDateKey()),
    [player],
  );

  const handleCopyReport = async () => {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(reportText);
        setCopied(true);
        setCopyFallbackText(null);
        scheduleTimeout(() => setCopied(false), 2000);
        return;
      }
    } catch {
      // Fall through to inline copy box in strict sandbox environments
    }
    setCopyFallbackText(reportText);
  };

  const handleJumpToLabAccordion = (labId: string) => {
    setFocusedAccordion(LAB_ID_TO_ACCORDION[labId] ?? 'subject-labs');
    setActiveTab('planner');
  };

  const latestPlayerRef = React.useRef(player);
  latestPlayerRef.current = player;

  const [trendScope, setTrendScope] = useState<TrendScope>('combined');
  const [focusCurrentWeekSignal, setFocusCurrentWeekSignal] = useState(0);
  const [externalSyncSummary, setExternalSyncSummary] = useState<string | null>(null);
  const weeklyScheduleRef = useRef<HTMLDivElement | null>(null);
  const trendSectionRef = useRef<HTMLElement | null>(null);

  const handleOpenOneStudyTrend = () => {
    setTrendScope('onestudy');
    setActiveTab('overview');
    scheduleTimeout(() => {
      trendSectionRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  const handleSyncExternalCoursesToCurrentWeek = () => {
    if (!onSaveWeeklySchedule) return;
    const now = new Date();
    const targetWeekKey = getIsoWeekKey(now);
    const weekday = now.getDay() === 0 ? 7 : now.getDay();
    const todayDayIndex = (weekday >= 6 ? 5 : weekday) as 1 | 2 | 3 | 4 | 5;

    void import('../../core/scheduleGenerator')
      .then((mod) => {
        const livePlayer = latestPlayerRef.current;
        const existingSched = livePlayer.weeklySchedules?.[targetWeekKey];
        const existingPace = existingSched?.pace ?? 'steady';
        const generated = mod.generateSmartWeeklySchedule(livePlayer, {
          targetWeekKey,
          pace: existingPace,
          includeCarryoverAndWeaknesses: true,
          now,
        });

        let finalSchedule: WeeklySchedule = generated;

        // If syncing mid-week (Tue–Fri) with an existing schedule, preserve already-scheduled
        // items from earlier days / completed items and fill only open slots (<= perDay) on
        // today..Fri, prioritizing delayed-review and external video lessons first.
        if (existingSched && existingSched.items.length > 0 && todayDayIndex > 1) {
          const perDay = existingPace === 'light' ? 2 : existingPace === 'sprint' ? 4 : 3;
          const kept = existingSched.items.filter(
            (it) => it.dayIndex < todayDayIndex || Boolean(it.completedAt),
          );
          const keptIds = new Set(kept.map((it) => it.questSetId));
          const remainingDays = ([1, 2, 3, 4, 5] as const).filter((d) => d >= todayDayIndex);
          const dayCounts = new Map<number, number>();
          for (const d of remainingDays) {
            dayCounts.set(d, kept.filter((it) => it.dayIndex === d).length);
          }
          const priorityRank = (kind?: string) =>
            kind === 'delayed-review' ? 0 : kind === 'external' ? 1 : 2;
          const incoming = generated.items
            .filter((it) => !keptIds.has(it.questSetId))
            .sort((a, b) => priorityRank(a.kind) - priorityRank(b.kind));

          const remapped: typeof incoming = [];
          let dayCursor = 0;
          for (const item of incoming) {
            let chosen: (1 | 2 | 3 | 4 | 5) | null = null;
            for (let offset = 0; offset < remainingDays.length; offset++) {
              const d = remainingDays[(dayCursor + offset) % remainingDays.length];
              if ((dayCounts.get(d) ?? 0) < perDay) {
                chosen = d;
                dayCursor = (dayCursor + offset + 1) % remainingDays.length;
                break;
              }
            }
            if (!chosen) break;
            dayCounts.set(chosen, (dayCounts.get(chosen) ?? 0) + 1);
            remapped.push({ ...item, dayIndex: chosen });
          }

          finalSchedule = {
            ...generated,
            createdAt: existingSched.createdAt,
            ...(existingSched.rolloverPolicy
              ? { rolloverPolicy: existingSched.rolloverPolicy }
              : {}),
            items: [...kept, ...remapped].slice(0, 30),
          };
        }

        onSaveWeeklySchedule(finalSchedule);

        // Build crisp summary of scheduled OneStudy+ / delayed items, switch to Planner tab & scroll
        const extItems = finalSchedule.items.filter(
          (it) => it.kind === 'external' || it.kind === 'delayed-review',
        );
        const preview = extItems
          .slice(0, 4)
          .map((it) => `${SCHEDULE_DAY_LABELS[it.dayIndex].shortZh}《${it.title}》`)
          .join('、');
        setExternalSyncSummary(
          extItems.length > 0
            ? `✅ 已排入本週（${targetWeekKey}）：${preview}${extItems.length > 4 ? ` 等共 ${extItems.length} 堂` : ''}。可在下方自由左右調整天數或移入「🌴 週末緩衝區」！`
            : `✅ 已同步更新本週（${targetWeekKey}）智慧課表！`,
        );
        setActiveTab('planner');
        setFocusCurrentWeekSignal((n) => n + 1);
        scheduleTimeout(() => {
          weeklyScheduleRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
        }, 120);
      })
      .catch(() => {});
  };

  if (!unlocked) {
    return (
      <ParentPinGate
        hasSavedPin={hasSavedPin}
        parentPinHash={player.parentPinHash}
        parentRecoveryHash={player.parentRecoveryHash}
        onExit={onExit}
        onUnlock={(viaMathReset) => {
          setUnlockedViaMathReset(viaMathReset);
          if (viaMathReset) setActiveTab('settings');
          setUnlocked(true);
        }}
      />
    );
  }

  const adv = getAdventureMapSnapshot(player, getLocalDateKey());
  const pendingSoloCount = snapshot.pendingSoloCheckCount;
  const savedReportRecipients = player.weeklyReportEmailConfig?.recipients ?? [];
  const hasReportWebhook = Boolean(player.weeklyReportEmailConfig?.webhookUrl);

  const tabs: {
    id: ParentTabId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string | number;
    badgeTone?: 'amber' | 'rose';
  }[] = [
    { id: 'overview', label: '本週總覽', icon: BarChart3 },
    {
      id: 'onestudy',
      label: '返台 OneStudy+',
      icon: Tv,
      ...(pendingVoiceCount > 0 ? { badge: pendingVoiceCount, badgeTone: 'amber' as const } : {}),
    },
    { id: 'planner', label: '每週排課', icon: Target },
    {
      id: 'exam',
      label: '每週考卷',
      icon: ShieldCheck,
      ...(weeklyExamBlindSpotCount > 0
        ? { badge: weeklyExamBlindSpotCount, badgeTone: 'amber' as const }
        : {}),
    },
    {
      id: 'activity',
      label: '學習紀錄與複驗',
      icon: ClipboardList,
      ...(pendingSoloCount > 0 ? { badge: pendingSoloCount, badgeTone: 'amber' as const } : {}),
    },
    {
      id: 'settings',
      label: '備份與設定',
      icon: Settings,
      ...(backupStatus.overdue ? { badge: '!', badgeTone: 'rose' as const } : {}),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onExit}
            className="qv-btn shrink-0 whitespace-nowrap inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5DFD3] bg-white px-3.5 py-2 text-xs font-extrabold text-[#57534E]"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span>離開家長室</span>
          </button>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1C1917]">
              家長檢視室 · {player.displayName}
            </h1>
            <p className="text-xs font-semibold text-[#57534E]">
              分頁化儀表板：返台進度、每週排課、把關考卷、親子共學複驗與 PDF／Email 週報
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openWeeklyReportModal(false)}
            data-testid="open-weekly-report-modal-btn"
            className="qv-arcade-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 border-[#1C1917] bg-[#4F46E5] px-3.5 py-2 text-xs font-extrabold text-white"
            style={{ borderBottomColor: '#312E81' }}
          >
            <FileText className="h-4 w-4" />
            <span>每週總覽報告（PDF / Email）</span>
          </button>
          <button
            type="button"
            onClick={() => setShowCertificate(true)}
            className="qv-arcade-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 border-[#1C1917] bg-[#F59E0B] px-3.5 py-2 text-xs font-extrabold text-[#1C1917]"
            style={{ borderBottomColor: '#B45309' }}
          >
            <Award className="h-4 w-4" />
            <span>列印榮譽獎狀</span>
          </button>
          <button
            type="button"
            onClick={handleCopyReport}
            className="qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 border-[#1C1917] bg-[#EFF6FF] px-3.5 py-2 text-xs font-extrabold text-[#1D4ED8]"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            <span>{copied ? '已複製週報！' : '複製文字週報'}</span>
          </button>
        </div>
      </div>

      {/* Inline Copy Fallback (for strict sandbox where Clipboard API is disabled) */}
      {copyFallbackText && (
        <div className="qv-surface rounded-2xl p-4 space-y-2 border-2 border-[#2563EB]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-[#1D4ED8]">
              沙盒環境無法自動存取剪貼簿，請直接選取下方週報文字複製：
            </span>
            <button
              type="button"
              onClick={() => setCopyFallbackText(null)}
              className="text-xs font-extrabold text-[#57534E]"
            >
              關閉
            </button>
          </div>
          <textarea
            readOnly
            value={copyFallbackText}
            rows={7}
            className="w-full rounded-xl border border-[#E5DFD3] bg-[#FAF7F2] p-3 font-mono text-xs text-[#1C1917]"
          />
        </div>
      )}

      {/* 6-Tab Navigation Bar */}
      <div
        role="tablist"
        aria-label="家長檢視室分頁"
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5 rounded-2xl border-2 border-[#E5DFD3] bg-[#F3EFE7] p-1.5"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`parent-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={`parent-panel-${tab.id}`}
              data-testid={`parent-tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`qv-btn inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-2 sm:px-2.5 py-2 font-display text-xs lg:text-[13px] font-extrabold transition-colors ${
                active
                  ? 'bg-[#1C1917] text-white shadow-xs'
                  : 'bg-transparent text-[#57534E] hover:bg-white/70 hover:text-[#1C1917]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{tab.label}</span>
              {tab.badge !== undefined && (
                <span
                  className={`inline-flex min-w-[18px] h-[18px] items-center justify-center rounded-full px-1 text-[10px] font-extrabold tabular-nums ${
                    tab.badgeTone === 'rose'
                      ? 'bg-[#EF4444] text-white'
                      : 'bg-[#F59E0B] text-[#1C1917]'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ═══════════ TAB 1: OVERVIEW (30-Second Quick Glance) ═══════════ */}
      {activeTab === 'overview' && (
        <div
          id="parent-panel-overview"
          role="tabpanel"
          aria-labelledby="parent-tab-overview"
          className="space-y-5"
          data-testid="parent-tab-panel-overview"
        >
          {/* Daily Progress Digest + Cloud Sync Control Card */}
          <ParentTodayDigestCard
            player={player}
            cloudSync={cloudSync}
            onOpenCloudSettings={() => setActiveTab('settings')}
            onJumpToTab={(t) => setActiveTab(t)}
          />

          {/* 30-Second Weekend 3-Action Checklist */}
          <section
            data-testid="parent-weekend-checklist"
            className="rounded-3xl border-2 border-[#D6C7B2] bg-[#FFFDF8] p-4 sm:p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-extrabold text-[#4A3426]">
                ⚡ 忙碌家長 30 秒週末 3 件事
              </h2>
              <span className="text-[11px] font-bold text-[#78716C]">
                平常免排課也會自動推進 · 週末瞄一眼這三格就夠了
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => setActiveTab('onestudy')}
                className="qv-btn flex flex-col items-start justify-between gap-1 rounded-2xl border border-[#FBCFE8] bg-[#FFF5F7] p-3 text-left hover:bg-[#FCE7F3]/70"
              >
                <span className="text-[11px] font-extrabold text-[#BE185D]">1. 驗收小老師學習紀錄</span>
                <span className="font-display text-sm font-extrabold text-[#1C1917]">
                  {pendingVoiceCount > 0 ? `待審閱 ${pendingVoiceCount} 則 →` : '✅ 本週都已閱畢'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('exam')}
                className="qv-btn flex flex-col items-start justify-between gap-1 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-3 text-left hover:bg-[#FEF3C7]/70"
              >
                <span className="text-[11px] font-extrabold text-[#B45309]">2. 查看黃金把關考卷</span>
                <span className="font-display text-sm font-extrabold text-[#1C1917]">
                  {(() => {
                    const rec = player.weeklyExamHistory?.[getIsoWeekKey()];
                    if (rec?.crownAt) return `👑 已得皇冠（${rec.bestScorePct}%）`;
                    if (rec?.passedAt) return `🏆 已過關（${rec.bestScorePct}%）`;
                    if (rec && rec.attempts.length > 0) return `📝 已作答（最高 ${rec.bestScorePct}%）`;
                    return '✨ 尚未作答 · 查看考卷 →';
                  })()}
                </span>
              </button>
              <button
                type="button"
                onClick={() => openWeeklyReportModal(false)}
                className="qv-btn flex flex-col items-start justify-between gap-1 rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] p-3 text-left hover:bg-[#DBEAFE]/70"
              >
                <span className="text-[11px] font-extrabold text-[#1D4ED8]">3. 留存／寄出週報</span>
                <span className="font-display text-sm font-extrabold text-[#1C1917]">
                  {backupStatus.overdue ? '⚠️ 順手存 PDF / 備份 →' : '📄 開啟本週總覽報告 →'}
                </span>
              </button>
            </div>
          </section>

          {/* Spelling Bee Exam Countdown Overview Card (Prominent when active; compact CTA otherwise) */}
          {spellingExamSnap ? (
            <section
              data-testid="parent-overview-spelling-exam-card"
              className="qv-surface rounded-3xl border-2 border-[#F59E0B] bg-gradient-to-r from-[#FFFBEB] via-white to-[#FEF3C7]/60 p-4 sm:p-5 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2.5">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#F59E0B] bg-[#FEF3C7] px-2.5 py-0.5 text-[11px] font-extrabold text-[#92400E] tabular-nums">
                      <CalendarClock className="h-3.5 w-3.5" />
                      <span>
                        {spellingExamSnap.daysUntilExam > 0
                          ? `倒數 ${spellingExamSnap.daysUntilExam} 天 · ${spellingExamSnap.plan.examDate}`
                          : spellingExamSnap.daysUntilExam === 0
                            ? '🌟 今天比賽日'
                            : '🏆 已過考期'}
                      </span>
                    </span>
                    <span className="rounded-full border border-[#DDD6FE] bg-[#F5F3FF] px-2.5 py-0.5 text-[11px] font-extrabold text-[#6D28D9] tabular-nums">
                      備戰度 {spellingExamSnap.readinessPct}%（預期 {spellingExamSnap.expectedReadinessPct}%）
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${
                        spellingExamSnap.paceStatus === 'behind'
                          ? 'border-[#FCA5A5] bg-[#FEF2F2] text-[#B91C1C]'
                          : spellingExamSnap.paceStatus === 'ahead' ||
                              spellingExamSnap.paceStatus === 'completed'
                            ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]'
                            : 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]'
                      }`}
                    >
                      {spellingExamSnap.paceStatus === 'behind'
                        ? '⚠️ 進度偏緊'
                        : spellingExamSnap.paceStatus === 'completed'
                          ? '👑 考前完熟'
                          : spellingExamSnap.paceStatus === 'ahead'
                            ? '✨ 超前進度'
                            : '✅ 穩定推進'}
                    </span>
                  </div>
                  <h2 className="font-display text-base font-extrabold text-[#1C1917]">
                    🐝 {spellingExamSnap.plan.title}
                    <span className="ml-2 text-xs font-bold text-[#57534E]">
                      {spellingExamSnap.scopeLabelZh}（{spellingExamSnap.totalWords} 詞）
                    </span>
                  </h2>
                  <p className="text-xs font-semibold text-[#57534E] tabular-nums">
                    ✅ 穩固 {spellingExamSnap.freshVerifiedCount} · 🔄 SRS 到期{' '}
                    {spellingExamSnap.dueReviewCount} · 🟠 不熟 {spellingExamSnap.needReviewCount}{' '}
                    · ⬜ 未考 {spellingExamSnap.untestedCount} · 今日建議{' '}
                    {spellingExamSnap.dailyQuota.totalTarget} 詞（已完成{' '}
                    {spellingExamSnap.todayProgress.practiced}）
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {onOpenSpellingPronouncer && (
                    <button
                      type="button"
                      onClick={onOpenSpellingPronouncer}
                      className="qv-btn inline-flex items-center gap-1 rounded-xl border-2 border-[#1C1917] bg-[#1E1B4B] px-3 py-1.5 text-xs font-extrabold text-[#FDE047]"
                    >
                      <Mic className="h-3.5 w-3.5" />
                      <span>多語音口考</span>
                    </button>
                  )}
                  {onOpenSpellingPrintPrep && (
                    <button
                      type="button"
                      onClick={onOpenSpellingPrintPrep}
                      className="qv-btn inline-flex items-center gap-1 rounded-xl border-2 border-[#1C1917] bg-white px-2.5 py-1.5 text-xs font-extrabold text-[#1C1917]"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      <span>印高危小抄</span>
                    </button>
                  )}
                  {onOpenSpellingExamSetup && (
                    <button
                      type="button"
                      onClick={onOpenSpellingExamSetup}
                      className="qv-btn inline-flex items-center gap-1 rounded-xl border border-[#D6C7B2] bg-white px-2.5 py-1.5 text-xs font-extrabold text-[#57534E]"
                    >
                      <Settings2 className="h-3.5 w-3.5" />
                      <span>調整</span>
                    </button>
                  )}
                </div>
              </div>
            </section>
          ) : (
            onOpenSpellingExamSetup && (
              <section
                data-testid="parent-overview-spelling-setup-hint"
                className="rounded-3xl border border-dashed border-[#F59E0B] bg-[#FFFDF7] px-4 py-3 flex flex-wrap items-center justify-between gap-2"
              >
                <span className="text-xs font-bold text-[#92400E]">
                  🐝 有即將參加的 Spelling Bee 比賽嗎？設定考期倒數即可自動排課、追蹤記憶曲線並啟用多語音電腦發音官口考！
                </span>
                <button
                  type="button"
                  onClick={onOpenSpellingExamSetup}
                  className="qv-btn inline-flex items-center gap-1 rounded-xl border border-[#F59E0B] bg-[#FEF3C7] px-3 py-1 text-xs font-extrabold text-[#92400E]"
                >
                  <CalendarClock className="h-3.5 w-3.5" />
                  <span>設定備賽倒數</span>
                </button>
              </section>
            )
          )}

          {/* Core 4 KPI Cards */}
          <section className="qv-surface rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-extrabold text-[#1C1917]">
                📊 本週學習總覽（近 7 天）
              </h2>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#E0F2FE] border border-[#7DD3FC] px-3 py-1 text-xs font-extrabold text-[#0369A1] tabular-nums">
                  🗺️ 尋寶 {adv.stampedCount}/7 天
                  {(player.adventureWeeksCleared ?? 0) > 0
                    ? ` · 全勤 ${player.adventureWeeksCleared} 週`
                    : ''}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF7ED] border border-[#FED7AA] px-3 py-1 text-xs font-extrabold text-[#C2410C] tabular-nums">
                  <Flame className="h-3.5 w-3.5 fill-current" />
                  連勝 {snapshot.streakDays} 天 · 活躍 {snapshot.activeDays} 天
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] p-3.5">
                <div className="text-xs font-bold text-[#1D4ED8]">本週完成關卡</div>
                <div className="mt-1 font-display text-2xl font-extrabold text-[#1E3A8A] tabular-nums">
                  {snapshot.totalRuns}
                </div>
                <div className="mt-1 text-[11px] font-semibold text-[#1D4ED8] tabular-nums">
                  獨立 {snapshot.soloRuns} · 共學 {snapshot.assistedRuns}
                </div>
              </div>

              <div className="rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] p-3.5">
                <div className="text-xs font-bold text-[#047857]">獨立平均正確率</div>
                <div className="mt-1 font-display text-2xl font-extrabold text-[#065F46] tabular-nums">
                  {snapshot.soloAvgAccuracyPct !== null
                    ? `${snapshot.soloAvgAccuracyPct}%`
                    : snapshot.totalRuns > 0
                      ? `${snapshot.avgAccuracyPct}%`
                      : '—'}
                </div>
                <div className="mt-1 text-[11px] font-semibold text-[#047857] tabular-nums">
                  精熟 {snapshot.masteredWordsCount} / {snapshot.practicedWordsCount} 詞
                </div>
              </div>

              <div className="rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] p-3.5">
                <div className="text-xs font-bold text-[#B45309]">待獨立複驗關卡</div>
                <div className="mt-1 font-display text-2xl font-extrabold text-[#92400E] tabular-nums">
                  {pendingSoloCount}
                </div>
                <div className="mt-1 text-[11px] font-semibold text-[#B45309] tabular-nums">
                  英 {snapshot.runsBySubject.english} · 數 {snapshot.runsBySubject.math} · 中 {snapshot.runsBySubject.chinese}
                </div>
              </div>

              <div className="rounded-2xl bg-[#FDF2F8] border border-[#FBCFE8] p-3.5">
                <div className="text-xs font-bold text-[#BE185D]">本週目標＆造句</div>
                <div className="mt-1 font-display text-2xl font-extrabold text-[#9D174D] tabular-nums">
                  {weeklyGoalProgress.enabled ? `${weeklyGoalProgress.pct}%` : `${snapshot.writingCountThisWeek} 句`}
                </div>
                <div className="mt-1 text-[11px] font-semibold text-[#BE185D] tabular-nums">
                  {weeklyGoalProgress.enabled
                    ? `${weeklyGoalProgress.totalDone}/${weeklyGoalProgress.totalTarget} 關 · 造句 ${snapshot.writingCountThisWeek} 句`
                    : `累積 ${player.writingLog.length} 篇造句`}
                </div>
              </div>
            </div>
          </section>

          {/* Actionable Alerts + Weekly G2-G5 Grade Distribution (2-column on desktop/iPad) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Smart Action Alerts */}
            <section
              data-testid="parent-action-alerts"
              className="qv-surface rounded-3xl p-5 space-y-3 border-2 border-[#E5DFD3]"
            >
              <div className="flex items-center gap-2">
                <Lightbulb className="h-5 w-5 shrink-0 text-[#D97706]" />
                <h2 className="font-display text-base sm:text-lg font-extrabold text-[#1C1917]">
                  本週待留意事項
                </h2>
              </div>

              {actionAlerts.length === 0 ? (
                <div className="rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] p-4 text-xs sm:text-sm font-bold text-[#047857]">
                  🌟 目前一切節奏穩定！沒有待複驗關卡、沒有備份逾期，也沒有明顯低年級偏刷現象。
                </div>
              ) : (
                <div className="space-y-2.5">
                  {actionAlerts.map((alert) => {
                    const toneCls =
                      alert.tone === 'rose'
                        ? 'border-[#FECACA] bg-[#FEF2F2]'
                        : alert.tone === 'blue'
                          ? 'border-[#BFDBFE] bg-[#EFF6FF]'
                          : 'border-[#FDE68A] bg-[#FFFBEB]';
                    return (
                      <div
                        key={alert.id}
                        className={`rounded-2xl border p-3.5 flex items-center justify-between gap-3 ${toneCls}`}
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="font-display text-xs sm:text-sm font-extrabold text-[#1C1917]">
                            {alert.emoji} {alert.title}
                          </div>
                          <p className="text-[11px] font-semibold text-[#57534E] leading-snug">
                            {alert.detail}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTab(alert.actionTab)}
                          className="qv-btn shrink-0 inline-flex items-center gap-1 rounded-xl border border-[#1C1917]/20 bg-white px-2.5 py-1.5 text-[11px] font-extrabold text-[#1C1917]"
                        >
                          <span>{alert.actionLabel}</span>
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Weekly Grade Distribution (G2-G6) */}
            <section
              data-testid="parent-grade-distribution"
              className="qv-surface rounded-3xl p-5 space-y-3 border-2 border-[#E5DFD3]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-base sm:text-lg font-extrabold text-[#1C1917]">
                  🎓 本週練習年級分布（G2–G6）
                </h2>
                <span className="rounded-full bg-[#F5F3FF] border border-[#DDD6FE] px-2.5 py-0.5 text-[11px] font-extrabold text-[#6D28D9] tabular-nums">
                  設定主力：G{gradeDist.targetGrade}
                </span>
              </div>

              {gradeDist.totalTaggedRuns === 0 ? (
                <div className="rounded-2xl border border-[#E5DFD3] bg-[#FAF7F2] p-4 text-xs font-semibold text-[#57534E]">
                  近 7 天尚無分年級關卡紀錄。孩子完成練習後，這裡會自動顯示 G2–G6 的選題難度分布，幫助判斷是否避重就輕。
                </div>
              ) : (
                <div className="space-y-2.5">
                  {gradeDist.rows.map((row) => {
                    const isBelow = row.tier + 1 < gradeDist.targetGrade;
                    const barColor =
                      row.tier === 1
                        ? '#059669'
                        : row.tier === 2
                          ? '#2563EB'
                          : row.tier === 3
                            ? '#7C3AED'
                            : row.tier === 4
                              ? '#D97706'
                              : '#E11D48';
                    return (
                      <div key={row.tier} className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-extrabold tabular-nums">
                          <span className="text-[#1C1917]">
                            {row.gradeLabel}（{row.zhLabel}）
                            {isBelow && row.runs > 0 && (
                              <span className="ml-1.5 text-[10px] font-bold text-[#78716C]">
                                · 低於設定年級
                              </span>
                            )}
                          </span>
                          <span className="text-[#57534E]">
                            {row.runs} 關（{row.pct}%）
                          </span>
                        </div>
                        <div className="h-2.5 w-full rounded-full bg-[#F3EFE7] overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{ width: `${row.pct}%`, backgroundColor: barColor }}
                          />
                        </div>
                      </div>
                    );
                  })}

                  <p className="pt-1 text-[11px] font-semibold text-[#57534E]">
                    {gradeDist.mostlyBelowTarget
                      ? `💡 近 7 天有 ${gradeDist.belowTargetPct}%（${gradeDist.belowTargetRuns}/${gradeDist.totalTaggedRuns} 關）集中在低年級題目，可在排課頁設定「本週重點」引導回主年級。`
                      : `✅ 近 7 天共 ${gradeDist.totalTaggedRuns} 關有年級標籤，選題難度分配均衡。`}
                  </p>
                </div>
              )}
            </section>
          </div>

          {/* Flexible Multi-Track Learning Trend Dashboard (2-Year History) + 5-Hall Progress */}
          <section
            ref={trendSectionRef}
            data-testid="parent-14d-trend-section"
            className="space-y-4"
          >
            <ParentTrendDashboard
              player={player}
              controlledScope={trendScope}
              onScopeChange={setTrendScope}
            />

            <div className="qv-surface rounded-3xl p-4 sm:p-5 space-y-3 border-2 border-[#BFDBFE] bg-[#F8FBFF]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 shrink-0 text-[#2563EB]" />
                  <h3 className="font-display text-sm sm:text-base font-extrabold text-[#1C1917]">
                    五大學習館累積完成進度
                  </h3>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#93C5FD] px-2.5 py-0.5 text-[11px] font-extrabold text-[#1D4ED8] tabular-nums">
                  近 14 天 {trend14d.totalRuns14d} 關 · 活躍 {trend14d.activeDays14d} 天
                  {trend14d.avgAccuracy14d !== null ? ` · 均分 ${trend14d.avgAccuracy14d}%` : ''}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                {trend14d.labCoverage.map((lab) => (
                  <button
                    key={lab.id}
                    type="button"
                    onClick={() => handleJumpToLabAccordion(lab.id)}
                    className="qv-btn rounded-2xl border border-[#E5DFD3] p-3 space-y-2 text-left hover:border-[#1C1917]/40 transition-colors"
                    style={{ backgroundColor: lab.bgHex }}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-extrabold text-[#1C1917]">
                        {lab.emoji} {lab.zhLabel}
                      </span>
                      <span
                        className="font-display text-xs font-extrabold tabular-nums"
                        style={{ color: lab.colorHex }}
                      >
                        {lab.pct}%
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-white/80 overflow-hidden border border-[#E5DFD3]/70">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${lab.pct}%`, backgroundColor: lab.colorHex }}
                      />
                    </div>
                    <div className="text-[11px] font-bold text-[#57534E] tabular-nums">
                      已過關 {lab.completed} / {lab.total} 單元 →
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </section>
          {/* Quick Weekly Summary Report Card (PDF / Email / Apps Script) */}
          <section
            data-testid="overview-weekly-report-card"
            className="qv-surface rounded-3xl p-4 sm:p-5 border-2 border-[#C7D2FE] bg-gradient-to-r from-[#EEF2FF] to-[#F8FAFC] flex flex-wrap items-center justify-between gap-3"
          >
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 shrink-0 text-[#4F46E5]" />
                <h3 className="font-display text-sm sm:text-base font-extrabold text-[#1E1B4B]">
                  每週學習總覽報告（含本週延後清單、下週課表、返台進度與弱點）
                </h3>
              </div>
              <p className="text-xs font-semibold text-[#475569]">
                {savedReportRecipients.length > 0
                  ? `已設定收件人：${savedReportRecipients.join('、')}${
                      hasReportWebhook ? ' · 已啟用 Apps Script 一鍵背景直寄' : ''
                    }`
                  : '支援一鍵匯出乾淨 A4 PDF、開啟郵件 App 寄出、貼到 LINE，或設定免費 Gmail 一鍵背景直寄。'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => openWeeklyReportModal(false)}
                className="qv-arcade-btn inline-flex items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#4F46E5] px-4 py-2 font-display text-xs font-extrabold text-white"
                style={{ borderBottomColor: '#312E81' }}
              >
                <FileText className="h-4 w-4" />
                <span>檢視週報 / 匯出 PDF</span>
              </button>
              <button
                type="button"
                onClick={() => openWeeklyReportModal(true)}
                className="qv-btn inline-flex items-center gap-1.5 rounded-2xl border border-[#C7D2FE] bg-white px-3 py-2 text-xs font-extrabold text-[#3730A3]"
              >
                <Mail className="h-3.5 w-3.5" />
                <span>設定收件 Email</span>
              </button>
            </div>
          </section>
        </div>
      )}

      {/* ═══════════ TAB 2: RETURN-TO-TAIWAN & ONESTUDY+ HUB ═══════════ */}
      {activeTab === 'onestudy' && (
        <div
          id="parent-panel-onestudy"
          role="tabpanel"
          aria-labelledby="parent-tab-onestudy"
          className="space-y-6"
          data-testid="parent-tab-panel-onestudy"
        >
          {onUpsertExternalCourse &&
          onDeleteExternalCourse &&
          onUpdateExternalCoursePace &&
          onToggleSkipExternalLesson &&
          onRemoveExternalLesson &&
          onUpdateExternalLessonFlashcards &&
          onSetReturnTaiwanTargetDate &&
          onReviewExternalLesson ? (
            <ParentExternalCoursesPanel
              player={player}
              onUpsertCourse={onUpsertExternalCourse}
              onDeleteCourse={onDeleteExternalCourse}
              onUpdateCoursePace={onUpdateExternalCoursePace}
              onToggleSkipLesson={onToggleSkipExternalLesson}
              onTogglePriorCompletedLesson={onTogglePriorCompletedExternalLesson}
              onMarkLessonsPriorCompletedUpTo={onMarkExternalLessonsPriorCompletedUpTo}
              onSetCourseAllPriorCompleted={onSetCourseAllPriorCompleted}
              onRemoveLesson={onRemoveExternalLesson}
              onUpdateLessonFlashcards={onUpdateExternalLessonFlashcards}
              onRenameLesson={onRenameExternalLesson}
              onSetReturnTargetDate={onSetReturnTaiwanTargetDate}
              onUpdateBlueprint={onUpdateReturnTaiwanBlueprint}
              onApplyRecommendedPaces={onApplyRecommendedPaces}
              onReviewExternalLesson={onReviewExternalLesson}
              onLaunchPlacement={onLaunchPlacement}
              onApplyCoursesToWeeklySchedule={handleSyncExternalCoursesToCurrentWeek}
              onOpenOneStudyTrend={handleOpenOneStudyTrend}
            />
          ) : (
            <section className="qv-surface rounded-3xl p-6 text-sm font-bold text-[#57534E]">
              目前尚未啟用 OneStudy+ 外部課程管理功能。
            </section>
          )}
        </div>
      )}

      {/* ═══════════ TAB 3: ACTIVITY LOG, SOLO VERIFICATION, WEAK SPOTS & WRITING ═══════════ */}
      {activeTab === 'activity' && (
        <ParentActivityReviewTab
          player={player}
          onStartEnglishRun={onStartEnglishRun}
          onStartChineseRun={onStartChineseRun}
          onStartSpellingMistakeRetest={onStartSpellingMistakeRetest}
          onOpenSpellingPronouncerWeak={onOpenSpellingPronouncerWeak}
          onStartMistakeClinic={onStartMistakeClinic}
          onStartMathFluencyWeak={onStartMathFluencyWeak}
          onStartChineseListeningRetest={onStartChineseListeningRetest}
          onLaunchBarModelUnit={onLaunchBarModelUnit}
          onLaunchLogicModule={onLaunchLogicModule}
          onToggleRunGuided={onToggleRunGuided}
          onRemoveSoloCheck={onRemoveSoloCheck}
          onLaunchQuestById={onLaunchQuestById}
          onDeleteHandwritingRecord={onDeleteHandwritingRecord}
        />
      )}

      {/* ═══════════ TAB 4: WEEKLY SCHEDULE, PLANNER, CUSTOM LISTS & LAB ACCORDION ═══════════ */}
      {activeTab === 'planner' && (
        <div
          id="parent-panel-planner"
          role="tabpanel"
          aria-labelledby="parent-tab-planner"
          className="space-y-6"
          data-testid="parent-tab-panel-planner"
        >
          <div ref={weeklyScheduleRef}>
            <ParentWeeklyScheduleEditor
              player={player}
              onSetBaselineTier={onSetBaselineTier}
              onSaveWeeklySchedule={onSaveWeeklySchedule}
              onDeleteWeeklySchedule={onDeleteWeeklySchedule}
              onSetRolloverPolicy={onSetScheduleRolloverPolicy}
              onToggleDeferToWeekend={onToggleDeferScheduleItemToWeekend}
              onApplyRecommendedPaces={onApplyRecommendedPaces}
              onOpenOneStudyTab={() => setActiveTab('onestudy')}
              focusCurrentWeekSignal={focusCurrentWeekSignal}
              externalSyncSummary={externalSyncSummary}
            />
          </div>

          <ParentWeeklyPlanner
            player={player}
            onUpdateWeeklyGoal={onUpdateWeeklyGoal}
            onUpdateWeeklyFocusTracks={onUpdateWeeklyFocusTracks}
            onRedeemWeeklyReward={onRedeemWeeklyReward}
          />

          <ParentCustomListsPanel
            player={player}
            onStartEnglishRun={onStartEnglishRun}
            onStartChineseRun={onStartChineseRun}
            onStartSpellingSet={onStartSpellingSet}
            onOpenCustomImporter={onOpenCustomImporter}
            onDeleteCustomSet={onDeleteCustomSet}
            onOpenCustomSpellingImporter={onOpenCustomSpellingImporter}
            onDeleteCustomSpellingSet={onDeleteCustomSpellingSet}
          />

          <ParentLabAccordion
            player={player}
            initialOpenSection={focusedAccordion}
            onOpenSpellingExamSetup={onOpenSpellingExamSetup}
            onOpenSpellingPronouncer={onOpenSpellingPronouncer}
            onOpenSpellingPrintPrep={onOpenSpellingPrintPrep}
          />
        </div>
      )}

      {/* ═══════════ TAB 5: WEEKLY GATEKEEPER EXAM & AI BANK ═══════════ */}
      {activeTab === 'exam' && (
        <div
          id="parent-panel-exam"
          role="tabpanel"
          aria-labelledby="parent-tab-exam"
          className="space-y-6"
          data-testid="parent-tab-panel-exam"
        >
          <Suspense
            fallback={
              <div className="qv-surface rounded-3xl p-6 text-center text-sm font-bold text-[#57534E]">
                載入每週把關考卷控制台...
              </div>
            }
          >
            <ParentWeeklyExamPanel
              player={player}
              onUpdateConfig={(patch) => onUpdateWeeklyExamConfig?.(patch)}
              onImportCustomQuestions={(qs) =>
                onImportCustomExamQuestions?.(qs) ?? { addedCount: 0 }
              }
              onDeleteCustomQuestion={(id) => onDeleteCustomExamQuestion?.(id)}
              onOpenExamForChild={onOpenWeeklyExam}
            />
          </Suspense>
        </div>
      )}

      {/* ═══════════ TAB 6: BACKUP, SYNC, EMAIL REPORT & PIN SECURITY ═══════════ */}
      {activeTab === 'settings' && (
        <div
          id="parent-panel-settings"
          role="tabpanel"
          aria-labelledby="parent-tab-settings"
          className="space-y-5"
          data-testid="parent-tab-panel-settings"
        >
          {cloudSync && (
            <Suspense
              fallback={
                <div className="qv-surface rounded-3xl p-6 text-center text-sm font-bold text-[#57534E]">
                  載入家庭私有雲同步設定...
                </div>
              }
            >
              <ParentCloudSyncPanel
                player={player}
                cloudSync={cloudSync}
                onUpdateWeeklyReportEmailConfig={onUpdateWeeklyReportEmailConfig}
              />
            </Suspense>
          )}

          <section
            data-testid="settings-weekly-report-email-card"
            className="qv-surface rounded-3xl p-5 border-2 border-[#C7D2FE] bg-[#F8FAFF] flex flex-wrap items-center justify-between gap-3"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0 text-[#4F46E5]" />
                <h2 className="font-display text-base font-extrabold text-[#1C1917]">
                  每週總覽報告 Email 與一鍵直寄設定
                </h2>
              </div>
              <p className="text-xs font-semibold text-[#57534E]">
                {savedReportRecipients.length > 0
                  ? `目前收件信箱：${savedReportRecipients.join('、')}${
                      hasReportWebhook ? '（已綁定本機 Google Apps Script 一鍵直寄）' : '（使用系統郵件 App 寄送）'
                    }`
                  : '尚未設定收件人 Email。設定後可一鍵將每週摘要與下週課表寄到家長信箱。'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => openWeeklyReportModal(true)}
              className="qv-btn inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1C1917] bg-white px-3.5 py-2 text-xs font-extrabold text-[#1C1917]"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>管理收件人與 Apps Script</span>
            </button>
          </section>

          <ParentPinSettingsPanel
            player={player}
            hasSavedPin={hasSavedPin}
            unlockedViaMathReset={unlockedViaMathReset}
            onSetParentPin={onSetParentPin}
            onPinUpdated={() => setUnlockedViaMathReset(false)}
            onRecordBackup={onRecordBackup}
            onImportState={onImportState}
            isIosSafariNonPwa={
              typeof window !== 'undefined' &&
              typeof navigator !== 'undefined' &&
              /iPad|iPhone|iPod/i.test(navigator.userAgent) &&
              !(window.matchMedia?.('(display-mode: standalone)').matches ||
                (navigator as Navigator & { standalone?: boolean }).standalone === true)
            }
          />

          <DeviceVoiceSyncPanel
            player={player}
            onImportState={onImportState}
            onRecordBackup={onRecordBackup}
            onChangeSpeechRateMode={onChangeSpeechRateMode}
            compact
          />
        </div>
      )}

      {showCertificate && (
        <PrintableCertificateModal
          player={player}
          onClose={() => setShowCertificate(false)}
        />
      )}

      <WeeklyReportModal
        open={weeklyReportOpen}
        onClose={() => setWeeklyReportOpen(false)}
        player={player}
        initialOpenSettings={weeklyReportInitialSettings}
        onSaveEmailConfig={(cfg) => onUpdateWeeklyReportEmailConfig?.(cfg)}
      />
    </div>
  );
};
