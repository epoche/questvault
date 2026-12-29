import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { claimAchievementReward } from './core/achievements';
import {
  applyAdventureMakeupStamp,
  claimAdventureMilestone,
  recordAdventureStamp,
} from './core/adventureMap';
import { hashParentPin, hashParentRecoveryPhrase } from './core/playerHelpers';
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
  awardFishingSessionRewards,
  awardMathFluencyRewards,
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
  meltDuplicateForStarDust,
  openMysteryPack,
  openMysteryPackMulti,
  PACK_MULTI_OPEN_COUNT,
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
import { recordWordOutcome, type WordOutcomeInput } from './core/mastery';
import type { MixedWarmupMode } from './core/clinicCount';
import { getPackById } from './core/packs';
import {
  applyArcadeClosedLoop,
  applyExploreUnitCompletion,
  applyLogicModuleCompletion,
  applyMixedWarmupCompletion,
  type LogicCompletionMeta,
} from './core/playerActions';
import {
  applyTestOutOutcome,
  completeQuestRun,
  consumeTestOutAttempt,
  type TestOutOutcomeInput,
} from './core/questCompletion';
import { appendRunsWithArchive } from './core/dailyLedger';
import {
  createLocalStorageRepository,
  exportPlayerStateJson,
  MAX_RUN_HISTORY,
  mergePreservedLocalSecurity,
  saveRollbackSnapshot,
} from './core/repository';
import { removeSoloCheckFromPlayer } from './core/soloCheck';
import {
  acknowledgeParentVerifiedBonus,
  completeDelayedRecallReview,
  completeExternalLessonCheckIn,
  applyRecommendedPacesToCourses,
  deleteExternalCourseTrack,
  markExternalLessonsPriorCompletedUpTo,
  removeLessonFromCourseTrack,
  reviewExternalLessonByParent,
  setCourseAllPriorCompleted,
  setReturnTaiwanBlueprint,
  setReturnTaiwanTargetDate,
  togglePriorCompletedExternalLesson,
  toggleSkipExternalLesson,
  updateExternalCoursePace,
  renameExternalLesson,
  updateExternalLessonVerification,
  upsertExternalCourseTrack,
} from './core/externalCourses';
import { setWeeklyReportEmailConfig } from './core/weeklyReport';
import type {
  CustomExamQuestion,
  ExamQuestion,
  OralGradeValue,
  WeeklyExamConfig,
} from './core/exam/examTypes';
import {
  addCustomExamQuestions,
  applyParentOralGrades,
  deleteCustomExamQuestion,
  recordWeeklyMistakeEvents,
  settlePreExamReviewPaper,
  settleWeeklyOfficialExam,
  setWeeklyExamConfig,
  type ExamAnswerOutcome,
  type SettleOfficialExamResult,
} from './core/exam/weeklyExamLedger';
import {
  claimDailyMissionChest,
  deleteWeeklySchedule,
  saveWeeklySchedule,
  setScheduleRolloverPolicy,
  setSubjectBaselineTier,
  toggleDeferScheduleItemToWeekend,
  verifyDailyMissionChestEligibility,
} from './core/weeklySchedule';
import type {
  Collectible,
  CritterRoomThemeId,
  CustomSpellingSetRecord,
  CustomWordSetRecord,
  DifficultyTier,
  ExternalCourseTrack,
  ExternalCustomFlashcard,
  PackId,
  PlayerState,
  Rarity,
  SpellingDiagnosticSessionSize,
  SpellingWordFlag,
  SubjectId,
  WeeklySchedule,
} from './core/types';
import type { ChapterSeries } from './subjects/chinese/chapterStories';
import { customChineseRecordToWordSet } from './subjects/chinese/chineseCustomParser';
import { customRecordToWordSet } from './subjects/english/customParser';
import type { EnglishChapterSeries } from './subjects/english/englishChapterStories';
import {
  applySpellingWordOutcomes,
  awardCappedSpellingDiagnosticTokens,
  calculateDiagnosticRawSessionTokens,
  isDynamicSpellingDrillSetId,
  recordSpellingDiagnosticSessionFromItems,
  setSpellingPreferredSessionSize,
  setSpellingWordFlag,
  SPELLING_FOCUS_REVIEW_SET_ID,
  type SpellingDiagnosticRewardResult,
} from './subjects/english/spellingStateHelpers';
import { BEE_LEVEL_META, type SpellingBeeLevel } from './subjects/english/spellingOrigins';
import {
  customSpellingRecordToSet,
  type SpellingItem,
} from './subjects/english/spellingTypes';
import type { LogicModuleId } from './subjects/logic/logicTypes';
import {
  ConfirmOpenPackModal,
  type PendingPackOpenRequest,
} from './ui/components/ConfirmOpenPackModal';
import {
  PackOpeningModal,
  type MultiPackPullViewData,
  type PackPullViewData,
} from './ui/components/PackOpeningModal';
import { type NavTab, TopBar } from './ui/components/TopBar';
import { useDialogA11y } from './ui/hooks/useDialogA11y';
import {
  SessionRouter,
  type ActiveSession,
  type SessionRouterHandlers,
} from './ui/SessionRouter';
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
} from './ui/views/SpellingBeeView';
import type { SpellingDiagnosticCompleteInput } from './ui/views/SpellingDiagnosticView';
import type {
  SpellOffCompletionPayload,
  SpellOffCompletionResult,
} from './ui/views/SpellOffView';
import type { TowerDefenseCompletionPayload } from './ui/views/TowerDefenseView';

export type { ActiveSession };

// Lazy-loaded top-level tabs and modals kept outside SessionRouter
const MarketView = lazy(() =>
  import('./ui/views/MarketView').then((m) => ({ default: m.MarketView })),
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
const TestOutModal = lazy(() =>
  import('./ui/components/TestOutModal').then((m) => ({ default: m.TestOutModal })),
);
const ExternalLessonCheckInModal = lazy(() =>
  import('./ui/components/ExternalLessonCheckInModal').then((m) => ({
    default: m.ExternalLessonCheckInModal,
  })),
);
const DelayedRecallModal = lazy(() =>
  import('./ui/components/DelayedRecallModal').then((m) => ({ default: m.DelayedRecallModal })),
);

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
  const [pendingPackOpen, setPendingPackOpen] = useState<PendingPackOpenRequest | null>(null);
  const pendingPackOpenRef = useRef<PendingPackOpenRequest | null>(null);
  const setPendingPackOpenSynced = useCallback((next: PendingPackOpenRequest | null) => {
    pendingPackOpenRef.current = next;
    setPendingPackOpen(next);
  }, []);
  const [importerSubject, setImporterSubject] = useState<'english' | 'chinese' | null>(null);
  const [customSpellingOpen, setCustomSpellingOpen] = useState(false);
  const [testOutQuestId, setTestOutQuestId] = useState<string | null>(null);
  const [externalCheckInTarget, setExternalCheckInTarget] = useState<{
    courseId: string;
    lessonId: string;
  } | null>(null);
  const [delayedRecallId, setDelayedRecallId] = useState<string | null>(null);
  const [storageWarning, setStorageWarning] = useState<string | null>(() => {
    const diag = repository.getDiagnostics?.();
    if (diag?.recoveredFromRollback) {
      return '偵測到本機存檔異常，已自動從上一份備份快照還原進度；建議立即至家長檢視室匯出 JSON 備份！';
    }
    if (diag?.corruptRawBackup) {
      return '偵測到本機存檔格式異常，為避免覆蓋舊紀錄已暫停自動寫入；請先下載緊急備份，再由家長室還原。';
    }
    return null;
  });
  const [labRunActive, setLabRunActive] = useState(false);
  const [pendingNavAction, setPendingNavAction] = useState<{
    destinationLabel: string;
    run: () => void;
  } | null>(null);

  // Request durable browser storage on supported browsers (mitigates iOS/Safari eviction)
  useEffect(() => {
    try {
      const storageMgr = typeof navigator !== 'undefined' ? navigator.storage : undefined;
      if (storageMgr && typeof storageMgr.persist === 'function') {
        void storageMgr.persist().catch(() => {});
      }
    } catch {
      // Ignore unsupported storage.persist
    }
  }, []);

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
    ((session.kind !== 'explore-lab' &&
      session.kind !== 'logic-lab' &&
      session.kind !== 'weekly-exam') ||
      labRunActive);

  useEffect(() => {
    if (
      session?.kind !== 'explore-lab' &&
      session?.kind !== 'logic-lab' &&
      session?.kind !== 'weekly-exam'
    ) {
      setLabRunActive(false);
    }
  }, [session?.kind]);

  const confirmLeaveDialogRef = useDialogA11y<HTMLDivElement>({
    open: Boolean(pendingNavAction),
    onClose: () => setPendingNavAction(null),
  });

  const skipNextSaveRef = useRef(false);
  const pendingSaveTimerRef = useRef<number | null>(null);

  const persistNow = useCallback(
    (stateToSave: PlayerState) => {
      const saveRes = repository.save(stateToSave);
      if (!saveRes.ok) {
        setStorageWarning(saveRes.error);
      } else if (saveRes.compacted) {
        if (saveRes.compactedState) {
          skipNextSaveRef.current = true;
          playerRef.current = saveRes.compactedState;
          setPlayer(saveRes.compactedState);
        }
        setStorageWarning(
          '本機瀏覽器空間接近上限，已自動壓縮較舊紀錄至每日統計摘要；建議立即至家長檢視室匯出 JSON 備份！',
        );
      } else {
        setStorageWarning((prev) => (prev ? null : prev));
      }
    },
    [repository],
  );

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      return;
    }
    if (pendingSaveTimerRef.current !== null) {
      window.clearTimeout(pendingSaveTimerRef.current);
    }
    pendingSaveTimerRef.current = window.setTimeout(() => {
      pendingSaveTimerRef.current = null;
      persistNow(playerRef.current);
    }, 80);
    return () => {
      if (pendingSaveTimerRef.current !== null) {
        window.clearTimeout(pendingSaveTimerRef.current);
        pendingSaveTimerRef.current = null;
      }
    };
  }, [player, persistNow]);

  useEffect(() => {
    const flushPendingSave = () => {
      if (pendingSaveTimerRef.current !== null) {
        window.clearTimeout(pendingSaveTimerRef.current);
        pendingSaveTimerRef.current = null;
        persistNow(playerRef.current);
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flushPendingSave();
    };
    window.addEventListener('pagehide', flushPendingSave);
    window.addEventListener('beforeunload', flushPendingSave);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      flushPendingSave();
      window.removeEventListener('pagehide', flushPendingSave);
      window.removeEventListener('beforeunload', flushPendingSave);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [persistNow]);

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
    setPendingPackOpenSynced(null);
    setSession(null);
  }, [setPendingPackOpenSynced]);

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
      setPendingPackOpenSynced(null);
      repository.clearCorruptLock?.();
      saveRollbackSnapshot(playerRef.current);
      const merged = commitPlayer((prev) => mergePreservedLocalSecurity(prev, incomingState));
      persistNow(merged);
    },
    [commitPlayer, persistNow, repository, setPendingPackOpenSynced],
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
    setPendingPackOpenSynced(null);
    setSession(null);
    setActiveTab('market');
  }, [setPendingPackOpenSynced]);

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
      const prevSubjTier: DifficultyTier =
        prev.subjectTiers?.[subj] ?? (subj === 'english' ? prev.activeTier : 2);
      const nextBaselineTiers =
        prev.subjectBaselineTiers?.[subj] !== undefined
          ? prev.subjectBaselineTiers
          : {
              ...(prev.subjectBaselineTiers ?? {}),
              [subj]: prevSubjTier,
            };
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
        subjectBaselineTiers: nextBaselineTiers,
      };
    });
  };

  const handleToggleZhuyin = () => {
    commitPlayer((prev) => ({ ...prev, showZhuyin: !prev.showZhuyin }));
  };

  const handleToggleChildUiLanguage = () => {
    commitPlayer((prev) => ({
      ...prev,
      childUiLanguage: prev.childUiLanguage === 'zh-TW' ? 'en-bilingual' : 'zh-TW',
    }));
  };

  const executeOpenPack = (packId: PackId) => {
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

  const executeOpenPackMulti = (packId: PackId) => {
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

  const requestOpenPack = (packId: PackId) => {
    const pack = getPackById(packId);
    if (!pack || playerRef.current.tokens < pack.cost) return;
    audioService.stopSpeech();
    setPendingPackOpenSynced({ packId, count: 1 });
  };

  const requestOpenPackMulti = (packId: PackId) => {
    const pack = getPackById(packId);
    if (!pack || playerRef.current.tokens < pack.cost * PACK_MULTI_OPEN_COUNT) return;
    audioService.stopSpeech();
    setPendingPackOpenSynced({ packId, count: PACK_MULTI_OPEN_COUNT });
  };

  const handleConfirmOpenPack = (req: PendingPackOpenRequest) => {
    if (pendingPackOpenRef.current !== req) return;
    setPendingPackOpenSynced(null);
    if (req.count > 1) {
      executeOpenPackMulti(req.packId);
    } else {
      executeOpenPack(req.packId);
    }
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

  const handleCompleteBlitz = (payload: BlitzCompletionPayload) => {
    const playedTier =
      playerRef.current.subjectTiers?.[payload.subjectId] ?? playerRef.current.activeTier;
    const res = awardBlitzSessionRewards(
      playerRef.current,
      payload.subjectId,
      payload.score,
      payload.rawTokensEarned,
      getLocalDateKey(),
      playedTier,
    );
    const closed = applyArcadeClosedLoop(res.state, {
      subjectId: payload.subjectId,
      questSetId: `arcade-blitz-${payload.subjectId}`,
      questSetTitle: 'Arcade: Endless Blitz',
      correctCount: payload.correctCount,
      attemptsCount: payload.attemptsCount,
      bestStreak: payload.bestStreak,
      tokensEarned: res.tokensAwarded,
      wordOutcomes: payload.wordOutcomes,
    });
    commitPlayer(() => closed);
    return { tokensAwarded: res.tokensAwarded, remainingDailyCap: res.remainingDailyCap };
  };

  const handleCompleteCafe = (payload: CafeCompletionPayload) => {
    const playedTier =
      playerRef.current.subjectTiers?.[payload.subjectId] ?? playerRef.current.activeTier;
    const res = awardCafeSessionRewards(
      playerRef.current,
      payload.subjectId,
      payload.coinsScore,
      payload.rawTokensEarned,
      getLocalDateKey(),
      playedTier,
    );
    const closed = applyArcadeClosedLoop(res.state, {
      subjectId: payload.subjectId,
      questSetId: `arcade-cafe-${payload.subjectId}`,
      questSetTitle: 'Arcade: Boba Café',
      correctCount: payload.correctCount,
      attemptsCount: payload.attemptsCount,
      bestStreak: payload.bestStreak,
      tokensEarned: res.tokensAwarded,
      wordOutcomes: payload.wordOutcomes,
    });
    commitPlayer(() => closed);
    return { tokensAwarded: res.tokensAwarded, remainingDailyCap: res.remainingDailyCap };
  };

  const handleCompleteFishing = (payload: FishingCompletionPayload) => {
    const playedTier =
      playerRef.current.subjectTiers?.[payload.subjectId] ?? playerRef.current.activeTier;
    const res = awardFishingSessionRewards(
      playerRef.current,
      payload.subjectId,
      payload.totalLbs,
      payload.rawTokensEarned,
      getLocalDateKey(),
      playedTier,
    );
    const closed = applyArcadeClosedLoop(res.state, {
      subjectId: payload.subjectId,
      questSetId: `arcade-fishing-${payload.subjectId}`,
      questSetTitle: 'Arcade: Star Sea Fishing',
      correctCount: payload.correctCount,
      attemptsCount: payload.attemptsCount,
      bestStreak: payload.bestStreak,
      tokensEarned: res.tokensAwarded,
      wordOutcomes: payload.wordOutcomes,
      caughtSpeciesIds: payload.caughtSpeciesIds,
    });
    commitPlayer(() => closed);
    return { tokensAwarded: res.tokensAwarded, remainingDailyCap: res.remainingDailyCap };
  };

  const handleCompleteBossBattle = (payload: BossBattleCompletionPayload) => {
    const playedTier =
      playerRef.current.subjectTiers?.[payload.subjectId] ?? playerRef.current.activeTier;
    const res = awardBossSessionRewards(
      playerRef.current,
      payload.subjectId,
      payload.score,
      payload.rawTokensEarned,
      getLocalDateKey(),
      playedTier,
    );
    const closed = applyArcadeClosedLoop(res.state, {
      subjectId: payload.subjectId,
      questSetId: `arcade-boss-${payload.subjectId}`,
      questSetTitle: 'Arcade: Boss Battle',
      correctCount: payload.correctCount,
      attemptsCount: payload.attemptsCount,
      bestStreak: payload.bestStreak,
      tokensEarned: res.tokensAwarded,
      wordOutcomes: payload.wordOutcomes,
    });
    commitPlayer(() => closed);
    return { tokensAwarded: res.tokensAwarded, remainingDailyCap: res.remainingDailyCap };
  };

  const handleCompleteTowerDefense = (payload: TowerDefenseCompletionPayload) => {
    const playedTier =
      playerRef.current.subjectTiers?.[payload.subjectId] ?? playerRef.current.activeTier;
    const res = awardTowerSessionRewards(
      playerRef.current,
      payload.subjectId,
      payload.score,
      payload.rawTokensEarned,
      getLocalDateKey(),
      playedTier,
    );
    const tdAttempts = Math.max(payload.correctCount, payload.wordOutcomes?.length ?? 0);
    const closed = applyArcadeClosedLoop(res.state, {
      subjectId: payload.subjectId,
      questSetId: `arcade-tower-${payload.subjectId}`,
      questSetTitle: 'Arcade: Tower Defense',
      correctCount: payload.correctCount,
      attemptsCount: tdAttempts,
      bestStreak: payload.wavesCleared,
      tokensEarned: res.tokensAwarded,
      wordOutcomes: payload.wordOutcomes,
    });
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
    meta?: LogicCompletionMeta,
  ) => {
    const res = applyLogicModuleCompletion(
      playerRef.current,
      moduleId,
      correctCount,
      totalQuestions,
      getLocalDateKey(),
      undefined,
      meta,
    );
    commitPlayer(() => res.state);
    return { tokensAwarded: res.tokensAwarded, remainingDailyCap: res.remainingDailyCap };
  };

  const handleCompleteExploreUnit = (payload: ExploreUnitCompletionPayload) => {
    const res = applyExploreUnitCompletion(playerRef.current, payload, getLocalDateKey());
    commitPlayer(() => res.state);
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
    const res = applyMixedWarmupCompletion(
      playerRef.current,
      mode,
      outcomes,
      activeSubjectId,
      getLocalDateKey(),
    );
    commitPlayer(() => res.state);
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

      const existingBaseline = prev.subjectBaselineTiers?.[subjectId];
      const nextBaselineForSubj: DifficultyTier =
        !prevDone && existingBaseline === undefined
          ? recommendedTier
          : (Math.max(
              existingBaseline ?? prev.subjectTiers?.[subjectId] ?? 2,
              recommendedTier,
            ) as DifficultyTier);
      const nextBaselineTiers = {
        ...(prev.subjectBaselineTiers ?? {}),
        [subjectId]: nextBaselineForSubj,
      };

      return {
        ...prev,
        activeTier: nextTiers.english,
        subjectTiers: nextTiers,
        subjectBaselineTiers: nextBaselineTiers,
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
          missedItemKeys: payload.missedItemKeys,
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
          assisted: payload.assisted,
          tier: payload.tier,
          durationSec: payload.durationSec,
          zhuyinOn: payload.zhuyinOn,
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
          scheduleQuestSetId: payload.seriesId,
          questSetTitle: `章節小說：《${payload.seriesTitle}》第 ${payload.episodeNumber} 集`,
          completionField: 'completedChapterEpisodeIds',
          rawTokensEarned: payload.rawTokensEarned ?? payload.tokensEarned,
          accuracyPct: payload.accuracyPct,
          maxCombo: 3,
          todayKey: getLocalDateKey(),
          runIdPrefix: 'zh-chap',
          tier: payload.tier,
          zhuyinOn: showZhuyin,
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
          assisted: payload.assisted,
          tier: payload.tier,
          durationSec: payload.durationSec,
          zhuyinOn: payload.zhuyinOn,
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
          assisted: payload.assisted,
          tier: payload.tier,
          durationSec: payload.durationSec,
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
          assisted: payload.assisted,
          tier: payload.tier,
          durationSec: payload.durationSec,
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

    const diagRunUpdate = appendRunsWithArchive(diagRes.state, [summary], MAX_RUN_HISTORY);
    let nextState: PlayerState = {
      ...diagRes.state,
      wordMastery: nextMastery,
      runHistory: diagRunUpdate.runHistory,
      ...(diagRunUpdate.archivedDailyLog ? { archivedDailyLog: diagRunUpdate.archivedDailyLog } : {}),
    };
    if (diagRes.accuracyPct >= 60 || diagRes.correctCount >= 5) {
      nextState = recordDailySubjectCompletion(nextState, 'english', today);
      nextState = recordAdventureStamp(nextState, today, 'english');
    }
    const missedDiagWords = input.outcomes.filter((o) => !o.firstTryCorrect);
    if (missedDiagWords.length > 0) {
      nextState = recordWeeklyMistakeEvents(
        nextState,
        missedDiagWords.map((o) => ({
          subjectTag: 'spelling' as const,
          sourceQuestId: `spelling-diag-${input.level}-${input.mode}`,
          itemKey: o.word,
          label: `Spelling ${levelMeta.label}`,
          tier,
        })),
        nowIso,
      );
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
      const focusRunUpdate = appendRunsWithArchive(cappedRes.state, [summary], MAX_RUN_HISTORY);
      let nextState: PlayerState = {
        ...cappedRes.state,
        wordMastery: nextMastery,
        runHistory: focusRunUpdate.runHistory,
        ...(focusRunUpdate.archivedDailyLog ? { archivedDailyLog: focusRunUpdate.archivedDailyLog } : {}),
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
      const missedSpellOff = payload.outcomes.filter((o) => !o.firstTryCorrect);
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
      if (missedSpellOff.length > 0) {
        nextState = recordWeeklyMistakeEvents(
          nextState,
          missedSpellOff.map((o) => ({
            subjectTag: 'spelling' as const,
            sourceQuestId: `spell-off-${payload.tierFilter}`,
            itemKey: o.word,
            label: '90s Spell-Off',
            tier: getSubjectTier('english'),
          })),
          nowIso,
        );
      }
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
      const spellOffRunUpdate = appendRunsWithArchive(
        nextState,
        [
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
        ],
        MAX_RUN_HISTORY,
      );
      nextState = {
        ...nextState,
        runHistory: spellOffRunUpdate.runHistory,
        ...(spellOffRunUpdate.archivedDailyLog
          ? { archivedDailyLog: spellOffRunUpdate.archivedDailyLog }
          : {}),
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
          scheduleQuestSetId: payload.seriesId,
          questSetTitle: `${payload.seriesTitle} Ch.${payload.episodeNumber}: ${payload.episodeTitle}`,
          completionField: 'completedEnglishChapterIds',
          rawTokensEarned: payload.rawTokensEarned ?? payload.tokensEarned,
          accuracyPct: payload.accuracyPct,
          maxCombo: 3,
          todayKey: getLocalDateKey(),
          runIdPrefix: 'en-ch',
          tier: payload.tier,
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
    const factRunUpdate = appendRunsWithArchive(res.state, [summary], MAX_RUN_HISTORY);
    const withHistory: PlayerState = {
      ...res.state,
      runHistory: factRunUpdate.runHistory,
      ...(factRunUpdate.archivedDailyLog ? { archivedDailyLog: factRunUpdate.archivedDailyLog } : {}),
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
          assisted: payload.assisted,
          tier: payload.tier,
          durationSec: payload.durationSec,
          missedItemKeys: payload.missedItemKeys,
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
          assisted: payload.assisted,
          tier: payload.tier,
          durationSec: payload.durationSec,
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
          assisted: payload.assisted,
          tier: payload.tier,
          durationSec: payload.durationSec,
          zhuyinOn: payload.zhuyinOn,
          missedItemKeys: payload.missedItemKeys,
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
          assisted: payload.assisted,
          tier: payload.tier,
          durationSec: payload.durationSec,
          zhuyinOn: payload.zhuyinOn,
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

  const handleToggleRunGuided = (runId: string) => {
    void import('./core/parentSoloCheck')
      .then(({ toggleRunGuidedStatus }) => {
        commitPlayer((prev) => toggleRunGuidedStatus(prev, runId));
      })
      .catch(() => {});
  };

  const handleRemoveSoloCheck = (questSetId: string) => {
    commitPlayer((prev) => removeSoloCheckFromPlayer(prev, questSetId));
  };

  const handleLaunchQuestById = (questSetId: string) => {
    const seq = ++sessionLaunchSeqRef.current;
    void import('./core/focusPlanner')
      .then(({ resolveQuestLaunchAction }) => {
        if (sessionLaunchSeqRef.current !== seq) return;
        const action = resolveQuestLaunchAction(questSetId, playerRef.current);
        if (!action) return;
        audioService.stopSpeech();
        switch (action.kind) {
          case 'english-word':
            setSession({ kind: 'english-run', set: action.set });
            return;
          case 'chinese-word':
            setSession({ kind: 'chinese-run', set: action.set });
            return;
          case 'math-core':
            setSession({ kind: 'math-run', set: action.set });
            return;
          case 'chinese-reading':
          case 'english-reading':
            setSession({ kind: 'reading', set: action.set });
            return;
          case 'look-alike':
            setSession({ kind: 'look-alike', set: action.set });
            return;
          case 'measure-idiom':
            setSession({ kind: 'measure', set: action.set });
            return;
          case 'radical':
            setSession({ kind: 'radical', family: action.family });
            return;
          case 'sentence-pattern':
            setSession({ kind: 'sentence-pattern', set: action.set });
            return;
          case 'grammar':
            setSession({ kind: 'grammar', set: action.set });
            return;
          case 'english-root':
            setSession({ kind: 'english-root', family: action.family });
            return;
          case 'figurative':
            setSession({ kind: 'figurative', set: action.set });
            return;
          case 'spelling-set':
            setSession({
              kind: 'spelling',
              set: action.set,
              initialMode: 'practice',
              returnTo: 'home',
            });
            return;
          case 'chinese-chapter':
            setSession({ kind: 'zh-chapter', series: action.series });
            return;
          case 'english-chapter':
            setSession({ kind: 'en-chapter', series: action.series });
            return;
          case 'bar-model':
            setSession({ kind: 'bar-model', unit: action.unit });
            return;
          case 'clock-measure':
            setSession({ kind: 'clock-measure', unit: action.unit });
            return;
          case 'logic-lab':
            setSession({ kind: 'logic-lab', initialModuleId: action.moduleId });
            return;
          case 'explore-lab':
            setSession({
              kind: 'explore-lab',
              initialDomain: action.domain,
              initialUnitId: action.unitId,
            });
            return;
        }
      })
      .catch(() => {});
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

  const handleSetBaselineTier = (subjectId: SubjectId, tier: DifficultyTier) => {
    commitPlayer((prev) => setSubjectBaselineTier(prev, subjectId, tier));
  };

  const handleSaveWeeklySchedule = (schedule: WeeklySchedule) => {
    commitPlayer((prev) => saveWeeklySchedule(prev, schedule));
  };

  const handleDeleteWeeklySchedule = (weekKey: string) => {
    commitPlayer((prev) => deleteWeeklySchedule(prev, weekKey));
  };

  const handleSetScheduleRolloverPolicy = (
    policy: import('./core/types').ScheduleRolloverPolicy,
  ) => {
    commitPlayer((prev) => setScheduleRolloverPolicy(prev, policy));
  };

  const handleToggleDeferScheduleItemToWeekend = (weekKey: string, itemId: string) => {
    commitPlayer((prev) => toggleDeferScheduleItemToWeekend(prev, weekKey, itemId));
  };

  const handleClaimDailyMissionChest = () => {
    const now = new Date();
    const eligible = verifyDailyMissionChestEligibility(playerRef.current, now);
    const res = claimDailyMissionChest(playerRef.current, getLocalDateKey(now), eligible);
    if (!res.ok) return;
    commitPlayer(() => res.state);
    audioService.playChest();
  };

  const handleConsumeTestOutAttempt = (questSetId: string, dateKey: string): boolean => {
    const res = consumeTestOutAttempt(playerRef.current, questSetId, dateKey);
    if (!res.ok) return false;
    commitPlayer(() => res.state);
    return true;
  };

  const handleRecordTestOutOutcome = (input: TestOutOutcomeInput) => {
    const res = applyTestOutOutcome(playerRef.current, input);
    commitPlayer(() => res.state);
    return res;
  };

  const handleUpsertExternalCourse = (track: ExternalCourseTrack) => {
    commitPlayer((prev) => upsertExternalCourseTrack(prev, track));
  };

  const handleDeleteExternalCourse = (courseId: string) => {
    commitPlayer((prev) => deleteExternalCourseTrack(prev, courseId));
  };

  const handleUpdateExternalCoursePace = (courseId: string, lessonsPerWeek: number) => {
    commitPlayer((prev) => updateExternalCoursePace(prev, courseId, lessonsPerWeek));
  };

  const handleToggleSkipExternalLesson = (courseId: string, lessonId: string) => {
    commitPlayer((prev) => toggleSkipExternalLesson(prev, courseId, lessonId));
  };

  const handleTogglePriorCompletedExternalLesson = (courseId: string, lessonId: string) => {
    commitPlayer((prev) => togglePriorCompletedExternalLesson(prev, courseId, lessonId));
  };

  const handleMarkExternalLessonsPriorCompletedUpTo = (courseId: string, lessonId: string) => {
    commitPlayer((prev) => markExternalLessonsPriorCompletedUpTo(prev, courseId, lessonId));
  };

  const handleSetCourseAllPriorCompleted = (courseId: string, markDone: boolean) => {
    commitPlayer((prev) => setCourseAllPriorCompleted(prev, courseId, markDone));
  };

  const handleRemoveExternalLesson = (courseId: string, lessonId: string) => {
    commitPlayer((prev) => removeLessonFromCourseTrack(prev, courseId, lessonId));
  };

  const handleUpdateExternalLessonFlashcards = (
    courseId: string,
    lessonId: string,
    cards: ExternalCustomFlashcard[],
  ) => {
    commitPlayer((prev) =>
      updateExternalLessonVerification(prev, courseId, lessonId, { customFlashcards: cards }),
    );
  };

  const handleRenameExternalLesson = (courseId: string, lessonId: string, newTitle: string) => {
    commitPlayer((prev) => renameExternalLesson(prev, courseId, lessonId, newTitle));
  };

  const handleSetReturnTaiwanTargetDate = (dateKey: string | undefined) => {
    commitPlayer((prev) => setReturnTaiwanTargetDate(prev, dateKey));
  };

  const handleUpdateReturnTaiwanBlueprint = (
    patch: Partial<import('./core/types').ReturnTaiwanBlueprintConfig>,
  ) => {
    commitPlayer((prev) => setReturnTaiwanBlueprint(prev, patch));
  };

  const handleApplyRecommendedPaces = () => {
    commitPlayer((prev) => applyRecommendedPacesToCourses(prev));
  };

  const handleUpdateWeeklyReportEmailConfig = (
    config: import('./core/types').WeeklyReportEmailConfig | undefined,
  ) => {
    commitPlayer((prev) => setWeeklyReportEmailConfig(prev, config));
  };

  const handleReviewExternalLesson = (
    courseId: string,
    lessonId: string,
    decision: 'verified-mastered' | 'needs-review',
    note?: string,
  ) => {
    const res = reviewExternalLessonByParent(playerRef.current, {
      courseId,
      lessonId,
      decision,
      note,
    });
    commitPlayer(() => res.state);
    if (res.bonusTokens > 0) {
      audioService.playChest();
    }
  };

  const handleSubmitExternalCheckIn = (payload: {
    courseId: string;
    lessonId: string;
    selfRating: 'got-it' | 'fuzzy' | 'need-help';
    quizScore?: number;
    teachBackNote?: string;
    voiceMemoId?: string;
    voiceDurationSec?: number;
  }) => {
    const res = completeExternalLessonCheckIn(playerRef.current, payload);
    commitPlayer(() => res.state);
    return {
      awardedTokens: res.awardedTokens,
      dailyCapReached: res.dailyCapReached,
      alreadyRewarded: res.alreadyRewarded,
    };
  };

  const handleCompleteDelayedRecall = (payload: {
    reviewId: string;
    recallVoiceMemoId?: string;
    recallVoiceDurationSec?: number;
    recallNote?: string;
    flashcardScorePct?: number;
  }) => {
    const res = completeDelayedRecallReview(playerRef.current, payload);
    commitPlayer(() => res.state);
    return {
      awardedTokens: res.awardedTokens,
      alreadyCompleted: res.alreadyCompleted,
    };
  };

  const handleDismissParentVerifiedBonus = () => {
    commitPlayer((prev) => acknowledgeParentVerifiedBonus(prev));
  };

  const handleUpdateWeeklyExamConfig = (patch: Partial<WeeklyExamConfig>) => {
    commitPlayer((prev) => setWeeklyExamConfig(prev, patch));
  };

  const handleImportCustomExamQuestions = (
    questions: CustomExamQuestion[],
  ): { addedCount: number } => {
    const res = addCustomExamQuestions(playerRef.current, questions);
    commitPlayer(() => res.state);
    return { addedCount: res.addedCount };
  };

  const handleDeleteCustomExamQuestion = (questionId: string) => {
    commitPlayer((prev) => deleteCustomExamQuestion(prev, questionId));
  };

  const handleSettleWeeklyOfficialExam = (input: {
    weekKey: string;
    seed: number;
    config: WeeklyExamConfig;
    outcomes: ExamAnswerOutcome[];
    elapsedSec: number;
    timedOut: boolean;
  }): SettleOfficialExamResult => {
    const res = settleWeeklyOfficialExam(playerRef.current, {
      ...input,
      todayKey: getLocalDateKey(),
    });
    commitPlayer(() => res.state);
    return res;
  };

  const handleSettlePreExamReview = (input: {
    weekKey: string;
    seed: number;
    config: WeeklyExamConfig;
    outcomes: { question: ExamQuestion; firstTryCorrect: boolean }[];
    elapsedSec: number;
  }): { healedCount: number; accuracyPct: number } => {
    const res = settlePreExamReviewPaper(playerRef.current, input);
    commitPlayer(() => res.state);
    return { healedCount: res.healedCount, accuracyPct: res.accuracyPct };
  };

  const handleGradeExamOralChecks = (
    weekKey: string,
    attemptId: string,
    grades: Record<string, OralGradeValue>,
  ) => {
    const res = applyParentOralGrades(playerRef.current, weekKey, attemptId, grades);
    commitPlayer(() => res.state);
    return {
      updatedScorePct: res.updatedAttempt?.scorePct,
      correctCount: res.updatedAttempt?.correctCount,
      totalCount: res.updatedAttempt?.totalCount,
      passed: res.updatedAttempt?.passed,
      crown: res.updatedAttempt?.crown,
      subjectBreakdown: res.updatedAttempt?.subjectBreakdown,
      tokensAwarded: res.tokensAwarded,
      starDustAwarded: res.starDustAwarded,
    };
  };

  const sessionHandlers: SessionRouterHandlers = {
    clearActiveSession,
    setSession,
    goToMarket,
    setImporterSubject,
    setCustomSpellingOpen,
    setLabRunActive,
    onToggleZhuyin: handleToggleZhuyin,
    onDeleteCustomSet: handleDeleteCustomSet,
    onDeleteCustomSpellingSet: handleDeleteCustomSpellingSet,
    onSetParentPin: (pin, recoveryPhrase) =>
      commitPlayer((prev) => {
        const next: PlayerState = { ...prev };
        if (pin && /^\d{4}$/.test(pin)) {
          next.parentPinHash = hashParentPin(pin);
          if (recoveryPhrase && recoveryPhrase.trim().length >= 2) {
            next.parentRecoveryHash = hashParentRecoveryPhrase(recoveryPhrase);
          }
        } else {
          delete next.parentPinHash;
          delete next.parentRecoveryHash;
        }
        return next;
      }),
    onUpdateWeeklyGoal: (goal) => commitPlayer((prev) => ({ ...prev, weeklyGoal: goal })),
    onUpdateWeeklyFocusTracks: (tracks) =>
      commitPlayer((prev) => {
        const cleaned = sanitizeFocusTracks(tracks);
        return {
          ...prev,
          weeklyFocusTracks: cleaned.length > 0 ? cleaned : undefined,
        };
      }),
    onRedeemWeeklyReward: (weekKey) =>
      commitPlayer((prev) => ({
        ...prev,
        weeklyGoal: {
          enTarget: prev.weeklyGoal?.enTarget ?? 0,
          zhTarget: prev.weeklyGoal?.zhTarget ?? 0,
          mathTarget: prev.weeklyGoal?.mathTarget ?? 0,
          rewardText: prev.weeklyGoal?.rewardText ?? '',
          redeemedWeekKey: weekKey,
        },
      })),
    onSetBaselineTier: handleSetBaselineTier,
    onSaveWeeklySchedule: handleSaveWeeklySchedule,
    onDeleteWeeklySchedule: handleDeleteWeeklySchedule,
    onSetScheduleRolloverPolicy: handleSetScheduleRolloverPolicy,
    onToggleDeferScheduleItemToWeekend: handleToggleDeferScheduleItemToWeekend,
    onUpsertExternalCourse: handleUpsertExternalCourse,
    onDeleteExternalCourse: handleDeleteExternalCourse,
    onUpdateExternalCoursePace: handleUpdateExternalCoursePace,
    onToggleSkipExternalLesson: handleToggleSkipExternalLesson,
    onTogglePriorCompletedExternalLesson: handleTogglePriorCompletedExternalLesson,
    onMarkExternalLessonsPriorCompletedUpTo: handleMarkExternalLessonsPriorCompletedUpTo,
    onSetCourseAllPriorCompleted: handleSetCourseAllPriorCompleted,
    onRemoveExternalLesson: handleRemoveExternalLesson,
    onUpdateExternalLessonFlashcards: handleUpdateExternalLessonFlashcards,
    onRenameExternalLesson: handleRenameExternalLesson,
    onSetReturnTaiwanTargetDate: handleSetReturnTaiwanTargetDate,
    onUpdateReturnTaiwanBlueprint: handleUpdateReturnTaiwanBlueprint,
    onApplyRecommendedPaces: handleApplyRecommendedPaces,
    onReviewExternalLesson: handleReviewExternalLesson,
    onUpdateWeeklyReportEmailConfig: handleUpdateWeeklyReportEmailConfig,
    onUpdateWeeklyExamConfig: handleUpdateWeeklyExamConfig,
    onImportCustomExamQuestions: handleImportCustomExamQuestions,
    onDeleteCustomExamQuestion: handleDeleteCustomExamQuestion,
    onSettleWeeklyOfficialExam: handleSettleWeeklyOfficialExam,
    onSettlePreExamReview: handleSettlePreExamReview,
    onGradeExamOralChecks: handleGradeExamOralChecks,
    onRecordBackup: () =>
      commitPlayer((prev) => ({ ...prev, lastBackupAt: new Date().toISOString() })),
    onImportState: handleImportState,
    onChangeSpeechRateMode: (mode) =>
      commitPlayer((prev) => ({
        ...prev,
        speechRateMode: mode === 'slow' ? 'slow' : 'normal',
      })),
    onToggleRunGuided: handleToggleRunGuided,
    onRemoveSoloCheck: handleRemoveSoloCheck,
    onLaunchQuestById: handleLaunchQuestById,
    onCompleteReadingRun: handleCompleteReadingRun,
    onCompleteChapterEpisode: handleCompleteChapterEpisode,
    onClaimChapterSeriesChest: handleClaimChapterSeriesChest,
    onCompleteLogicModule: handleCompleteLogicModule,
    onCompleteExploreUnit: handleCompleteExploreUnit,
    onCompleteMixedWarmup: handleCompleteMixedWarmup,
    onCompleteTowerDefense: handleCompleteTowerDefense,
    onCompleteBossBattle: handleCompleteBossBattle,
    onCompleteFishing: handleCompleteFishing,
    onCompleteCafe: handleCompleteCafe,
    onCompleteBlitz: handleCompleteBlitz,
    onCompletePlacement: handleCompletePlacement,
    onRecordPartialMastery: handleRecordPartialMastery,
    onCompleteEnglishRun: handleCompleteEnglishRun,
    onCompleteMathRun: handleCompleteMathRun,
    onCompleteChineseRun: handleCompleteChineseRun,
    onCompleteRadical: handleCompleteRadical,
    onCompleteMeasureIdiom: handleCompleteMeasureIdiom,
    onCompleteEnglishRoot: handleCompleteEnglishRoot,
    onCompleteGrammarRepair: handleCompleteGrammarRepair,
    onSetSpellingWordFlag: handleSetSpellingWordFlag,
    onSetSpellingPreferredSessionSize: handleSetSpellingPreferredSessionSize,
    onCompleteSpellingDiagnostic: handleCompleteSpellingDiagnostic,
    onStartWeakDrillFromDiagnostic: handleStartWeakDrillFromDiagnostic,
    onStartSpellingFocusReview: handleStartSpellingFocusReview,
    onStartSpellingSpotCheck: handleStartSpellingSpotCheck,
    onCompleteSpelling: handleCompleteSpelling,
    onCompleteSpellOff: handleCompleteSpellOff,
    onCompleteEnglishChapterEpisode: handleCompleteEnglishChapterEpisode,
    onClaimEnglishChapterChest: handleClaimEnglishChapterChest,
    onCompleteMathFluency: handleCompleteMathFluency,
    onCompleteBarModel: handleCompleteBarModel,
    onCompleteClockMeasure: handleCompleteClockMeasure,
    onCompleteSentencePattern: handleCompleteSentencePattern,
    onCompleteLookAlike: handleCompleteLookAlike,
    onCompleteFigurative: handleCompleteFigurative,
    onCompleteChineseListening: handleCompleteChineseListening,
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
          onToggleChildUiLanguage={handleToggleChildUiLanguage}
          onRenamePlayer={(displayName) => commitPlayer((prev) => ({ ...prev, displayName }))}
          onOpenParent={() =>
            runGuardedNavigation('家長檢視室', () => {
              audioService.stopSpeech();
              setPendingPackOpenSynced(null);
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
              <SessionRouter
                active={session}
                player={player}
                activeSubjectId={activeSubjectId}
                todayKey={todayKey}
                showZhuyin={showZhuyin}
                blitzDailyEarned={blitzDailyEarned}
                mathFluencyDailyEarned={mathFluencyDailyEarned}
                getSubjectTier={getSubjectTier}
                getSubjectPlacementCompleted={getSubjectPlacementCompleted}
                handlers={sessionHandlers}
              />
            ) : activeTab === 'quests' ? (
              <HomeView
                player={player}
                todayKey={todayKey}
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
                onOpenWeeklyExam={(initialMode) =>
                  setSession({ kind: 'weekly-exam', initialMode: initialMode ?? 'lobby' })
                }
                onClaimDailyQuest={handleClaimDailyQuest}
                onLaunchQuestById={handleLaunchQuestById}
                onClaimDailyMissionChest={handleClaimDailyMissionChest}
                onOpenTestOut={(qid) => setTestOutQuestId(qid)}
                onOpenExternalCheckIn={(courseId, lessonId) =>
                  setExternalCheckInTarget({ courseId, lessonId })
                }
                onOpenDelayedRecall={(reviewId) => setDelayedRecallId(reviewId)}
                onDismissParentVerifiedBonus={handleDismissParentVerifiedBonus}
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
                onOpenPack={requestOpenPack}
                onOpenPackMulti={requestOpenPackMulti}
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
          showZhuyin={showZhuyin}
          confirmDialogOpen={Boolean(pendingPackOpen)}
          onToggleZhuyin={handleToggleZhuyin}
          onClose={() => {
            setPendingPackOpenSynced(null);
            setActivePull(null);
            setActiveMultiPull(null);
          }}
          onOpenAnother={requestOpenPack}
          onOpenMulti={requestOpenPackMulti}
          onEquip={handleEquipAvatar}
          onSellDuplicate={handleSellDuplicate}
          onMeltDuplicate={handleMeltForStarDust}
          onCraftShiny={handleCraftShiny}
          onMeltAllDupes={handleMeltAllDupes}
        />

        <ConfirmOpenPackModal
          request={pendingPackOpen}
          currentTokens={player.tokens}
          childUiLanguage={player.childUiLanguage ?? 'en-bilingual'}
          onCancel={() => setPendingPackOpenSynced(null)}
          onConfirm={handleConfirmOpenPack}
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

        {testOutQuestId && (
          <Suspense fallback={null}>
            <TestOutModal
              questSetId={testOutQuestId}
              player={player}
              onClose={() => setTestOutQuestId(null)}
              onConsumeAttempt={handleConsumeTestOutAttempt}
              onRecordOutcome={handleRecordTestOutOutcome}
              onPlayFullQuest={(qid) => handleLaunchQuestById(qid)}
            />
          </Suspense>
        )}

        {externalCheckInTarget &&
          (() => {
            const targetCourse = (player.externalCourses ?? []).find(
              (c) => c.id === externalCheckInTarget.courseId,
            );
            const targetLesson = targetCourse?.lessons.find(
              (l) => l.id === externalCheckInTarget.lessonId,
            );
            if (!targetCourse || !targetLesson) return null;
            return (
              <Suspense fallback={null}>
                <ExternalLessonCheckInModal
                  course={targetCourse}
                  lesson={targetLesson}
                  onClose={() => setExternalCheckInTarget(null)}
                  onSubmitCheckIn={handleSubmitExternalCheckIn}
                />
              </Suspense>
            );
          })()}

        {delayedRecallId &&
          (() => {
            const targetReview = (player.delayedReviews ?? []).find(
              (r) => r.id === delayedRecallId,
            );
            if (!targetReview) return null;
            return (
              <Suspense fallback={null}>
                <DelayedRecallModal
                  review={targetReview}
                  onClose={() => setDelayedRecallId(null)}
                  onCompleteRecall={handleCompleteDelayedRecall}
                />
              </Suspense>
            );
          })()}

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
