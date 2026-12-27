import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { claimAchievementReward } from './core/achievements';
import {
  applyAdventureMakeupStamp,
  claimAdventureMilestone,
  recordAdventureStamp,
} from './core/adventureMap';
import { hashParentPin } from './core/playerHelpers';
import { audioService } from './core/audio';
import {
  feedCritterTreat,
  petCritter,
  recordCritterPopQuizResult,
  setRoomCozyLights,
  type RoomTreatItem,
} from './core/critterCare';
import { getLocalDateKey } from './core/date';
import { sanitizeFocusTracks } from './core/focusTrackMeta';
import {
  awardBlitzSessionRewards,
  awardBossSessionRewards,
  awardCafeSessionRewards,
  awardExploreUnitRewards,
  awardFishingSessionRewards,
  awardLogicModuleRewards,
  awardMathFluencyRewards,
  awardMixedWarmupCompletion,
  awardSpellOffRewards,
  awardTowerSessionRewards,
  CHAPTER_SERIES_CHEST_BONUS,
  type MixedWarmupOutcomeInput,
  claimChapterSeriesChest,
  claimDailyTriSubjectReward,
  claimEnglishChapterSeriesChest,
  claimPackCompletionReward,
  craftShinyCollectible,
  deleteCustomSpellingSet,
  EN_CHAPTER_SERIES_CHEST_BONUS,
  equipCollectibleAvatar,
  fuseFiveDuplicatesUp,
  getQuestRewardPolicy,
  type QuestRewardPolicy,
  getTodayArcadeTokensEarned,
  getTodaySpellOffTokensEarned,
  meltDuplicateForStarDust,
  openMysteryPack,
  openMysteryPackMulti,
  placeCritterInRoomSlot,
  PLACEMENT_BONUS_TOKENS,
  recordDailySubjectCompletion,
  saveCustomSpellingSet,
  sellDuplicateCollectible,
  setPinnedWishlistPack,
  toggleCritterRoomDecor,
  toggleFavoriteCollectible,
  updateCritterRoomTheme,
  wishUnlockWithStarDust,
} from './core/economy';
import { mergeCaughtFishIds } from './core/fishingEngine';
import { recordWordOutcome, type WordOutcomeInput } from './core/mastery';
import type { MixedWarmupMode } from './core/clinicCount';
import { completeQuestRun } from './core/questCompletion';
import type { ReadingQuestSet } from './core/readingTypes';
import {
  createLocalStorageRepository,
  exportPlayerStateJson,
  MAX_RUN_HISTORY,
  mergePreservedLocalSecurity,
  saveRollbackSnapshot,
} from './core/repository';
import type {
  Collectible,
  CritterRoomThemeId,
  CustomSpellingSetRecord,
  CustomWordSetRecord,
  DifficultyTier,
  PackId,
  PlayerState,
  Rarity,
  SpellingDiagnosticSessionSize,
  SpellingWordFlag,
  SubjectId,
} from './core/types';
import type { ChapterSeries } from './subjects/chinese/chapterStories';
import { customChineseRecordToWordSet } from './subjects/chinese/chineseCustomParser';
import type { LookAlikeHanziSet } from './subjects/chinese/lookAlikeTypes';
import type { MeasureIdiomSet } from './subjects/chinese/measureIdiomSets';
import type { RadicalFamily } from './subjects/chinese/radicalFamilies';
import type { SentencePatternSet } from './subjects/chinese/sentencePatternTypes';
import type { ChineseWordSet } from './subjects/chinese/types';
import { customRecordToWordSet } from './subjects/english/customParser';
import type { EnglishChapterSeries } from './subjects/english/englishChapterStories';
import type { FigurativeQuestSet } from './subjects/english/figurativeTypes';
import type {
  EnglishRootFamily,
  GrammarRepairSet,
} from './subjects/english/rootsGrammarTypes';
import {
  applySpellingWordOutcomes,
  awardCappedSpellingDiagnosticTokens,
  calculateDiagnosticRawSessionTokens,
  getTodaySpellingDiagnosticTokensEarned,
  isDynamicSpellingDrillSetId,
  recordSpellingDiagnosticSessionFromItems,
  setSpellingPreferredSessionSize,
  setSpellingWordFlag,
  SPELLING_DIAGNOSTIC_DAILY_TOKEN_CAP,
  SPELLING_FOCUS_REVIEW_SET_ID,
  type SpellingDiagnosticMode,
  type SpellingDiagnosticRewardResult,
} from './subjects/english/spellingStateHelpers';
import { BEE_LEVEL_META, type SpellingBeeLevel } from './subjects/english/spellingOrigins';
import {
  customSpellingRecordToSet,
  type SpellingItem,
  type SpellingSet,
} from './subjects/english/spellingTypes';
import type { WordSet } from './subjects/english/types';
import type { LogicModuleId } from './subjects/logic/logicTypes';
import type { BarModelUnitMeta } from './subjects/math/barModelEngine';
import type { ClockMeasureUnitMeta } from './subjects/math/clockMeasureEngine';
import type { MathQuestSet } from './subjects/math/types';
import {
  PackOpeningModal,
  type MultiPackPullViewData,
  type PackPullViewData,
} from './ui/components/PackOpeningModal';
import { type NavTab, TopBar } from './ui/components/TopBar';
import { useDialogA11y } from './ui/hooks/useDialogA11y';
import { HomeView } from './ui/views/HomeView';

import type { BarModelCompletionPayload } from './ui/views/BarModelQuestView';
import type { BlitzCompletionPayload } from './ui/views/BlitzView';
import type { BossBattleCompletionPayload } from './ui/views/BossBattleView';
import type { CafeCompletionPayload } from './ui/views/CafeGameView';
import type { ChapterEpisodeCompletionPayload } from './ui/views/ChapterSeriesView';
import type { ChineseListeningCompletionPayload } from './ui/views/ChineseListeningView';
import type { ChineseCompletionPayload } from './ui/views/ChineseRunView';
import type { ClockMeasureCompletionPayload } from './ui/views/ClockMeasureQuestView';
import type { EnglishChapterEpisodeCompletionPayload } from './ui/views/EnglishChapterSeriesView';
import type { EnglishRootCompletionPayload } from './ui/views/EnglishRootQuestView';
import type { ExploreDomain } from './subjects/explore/exploreTypes';
import type { ExploreUnitCompletionPayload } from './ui/views/ExploreLabView';
import type { FactFluencyCompletionPayload } from './ui/views/FactFluencyView';
import type { FigurativeCompletionPayload } from './ui/views/FigurativeLabView';
import type { FishingCompletionPayload } from './ui/views/FishingGameView';
import type { GrammarRepairCompletionPayload } from './ui/views/GrammarRepairView';
import type { LookAlikeCompletionPayload } from './ui/views/LookAlikeHanziView';
import type { MathCompletionPayload } from './ui/views/MathRunView';
import type { MeasureIdiomCompletionPayload } from './ui/views/MeasureIdiomQuestView';
import type { RadicalCompletionPayload } from './ui/views/RadicalQuestView';
import type { ReadingCompletionPayload } from './ui/views/ReadingRunView';
import type { RunCompletionPayload } from './ui/views/RunView';
import type { SentencePatternCompletionPayload } from './ui/views/SentencePatternView';
import type {
  SpellingBeeCompletionPayload,
  SpellingBeeCompletionResult,
  SpellingBeeMode,
} from './ui/views/SpellingBeeView';
import type { SpellingDiagnosticCompleteInput } from './ui/views/SpellingDiagnosticView';
import type {
  SpellOffCompletionPayload,
  SpellOffCompletionResult,
} from './ui/views/SpellOffView';
import type { TowerDefenseCompletionPayload } from './ui/views/TowerDefenseView';

// Lazy-loaded secondary views so Vite code-splitting keeps first paint fast
// (vite-plugin-singlefile automatically inlines these for npm run build:single)
const BarModelQuestView = lazy(() =>
  import('./ui/views/BarModelQuestView').then((m) => ({ default: m.BarModelQuestView })),
);
const ClockMeasureQuestView = lazy(() =>
  import('./ui/views/ClockMeasureQuestView').then((m) => ({ default: m.ClockMeasureQuestView })),
);
const BlitzView = lazy(() =>
  import('./ui/views/BlitzView').then((m) => ({ default: m.BlitzView })),
);
const BossBattleView = lazy(() =>
  import('./ui/views/BossBattleView').then((m) => ({ default: m.BossBattleView })),
);
const CafeGameView = lazy(() =>
  import('./ui/views/CafeGameView').then((m) => ({ default: m.CafeGameView })),
);
const ChapterSeriesView = lazy(() =>
  import('./ui/views/ChapterSeriesView').then((m) => ({ default: m.ChapterSeriesView })),
);
const ChineseListeningView = lazy(() =>
  import('./ui/views/ChineseListeningView').then((m) => ({ default: m.ChineseListeningView })),
);
const ChinesePlacementView = lazy(() =>
  import('./ui/views/ChinesePlacementView').then((m) => ({ default: m.ChinesePlacementView })),
);
const ChineseRunView = lazy(() =>
  import('./ui/views/ChineseRunView').then((m) => ({ default: m.ChineseRunView })),
);
const EnglishChapterSeriesView = lazy(() =>
  import('./ui/views/EnglishChapterSeriesView').then((m) => ({
    default: m.EnglishChapterSeriesView,
  })),
);
const EnglishRootQuestView = lazy(() =>
  import('./ui/views/EnglishRootQuestView').then((m) => ({ default: m.EnglishRootQuestView })),
);
const ExploreLabView = lazy(() =>
  import('./ui/views/ExploreLabView').then((m) => ({ default: m.ExploreLabView })),
);
const FactFluencyView = lazy(() =>
  import('./ui/views/FactFluencyView').then((m) => ({ default: m.FactFluencyView })),
);
const FigurativeLabView = lazy(() =>
  import('./ui/views/FigurativeLabView').then((m) => ({ default: m.FigurativeLabView })),
);
const FishingGameView = lazy(() =>
  import('./ui/views/FishingGameView').then((m) => ({ default: m.FishingGameView })),
);
const GrammarRepairView = lazy(() =>
  import('./ui/views/GrammarRepairView').then((m) => ({ default: m.GrammarRepairView })),
);
const LogicLabView = lazy(() =>
  import('./ui/views/LogicLabView').then((m) => ({ default: m.LogicLabView })),
);
const LookAlikeHanziView = lazy(() =>
  import('./ui/views/LookAlikeHanziView').then((m) => ({ default: m.LookAlikeHanziView })),
);
const MarketView = lazy(() =>
  import('./ui/views/MarketView').then((m) => ({ default: m.MarketView })),
);
const MathPlacementView = lazy(() =>
  import('./ui/views/MathPlacementView').then((m) => ({ default: m.MathPlacementView })),
);
const MathRunView = lazy(() =>
  import('./ui/views/MathRunView').then((m) => ({ default: m.MathRunView })),
);
const MeasureIdiomQuestView = lazy(() =>
  import('./ui/views/MeasureIdiomQuestView').then((m) => ({ default: m.MeasureIdiomQuestView })),
);
const MixedWarmupView = lazy(() =>
  import('./ui/views/MixedWarmupView').then((m) => ({ default: m.MixedWarmupView })),
);
const ParentView = lazy(() =>
  import('./ui/views/ParentView').then((m) => ({ default: m.ParentView })),
);
const PlacementView = lazy(() =>
  import('./ui/views/PlacementView').then((m) => ({ default: m.PlacementView })),
);
const RadicalQuestView = lazy(() =>
  import('./ui/views/RadicalQuestView').then((m) => ({ default: m.RadicalQuestView })),
);
const ReadingRunView = lazy(() =>
  import('./ui/views/ReadingRunView').then((m) => ({ default: m.ReadingRunView })),
);
const RunView = lazy(() =>
  import('./ui/views/RunView').then((m) => ({ default: m.RunView })),
);
const SentencePatternView = lazy(() =>
  import('./ui/views/SentencePatternView').then((m) => ({ default: m.SentencePatternView })),
);
const SpellingBeeView = lazy(() =>
  import('./ui/views/SpellingBeeView').then((m) => ({ default: m.SpellingBeeView })),
);
const SpellingDiagnosticView = lazy(() =>
  import('./ui/views/SpellingDiagnosticView').then((m) => ({ default: m.SpellingDiagnosticView })),
);
const SpellingHubView = lazy(() =>
  import('./ui/views/SpellingHubView').then((m) => ({ default: m.SpellingHubView })),
);
const SpellingStudyListView = lazy(() =>
  import('./ui/views/SpellingStudyListView').then((m) => ({ default: m.SpellingStudyListView })),
);
const SpellOffView = lazy(() =>
  import('./ui/views/SpellOffView').then((m) => ({ default: m.SpellOffView })),
);
const TowerDefenseView = lazy(() =>
  import('./ui/views/TowerDefenseView').then((m) => ({ default: m.TowerDefenseView })),
);
const VaultView = lazy(() =>
  import('./ui/views/VaultView').then((m) => ({ default: m.VaultView })),
);
const WritingLogView = lazy(() =>
  import('./ui/views/WritingLogView').then((m) => ({ default: m.WritingLogView })),
);
const CustomSpellingModal = lazy(() =>
  import('./ui/components/CustomSpellingModal').then((m) => ({ default: m.CustomSpellingModal })),
);
const CustomWordSetDrawer = lazy(() =>
  import('./ui/components/CustomWordSetDrawer').then((m) => ({ default: m.CustomWordSetDrawer })),
);

/** Single discriminated union guarantees mutually exclusive active sessions (zero stuck-mode bugs). */
export type ActiveSession =
  | { kind: 'parent' }
  | { kind: 'reading'; set: ReadingQuestSet }
  | { kind: 'zh-chapter'; series: ChapterSeries }
  | { kind: 'logic-lab'; initialModuleId?: LogicModuleId }
  | { kind: 'explore-lab'; initialDomain?: ExploreDomain; initialUnitId?: string }
  | { kind: 'mixed-warmup'; mode: MixedWarmupMode }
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
      returnTo?: 'home' | 'spelling-hub';
    }
  | { kind: 'spell-off'; returnTo?: 'home' | 'spelling-hub' }
  | { kind: 'en-chapter'; series: EnglishChapterSeries }
  | { kind: 'math-fluency' }
  | { kind: 'bar-model'; unit: BarModelUnitMeta }
  | { kind: 'clock-measure'; unit: ClockMeasureUnitMeta }
  | { kind: 'sentence-pattern'; set: SentencePatternSet }
  | { kind: 'look-alike'; set: LookAlikeHanziSet }
  | { kind: 'figurative'; set: FigurativeQuestSet }
  | { kind: 'zh-listening' };

function getSessionKey(session: ActiveSession): string {
  switch (session.kind) {
    case 'parent':
    case 'math-fluency':
    case 'zh-listening':
    case 'spell-off':
    case 'spelling-hub':
    case 'spelling-study-list':
      return session.kind;
    case 'logic-lab':
      return `${session.kind}:${session.initialModuleId ?? 'hub'}`;
    case 'spelling-diagnostic':
      return `${session.kind}:${session.initialLevel ?? 'one-bee'}:${session.initialMode ?? 'sweep'}`;
    case 'explore-lab':
      return `${session.kind}:${session.initialDomain ?? 'science'}:${session.initialUnitId ?? 'lobby'}`;
    case 'mixed-warmup':
      return `${session.kind}:${session.mode}`;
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
    case 'figurative':
      return `${session.kind}:${session.set.id}`;
    case 'zh-chapter':
    case 'en-chapter':
      return `${session.kind}:${session.series.id}`;
    case 'radical':
    case 'english-root':
      return `${session.kind}:${session.family.id}`;
    case 'bar-model':
    case 'clock-measure':
      return `${session.kind}:${session.unit.id}`;
  }
}

const ViewLoadingFallback: React.FC = () => (
  <div className="mx-auto max-w-xl py-16 text-center space-y-3">
    <div className="mx-auto h-10 w-10 animate-spin motion-reduce:animate-none rounded-full border-4 border-[#E7E2D8] border-t-[#2563EB]" />
    <p className="font-display text-sm font-extrabold text-[#57534E]">Loading quest…</p>
  </div>
);

export const App: React.FC = () => {
  const repository = useMemo(() => createLocalStorageRepository(), []);
  const [player, setPlayer] = useState<PlayerState>(() => repository.load());
  const playerRef = useRef<PlayerState>(player);
  const hasMountedRef = useRef(false);

  /** Single synchronous commit path: playerRef.current is NEVER out of sync with React state. */
  const commitPlayer = useCallback(
    (updater: (prev: PlayerState) => PlayerState): PlayerState => {
      const next = updater(playerRef.current);
      if (next !== playerRef.current) {
        playerRef.current = next;
        setPlayer(next);
      }
      return next;
    },
    [],
  );

  const [activeTab, setActiveTab] = useState<NavTab>('quests');
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [activePull, setActivePull] = useState<PackPullViewData | null>(null);
  const [activeMultiPull, setActiveMultiPull] = useState<MultiPackPullViewData | null>(null);
  const [importerSubject, setImporterSubject] = useState<'english' | 'chinese' | null>(null);
  const [customSpellingOpen, setCustomSpellingOpen] = useState(false);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  const [labRunActive, setLabRunActive] = useState(false);
  const [pendingNavAction, setPendingNavAction] = useState<{
    destinationLabel: string;
    run: () => void;
  } | null>(null);

  // Live local date key that automatically rolls over after midnight / iPad PWA wake
  const [todayKey, setTodayKey] = useState<string>(() => getLocalDateKey());
  useEffect(() => {
    const syncToday = () => {
      const nextKey = getLocalDateKey();
      setTodayKey((prev) => (prev === nextKey ? prev : nextKey));
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') syncToday();
    };
    const timer = window.setInterval(syncToday, 60_000);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', syncToday);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', syncToday);
    };
  }, []);

  const activeSubjectId: SubjectId = player.activeSubjectId ?? 'english';
  const activeTier: DifficultyTier =
    player.subjectTiers?.[activeSubjectId] ??
    (activeSubjectId === 'english' ? player.activeTier : 2);
  const placementCompleted =
    player.subjectPlacementCompleted?.[activeSubjectId] ??
    (activeSubjectId === 'english' ? player.placementCompleted : false);
  const showZhuyin = Boolean(player.showZhuyin);
  const inActiveSession = session !== null;
  const isProtectedQuizSession =
    session !== null &&
    session.kind !== 'parent' &&
    session.kind !== 'spelling-hub' &&
    session.kind !== 'spelling-study-list' &&
    ((session.kind !== 'explore-lab' && session.kind !== 'logic-lab') || labRunActive);

  useEffect(() => {
    if (session?.kind !== 'explore-lab' && session?.kind !== 'logic-lab') {
      setLabRunActive(false);
    }
  }, [session?.kind]);

  const confirmLeaveDialogRef = useDialogA11y<HTMLDivElement>({
    open: Boolean(pendingNavAction),
    onClose: () => setPendingNavAction(null),
  });

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    const saveRes = repository.save(player);
    if (!saveRes.ok) {
      setStorageWarning(saveRes.error);
    } else {
      setStorageWarning((prev) => (prev ? null : prev));
    }
  }, [player, repository]);

  useEffect(() => {
    audioService.setMuted(player.muted);
  }, [player.muted]);

  useEffect(() => {
    audioService.setSpeechRateMode(player.speechRateMode === 'slow' ? 'slow' : 'normal');
  }, [player.speechRateMode]);

  const sessionLaunchSeqRef = useRef(0);

  useEffect(() => {
    sessionLaunchSeqRef.current += 1;
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeTab, activeSubjectId, session]);

  const clearActiveSession = useCallback(() => {
    sessionLaunchSeqRef.current += 1;
    audioService.stopSpeech();
    setPendingNavAction(null);
    setSession(null);
  }, []);

  const runGuardedNavigation = useCallback(
    (destinationLabel: string, action: () => void) => {
      if (isProtectedQuizSession) {
        setPendingNavAction({ destinationLabel, run: action });
        return;
      }
      action();
    },
    [isProtectedQuizSession],
  );

  const handleImportState = useCallback(
    (incomingState: PlayerState) => {
      saveRollbackSnapshot(playerRef.current);
      commitPlayer((prev) => mergePreservedLocalSecurity(prev, incomingState));
    },
    [commitPlayer],
  );

  const handleEmergencyExport = useCallback(() => {
    try {
      const json = exportPlayerStateJson(playerRef.current);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `questvault-emergency-backup.json`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      // Ignore restricted sandbox downloads
    }
  }, []);

  const goToMarket = useCallback(() => {
    sessionLaunchSeqRef.current += 1;
    audioService.stopSpeech();
    setPendingNavAction(null);
    setSession(null);
    setActiveTab('market');
  }, []);

  const handleSelectSubject = (subjectId: SubjectId) => {
    clearActiveSession();
    setActiveTab('quests');
    commitPlayer((prev) => ({
      ...prev,
      activeSubjectId: subjectId,
    }));
  };

  const handleSelectTier = (tier: DifficultyTier) => {
    commitPlayer((prev) => {
      const subj = prev.activeSubjectId ?? 'english';
      const nextTiers = {
        english: prev.subjectTiers?.english ?? prev.activeTier,
        math: prev.subjectTiers?.math ?? 2,
        chinese: prev.subjectTiers?.chinese ?? 2,
        [subj]: tier,
      };
      return {
        ...prev,
        activeTier: nextTiers.english,
        subjectTiers: nextTiers,
      };
    });
  };

  const handleToggleZhuyin = () => {
    commitPlayer((prev) => ({ ...prev, showZhuyin: !prev.showZhuyin }));
  };

  const handleOpenPack = (packId: PackId) => {
    const result = openMysteryPack(playerRef.current, packId);
    if (!result.ok) return;
    commitPlayer(() => result.state);
    setActiveMultiPull(null);
    setActivePull({
      packId,
      collectible: result.collectible,
      isNew: result.isNew,
      newCount: result.newCount,
      pityTriggered: result.pityTriggered,
      packJustCompleted: result.packJustCompleted,
    });
  };

  const handleOpenPackMulti = (packId: PackId) => {
    const result = openMysteryPackMulti(playerRef.current, packId);
    if (!result.ok) return;
    commitPlayer(() => result.state);
    setActivePull(null);
    setActiveMultiPull({
      packId: result.packId,
      pulls: result.pulls,
      packJustCompleted: result.packJustCompleted,
    });
  };

  const handleClaimPackCompletion = (
    packId: PackId,
  ): { tokensAwarded: number; starDustAwarded: number } | null => {
    const res = claimPackCompletionReward(playerRef.current, packId);
    if (!res.ok) return null;
    commitPlayer(() => res.state);
    audioService.playChest();
    return { tokensAwarded: res.tokensAwarded, starDustAwarded: res.starDustAwarded };
  };

  const handleEquipAvatar = (collectibleId: string) => {
    commitPlayer((prev) => equipCollectibleAvatar(prev, collectibleId));
    audioService.playToken();
  };

  const handleSellDuplicate = (collectibleId: string) => {
    const res = sellDuplicateCollectible(playerRef.current, collectibleId);
    if (!res.ok) return;
    commitPlayer(() => res.state);
    audioService.playToken();
  };

  const handleCraftShiny = (collectibleId: string) => {
    const res = craftShinyCollectible(playerRef.current, collectibleId);
    if (!res.ok) return;
    commitPlayer(() => res.state);
    audioService.playChest();
  };

  const handleMeltForStarDust = (collectibleId: string) => {
    const res = meltDuplicateForStarDust(playerRef.current, collectibleId);
    if (!res.ok) return;
    commitPlayer(() => res.state);
    audioService.playToken();
  };

  const handleMeltAllDupes = (collectibleIds: string[]) => {
    let meltedAny = false;
    commitPlayer((prev) => {
      let cur = prev;
      for (const id of collectibleIds) {
        const res = meltDuplicateForStarDust(cur, id);
        if (res.ok) {
          cur = res.state;
          meltedAny = true;
        }
      }
      return cur;
    });
    if (meltedAny) audioService.playToken();
  };

  const handleWishUnlock = (collectibleId: string): boolean => {
    const res = wishUnlockWithStarDust(playerRef.current, collectibleId);
    if (!res.ok) return false;
    commitPlayer(() => res.state);
    audioService.playPackReveal(res.collectible.rarity);
    return true;
  };

  const handleFuseFiveUp = (
    sourceRarity: Rarity,
  ): { awarded: Collectible; isNew: boolean } | null => {
    const res = fuseFiveDuplicatesUp(playerRef.current, sourceRarity);
    if (!res.ok) return null;
    commitPlayer(() => res.state);
    audioService.playPackReveal(res.awarded.rarity);
    return { awarded: res.awarded, isNew: res.isNew };
  };

  const handleToggleFavorite = (collectibleId: string) => {
    const res = toggleFavoriteCollectible(playerRef.current, collectibleId);
    if (!res.ok) return;
    commitPlayer(() => res.state);
    audioService.playToken();
  };

  const handleToggleWishlistPack = (packId: PackId) => {
    commitPlayer((prev) =>
      setPinnedWishlistPack(prev, prev.pinnedWishlistPackId === packId ? undefined : packId),
    );
    audioService.playToken();
  };

  const handleClaimDailyQuest = () => {
    const res = claimDailyTriSubjectReward(playerRef.current, getLocalDateKey());
    if (!res.ok) return;
    commitPlayer(() => res.state);
    audioService.playChest();
  };

  const finalizeArcadeClosedLoop = (
    state: PlayerState,
    subjectId: SubjectId,
    questSetId: string,
    questSetTitle: string,
    correctCount: number,
    attemptsCount: number,
    bestStreak: number,
    tokensEarned: number,
    wordOutcomes?: { word: string; correct: boolean; tier: DifficultyTier }[],
  ): PlayerState => {
    const nowIso = new Date().toISOString();
    let nextMastery = state.wordMastery;
    if (wordOutcomes && wordOutcomes.length > 0) {
      for (const o of wordOutcomes) {
        nextMastery = recordWordOutcome(nextMastery, {
          word: o.word,
          subjectId,
          tier: o.tier,
          outcome: o.correct ? 'clean' : 'missed',
          nowIso,
        });
      }
    }
    const accuracyPct =
      attemptsCount > 0 ? Math.round((correctCount / attemptsCount) * 100) : 0;
    const nextHistory =
      attemptsCount > 0
        ? [
            {
              id: `${questSetId}-${Date.now().toString(36)}`,
              subjectId,
              questSetId,
              questSetTitle,
              tokensEarned,
              maxCombo: bestStreak,
              accuracyPct,
              completedAt: nowIso,
            },
            ...state.runHistory,
          ].slice(0, MAX_RUN_HISTORY)
        : state.runHistory;
    return {
      ...state,
      wordMastery: nextMastery,
      runHistory: nextHistory,
    };
  };

  const handleCompleteBlitz = (payload: BlitzCompletionPayload) => {
    const res = awardBlitzSessionRewards(
      playerRef.current,
      payload.subjectId,
      payload.score,
      payload.rawTokensEarned,
      getLocalDateKey(),
    );
    const closed = finalizeArcadeClosedLoop(
      res.state,
      payload.subjectId,
      `arcade-blitz-${payload.subjectId}`,
      'Arcade: Endless Blitz',
      payload.correctCount,
      payload.attemptsCount,
      payload.bestStreak,
      res.tokensAwarded,
      payload.wordOutcomes,
    );
    commitPlayer(() => closed);
    return { tokensAwarded: res.tokensAwarded, remainingDailyCap: res.remainingDailyCap };
  };

  const handleCompleteCafe = (payload: CafeCompletionPayload) => {
    const res = awardCafeSessionRewards(
      playerRef.current,
      payload.subjectId,
      payload.coinsScore,
      payload.rawTokensEarned,
      getLocalDateKey(),
    );
    const closed = finalizeArcadeClosedLoop(
      res.state,
      payload.subjectId,
      `arcade-cafe-${payload.subjectId}`,
      'Arcade: Boba Café',
      payload.correctCount,
      payload.attemptsCount,
      payload.bestStreak,
      res.tokensAwarded,
      payload.wordOutcomes,
    );
    commitPlayer(() => closed);
    return { tokensAwarded: res.tokensAwarded, remainingDailyCap: res.remainingDailyCap };
  };

  const handleCompleteFishing = (payload: FishingCompletionPayload) => {
    const res = awardFishingSessionRewards(
      playerRef.current,
      payload.subjectId,
      payload.totalLbs,
      payload.rawTokensEarned,
      getLocalDateKey(),
    );
    const closed = finalizeArcadeClosedLoop(
      res.state,
      payload.subjectId,
      `arcade-fishing-${payload.subjectId}`,
      'Arcade: Star Sea Fishing',
      payload.correctCount,
      payload.attemptsCount,
      payload.bestStreak,
      res.tokensAwarded,
      payload.wordOutcomes,
    );
    const { merged } = mergeCaughtFishIds(closed.caughtFishIds, payload.caughtSpeciesIds ?? []);
    const withAquarium: PlayerState =
      merged.length > 0 ? { ...closed, caughtFishIds: merged } : closed;
    commitPlayer(() => withAquarium);
    return { tokensAwarded: res.tokensAwarded, remainingDailyCap: res.remainingDailyCap };
  };

  const handleCompleteBossBattle = (payload: BossBattleCompletionPayload) => {
    const res = awardBossSessionRewards(
      playerRef.current,
      payload.subjectId,
      payload.score,
      payload.rawTokensEarned,
      getLocalDateKey(),
    );
    const closed = finalizeArcadeClosedLoop(
      res.state,
      payload.subjectId,
      `arcade-boss-${payload.subjectId}`,
      'Arcade: Boss Battle',
      payload.correctCount,
      payload.attemptsCount,
      payload.bestStreak,
      res.tokensAwarded,
      payload.wordOutcomes,
    );
    commitPlayer(() => closed);
    return { tokensAwarded: res.tokensAwarded, remainingDailyCap: res.remainingDailyCap };
  };

  const handleCompleteTowerDefense = (payload: TowerDefenseCompletionPayload) => {
    const res = awardTowerSessionRewards(
      playerRef.current,
      payload.subjectId,
      payload.score,
      payload.rawTokensEarned,
      getLocalDateKey(),
    );
    const tdAttempts = Math.max(payload.correctCount, payload.wordOutcomes?.length ?? 0);
    const closed = finalizeArcadeClosedLoop(
      res.state,
      payload.subjectId,
      `arcade-tower-${payload.subjectId}`,
      'Arcade: Tower Defense',
      payload.correctCount,
      tdAttempts,
      payload.wavesCleared,
      res.tokensAwarded,
      payload.wordOutcomes,
    );
    commitPlayer(() => closed);
    return { tokensAwarded: res.tokensAwarded, remainingDailyCap: res.remainingDailyCap };
  };

  const handleUpdateRoomTheme = (themeId: CritterRoomThemeId) => {
    commitPlayer((prev) => updateCritterRoomTheme(prev, themeId));
  };

  const handlePlaceRoomCritter = (slotIndex: number, collectibleId: string | null) => {
    commitPlayer((prev) => placeCritterInRoomSlot(prev, slotIndex, collectibleId));
  };

  const handleToggleRoomDecor = (decorId: string) => {
    commitPlayer((prev) => toggleCritterRoomDecor(prev, decorId));
  };

  const handleToggleCozyLights = () => {
    commitPlayer((prev) => setRoomCozyLights(prev, !prev.roomCozyLights));
  };

  const handlePetCritter = (collectibleId: string) => {
    const res = petCritter(playerRef.current, collectibleId, getLocalDateKey());
    if (res.ok) commitPlayer(() => res.state);
    return res;
  };

  const handleFeedCritterTreat = (collectibleId: string, treatId: RoomTreatItem['id']) => {
    const res = feedCritterTreat(playerRef.current, collectibleId, treatId, getLocalDateKey());
    if (res.ok) commitPlayer(() => res.state);
    return res;
  };

  const handleAnswerRoomPopQuiz = (collectibleId: string, isCorrect: boolean) => {
    const res = recordCritterPopQuizResult(
      playerRef.current,
      collectibleId,
      isCorrect,
      getLocalDateKey(),
    );
    if (res.ok) commitPlayer(() => res.state);
    return res;
  };

  const handleCompleteLogicModule = (
    moduleId: LogicModuleId,
    correctCount: number,
    totalQuestions: number,
  ) => {
    const todayKeyNow = getLocalDateKey();
    const res = awardLogicModuleRewards(
      playerRef.current,
      moduleId,
      correctCount,
      totalQuestions,
      todayKeyNow,
    );
    const logicPassed = totalQuestions > 0 && correctCount / totalQuestions >= 0.6;
    const accuracyPct =
      totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
    const withHistory: PlayerState = {
      ...res.state,
      runHistory: [
        {
          id: `logic-${moduleId}-${Date.now().toString(36)}`,
          subjectId: 'math' as const,
          questSetId: `logic-${moduleId}`,
          questSetTitle: `Logic & Spatial: ${moduleId}`,
          tokensEarned: res.tokensAwarded,
          maxCombo: correctCount,
          accuracyPct,
          completedAt: new Date().toISOString(),
        },
        ...res.state.runHistory,
      ].slice(0, MAX_RUN_HISTORY),
    };
    const nextState = logicPassed
      ? recordAdventureStamp(withHistory, todayKeyNow, 'logic')
      : withHistory;
    commitPlayer(() => nextState);
    return { tokensAwarded: res.tokensAwarded, remainingDailyCap: res.remainingDailyCap };
  };

  const handleCompleteExploreUnit = (payload: ExploreUnitCompletionPayload) => {
    const todayKeyNow = getLocalDateKey();
    // Completing Stage 1 Mastery Queue guarantees all 4 sprint items are mastered (>= 4/6 = 66% >= 50%).
    const masteredCount = Math.max(payload.firstTryCorrect, Math.ceil(payload.totalQuestions * 0.5));
    const res = awardExploreUnitRewards(
      playerRef.current,
      payload.unitId,
      masteredCount,
      payload.totalQuestions,
      todayKeyNow,
    );
    const nowIso = new Date().toISOString();
    let updatedMastery = res.state.wordMastery;
    for (const outcome of payload.outcomes) {
      updatedMastery = recordWordOutcome(updatedMastery, {
        word: `explore:${payload.unitId}:${outcome.questionId}`,
        subjectId: 'chinese',
        tier: payload.tier,
        outcome: outcome.correct ? 'clean' : 'missed',
        nowIso,
      });
    }
    const accuracyPct = Math.round(
      (payload.firstTryCorrect / Math.max(1, payload.totalQuestions)) * 100,
    );
    const summary = {
      id: `explore-${Date.now()}`,
      subjectId: 'chinese' as const,
      questSetId: payload.unitId,
      questSetTitle: `${payload.domain === 'science' ? '自然' : '社會'}：${payload.unitTitle}`,
      tokensEarned: res.tokensAwarded,
      maxCombo: payload.firstTryCorrect,
      accuracyPct,
      completedAt: nowIso,
    };
    const withHistory: PlayerState = {
      ...res.state,
      wordMastery: updatedMastery,
      runHistory: [summary, ...res.state.runHistory].slice(0, MAX_RUN_HISTORY),
    };
    const withDaily = recordDailySubjectCompletion(withHistory, 'chinese', todayKeyNow);
    const stamped = recordAdventureStamp(withDaily, todayKeyNow, 'explore');
    commitPlayer(() => stamped);
    return {
      tokensAwarded: res.tokensAwarded,
      isFirstClear: res.isFirstClear,
      remainingDailyReplayCap: res.remainingDailyReplayCap,
    };
  };

  const handleCompleteMixedWarmup = (
    mode: MixedWarmupMode,
    outcomes: MixedWarmupOutcomeInput[],
  ) => {
    const todayKeyNow = getLocalDateKey();
    const res = awardMixedWarmupCompletion(
      playerRef.current,
      mode,
      outcomes,
      todayKeyNow,
    );
    const correctCount = outcomes.filter((o) => o.correct).length;
    const accuracyPct =
      outcomes.length > 0 ? Math.round((correctCount / outcomes.length) * 100) : 0;
    const withHistory: PlayerState =
      outcomes.length > 0
        ? {
            ...res.state,
            runHistory: [
              {
                id: `mixed-${mode}-${Date.now().toString(36)}`,
                subjectId: activeSubjectId,
                questSetId: `mixed-${mode}`,
                questSetTitle:
                  mode === 'mistake-clinic' ? 'Mistake Clinic' : '5-Min Daily Warm-Up',
                tokensEarned: res.tokensAwarded,
                maxCombo: correctCount,
                accuracyPct,
                completedAt: new Date().toISOString(),
              },
              ...res.state.runHistory,
            ].slice(0, MAX_RUN_HISTORY),
          }
        : res.state;
    const nextState = res.passed
      ? recordAdventureStamp(withHistory, todayKeyNow, 'warmup')
      : withHistory;
    commitPlayer(() => nextState);
    return {
      tokensAwarded: res.tokensAwarded,
      healedCount: res.healedCount,
      alreadyClaimedToday: res.alreadyClaimedToday,
      passed: res.passed,
    };
  };

  const handleClaimAdventureMilestone = (days: 3 | 5 | 7) => {
    const res = claimAdventureMilestone(playerRef.current, days, getLocalDateKey());
    if (res.tokensAwarded <= 0) {
      return { tokensAwarded: 0, unlockedDecorId: null };
    }
    commitPlayer(() => res.state);
    audioService.playChest();
    return { tokensAwarded: res.tokensAwarded, unlockedDecorId: res.unlockedDecorId };
  };

  const handleApplyAdventureMakeup = (targetDateKey: string) => {
    const res = applyAdventureMakeupStamp(playerRef.current, targetDateKey, getLocalDateKey());
    if (!res.applied) return false;
    commitPlayer(() => res.state);
    audioService.playToken();
    return true;
  };

  const handleCompleteEnglishRun = (payload: RunCompletionPayload) => {
    const wordsInSet =
      session?.kind === 'english-run' ? session.set.words.map((w) => w.word) : undefined;
    commitPlayer(
      (prev) =>
        completeQuestRun(prev, {
          subjectId: 'english',
          questSetId: payload.summary.questSetId,
          questSetTitle: payload.summary.questSetTitle,
          completionField: 'completedQuestSetIds',
          rawTokensEarned: payload.rawTokensEarned ?? payload.summary.tokensEarned,
          accuracyPct: payload.summary.accuracyPct,
          maxCombo: payload.summary.maxCombo,
          todayKey: getLocalDateKey(),
          existingSummary: payload.summary,
          wordOutcomes: payload.wordOutcomes.map((out) => ({ ...out, subjectId: 'english' })),
          wordsInSet,
          writingEntry: payload.writingEntry,
          isBossRematch: payload.summary.questSetId === 'en-tricky-rematch',
        }).state,
    );
  };

  const handleCompleteMathRun = (payload: MathCompletionPayload) => {
    commitPlayer(
      (prev) =>
        completeQuestRun(prev, {
          subjectId: 'math',
          kind: 'math',
          questSetId: payload.summary.questSetId,
          questSetTitle: payload.summary.questSetTitle,
          completionField: 'completedQuestSetIds',
          rawTokensEarned: payload.rawTokensEarned ?? payload.summary.tokensEarned,
          accuracyPct: payload.summary.accuracyPct,
          maxCombo: payload.summary.maxCombo,
          todayKey: getLocalDateKey(),
          existingSummary: payload.summary,
          wordOutcomes: payload.wordOutcomes.map((out) => ({ ...out, subjectId: 'math' })),
          isBossRematch: payload.summary.questSetId === 'math-tricky-rematch',
        }).state,
    );
  };

  const handleCompleteChineseRun = (payload: ChineseCompletionPayload) => {
    const wordsInSet =
      session?.kind === 'chinese-run' ? session.set.words.map((w) => w.word) : undefined;
    commitPlayer(
      (prev) =>
        completeQuestRun(prev, {
          subjectId: 'chinese',
          questSetId: payload.summary.questSetId,
          questSetTitle: payload.summary.questSetTitle,
          completionField: 'completedQuestSetIds',
          rawTokensEarned: payload.rawTokensEarned ?? payload.summary.tokensEarned,
          accuracyPct: payload.summary.accuracyPct,
          maxCombo: payload.summary.maxCombo,
          todayKey: getLocalDateKey(),
          existingSummary: payload.summary,
          wordOutcomes: payload.wordOutcomes.map((out) => ({ ...out, subjectId: 'chinese' })),
          wordsInSet,
          writingEntry: payload.writingEntry,
          isBossRematch: payload.summary.questSetId === 'zh-tricky-rematch',
        }).state,
    );
  };

  const handleCompletePlacement = (subjectId: SubjectId, recommendedTier: DifficultyTier) => {
    commitPlayer((prev) => {
      const prevDone =
        prev.subjectPlacementCompleted?.[subjectId] ??
        (subjectId === 'english' ? prev.placementCompleted : false);
      const bonus = prevDone ? 0 : PLACEMENT_BONUS_TOKENS;

      const nextTiers = {
        english: prev.subjectTiers?.english ?? prev.activeTier,
        math: prev.subjectTiers?.math ?? 2,
        chinese: prev.subjectTiers?.chinese ?? 2,
        [subjectId]: recommendedTier,
      };
      const nextCompleted = {
        english: prev.subjectPlacementCompleted?.english ?? prev.placementCompleted,
        math: prev.subjectPlacementCompleted?.math ?? false,
        chinese: prev.subjectPlacementCompleted?.chinese ?? false,
        [subjectId]: true,
      };

      return {
        ...prev,
        activeTier: nextTiers.english,
        subjectTiers: nextTiers,
        placementCompleted: nextCompleted.english,
        subjectPlacementCompleted: nextCompleted,
        tokens: prev.tokens + bonus,
      };
    });
  };

  const handleRecordPartialMastery = (
    subjectId: SubjectId,
    wordOutcomes: WordOutcomeInput[],
  ) => {
    if (wordOutcomes.length === 0) return;
    commitPlayer((prev) => {
      let nextMastery = prev.wordMastery;
      for (const out of wordOutcomes) {
        nextMastery = recordWordOutcome(nextMastery, { ...out, subjectId });
      }
      return { ...prev, wordMastery: nextMastery };
    });
  };

  const handleCompleteReadingRun = (payload: ReadingCompletionPayload) => {
    commitPlayer(
      (prev) =>
        completeQuestRun(prev, {
          subjectId: payload.summary.subjectId,
          questSetId: payload.summary.questSetId,
          questSetTitle: payload.summary.questSetTitle,
          completionField: 'completedQuestSetIds',
          rawTokensEarned: payload.rawTokensEarned ?? payload.summary.tokensEarned,
          accuracyPct: payload.summary.accuracyPct,
          maxCombo: payload.summary.maxCombo,
          todayKey: getLocalDateKey(),
          existingSummary: payload.summary,
        }).state,
    );
  };

  const handleCompleteChineseListening = (payload: ChineseListeningCompletionPayload) => {
    const accuracyPct =
      payload.totalCount > 0
        ? Math.round((payload.correctCount / payload.totalCount) * 100)
        : 0;
    commitPlayer(
      (prev) =>
        completeQuestRun(prev, {
          subjectId: 'chinese',
          questSetId: `zh-listening-t${payload.tier}`,
          questSetTitle: `聽音辨字特訓 (第 ${payload.tier} 階)`,
          rawTokensEarned: payload.rawTokensEarned,
          accuracyPct,
          maxCombo: payload.correctCount,
          todayKey: getLocalDateKey(),
          runIdPrefix: 'zh-listen',
          wordOutcomes: payload.wordOutcomes.map((out) => ({
            word: out.word,
            subjectId: 'chinese',
            tier: payload.tier,
            outcome: out.correct ? 'clean' : 'missed',
          })),
          markDailySubject: payload.correctCount > 0,
        }).state,
    );
    setSession(null);
  };

  const handleCompleteRadical = (payload: RadicalCompletionPayload) => {
    const wordsInSet =
      session?.kind === 'radical' ? session.family.items.map((it) => it.char) : undefined;
    commitPlayer(
      (prev) =>
        completeQuestRun(prev, {
          subjectId: 'chinese',
          questSetId: payload.familyId,
          questSetTitle: `部首工廠：${payload.familyTitle}`,
          completionField: 'completedRadicalIds',
          rawTokensEarned: payload.rawTokensEarned ?? payload.tokensEarned,
          accuracyPct: payload.accuracyPct,
          maxCombo: payload.masteredChars.filter((c) => c.firstTryCorrect).length,
          todayKey: getLocalDateKey(),
          runIdPrefix: 'zh-rad',
          wordsInSet,
          wordOutcomes: payload.masteredChars.map((ch) => ({
            word: ch.char,
            subjectId: 'chinese',
            tier: payload.tier,
            outcome: ch.firstTryCorrect ? 'clean' : 'missed',
          })),
        }).state,
    );
  };

  const handleCompleteChapterEpisode = (payload: ChapterEpisodeCompletionPayload) => {
    commitPlayer(
      (prev) =>
        completeQuestRun(prev, {
          subjectId: 'chinese',
          questSetId: payload.episodeId,
          questSetTitle: `章節小說：《${payload.seriesTitle}》第 ${payload.episodeNumber} 集`,
          completionField: 'completedChapterEpisodeIds',
          rawTokensEarned: payload.rawTokensEarned ?? payload.tokensEarned,
          accuracyPct: payload.accuracyPct,
          maxCombo: 3,
          todayKey: getLocalDateKey(),
          runIdPrefix: 'zh-chap',
        }).state,
    );
  };

  const handleClaimChapterSeriesChest = (series: ChapterSeries): boolean => {
    const res = claimChapterSeriesChest(
      playerRef.current,
      series.id,
      series.episodes.map((e) => e.id),
      CHAPTER_SERIES_CHEST_BONUS,
    );
    if (!res.ok) return false;
    commitPlayer(() => res.state);
    return true;
  };

  const handleCompleteMeasureIdiom = (payload: MeasureIdiomCompletionPayload) => {
    const wordsInSet =
      session?.kind === 'measure'
        ? session.set.questions.map((q) => q.targetAnswer)
        : undefined;
    commitPlayer(
      (prev) =>
        completeQuestRun(prev, {
          subjectId: 'chinese',
          questSetId: payload.setId,
          questSetTitle: `${payload.kind === 'measure' ? '量詞大作戰' : '易混詞成語'}：${payload.setTitle}`,
          completionField: 'completedMeasureIds',
          rawTokensEarned: payload.rawTokensEarned ?? payload.tokensEarned,
          accuracyPct: payload.accuracyPct,
          maxCombo: payload.maxCombo,
          todayKey: getLocalDateKey(),
          runIdPrefix: 'zh-meas',
          wordsInSet,
          wordOutcomes: payload.wordOutcomes.map((out) => ({
            word: out.word,
            subjectId: 'chinese',
            tier: payload.tier,
            outcome: out.firstTryCorrect ? 'clean' : 'missed',
          })),
        }).state,
    );
  };

  const handleClaimAchievement = (achievementId: string): boolean => {
    const res = claimAchievementReward(playerRef.current, achievementId);
    if (!res.ok) return false;
    commitPlayer(() => res.state);
    audioService.playChest();
    return true;
  };

  const handleCompleteEnglishRoot = (payload: EnglishRootCompletionPayload) => {
    const wordsInSet =
      session?.kind === 'english-root' ? session.family.items.map((it) => it.word) : undefined;
    commitPlayer(
      (prev) =>
        completeQuestRun(prev, {
          subjectId: 'english',
          questSetId: payload.familyId,
          questSetTitle: `Word Roots: ${payload.familyTitle}`,
          completionField: 'completedEnglishRootIds',
          rawTokensEarned: payload.rawTokensEarned ?? payload.tokensEarned,
          accuracyPct: payload.accuracyPct,
          maxCombo: payload.wordOutcomes.filter((o) => o.firstTryCorrect).length,
          todayKey: getLocalDateKey(),
          runIdPrefix: 'en-root',
          wordsInSet,
          wordOutcomes: payload.wordOutcomes.map((out) => ({
            word: out.word,
            subjectId: 'english',
            tier: payload.tier,
            outcome: out.firstTryCorrect ? 'clean' : 'missed',
          })),
        }).state,
    );
  };

  const handleCompleteGrammarRepair = (payload: GrammarRepairCompletionPayload) => {
    const wordsInSet =
      session?.kind === 'grammar'
        ? session.set.questions.map((q) => q.targetAnswer)
        : undefined;
    commitPlayer(
      (prev) =>
        completeQuestRun(prev, {
          subjectId: 'english',
          questSetId: payload.setId,
          questSetTitle: `Grammar Lab: ${payload.setTitle}`,
          completionField: 'completedGrammarIds',
          rawTokensEarned: payload.rawTokensEarned ?? payload.tokensEarned,
          accuracyPct: payload.accuracyPct,
          maxCombo: payload.maxCombo,
          todayKey: getLocalDateKey(),
          runIdPrefix: 'en-gram',
          wordsInSet,
          wordOutcomes: payload.wordOutcomes.map((out) => ({
            word: out.word,
            subjectId: 'english',
            tier: payload.tier,
            outcome: out.firstTryCorrect ? 'clean' : 'missed',
          })),
        }).state,
    );
  };

  const handleSetSpellingWordFlag = (word: string, flag: SpellingWordFlag | null) => {
    commitPlayer((prev) => setSpellingWordFlag(prev, word, flag));
  };

  const handleSetSpellingPreferredSessionSize = (size: SpellingDiagnosticSessionSize) => {
    commitPlayer((prev) => setSpellingPreferredSessionSize(prev, size));
  };

  const handleCompleteSpellingDiagnostic = (
    input: SpellingDiagnosticCompleteInput,
  ): SpellingDiagnosticRewardResult => {
    const today = getLocalDateKey();
    const nowIso = new Date().toISOString();
    const diagRes = recordSpellingDiagnosticSessionFromItems(playerRef.current, input.levelItems, {
      level: input.level,
      mode: input.mode,
      outcomes: input.outcomes,
      todayKey: today,
      nowIso,
    });

    const tier: DifficultyTier =
      input.level === 'three-bee' ? 4 : input.level === 'two-bee' ? 3 : 2;
    let nextMastery = diagRes.state.wordMastery;
    for (const out of input.outcomes) {
      nextMastery = recordWordOutcome(nextMastery, {
        word: out.word,
        subjectId: 'english',
        tier,
        outcome: out.firstTryCorrect ? 'clean' : 'missed',
        nowIso,
      });
    }

    const levelMeta = BEE_LEVEL_META[input.level];
    const summary = {
      id: `en-spell-diag-${Date.now().toString(36)}`,
      subjectId: 'english' as const,
      questSetId: `spelling-diag-${input.level}-${input.mode}`,
      questSetTitle: `Spelling ${levelMeta.label} ${input.mode === 'quick' ? 'Quick Check' : 'Full Sweep'} (${diagRes.correctCount}/${diagRes.totalCount})`,
      completedAt: nowIso,
      accuracyPct: diagRes.accuracyPct,
      maxCombo: diagRes.correctCount,
      tokensEarned: diagRes.totalTokensAwarded,
    };

    let nextState: PlayerState = {
      ...diagRes.state,
      wordMastery: nextMastery,
      runHistory: [summary, ...diagRes.state.runHistory].slice(0, MAX_RUN_HISTORY),
    };
    if (diagRes.accuracyPct >= 60 || diagRes.correctCount >= 5) {
      nextState = recordDailySubjectCompletion(nextState, 'english', today);
      nextState = recordAdventureStamp(nextState, today, 'english');
    }

    commitPlayer(() => nextState);
    return { ...diagRes, state: nextState };
  };

  const handleStartWeakDrillFromDiagnostic = (
    missedItems: SpellingItem[],
    level: SpellingBeeLevel,
  ) => {
    if (missedItems.length === 0) return;
    audioService.stopSpeech();
    const drillItems = missedItems.slice(0, 10);
    const levelMeta = BEE_LEVEL_META[level];
    setSession({
      kind: 'spelling',
      set: {
        id: SPELLING_FOCUS_REVIEW_SET_ID,
        tier: level === 'three-bee' ? 4 : level === 'two-bee' ? 3 : 2,
        beeLevel: level,
        title: `${levelMeta.label} Missed Words Review (${drillItems.length})`,
        subtitle: 'Practice your tricky words · Spell cleanly twice in a row to graduate!',
        badge: 'Weak-Word Drill',
        emblemCollectibleId: 'space-astro-corgi',
        items: drillItems,
      },
      initialMode: 'practice',
      initialStudyWarmup: false,
      returnTo: 'spelling-hub',
      runInstance: Date.now(),
    });
  };

  const handleStartSpellingFocusReview = (
    levelFilter: 'all' | SpellingBeeLevel,
    returnTo: 'spelling-hub' | 'spelling-study-list' = 'spelling-study-list',
  ) => {
    const seq = ++sessionLaunchSeqRef.current;
    void import('./subjects/english/spellingDiagnosticEngine')
      .then(({ buildNeedReviewFocusSet }) => {
        if (sessionLaunchSeqRef.current !== seq) return;
        const focusSet = buildNeedReviewFocusSet(playerRef.current, levelFilter, 8, Date.now());
        if (!focusSet) return;
        audioService.stopSpeech();
        setSession({
          kind: 'spelling',
          set: focusSet,
          initialMode: 'practice',
          initialStudyWarmup: false,
          returnTo,
          runInstance: Date.now(),
        });
      })
      .catch(() => {});
  };

  const handleStartSpellingSpotCheck = (
    levelFilter: 'all' | SpellingBeeLevel,
    returnTo: 'spelling-hub' | 'spelling-study-list' = 'spelling-study-list',
  ) => {
    const seq = ++sessionLaunchSeqRef.current;
    void import('./subjects/english/spellingDiagnosticEngine')
      .then(({ buildSelfKnownSpotCheckSet }) => {
        if (sessionLaunchSeqRef.current !== seq) return;
        const spotSet = buildSelfKnownSpotCheckSet(playerRef.current, levelFilter, 10, Date.now());
        if (!spotSet) return;
        audioService.stopSpeech();
        setSession({
          kind: 'spelling',
          set: spotSet,
          initialMode: 'stage',
          initialStudyWarmup: false,
          returnTo,
          runInstance: Date.now(),
        });
      })
      .catch(() => {});
  };

  const handleCompleteSpelling = (
    payload: SpellingBeeCompletionPayload,
  ): SpellingBeeCompletionResult => {
    const today = getLocalDateKey();
    const nowIso = new Date().toISOString();

    if (isDynamicSpellingDrillSetId(payload.setId)) {
      const source =
        payload.setId === SPELLING_FOCUS_REVIEW_SET_ID ? 'review-focus' : 'spot-check';
      const outcomeRes = applySpellingWordOutcomes(
        playerRef.current,
        payload.wordOutcomes,
        source,
        nowIso,
      );
      const firstTryCorrectCount = payload.wordOutcomes.filter((w) => w.firstTryCorrect).length;
      const drillRawTokens = calculateDiagnosticRawSessionTokens(
        firstTryCorrectCount,
        payload.wordOutcomes.length,
      );
      const cappedRes = awardCappedSpellingDiagnosticTokens(
        outcomeRes.state,
        drillRawTokens,
        today,
      );
      let nextMastery = cappedRes.state.wordMastery;
      for (const out of payload.wordOutcomes) {
        nextMastery = recordWordOutcome(nextMastery, {
          word: out.word,
          subjectId: 'english',
          tier: payload.tier,
          outcome: out.firstTryCorrect ? 'clean' : 'missed',
          nowIso,
        });
      }
      const summary = {
        id: `en-spell-drill-${Date.now().toString(36)}`,
        subjectId: 'english' as const,
        questSetId: payload.setId,
        questSetTitle: `Spelling Bee: ${payload.setTitle}`,
        completedAt: nowIso,
        accuracyPct: payload.accuracyPct,
        maxCombo: payload.wordOutcomes.filter((w) => w.firstTryCorrect).length,
        tokensEarned: cappedRes.tokensAwarded,
      };
      let nextState: PlayerState = {
        ...cappedRes.state,
        wordMastery: nextMastery,
        runHistory: [summary, ...cappedRes.state.runHistory].slice(0, MAX_RUN_HISTORY),
      };
      if (payload.accuracyPct >= 60) {
        nextState = recordDailySubjectCompletion(nextState, 'english', today);
        nextState = recordAdventureStamp(nextState, today, 'english');
      }
      commitPlayer(() => nextState);
      return {
        tokensAwarded: cappedRes.tokensAwarded,
        graduatedWords: outcomeRes.graduatedWords,
      };
    }

    const questRes = completeQuestRun(playerRef.current, {
      subjectId: 'english',
      questSetId: payload.setId,
      questSetTitle: `Spelling Bee: ${payload.setTitle}`,
      completionField: 'completedSpellingIds',
      rawTokensEarned: payload.rawTokensEarned ?? payload.tokensEarned,
      accuracyPct: payload.accuracyPct,
      maxCombo: payload.wordOutcomes.filter((w) => w.firstTryCorrect).length,
      todayKey: today,
      nowIso,
      runIdPrefix: 'en-spell',
      wordsInSet: payload.wordOutcomes.map((w) => w.word),
      wordOutcomes: payload.wordOutcomes.map((out) => ({
        word: out.word,
        subjectId: 'english',
        tier: payload.tier,
        outcome: out.firstTryCorrect ? 'clean' : 'missed',
      })),
    });
    const outcomeRes = applySpellingWordOutcomes(
      questRes.state,
      payload.wordOutcomes,
      'standard',
      nowIso,
    );
    commitPlayer(() => outcomeRes.state);
    return {
      tokensAwarded: questRes.awardedTokens,
      graduatedWords: outcomeRes.graduatedWords,
    };
  };

  const handleCompleteSpellOff = (
    payload: SpellOffCompletionPayload,
  ): SpellOffCompletionResult => {
    const today = getLocalDateKey();
    const nowIso = new Date().toISOString();
    const awarded = awardSpellOffRewards(
      playerRef.current,
      payload.correctCount,
      payload.bestStreak,
      today,
    );
    let nextState = awarded.state;
    if (payload.outcomes && payload.outcomes.length > 0) {
      const outcomeApplied = applySpellingWordOutcomes(
        nextState,
        payload.outcomes,
        'diagnostic',
        nowIso,
      );
      nextState = outcomeApplied.state;
      let nextMastery = nextState.wordMastery;
      for (const o of payload.outcomes) {
        nextMastery = recordWordOutcome(nextMastery, {
          word: o.word,
          subjectId: 'english',
          tier: getSubjectTier('english'),
          outcome: o.firstTryCorrect ? 'clean' : 'missed',
          nowIso,
        });
      }
      nextState = { ...nextState, wordMastery: nextMastery };
    }
    if (payload.correctCount >= 3) {
      nextState = recordDailySubjectCompletion(nextState, 'english', today);
      nextState = recordAdventureStamp(nextState, today, 'english');
    }
    if (payload.correctCount > 0 || payload.attemptedCount > 0) {
      const acc =
        payload.attemptedCount > 0
          ? Math.round((payload.correctCount / payload.attemptedCount) * 100)
          : 100;
      nextState = {
        ...nextState,
        runHistory: [
          {
            id: `spelloff-${Date.now().toString(36)}`,
            subjectId: 'english' as const,
            questSetId: `spell-off-${payload.tierFilter}`,
            questSetTitle: `90s Spell-Off (${payload.correctCount} words)`,
            completedAt: nowIso,
            accuracyPct: acc,
            maxCombo: payload.bestStreak,
            tokensEarned: awarded.tokensAwarded,
          },
          ...nextState.runHistory,
        ].slice(0, MAX_RUN_HISTORY),
      };
    }
    commitPlayer(() => nextState);
    return {
      tokensAwarded: awarded.tokensAwarded,
      remainingDailyCap: awarded.remainingDailyCap,
      isNewBest: awarded.isNewBest,
    };
  };

  const handleSaveCustomSpellingSet = (record: CustomSpellingSetRecord) => {
    commitPlayer((prev) => saveCustomSpellingSet(prev, record));
    setCustomSpellingOpen(false);
    const returnTo = session?.kind === 'spelling-hub' ? 'spelling-hub' : 'home';
    const seq = ++sessionLaunchSeqRef.current;
    void import('./subjects/english/spellingSets')
      .then(({ getSpellingItemLookup }) => {
        if (sessionLaunchSeqRef.current !== seq) return;
        const playable = customSpellingRecordToSet(record, getSpellingItemLookup());
        setSession({
          kind: 'spelling',
          set: playable,
          initialMode: 'practice',
          returnTo,
        });
      })
      .catch(() => {});
  };

  const handleDeleteCustomSpellingSet = (setId: string) => {
    commitPlayer((prev) => deleteCustomSpellingSet(prev, setId));
  };

  const handleCompleteEnglishChapterEpisode = (
    payload: EnglishChapterEpisodeCompletionPayload,
  ) => {
    commitPlayer(
      (prev) =>
        completeQuestRun(prev, {
          subjectId: 'english',
          questSetId: payload.episodeId,
          questSetTitle: `${payload.seriesTitle} Ch.${payload.episodeNumber}: ${payload.episodeTitle}`,
          completionField: 'completedEnglishChapterIds',
          rawTokensEarned: payload.rawTokensEarned ?? payload.tokensEarned,
          accuracyPct: payload.accuracyPct,
          maxCombo: 3,
          todayKey: getLocalDateKey(),
          runIdPrefix: 'en-ch',
        }).state,
    );
  };

  const handleClaimEnglishChapterChest = (series: EnglishChapterSeries): boolean => {
    const res = claimEnglishChapterSeriesChest(
      playerRef.current,
      series.id,
      series.episodes.map((e) => e.id),
      EN_CHAPTER_SERIES_CHEST_BONUS,
    );
    if (!res.ok) return false;
    commitPlayer(() => res.state);
    return true;
  };

  const handleCompleteMathFluency = (payload: FactFluencyCompletionPayload) => {
    const todayKeyNow = getLocalDateKey();
    const res = awardMathFluencyRewards(
      playerRef.current,
      payload.rawTokensEarned,
      todayKeyNow,
      payload.updatedMastery,
    );
    const acc = Math.round((payload.correctCount / Math.max(1, payload.totalCount)) * 100);
    const summary = {
      id: `math-ff-${Date.now()}`,
      subjectId: 'math' as const,
      questSetId: `math-fluency-${payload.mode}`,
      questSetTitle: `Fact Fluency Dojo (${payload.mode})`,
      tokensEarned: res.tokensAwarded,
      maxCombo: payload.correctCount,
      accuracyPct: acc,
      completedAt: new Date().toISOString(),
    };
    const withHistory: PlayerState = {
      ...res.state,
      runHistory: [summary, ...res.state.runHistory].slice(0, MAX_RUN_HISTORY),
    };
    const finalState =
      acc >= 50
        ? recordAdventureStamp(
            recordDailySubjectCompletion(withHistory, 'math', todayKeyNow),
            todayKeyNow,
            'math',
          )
        : withHistory;
    commitPlayer(() => finalState);
    return { tokensAwarded: res.tokensAwarded, remainingDailyCap: res.remainingDailyCap };
  };

  const handleCompleteBarModel = (payload: BarModelCompletionPayload) => {
    commitPlayer(
      (prev) =>
        completeQuestRun(prev, {
          subjectId: 'math',
          kind: 'math',
          questSetId: payload.unitId,
          questSetTitle: `Bar Model Lab: ${payload.unitTitle}`,
          completionField: 'completedBarModelIds',
          rawTokensEarned: payload.rawTokensEarned ?? payload.tokensEarned,
          accuracyPct: payload.accuracyPct,
          maxCombo: 4,
          todayKey: getLocalDateKey(),
          runIdPrefix: 'math-bm',
        }).state,
    );
  };

  const handleCompleteClockMeasure = (payload: ClockMeasureCompletionPayload) => {
    commitPlayer(
      (prev) =>
        completeQuestRun(prev, {
          subjectId: 'math',
          kind: 'math',
          questSetId: payload.unitId,
          questSetTitle: `Clock & Measure: ${payload.unitTitle}`,
          completionField: 'completedClockMeasureIds',
          rawTokensEarned: payload.rawTokensEarned ?? payload.tokensEarned,
          accuracyPct: payload.accuracyPct,
          maxCombo: 5,
          todayKey: getLocalDateKey(),
          runIdPrefix: 'math-cm',
          wordOutcomes: payload.wordOutcomes,
        }).state,
    );
  };

  const handleCompleteSentencePattern = (payload: SentencePatternCompletionPayload) => {
    commitPlayer(
      (prev) =>
        completeQuestRun(prev, {
          subjectId: 'chinese',
          questSetId: payload.setId,
          questSetTitle: `句型魔方：${payload.setTitle}`,
          completionField: 'completedSentencePatternIds',
          rawTokensEarned: payload.rawTokensEarned ?? payload.tokensEarned,
          accuracyPct: payload.accuracyPct,
          maxCombo: payload.maxCombo,
          todayKey: getLocalDateKey(),
          runIdPrefix: 'zh-sp',
        }).state,
    );
  };

  const handleCompleteLookAlike = (payload: LookAlikeCompletionPayload) => {
    commitPlayer(
      (prev) =>
        completeQuestRun(prev, {
          subjectId: 'chinese',
          questSetId: payload.setId,
          questSetTitle: payload.title,
          completionField: 'completedLookAlikeIds',
          rawTokensEarned: payload.rawTokensEarned,
          accuracyPct: Math.round(
            (payload.correctCount / Math.max(1, payload.totalQuestions)) * 100,
          ),
          maxCombo: payload.correctCount,
          todayKey: getLocalDateKey(),
          runIdPrefix: 'zh-la',
          wordsInSet: payload.wordOutcomes.map((w) => w.word),
          wordOutcomes: payload.wordOutcomes.map((out) => ({ ...out, subjectId: 'chinese' })),
        }).state,
    );
  };

  const handleCompleteFigurative = (payload: FigurativeCompletionPayload) => {
    commitPlayer(
      (prev) =>
        completeQuestRun(prev, {
          subjectId: 'english',
          questSetId: payload.setId,
          questSetTitle: payload.title,
          completionField: 'completedFigurativeIds',
          rawTokensEarned: payload.rawTokensEarned,
          accuracyPct: Math.round(
            (payload.correctCount / Math.max(1, payload.totalQuestions)) * 100,
          ),
          maxCombo: payload.correctCount,
          todayKey: getLocalDateKey(),
          runIdPrefix: 'en-fig',
          wordsInSet: payload.wordOutcomes.map((out) => out.word),
          wordOutcomes: payload.wordOutcomes.map((out) => ({
            word: out.word,
            subjectId: 'english',
            tier: out.tier,
            outcome: out.outcome,
          })),
        }).state,
    );
  };

  const handleSaveCustomSet = (record: CustomWordSetRecord) => {
    commitPlayer((prev) => ({
      ...prev,
      customWordSets: [record, ...prev.customWordSets].slice(0, 50),
    }));
    setImporterSubject(null);
    if (record.subjectId === 'chinese') {
      setSession({ kind: 'chinese-run', set: customChineseRecordToWordSet(record) });
    } else {
      setSession({ kind: 'english-run', set: customRecordToWordSet(record) });
    }
  };

  const handleDeleteCustomSet = (id: string) => {
    commitPlayer((prev) => ({
      ...prev,
      customWordSets: prev.customWordSets.filter((s) => s.id !== id),
    }));
  };

  const blitzDailyEarned =
    player.blitzDailyTokens?.dateKey === todayKey ? player.blitzDailyTokens.earned : 0;
  const mathFluencyDailyEarned =
    player.mathFluencyDailyTokens?.dateKey === todayKey
      ? player.mathFluencyDailyTokens.earned
      : 0;

  const getSubjectTier = (subj: SubjectId): DifficultyTier =>
    player.subjectTiers?.[subj] ?? (subj === 'english' ? player.activeTier : 2);

  const getSubjectPlacementCompleted = (subj: SubjectId): boolean =>
    player.subjectPlacementCompleted?.[subj] ??
    (subj === 'english' ? player.placementCompleted : false);

  const renderActiveSession = (active: ActiveSession): React.ReactNode => {
    const key = getSessionKey(active);
    const isAvatarShiny = Boolean(player.shinyVault?.[player.equippedCollectibleId]);

    switch (active.kind) {
      case 'parent':
        return (
          <ParentView
            key={key}
            player={player}
            onExit={clearActiveSession}
            onStartEnglishRun={(set) => setSession({ kind: 'english-run', set })}
            onStartChineseRun={(set) => setSession({ kind: 'chinese-run', set })}
            onStartSpellingSet={(set, initialMode) =>
              setSession({ kind: 'spelling', set, initialMode })
            }
            onOpenCustomImporter={(subj) => setImporterSubject(subj)}
            onDeleteCustomSet={handleDeleteCustomSet}
            onOpenCustomSpellingImporter={() => setCustomSpellingOpen(true)}
            onDeleteCustomSpellingSet={handleDeleteCustomSpellingSet}
            onSetParentPin={(pin) =>
              commitPlayer((prev) => {
                const next: PlayerState = { ...prev };
                if (pin && /^\d{4}$/.test(pin)) {
                  next.parentPinHash = hashParentPin(pin);
                } else {
                  delete next.parentPinHash;
                }
                return next;
              })
            }
            onUpdateWeeklyGoal={(goal) =>
              commitPlayer((prev) => ({ ...prev, weeklyGoal: goal }))
            }
            onUpdateWeeklyFocusTracks={(tracks) =>
              commitPlayer((prev) => {
                const cleaned = sanitizeFocusTracks(tracks);
                return {
                  ...prev,
                  weeklyFocusTracks: cleaned.length > 0 ? cleaned : undefined,
                };
              })
            }
            onRedeemWeeklyReward={(weekKey) =>
              commitPlayer((prev) => ({
                ...prev,
                weeklyGoal: {
                  enTarget: prev.weeklyGoal?.enTarget ?? 0,
                  zhTarget: prev.weeklyGoal?.zhTarget ?? 0,
                  mathTarget: prev.weeklyGoal?.mathTarget ?? 0,
                  rewardText: prev.weeklyGoal?.rewardText ?? '',
                  redeemedWeekKey: weekKey,
                },
              }))
            }
            onRecordBackup={() =>
              commitPlayer((prev) => ({ ...prev, lastBackupAt: new Date().toISOString() }))
            }
            onImportState={handleImportState}
            onChangeSpeechRateMode={(mode) =>
              commitPlayer((prev) => ({
                ...prev,
                speechRateMode: mode === 'slow' ? 'slow' : 'normal',
              }))
            }
          />
        );
      case 'reading':
        return (
          <ReadingRunView
            key={key}
            questSet={active.set}
            equippedCollectibleId={player.equippedCollectibleId}
            showZhuyin={showZhuyin}
            rewardPolicy={getQuestRewardPolicy(player, {
              questSetId: active.set.id,
              kind: 'static',
              subjectId: active.set.subjectId,
              todayKey,
            })}
            onToggleZhuyin={handleToggleZhuyin}
            onExit={clearActiveSession}
            onCompleteReading={handleCompleteReadingRun}
            onGoToMarket={goToMarket}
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
            getEpisodeRewardPolicy={(episodeId) =>
              getQuestRewardPolicy(player, {
                questSetId: episodeId,
                kind: 'static',
                subjectId: 'chinese',
                todayKey,
                completedIds: player.completedChapterEpisodeIds ?? [],
              })
            }
            onToggleZhuyin={handleToggleZhuyin}
            onCompleteEpisode={handleCompleteChapterEpisode}
            onClaimSeriesChest={handleClaimChapterSeriesChest}
            onExit={clearActiveSession}
            onGoToMarket={goToMarket}
          />
        );
      case 'logic-lab':
        return (
          <LogicLabView
            key={key}
            player={player}
            initialLang={activeSubjectId === 'chinese' ? 'zh' : 'en'}
            initialModuleId={active.initialModuleId}
            onCompleteModule={handleCompleteLogicModule}
            onExit={clearActiveSession}
            onGoToMarket={goToMarket}
            onActiveRunChange={setLabRunActive}
          />
        );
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
            onToggleZhuyin={handleToggleZhuyin}
            onCompleteUnit={handleCompleteExploreUnit}
            onExit={clearActiveSession}
            onGoToMarket={goToMarket}
            onActiveRunChange={setLabRunActive}
          />
        );
      case 'mixed-warmup':
        return (
          <MixedWarmupView
            key={key}
            mode={active.mode}
            player={player}
            showZhuyin={showZhuyin}
            onToggleZhuyin={handleToggleZhuyin}
            onComplete={handleCompleteMixedWarmup}
            onSwitchMode={(nextMode) => setSession({ kind: 'mixed-warmup', mode: nextMode })}
            onExit={clearActiveSession}
            onGoToMarket={goToMarket}
          />
        );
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
            onToggleZhuyin={handleToggleZhuyin}
            onCompleteTowerDefense={handleCompleteTowerDefense}
            onExit={clearActiveSession}
            onGoToMarket={goToMarket}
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
            onToggleZhuyin={handleToggleZhuyin}
            onCompleteBossBattle={handleCompleteBossBattle}
            onExit={clearActiveSession}
            onGoToMarket={goToMarket}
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
            onToggleZhuyin={handleToggleZhuyin}
            onCompleteFishing={handleCompleteFishing}
            onExit={clearActiveSession}
            onGoToMarket={goToMarket}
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
            onToggleZhuyin={handleToggleZhuyin}
            onCompleteCafe={handleCompleteCafe}
            onExit={clearActiveSession}
            onGoToMarket={goToMarket}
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
            onToggleZhuyin={handleToggleZhuyin}
            onCompleteBlitz={handleCompleteBlitz}
            onExit={clearActiveSession}
            onGoToMarket={goToMarket}
          />
        );
      case 'placement':
        if (active.subjectId === 'english') {
          return (
            <PlacementView
              key={key}
              equippedCollectibleId={player.equippedCollectibleId}
              alreadyCompleted={getSubjectPlacementCompleted('english')}
              onExit={clearActiveSession}
              onComplete={(tier) => handleCompletePlacement('english', tier)}
              onGoToMarket={goToMarket}
            />
          );
        }
        if (active.subjectId === 'math') {
          return (
            <MathPlacementView
              key={key}
              equippedCollectibleId={player.equippedCollectibleId}
              alreadyCompleted={getSubjectPlacementCompleted('math')}
              onExit={clearActiveSession}
              onComplete={(tier) => handleCompletePlacement('math', tier)}
              onGoToMarket={goToMarket}
            />
          );
        }
        return (
          <ChinesePlacementView
            key={key}
            equippedCollectibleId={player.equippedCollectibleId}
            alreadyCompleted={getSubjectPlacementCompleted('chinese')}
            showZhuyin={showZhuyin}
            onToggleZhuyin={handleToggleZhuyin}
            onExit={clearActiveSession}
            onComplete={(tier) => handleCompletePlacement('chinese', tier)}
            onGoToMarket={goToMarket}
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
              words: active.set.words.map((w) => w.word),
            })}
            onExit={clearActiveSession}
            onRecordPartialMastery={(outs) => handleRecordPartialMastery('english', outs)}
            onCompleteRun={handleCompleteEnglishRun}
            onGoToMarket={goToMarket}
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
            })}
            onExit={clearActiveSession}
            onRecordPartialMastery={(outs) => handleRecordPartialMastery('math', outs)}
            onCompleteRun={handleCompleteMathRun}
            onGoToMarket={goToMarket}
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
              words: active.set.words.map((w) => w.word),
            })}
            onToggleZhuyin={handleToggleZhuyin}
            onExit={clearActiveSession}
            onRecordPartialMastery={(outs) => handleRecordPartialMastery('chinese', outs)}
            onCompleteRun={handleCompleteChineseRun}
            onGoToMarket={goToMarket}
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
              completedIds: player.completedRadicalIds ?? [],
              words: active.family.items.map((it) => it.char),
            })}
            onToggleZhuyin={handleToggleZhuyin}
            onCompleteRadical={handleCompleteRadical}
            onExit={clearActiveSession}
            onGoToMarket={goToMarket}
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
              completedIds: player.completedMeasureIds ?? [],
              words: active.set.questions.map((q) => q.targetAnswer),
            })}
            onToggleZhuyin={handleToggleZhuyin}
            onComplete={handleCompleteMeasureIdiom}
            onExit={clearActiveSession}
            onGoToMarket={goToMarket}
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
              completedIds: player.completedEnglishRootIds ?? [],
              words: active.family.items.map((it) => it.word),
            })}
            onComplete={handleCompleteEnglishRoot}
            onExit={clearActiveSession}
            onGoToMarket={goToMarket}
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
              completedIds: player.completedGrammarIds ?? [],
              words: active.set.questions.map((q) => q.targetAnswer),
            })}
            onComplete={handleCompleteGrammarRepair}
            onExit={clearActiveSession}
            onGoToMarket={goToMarket}
          />
        );
      case 'spelling-hub':
        return (
          <SpellingHubView
            key={key}
            player={player}
            activeTier={player.activeTier}
            onStartSpellingSet={(set, initialMode) =>
              setSession({
                kind: 'spelling',
                set,
                initialMode,
                returnTo: 'spelling-hub',
              })
            }
            onOpenStudyList={() =>
              setSession({ kind: 'spelling-study-list', returnTo: 'spelling-hub' })
            }
            onOpenDiagnostic={(initialLevel = 'one-bee', initialMode = 'sweep') =>
              setSession({
                kind: 'spelling-diagnostic',
                initialLevel,
                initialMode,
                returnTo: 'spelling-hub',
              })
            }
            onStartFocusReview={(lvl) => handleStartSpellingFocusReview(lvl, 'spelling-hub')}
            onStartSpellOff={() =>
              setSession({ kind: 'spell-off', returnTo: 'spelling-hub' })
            }
            onOpenCustomImporter={() => setCustomSpellingOpen(true)}
            onDeleteCustomSet={handleDeleteCustomSpellingSet}
            onExit={clearActiveSession}
          />
        );
      case 'spelling-diagnostic': {
        const handleExitDiagnostic =
          active.returnTo === 'spelling-hub'
            ? () => setSession({ kind: 'spelling-hub' })
            : clearActiveSession;
        return (
          <SpellingDiagnosticView
            key={key}
            player={player}
            equippedCollectibleId={player.equippedCollectibleId}
            isAvatarShiny={isAvatarShiny}
            initialLevel={active.initialLevel}
            initialMode={active.initialMode}
            onChangePreferredSessionSize={handleSetSpellingPreferredSessionSize}
            onCompleteSession={handleCompleteSpellingDiagnostic}
            onStartWeakDrill={handleStartWeakDrillFromDiagnostic}
            onExit={handleExitDiagnostic}
            onGoToMarket={goToMarket}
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
            ? () => setSession({ kind: 'spelling-study-list', returnTo: 'spelling-hub' })
            : active.returnTo === 'spelling-hub'
              ? () => setSession({ kind: 'spelling-hub' })
              : clearActiveSession;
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
                  : 'Practice Mode (Daily 60-Token Drill Cap Reached)',
              zhBadgeLabel:
                remainingDiagCap > 0
                  ? `今日分級測驗＆複習還有 ${remainingDiagCap}/${SPELLING_DIAGNOSTIC_DAILY_TOKEN_CAP} 代幣額度`
                  : '今日分級測驗＆複習 60 代幣上限已領滿，可安心純練習！',
            }
          : getQuestRewardPolicy(player, {
              questSetId: active.set.id,
              kind: 'static',
              subjectId: 'english',
              todayKey,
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
            onComplete={handleCompleteSpelling}
            onExit={handleExitSpelling}
            onGoToMarket={goToMarket}
          />
        );
      }
      case 'spelling-study-list': {
        const handleExitStudyList =
          active.returnTo === 'spelling-hub'
            ? () => setSession({ kind: 'spelling-hub' })
            : clearActiveSession;
        return (
          <SpellingStudyListView
            key={key}
            completedSpellingIds={player.completedSpellingIds ?? []}
            wordMastery={player.wordMastery}
            customSpellingSets={player.customSpellingSets ?? []}
            spellingWordFlags={player.spellingWordFlags}
            spellingVerifiedWords={player.spellingVerifiedWords}
            onSetWordFlag={handleSetSpellingWordFlag}
            onStartFocusReview={(lvl) =>
              handleStartSpellingFocusReview(lvl, 'spelling-study-list')
            }
            onStartSpotCheck={(lvl) => handleStartSpellingSpotCheck(lvl, 'spelling-study-list')}
            onPracticeSet={(set, mode, startWithStudy = false) =>
              setSession({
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
            ? () => setSession({ kind: 'spelling-hub' })
            : clearActiveSession;
        return (
          <SpellOffView
            key={key}
            equippedCollectibleId={player.equippedCollectibleId}
            isAvatarShiny={isAvatarShiny}
            bestScore={player.bestSpellOffScore ?? 0}
            todayTokensEarned={getTodaySpellOffTokensEarned(player, todayKey)}
            onFinish={handleCompleteSpellOff}
            onExit={handleExitSpellOff}
            onGoToMarket={goToMarket}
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
                kind: 'static',
                subjectId: 'english',
                todayKey,
                completedIds: player.completedEnglishChapterIds ?? [],
              })
            }
            onCompleteEpisode={handleCompleteEnglishChapterEpisode}
            onClaimSeriesChest={handleClaimEnglishChapterChest}
            onExit={clearActiveSession}
            onGoToMarket={goToMarket}
          />
        );
      case 'math-fluency':
        return (
          <FactFluencyView
            key={key}
            factMastery={player.mathFactMastery}
            fluencyTokensToday={mathFluencyDailyEarned}
            onComplete={handleCompleteMathFluency}
            onExit={clearActiveSession}
            onGoToMarket={goToMarket}
          />
        );
      case 'bar-model':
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
              completedIds: player.completedBarModelIds ?? [],
            })}
            onComplete={handleCompleteBarModel}
            onExit={clearActiveSession}
            onGoToMarket={goToMarket}
          />
        );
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
              completedIds: player.completedClockMeasureIds ?? [],
            })}
            onComplete={handleCompleteClockMeasure}
            onExit={clearActiveSession}
            onGoToMarket={goToMarket}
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
              completedIds: player.completedSentencePatternIds ?? [],
            })}
            onToggleZhuyin={handleToggleZhuyin}
            onComplete={handleCompleteSentencePattern}
            onExit={clearActiveSession}
            onGoToMarket={goToMarket}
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
              completedIds: player.completedLookAlikeIds ?? [],
              words: active.set.questions.map((q) => q.targetChar),
            })}
            onToggleZhuyin={handleToggleZhuyin}
            onComplete={handleCompleteLookAlike}
            onExit={clearActiveSession}
            onGoToMarket={goToMarket}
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
              completedIds: player.completedFigurativeIds ?? [],
              words: active.set.questions.map(
                (q) => q.highlightPhrase?.trim() || q.choices[q.correctIndex],
              ),
            })}
            onComplete={handleCompleteFigurative}
            onExit={clearActiveSession}
            onGoToMarket={goToMarket}
          />
        );
      case 'zh-listening': {
        const zhTier = getSubjectTier('chinese');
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
            })}
            onToggleZhuyin={handleToggleZhuyin}
            onExit={clearActiveSession}
            onComplete={handleCompleteChineseListening}
          />
        );
      }
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-[100dvh] flex flex-col bg-[#FAF7F2] text-[#1C1917]">
        <TopBar
          player={player}
          activeTab={activeTab}
          activeSubjectId={activeSubjectId}
          hideMobileNav={inActiveSession}
          onSelectTab={(tab) => {
            const tabLabels: Record<NavTab, string> = {
              quests: '首頁關卡',
              market: '盲盒商店',
              vault: 'Vault 圖鑑',
              writing: '學習進度',
            };
            runGuardedNavigation(tabLabels[tab], () => {
              clearActiveSession();
              setActiveTab(tab);
            });
          }}
          onSelectSubject={(subj) =>
            runGuardedNavigation('切換學科', () => handleSelectSubject(subj))
          }
          onToggleMute={() => commitPlayer((prev) => ({ ...prev, muted: !prev.muted }))}
          onRenamePlayer={(displayName) => commitPlayer((prev) => ({ ...prev, displayName }))}
          onOpenParent={() =>
            runGuardedNavigation('家長檢視室', () => {
              audioService.stopSpeech();
              setSession({ kind: 'parent' });
            })
          }
        />

        {storageWarning && (
          <div
            role="alert"
            data-testid="storage-warning-banner"
            className="border-b-2 border-[#FCA5A5] bg-[#FFF1F2] px-4 py-2.5 text-xs sm:text-sm font-extrabold text-[#9F1239]"
          >
            <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2">
              <span>⚠️ {storageWarning}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleEmergencyExport}
                  className="qv-btn min-h-[36px] rounded-xl border-2 border-[#1C1917] bg-white px-3 py-1 text-xs font-extrabold text-[#1C1917]"
                >
                  匯出備份檔
                </button>
                <button
                  type="button"
                  onClick={() => setStorageWarning(null)}
                  className="qv-btn min-h-[36px] rounded-xl border border-[#FECDD3] bg-white/80 px-2.5 py-1 text-xs font-bold text-[#9F1239]"
                >
                  知道了
                </button>
              </div>
            </div>
          </div>
        )}

        <main
          className={`mx-auto w-full max-w-5xl flex-1 px-4 pt-5 sm:px-6 sm:pt-6 ${
            inActiveSession ? 'pb-8' : 'pb-24 lg:pb-12'
          }`}
        >
          <Suspense fallback={<ViewLoadingFallback />}>
            {session ? (
              renderActiveSession(session)
            ) : activeTab === 'quests' ? (
              <HomeView
                player={player}
                activeSubjectId={activeSubjectId}
                activeTier={activeTier}
                placementCompleted={placementCompleted}
                showZhuyin={showZhuyin}
                onSelectSubject={handleSelectSubject}
                onSelectTier={handleSelectTier}
                onToggleZhuyin={handleToggleZhuyin}
                onStartPlacement={() =>
                  setSession({ kind: 'placement', subjectId: activeSubjectId })
                }
                onStartBlitz={(subjectId) => setSession({ kind: 'blitz', subjectId })}
                onStartCafe={(subjectId) => setSession({ kind: 'cafe', subjectId })}
                onStartFishing={(subjectId) => setSession({ kind: 'fishing', subjectId })}
                onStartBossBattle={(subjectId) => setSession({ kind: 'boss', subjectId })}
                onStartTowerDefense={(subjectId) => setSession({ kind: 'tower', subjectId })}
                onOpenLogicLab={(moduleId) => setSession({ kind: 'logic-lab', initialModuleId: moduleId })}
                onOpenExploreLab={(opts) =>
                  setSession({
                    kind: 'explore-lab',
                    initialDomain: opts?.domain ?? 'science',
                    initialUnitId: opts?.unitId,
                  })
                }
                onOpenSpellingHub={() => setSession({ kind: 'spelling-hub' })}
                onOpenMixedWarmup={(mode) => setSession({ kind: 'mixed-warmup', mode })}
                onClaimDailyQuest={handleClaimDailyQuest}
                onStartEnglishRun={(set) => setSession({ kind: 'english-run', set })}
                onStartEnglishRootFamily={(family) => setSession({ kind: 'english-root', family })}
                onStartGrammarRepairSet={(set) => setSession({ kind: 'grammar', set })}
                onStartEnglishChapterSeries={(series) =>
                  setSession({ kind: 'en-chapter', series })
                }
                onStartFigurativeSet={(set) => setSession({ kind: 'figurative', set })}
                onStartMathRun={(set) => setSession({ kind: 'math-run', set })}
                onStartFactFluency={() => setSession({ kind: 'math-fluency' })}
                onStartBarModelUnit={(unit) => setSession({ kind: 'bar-model', unit })}
                onStartClockMeasureUnit={(unit) => setSession({ kind: 'clock-measure', unit })}
                onStartChineseRun={(set) => setSession({ kind: 'chinese-run', set })}
                onStartChineseListening={() => setSession({ kind: 'zh-listening' })}
                onStartRadicalFamily={(family) => setSession({ kind: 'radical', family })}
                onStartMeasureIdiomSet={(set) => setSession({ kind: 'measure', set })}
                onStartSentencePatternSet={(set) =>
                  setSession({ kind: 'sentence-pattern', set })
                }
                onStartLookAlikeSet={(set) => setSession({ kind: 'look-alike', set })}
                onStartChapterSeries={(series) => setSession({ kind: 'zh-chapter', series })}
                onStartReadingRun={(set) => setSession({ kind: 'reading', set })}
                onOpenCustomImporter={(subj) => setImporterSubject(subj)}
                onDeleteCustomSet={handleDeleteCustomSet}
                onGoToMarket={() => setActiveTab('market')}
                onClearWishlistPack={() => {
                  commitPlayer((prev) => setPinnedWishlistPack(prev, undefined));
                  audioService.playToken();
                }}
                onClaimAdventureMilestone={handleClaimAdventureMilestone}
                onApplyAdventureMakeup={handleApplyAdventureMakeup}
                onGoToProgress={() => setActiveTab('writing')}
              />
            ) : activeTab === 'market' ? (
              <MarketView
                player={player}
                onOpenPack={handleOpenPack}
                onOpenPackMulti={handleOpenPackMulti}
                onClaimPackCompletion={handleClaimPackCompletion}
                onGoToQuests={() => setActiveTab('quests')}
                onToggleWishlistPack={handleToggleWishlistPack}
              />
            ) : activeTab === 'vault' ? (
              <VaultView
                player={player}
                showZhuyin={showZhuyin}
                onToggleZhuyin={handleToggleZhuyin}
                onEquipAvatar={handleEquipAvatar}
                onSellDuplicate={handleSellDuplicate}
                onCraftShiny={handleCraftShiny}
                onMeltForStarDust={handleMeltForStarDust}
                onWishUnlock={handleWishUnlock}
                onFuseFiveUp={handleFuseFiveUp}
                onToggleFavorite={handleToggleFavorite}
                onClaimAchievement={handleClaimAchievement}
                onUpdateRoomTheme={handleUpdateRoomTheme}
                onPlaceRoomCritter={handlePlaceRoomCritter}
                onToggleRoomDecor={handleToggleRoomDecor}
                onToggleCozyLights={handleToggleCozyLights}
                onPetCritter={handlePetCritter}
                onFeedCritterTreat={handleFeedCritterTreat}
                onAnswerRoomPopQuiz={handleAnswerRoomPopQuiz}
              />
            ) : (
              <WritingLogView
                player={player}
                activeSubjectId={activeSubjectId}
                onSelectSubject={(subj) =>
                  commitPlayer((prev) => ({ ...prev, activeSubjectId: subj }))
                }
                onImportState={handleImportState}
                onRecordBackup={() =>
                  commitPlayer((prev) => ({ ...prev, lastBackupAt: new Date().toISOString() }))
                }
                onChangeSpeechRateMode={(mode) =>
                  commitPlayer((prev) => ({
                    ...prev,
                    speechRateMode: mode === 'slow' ? 'slow' : 'normal',
                  }))
                }
                onStartEnglishRun={(set) => setSession({ kind: 'english-run', set })}
                onStartMathRun={(set) => setSession({ kind: 'math-run', set })}
                onStartChineseRun={(set) => setSession({ kind: 'chinese-run', set })}
                onGoToQuests={() => setActiveTab('quests')}
              />
            )}
          </Suspense>
        </main>

        <PackOpeningModal
          pull={activePull}
          multiPull={activeMultiPull}
          tokensRemaining={player.tokens}
          isEquipped={
            Boolean(activePull) &&
            player.equippedCollectibleId === activePull?.collectible.id
          }
          isShiny={Boolean(activePull && player.shinyVault?.[activePull.collectible.id])}
          onClose={() => {
            setActivePull(null);
            setActiveMultiPull(null);
          }}
          onOpenAnother={handleOpenPack}
          onOpenMulti={handleOpenPackMulti}
          onEquip={handleEquipAvatar}
          onSellDuplicate={handleSellDuplicate}
          onMeltDuplicate={handleMeltForStarDust}
          onCraftShiny={handleCraftShiny}
          onMeltAllDupes={handleMeltAllDupes}
        />

        {importerSubject && (
          <Suspense fallback={null}>
            <CustomWordSetDrawer
              open={Boolean(importerSubject)}
              subjectId={importerSubject}
              onClose={() => setImporterSubject(null)}
              onSaveAndPlay={handleSaveCustomSet}
            />
          </Suspense>
        )}

        {customSpellingOpen && (
          <Suspense fallback={null}>
            <CustomSpellingModal
              open={customSpellingOpen}
              onClose={() => setCustomSpellingOpen(false)}
              onSaveAndPlay={handleSaveCustomSpellingSet}
            />
          </Suspense>
        )}

        {pendingNavAction && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Confirm leaving active quest"
            data-testid="confirm-leave-session-modal"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-4"
            onClick={() => setPendingNavAction(null)}
          >
            <div
              ref={confirmLeaveDialogRef}
              tabIndex={-1}
              className="qv-surface w-full max-w-sm rounded-3xl border-2 border-[#1C1917] bg-white p-6 space-y-4 shadow-xl focus:outline-none"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="space-y-1.5">
                <h2 className="font-display text-lg font-extrabold text-[#1C1917]">
                  Leave this quest? 要先離開目前關卡嗎？
                </h2>
                <p className="text-sm font-semibold text-[#57534E] leading-relaxed">
                  你正在挑戰中，現在前往「{pendingNavAction.destinationLabel}」會遺失這一回合尚未結算的進度喔！
                </p>
              </div>
              <div className="flex flex-wrap justify-end gap-2.5">
                <button
                  type="button"
                  data-testid="confirm-leave-stay-btn"
                  onClick={() => setPendingNavAction(null)}
                  className="qv-btn min-h-[44px] rounded-2xl border-2 border-[#1C1917] bg-[#2563EB] px-4 py-2 font-display text-sm font-extrabold text-white"
                >
                  繼續挑戰 Keep Playing
                </button>
                <button
                  type="button"
                  data-testid="confirm-leave-proceed-btn"
                  onClick={() => {
                    const action = pendingNavAction.run;
                    setPendingNavAction(null);
                    action();
                  }}
                  className="qv-btn min-h-[44px] rounded-2xl border-2 border-[#1C1917] bg-white px-4 py-2 font-display text-sm font-extrabold text-[#BE123C]"
                >
                  離開 Leave
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </MotionConfig>
  );
};

export default App;
