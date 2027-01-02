import React, { lazy } from 'react';
import type { MixedWarmupMode } from '../core/clinicCount';
import {
  getQuestRewardPolicy,
  getTodayArcadeTokensEarned,
  getTodaySpellOffTokensEarned,
  type MixedWarmupOutcomeInput,
  type QuestRewardPolicy,
} from '../core/economy';
import type { WordOutcomeInput } from '../core/mastery';
import type { ReadingQuestSet } from '../core/readingTypes';
import type {
  CustomSpellingSetKind,
  DifficultyTier,
  FocusTrackId,
  PlayerState,
  SpeechRateMode,
  SpellingDiagnosticSessionSize,
  SpellingExamMilestonePct,
  SpellingPronouncerVoicePref,
  SpellingWordFlag,
  SubjectId,
  WeeklyGoalConfig,
  ZhuyinMode,
} from '../core/types';
import type { ChapterSeries } from '../subjects/chinese/chapterStories';
import type { LookAlikeHanziSet } from '../subjects/chinese/lookAlikeTypes';
import type { MeasureIdiomSet } from '../subjects/chinese/measureIdiomSets';
import type { RadicalFamily } from '../subjects/chinese/radicalFamilies';
import type { SentencePatternSet } from '../subjects/chinese/sentencePatternTypes';
import type {
  ChineseRhetoricSet,
  ShortEssayPrompt,
  TypoPunctuationSet,
} from '../subjects/chinese/twPracticalTypes';
import type { ChineseWordSet } from '../subjects/chinese/types';
import type { EnglishChapterSeries } from '../subjects/english/englishChapterStories';
import type { FigurativeQuestSet } from '../subjects/english/figurativeTypes';
import type { EnglishRootFamily, GrammarRepairSet } from '../subjects/english/rootsGrammarTypes';
import type { SpellingBeeLevel } from '../subjects/english/spellingOrigins';
import {
  getTodaySpellingDiagnosticTokensEarned,
  isDynamicSpellingDrillSetId,
  SPELLING_DIAGNOSTIC_DAILY_TOKEN_CAP,
  type SpellingDiagnosticMode,
  type SpellingDiagnosticRewardResult,
} from '../subjects/english/spellingStateHelpers';
import type { SpellingItem, SpellingSet } from '../subjects/english/spellingTypes';
import type { WordSet } from '../subjects/english/types';
import type { ExploreDomain } from '../subjects/explore/exploreTypes';
import type { LogicModuleId } from '../subjects/logic/logicTypes';
import type { BarModelUnitMeta } from '../subjects/math/barModelEngine';
import type { ClockMeasureUnitMeta } from '../subjects/math/clockMeasureEngine';
import type { MathQuestSet } from '../subjects/math/types';
import type { BarModelCompletionPayload } from './views/BarModelQuestView';
import type { BlitzCompletionPayload } from './views/BlitzView';
import type { BossBattleCompletionPayload } from './views/BossBattleView';
import type { CafeCompletionPayload } from './views/CafeGameView';
import type { ChapterEpisodeCompletionPayload } from './views/ChapterSeriesView';
import type { ChineseListeningCompletionPayload } from './views/ChineseListeningView';
import type { ChineseRhetoricCompletionPayload } from './views/ChineseRhetoricView';
import type { ChineseCompletionPayload } from './views/ChineseRunView';
import type { ShortEssayCompletionPayload } from './views/ChineseShortEssayView';
import type { TypoPunctuationCompletionPayload } from './views/ChineseTypoPunctuationView';
import type { ClockMeasureCompletionPayload } from './views/ClockMeasureQuestView';
import type { EnglishChapterEpisodeCompletionPayload } from './views/EnglishChapterSeriesView';
import type { EnglishRootCompletionPayload } from './views/EnglishRootQuestView';
import type { ExploreUnitCompletionPayload } from './views/ExploreLabView';
import type { FactFluencyCompletionPayload } from './views/FactFluencyView';
import type { FigurativeCompletionPayload } from './views/FigurativeLabView';
import type { FishingCompletionPayload } from './views/FishingGameView';
import type { GrammarRepairCompletionPayload } from './views/GrammarRepairView';
import type { LookAlikeCompletionPayload } from './views/LookAlikeHanziView';
import type { MathCompletionPayload } from './views/MathRunView';
import type { MeasureIdiomCompletionPayload } from './views/MeasureIdiomQuestView';
import type { RadicalCompletionPayload } from './views/RadicalQuestView';
import type { ReadingCompletionPayload } from './views/ReadingRunView';
import type { RunCompletionPayload } from './views/RunView';
import type { SentencePatternCompletionPayload } from './views/SentencePatternView';
import type {
  SpellingBeeCompletionPayload,
  SpellingBeeCompletionResult,
  SpellingBeeMode,
} from './views/SpellingBeeView';
import type { SpellingDiagnosticCompleteInput } from './views/SpellingDiagnosticView';
import type {
  SpellingPronouncerCompletePayload,
  SpellingPronouncerCompleteResult,
} from './views/SpellingPronouncerView';
import type { SpellOffCompletionPayload, SpellOffCompletionResult } from './views/SpellOffView';
import type { TowerDefenseCompletionPayload } from './views/TowerDefenseView';

// Lazy-loaded session views preserve Vite chunk boundaries (auto-inlined for npm run build:single)
const BarModelQuestView = lazy(() =>
  import('./views/BarModelQuestView').then((m) => ({ default: m.BarModelQuestView })),
);
const ClockMeasureQuestView = lazy(() =>
  import('./views/ClockMeasureQuestView').then((m) => ({ default: m.ClockMeasureQuestView })),
);
const BlitzView = lazy(() =>
  import('./views/BlitzView').then((m) => ({ default: m.BlitzView })),
);
const BossBattleView = lazy(() =>
  import('./views/BossBattleView').then((m) => ({ default: m.BossBattleView })),
);
const CafeGameView = lazy(() =>
  import('./views/CafeGameView').then((m) => ({ default: m.CafeGameView })),
);
const ChapterSeriesView = lazy(() =>
  import('./views/ChapterSeriesView').then((m) => ({ default: m.ChapterSeriesView })),
);
const ChineseListeningView = lazy(() =>
  import('./views/ChineseListeningView').then((m) => ({ default: m.ChineseListeningView })),
);
const ChinesePlacementView = lazy(() =>
  import('./views/ChinesePlacementView').then((m) => ({ default: m.ChinesePlacementView })),
);
const ChineseRhetoricView = lazy(() =>
  import('./views/ChineseRhetoricView').then((m) => ({ default: m.ChineseRhetoricView })),
);
const ChineseRunView = lazy(() =>
  import('./views/ChineseRunView').then((m) => ({ default: m.ChineseRunView })),
);
const ChineseShortEssayView = lazy(() =>
  import('./views/ChineseShortEssayView').then((m) => ({ default: m.ChineseShortEssayView })),
);
const ChineseTypoPunctuationView = lazy(() =>
  import('./views/ChineseTypoPunctuationView').then((m) => ({
    default: m.ChineseTypoPunctuationView,
  })),
);
const EnglishChapterSeriesView = lazy(() =>
  import('./views/EnglishChapterSeriesView').then((m) => ({
    default: m.EnglishChapterSeriesView,
  })),
);
const EnglishRootQuestView = lazy(() =>
  import('./views/EnglishRootQuestView').then((m) => ({ default: m.EnglishRootQuestView })),
);
const ExploreLabView = lazy(() =>
  import('./views/ExploreLabView').then((m) => ({ default: m.ExploreLabView })),
);
const FactFluencyView = lazy(() =>
  import('./views/FactFluencyView').then((m) => ({ default: m.FactFluencyView })),
);
const FigurativeLabView = lazy(() =>
  import('./views/FigurativeLabView').then((m) => ({ default: m.FigurativeLabView })),
);
const FishingGameView = lazy(() =>
  import('./views/FishingGameView').then((m) => ({ default: m.FishingGameView })),
);
const GrammarRepairView = lazy(() =>
  import('./views/GrammarRepairView').then((m) => ({ default: m.GrammarRepairView })),
);
const LogicLabView = lazy(() =>
  import('./views/LogicLabView').then((m) => ({ default: m.LogicLabView })),
);
const LookAlikeHanziView = lazy(() =>
  import('./views/LookAlikeHanziView').then((m) => ({ default: m.LookAlikeHanziView })),
);
const MathPlacementView = lazy(() =>
  import('./views/MathPlacementView').then((m) => ({ default: m.MathPlacementView })),
);
const MathRunView = lazy(() =>
  import('./views/MathRunView').then((m) => ({ default: m.MathRunView })),
);
const MeasureIdiomQuestView = lazy(() =>
  import('./views/MeasureIdiomQuestView').then((m) => ({ default: m.MeasureIdiomQuestView })),
);
const MixedWarmupView = lazy(() =>
  import('./views/MixedWarmupView').then((m) => ({ default: m.MixedWarmupView })),
);
const ParentView = lazy(() =>
  import('./views/ParentView').then((m) => ({ default: m.ParentView })),
);
const PlacementView = lazy(() =>
  import('./views/PlacementView').then((m) => ({ default: m.PlacementView })),
);
const RadicalQuestView = lazy(() =>
  import('./views/RadicalQuestView').then((m) => ({ default: m.RadicalQuestView })),
);
const ReadingRunView = lazy(() =>
  import('./views/ReadingRunView').then((m) => ({ default: m.ReadingRunView })),
);
const RunView = lazy(() =>
  import('./views/RunView').then((m) => ({ default: m.RunView })),
);
const SentencePatternView = lazy(() =>
  import('./views/SentencePatternView').then((m) => ({ default: m.SentencePatternView })),
);
const SpellingBeeView = lazy(() =>
  import('./views/SpellingBeeView').then((m) => ({ default: m.SpellingBeeView })),
);
const SpellingDiagnosticView = lazy(() =>
  import('./views/SpellingDiagnosticView').then((m) => ({ default: m.SpellingDiagnosticView })),
);
const SpellingHubView = lazy(() =>
  import('./views/SpellingHubView').then((m) => ({ default: m.SpellingHubView })),
);
const SpellingPronouncerView = lazy(() =>
  import('./views/SpellingPronouncerView').then((m) => ({ default: m.SpellingPronouncerView })),
);
const SpellingStudyListView = lazy(() =>
  import('./views/SpellingStudyListView').then((m) => ({ default: m.SpellingStudyListView })),
);
const SpellOffView = lazy(() =>
  import('./views/SpellOffView').then((m) => ({ default: m.SpellOffView })),
);
const TowerDefenseView = lazy(() =>
  import('./views/TowerDefenseView').then((m) => ({ default: m.TowerDefenseView })),
);
const WeeklyExamView = lazy(() =>
  import('./views/WeeklyExamView').then((m) => ({ default: m.WeeklyExamView })),
);

/** Single discriminated union guarantees mutually exclusive active sessions (zero stuck-mode bugs). */
export type ActiveSession =
  | { kind: 'parent' }
  | { kind: 'weekly-exam'; initialMode?: 'lobby' | 'review' | 'official'; weekKey?: string }
  | { kind: 'reading'; set: ReadingQuestSet }
  | { kind: 'zh-chapter'; series: ChapterSeries }
  | { kind: 'logic-lab'; initialModuleId?: LogicModuleId; returnTo?: 'home' | 'parent' }
  | { kind: 'explore-lab'; initialDomain?: ExploreDomain; initialUnitId?: string }
  | {
      kind: 'mixed-warmup';
      mode: MixedWarmupMode;
      initialSubjectFilter?: import('../core/mixedWarmupEngine').MistakeClinicSubjectFilter;
      initialTodayOnly?: boolean;
      initialPrioritizeKey?: string;
      returnTo?: 'home' | 'parent';
    }
  | { kind: 'tower'; subjectId: SubjectId }
  | { kind: 'boss'; subjectId: SubjectId }
  | { kind: 'fishing'; subjectId: SubjectId }
  | { kind: 'cafe'; subjectId: SubjectId }
  | { kind: 'blitz'; subjectId: SubjectId }
  | { kind: 'placement'; subjectId: SubjectId }
  | { kind: 'english-run'; set: WordSet }
  | { kind: 'math-run'; set: MathQuestSet }
  | { kind: 'chinese-run'; set: ChineseWordSet }
  | { kind: 'radical'; family: RadicalFamily }
  | { kind: 'measure'; set: MeasureIdiomSet }
  | { kind: 'english-root'; family: EnglishRootFamily }
  | { kind: 'grammar'; set: GrammarRepairSet }
  | { kind: 'spelling-hub' }
  | {
      kind: 'spelling';
      set: SpellingSet;
      initialMode?: SpellingBeeMode;
      initialStudyWarmup?: boolean;
      returnTo?: 'home' | 'spelling-hub' | 'spelling-study-list';
      runInstance?: number;
    }
  | { kind: 'spelling-study-list'; returnTo?: 'home' | 'spelling-hub' }
  | {
      kind: 'spelling-diagnostic';
      initialLevel?: SpellingBeeLevel;
      initialMode?: SpellingDiagnosticMode;
      initialRetestScope?: 'today' | 'all';
      initialRetestWords?: string[];
      initialInputMode?: 'tiles' | 'keyboard';
      initialVoiceMode?: import('./views/SpellingDiagnosticView').SpellingVoiceMode;
      initialStrictMockRetest?: boolean;
      targetQuestSetId?: string;
      returnTo?: 'home' | 'spelling-hub' | 'spelling-study-list' | 'parent' | 'mistake-clinic';
      runInstance?: number;
    }
  | {
      kind: 'spelling-pronouncer';
      initialQueueMode?: import('../subjects/english/spellingExamEngine').SpellingPronouncerQueueMode;
      returnTo?: 'home' | 'spelling-hub' | 'parent';
    }
  | { kind: 'spell-off'; returnTo?: 'home' | 'spelling-hub' }
  | { kind: 'en-chapter'; series: EnglishChapterSeries }
  | {
      kind: 'math-fluency';
      initialWeakOnly?: boolean;
      returnTo?: 'home' | 'parent' | 'mistake-clinic';
    }
  | { kind: 'bar-model'; unit: BarModelUnitMeta; returnTo?: 'home' | 'parent' }
  | { kind: 'clock-measure'; unit: ClockMeasureUnitMeta }
  | { kind: 'sentence-pattern'; set: SentencePatternSet }
  | { kind: 'look-alike'; set: LookAlikeHanziSet }
  | { kind: 'typo-punctuation'; set: TypoPunctuationSet }
  | { kind: 'chinese-rhetoric'; set: ChineseRhetoricSet }
  | { kind: 'short-essay'; prompt: ShortEssayPrompt }
  | { kind: 'figurative'; set: FigurativeQuestSet }
  | {
      kind: 'zh-listening';
      initialMode?: 'vocab' | 'phonetics' | 'mistake-retest';
      initialRetestScope?: 'today' | 'all';
      returnTo?: 'home' | 'parent' | 'mistake-clinic';
    };

export function getSessionKey(session: ActiveSession): string {
  switch (session.kind) {
    case 'parent':
    case 'spell-off':
    case 'spelling-hub':
    case 'spelling-study-list':
      return session.kind;
    case 'math-fluency':
      return `${session.kind}:${session.initialWeakOnly ? 'weak' : 'hub'}:${session.returnTo ?? 'home'}`;
    case 'zh-listening':
      return `${session.kind}:${session.initialMode ?? 'vocab'}:${session.initialRetestScope ?? 'all'}:${session.returnTo ?? 'home'}`;
    case 'spelling-pronouncer':
      return `${session.kind}:${session.returnTo ?? 'home'}:${session.initialQueueMode ?? 'smart-priority'}`;
    case 'weekly-exam':
      return `${session.kind}:${session.weekKey ?? 'current'}:${session.initialMode ?? 'lobby'}`;
    case 'logic-lab':
      return `${session.kind}:${session.initialModuleId ?? 'hub'}:${session.returnTo ?? 'home'}`;
    case 'spelling-diagnostic':
      return `${session.kind}:${session.initialLevel ?? 'one-bee'}:${session.initialMode ?? 'sweep'}:${session.initialRetestScope ?? ''}:${session.targetQuestSetId ?? ''}:${session.runInstance ?? 0}`;
    case 'explore-lab':
      return `${session.kind}:${session.initialDomain ?? 'science'}:${session.initialUnitId ?? 'lobby'}`;
    case 'mixed-warmup':
      return `${session.kind}:${session.mode}:${session.initialSubjectFilter ?? 'all'}:${session.initialTodayOnly ? '1' : '0'}:${session.initialPrioritizeKey ?? ''}:${session.returnTo ?? 'home'}`;
    case 'tower':
    case 'boss':
    case 'fishing':
    case 'cafe':
    case 'blitz':
    case 'placement':
      return `${session.kind}:${session.subjectId}`;
    case 'spelling':
      return `${session.kind}:${session.set.id}:${session.runInstance ?? 0}`;
    case 'reading':
    case 'english-run':
    case 'math-run':
    case 'chinese-run':
    case 'measure':
    case 'grammar':
    case 'sentence-pattern':
    case 'look-alike':
    case 'typo-punctuation':
    case 'chinese-rhetoric':
    case 'figurative':
      return `${session.kind}:${session.set.id}`;
    case 'short-essay':
      return `${session.kind}:${session.prompt.id}`;
    case 'zh-chapter':
    case 'en-chapter':
      return `${session.kind}:${session.series.id}`;
    case 'radical':
    case 'english-root':
      return `${session.kind}:${session.family.id}`;
    case 'bar-model':
      return `${session.kind}:${session.unit.id}:${session.returnTo ?? 'home'}`;
    case 'clock-measure':
      return `${session.kind}:${session.unit.id}`;
  }
}

export interface SessionRouterHandlers {
  clearActiveSession: () => void;
  setSession: (next: ActiveSession | null) => void;
  goToMarket: () => void;
  setImporterSubject: (subj: 'english' | 'chinese' | null) => void;
  onOpenCustomSpellingImporter: (initialKind?: CustomSpellingSetKind) => void;
  onOpenSpellingExamSetup: () => void;
  onOpenSpellingPrintPrep: () => void;
  onClaimSpellingExamMilestone: (milestone: SpellingExamMilestonePct) => void;
  onChangeSpellingPronouncerVoicePref: (pref: SpellingPronouncerVoicePref) => void;
  onCompleteSpellingPronouncer: (
    payload: SpellingPronouncerCompletePayload,
  ) => SpellingPronouncerCompleteResult;
  setLabRunActive: (active: boolean) => void;
  onToggleZhuyin: () => void;
  onChangeZhuyinMode?: (mode: ZhuyinMode) => void;
  onDeleteCustomSet: (id: string) => void;
  onDeleteCustomSpellingSet: (setId: string) => void;
  onSetParentPin: (pin: string | undefined, recoveryPhrase?: string) => void;
  onUpdateWeeklyGoal: (goal: WeeklyGoalConfig) => void;
  onUpdateWeeklyFocusTracks: (tracks: FocusTrackId[]) => void;
  onRedeemWeeklyReward: (weekKey: string) => void;
  onSetBaselineTier?: (subjectId: SubjectId, tier: DifficultyTier) => void;
  onSaveWeeklySchedule?: (schedule: import('../core/types').WeeklySchedule) => void;
  onDeleteWeeklySchedule?: (weekKey: string) => void;
  onSetScheduleRolloverPolicy?: (policy: import('../core/types').ScheduleRolloverPolicy) => void;
  onToggleDeferScheduleItemToWeekend?: (weekKey: string, itemId: string) => void;
  onUpsertExternalCourse?: (track: import('../core/types').ExternalCourseTrack) => void;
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
    cards: import('../core/types').ExternalCustomFlashcard[],
  ) => void;
  onRenameExternalLesson?: (courseId: string, lessonId: string, newTitle: string) => void;
  onSetReturnTaiwanTargetDate?: (dateKey: string | undefined) => void;
  onUpdateReturnTaiwanBlueprint?: (
    patch: Partial<import('../core/types').ReturnTaiwanBlueprintConfig>,
  ) => void;
  onApplyRecommendedPaces?: () => void;
  onReviewExternalLesson?: (
    courseId: string,
    lessonId: string,
    decision: 'verified-mastered' | 'needs-review',
    note?: string,
  ) => void;
  onUpdateWeeklyReportEmailConfig?: (
    config: import('../core/types').WeeklyReportEmailConfig | undefined,
  ) => void;
  onUpdateWeeklyExamConfig?: (patch: Partial<import('../core/exam/examTypes').WeeklyExamConfig>) => void;
  onImportCustomExamQuestions?: (
    questions: import('../core/exam/examTypes').CustomExamQuestion[],
  ) => { addedCount: number };
  onDeleteCustomExamQuestion?: (questionId: string) => void;
  onSettleWeeklyOfficialExam?: (input: {
    weekKey: string;
    seed: number;
    config: import('../core/exam/examTypes').WeeklyExamConfig;
    outcomes: import('../core/exam/weeklyExamLedger').ExamAnswerOutcome[];
    elapsedSec: number;
    timedOut: boolean;
  }) => import('../core/exam/weeklyExamLedger').SettleOfficialExamResult;
  onSettlePreExamReview?: (input: {
    weekKey: string;
    seed: number;
    config: import('../core/exam/examTypes').WeeklyExamConfig;
    outcomes: { question: import('../core/exam/examTypes').ExamQuestion; firstTryCorrect: boolean }[];
    elapsedSec: number;
  }) => { healedCount: number; accuracyPct: number };
  onGradeExamOralChecks?: (
    weekKey: string,
    attemptId: string,
    grades: Record<string, import('../core/exam/examTypes').OralGradeValue>,
  ) => {
    updatedScorePct?: number;
    correctCount?: number;
    totalCount?: number;
    passed?: boolean;
    crown?: boolean;
    subjectBreakdown?: Partial<
      Record<
        import('../core/exam/examTypes').ExamSubjectTag,
        import('../core/exam/examTypes').WeeklyExamSubjectScore
      >
    >;
    tokensAwarded: number;
    starDustAwarded: number;
  };
  onRecordBackup: () => void;
  onImportState: (nextState: PlayerState) => void;
  onChangeSpeechRateMode: (mode: SpeechRateMode) => void;
  onToggleRunGuided?: (runId: string) => void;
  onRemoveSoloCheck?: (questSetId: string) => void;
  onLaunchQuestById?: (questSetId: string) => void;
  onSaveHandwritingRecord?: (record: import('../core/types').HandwritingRecord) => void;
  onDeleteHandwritingRecord?: (recordId: string, memoId?: string) => void;
  onCompleteReadingRun: (payload: ReadingCompletionPayload) => void;
  onCompleteChapterEpisode: (payload: ChapterEpisodeCompletionPayload) => void;
  onClaimChapterSeriesChest: (series: ChapterSeries) => boolean;
  onCompleteLogicModule: (
    moduleId: LogicModuleId,
    correctCount: number,
    totalQuestions: number,
    meta?: import('../core/playerActions').LogicCompletionMeta,
  ) => { tokensAwarded: number; remainingDailyCap: number };
  onCompleteExploreUnit: (payload: ExploreUnitCompletionPayload) => {
    tokensAwarded: number;
    isFirstClear: boolean;
    remainingDailyReplayCap: number;
  };
  onCompleteMixedWarmup: (
    mode: MixedWarmupMode,
    outcomes: MixedWarmupOutcomeInput[],
  ) => {
    tokensAwarded: number;
    healedCount: number;
    alreadyClaimedToday: boolean;
    passed: boolean;
  };
  onSavePartialClinicOutcomes?: (outcomes: MixedWarmupOutcomeInput[]) => void;
  onStartMistakeClinic: (opts: {
    subjectFilter?: import('../core/mixedWarmupEngine').MistakeClinicSubjectFilter;
    todayOnly?: boolean;
    prioritizeKey?: string;
    returnTo?: 'home' | 'parent';
  }) => void;
  onStartMathFluencyWeak: (returnTo?: 'home' | 'parent' | 'mistake-clinic') => void;
  onStartChineseListeningRetest: (opts: {
    scope: 'today' | 'all';
    returnTo?: 'home' | 'parent' | 'mistake-clinic';
  }) => void;
  onLaunchBarModelFromParent: (unitId: string) => void;
  onLaunchLogicFromParent: (moduleId: LogicModuleId) => void;
  onCompleteTowerDefense: (
    payload: TowerDefenseCompletionPayload,
  ) => { tokensAwarded: number; remainingDailyCap: number };
  onCompleteBossBattle: (
    payload: BossBattleCompletionPayload,
  ) => { tokensAwarded: number; remainingDailyCap: number };
  onCompleteFishing: (
    payload: FishingCompletionPayload,
  ) => { tokensAwarded: number; remainingDailyCap: number };
  onCompleteCafe: (
    payload: CafeCompletionPayload,
  ) => { tokensAwarded: number; remainingDailyCap: number };
  onCompleteBlitz: (
    payload: BlitzCompletionPayload,
  ) => { tokensAwarded: number; remainingDailyCap: number };
  onCompletePlacement: (subjectId: SubjectId, recommendedTier: DifficultyTier) => void;
  onRecordPartialMastery: (
    subjectId: SubjectId,
    outcomes: Omit<WordOutcomeInput, 'subjectId'>[],
  ) => void;
  onCompleteEnglishRun: (payload: RunCompletionPayload) => void;
  onCompleteMathRun: (payload: MathCompletionPayload) => void;
  onCompleteChineseRun: (payload: ChineseCompletionPayload) => void;
  onCompleteRadical: (payload: RadicalCompletionPayload) => void;
  onCompleteMeasureIdiom: (payload: MeasureIdiomCompletionPayload) => void;
  onCompleteEnglishRoot: (payload: EnglishRootCompletionPayload) => void;
  onCompleteGrammarRepair: (payload: GrammarRepairCompletionPayload) => void;
  onSetSpellingWordFlag: (word: string, flag: SpellingWordFlag | null) => void;
  onSetSpellingPreferredSessionSize: (size: SpellingDiagnosticSessionSize) => void;
  onCompleteSpellingDiagnostic: (
    input: SpellingDiagnosticCompleteInput,
  ) => SpellingDiagnosticRewardResult;
  onStartWeakDrillFromDiagnostic: (missedItems: SpellingItem[], level: SpellingBeeLevel) => void;
  onStartSpellingFocusReview: (
    level: SpellingBeeLevel | 'all',
    returnTo: 'spelling-hub' | 'spelling-study-list',
  ) => void;
  onStartSpellingMistakeRetest: (opts: {
    scope: 'today' | 'all';
    returnTo: 'home' | 'spelling-hub' | 'spelling-study-list' | 'parent' | 'mistake-clinic';
    explicitWords?: string[];
  }) => void;
  onStartSpellingSpotCheck: (
    level: SpellingBeeLevel | 'all',
    returnTo: 'spelling-hub' | 'spelling-study-list',
  ) => void;
  onCompleteSpelling: (payload: SpellingBeeCompletionPayload) => SpellingBeeCompletionResult;
  onCompleteSpellOff: (payload: SpellOffCompletionPayload) => SpellOffCompletionResult;
  onCompleteEnglishChapterEpisode: (payload: EnglishChapterEpisodeCompletionPayload) => void;
  onClaimEnglishChapterChest: (series: EnglishChapterSeries) => boolean;
  onCompleteMathFluency: (
    payload: FactFluencyCompletionPayload,
  ) => { tokensAwarded: number; remainingDailyCap: number };
  onCompleteBarModel: (payload: BarModelCompletionPayload) => void;
  onCompleteClockMeasure: (payload: ClockMeasureCompletionPayload) => void;
  onCompleteSentencePattern: (payload: SentencePatternCompletionPayload) => void;
  onCompleteLookAlike: (payload: LookAlikeCompletionPayload) => void;
  onCompleteTypoPunctuation: (payload: TypoPunctuationCompletionPayload) => void;
  onCompleteChineseRhetoric: (payload: ChineseRhetoricCompletionPayload) => void;
  onCompleteShortEssay: (payload: ShortEssayCompletionPayload) => void;
  onCompleteFigurative: (payload: FigurativeCompletionPayload) => void;
  onCompleteChineseListening: (payload: ChineseListeningCompletionPayload) => void;
}

export interface SessionRouterProps {
  active: ActiveSession;
  player: PlayerState;
  activeSubjectId: SubjectId;
  todayKey: string;
  showZhuyin: boolean;
  blitzDailyEarned: number;
  mathFluencyDailyEarned: number;
  getSubjectTier: (subj: SubjectId) => DifficultyTier;
  getSubjectPlacementCompleted: (subj: SubjectId) => boolean;
  cloudSync?: import('./hooks/useCloudSync').CloudSyncController;
  handlers: SessionRouterHandlers;
}

export const SessionRouter: React.FC<SessionRouterProps> = ({
  active,
  player,
  activeSubjectId,
  todayKey,
  showZhuyin,
  blitzDailyEarned,
  mathFluencyDailyEarned,
  getSubjectTier,
  getSubjectPlacementCompleted,
  cloudSync,
  handlers,
}) => {
  const key = getSessionKey(active);
  const isAvatarShiny = Boolean(player.shinyVault?.[player.equippedCollectibleId]);

  switch (active.kind) {
    case 'parent':
      return (
        <ParentView
          key={key}
          player={player}
          cloudSync={cloudSync}
          onExit={handlers.clearActiveSession}
          onStartEnglishRun={(set) => handlers.setSession({ kind: 'english-run', set })}
          onStartChineseRun={(set) => handlers.setSession({ kind: 'chinese-run', set })}
          onStartSpellingSet={(set, initialMode) =>
            handlers.setSession({ kind: 'spelling', set, initialMode })
          }
          onOpenCustomImporter={(subj) => handlers.setImporterSubject(subj)}
          onDeleteCustomSet={handlers.onDeleteCustomSet}
          onOpenCustomSpellingImporter={handlers.onOpenCustomSpellingImporter}
          onDeleteCustomSpellingSet={handlers.onDeleteCustomSpellingSet}
          onOpenSpellingExamSetup={handlers.onOpenSpellingExamSetup}
          onOpenSpellingPronouncer={() =>
            handlers.setSession({ kind: 'spelling-pronouncer', returnTo: 'parent' })
          }
          onStartSpellingMistakeRetest={(scope) =>
            handlers.onStartSpellingMistakeRetest({ scope, returnTo: 'parent' })
          }
          onOpenSpellingPronouncerWeak={() =>
            handlers.setSession({
              kind: 'spelling-pronouncer',
              initialQueueMode: 'weak-and-trouble',
              returnTo: 'parent',
            })
          }
          onStartMistakeClinic={(opts) =>
            handlers.onStartMistakeClinic({ ...opts, returnTo: 'parent' })
          }
          onStartMathFluencyWeak={() => handlers.onStartMathFluencyWeak('parent')}
          onStartChineseListeningRetest={(scope) =>
            handlers.onStartChineseListeningRetest({ scope, returnTo: 'parent' })
          }
          onLaunchBarModelUnit={handlers.onLaunchBarModelFromParent}
          onLaunchLogicModule={handlers.onLaunchLogicFromParent}
          onOpenSpellingPrintPrep={handlers.onOpenSpellingPrintPrep}
          onSetParentPin={handlers.onSetParentPin}
          onUpdateWeeklyGoal={handlers.onUpdateWeeklyGoal}
          onUpdateWeeklyFocusTracks={handlers.onUpdateWeeklyFocusTracks}
          onRedeemWeeklyReward={handlers.onRedeemWeeklyReward}
          onSetBaselineTier={handlers.onSetBaselineTier}
          onSaveWeeklySchedule={handlers.onSaveWeeklySchedule}
          onDeleteWeeklySchedule={handlers.onDeleteWeeklySchedule}
          onSetScheduleRolloverPolicy={handlers.onSetScheduleRolloverPolicy}
          onToggleDeferScheduleItemToWeekend={handlers.onToggleDeferScheduleItemToWeekend}
          onUpsertExternalCourse={handlers.onUpsertExternalCourse}
          onDeleteExternalCourse={handlers.onDeleteExternalCourse}
          onUpdateExternalCoursePace={handlers.onUpdateExternalCoursePace}
          onToggleSkipExternalLesson={handlers.onToggleSkipExternalLesson}
          onTogglePriorCompletedExternalLesson={handlers.onTogglePriorCompletedExternalLesson}
          onMarkExternalLessonsPriorCompletedUpTo={handlers.onMarkExternalLessonsPriorCompletedUpTo}
          onSetCourseAllPriorCompleted={handlers.onSetCourseAllPriorCompleted}
          onRemoveExternalLesson={handlers.onRemoveExternalLesson}
          onUpdateExternalLessonFlashcards={handlers.onUpdateExternalLessonFlashcards}
          onRenameExternalLesson={handlers.onRenameExternalLesson}
          onSetReturnTaiwanTargetDate={handlers.onSetReturnTaiwanTargetDate}
          onUpdateReturnTaiwanBlueprint={handlers.onUpdateReturnTaiwanBlueprint}
          onApplyRecommendedPaces={handlers.onApplyRecommendedPaces}
          onReviewExternalLesson={handlers.onReviewExternalLesson}
          onUpdateWeeklyReportEmailConfig={handlers.onUpdateWeeklyReportEmailConfig}
          onUpdateWeeklyExamConfig={handlers.onUpdateWeeklyExamConfig}
          onImportCustomExamQuestions={handlers.onImportCustomExamQuestions}
          onDeleteCustomExamQuestion={handlers.onDeleteCustomExamQuestion}
          onOpenWeeklyExam={(initialMode) =>
            handlers.setSession({ kind: 'weekly-exam', initialMode: initialMode ?? 'lobby' })
          }
          onLaunchPlacement={(subj) => handlers.setSession({ kind: 'placement', subjectId: subj })}
          onRecordBackup={handlers.onRecordBackup}
          onImportState={handlers.onImportState}
          onChangeSpeechRateMode={handlers.onChangeSpeechRateMode}
          onToggleRunGuided={handlers.onToggleRunGuided}
          onRemoveSoloCheck={handlers.onRemoveSoloCheck}
          onLaunchQuestById={handlers.onLaunchQuestById}
          onDeleteHandwritingRecord={handlers.onDeleteHandwritingRecord}
        />
      );
    case 'weekly-exam':
      return (
        <WeeklyExamView
          key={key}
          player={player}
          initialMode={active.initialMode}
          weekKey={active.weekKey}
          showZhuyin={showZhuyin}
          onToggleZhuyin={handlers.onToggleZhuyin}
          onSettleOfficialExam={(input) => {
            if (!handlers.onSettleWeeklyOfficialExam) {
              throw new Error('Weekly exam settlement handler is not configured.');
            }
            return handlers.onSettleWeeklyOfficialExam(input);
          }}
          onSettleReviewPaper={(input) =>
            handlers.onSettlePreExamReview?.(input) ?? { healedCount: 0, accuracyPct: 0 }
          }
          onGradeOralChecks={(weekKey, attemptId, grades) =>
            handlers.onGradeExamOralChecks?.(weekKey, attemptId, grades) ?? {
              tokensAwarded: 0,
              starDustAwarded: 0,
            }
          }
          onImportCustomQuestions={(qs) =>
            handlers.onImportCustomExamQuestions?.(qs) ?? { addedCount: 0 }
          }
          onDeleteCustomQuestion={(id) => handlers.onDeleteCustomExamQuestion?.(id)}
          onExamActiveChange={handlers.setLabRunActive}
          onExit={handlers.clearActiveSession}
          onGoToMarket={handlers.goToMarket}
        />
      );
    case 'reading':
      return (
        <ReadingRunView
          key={key}
          questSet={active.set}
          equippedCollectibleId={player.equippedCollectibleId}
          showZhuyin={showZhuyin}
          zhuyinMode={player.zhuyinMode}
          rewardPolicy={getQuestRewardPolicy(player, {
            questSetId: active.set.id,
            kind: 'static',
            subjectId: active.set.subjectId,
            todayKey,
            questTier: active.set.tier,
          })}
          onToggleZhuyin={handlers.onToggleZhuyin}
          onChangeZhuyinMode={handlers.onChangeZhuyinMode}
          onExit={handlers.clearActiveSession}
          onCompleteReading={handlers.onCompleteReadingRun}
          onGoToMarket={handlers.goToMarket}
        />
      );
    case 'zh-chapter':
      return (
        <ChapterSeriesView
          key={key}
          series={active.series}
          completedEpisodeIds={player.completedChapterEpisodeIds ?? []}
          claimedSeriesIds={player.claimedChapterSeriesIds ?? []}
          showZhuyin={showZhuyin}
          zhuyinMode={player.zhuyinMode}
          getEpisodeRewardPolicy={(episodeId) =>
            getQuestRewardPolicy(player, {
              questSetId: episodeId,
              scheduleQuestSetId: active.series.id,
              kind: 'static',
              subjectId: 'chinese',
              todayKey,
              questTier: active.series.tier,
              completedIds: player.completedChapterEpisodeIds ?? [],
            })
          }
          onToggleZhuyin={handlers.onToggleZhuyin}
          onChangeZhuyinMode={handlers.onChangeZhuyinMode}
          onCompleteEpisode={handlers.onCompleteChapterEpisode}
          onClaimSeriesChest={handlers.onClaimChapterSeriesChest}
          onExit={handlers.clearActiveSession}
          onGoToMarket={handlers.goToMarket}
        />
      );
    case 'logic-lab': {
      const handleExitLogic =
        active.returnTo === 'parent'
          ? () => handlers.setSession({ kind: 'parent' })
          : handlers.clearActiveSession;
      return (
        <LogicLabView
          key={key}
          player={player}
          initialLang={activeSubjectId === 'chinese' ? 'zh' : undefined}
          initialModuleId={active.initialModuleId}
          returnLabel={active.returnTo === 'parent' ? '返回家長室' : undefined}
          onCompleteModule={handlers.onCompleteLogicModule}
          onExit={handleExitLogic}
          onGoToMarket={handlers.goToMarket}
          onActiveRunChange={handlers.setLabRunActive}
        />
      );
    }
    case 'explore-lab':
      return (
        <ExploreLabView
          key={key}
          player={player}
          todayKey={todayKey}
          showZhuyin={showZhuyin}
          initialTier={getSubjectTier('chinese')}
          initialDomain={active.initialDomain ?? 'science'}
          initialUnitId={active.initialUnitId}
          onToggleZhuyin={handlers.onToggleZhuyin}
          onCompleteUnit={handlers.onCompleteExploreUnit}
          onExit={handlers.clearActiveSession}
          onGoToMarket={handlers.goToMarket}
          onActiveRunChange={handlers.setLabRunActive}
        />
      );
    case 'mixed-warmup': {
      const handleExitWarmup =
        active.returnTo === 'parent'
          ? () => handlers.setSession({ kind: 'parent' })
          : handlers.clearActiveSession;
      return (
        <MixedWarmupView
          key={key}
          mode={active.mode}
          player={player}
          showZhuyin={showZhuyin}
          onToggleZhuyin={handlers.onToggleZhuyin}
          onComplete={handlers.onCompleteMixedWarmup}
          onSavePartialClinicOutcomes={handlers.onSavePartialClinicOutcomes}
          onSwitchMode={(nextMode) =>
            handlers.setSession({
              kind: 'mixed-warmup',
              mode: nextMode,
              returnTo: active.returnTo,
            })
          }
          onStartSpellingMistakeRetest={(scope) =>
            handlers.onStartSpellingMistakeRetest({ scope, returnTo: 'mistake-clinic' })
          }
          onStartMathFluencyWeak={() => handlers.onStartMathFluencyWeak('mistake-clinic')}
          onStartChineseListeningRetest={(scope) =>
            handlers.onStartChineseListeningRetest({ scope, returnTo: 'mistake-clinic' })
          }
          initialSubjectFilter={active.initialSubjectFilter}
          initialTodayOnly={active.initialTodayOnly}
          initialPrioritizeKey={active.initialPrioritizeKey}
          returnLabel={active.returnTo === 'parent' ? '返回家長室' : undefined}
          onExit={handleExitWarmup}
          onGoToMarket={handlers.goToMarket}
        />
      );
    }
    case 'tower':
      return (
        <TowerDefenseView
          key={key}
          subjectId={active.subjectId}
          activeTier={getSubjectTier(active.subjectId)}
          vault={player.vault}
          shinyVault={player.shinyVault}
          favoriteCollectibleIds={player.favoriteCollectibleIds}
          critterFriendship={player.critterFriendship}
          wordMastery={player.wordMastery}
          highScore={player.towerHighScores?.[active.subjectId] ?? 0}
          arcadeTokensEarnedToday={getTodayArcadeTokensEarned(player, todayKey)}
          showZhuyin={showZhuyin}
          onToggleZhuyin={handlers.onToggleZhuyin}
          onCompleteTowerDefense={handlers.onCompleteTowerDefense}
          onExit={handlers.clearActiveSession}
          onGoToMarket={handlers.goToMarket}
        />
      );
    case 'boss':
      return (
        <BossBattleView
          key={key}
          subjectId={active.subjectId}
          activeTier={getSubjectTier(active.subjectId)}
          vault={player.vault}
          shinyVault={player.shinyVault}
          favoriteCollectibleIds={player.favoriteCollectibleIds}
          critterFriendship={player.critterFriendship}
          wordMastery={player.wordMastery}
          highScore={player.bossHighScores?.[active.subjectId] ?? 0}
          arcadeTokensEarnedToday={getTodayArcadeTokensEarned(player, todayKey)}
          showZhuyin={showZhuyin}
          onToggleZhuyin={handlers.onToggleZhuyin}
          onCompleteBossBattle={handlers.onCompleteBossBattle}
          onExit={handlers.clearActiveSession}
          onGoToMarket={handlers.goToMarket}
        />
      );
    case 'fishing':
      return (
        <FishingGameView
          key={key}
          subjectId={active.subjectId}
          activeTier={getSubjectTier(active.subjectId)}
          equippedCollectibleId={player.equippedCollectibleId}
          isAvatarShiny={isAvatarShiny}
          vault={player.vault}
          shinyVault={player.shinyVault}
          favoriteCollectibleIds={player.favoriteCollectibleIds}
          caughtFishIds={player.caughtFishIds}
          wordMastery={player.wordMastery}
          highScoreLbs={player.fishingHighScores?.[active.subjectId] ?? 0}
          arcadeTokensEarnedToday={getTodayArcadeTokensEarned(player, todayKey)}
          showZhuyin={showZhuyin}
          onToggleZhuyin={handlers.onToggleZhuyin}
          onCompleteFishing={handlers.onCompleteFishing}
          onExit={handlers.clearActiveSession}
          onGoToMarket={handlers.goToMarket}
        />
      );
    case 'cafe':
      return (
        <CafeGameView
          key={key}
          subjectId={active.subjectId}
          activeTier={getSubjectTier(active.subjectId)}
          equippedCollectibleId={player.equippedCollectibleId}
          isAvatarShiny={isAvatarShiny}
          vault={player.vault}
          shinyVault={player.shinyVault}
          favoriteCollectibleIds={player.favoriteCollectibleIds}
          wordMastery={player.wordMastery}
          highScore={player.cafeHighScores?.[active.subjectId] ?? 0}
          arcadeTokensEarnedToday={getTodayArcadeTokensEarned(player, todayKey)}
          showZhuyin={showZhuyin}
          onToggleZhuyin={handlers.onToggleZhuyin}
          onCompleteCafe={handlers.onCompleteCafe}
          onExit={handlers.clearActiveSession}
          onGoToMarket={handlers.goToMarket}
        />
      );
    case 'blitz':
      return (
        <BlitzView
          key={key}
          subjectId={active.subjectId}
          activeTier={getSubjectTier(active.subjectId)}
          equippedCollectibleId={player.equippedCollectibleId}
          isAvatarShiny={isAvatarShiny}
          highScore={player.blitzHighScores?.[active.subjectId] ?? 0}
          arcadeTokensEarnedToday={getTodayArcadeTokensEarned(player, todayKey)}
          dailyTokensEarnedSoFar={blitzDailyEarned}
          wordMastery={player.wordMastery}
          showZhuyin={showZhuyin}
          onToggleZhuyin={handlers.onToggleZhuyin}
          onCompleteBlitz={handlers.onCompleteBlitz}
          onExit={handlers.clearActiveSession}
          onGoToMarket={handlers.goToMarket}
        />
      );
    case 'placement':
      if (active.subjectId === 'english') {
        return (
          <PlacementView
            key={key}
            equippedCollectibleId={player.equippedCollectibleId}
            alreadyCompleted={getSubjectPlacementCompleted('english')}
            onExit={handlers.clearActiveSession}
            onComplete={(tier) => handlers.onCompletePlacement('english', tier)}
            onGoToMarket={handlers.goToMarket}
          />
        );
      }
      if (active.subjectId === 'math') {
        return (
          <MathPlacementView
            key={key}
            equippedCollectibleId={player.equippedCollectibleId}
            alreadyCompleted={getSubjectPlacementCompleted('math')}
            onExit={handlers.clearActiveSession}
            onComplete={(tier) => handlers.onCompletePlacement('math', tier)}
            onGoToMarket={handlers.goToMarket}
          />
        );
      }
      return (
        <ChinesePlacementView
          key={key}
          equippedCollectibleId={player.equippedCollectibleId}
          alreadyCompleted={getSubjectPlacementCompleted('chinese')}
          showZhuyin={showZhuyin}
          onToggleZhuyin={handlers.onToggleZhuyin}
          onExit={handlers.clearActiveSession}
          onComplete={(tier) => handlers.onCompletePlacement('chinese', tier)}
          onGoToMarket={handlers.goToMarket}
        />
      );
    case 'english-run':
      return (
        <RunView
          key={key}
          wordSet={active.set}
          equippedCollectibleId={player.equippedCollectibleId}
          currentTotalTokens={player.tokens}
          rewardPolicy={getQuestRewardPolicy(player, {
            questSetId: active.set.id,
            kind: 'static',
            subjectId: 'english',
            todayKey,
            questTier: active.set.tier,
            words: active.set.words.map((w) => w.word),
          })}
          onExit={handlers.clearActiveSession}
          onRecordPartialMastery={(outs) => handlers.onRecordPartialMastery('english', outs)}
          onCompleteRun={handlers.onCompleteEnglishRun}
          onGoToMarket={handlers.goToMarket}
        />
      );
    case 'math-run':
      return (
        <MathRunView
          key={key}
          questSet={active.set}
          equippedCollectibleId={player.equippedCollectibleId}
          currentTotalTokens={player.tokens}
          rewardPolicy={getQuestRewardPolicy(player, {
            questSetId: active.set.id,
            kind: 'math',
            subjectId: 'math',
            todayKey,
            questTier: active.set.tier,
          })}
          onExit={handlers.clearActiveSession}
          onRecordPartialMastery={(outs) => handlers.onRecordPartialMastery('math', outs)}
          onCompleteRun={handlers.onCompleteMathRun}
          onGoToMarket={handlers.goToMarket}
        />
      );
    case 'chinese-run':
      return (
        <ChineseRunView
          key={key}
          wordSet={active.set}
          equippedCollectibleId={player.equippedCollectibleId}
          currentTotalTokens={player.tokens}
          showZhuyin={showZhuyin}
          rewardPolicy={getQuestRewardPolicy(player, {
            questSetId: active.set.id,
            kind: 'static',
            subjectId: 'chinese',
            todayKey,
            questTier: active.set.tier,
            words: active.set.words.map((w) => w.word),
          })}
          onToggleZhuyin={handlers.onToggleZhuyin}
          onExit={handlers.clearActiveSession}
          onRecordPartialMastery={(outs) => handlers.onRecordPartialMastery('chinese', outs)}
          onCompleteRun={handlers.onCompleteChineseRun}
          onGoToMarket={handlers.goToMarket}
          onSaveHandwritingRecord={handlers.onSaveHandwritingRecord}
        />
      );
    case 'radical':
      return (
        <RadicalQuestView
          key={key}
          family={active.family}
          equippedCollectibleId={player.equippedCollectibleId}
          isAvatarShiny={isAvatarShiny}
          showZhuyin={showZhuyin}
          rewardPolicy={getQuestRewardPolicy(player, {
            questSetId: active.family.id,
            kind: 'static',
            subjectId: 'chinese',
            todayKey,
            questTier: active.family.tier,
            completedIds: player.completedRadicalIds ?? [],
            words: active.family.items.map((it) => it.char),
          })}
          onToggleZhuyin={handlers.onToggleZhuyin}
          onCompleteRadical={handlers.onCompleteRadical}
          onExit={handlers.clearActiveSession}
          onGoToMarket={handlers.goToMarket}
        />
      );
    case 'measure':
      return (
        <MeasureIdiomQuestView
          key={key}
          questSet={active.set}
          equippedCollectibleId={player.equippedCollectibleId}
          isAvatarShiny={isAvatarShiny}
          showZhuyin={showZhuyin}
          rewardPolicy={getQuestRewardPolicy(player, {
            questSetId: active.set.id,
            kind: 'static',
            subjectId: 'chinese',
            todayKey,
            questTier: active.set.tier,
            completedIds: player.completedMeasureIds ?? [],
            words: active.set.questions.map((q) => q.targetAnswer),
          })}
          onToggleZhuyin={handlers.onToggleZhuyin}
          onComplete={handlers.onCompleteMeasureIdiom}
          onExit={handlers.clearActiveSession}
          onGoToMarket={handlers.goToMarket}
        />
      );
    case 'english-root':
      return (
        <EnglishRootQuestView
          key={key}
          family={active.family}
          equippedCollectibleId={player.equippedCollectibleId}
          isAvatarShiny={isAvatarShiny}
          rewardPolicy={getQuestRewardPolicy(player, {
            questSetId: active.family.id,
            kind: 'static',
            subjectId: 'english',
            todayKey,
            questTier: active.family.tier,
            completedIds: player.completedEnglishRootIds ?? [],
            words: active.family.items.map((it) => it.word),
          })}
          onComplete={handlers.onCompleteEnglishRoot}
          onExit={handlers.clearActiveSession}
          onGoToMarket={handlers.goToMarket}
        />
      );
    case 'grammar':
      return (
        <GrammarRepairView
          key={key}
          questSet={active.set}
          equippedCollectibleId={player.equippedCollectibleId}
          isAvatarShiny={isAvatarShiny}
          rewardPolicy={getQuestRewardPolicy(player, {
            questSetId: active.set.id,
            kind: 'static',
            subjectId: 'english',
            todayKey,
            questTier: active.set.tier,
            completedIds: player.completedGrammarIds ?? [],
            words: active.set.questions.map((q) => q.targetAnswer),
          })}
          onComplete={handlers.onCompleteGrammarRepair}
          onExit={handlers.clearActiveSession}
          onGoToMarket={handlers.goToMarket}
        />
      );
    case 'spelling-hub':
      return (
        <SpellingHubView
          key={key}
          player={player}
          activeTier={player.activeTier}
          onStartSpellingSet={(set, initialMode) =>
            handlers.setSession({
              kind: 'spelling',
              set,
              initialMode,
              returnTo: 'spelling-hub',
            })
          }
          onOpenStudyList={() =>
            handlers.setSession({ kind: 'spelling-study-list', returnTo: 'spelling-hub' })
          }
          onOpenDiagnostic={(initialLevel = 'one-bee', initialMode = 'sweep') =>
            handlers.setSession({
              kind: 'spelling-diagnostic',
              initialLevel,
              initialMode,
              returnTo: 'spelling-hub',
            })
          }
          onStartFocusReview={(lvl) => handlers.onStartSpellingFocusReview(lvl, 'spelling-hub')}
          onStartMistakeRetest={(scope) =>
            handlers.onStartSpellingMistakeRetest({ scope, returnTo: 'spelling-hub' })
          }
          onStartSpellOff={() =>
            handlers.setSession({ kind: 'spell-off', returnTo: 'spelling-hub' })
          }
          onOpenCustomImporter={handlers.onOpenCustomSpellingImporter}
          onDeleteCustomSet={handlers.onDeleteCustomSpellingSet}
          onOpenExamSetup={handlers.onOpenSpellingExamSetup}
          onStartDailyExamPrep={() =>
            handlers.setSession({
              kind: 'spelling-diagnostic',
              initialMode: 'daily-prep',
              returnTo: 'spelling-hub',
            })
          }
          onStartMockBee={() =>
            handlers.setSession({
              kind: 'spelling-diagnostic',
              initialMode: 'mock-stage',
              returnTo: 'spelling-hub',
            })
          }
          onOpenPronouncer={() =>
            handlers.setSession({
              kind: 'spelling-pronouncer',
              returnTo: 'spelling-hub',
            })
          }
          onOpenPrintPrepSheet={handlers.onOpenSpellingPrintPrep}
          onClaimExamMilestone={handlers.onClaimSpellingExamMilestone}
          onExit={handlers.clearActiveSession}
        />
      );
    case 'spelling-diagnostic': {
      const handleExitDiagnostic =
        active.returnTo === 'spelling-hub'
          ? () => handlers.setSession({ kind: 'spelling-hub' })
          : active.returnTo === 'spelling-study-list'
            ? () => handlers.setSession({ kind: 'spelling-study-list', returnTo: 'spelling-hub' })
            : active.returnTo === 'parent'
              ? () => handlers.setSession({ kind: 'parent' })
              : active.returnTo === 'mistake-clinic'
                ? () => handlers.setSession({ kind: 'mixed-warmup', mode: 'mistake-clinic' })
                : handlers.clearActiveSession;
      return (
        <SpellingDiagnosticView
          key={key}
          player={player}
          equippedCollectibleId={player.equippedCollectibleId}
          isAvatarShiny={isAvatarShiny}
          initialLevel={active.initialLevel}
          initialMode={active.initialMode}
          initialRetestScope={active.initialRetestScope}
          initialRetestWords={active.initialRetestWords}
          initialInputMode={active.initialInputMode}
          initialVoiceMode={active.initialVoiceMode}
          initialStrictMockRetest={active.initialStrictMockRetest}
          targetQuestSetId={active.targetQuestSetId}
          onChangePreferredSessionSize={handlers.onSetSpellingPreferredSessionSize}
          onChangeVoicePref={handlers.onChangeSpellingPronouncerVoicePref}
          onCompleteSession={handlers.onCompleteSpellingDiagnostic}
          onStartWeakDrill={handlers.onStartWeakDrillFromDiagnostic}
          onExit={handleExitDiagnostic}
          onGoToMarket={handlers.goToMarket}
        />
      );
    }
    case 'spelling-pronouncer': {
      const handleExitPronouncer =
        active.returnTo === 'parent'
          ? () => handlers.setSession({ kind: 'parent' })
          : active.returnTo === 'spelling-hub'
            ? () => handlers.setSession({ kind: 'spelling-hub' })
            : handlers.clearActiveSession;
      return (
        <SpellingPronouncerView
          key={key}
          player={player}
          initialQueueMode={active.initialQueueMode}
          onChangeVoicePref={handlers.onChangeSpellingPronouncerVoicePref}
          onCompleteSession={handlers.onCompleteSpellingPronouncer}
          onExit={handleExitPronouncer}
        />
      );
    }
    case 'spelling': {
      const isDynamicDrill = isDynamicSpellingDrillSetId(active.set.id);
      const isAlreadyCompleted =
        !isDynamicDrill && (player.completedSpellingIds ?? []).includes(active.set.id);
      const startWithStudyWarmup =
        active.initialStudyWarmup ??
        (!isDynamicDrill && active.initialMode !== 'stage' && !isAlreadyCompleted);
      const handleExitSpelling =
        active.returnTo === 'spelling-study-list'
          ? () => handlers.setSession({ kind: 'spelling-study-list', returnTo: 'spelling-hub' })
          : active.returnTo === 'spelling-hub'
            ? () => handlers.setSession({ kind: 'spelling-hub' })
            : handlers.clearActiveSession;
      const remainingDiagCap = Math.max(
        0,
        SPELLING_DIAGNOSTIC_DAILY_TOKEN_CAP -
          getTodaySpellingDiagnosticTokensEarned(player, todayKey),
      );
      const spellingPolicy: QuestRewardPolicy = isDynamicDrill
        ? {
            multiplier: remainingDiagCap > 0 ? 1 : 0,
            tier: remainingDiagCap > 0 ? 'full-special' : 'practice-0',
            todayCount: 0,
            isAlreadyCompleted: false,
            dueWordCount: active.set.items.length,
            badgeLabel:
              remainingDiagCap > 0
                ? `Drill Cap: ${remainingDiagCap}/${SPELLING_DIAGNOSTIC_DAILY_TOKEN_CAP} left today`
                : `Practice Mode (Daily ${SPELLING_DIAGNOSTIC_DAILY_TOKEN_CAP}-Token Drill Cap Reached)`,
            zhBadgeLabel:
              remainingDiagCap > 0
                ? `今日分級測驗＆複習還有 ${remainingDiagCap}/${SPELLING_DIAGNOSTIC_DAILY_TOKEN_CAP} 代幣額度`
                : `今日分級測驗＆複習 ${SPELLING_DIAGNOSTIC_DAILY_TOKEN_CAP} 代幣上限已領滿，可安心純練習！`,
          }
        : getQuestRewardPolicy(player, {
            questSetId: active.set.id,
            kind: 'static',
            subjectId: 'english',
            todayKey,
            questTier: active.set.tier,
            completedIds: player.completedSpellingIds ?? [],
            words: active.set.items.map((it) => it.word),
          });
      return (
        <SpellingBeeView
          key={key}
          questSet={active.set}
          initialMode={active.initialMode ?? 'practice'}
          initialStudyWarmup={startWithStudyWarmup}
          equippedCollectibleId={player.equippedCollectibleId}
          isAvatarShiny={isAvatarShiny}
          rewardPolicy={spellingPolicy}
          onComplete={handlers.onCompleteSpelling}
          onExit={handleExitSpelling}
          onGoToMarket={handlers.goToMarket}
        />
      );
    }
    case 'spelling-study-list': {
      const handleExitStudyList =
        active.returnTo === 'spelling-hub'
          ? () => handlers.setSession({ kind: 'spelling-hub' })
          : handlers.clearActiveSession;
      return (
        <SpellingStudyListView
          key={key}
          completedSpellingIds={player.completedSpellingIds ?? []}
          wordMastery={player.wordMastery}
          customSpellingSets={player.customSpellingSets ?? []}
          spellingWordFlags={player.spellingWordFlags}
          spellingVerifiedWords={player.spellingVerifiedWords}
          onSetWordFlag={handlers.onSetSpellingWordFlag}
          onStartFocusReview={(lvl) =>
            handlers.onStartSpellingFocusReview(lvl, 'spelling-study-list')
          }
          onStartSpotCheck={(lvl) => handlers.onStartSpellingSpotCheck(lvl, 'spelling-study-list')}
          onPracticeSet={(set, mode, startWithStudy = false) =>
            handlers.setSession({
              kind: 'spelling',
              set,
              initialMode: mode,
              initialStudyWarmup: startWithStudy,
              returnTo: active.returnTo ?? 'spelling-hub',
            })
          }
          onExit={handleExitStudyList}
        />
      );
    }
    case 'spell-off': {
      const handleExitSpellOff =
        active.returnTo === 'spelling-hub'
          ? () => handlers.setSession({ kind: 'spelling-hub' })
          : handlers.clearActiveSession;
      return (
        <SpellOffView
          key={key}
          equippedCollectibleId={player.equippedCollectibleId}
          isAvatarShiny={isAvatarShiny}
          bestScore={player.bestSpellOffScore ?? 0}
          todayTokensEarned={getTodaySpellOffTokensEarned(player, todayKey)}
          onFinish={handlers.onCompleteSpellOff}
          onExit={handleExitSpellOff}
          onGoToMarket={handlers.goToMarket}
        />
      );
    }
    case 'en-chapter':
      return (
        <EnglishChapterSeriesView
          key={key}
          series={active.series}
          completedEpisodeIds={player.completedEnglishChapterIds ?? []}
          claimedSeriesIds={player.claimedEnglishChapterSeriesIds ?? []}
          getEpisodeRewardPolicy={(episodeId) =>
            getQuestRewardPolicy(player, {
              questSetId: episodeId,
              scheduleQuestSetId: active.series.id,
              kind: 'static',
              subjectId: 'english',
              todayKey,
              questTier: active.series.tier,
              completedIds: player.completedEnglishChapterIds ?? [],
            })
          }
          onCompleteEpisode={handlers.onCompleteEnglishChapterEpisode}
          onClaimSeriesChest={handlers.onClaimEnglishChapterChest}
          onExit={handlers.clearActiveSession}
          onGoToMarket={handlers.goToMarket}
        />
      );
    case 'math-fluency': {
      const handleExitFluency =
        active.returnTo === 'parent'
          ? () => handlers.setSession({ kind: 'parent' })
          : active.returnTo === 'mistake-clinic'
            ? () => handlers.setSession({ kind: 'mixed-warmup', mode: 'mistake-clinic' })
            : handlers.clearActiveSession;
      const fluencyReturnLabel =
        active.returnTo === 'parent'
          ? '返回家長室'
          : active.returnTo === 'mistake-clinic'
            ? '返回錯題診所'
            : undefined;
      return (
        <FactFluencyView
          key={key}
          factMastery={player.mathFactMastery}
          fluencyTokensToday={mathFluencyDailyEarned}
          initialWeakOnly={active.initialWeakOnly}
          returnLabel={fluencyReturnLabel}
          onComplete={handlers.onCompleteMathFluency}
          onExit={handleExitFluency}
          onGoToMarket={handlers.goToMarket}
        />
      );
    }
    case 'bar-model': {
      const handleExitBarModel =
        active.returnTo === 'parent'
          ? () => handlers.setSession({ kind: 'parent' })
          : handlers.clearActiveSession;
      return (
        <BarModelQuestView
          key={key}
          unit={active.unit}
          equippedCollectibleId={player.equippedCollectibleId}
          isAvatarShiny={isAvatarShiny}
          rewardPolicy={getQuestRewardPolicy(player, {
            questSetId: active.unit.id,
            kind: 'math',
            subjectId: 'math',
            todayKey,
            questTier: active.unit.tier,
            completedIds: player.completedBarModelIds ?? [],
          })}
          returnLabel={active.returnTo === 'parent' ? '返回家長室' : undefined}
          onComplete={handlers.onCompleteBarModel}
          onExit={handleExitBarModel}
          onGoToMarket={handlers.goToMarket}
        />
      );
    }
    case 'clock-measure':
      return (
        <ClockMeasureQuestView
          key={key}
          unit={active.unit}
          equippedCollectibleId={player.equippedCollectibleId}
          isAvatarShiny={isAvatarShiny}
          rewardPolicy={getQuestRewardPolicy(player, {
            questSetId: active.unit.id,
            kind: 'math',
            subjectId: 'math',
            todayKey,
            questTier: active.unit.tier,
            completedIds: player.completedClockMeasureIds ?? [],
          })}
          onComplete={handlers.onCompleteClockMeasure}
          onExit={handlers.clearActiveSession}
          onGoToMarket={handlers.goToMarket}
        />
      );
    case 'sentence-pattern':
      return (
        <SentencePatternView
          key={key}
          questSet={active.set}
          equippedCollectibleId={player.equippedCollectibleId}
          isAvatarShiny={isAvatarShiny}
          showZhuyin={showZhuyin}
          rewardPolicy={getQuestRewardPolicy(player, {
            questSetId: active.set.id,
            kind: 'static',
            subjectId: 'chinese',
            todayKey,
            questTier: active.set.tier,
            completedIds: player.completedSentencePatternIds ?? [],
          })}
          onToggleZhuyin={handlers.onToggleZhuyin}
          onComplete={handlers.onCompleteSentencePattern}
          onExit={handlers.clearActiveSession}
          onGoToMarket={handlers.goToMarket}
        />
      );
    case 'look-alike':
      return (
        <LookAlikeHanziView
          key={key}
          questSet={active.set}
          equippedCollectibleId={player.equippedCollectibleId}
          isAvatarShiny={isAvatarShiny}
          showZhuyin={showZhuyin}
          rewardPolicy={getQuestRewardPolicy(player, {
            questSetId: active.set.id,
            kind: 'static',
            subjectId: 'chinese',
            todayKey,
            questTier: active.set.tier,
            completedIds: player.completedLookAlikeIds ?? [],
            words: active.set.questions.map((q) => q.targetChar),
          })}
          onToggleZhuyin={handlers.onToggleZhuyin}
          onComplete={handlers.onCompleteLookAlike}
          onExit={handlers.clearActiveSession}
          onGoToMarket={handlers.goToMarket}
          onSaveHandwritingRecord={handlers.onSaveHandwritingRecord}
        />
      );
    case 'typo-punctuation':
      return (
        <ChineseTypoPunctuationView
          key={key}
          questSet={active.set}
          equippedCollectibleId={player.equippedCollectibleId}
          isAvatarShiny={isAvatarShiny}
          showZhuyin={showZhuyin}
          rewardPolicy={getQuestRewardPolicy(player, {
            questSetId: active.set.id,
            kind: 'static',
            subjectId: 'chinese',
            todayKey,
            questTier: active.set.tier,
            completedIds: player.completedTypoPunctuationIds ?? [],
            words: active.set.items.map((it) => it.focusWord),
          })}
          onToggleZhuyin={handlers.onToggleZhuyin}
          onComplete={handlers.onCompleteTypoPunctuation}
          onExit={handlers.clearActiveSession}
          onGoToMarket={handlers.goToMarket}
        />
      );
    case 'chinese-rhetoric':
      return (
        <ChineseRhetoricView
          key={key}
          questSet={active.set}
          equippedCollectibleId={player.equippedCollectibleId}
          isAvatarShiny={isAvatarShiny}
          showZhuyin={showZhuyin}
          rewardPolicy={getQuestRewardPolicy(player, {
            questSetId: active.set.id,
            kind: 'static',
            subjectId: 'chinese',
            todayKey,
            questTier: active.set.tier,
            completedIds: player.completedChineseRhetoricIds ?? [],
            words: active.set.items.map((it) => it.focusKey),
          })}
          onToggleZhuyin={handlers.onToggleZhuyin}
          onComplete={handlers.onCompleteChineseRhetoric}
          onExit={handlers.clearActiveSession}
          onGoToMarket={handlers.goToMarket}
        />
      );
    case 'short-essay':
      return (
        <ChineseShortEssayView
          key={key}
          prompt={active.prompt}
          equippedCollectibleId={player.equippedCollectibleId}
          isAvatarShiny={isAvatarShiny}
          showZhuyin={showZhuyin}
          rewardPolicy={getQuestRewardPolicy(player, {
            questSetId: active.prompt.id,
            kind: 'static',
            subjectId: 'chinese',
            todayKey,
            questTier: active.prompt.tier,
            completedIds: player.completedShortEssayIds ?? [],
          })}
          onToggleZhuyin={handlers.onToggleZhuyin}
          onComplete={handlers.onCompleteShortEssay}
          onExit={handlers.clearActiveSession}
          onGoToMarket={handlers.goToMarket}
        />
      );
    case 'figurative':
      return (
        <FigurativeLabView
          key={key}
          questSet={active.set}
          equippedCollectibleId={player.equippedCollectibleId}
          isAvatarShiny={isAvatarShiny}
          rewardPolicy={getQuestRewardPolicy(player, {
            questSetId: active.set.id,
            kind: 'static',
            subjectId: 'english',
            todayKey,
            questTier: active.set.tier,
            completedIds: player.completedFigurativeIds ?? [],
            words: active.set.questions.map(
              (q) => q.highlightPhrase?.trim() || q.choices[q.correctIndex],
            ),
          })}
          onComplete={handlers.onCompleteFigurative}
          onExit={handlers.clearActiveSession}
          onGoToMarket={handlers.goToMarket}
        />
      );
    case 'zh-listening': {
      const zhTier = getSubjectTier('chinese');
      const handleExitListening =
        active.returnTo === 'parent'
          ? () => handlers.setSession({ kind: 'parent' })
          : active.returnTo === 'mistake-clinic'
            ? () => handlers.setSession({ kind: 'mixed-warmup', mode: 'mistake-clinic' })
            : handlers.clearActiveSession;
      const listeningReturnLabel =
        active.returnTo === 'parent'
          ? '返回家長室'
          : active.returnTo === 'mistake-clinic'
            ? '返回錯題診所'
            : undefined;
      return (
        <ChineseListeningView
          key={`${key}:${zhTier}`}
          tier={zhTier}
          showZhuyin={showZhuyin}
          rewardPolicy={getQuestRewardPolicy(player, {
            questSetId: `zh-listening-t${zhTier}`,
            kind: 'static',
            subjectId: 'chinese',
            todayKey,
            questTier: zhTier,
          })}
          listeningMistakes={player.chineseListeningMistakes}
          initialMode={active.initialMode}
          initialRetestScope={active.initialRetestScope}
          returnLabel={listeningReturnLabel}
          onToggleZhuyin={handlers.onToggleZhuyin}
          onExit={handleExitListening}
          onComplete={handlers.onCompleteChineseListening}
        />
      );
    }
  }
};
