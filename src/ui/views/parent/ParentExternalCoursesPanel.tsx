import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookMarked,
  CalendarPlus,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  FileText,
  Mic,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  SkipForward,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  Tv,
} from 'lucide-react';
import {
  computeReturnTaiwanProgress,
  EXTERNAL_GRADE_LABELS,
  EXTERNAL_PARENT_VERIFY_BONUS,
  EXTERNAL_PUBLISHER_META,
  EXTERNAL_SUBJECT_META,
  getPendingVoiceReviewLessons,
  getRecommendedStartGradeForSubject,
  isExternalLessonDone,
  ORDERED_EXTERNAL_GRADES,
  parseCustomFlashcardsText,
  RETURN_TAIWAN_BUFFER_PRESETS,
  resolveDelayedReviewModeForLesson,
  VALID_BLUEPRINT_SUBJECTS,
} from '../../../core/externalCourses';
import type { ExternalCourseTemplate } from '../../../core/externalCourseTemplates';
import { getLocalDateKey } from '../../../core/date';
import { loadVoiceMemo } from '../../../core/voiceMemoStore';
import type {
  ExternalCourseTrack,
  ExternalCustomFlashcard,
  ExternalGradeLevel,
  ExternalPublisherId,
  ExternalSubjectId,
  PlayerState,
  ReturnTaiwanBlueprintConfig,
  ReturnTaiwanBlueprintSubject,
  ReturnTaiwanBufferPreset,
  SubjectId,
} from '../../../core/types';
import { ReturnTaiwanSubjectProgressSvg } from '../../artwork/ParentTrendSvg';

interface ParentExternalCoursesPanelProps {
  player: PlayerState;
  onUpsertCourse: (track: ExternalCourseTrack) => void;
  onDeleteCourse: (courseId: string) => void;
  onUpdateCoursePace: (courseId: string, lessonsPerWeek: number) => void;
  onToggleSkipLesson: (courseId: string, lessonId: string) => void;
  onTogglePriorCompletedLesson?: (courseId: string, lessonId: string) => void;
  onMarkLessonsPriorCompletedUpTo?: (courseId: string, lessonId: string) => void;
  onSetCourseAllPriorCompleted?: (courseId: string, markDone: boolean) => void;
  onRemoveLesson: (courseId: string, lessonId: string) => void;
  onUpdateLessonFlashcards: (
    courseId: string,
    lessonId: string,
    cards: ExternalCustomFlashcard[],
  ) => void;
  onRenameLesson?: (courseId: string, lessonId: string, newTitle: string) => void;
  onSetReturnTargetDate: (dateKey: string | undefined) => void;
  onUpdateBlueprint?: (patch: Partial<ReturnTaiwanBlueprintConfig>) => void;
  onApplyRecommendedPaces?: () => void;
  onReviewExternalLesson: (
    courseId: string,
    lessonId: string,
    decision: 'verified-mastered' | 'needs-review',
    note?: string,
  ) => void;
  onLaunchPlacement?: (subjectId: SubjectId) => void;
  onApplyCoursesToWeeklySchedule?: () => void;
  onOpenOneStudyTrend?: () => void;
}

const GRADE_OPTIONS: ExternalGradeLevel[] = [
  'g2-1',
  'g2-2',
  'g3-1',
  'g3-2',
  'g4-1',
  'g4-2',
  'g5-1',
  'g5-2',
  'g6-1',
  'g6-2',
  'custom',
];

const SUBJECT_OPTIONS: ExternalSubjectId[] = ['chinese', 'math', 'life', 'science', 'social', 'english'];

const PACE_OPTIONS: readonly { value: number; label: string }[] = [
  { value: 0.5, label: '每 2 週 1 課 (0.5)' },
  { value: 1, label: '每週 1 課' },
  { value: 1.5, label: '每週 1.5 課' },
  { value: 2, label: '每週 2 課' },
  { value: 2.5, label: '每週 2.5 課' },
  { value: 3, label: '每週 3 課' },
  { value: 3.5, label: '每週 3.5 課' },
  { value: 4, label: '每週 4 課' },
  { value: 4.5, label: '每週 4.5 課' },
  { value: 5, label: '每週 5 課' },
];

const PUBLISHER_TABS: readonly {
  id: ExternalPublisherId;
  badge: string;
  label: string;
}[] = [
  { id: 'nani', badge: '📘', label: '南一版（OneStudy+ 115）' },
  { id: 'kanghsuan', badge: '📗', label: '康軒版（OneStudy+ 115）' },
  { id: 'hanlin', badge: '📙', label: '翰林版（OneStudy+ 115）' },
  { id: 'generic', badge: '🧭', label: '108 課綱通用（不限版本）' },
];

const SELF_RATING_LABEL: Record<string, { label: string; cls: string }> = {
  'got-it': { label: '😎 自評：完全懂了', cls: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]' },
  fuzzy: { label: '🤔 自評：有點模糊', cls: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]' },
  'need-help': { label: '🆘 自評：需要爸媽陪', cls: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]' },
};

export const ParentExternalCoursesPanel: React.FC<ParentExternalCoursesPanelProps> = ({
  player,
  onUpsertCourse,
  onDeleteCourse,
  onUpdateCoursePace,
  onToggleSkipLesson,
  onTogglePriorCompletedLesson,
  onMarkLessonsPriorCompletedUpTo,
  onSetCourseAllPriorCompleted,
  onRemoveLesson,
  onUpdateLessonFlashcards,
  onRenameLesson,
  onSetReturnTargetDate,
  onUpdateBlueprint,
  onApplyRecommendedPaces,
  onReviewExternalLesson,
  onLaunchPlacement,
  onApplyCoursesToWeeklySchedule,
  onOpenOneStudyTrend,
}) => {
  const [templateDrawerOpen, setTemplateDrawerOpen] = useState(false);
  const [customDrawerOpen, setCustomDrawerOpen] = useState(false);
  const [templates, setTemplates] = useState<readonly ExternalCourseTemplate[]>([]);
  const [tplPublisherFilter, setTplPublisherFilter] = useState<ExternalPublisherId>('nani');
  const [tplSubjectFilter, setTplSubjectFilter] = useState<ExternalSubjectId | 'all'>('all');
  const [tplGradeFilter, setTplGradeFilter] = useState<'all' | 'g2' | 'g3' | 'g4' | 'g5' | 'g6'>('all');
  const [expandedCourseIds, setExpandedCourseIds] = useState<Record<string, boolean>>({});
  const [editingFlashcardKey, setEditingFlashcardKey] = useState<string | null>(null);
  const [flashcardDraft, setFlashcardDraft] = useState('');
  const [renamingLessonKey, setRenamingLessonKey] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  // Custom syllabus paste inputs
  const [customPlatform, setCustomPlatform] = useState('OneStudy+');
  const [customSubject, setCustomSubject] = useState<ExternalSubjectId>('chinese');
  const [customGrade, setCustomGrade] = useState<ExternalGradeLevel>('g3-1');
  const [customTitle, setCustomTitle] = useState('');
  const [customBaseUrl, setCustomBaseUrl] = useState('https://live-study.oneclass.com.tw/');
  const [customPace, setCustomPace] = useState(2);
  const [customSyllabus, setCustomSyllabus] = useState('');

  // Loaded voice memo ObjectURLs for Parent Voice Inbox (revoked cleanly on unmount)
  const [loadedAudioUrls, setLoadedAudioUrls] = useState<Record<string, string | 'missing'>>({});
  const audioUrlsRef = useRef<Record<string, string>>({});
  const loadingAudioIdsRef = useRef<Set<string>>(new Set());
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      for (const url of Object.values(audioUrlsRef.current)) {
        try {
          URL.revokeObjectURL(url);
        } catch {
          // ignore
        }
      }
      audioUrlsRef.current = {};
      loadingAudioIdsRef.current.clear();
    };
  }, []);

  // Lazily load G2–G5 Taiwan 108 templates ONLY when parent opens the template or custom drawer
  useEffect(() => {
    if (!templateDrawerOpen && !customDrawerOpen) return;
    if (templates.length > 0) return;
    let active = true;
    void import('../../../core/externalCourseTemplates')
      .then((mod) => {
        if (active) setTemplates(mod.TAIWAN_EXTERNAL_COURSE_TEMPLATES);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [templateDrawerOpen, customDrawerOpen, templates.length]);

  const progress = useMemo(() => computeReturnTaiwanProgress(player), [player]);
  const pendingVoices = useMemo(() => getPendingVoiceReviewLessons(player), [player]);
  const zhRec = useMemo(() => getRecommendedStartGradeForSubject(player, 'chinese'), [player]);
  const mathRec = useMemo(() => getRecommendedStartGradeForSubject(player, 'math'), [player]);

  const courses = player.externalCourses ?? [];

  const filteredTemplates = useMemo(() => {
    return templates.filter((t) => {
      if (t.publisher !== tplPublisherFilter) return false;
      if (tplSubjectFilter !== 'all' && t.subjectId !== tplSubjectFilter) return false;
      if (tplGradeFilter !== 'all' && !t.gradeLevel.startsWith(tplGradeFilter)) return false;
      return true;
    });
  }, [templates, tplPublisherFilter, tplSubjectFilter, tplGradeFilter]);

  const handleLoadAudio = async (memoId: string) => {
    if (loadedAudioUrls[memoId] || loadingAudioIdsRef.current.has(memoId)) return;
    loadingAudioIdsRef.current.add(memoId);
    try {
      const loaded = await loadVoiceMemo(memoId);
      if (!mountedRef.current) return;
      if (!loaded) {
        setLoadedAudioUrls((prev) => ({ ...prev, [memoId]: 'missing' }));
        return;
      }
      if (audioUrlsRef.current[memoId]) {
        try {
          URL.revokeObjectURL(audioUrlsRef.current[memoId]);
        } catch {
          // ignore
        }
      }
      const url = URL.createObjectURL(loaded.blob);
      audioUrlsRef.current[memoId] = url;
      setLoadedAudioUrls((prev) => ({ ...prev, [memoId]: url }));
    } finally {
      loadingAudioIdsRef.current.delete(memoId);
    }
  };

  const handleImportTemplate = async (tpl: ExternalCourseTemplate) => {
    const mod = await import('../../../core/externalCourseTemplates');
    const track = mod.instantiateExternalTemplate(tpl, player);
    onUpsertCourse(track);
    setExpandedCourseIds((prev) => ({ ...prev, [track.id]: true }));
    setFeedbackBanner(
      `已加入「${track.title}」（共 ${track.lessons.length} 單元），點下方「一鍵排進本週課表」就會自動出現在小朋友的今日任務！`,
    );
  };

  const handleCreateCustomCourse = async () => {
    if (!customSyllabus.trim()) return;
    const mod = await import('../../../core/externalCourseTemplates');
    const track = mod.buildCustomExternalCourseTrack(
      {
        platformName: customPlatform,
        subjectId: customSubject,
        gradeLevel: customGrade,
        title:
          customTitle.trim() ||
          `${customPlatform} ${EXTERNAL_GRADE_LABELS[customGrade]}${EXTERNAL_SUBJECT_META[customSubject].labelZh}`,
        baseUrl: customBaseUrl,
        lessonsPerWeek: customPace,
        rawSyllabusText: customSyllabus,
      },
      player,
    );
    if (!track) return;
    onUpsertCourse(track);
    setExpandedCourseIds((prev) => ({ ...prev, [track.id]: true }));
    setCustomTitle('');
    setCustomSyllabus('');
    setCustomDrawerOpen(false);
    setFeedbackBanner(
      `已建立自訂課程「${track.title}」（共 ${track.lessons.length} 課，已自動配對對應關卡與 3 天延遲驗收）！`,
    );
  };

  const paceStatusPill = (() => {
    if (progress.paceStatus === 'completed') {
      return { text: '🎉 全部已完課！', cls: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]' };
    }
    if (progress.paceStatus === 'ahead') {
      return { text: '🚀 進度超前目標！', cls: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]' };
    }
    if (progress.paceStatus === 'on-track') {
      return { text: '✅ 符合返台節奏', cls: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]' };
    }
    if (progress.paceStatus === 'behind') {
      return { text: '⚠️ 進度微落後，建議每週多排 1 課', cls: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]' };
    }
    return null;
  })();

  return (
    <section
      data-testid="parent-return-taiwan-hub"
      className="qv-surface rounded-3xl p-5 sm:p-6 space-y-5 border-2 border-[#1C1917] bg-gradient-to-br from-[#FFFDF9] via-white to-[#FDF2F8]/40"
    >
      {/* Header + Return-to-Taiwan Target Date */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Compass className="h-5 w-5 shrink-0 text-[#BE185D]" />
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#1C1917]">
              返台銜接學習總控台（OneStudy+ 外部課程）
            </h2>
            {paceStatusPill && (
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${paceStatusPill.cls}`}
              >
                {paceStatusPill.text}
              </span>
            )}
          </div>
          <p className="text-xs font-semibold text-[#57534E]">
            匯入小二～小六（銜接國一）全學期目錄，自動拆解進週一～週五課表；看完影片交 60 秒小老師語音、3 天後自動驗收（內建配對／自訂抽考卡／30 秒盲考語音三層保底）。
          </p>
        </div>

        <div className="flex flex-col items-start sm:items-end gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <label
              htmlFor="return-tw-target-date"
              className="text-xs font-extrabold text-[#57534E] inline-flex items-center gap-1"
            >
              <Target className="h-3.5 w-3.5 text-[#BE185D]" />
              <span>返台目標日：</span>
            </label>
            <input
              id="return-tw-target-date"
              data-testid="return-tw-target-date-input"
              type="date"
              value={player.returnTaiwanTargetDate ?? ''}
              onChange={(e) => onSetReturnTargetDate(e.target.value || undefined)}
              className="rounded-xl border-2 border-[#E5DFD3] bg-white px-2.5 py-1.5 text-xs font-extrabold text-[#1C1917] focus:border-[#2563EB] focus:outline-none"
            />
            {player.returnTaiwanTargetDate && (
              <button
                type="button"
                onClick={() => onSetReturnTargetDate(undefined)}
                className="rounded-lg border border-[#E5DFD3] bg-[#FAF7F2] px-2 py-1 text-[10px] font-extrabold text-[#78716C] hover:text-[#1C1917]"
              >
                清除
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                { years: 1, label: '1年後' },
                { years: 2, label: '2年後' },
                { years: 3, label: '3年後・銜接國一' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.years}
                type="button"
                data-testid={`return-tw-preset-${opt.years}y`}
                onClick={() => {
                  const base = new Date();
                  const target = new Date(
                    base.getFullYear() + opt.years,
                    base.getMonth(),
                    base.getDate(),
                    12,
                    0,
                    0,
                  );
                  onSetReturnTargetDate(getLocalDateKey(target));
                }}
                className="rounded-full border border-[#FBCFE8] bg-[#FDF2F8] px-2 py-0.5 text-[10px] font-extrabold text-[#BE185D] hover:bg-[#FCE7F3]"
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 🎯 Return-to-Taiwan Realistic Pacing Alert Banner */}
      {progress.targetDate && progress.effectiveStudyWeeks !== null ? (
        <div
          data-testid="return-taiwan-pacing-alert"
          className={`rounded-2xl border-2 p-4 space-y-2.5 ${
            progress.paceStatus === 'behind'
              ? 'border-[#FCA5A5] bg-[#FEF2F2]'
              : progress.paceStatus === 'ahead' || progress.paceStatus === 'completed'
                ? 'border-[#86EFAC] bg-[#ECFDF5]'
                : 'border-[#93C5FD] bg-[#EFF6FF]'
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-2.5">
            <div className="space-y-1">
              <div
                className={`font-display text-sm sm:text-base font-extrabold ${
                  progress.paceStatus === 'behind'
                    ? 'text-[#991B1B]'
                    : progress.paceStatus === 'ahead' || progress.paceStatus === 'completed'
                      ? 'text-[#065F46]'
                      : 'text-[#1E40AF]'
                }`}
              >
                {progress.paceStatus === 'completed'
                  ? '🎉 返台銜接目標課程已全數完成！'
                  : progress.paceStatus === 'behind'
                    ? `🚨 返台排課警示：目前節奏落後${
                        progress.weeksAheadOrBehind !== null && progress.weeksAheadOrBehind < 0
                          ? `約 ${Math.abs(Math.round(progress.weeksAheadOrBehind))} 週`
                          : ''
                      }，建議調整每週堂數`
                    : progress.paceStatus === 'ahead'
                      ? `🚀 返台節奏超前${
                          progress.weeksAheadOrBehind !== null && progress.weeksAheadOrBehind > 0
                            ? `約 ${Math.round(progress.weeksAheadOrBehind)} 週`
                            : ''
                        }！穩定維持就能順利完成至${EXTERNAL_GRADE_LABELS[progress.blueprint.endGrade]}`
                      : '✅ 符合返台銜接節奏，照目前步調即可如期完成'}
              </div>
              <p className="text-xs font-bold text-[#44403C]">
                距離 {progress.targetDate}：日曆剩{' '}
                <strong className="tabular-nums">{progress.calendarWeeksRemaining} 週</strong> →
                扣除假期生病（{progress.bufferMeta.shortZh}）與返台前{' '}
                <strong>{progress.bufferMeta.preMoveBufferWeeks} 週</strong>搬家緩衝，
                <strong className="text-[#1C1917] underline decoration-[#F59E0B] decoration-2 underline-offset-2">
                  實際有效排課約 {progress.effectiveStudyWeeks} 週
                </strong>
                （預留 {progress.bufferWeeksReserved} 週彈性不抓滿！）。
              </p>
            </div>

            {onApplyRecommendedPaces && progress.hasCourses && progress.remainingLessons > 0 && (
              <button
                type="button"
                data-testid="apply-recommended-paces-btn"
                onClick={() => {
                  onApplyRecommendedPaces();
                  setFeedbackBanner(
                    '已依返台有效排課週數，自動調整各科已匯入課程的「每週建議堂數」！',
                  );
                }}
                className="qv-arcade-btn shrink-0 inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1C1917] bg-white px-3 py-1.5 text-xs font-extrabold text-[#1C1917]"
                style={{ borderBottomColor: '#78716C' }}
              >
                <Sparkles className="h-3.5 w-3.5 text-[#D97706]" />
                <span>一鍵套用建議節奏</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className="rounded-xl bg-white/90 border border-[#E5DFD3] px-3 py-2">
              <div className="text-[10px] font-extrabold text-[#78716C]">剩餘總課量</div>
              <div className="font-display text-base font-extrabold text-[#1C1917] tabular-nums">
                {progress.remainingLessons} 堂
              </div>
              <div className="text-[10px] font-bold text-[#78716C]">
                {progress.plannedFutureSemesters > 0
                  ? `含未來 ${progress.plannedFutureSemesters} 學期 ${progress.plannedFutureLessons} 堂`
                  : `已匯入清單共 ${progress.totalLessons} 堂`}
              </div>
            </div>
            <div className="rounded-xl bg-white/90 border border-[#E5DFD3] px-3 py-2">
              <div className="text-[10px] font-extrabold text-[#78716C]">建議每週總排課</div>
              <div
                data-testid="rt-recommended-weekly-total"
                className="font-display text-base font-extrabold text-[#BE185D] tabular-nums"
              >
                約 {progress.totalRecommendedWeeklySlots} 堂/週
              </div>
              <div className="text-[10px] font-bold text-[#78716C]">
                精算需求 {progress.totalRequiredLessonsPerWeek ?? 0} 堂/有效週
              </div>
            </div>
            <div className="rounded-xl bg-white/90 border border-[#E5DFD3] px-3 py-2">
              <div className="text-[10px] font-extrabold text-[#78716C]">目前設定 / 實作速度</div>
              <div className="font-display text-base font-extrabold text-[#1D4ED8] tabular-nums">
                {progress.totalConfiguredLessonsPerWeek} / {progress.actualRecentTotalPerWeek} 堂
              </div>
              <div className="text-[10px] font-bold text-[#78716C]">
                設定每週 vs 近 8 週實作均速
              </div>
            </div>
            <div className="rounded-xl bg-white/90 border border-[#E5DFD3] px-3 py-2">
              <div className="text-[10px] font-extrabold text-[#78716C]">現實預估完課日</div>
              <div className="font-display text-sm font-extrabold text-[#047857] tabular-nums">
                {progress.projectedFinishDate ?? '—'}
              </div>
              <div className="text-[10px] font-bold text-[#78716C]">
                今日基準應達 {progress.expectedPctToday ?? 0}%（實達 {progress.overallPct}%）
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div
          data-testid="return-taiwan-no-target-hint"
          className="rounded-2xl border border-dashed border-[#F9A8D4] bg-[#FDF2F8]/60 px-4 py-2.5 text-xs font-bold text-[#9D174D]"
        >
          💡 點上方「<strong>3年後・銜接國一</strong>」或自選返台目標日，系統會立即扣除每年假期／生病與返台前搬家緩衝，幫你精算每週各科建議排幾堂、以及目前超前或落後！
        </div>
      )}

      {/* 🗺️ 3-Year Blueprint & Realistic Buffer Settings Bar */}
      {onUpdateBlueprint && (
        <div
          data-testid="return-taiwan-blueprint-bar"
          className="rounded-2xl border border-[#E5DFD3] bg-[#FAF7F2] p-3.5 space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-extrabold text-[#57534E]">📐 估算範圍：</span>
              {(
                [
                  {
                    id: 'blueprint' as const,
                    label: `🗺️ 完整銜接藍圖（含未匯入至${EXTERNAL_GRADE_LABELS[progress.blueprint.endGrade]}）`,
                  },
                  { id: 'imported-only' as const, label: '📚 僅算目前清單' },
                ] as const
              ).map((m) => {
                const active = progress.blueprint.mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    data-testid={`rt-mode-${m.id}`}
                    aria-pressed={active}
                    onClick={() => onUpdateBlueprint({ mode: m.id })}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold border transition-colors ${
                      active
                        ? 'border-[#1C1917] bg-[#1C1917] text-white'
                        : 'border-[#E5DFD3] bg-white text-[#57534E] hover:bg-[#F5F5F4]'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[11px] font-extrabold text-[#57534E]">🌴 現實緩衝：</span>
              {(['relaxed', 'standard', 'intensive'] as ReturnTaiwanBufferPreset[]).map((bid) => {
                const meta = RETURN_TAIWAN_BUFFER_PRESETS[bid];
                const active = progress.blueprint.bufferPreset === bid;
                return (
                  <button
                    key={bid}
                    type="button"
                    data-testid={`rt-buffer-${bid}`}
                    aria-pressed={active}
                    title={meta.detailZh}
                    onClick={() => onUpdateBlueprint({ bufferPreset: bid })}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold border transition-colors ${
                      active
                        ? 'border-[#047857] bg-[#047857] text-white'
                        : 'border-[#E5DFD3] bg-white text-[#57534E] hover:bg-[#ECFDF5]'
                    }`}
                  >
                    {meta.shortZh}（{meta.approxWeeksPerYear}週/年）
                  </button>
                );
              })}
            </div>
          </div>

          {progress.blueprint.mode === 'blueprint' && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E5DFD3] text-[11px] font-extrabold text-[#57534E]">
              <div className="flex flex-wrap items-center gap-1.5">
                <span>規劃學程：</span>
                <select
                  aria-label="銜接起點年級"
                  data-testid="rt-start-grade-select"
                  value={progress.blueprint.startGrade}
                  onChange={(e) =>
                    onUpdateBlueprint({
                      startGrade: e.target.value as Exclude<ExternalGradeLevel, 'custom'>,
                    })
                  }
                  className="rounded-lg border border-[#D6D3D1] bg-white px-2 py-0.5 text-[11px] font-extrabold text-[#1C1917]"
                >
                  {ORDERED_EXTERNAL_GRADES.map((g) => (
                    <option key={g} value={g}>
                      {EXTERNAL_GRADE_LABELS[g]}
                    </option>
                  ))}
                </select>
                <span>→</span>
                <select
                  aria-label="銜接終點年級"
                  data-testid="rt-end-grade-select"
                  value={progress.blueprint.endGrade}
                  onChange={(e) =>
                    onUpdateBlueprint({
                      endGrade: e.target.value as Exclude<ExternalGradeLevel, 'custom'>,
                    })
                  }
                  className="rounded-lg border border-[#D6D3D1] bg-white px-2 py-0.5 text-[11px] font-extrabold text-[#1C1917]"
                >
                  {ORDERED_EXTERNAL_GRADES.map((g) => (
                    <option key={g} value={g}>
                      {EXTERNAL_GRADE_LABELS[g]}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="預設對照出版社"
                  data-testid="rt-publisher-select"
                  value={progress.blueprint.publisher}
                  onChange={(e) =>
                    onUpdateBlueprint({
                      publisher: e.target.value as 'nani' | 'kanghsuan' | 'hanlin',
                    })
                  }
                  className="rounded-lg border border-[#D6D3D1] bg-white px-2 py-0.5 text-[11px] font-extrabold text-[#1C1917]"
                >
                  <option value="nani">南一版課數</option>
                  <option value="kanghsuan">康軒版課數</option>
                  <option value="hanlin">翰林版課數</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-1">
                <span>追蹤科目：</span>
                {VALID_BLUEPRINT_SUBJECTS.map((subj) => {
                  const selected = progress.blueprint.subjects.includes(subj);
                  const meta = EXTERNAL_SUBJECT_META[subj];
                  return (
                    <button
                      key={subj}
                      type="button"
                      data-testid={`rt-subject-toggle-${subj}`}
                      aria-pressed={selected}
                      onClick={() => {
                        const cur = progress.blueprint.subjects;
                        const next: ReturnTaiwanBlueprintSubject[] = selected
                          ? cur.length > 1
                            ? cur.filter((s) => s !== subj)
                            : cur
                          : [...cur, subj];
                        onUpdateBlueprint({ subjects: next });
                      }}
                      className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold border transition-colors ${
                        selected
                          ? 'border-[#1C1917] text-white'
                          : 'border-[#E5DFD3] bg-white text-[#78716C]'
                      }`}
                      style={selected ? { backgroundColor: meta.accentHex } : undefined}
                    >
                      {meta.emoji} {meta.labelZh}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Placement-Aware Starting Grade Guidance (Flexible G2–G5) */}
      <div className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF]/70 p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1 text-xs font-bold text-[#1E3A8A]">
          <div className="font-extrabold">
            🧭 彈性起點建議（不確定要從小二、小三還是小四開始？先做 2 分鐘快篩！）
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="rounded-full bg-white border border-[#BFDBFE] px-2.5 py-0.5 font-extrabold">
              國語建議：{zhRec.labelZh}起步{zhRec.placementDone ? '（已鑑定）' : '（尚未鑑定）'}
            </span>
            <span className="rounded-full bg-white border border-[#BFDBFE] px-2.5 py-0.5 font-extrabold">
              數學建議：{mathRec.labelZh}起步{mathRec.placementDone ? '（已鑑定）' : '（尚未鑑定）'}
            </span>
          </div>
        </div>
        {onLaunchPlacement && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onLaunchPlacement('chinese')}
              className="qv-btn rounded-xl border border-[#FBCFE8] bg-white px-3 py-1.5 text-xs font-extrabold text-[#BE185D]"
            >
              🎯 中文程度快篩
            </button>
            <button
              type="button"
              onClick={() => onLaunchPlacement('math')}
              className="qv-btn rounded-xl border border-[#A7F3D0] bg-white px-3 py-1.5 text-xs font-extrabold text-[#047857]"
            >
              🎯 數學程度快篩
            </button>
          </div>
        )}
      </div>

      {/* 🎙️ Little Teacher Voice Review Inbox (when child submitted teach-backs) */}
      {pendingVoices.length > 0 && (
        <div
          data-testid="parent-voice-review-inbox"
          className="rounded-2xl border-2 border-[#EC4899] bg-[#FFF8FB] p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Mic className="h-4 w-4 text-[#BE185D]" />
              <h3 className="font-display text-sm sm:text-base font-extrabold text-[#9D174D]">
                小老師語音抽聽收件匣（待驗收 {pendingVoices.length} 則）
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold text-[#9D174D]">
                花 30 秒聽孩子講解 → 點「認證真懂」自動加碼 +{EXTERNAL_PARENT_VERIFY_BONUS} 幣！
              </span>
              {pendingVoices.length >= 2 && (
                <button
                  type="button"
                  data-testid="verify-all-pending-btn"
                  onClick={() => {
                    for (const entry of pendingVoices) {
                      onReviewExternalLesson(entry.courseId, entry.lesson.id, 'verified-mastered');
                    }
                  }}
                  className="qv-btn inline-flex min-h-[36px] items-center gap-1 rounded-xl border-2 border-[#047857] bg-[#ECFDF5] px-3 py-1 text-xs font-extrabold text-[#047857] hover:bg-[#D1FAE5]"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>全部標記已閱（{pendingVoices.length} 則）</span>
                </button>
              )}
            </div>
          </div>

          <div className="space-y-2.5">
            {pendingVoices.map((entry) => {
              const { courseId, courseTitle, platformName, subjectId, lesson, completedRecall } = entry;
              const subjMeta = EXTERNAL_SUBJECT_META[subjectId];
              const ratingBadge = lesson.selfRating ? SELF_RATING_LABEL[lesson.selfRating] : null;
              const day0State = lesson.voiceMemoId ? loadedAudioUrls[lesson.voiceMemoId] : undefined;
              const day3State = completedRecall?.recallVoiceMemoId
                ? loadedAudioUrls[completedRecall.recallVoiceMemoId]
                : undefined;

              return (
                <div
                  key={`${courseId}-${lesson.id}`}
                  data-testid={`voice-inbox-item-${lesson.id}`}
                  className="rounded-2xl border border-[#FBCFE8] bg-white p-3.5 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold">
                        <span
                          className="rounded-full px-2 py-0.5"
                          style={{ backgroundColor: subjMeta.bgHex, color: subjMeta.accentHex }}
                        >
                          {platformName} · {subjMeta.labelZh}
                        </span>
                        <span className="text-[#78716C]">{courseTitle}</span>
                      </div>
                      <div className="font-display text-sm font-extrabold text-[#1C1917]">
                        {lesson.title}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {ratingBadge && (
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[11px] font-extrabold ${ratingBadge.cls}`}
                        >
                          {ratingBadge.label}
                        </span>
                      )}
                      {lesson.quizScore !== undefined && (
                        <span className="rounded-full border border-[#E5DFD3] bg-[#FAF7F2] px-2 py-0.5 text-[11px] font-extrabold text-[#1C1917] tabular-nums">
                          平台測驗：{lesson.quizScore} 分
                        </span>
                      )}
                    </div>
                  </div>

                  {lesson.teachBackNote && (
                    <div className="rounded-xl bg-[#FAF7F2] border border-[#E5DFD3] px-3 py-2 text-xs font-bold text-[#44403C]">
                      📝 孩子重點筆記：「{lesson.teachBackNote}」
                    </div>
                  )}

                  {/* Day 0 voice playback */}
                  {lesson.voiceMemoId && (
                    <div className="space-y-1.5">
                      {!day0State ? (
                        <button
                          type="button"
                          onClick={() => void handleLoadAudio(lesson.voiceMemoId!)}
                          className="qv-btn inline-flex items-center gap-1.5 rounded-xl border border-[#FBCFE8] bg-[#FDF2F8] px-3 py-1.5 text-xs font-extrabold text-[#BE185D]"
                        >
                          <Play className="h-3.5 w-3.5 fill-current" />
                          <span>
                            載入並播放小老師語音（{lesson.voiceDurationSec ?? '?'} 秒）
                          </span>
                        </button>
                      ) : day0State === 'missing' ? (
                        <p className="text-[11px] font-bold text-[#78716C]">
                          （本機未找到此語音檔：可能已超過本機保留上限自動清理，或錄製於另一台裝置）
                        </p>
                      ) : (
                        <audio controls src={day0State} className="w-full h-9" />
                      )}
                    </div>
                  )}

                  {/* Day +3 blind recall comparison if completed */}
                  {completedRecall && (
                    <div className="rounded-xl border border-[#DDD6FE] bg-[#F5F3FF] p-2.5 space-y-1.5">
                      <div className="text-[11px] font-extrabold text-[#5B21B6]">
                        🧠 3 天後盲考回想紀錄
                        {completedRecall.flashcardScorePct !== undefined
                          ? `（自訂抽考答對率 ${completedRecall.flashcardScorePct}%）`
                          : ''}
                      </div>
                      {completedRecall.recallNote && (
                        <div className="text-xs font-bold text-[#4C1D95]">
                          「{completedRecall.recallNote}」
                        </div>
                      )}
                      {completedRecall.recallVoiceMemoId && (
                        <div>
                          {!day3State ? (
                            <button
                              type="button"
                              onClick={() => void handleLoadAudio(completedRecall.recallVoiceMemoId!)}
                              className="qv-btn inline-flex items-center gap-1 rounded-lg border border-[#C4B5FD] bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#6D28D9]"
                            >
                              <Play className="h-3 w-3 fill-current" />
                              <span>播放 3 天後盲考語音（{completedRecall.recallVoiceDurationSec ?? '?'} 秒）</span>
                            </button>
                          ) : day3State === 'missing' ? (
                            <span className="text-[11px] text-[#78716C]">（3 天後語音未在本機找到）</span>
                          ) : (
                            <audio controls src={day3State} className="w-full h-9" />
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Parent Verdict Actions */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      data-testid={`verify-mastered-btn-${lesson.id}`}
                      onClick={() =>
                        onReviewExternalLesson(courseId, lesson.id, 'verified-mastered')
                      }
                      className="qv-arcade-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border-2 border-[#1C1917] bg-[#10B981] px-3.5 py-1.5 text-xs font-extrabold text-white"
                      style={{ borderBottomColor: '#047857' }}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>認證真懂（加碼 +{EXTERNAL_PARENT_VERIFY_BONUS} 幣）</span>
                    </button>
                    <button
                      type="button"
                      data-testid={`verify-needs-review-btn-${lesson.id}`}
                      onClick={() => onReviewExternalLesson(courseId, lesson.id, 'needs-review')}
                      className="qv-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border-2 border-[#FCD34D] bg-[#FFFBEB] px-3.5 py-1.5 text-xs font-extrabold text-[#B45309]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>還不太熟（3 天後再加強）</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 📊 Per-Subject Completion Percentage SVG Chart */}
      {(progress.hasCourses || Boolean(progress.targetDate)) && progress.bySubject.length > 0 && (
        <div
          data-testid="return-taiwan-subject-chart"
          className="rounded-2xl border border-[#E5DFD3] bg-[#FAF7F2] p-3.5 space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold text-[#1C1917]">
            <span>
              📊 各科返台銜接完成率（{EXTERNAL_GRADE_LABELS[progress.blueprint.startGrade]} ～{' '}
              {EXTERNAL_GRADE_LABELS[progress.blueprint.endGrade]}
              {progress.blueprint.mode === 'imported-only' ? ' · 僅計已匯入' : ' · 含未來學期藍圖'}）
            </span>
            <span className="text-[11px] font-bold text-[#57534E]">
              爸媽真懂認證 {progress.verifiedLessons}/{progress.totalLessons} 堂（{progress.verifiedPct}%）
            </span>
          </div>
          <ReturnTaiwanSubjectProgressSvg summary={progress} />
        </div>
      )}

      {/* Action Buttons: Import Templates / Custom Paste / Push to Weekly Schedule */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          data-testid="toggle-tw-templates-btn"
          onClick={() => {
            setTemplateDrawerOpen((v) => !v);
            setCustomDrawerOpen(false);
          }}
          className="qv-arcade-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#2563EB] px-4 py-2 font-display text-xs sm:text-sm font-extrabold text-white"
          style={{ borderBottomColor: '#1E3A8A' }}
        >
          <BookMarked className="h-4 w-4" />
          <span>一鍵匯入台灣課綱（南一／康軒／翰林）</span>
        </button>

        <button
          type="button"
          data-testid="toggle-custom-syllabus-btn"
          onClick={() => {
            setCustomDrawerOpen((v) => !v);
            setTemplateDrawerOpen(false);
          }}
          className="qv-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-white px-4 py-2 font-display text-xs sm:text-sm font-extrabold text-[#1C1917]"
        >
          <FileText className="h-4 w-4 text-[#BE185D]" />
          <span>貼上自訂 OneStudy+ 目錄</span>
        </button>

        {courses.length > 0 && onApplyCoursesToWeeklySchedule && (
          <button
            type="button"
            data-testid="sync-external-to-schedule-btn"
            onClick={() => {
              onApplyCoursesToWeeklySchedule();
              setFeedbackBanner(
                '已把最新外部課程＋到期 3 天延遲驗收排入下方「本週課表」，已自動捲動至課表區檢視！',
              );
            }}
            className="qv-arcade-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#10B981] px-4 py-2 font-display text-xs sm:text-sm font-extrabold text-white"
            style={{ borderBottomColor: '#047857' }}
          >
            <CalendarPlus className="h-4 w-4" />
            <span>一鍵排進本週課表</span>
          </button>
        )}

        {onOpenOneStudyTrend && (
          <button
            type="button"
            data-testid="open-onestudy-trend-btn"
            onClick={onOpenOneStudyTrend}
            className="qv-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border-2 border-[#FBCFE8] bg-[#FDF2F8] px-3.5 py-2 font-display text-xs sm:text-sm font-extrabold text-[#BE185D] hover:bg-[#FCE7F3]"
          >
            <TrendingUp className="h-4 w-4" />
            <span>查看 OneStudy+ 學習曲線</span>
          </button>
        )}
      </div>

      {feedbackBanner && (
        <div className="rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-2.5 text-xs font-extrabold text-[#065F46]">
          ✅ {feedbackBanner}
        </div>
      )}

      {/* Drawer A: Taiwan 108 G2–G5 3-Publisher + Generic Template Picker */}
      {templateDrawerOpen && (
        <div
          data-testid="tw-templates-drawer"
          className="rounded-2xl border-2 border-[#BFDBFE] bg-[#F8FAFC] p-4 space-y-3"
        >
          {/* Publisher Tabs */}
          <div className="space-y-2">
            <div className="text-xs font-extrabold text-[#1D4ED8]">
              選擇教科書版本（彈性切換南一／康軒／翰林，或 108 課綱通用起步範本）：
            </div>
            <div
              role="tablist"
              aria-label="選擇教科書版本"
              className="flex flex-wrap gap-1.5"
            >
              {PUBLISHER_TABS.map((tab) => {
                const active = tplPublisherFilter === tab.id;
                const pubMeta = EXTERNAL_PUBLISHER_META[tab.id];
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    data-testid={`tpl-publisher-${tab.id}`}
                    onClick={() => setTplPublisherFilter(tab.id)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-extrabold border-2 transition-colors ${
                      active
                        ? 'border-[#1C1917] text-white shadow-sm'
                        : 'border-[#E5DFD3] bg-white text-[#57534E] hover:bg-[#FAF7F2]'
                    }`}
                    style={active ? { backgroundColor: pubMeta.accentHex } : undefined}
                  >
                    {tab.badge} {tab.label}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] font-semibold text-[#57534E]">
              {tplPublisherFilter === 'generic'
                ? '🧭 通用範本不綁定單一出版社，適合尚未選定版本或跨平台自學者；匯入後皆可隨時改課名或貼生字。'
                : '✅ 以下章節直接對照 OneStudy+ 官網 115 學年度公開目錄（小二為國語、數學、生活；小三～小六為國語、數學、自然、社會，共 114 冊一路銜接國一），匯入後仍可隨時微調單課。'}
            </p>
          </div>

          {/* Subject & Grade Filter Pills */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#E2E8F0]">
            <div className="flex flex-wrap gap-1">
              {(['all', 'chinese', 'math', 'life', 'science', 'social'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  data-testid={`tpl-subject-${s}`}
                  onClick={() => setTplSubjectFilter(s)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold border ${
                    tplSubjectFilter === s
                      ? 'border-[#1C1917] bg-[#1C1917] text-white'
                      : 'border-[#E5DFD3] bg-white text-[#57534E]'
                  }`}
                >
                  {s === 'all' ? '全部科目' : EXTERNAL_SUBJECT_META[s].labelZh}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1">
              {(['all', 'g2', 'g3', 'g4', 'g5', 'g6'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  data-testid={`tpl-grade-${g}`}
                  onClick={() => setTplGradeFilter(g)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold border ${
                    tplGradeFilter === g
                      ? 'border-[#2563EB] bg-[#2563EB] text-white'
                      : 'border-[#E5DFD3] bg-white text-[#57534E]'
                  }`}
                >
                  {g === 'all'
                    ? '全年級'
                    : g === 'g2'
                      ? '小二'
                      : g === 'g3'
                        ? '小三'
                        : g === 'g4'
                          ? '小四'
                          : g === 'g5'
                            ? '小五'
                            : '小六'}
                </button>
              ))}
            </div>
          </div>

          {filteredTemplates.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white px-4 py-5 text-center text-xs font-bold text-[#64748B]">
              此版本與篩選條件下沒有對應學期冊別（小二為「生活」科、小三起拆分為「自然／社會」），請切換科目或年級篩選！
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-96 overflow-y-auto pr-1">
              {filteredTemplates.map((tpl) => {
                const meta = EXTERNAL_SUBJECT_META[tpl.subjectId];
                const pubMeta = EXTERNAL_PUBLISHER_META[tpl.publisher];
                const previewTitles = tpl.lessons
                  .slice(0, 3)
                  .map((l) => l.title)
                  .join(' · ');
                return (
                  <div
                    key={tpl.id}
                    className="rounded-2xl border border-[#E5DFD3] bg-white p-3 flex flex-col justify-between gap-2"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-extrabold">
                        <div className="flex flex-wrap items-center gap-1">
                          <span
                            className="rounded-full px-2 py-0.5"
                            style={{ backgroundColor: meta.bgHex, color: meta.accentHex }}
                          >
                            {meta.emoji} {meta.labelZh} · {EXTERNAL_GRADE_LABELS[tpl.gradeLevel]}
                          </span>
                          <span
                            className="rounded-full border px-2 py-0.5 text-[10px]"
                            style={{
                              backgroundColor: pubMeta.bgHex,
                              color: pubMeta.accentHex,
                              borderColor: pubMeta.borderHex,
                            }}
                          >
                            {pubMeta.shortZh}
                          </span>
                        </div>
                        <span className="text-[#78716C]">{tpl.lessons.length} 單元</span>
                      </div>
                      <div className="font-display text-sm font-extrabold text-[#1C1917]">
                        {tpl.title}
                      </div>
                      <p className="text-[11px] font-semibold text-[#57534E]">{tpl.subtitleZh}</p>
                      <div className="rounded-xl bg-[#FAF7F2] px-2.5 py-1.5 text-[11px] font-bold text-[#44403C] line-clamp-2">
                        目錄預覽：{previewTitles}
                        {tpl.lessons.length > 3 ? `…（共 ${tpl.lessons.length} 單元）` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      data-testid={`import-tpl-${tpl.id}`}
                      onClick={() => void handleImportTemplate(tpl)}
                      className="qv-btn inline-flex min-h-[34px] items-center justify-center gap-1 rounded-xl border-2 border-[#1C1917] bg-[#EFF6FF] px-3 py-1 text-xs font-extrabold text-[#1D4ED8] hover:bg-[#DBEAFE]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>加入我的學期計畫</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Drawer B: Custom Syllabus Paste Importer */}
      {customDrawerOpen && (
        <div
          data-testid="custom-syllabus-drawer"
          className="rounded-2xl border-2 border-[#FBCFE8] bg-[#FFF8FB] p-4 space-y-3"
        >
          <div className="text-xs font-extrabold text-[#9D174D]">
            📋 貼上 OneStudy+（或其他平台）實際章節目錄，一行一課，自動排課並配對 3 天延遲驗收：
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
            <label className="space-y-1 font-bold text-[#57534E]">
              <span>平台名稱</span>
              <input
                type="text"
                value={customPlatform}
                onChange={(e) => setCustomPlatform(e.target.value)}
                className="w-full rounded-xl border border-[#E5DFD3] bg-white px-2.5 py-1.5 font-extrabold text-[#1C1917]"
              />
            </label>
            <label className="space-y-1 font-bold text-[#57534E]">
              <span>科目</span>
              <select
                value={customSubject}
                onChange={(e) => setCustomSubject(e.target.value as ExternalSubjectId)}
                className="w-full rounded-xl border border-[#E5DFD3] bg-white px-2.5 py-1.5 font-extrabold text-[#1C1917]"
              >
                {SUBJECT_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {EXTERNAL_SUBJECT_META[s].labelZh}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 font-bold text-[#57534E]">
              <span>年級學期</span>
              <select
                value={customGrade}
                onChange={(e) => setCustomGrade(e.target.value as ExternalGradeLevel)}
                className="w-full rounded-xl border border-[#E5DFD3] bg-white px-2.5 py-1.5 font-extrabold text-[#1C1917]"
              >
                {GRADE_OPTIONS.map((g) => (
                  <option key={g} value={g}>
                    {EXTERNAL_GRADE_LABELS[g]}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 font-bold text-[#57534E]">
              <span>每週目標課數</span>
              <select
                value={customPace}
                onChange={(e) => setCustomPace(Number(e.target.value))}
                className="w-full rounded-xl border border-[#E5DFD3] bg-white px-2.5 py-1.5 font-extrabold text-[#1C1917]"
              >
                {PACE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <label className="space-y-1 font-bold text-[#57534E]">
              <span>課程名稱（選填）</span>
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="例如：OneStudy+ 南一四下國語"
                className="w-full rounded-xl border border-[#E5DFD3] bg-white px-2.5 py-1.5 font-extrabold text-[#1C1917]"
              />
            </label>
            <label className="space-y-1 font-bold text-[#57534E]">
              <span>課程首頁連結（選填）</span>
              <input
                type="url"
                value={customBaseUrl}
                onChange={(e) => setCustomBaseUrl(e.target.value)}
                placeholder="https://live-study.oneclass.com.tw/"
                className="w-full rounded-xl border border-[#E5DFD3] bg-white px-2.5 py-1.5 font-bold text-[#1C1917]"
              />
            </label>
          </div>

          <label className="block space-y-1 text-xs font-bold text-[#57534E]">
            <span>
              章節目錄（一行一課；選填用 <code className="bg-white px-1 rounded">|</code> 附上該課連結或生字／問答卡）
            </span>
            <textarea
              rows={5}
              data-testid="custom-syllabus-textarea"
              value={customSyllabus}
              onChange={(e) => setCustomSyllabus(e.target.value)}
              placeholder={`第 1 課：草船借箭 | 神機妙算、疑惑、承擔\n第 2 課：串聯與並聯電路 | https://live-study.oneclass.com.tw/\n第 3 課：概數與四捨五入 | 四捨五入口訣 = 看下一位滿5進1`}
              className="w-full rounded-xl border-2 border-[#E5DFD3] bg-white px-3 py-2 text-xs font-bold text-[#1C1917] focus:border-[#BE185D] focus:outline-none"
            />
          </label>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCustomDrawerOpen(false)}
              className="qv-btn rounded-xl border border-[#E5DFD3] bg-white px-3.5 py-1.5 text-xs font-extrabold text-[#57534E]"
            >
              取消
            </button>
            <button
              type="button"
              data-testid="submit-custom-syllabus-btn"
              disabled={!customSyllabus.trim()}
              onClick={() => void handleCreateCustomCourse()}
              className="qv-arcade-btn inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1C1917] bg-[#BE185D] px-4 py-1.5 text-xs font-extrabold text-white disabled:opacity-40"
              style={{ borderBottomColor: '#831843' }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>建立課程並自動配對</span>
            </button>
          </div>
        </div>
      )}

      {/* Enrolled External Courses List */}
      {courses.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-[#E5DFD3] bg-[#FAF7F2] p-5 text-center space-y-1.5">
          <Tv className="h-7 w-7 mx-auto text-[#A8A29E]" />
          <div className="font-display text-sm font-extrabold text-[#57534E]">
            尚未加入 OneStudy+ 或外部線上課程
          </div>
          <p className="text-xs font-semibold text-[#78716C]">
            點上方「一鍵匯入 108 課綱範本（小二～小六）」或「貼上自訂目錄」，系統就會自動幫孩子排進每日任務與 3 天後驗收！
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {courses.map((course) => {
            const meta = EXTERNAL_SUBJECT_META[course.subjectId];
            const expanded = Boolean(expandedCourseIds[course.id]);
            const activeCount = course.lessons.filter((l) => !l.skipped).length;
            const doneCount = course.lessons.filter((l) => !l.skipped && isExternalLessonDone(l)).length;
            const priorCount = course.lessons.filter((l) => !l.skipped && Boolean(l.priorCompleted)).length;
            const markableRemaining = course.lessons.filter(
              (l) => !l.completedAt && !l.priorCompleted && !l.skipped,
            ).length;
            const pct = activeCount > 0 ? Math.round((doneCount / activeCount) * 100) : 0;

            return (
              <div
                key={course.id}
                data-testid={`external-course-card-${course.id}`}
                className="rounded-2xl border-2 border-[#E5DFD3] bg-white overflow-hidden"
              >
                <div className="p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-2.5 bg-[#FAF7F2]/60">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="rounded-xl px-2.5 py-1 text-xs font-extrabold shrink-0"
                      style={{ backgroundColor: meta.bgHex, color: meta.accentHex }}
                    >
                      {meta.emoji} {meta.labelZh} · {EXTERNAL_GRADE_LABELS[course.gradeLevel]}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <div className="font-display text-sm font-extrabold text-[#1C1917] truncate">
                          {course.title}
                        </div>
                        {course.publisher && (
                          <span
                            className="rounded-full border px-2 py-0.5 text-[10px] font-extrabold shrink-0"
                            style={{
                              backgroundColor: EXTERNAL_PUBLISHER_META[course.publisher].bgHex,
                              color: EXTERNAL_PUBLISHER_META[course.publisher].accentHex,
                              borderColor: EXTERNAL_PUBLISHER_META[course.publisher].borderHex,
                            }}
                          >
                            {EXTERNAL_PUBLISHER_META[course.publisher].labelZh}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-bold text-[#78716C] tabular-nums">
                        {course.platformName} · 進度 {doneCount}/{activeCount}（{pct}%）
                        {priorCount > 0 ? ` · 含 ${priorCount} 堂先前已上過` : ''}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {onSetCourseAllPriorCompleted && (markableRemaining > 0 || priorCount > 0) && (
                      <button
                        type="button"
                        data-testid={`course-mark-all-prior-${course.id}`}
                        title={
                          markableRemaining > 0
                            ? '將本冊尚未上過的課程一次標為「先前已上過」（計入返台總進度，不發代幣、不灌水本週曲線）'
                            : '取消本冊所有「先前已上過」標記（不影響孩子實際回報完成的課）'
                        }
                        onClick={() => {
                          const markDone = markableRemaining > 0;
                          onSetCourseAllPriorCompleted(course.id, markDone);
                          setFeedbackBanner(
                            markDone
                              ? `✅ 已將《${course.title}》標為「整冊先前已上過」（已計入返台總進度，不發代幣、不觸發抽考）`
                              : `↩ 已取消《${course.title}》的「先前已上過」標記。`,
                          );
                        }}
                        className={`qv-btn inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-extrabold ${
                          markableRemaining > 0
                            ? 'border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]'
                            : 'border-[#E5DFD3] bg-white text-[#57534E]'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{markableRemaining > 0 ? '整冊標為已上過' : '取消整冊已上過'}</span>
                      </button>
                    )}
                    <select
                      aria-label={`調整 ${course.title} 每週課數`}
                      value={course.lessonsPerWeek}
                      onChange={(e) => onUpdateCoursePace(course.id, Number(e.target.value))}
                      className="rounded-xl border border-[#E5DFD3] bg-white px-2 py-1 text-[11px] font-extrabold text-[#1C1917]"
                    >
                      {PACE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedCourseIds((prev) => ({ ...prev, [course.id]: !expanded }))
                      }
                      className="qv-btn inline-flex items-center gap-1 rounded-xl border border-[#E5DFD3] bg-white px-2.5 py-1 text-xs font-extrabold text-[#57534E]"
                    >
                      <span>{expanded ? '收合單元' : `展開 ${course.lessons.length} 單元`}</span>
                      {expanded ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      aria-label={`刪除課程 ${course.title}`}
                      onClick={() => onDeleteCourse(course.id)}
                      className="qv-btn rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-1.5 text-[#DC2626]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {expanded && (
                  <div className="divide-y divide-[#F3EFE7] border-t border-[#E5DFD3]">
                    {course.lessons.map((lesson, idx) => {
                      const mode = resolveDelayedReviewModeForLesson(lesson);
                      const editKey = `${course.id}:${lesson.id}`;
                      const isEditingCards = editingFlashcardKey === editKey;
                      const isRenaming = renamingLessonKey === editKey;
                      const hasEarlierUnmarked =
                        idx > 0 &&
                        course.lessons
                          .slice(0, idx)
                          .some((prev) => !prev.completedAt && !prev.priorCompleted && !prev.skipped);
                      return (
                        <div
                          key={lesson.id}
                          className={`px-3.5 py-2.5 space-y-2 ${
                            lesson.skipped
                              ? 'opacity-50 bg-[#FAF7F2]'
                              : lesson.priorCompleted
                                ? 'bg-[#F0FDFA]/50'
                                : 'bg-white'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2 min-w-0">
                              <span className="text-[11px] font-extrabold text-[#78716C] tabular-nums w-6">
                                #{idx + 1}
                              </span>
                              <span
                                className={`text-xs font-extrabold ${
                                  lesson.skipped
                                    ? 'line-through text-[#78716C]'
                                    : lesson.priorCompleted
                                      ? 'text-[#0F766E]'
                                      : 'text-[#1C1917]'
                                }`}
                              >
                                {lesson.title}
                              </span>

                              {/* Status badge */}
                              {lesson.priorCompleted && !lesson.completedAt && (
                                <span
                                  data-testid={`prior-completed-badge-${lesson.id}`}
                                  className="rounded-full bg-[#CCFBF1] border border-[#5EEAD4] px-2 py-0.5 text-[10px] font-extrabold text-[#0F766E]"
                                >
                                  ✓ 先前已上過
                                </span>
                              )}
                              {lesson.reviewStatus === 'verified-mastered' && (
                                <span className="rounded-full bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 text-[10px] font-extrabold text-[#047857]">
                                  🏆 真懂過關
                                </span>
                              )}
                              {lesson.reviewStatus === 'pending-review' && (
                                <span className="rounded-full bg-[#FDF2F8] border border-[#FBCFE8] px-2 py-0.5 text-[10px] font-extrabold text-[#BE185D]">
                                  🎙️ 待抽聽
                                </span>
                              )}
                              {lesson.reviewStatus === 'needs-review' && (
                                <span className="rounded-full bg-[#FFFBEB] border border-[#FDE68A] px-2 py-0.5 text-[10px] font-extrabold text-[#B45309]">
                                  🔁 3 天後加強
                                </span>
                              )}

                              {/* 3-tier delayed review badge */}
                              <span className="rounded-full bg-[#F5F3FF] border border-[#DDD6FE] px-2 py-0.5 text-[10px] font-extrabold text-[#5B21B6]">
                                {mode === 'paired-quest'
                                  ? `🎯 配對：${lesson.pairedQuestTitle || lesson.pairedQuestSetId}`
                                  : mode === 'custom-flashcards'
                                    ? `⚡ 自訂抽考卡 (${lesson.customFlashcards?.length ?? 0} 題)`
                                    : '🧠 30 秒盲考語音保底'}
                              </span>
                              {mode === 'paired-quest' && (lesson.customFlashcards?.length ?? 0) > 0 && (
                                <span className="rounded-full bg-[#FFFBEB] border border-[#FDE68A] px-2 py-0.5 text-[10px] font-extrabold text-[#B45309]">
                                  ⚡ 附 {lesson.customFlashcards!.length} 題速記卡
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-1">
                              {!lesson.completedAt && onTogglePriorCompletedLesson && (
                                <button
                                  type="button"
                                  data-testid={`toggle-prior-complete-${lesson.id}`}
                                  title={
                                    lesson.priorCompleted
                                      ? '取消「先前已上過」標記，重新納入排課'
                                      : '標記為先前已上過（計入完課進度，不發代幣、不觸發抽考）'
                                  }
                                  onClick={() => onTogglePriorCompletedLesson(course.id, lesson.id)}
                                  className={`qv-btn inline-flex items-center gap-0.5 rounded-lg border px-2 py-1 text-[10px] font-extrabold ${
                                    lesson.priorCompleted
                                      ? 'border-[#5EEAD4] bg-[#CCFBF1] text-[#0F766E]'
                                      : 'border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]'
                                  }`}
                                >
                                  <CheckCircle2 className="h-3 w-3" />
                                  <span>{lesson.priorCompleted ? '取消已上過' : '標為已上過'}</span>
                                </button>
                              )}
                              {!lesson.completedAt &&
                                !lesson.priorCompleted &&
                                !lesson.skipped &&
                                hasEarlierUnmarked &&
                                onMarkLessonsPriorCompletedUpTo && (
                                  <button
                                    type="button"
                                    data-testid={`mark-up-to-${lesson.id}`}
                                    title={`將 #1～#${idx + 1} 全部標為先前已上過（不發代幣、不觸發抽考）`}
                                    onClick={() => {
                                      onMarkLessonsPriorCompletedUpTo(course.id, lesson.id);
                                      setFeedbackBanner(
                                        `✅ 已將《${course.title}》第 1～${idx + 1} 課全部標為「先前已上過」！`,
                                      );
                                    }}
                                    className="qv-btn inline-flex items-center gap-0.5 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-2 py-1 text-[10px] font-extrabold text-[#047857]"
                                  >
                                    <span>⏫ 含前全完成</span>
                                  </button>
                                )}
                              {onRenameLesson && (
                                <button
                                  type="button"
                                  title="編輯單元名稱"
                                  onClick={() => {
                                    if (isRenaming) {
                                      setRenamingLessonKey(null);
                                    } else {
                                      setRenameDraft(lesson.title);
                                      setRenamingLessonKey(editKey);
                                      setEditingFlashcardKey(null);
                                    }
                                  }}
                                  className="qv-btn inline-flex items-center gap-0.5 rounded-lg border border-[#E5DFD3] bg-white px-2 py-1 text-[10px] font-extrabold text-[#57534E]"
                                >
                                  <Pencil className="h-3 w-3" />
                                  <span>{isRenaming ? '收合' : '改課名'}</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  if (isEditingCards) {
                                    setEditingFlashcardKey(null);
                                  } else {
                                    const existingText = (lesson.customFlashcards ?? [])
                                      .map((c) => (c.isVocab ? c.prompt : `${c.prompt} = ${c.answer}`))
                                      .join('\n');
                                    setFlashcardDraft(existingText);
                                    setEditingFlashcardKey(editKey);
                                    setRenamingLessonKey(null);
                                  }
                                }}
                                className="qv-btn rounded-lg border border-[#DDD6FE] bg-[#F5F3FF] px-2 py-1 text-[10px] font-extrabold text-[#6D28D9]"
                              >
                                {isEditingCards ? '收合抽考卡' : '⚡ 編輯抽考卡'}
                              </button>
                              {!lesson.completedAt && !lesson.priorCompleted && (
                                <button
                                  type="button"
                                  title={lesson.skipped ? '重新納入排課' : '不需上此課，從總課數中略過'}
                                  onClick={() => onToggleSkipLesson(course.id, lesson.id)}
                                  className="qv-btn inline-flex items-center gap-0.5 rounded-lg border border-[#E5DFD3] bg-white px-2 py-1 text-[10px] font-extrabold text-[#57534E]"
                                >
                                  <SkipForward className="h-3 w-3" />
                                  <span>{lesson.skipped ? '恢復' : '略過'}</span>
                                </button>
                              )}
                              <button
                                type="button"
                                aria-label={`移除單元 ${lesson.title}`}
                                onClick={() => onRemoveLesson(course.id, lesson.id)}
                                className="qv-btn rounded-lg border border-[#E5DFD3] bg-white p-1 text-[#A8A29E] hover:text-[#DC2626]"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </div>

                          {isRenaming && onRenameLesson && (
                            <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF]/60 p-2.5 flex flex-wrap items-center gap-2">
                              <input
                                type="text"
                                value={renameDraft}
                                maxLength={100}
                                onChange={(e) => setRenameDraft(e.target.value)}
                                placeholder="輸入新課名（例如：第1單元 居住的地方）"
                                className="flex-1 min-w-[200px] rounded-lg border border-[#93C5FD] bg-white px-2.5 py-1 text-xs font-bold text-[#1C1917]"
                              />
                              <button
                                type="button"
                                onClick={() => setRenamingLessonKey(null)}
                                className="qv-btn rounded-lg border border-[#E5DFD3] bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#57534E]"
                              >
                                取消
                              </button>
                              <button
                                type="button"
                                disabled={!renameDraft.trim()}
                                onClick={() => {
                                  onRenameLesson(course.id, lesson.id, renameDraft.trim());
                                  setRenamingLessonKey(null);
                                }}
                                className="qv-btn rounded-lg border border-[#1D4ED8] bg-[#2563EB] px-3 py-1 text-[11px] font-extrabold text-white disabled:opacity-40"
                              >
                                儲存課名
                              </button>
                            </div>
                          )}

                          {isEditingCards && (
                            <div className="rounded-xl border border-[#DDD6FE] bg-[#F5F3FF]/60 p-2.5 space-y-2">
                              <div className="text-[11px] font-bold text-[#5B21B6]">
                                貼上本課生字詞（用逗號／頓號隔開）或 <code>問題 = 答案</code>，3 天後自動變成專屬翻轉抽考卡（清空則自動使用 30 秒盲考語音保底）：
                              </div>
                              <textarea
                                rows={2}
                                value={flashcardDraft}
                                onChange={(e) => setFlashcardDraft(e.target.value)}
                                placeholder="例如：神機妙算、疑惑、承擔 或 什麼是通分？ = 把異分母化成同分母"
                                className="w-full rounded-lg border border-[#C4B5FD] bg-white px-2.5 py-1.5 text-xs font-bold text-[#1C1917]"
                              />
                              <div className="flex justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setEditingFlashcardKey(null)}
                                  className="qv-btn rounded-lg border border-[#E5DFD3] bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#57534E]"
                                >
                                  取消
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const parsed = parseCustomFlashcardsText(flashcardDraft);
                                    onUpdateLessonFlashcards(course.id, lesson.id, parsed);
                                    setEditingFlashcardKey(null);
                                  }}
                                  className="qv-btn rounded-lg border border-[#6D28D9] bg-[#7C3AED] px-3 py-1 text-[11px] font-extrabold text-white"
                                >
                                  儲存抽考卡
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
