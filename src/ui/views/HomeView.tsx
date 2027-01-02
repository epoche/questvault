import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  BookText,
  Brain,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Crown,
  Dna,
  Flame,
  Gift,
  HeartPulse,
  Languages,
  Library,
  MessageSquareQuote,
  Plus,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import { hasRawClinicCandidates, type MixedWarmupMode } from '../../core/clinicCount';
import {
  DAILY_TRI_SUBJECT_BONUS,
  getQuestRewardPolicy,
  getTodayArcadeTokensEarned,
  PLACEMENT_BONUS_TOKENS,
} from '../../core/economy';
import {
  WEEKLY_EXAM_PASS_STAR_DUST,
  WEEKLY_EXAM_PASS_TOKENS,
} from '../../core/exam/examTypes';
import {
  getWeeklyExamRecord,
  resolveWeeklyExamConfig,
} from '../../core/exam/weeklyExamLedger';
import type { FocusRecommendation } from '../../core/focusPlanner';
import { getTrickyWords } from '../../core/mastery';
import { getPackById, MIN_PACK_COST } from '../../core/packs';
import { computeWeeklyGoalProgress, getIsoWeekKey } from '../../core/playerHelpers';
import type { ReadingQuestSet } from '../../core/readingTypes';
import type {
  AdventureMilestoneDays,
  DifficultyTier,
  PlayerState,
  SubjectId,
  WeeklyScheduleItem,
} from '../../core/types';
import {
  computeTodayMissions,
  getBaselineTierForSubject,
} from '../../core/weeklySchedule';
import type { ChapterSeries } from '../../subjects/chinese/chapterStories';
import type { LookAlikeHanziSet } from '../../subjects/chinese/lookAlikeSets';
import type { MeasureIdiomSet } from '../../subjects/chinese/measureIdiomSets';
import type { RadicalFamily } from '../../subjects/chinese/radicalFamilies';
import type { SentencePatternSet } from '../../subjects/chinese/sentencePatternSets';
import type {
  ChineseRhetoricSet,
  ShortEssayPrompt,
  TypoPunctuationSet,
} from '../../subjects/chinese/twPracticalTypes';
import type { ChineseWordSet } from '../../subjects/chinese/types';
import { customRecordToWordSet } from '../../subjects/english/customParser';
import type { EnglishChapterSeries } from '../../subjects/english/englishChapterStories';
import type { FigurativeQuestSet } from '../../subjects/english/figurativeSets';
import type {
  EnglishRootFamily,
  GrammarRepairSet,
} from '../../subjects/english/rootsGrammarTypes';
import {
  buildEnglishSrsReviewSet,
  buildTrickyRematchWordSet,
  getLocalDateKey,
} from '../../subjects/english/runEngine';
import type { WordSet } from '../../subjects/english/types';
import { BUILTIN_WORD_SETS, getWordSetsByTier, TIER_META } from '../../subjects/english/wordSets';
import type { BarModelUnitMeta } from '../../subjects/math/barModelEngine';
import type { ClockMeasureUnitMeta } from '../../subjects/math/clockMeasureEngine';
import type { MathQuestSet } from '../../subjects/math/types';
import { CollectibleArt, PackEnvelopeArt } from '../artwork/CollectibleArt';
import { HeroStage } from '../components/HeroStage';
import { QuestCard } from '../components/QuestCard';
import { TodayMissionBoard } from '../components/TodayMissionBoard';
import { WeeklyAdventureBar } from '../components/WeeklyAdventureBar';
import { useDialogA11y } from '../hooks/useDialogA11y';
import type { ChineseShelfMode } from './home/HomeChineseShelf';
import type { EnglishExtraMode } from './home/HomeEnglishExtras';
import type { MathShelfMode } from './home/HomeMathShelf';

const SpellingExamBanner = lazy(() =>
  import('../components/SpellingExamBanner').then((m) => ({ default: m.SpellingExamBanner })),
);
const HomeMathShelf = lazy(() =>
  import('./home/HomeMathShelf').then((m) => ({ default: m.HomeMathShelf })),
);
const HomeChineseShelf = lazy(() =>
  import('./home/HomeChineseShelf').then((m) => ({ default: m.HomeChineseShelf })),
);
const HomeEnglishExtras = lazy(() =>
  import('./home/HomeEnglishExtras').then((m) => ({ default: m.HomeEnglishExtras })),
);

interface HomeViewProps {
  player: PlayerState;
  todayKey?: string;
  activeSubjectId: SubjectId;
  activeTier: DifficultyTier;
  placementCompleted: boolean;
  showZhuyin: boolean;
  onSelectSubject: (subjectId: SubjectId) => void;
  onSelectTier: (tier: DifficultyTier) => void;
  onToggleZhuyin: () => void;
  onStartPlacement: () => void;
  onStartBlitz: (subjectId: SubjectId) => void;
  onStartCafe: (subjectId: SubjectId) => void;
  onStartFishing: (subjectId: SubjectId) => void;
  onStartBossBattle: (subjectId: SubjectId) => void;
  onStartTowerDefense?: (subjectId: SubjectId) => void;
  onOpenLogicLab?: (moduleId?: import('../../subjects/logic/logicTypes').LogicModuleId) => void;
  onOpenExploreLab?: (opts?: { domain?: 'science' | 'social'; unitId?: string }) => void;
  onOpenSpellingHub?: () => void;
  onStartSpellingDailyPrep?: () => void;
  onStartSpellingMistakeRetest?: (scope: 'today' | 'all') => void;
  onOpenSpellingPronouncer?: () => void;
  onOpenSpellingExamSetup?: () => void;
  onClaimSpellingExamMilestone?: (milestone: import('../../core/types').SpellingExamMilestonePct) => void;
  onOpenMixedWarmup?: (mode: MixedWarmupMode) => void;
  onOpenWeeklyExam?: (initialMode?: 'lobby' | 'review' | 'official') => void;
  onClaimDailyQuest: () => void;
  onLaunchQuestById?: (questSetId: string) => void;
  onClaimDailyMissionChest?: () => void;
  onOpenTestOut?: (questSetId: string) => void;
  onOpenExternalCheckIn?: (courseId: string, lessonId: string) => void;
  onOpenDelayedRecall?: (reviewId: string) => void;
  onDismissParentVerifiedBonus?: () => void;
  onStartEnglishRun: (wordSet: WordSet) => void;
  onStartEnglishRootFamily: (family: EnglishRootFamily) => void;
  onStartGrammarRepairSet: (set: GrammarRepairSet) => void;
  onStartEnglishChapterSeries?: (series: EnglishChapterSeries) => void;
  onStartFigurativeSet?: (set: FigurativeQuestSet) => void;
  onStartMathRun: (questSet: MathQuestSet) => void;
  onStartFactFluency?: () => void;
  onStartBarModelUnit?: (unit: BarModelUnitMeta) => void;
  onStartClockMeasureUnit?: (unit: ClockMeasureUnitMeta) => void;
  onStartChineseRun: (wordSet: ChineseWordSet) => void;
  onStartChineseListening: () => void;
  onStartRadicalFamily: (family: RadicalFamily) => void;
  onStartMeasureIdiomSet: (set: MeasureIdiomSet) => void;
  onStartSentencePatternSet?: (set: SentencePatternSet) => void;
  onStartLookAlikeSet?: (set: LookAlikeHanziSet) => void;
  onStartTypoPunctuationSet?: (set: TypoPunctuationSet) => void;
  onStartChineseRhetoricSet?: (set: ChineseRhetoricSet) => void;
  onStartShortEssayPrompt?: (prompt: ShortEssayPrompt) => void;
  onStartChapterSeries: (series: ChapterSeries) => void;
  onStartReadingRun: (questSet: ReadingQuestSet) => void;
  onOpenCustomImporter: (subjectId: 'english' | 'chinese') => void;
  onDeleteCustomSet: (id: string) => void;
  onGoToMarket: () => void;
  onGoToProgress?: () => void;
  onClearWishlistPack?: () => void;
  onClaimAdventureMilestone?: (
    days: AdventureMilestoneDays,
  ) => { tokensAwarded: number; unlockedDecorId: string | null } | void;
  onApplyAdventureMakeup?: (targetDateKey: string) => boolean | void;
  onSaveHandwritingRecord?: (record: import('../../core/types').HandwritingRecord) => void;
  cloudSync?: import('../hooks/useCloudSync').CloudSyncController;
}

type QuestMode = 'words' | EnglishExtraMode | MathShelfMode | ChineseShelfMode;

const SUBJECT_TABS: {
  id: SubjectId;
  label: string;
  accent: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'english', label: 'English', accent: '#2563EB', icon: BookOpen },
  { id: 'math', label: 'Math', accent: '#059669', icon: Calculator },
  { id: 'chinese', label: '中文', accent: '#DB2777', icon: Languages },
];

const MATH_TIER_LABELS: Record<DifficultyTier, { label: string; colorHex: string }> = {
  1: { label: 'Grade 2 · Foundations', colorHex: '#059669' },
  2: { label: 'Grade 3 · Core', colorHex: '#2563EB' },
  3: { label: 'Grade 4 · Core', colorHex: '#7C3AED' },
  4: { label: 'Grade 5 · Mastery', colorHex: '#B45309' },
  5: { label: 'Grade 6 · Pre-Algebra', colorHex: '#E11D48' },
};

const CHINESE_TIER_LABELS: Record<DifficultyTier, { label: string; colorHex: string }> = {
  1: { label: '小二 G2 · 生活啟蒙', colorHex: '#059669' },
  2: { label: '小三 G3 · 故事核心', colorHex: '#2563EB' },
  3: { label: '小四 G4 · 閱讀表達', colorHex: '#7C3AED' },
  4: { label: '小五 G5 · 進階思辨', colorHex: '#B45309' },
  5: { label: '小六 G6 · 衝刺國一', colorHex: '#E11D48' },
};

const ShelfLoadingFallback: React.FC = () => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 py-2">
    {[0, 1, 2].map((i) => (
      <div
        key={i}
        className="h-36 rounded-3xl border-2 border-[#E5DFD3] bg-[#F3EFE7]/60"
        aria-hidden="true"
      />
    ))}
  </div>
);

export const HomeView: React.FC<HomeViewProps> = ({
  player,
  todayKey: todayKeyProp,
  activeSubjectId,
  activeTier,
  placementCompleted,
  showZhuyin,
  onSelectSubject,
  onSelectTier,
  onToggleZhuyin,
  onStartPlacement,
  onStartBlitz,
  onStartCafe,
  onStartFishing,
  onStartBossBattle,
  onStartTowerDefense,
  onOpenLogicLab,
  onOpenExploreLab,
  onOpenSpellingHub,
  onStartSpellingDailyPrep,
  onStartSpellingMistakeRetest,
  onOpenSpellingPronouncer,
  onOpenSpellingExamSetup,
  onClaimSpellingExamMilestone,
  onOpenMixedWarmup,
  onOpenWeeklyExam,
  onClaimDailyQuest,
  onLaunchQuestById,
  onClaimDailyMissionChest,
  onOpenTestOut,
  onOpenExternalCheckIn,
  onOpenDelayedRecall,
  onDismissParentVerifiedBonus,
  onStartEnglishRun,
  onStartEnglishRootFamily,
  onStartGrammarRepairSet,
  onStartEnglishChapterSeries,
  onStartFigurativeSet,
  onStartMathRun,
  onStartFactFluency,
  onStartBarModelUnit,
  onStartClockMeasureUnit,
  onStartChineseRun,
  onStartChineseListening,
  onStartRadicalFamily,
  onStartMeasureIdiomSet,
  onStartSentencePatternSet,
  onStartLookAlikeSet,
  onStartTypoPunctuationSet,
  onStartChineseRhetoricSet,
  onStartShortEssayPrompt,
  onStartChapterSeries,
  onStartReadingRun,
  onOpenCustomImporter,
  onDeleteCustomSet,
  onGoToMarket,
  onClearWishlistPack,
  onClaimAdventureMilestone,
  onApplyAdventureMakeup,
  onSaveHandwritingRecord,
  cloudSync,
}) => {
  const [questMode, setQuestMode] = useState<QuestMode>('words');
  const [showArcadeDrawer, setShowArcadeDrawer] = useState(false);
  const [showLibrary, setShowLibrary] = useState(false);
  const [voucherOpen, setVoucherOpen] = useState(false);
  const [clinicCount, setClinicCount] = useState(0);
  const [fallbackMissions, setFallbackMissions] = useState<WeeklyScheduleItem[]>([]);
  const [testOutSupportedIds, setTestOutSupportedIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [focusState, setFocusState] = useState<{
    subjectId: SubjectId;
    rec: FocusRecommendation | null;
  } | null>(null);
  const [nextMath, setNextMath] = useState<MathQuestSet | null>(null);
  const [nextZh, setNextZh] = useState<ChineseWordSet | null>(null);
  const heroLaunchSeqRef = useRef(0);

  const isChineseSubject = activeSubjectId === 'chinese';
  const isZhUi = player.childUiLanguage === 'zh-TW';
  const isZh = isChineseSubject || isZhUi;
  const todayKey = todayKeyProp ?? getLocalDateKey();

  const weeklyGoalProgress = useMemo(() => computeWeeklyGoalProgress(player), [player]);
  const missionSnapshot = useMemo(
    () => computeTodayMissions(player, new Date(), fallbackMissions),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [player, fallbackMissions, todayKey],
  );
  const baselineTier = useMemo(
    () => getBaselineTierForSubject(player, activeSubjectId),
    [player, activeSubjectId],
  );

  // Lazily load sequential fallback missions (when no parent weekly schedule exists)
  // and resolve which mission IDs support 3-question Test-Out without bloating Home entry chunk.
  useEffect(() => {
    let active = true;
    void import('../../core/scheduleGenerator')
      .then((mod) => {
        if (!active) return;
        const now = new Date();
        const autoItems = mod.buildDefaultTodayAutoMissions(player, now);
        setFallbackMissions(autoItems);
        const snap = computeTodayMissions(player, now, autoItems);
        const supported = new Set<string>();
        for (const m of snap.missions) {
          if (mod.supportsTestOutQuest(m.item.questSetId)) {
            supported.add(m.item.questSetId);
          }
        }
        setTestOutSupportedIds(supported);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [
    todayKey,
    player.runHistory,
    player.completedQuestSetIds,
    player.pendingSoloChecks,
    player.subjectBaselineTiers,
    player.subjectTiers,
    player.weeklySchedules,
    player.externalCourses,
    player.spellingExamPlan,
    player.spellingWordFlags,
    player.spellingVerifiedWords,
    player.customSpellingSets,
  ]);

  const voucherDialogRef = useDialogA11y<HTMLDivElement>({
    open: voucherOpen && weeklyGoalProgress.isMet,
    onClose: () => setVoucherOpen(false),
  });

  // Invalidate any in-flight fallback Hero launch when subject, tier, or view lifecycle changes
  useEffect(() => {
    heroLaunchSeqRef.current += 1;
    return () => {
      heroLaunchSeqRef.current += 1;
    };
  }, [activeSubjectId, activeTier]);

  // Lazily count Mistake Clinic patients ONLY when player actually has raw mistake candidates
  const rawClinicPossible = useMemo(() => hasRawClinicCandidates(player), [player]);
  useEffect(() => {
    if (!rawClinicPossible) {
      setClinicCount(0);
      return;
    }
    let active = true;
    void import('../../core/mixedWarmupEngine')
      .then(({ countClinicPatients }) => {
        if (active) setClinicCount(countClinicPatients(player));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [rawClinicPossible, player]);

  // Lazily compute Hero recommendation whenever parent Weekly Focus OR pendingSoloChecks exist
  const hasFocusOrSoloChecks =
    (player.weeklyFocusTracks?.length ?? 0) > 0 ||
    Object.keys(player.pendingSoloChecks ?? {}).length > 0;
  useEffect(() => {
    if (!hasFocusOrSoloChecks) {
      setFocusState(null);
      return;
    }
    let active = true;
    setFocusState(null);
    void import('../../core/focusPlanner')
      .then(({ pickFocusRecommendation }) => {
        if (active) {
          setFocusState({
            subjectId: activeSubjectId,
            rec: pickFocusRecommendation(player, activeSubjectId),
          });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [hasFocusOrSoloChecks, player, activeSubjectId]);

  // Lazily resolve next Math or Chinese set for the Hero CTA only when that subject is active
  useEffect(() => {
    if (activeSubjectId !== 'math') {
      setNextMath(null);
      return;
    }
    let active = true;
    setNextMath(null);
    void import('../../subjects/math/questSets')
      .then(({ getMathSetsByTier }) => {
        if (!active) return;
        const sets = getMathSetsByTier(activeTier);
        setNextMath(sets.find((s) => !player.completedQuestSetIds.includes(s.id)) ?? sets[0] ?? null);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [activeSubjectId, activeTier, player.completedQuestSetIds]);

  useEffect(() => {
    if (activeSubjectId !== 'chinese') {
      setNextZh(null);
      return;
    }
    let active = true;
    setNextZh(null);
    void import('../../subjects/chinese/wordSets')
      .then(({ getChineseSetsByTier }) => {
        if (!active) return;
        const sets = getChineseSetsByTier(activeTier);
        setNextZh(sets.find((s) => !player.completedQuestSetIds.includes(s.id)) ?? sets[0] ?? null);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [activeSubjectId, activeTier, player.completedQuestSetIds]);

  const effectiveQuestMode: QuestMode =
    activeSubjectId === 'math'
      ? questMode === 'barModels' || questMode === 'clockMeasure'
        ? questMode
        : 'words'
      : activeSubjectId === 'chinese' &&
          (questMode === 'roots' ||
            questMode === 'grammar' ||
            questMode === 'enChapters' ||
            questMode === 'figurative' ||
            questMode === 'barModels' ||
            questMode === 'clockMeasure')
        ? 'words'
        : activeSubjectId === 'english' &&
            (questMode === 'radicals' ||
              questMode === 'measures' ||
              questMode === 'patterns' ||
              questMode === 'lookAlike' ||
              questMode === 'typoPunct' ||
              questMode === 'zhRhetoric' ||
              questMode === 'shortEssay' ||
              questMode === 'chapters' ||
              questMode === 'barModels' ||
              questMode === 'clockMeasure')
          ? 'words'
          : questMode;

  const packsReady = Math.floor(player.tokens / MIN_PACK_COST);
  const arcadeEarnedToday = useMemo(
    () => getTodayArcadeTokensEarned(player, todayKey),
    [player, todayKey],
  );

  const enSets = useMemo(() => getWordSetsByTier(activeTier), [activeTier]);
  const enCustomSets = useMemo(
    () =>
      player.customWordSets
        .filter((s) => (s.subjectId ?? 'english') === 'english')
        .map(customRecordToWordSet),
    [player.customWordSets],
  );

  const bossDate =
    player.subjectBossRematchDate?.english ?? player.lastBossRematchDate;

  const { enRematch, enSrs, dueEnSrsCount, trickyEnCount } = useMemo(() => {
    if (activeSubjectId !== 'english') {
      return { enRematch: null, enSrs: null, dueEnSrsCount: 0, trickyEnCount: 0 };
    }
    const srs = buildEnglishSrsReviewSet(player.wordMastery, BUILTIN_WORD_SETS);
    return {
      enRematch: buildTrickyRematchWordSet(player.wordMastery, BUILTIN_WORD_SETS, bossDate),
      enSrs: srs,
      dueEnSrsCount: srs?.words.length ?? 0,
      trickyEnCount: getTrickyWords(player.wordMastery, 'english').length,
    };
  }, [player.wordMastery, activeSubjectId, bossDate]);

  const dailySubjects =
    player.dailyQuest?.dateKey === todayKey ? player.dailyQuest.completedSubjects : [];
  const dailyClaimed =
    player.dailyQuest?.dateKey === todayKey && Boolean(player.dailyQuest.rewardClaimed);
  const dailyAllDone =
    dailySubjects.includes('english') &&
    dailySubjects.includes('math') &&
    dailySubjects.includes('chinese');
  const streakDays = player.streakDays ?? 0;
  const streakBonus = Math.min(15, Math.max(0, (Math.max(1, streakDays) - 1) * 3));
  const dailyRewardAmount = DAILY_TRI_SUBJECT_BONUS + streakBonus;

  const fallbackEnSets = useMemo(() => (enSets.length > 0 ? enSets : getWordSetsByTier(4)), [enSets]);
  const nextEn =
    fallbackEnSets.find((s) => !player.completedQuestSetIds.includes(s.id)) ?? fallbackEnSets[0];
  const activeNextMath = nextMath?.tier === activeTier ? nextMath : null;
  const activeNextZh = nextZh?.tier === activeTier ? nextZh : null;
  const focusRec = focusState?.subjectId === activeSubjectId ? focusState.rec : null;

  const focusLaunchAvailable =
    focusRec !== null &&
    ((focusRec.action.kind === 'clock-measure' && Boolean(onStartClockMeasureUnit)) ||
      (focusRec.action.kind === 'bar-model' && Boolean(onStartBarModelUnit)) ||
      focusRec.action.kind === 'chinese-reading' ||
      focusRec.action.kind === 'english-reading' ||
      focusRec.action.kind === 'english-word' ||
      focusRec.action.kind === 'chinese-word' ||
      focusRec.action.kind === 'math-core' ||
      (focusRec.action.kind === 'look-alike' && Boolean(onStartLookAlikeSet)) ||
      (focusRec.action.kind === 'typo-punctuation' && Boolean(onStartTypoPunctuationSet)) ||
      (focusRec.action.kind === 'chinese-rhetoric' && Boolean(onStartChineseRhetoricSet)) ||
      (focusRec.action.kind === 'short-essay' && Boolean(onStartShortEssayPrompt)) ||
      focusRec.action.kind === 'measure-idiom' ||
      focusRec.action.kind === 'radical' ||
      (focusRec.action.kind === 'sentence-pattern' && Boolean(onStartSentencePatternSet)) ||
      focusRec.action.kind === 'grammar' ||
      focusRec.action.kind === 'english-root' ||
      (focusRec.action.kind === 'figurative' && Boolean(onStartFigurativeSet)) ||
      (focusRec.action.kind === 'spelling-set' && Boolean(onOpenSpellingHub)) ||
      (focusRec.action.kind === 'spelling-exam-daily-prep' &&
        Boolean(onStartSpellingDailyPrep || onOpenSpellingHub)) ||
      focusRec.action.kind === 'chinese-chapter' ||
      (focusRec.action.kind === 'english-chapter' && Boolean(onStartEnglishChapterSeries)) ||
      (focusRec.action.kind === 'logic-lab' && Boolean(onOpenLogicLab)) ||
      (focusRec.action.kind === 'explore-lab' && Boolean(onOpenExploreLab)));

  const heroTitle =
    focusLaunchAvailable && focusRec
      ? isZh
        ? focusRec.ctaTitleZh
        : focusRec.ctaTitleEn
      : activeSubjectId === 'english'
        ? isZh
          ? `開始 ${nextEn?.title ?? '英文單字關卡'}`
          : `Play ${nextEn?.title ?? 'Next English Quest'}`
        : activeSubjectId === 'math'
          ? isZh
            ? `開始 ${activeNextMath?.title ?? '數學單元關卡'}`
            : `Play ${activeNextMath?.title ?? 'Next Math Quest'}`
          : `開始 ${activeNextZh?.title ?? '中文詞彙關卡'}`;

  const heroFocusBadge =
    focusLaunchAvailable && focusRec ? (isZh ? focusRec.badgeZh : focusRec.badgeEn) : undefined;

  const handleHeroPlay = () => {
    if (focusLaunchAvailable && focusRec) {
      switch (focusRec.action.kind) {
        case 'clock-measure':
          onStartClockMeasureUnit?.(focusRec.action.unit);
          return;
        case 'bar-model':
          onStartBarModelUnit?.(focusRec.action.unit);
          return;
        case 'chinese-reading':
        case 'english-reading':
          onStartReadingRun(focusRec.action.set);
          return;
        case 'english-word':
          onStartEnglishRun(focusRec.action.set);
          return;
        case 'chinese-word':
          onStartChineseRun(focusRec.action.set);
          return;
        case 'math-core':
          onStartMathRun(focusRec.action.set);
          return;
        case 'look-alike':
          onStartLookAlikeSet?.(focusRec.action.set);
          return;
        case 'typo-punctuation':
          onStartTypoPunctuationSet?.(focusRec.action.set);
          return;
        case 'chinese-rhetoric':
          onStartChineseRhetoricSet?.(focusRec.action.set);
          return;
        case 'short-essay':
          onStartShortEssayPrompt?.(focusRec.action.prompt);
          return;
        case 'measure-idiom':
          onStartMeasureIdiomSet(focusRec.action.set);
          return;
        case 'radical':
          onStartRadicalFamily(focusRec.action.family);
          return;
        case 'sentence-pattern':
          onStartSentencePatternSet?.(focusRec.action.set);
          return;
        case 'grammar':
          onStartGrammarRepairSet(focusRec.action.set);
          return;
        case 'english-root':
          onStartEnglishRootFamily(focusRec.action.family);
          return;
        case 'figurative':
          onStartFigurativeSet?.(focusRec.action.set);
          return;
        case 'spelling-set':
          onOpenSpellingHub?.();
          return;
        case 'spelling-exam-daily-prep':
          if (onStartSpellingDailyPrep) onStartSpellingDailyPrep();
          else onOpenSpellingHub?.();
          return;
        case 'chinese-chapter':
          onStartChapterSeries(focusRec.action.series);
          return;
        case 'english-chapter':
          onStartEnglishChapterSeries?.(focusRec.action.series);
          return;
        case 'logic-lab':
          onOpenLogicLab?.(focusRec.action.moduleId);
          return;
        case 'explore-lab':
          onOpenExploreLab?.({
            domain: focusRec.action.domain,
            unitId: focusRec.action.unitId,
          });
          return;
      }
    }
    if (activeSubjectId === 'english') {
      if (nextEn) onStartEnglishRun(nextEn);
      return;
    }
    if (activeSubjectId === 'math') {
      if (activeNextMath) {
        onStartMathRun(activeNextMath);
      } else {
        const launchSeq = ++heroLaunchSeqRef.current;
        void import('../../subjects/math/questSets')
          .then(({ getMathSetsByTier }) => {
            if (heroLaunchSeqRef.current !== launchSeq) return;
            const sets = getMathSetsByTier(activeTier);
            const pick = sets.find((s) => !player.completedQuestSetIds.includes(s.id)) ?? sets[0];
            if (pick) onStartMathRun(pick);
          })
          .catch(() => {});
      }
      return;
    }
    if (activeNextZh) {
      onStartChineseRun(activeNextZh);
    } else {
      const launchSeq = ++heroLaunchSeqRef.current;
      void import('../../subjects/chinese/wordSets')
        .then(({ getChineseSetsByTier }) => {
          if (heroLaunchSeqRef.current !== launchSeq) return;
          const rawSets = getChineseSetsByTier(activeTier);
          const sets = rawSets.length > 0 ? rawSets : getChineseSetsByTier(4);
          const pick = sets.find((s) => !player.completedQuestSetIds.includes(s.id)) ?? sets[0];
          if (pick) onStartChineseRun(pick);
        })
        .catch(() => {});
    }
  };

  const tierMeta =
    activeSubjectId === 'english'
      ? TIER_META
      : activeSubjectId === 'math'
        ? MATH_TIER_LABELS
        : CHINESE_TIER_LABELS;

  const pinnedPack = player.pinnedWishlistPackId
    ? getPackById(player.pinnedWishlistPackId)
    : undefined;

  const modeTabClass = (mode: QuestMode) =>
    `qv-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 font-display text-xs sm:text-sm font-extrabold transition-colors shrink-0 ${
      effectiveQuestMode === mode
        ? 'bg-white text-[#1C1917] shadow-xs'
        : 'text-[#57534E] hover:text-[#1C1917]'
    }`;

  const showHomeCloudPill = Boolean(
    cloudSync?.config?.enabled &&
      (cloudSync.status === 'syncing' ||
        cloudSync.status === 'offline' ||
        cloudSync.status === 'error' ||
        cloudSync.hasPendingRemoteUpdate),
  );

  return (
    <div className="space-y-4">
      {showHomeCloudPill && cloudSync && (
        <div
          data-testid="home-cloud-sync-pill"
          className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-3.5 py-2 text-xs font-bold ${
            cloudSync.status === 'error'
              ? 'border-[#FECDD3] bg-[#FFF1F2] text-[#BE123C]'
              : cloudSync.status === 'offline'
                ? 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]'
                : 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]'
          }`}
        >
          <span>
            {cloudSync.status === 'syncing'
              ? '☁️ 正在背景同步家庭學習進度…'
              : cloudSync.status === 'offline'
                ? '📡 目前離線：進度已安全存於本機，恢復連線後自動同步'
                : cloudSync.status === 'error'
                  ? `☁️ 雲端同步暫時未成功（本機進度安全無虞）`
                  : '☁️ 收到家長更新的雲端進度，已同步就緒'}
          </span>
          {cloudSync.status === 'error' && (
            <button
              type="button"
              onClick={() => void cloudSync.syncNow('sync')}
              className="qv-btn rounded-lg border border-[#FDA4AF] bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#BE123C]"
            >
              重試同步
            </button>
          )}
        </div>
      )}

      {/* Streamlined Top Strip: Subject Switcher (with Daily Checkmarks) + Streak & Daily Chest */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="inline-flex items-center gap-1 rounded-2xl border-2 border-[#E5DFD3] bg-[#F3EFE7] p-1">
          {SUBJECT_TABS.map((subj) => {
            const Icon = subj.icon;
            const active = activeSubjectId === subj.id;
            const doneToday = dailySubjects.includes(subj.id);
            return (
              <button
                key={subj.id}
                type="button"
                onClick={() => onSelectSubject(subj.id)}
                className={`qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 font-display text-sm font-extrabold transition-colors ${
                  active ? 'text-white shadow-xs' : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
                style={active ? { backgroundColor: subj.accent } : undefined}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{subj.label}</span>
                {doneToday && (
                  <CheckCircle2
                    className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-[#A7F3D0]' : 'text-[#059669]'}`}
                    aria-label="Completed today"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex min-h-[36px] items-center gap-1 rounded-full bg-[#FFF7ED] border border-[#FED7AA] px-2.5 py-1 font-display text-xs font-extrabold text-[#C2410C] tabular-nums">
            <Flame className="h-3.5 w-3.5 fill-current" />
            {isZh ? `連勝 ${streakDays} 天` : `${streakDays}-Day Streak`}
          </span>

          {dailyClaimed ? (
            <span className="inline-flex min-h-[36px] items-center gap-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] px-3 py-1 text-xs font-extrabold text-[#047857]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {isZh ? '三科寶箱已領' : 'Daily Chest Claimed'}
            </span>
          ) : dailyAllDone ? (
            <button
              type="button"
              onClick={onClaimDailyQuest}
              className="qv-arcade-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border-2 border-[#1C1917] bg-[#F59E0B] px-3 py-1 font-display text-xs font-extrabold text-[#1C1917] tabular-nums"
              style={{ borderBottomColor: '#B45309' }}
            >
              <Gift className="h-3.5 w-3.5" />
              <span>{isZh ? `領 +${dailyRewardAmount} 寶箱！` : `Claim +${dailyRewardAmount}!`}</span>
            </button>
          ) : (
            <span
              className="inline-flex min-h-[36px] items-center gap-1 rounded-full bg-[#FEF3C7] border border-[#FCD34D] px-2.5 py-1 text-xs font-extrabold text-[#92400E] tabular-nums"
              title={
                isZh
                  ? '每天各完成 1 關 English、Math、中文即可領取三科寶箱！'
                  : 'Finish 1 quest in English, Math, and 中文 today to unlock the Daily Chest!'
              }
            >
              <Gift className="h-3.5 w-3.5" />
              {isZh
                ? `三科 ${dailySubjects.length}/3 (+${dailyRewardAmount})`
                : `Daily ${dailySubjects.length}/3 (+${dailyRewardAmount})`}
            </span>
          )}

          {isChineseSubject && (
            <button
              type="button"
              onClick={onToggleZhuyin}
              className={`qv-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-2xl border-2 px-3 py-1 font-display text-xs font-extrabold transition-colors ${
                showZhuyin
                  ? 'border-[#1C1917] bg-[#FEF3C7] text-[#92400E]'
                  : 'border-[#E7E2D8] bg-white text-[#57534E]'
              }`}
            >
              <span>注音：{showZhuyin ? '開' : '關'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Visual-First Arcade Hero Stage (Compact height so Quest Cards appear above the fold on iPad) */}
      <HeroStage
        player={player}
        activeSubjectId={activeSubjectId}
        todayKey={todayKey}
        heroTitle={heroTitle}
        focusBadge={heroFocusBadge}
        packsReady={packsReady}
        placementCompleted={placementCompleted}
        warmUpBonus={PLACEMENT_BONUS_TOKENS}
        clinicCount={clinicCount}
        arcadeEarnedToday={arcadeEarnedToday}
        showArcadeDrawer={showArcadeDrawer}
        onToggleArcadeDrawer={() => setShowArcadeDrawer((v) => !v)}
        onHeroPlay={handleHeroPlay}
        onStartPlacement={onStartPlacement}
        onGoToMarket={onGoToMarket}
        onStartBlitz={onStartBlitz}
        onStartCafe={onStartCafe}
        onStartFishing={onStartFishing}
        onStartBossBattle={onStartBossBattle}
        onStartTowerDefense={onStartTowerDefense}
        onOpenLogicLab={onOpenLogicLab ? () => onOpenLogicLab() : undefined}
        onOpenExploreLab={onOpenExploreLab ? () => onOpenExploreLab() : undefined}
        onOpenSpellingHub={onOpenSpellingHub}
        onOpenMixedWarmup={onOpenMixedWarmup}
        onStartFactFluency={onStartFactFluency}
        onStartChineseListening={onStartChineseListening}
      />

      {/* 🐝 Spelling Bee Exam Countdown Banner (renders ONLY when an exam plan is active) */}
      {player.spellingExamPlan && (
        <Suspense fallback={null}>
          <SpellingExamBanner
            player={player}
            isZh={isZh}
            onStartDailyPrep={() => {
              if (onStartSpellingDailyPrep) onStartSpellingDailyPrep();
              else onOpenSpellingHub?.();
            }}
            onStartMistakeRetest={onStartSpellingMistakeRetest}
            onOpenPronouncer={onOpenSpellingPronouncer}
            onOpenSetup={onOpenSpellingExamSetup}
            onClaimMilestone={onClaimSpellingExamMilestone}
          />
        </Suspense>
      )}

      {/* 🗓️ Today's Missions Board (Parent Weekly Schedule with Auto-Rollover or Guided Path) */}
      <TodayMissionBoard
        snapshot={missionSnapshot}
        isZh={isZh}
        onLaunchMission={(qid) => {
          if (onLaunchQuestById) {
            onLaunchQuestById(qid);
          } else {
            handleHeroPlay();
          }
        }}
        onOpenTestOut={onOpenTestOut}
        supportsTestOutIds={testOutSupportedIds}
        onClaimDailyMissionChest={() => onClaimDailyMissionChest?.()}
        onOpenExternalCheckIn={onOpenExternalCheckIn}
        onOpenDelayedRecall={onOpenDelayedRecall}
        delayedReviewsById={new Map((player.delayedReviews ?? []).map((r) => [r.id, r]))}
        pendingParentVerifiedBonus={player.pendingParentVerifiedBonus}
        onDismissParentVerifiedBonus={onDismissParentVerifiedBonus}
      />

      {/* 🗺️ Weekly 7-Day Adventure Map (Compact collapsed strip by default) */}
      <WeeklyAdventureBar
        player={player}
        todayKey={todayKey}
        isZh={isZh}
        onClaimMilestone={(days) => onClaimAdventureMilestone?.(days)}
        onApplyMakeup={(dateKey) => onApplyAdventureMakeup?.(dateKey)}
      />

      {/* 📝 Weekly Gatekeeper Exam Banner Card (Compact Mon–Thu, prominent Fri–Sun or when passed) */}
      {onOpenWeeklyExam &&
        (() => {
          const examWeekKey = getIsoWeekKey();
          const examRec = getWeeklyExamRecord(player, examWeekKey);
          const examCfg = resolveWeeklyExamConfig(player);
          const hasCrown = Boolean(examRec?.crownAt);
          const hasPassed = Boolean(examRec?.passedAt);
          const dow = new Date().getDay();
          const isExamWindow = dow === 0 || dow === 5 || dow === 6 || hasPassed;
          return (
            <section
              data-testid="home-weekly-exam-card"
              className={`rounded-3xl border-2 border-[#E5DFD3] bg-gradient-to-r from-[#FFFDF7] via-[#FFF8EB] to-[#FEF3C7]/70 px-4 ${
                isExamWindow ? 'py-3.5 sm:px-5' : 'py-2.5 sm:px-4'
              } flex flex-wrap items-center justify-between gap-2.5 shadow-xs`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl border-2 ${
                    hasCrown
                      ? 'border-[#B45309] bg-[#FDE68A] text-[#92400E]'
                      : hasPassed
                        ? 'border-[#047857] bg-[#D1FAE5] text-[#065F46]'
                        : 'border-[#5C4033] bg-[#FEF3C7] text-[#92400E]'
                  }`}
                >
                  {hasCrown ? (
                    <Crown className="h-5 w-5" />
                  ) : (
                    <ShieldCheck className="h-5 w-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h2 className="font-display text-sm sm:text-base font-extrabold text-[#4A3426]">
                      {isZhUi ? '每週黃金把關考卷' : 'Weekly Challenge Exam'}
                    </h2>
                    {hasCrown ? (
                      <span className="rounded-full bg-[#FEF3C7] border border-[#F59E0B] px-2 py-0.5 text-[11px] font-extrabold text-[#92400E] tabular-nums">
                        {isZhUi
                          ? `👑 皇冠通過 · ${examRec?.bestScorePct ?? 0}%`
                          : `👑 Crown · ${examRec?.bestScorePct ?? 0}%`}
                      </span>
                    ) : hasPassed ? (
                      <span className="rounded-full bg-[#ECFDF5] border border-[#6EE7B7] px-2 py-0.5 text-[11px] font-extrabold text-[#047857] tabular-nums">
                        {isZhUi
                          ? `🏅 本週已過關 · ${examRec?.bestScorePct ?? 0}%`
                          : `🏅 Passed · ${examRec?.bestScorePct ?? 0}%`}
                      </span>
                    ) : (
                      <span className="rounded-full bg-white/90 border border-[#FCD34D] px-2 py-0.5 text-[11px] font-extrabold text-[#B45309] tabular-nums">
                        {isZhUi
                          ? `過關 +${WEEKLY_EXAM_PASS_TOKENS} 代幣 · +${WEEKLY_EXAM_PASS_STAR_DUST} 星塵`
                          : `+${WEEKLY_EXAM_PASS_TOKENS} Tokens · +${WEEKLY_EXAM_PASS_STAR_DUST} Dust`}
                      </span>
                    )}
                  </div>
                  {isExamWindow && (
                    <p className="text-xs font-semibold text-[#6B5749] mt-0.5">
                      {hasPassed
                        ? isZhUi
                          ? `本週（${examWeekKey}）把關任務已完成！隨時可再練考前複習卷或印出紙本考卷。`
                          : `This week (${examWeekKey}) is cleared! Replay the review quiz or print anytime.`
                        : isZhUi
                          ? `依照這週學過的內容自動出 ${examCfg.questionCount} 題全新變化題（限時 ${examCfg.timeLimitMinutes} 分鐘，達 ${examCfg.passThresholdPct}% 過關）。`
                          : `${examCfg.questionCount} fresh questions from this week (${examCfg.timeLimitMinutes} min · ${examCfg.passThresholdPct}% to pass).`}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  data-testid="home-open-weekly-review-btn"
                  onClick={() => onOpenWeeklyExam('review')}
                  className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#E5DFD3] bg-white px-3.5 py-2 font-display text-xs font-extrabold text-[#4A3426] hover:bg-[#FAF7F2]"
                >
                  <HeartPulse className="h-4 w-4 text-[#E11D48]" />
                  <span>{isZhUi ? '考前複習卷' : 'Warm-Up Review'}</span>
                </button>
                <button
                  type="button"
                  data-testid="home-open-weekly-exam-btn"
                  onClick={() => onOpenWeeklyExam('lobby')}
                  className="qv-arcade-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#4A3426] bg-[#F59E0B] px-4 py-2 font-display text-xs font-extrabold text-[#4A3426]"
                  style={{ borderBottomColor: '#B45309' }}
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>
                    {isZhUi
                      ? hasPassed
                        ? '查看本週考卷'
                        : '開始每週把關'
                      : hasPassed
                        ? 'View Weekly Exam'
                        : 'Start Weekly Exam'}
                  </span>
                </button>
              </div>
            </section>
          );
        })()}

      {/* ⭐ Pinned Wishlist Pack Progress Strip (only when pinned) */}
      {pinnedPack &&
        (() => {
          const remaining = Math.max(0, pinnedPack.cost - player.tokens);
          const pct = Math.max(
            0,
            Math.min(100, Math.round((player.tokens / Math.max(1, pinnedPack.cost)) * 100)),
          );
          const ready = remaining === 0;
          return (
            <section className="rounded-2xl border-2 border-[#F59E0B] bg-gradient-to-r from-[#FFFBEB] to-[#FEF3C7] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-3 min-w-0">
                <PackEnvelopeArt packId={pinnedPack.id} size={36} />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs font-extrabold text-[#92400E]">
                    <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#D97706] shrink-0" />
                    <span>
                      {isZh ? `願望卡包：${pinnedPack.name}` : `Wishlist Pack: ${pinnedPack.name}`}
                    </span>
                    <span className="tabular-nums text-[#B45309]">
                      ({Math.min(player.tokens, pinnedPack.cost)}/{pinnedPack.cost} Tokens)
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <div className="h-2 w-28 sm:w-40 overflow-hidden rounded-full bg-white/90 border border-[#FCD34D]">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${pct}%`, backgroundColor: ready ? '#059669' : '#F59E0B' }}
                      />
                    </div>
                    <span className="text-[11px] font-bold text-[#78350F] tabular-nums">
                      {ready
                        ? isZh
                          ? '🎉 代幣夠抽了！'
                          : '🎉 Ready to open!'
                        : isZh
                          ? `還差 ${remaining} Tokens 就能抽！`
                          : `${remaining} more Tokens to open!`}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onGoToMarket}
                  className="qv-btn inline-flex min-h-[36px] items-center gap-1 rounded-xl border-2 border-[#1C1917] bg-white px-3 py-1 text-xs font-extrabold text-[#1C1917]"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#D97706]" />
                  <span>
                    {ready
                      ? isZh
                        ? '去開願望盒 →'
                        : 'Open Wishlist Pack →'
                      : isZh
                        ? '看卡包 →'
                        : 'View Packs →'}
                  </span>
                </button>
                {onClearWishlistPack && (
                  <button
                    type="button"
                    aria-label="Clear pinned wishlist pack"
                    onClick={onClearWishlistPack}
                    className="qv-btn inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#FCD34D] bg-white/80 text-[#92400E]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </section>
          );
        })()}

      {/* Weekly Goal Progress Bar & Real-World Reward Voucher (only when configured by parent) */}
      {weeklyGoalProgress.enabled && (
        <section className="qv-surface rounded-2xl px-4 py-2.5 sm:px-5 border-2 border-[#FDE68A] bg-[#FFFDF8] space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] border border-[#F59E0B] px-2.5 py-0.5 font-display text-xs font-extrabold text-[#92400E]">
                <Target className="h-3.5 w-3.5" />
                {isZh ? '本週目標' : 'Weekly Goal'}
              </span>
              <span className="text-xs sm:text-sm font-extrabold text-[#1C1917] tabular-nums">
                {weeklyGoalProgress.enTarget > 0 &&
                  `EN ${weeklyGoalProgress.enDone}/${weeklyGoalProgress.enTarget}`}
                {weeklyGoalProgress.enTarget > 0 &&
                (weeklyGoalProgress.zhTarget > 0 || weeklyGoalProgress.mathTarget > 0)
                  ? ' · '
                  : ''}
                {weeklyGoalProgress.zhTarget > 0 &&
                  `中文 ${weeklyGoalProgress.zhDone}/${weeklyGoalProgress.zhTarget}`}
                {weeklyGoalProgress.zhTarget > 0 && weeklyGoalProgress.mathTarget > 0 ? ' · ' : ''}
                {weeklyGoalProgress.mathTarget > 0 &&
                  `Math ${weeklyGoalProgress.mathDone}/${weeklyGoalProgress.mathTarget}`}
              </span>
            </div>

            {weeklyGoalProgress.isMet && !weeklyGoalProgress.isRedeemed ? (
              <button
                type="button"
                onClick={() => setVoucherOpen(true)}
                className="qv-arcade-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border-2 border-[#1C1917] bg-[#F59E0B] px-3.5 py-1.5 font-display text-xs sm:text-sm font-extrabold text-[#1C1917]"
                style={{ borderBottomColor: '#B45309' }}
              >
                <Gift className="h-4 w-4" />
                <span>{isZh ? '🎉 打開本週真實獎勵券！' : '🎉 Open Weekly Reward Voucher!'}</span>
              </button>
            ) : weeklyGoalProgress.isMet && weeklyGoalProgress.isRedeemed ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] border border-[#10B981] px-3 py-1 text-xs font-extrabold text-[#047857]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {isZh ? '🏆 本週獎勵已兌換！' : '🏆 Weekly Reward Redeemed!'}
              </span>
            ) : (
              <span className="text-xs font-bold text-[#92400E] truncate max-w-[260px]">
                🎁 {weeklyGoalProgress.rewardText}
              </span>
            )}
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-[#FEF3C7] border border-[#F59E0B]/40">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${weeklyGoalProgress.pct}%`,
                backgroundColor: weeklyGoalProgress.isMet ? '#10B981' : '#F59E0B',
              }}
            />
          </div>
        </section>
      )}

      {/* Real-World Reward Voucher Modal (with Focus Trap & Restore) */}
      {voucherOpen && weeklyGoalProgress.isMet && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Weekly Real-World Reward Voucher"
          onClick={(e) => {
            if (e.target === e.currentTarget) setVoucherOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/65 p-4"
        >
          <div
            ref={voucherDialogRef}
            tabIndex={-1}
            className="relative w-full max-w-md rounded-3xl border-3 border-[#1C1917] bg-[#FFFDF8] p-6 shadow-[0_8px_0_#1C1917] text-center space-y-4 focus:outline-none"
          >
            <button
              type="button"
              onClick={() => setVoucherOpen(false)}
              aria-label="Close reward voucher"
              className="qv-btn absolute right-3.5 top-3.5 inline-flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#E5DFD3] bg-white text-[#57534E]"
            >
              <X className="h-4 w-4" />
            </button>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] border border-[#F59E0B] px-3.5 py-1 text-xs font-extrabold text-[#92400E]">
              <Gift className="h-4 w-4" />
              OFFICIAL REWARD VOUCHER · {weeklyGoalProgress.weekKey}
            </span>

            <div className="space-y-1">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1C1917]">
                🎉 {player.displayName} 達標成功！
              </h2>
              <p className="text-xs font-bold text-[#57534E]">
                You finished all your weekly quests! Show this golden voucher to Mom or Dad!
              </p>
            </div>

            <div className="rounded-2xl border-2 border-dashed border-[#F59E0B] bg-[#FFFBEB] p-5 space-y-2">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#B45309]">
                本週真實獎勵 Real-World Reward
              </p>
              <p className="font-display text-xl sm:text-2xl font-extrabold text-[#1C1917]">
                {weeklyGoalProgress.rewardText}
              </p>
              <div className="pt-2 flex flex-wrap justify-center gap-1.5 text-xs font-extrabold text-[#047857]">
                {weeklyGoalProgress.enTarget > 0 && (
                  <span className="rounded-full bg-[#ECFDF5] border border-[#A7F3D0] px-2.5 py-0.5">
                    ✓ EN {weeklyGoalProgress.enDone}/{weeklyGoalProgress.enTarget}
                  </span>
                )}
                {weeklyGoalProgress.zhTarget > 0 && (
                  <span className="rounded-full bg-[#ECFDF5] border border-[#A7F3D0] px-2.5 py-0.5">
                    ✓ 中文 {weeklyGoalProgress.zhDone}/{weeklyGoalProgress.zhTarget}
                  </span>
                )}
                {weeklyGoalProgress.mathTarget > 0 && (
                  <span className="rounded-full bg-[#ECFDF5] border border-[#A7F3D0] px-2.5 py-0.5">
                    ✓ Math {weeklyGoalProgress.mathDone}/{weeklyGoalProgress.mathTarget}
                  </span>
                )}
              </div>
            </div>

            <p className="text-xs font-semibold text-[#78716C]">
              🔒 請由爸爸媽媽進入右上角「家長檢視室」核銷此兌換券。
            </p>

            <button
              type="button"
              onClick={() => setVoucherOpen(false)}
              className="qv-btn w-full min-h-[46px] rounded-2xl border-2 border-[#1C1917] bg-[#1C1917] text-white font-display text-sm font-extrabold"
            >
              Yay! Close Voucher
            </button>
          </div>
        </div>
      )}

      {/* 📚 Collapsible Explore Library (keeps Home focused on Today's Missions while preserving full free exploration) */}
      <section
        data-testid="explore-library-section"
        className="qv-surface rounded-3xl border-2 border-[#E5DFD3] bg-white overflow-hidden"
      >
        <button
          type="button"
          data-testid="toggle-explore-library-btn"
          aria-expanded={showLibrary}
          onClick={() => setShowLibrary((v) => !v)}
          className="qv-btn w-full px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-2.5 text-left bg-[#FAF7F2]/80 hover:bg-[#F3EFE7]/80 transition-colors"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border-2 border-[#1C1917] bg-white text-[#57534E]">
              <Library className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display text-sm sm:text-base font-extrabold text-[#1C1917]">
                  {isZh ? '自由探索書架（全部年級與專館）' : 'Explore Library (All Grades & Labs)'}
                </span>
                <span className="rounded-full bg-white border border-[#E5DFD3] px-2.5 py-0.5 text-[11px] font-extrabold text-[#57534E]">
                  {activeSubjectId === 'english'
                    ? `English · G${baselineTier + 1}`
                    : activeSubjectId === 'math'
                      ? `Math · G${baselineTier + 1}`
                      : `中文 · 小${baselineTier + 1} (G${baselineTier + 1})`}
                </span>
              </div>
              <p className="text-[11px] font-semibold text-[#78716C]">
                {isZh
                  ? '完成今日任務後想多練習？展開可自由瀏覽 G2～G6 全部單元、故事與專館'
                  : 'Want extra practice after today’s missions? Expand to browse G2–G6 units, stories & labs'}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 rounded-xl border-2 border-[#1C1917] bg-white px-3 py-1.5 font-display text-xs font-extrabold text-[#1C1917] shrink-0">
            <span>
              {showLibrary
                ? isZh
                  ? '收合書架'
                  : 'Hide Library'
                : isZh
                  ? '展開書架'
                  : 'Open Library'}
            </span>
            {showLibrary ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </span>
        </button>

        {showLibrary && (
          <div className="p-4 sm:p-5 space-y-3.5 border-t-2 border-[#F3EFE7]">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {([1, 2, 3, 4, 5] as DifficultyTier[]).map((t) => {
                  const meta = tierMeta[t];
                  const active = activeTier === t;
                  const isBaseline = baselineTier === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => onSelectTier(t)}
                      className={`qv-btn min-h-[40px] rounded-2xl border-2 px-3 py-1.5 font-display text-xs sm:text-sm font-extrabold transition-colors ${
                        active ? 'border-[#1C1917] text-white' : 'border-[#E7E2D8] bg-white text-[#57534E]'
                      }`}
                      style={active ? { backgroundColor: meta.colorHex } : undefined}
                    >
                      {meta.label}
                      {isBaseline ? (isZh ? ' ★基準' : ' ★Main') : ''}
                    </button>
                  );
                })}
              </div>

              {activeSubjectId !== 'math' && (
                <button
                  type="button"
                  onClick={() => onOpenCustomImporter(activeSubjectId)}
                  className="qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border-2 border-[#0D9488] bg-[#F0FDFA] px-3.5 py-1.5 text-xs sm:text-sm font-extrabold text-[#0F766E]"
                >
                  <Plus className="h-4 w-4" />
                  <span>
                    {isChineseSubject
                      ? '匯入中文生字表'
                      : isZh
                        ? '匯入學校英文單字表'
                        : 'Import School Words'}
                  </span>
                </button>
              )}
            </div>

            {activeTier < baselineTier && (
              <div className="rounded-2xl border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2 text-xs font-bold text-[#475569]">
                {baselineTier - activeTier >= 2
                  ? isZh
                    ? `🌱 你目前正在瀏覽比基準（G${baselineTier + 1}）低 2 級以上的熱身單元，這區為純練習模式（+0 代幣）；挑戰 G${baselineTier + 1} 或今日課表可拿 100% 全額代幣！`
                    : `🌱 You’re browsing a basic warm-up grade (2+ below your G${baselineTier + 1} main grade) — Practice Mode (+0 Tokens). Play G${baselineTier + 1} or Today’s Missions for 100%!`
                  : isZh
                    ? `🌱 你正在瀏覽比基準（G${baselineTier + 1}）低 1 級的暖身區（享 30% 暖身幣，每日上限 25 幣；家長排進課表的關卡永遠 100%！）。`
                    : `🌱 You’re browsing 1 grade below your G${baselineTier + 1} main grade (30% Warm-Up Tokens, up to 25/day; parent-scheduled missions always earn 100%!).`}
              </div>
            )}

            {/* Active Subject Shelves */}
            {activeSubjectId === 'english' && (
              <div className="space-y-3.5">
                {enSrs && (
                  <button
                    type="button"
                    onClick={() => onStartEnglishRun(enSrs)}
                    className="qv-arcade-btn w-full rounded-3xl border-2 border-[#1C1917] bg-[#F0F9FF] p-4 flex items-center justify-between gap-4 text-left"
                    style={{ borderBottomColor: '#0284C7' }}
                  >
                    <div className="flex items-center gap-3.5">
                      <CollectibleArt
                        id={enSrs.emblemCollectibleId}
                        size={56}
                        className="border-2 border-[#1C1917]"
                      />
                      <div>
                        <div className="inline-flex items-center gap-1 rounded-full bg-[#0284C7] px-2.5 py-0.5 text-xs font-extrabold text-white">
                          <Brain className="h-3.5 w-3.5" />
                          {isZh ? '今日記憶循環複習' : 'DAILY MEMORY REVIEW'}
                        </div>
                        <h2 className="mt-1 font-display text-lg sm:text-xl font-extrabold text-[#1C1917] tabular-nums">
                          {isZh
                            ? `今天有 ${dueEnSrsCount} 個單字到期複習！`
                            : `${dueEnSrsCount} Words Due for Memory Review Today!`}
                        </h2>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-2xl border-2 border-[#1C1917] bg-[#0284C7] px-4 py-2 font-display text-sm font-extrabold text-white">
                      {isZh ? '開始複習 →' : 'Review →'}
                    </span>
                  </button>
                )}

                {enRematch && (
                  <button
                    type="button"
                    onClick={() => onStartEnglishRun(enRematch)}
                    className="qv-arcade-btn w-full rounded-3xl border-2 border-[#1C1917] bg-[#FFF1F2] p-4 flex items-center justify-between gap-4 text-left"
                    style={{ borderBottomColor: '#E11D48' }}
                  >
                    <div className="flex items-center gap-3.5">
                      <CollectibleArt
                        id={enRematch.emblemCollectibleId}
                        size={56}
                        className="border-2 border-[#1C1917]"
                      />
                      <div>
                        <div className="inline-flex items-center gap-1 rounded-full bg-[#E11D48] px-2.5 py-0.5 text-xs font-extrabold text-white">
                          <Flame className="h-3.5 w-3.5 fill-current" />
                          {isZh ? '1.5× 每日常錯魔王復仇戰' : '1.5× DAILY BOSS REMATCH'}
                        </div>
                        <h2 className="mt-1 font-display text-lg sm:text-xl font-extrabold text-[#1C1917] tabular-nums">
                          {isZh
                            ? `擊敗你的 ${trickyEnCount} 個容易忘單字！`
                            : `Beat Your ${trickyEnCount} Tricky Words!`}
                        </h2>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-2xl border-2 border-[#1C1917] bg-[#E11D48] px-4 py-2 font-display text-sm font-extrabold text-white">
                      {isZh ? '開戰 →' : 'Battle →'}
                    </span>
                  </button>
                )}

                {/* English Mode Switcher */}
                <div className="inline-flex flex-wrap items-center gap-1 rounded-2xl border-2 border-[#E5DFD3] bg-[#F3EFE7] p-1">
                  <button type="button" onClick={() => setQuestMode('words')} className={modeTabClass('words')}>
                    <BookOpen className="h-4 w-4 text-[#2563EB]" />
                    <span>{isZh ? `單字關卡 (${enSets.length})` : `Word Quests (${enSets.length})`}</span>
                  </button>
                  <button type="button" onClick={() => setQuestMode('stories')} className={modeTabClass('stories')}>
                    <BookText className="h-4 w-4 text-[#DB2777]" />
                    <span>{isZh ? '閱讀理解' : 'Story Quests'}</span>
                  </button>
                  <button type="button" onClick={() => setQuestMode('roots')} className={modeTabClass('roots')}>
                    <Dna className="h-4 w-4 text-[#2563EB]" />
                    <span>{isZh ? '字根探險' : 'Word Roots'}</span>
                  </button>
                  <button type="button" onClick={() => setQuestMode('grammar')} className={modeTabClass('grammar')}>
                    <Wrench className="h-4 w-4 text-[#EA580C]" />
                    <span>{isZh ? '文法修補室' : 'Grammar Lab'}</span>
                  </button>
                  <button type="button" onClick={() => setQuestMode('figurative')} className={modeTabClass('figurative')}>
                    <MessageSquareQuote className="h-4 w-4 text-[#0D9488]" />
                    <span>{isZh ? '修辭實驗室' : 'Figurative Lab'}</span>
                  </button>
                  <button type="button" onClick={() => setQuestMode('enChapters')} className={modeTabClass('enChapters')}>
                    <BookMarked className="h-4 w-4 text-[#7C3AED]" />
                    <span>{isZh ? '章節小說' : 'Chapter Books'}</span>
                  </button>
                </div>

                {effectiveQuestMode === 'words' ? (
                  <>
                    {enCustomSets.length > 0 && (
                      <div className="space-y-2.5">
                        <h2 className="font-display text-base font-extrabold text-[#0F766E]">
                          {isZh
                            ? `我的學校單字表 (${enCustomSets.length})`
                            : `My School Word Sets (${enCustomSets.length})`}
                        </h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                          {enCustomSets.map((set) => (
                            <div
                              key={set.id}
                              className="qv-surface rounded-3xl p-4 flex items-center justify-between gap-3 border-[#0D9488]"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <CollectibleArt
                                  id={set.emblemCollectibleId}
                                  size={52}
                                  className="border-2 border-[#1C1917]"
                                />
                                <div className="min-w-0">
                                  <h3 className="font-display text-base font-extrabold truncate">
                                    {set.title}
                                  </h3>
                                  <span className="text-xs font-bold text-[#0F766E] tabular-nums">
                                    {isZh ? `${set.words.length} 個單字` : `${set.words.length} words`}
                                  </span>
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => onStartEnglishRun(set)}
                                  className="qv-btn min-h-[42px] rounded-xl border-2 border-[#1C1917] bg-[#0D9488] px-3.5 py-2 text-xs font-extrabold text-white"
                                >
                                  {isZh ? '開始' : 'Play'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteCustomSet(set.id)}
                                  aria-label={`Delete ${set.title}`}
                                  className="qv-btn inline-flex h-[42px] w-[42px] items-center justify-center rounded-xl text-[#78716C] hover:text-[#E11D48]"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {enSets.map((ws) => {
                        const done = player.completedQuestSetIds.includes(ws.id);
                        const policy = getQuestRewardPolicy(player, {
                          questSetId: ws.id,
                          kind: 'static',
                          subjectId: 'english',
                          todayKey,
                          questTier: ws.tier,
                          words: ws.words.map((w) => w.word),
                        });
                        return (
                          <QuestCard
                            key={ws.id}
                            emblemCollectibleId={ws.emblemCollectibleId}
                            emblemSize={64}
                            bgHex={ws.bgHex}
                            accentHex={ws.accentHex}
                            tag={ws.shortTag}
                            done={done}
                            policy={policy}
                            doneDefaultLabel={isZh ? '已過關' : 'Cleared'}
                            rewardRange="+55–75"
                            title={ws.title}
                            titleSize="xl"
                            onClick={() => onStartEnglishRun(ws)}
                          >
                            <div className="flex flex-wrap gap-1.5">
                              {ws.words.map((w) => (
                                <span
                                  key={w.word}
                                  className="rounded-lg bg-[#F3EFE7] px-2 py-0.5 text-xs font-bold text-[#44403C]"
                                >
                                  {w.word}
                                </span>
                              ))}
                            </div>
                          </QuestCard>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <Suspense fallback={<ShelfLoadingFallback />}>
                    <HomeEnglishExtras
                      player={player}
                      activeTier={activeTier}
                      todayKey={todayKey}
                      mode={effectiveQuestMode as EnglishExtraMode}
                      onStartReadingRun={onStartReadingRun}
                      onStartEnglishRootFamily={onStartEnglishRootFamily}
                      onStartGrammarRepairSet={onStartGrammarRepairSet}
                      onStartFigurativeSet={onStartFigurativeSet}
                      onStartEnglishChapterSeries={onStartEnglishChapterSeries}
                    />
                  </Suspense>
                )}
              </div>
            )}

            {activeSubjectId === 'math' && (
              <Suspense fallback={<ShelfLoadingFallback />}>
                <HomeMathShelf
                  player={player}
                  activeTier={activeTier}
                  todayKey={todayKey}
                  mode={
                    effectiveQuestMode === 'barModels' || effectiveQuestMode === 'clockMeasure'
                      ? effectiveQuestMode
                      : 'words'
                  }
                  onSelectMode={(m) => setQuestMode(m)}
                  onStartMathRun={onStartMathRun}
                  onStartBarModelUnit={onStartBarModelUnit}
                  onStartClockMeasureUnit={onStartClockMeasureUnit}
                />
              </Suspense>
            )}

            {activeSubjectId === 'chinese' && (
              <Suspense fallback={<ShelfLoadingFallback />}>
                <HomeChineseShelf
                  player={player}
                  activeTier={activeTier}
                  todayKey={todayKey}
                  showZhuyin={showZhuyin}
                  mode={
                    effectiveQuestMode === 'radicals' ||
                    effectiveQuestMode === 'measures' ||
                    effectiveQuestMode === 'patterns' ||
                    effectiveQuestMode === 'lookAlike' ||
                    effectiveQuestMode === 'typoPunct' ||
                    effectiveQuestMode === 'zhRhetoric' ||
                    effectiveQuestMode === 'shortEssay' ||
                    effectiveQuestMode === 'stories' ||
                    effectiveQuestMode === 'chapters'
                      ? effectiveQuestMode
                      : 'words'
                  }
                  onSelectMode={(m) => setQuestMode(m)}
                  onDeleteCustomSet={onDeleteCustomSet}
                  onStartChineseRun={onStartChineseRun}
                  onStartRadicalFamily={onStartRadicalFamily}
                  onStartMeasureIdiomSet={onStartMeasureIdiomSet}
                  onStartSentencePatternSet={onStartSentencePatternSet}
                  onStartLookAlikeSet={onStartLookAlikeSet}
                  onStartTypoPunctuationSet={onStartTypoPunctuationSet}
                  onStartChineseRhetoricSet={onStartChineseRhetoricSet}
                  onStartShortEssayPrompt={onStartShortEssayPrompt}
                  onStartChapterSeries={onStartChapterSeries}
                  onStartReadingRun={onStartReadingRun}
                  onSaveHandwritingRecord={onSaveHandwritingRecord}
                />
              </Suspense>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
