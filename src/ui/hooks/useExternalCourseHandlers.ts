import { useCallback } from 'react';
import { audioService } from '../../core/audio';
import {
  acknowledgeParentVerifiedBonus,
  applyRecommendedPacesToCourses,
  completeDelayedRecallReview,
  completeExternalLessonCheckIn,
  deleteExternalCourseTrack,
  markExternalLessonsPriorCompletedUpTo,
  removeLessonFromCourseTrack,
  renameExternalLesson,
  reviewExternalLessonByParent,
  setCourseAllPriorCompleted,
  setReturnTaiwanBlueprint,
  setReturnTaiwanTargetDate,
  togglePriorCompletedExternalLesson,
  toggleSkipExternalLesson,
  updateExternalCoursePace,
  updateExternalLessonVerification,
  upsertExternalCourseTrack,
} from '../../core/externalCourses';
import type {
  ExternalCourseTrack,
  ExternalCustomFlashcard,
  PlayerState,
  ReturnTaiwanBlueprintConfig,
} from '../../core/types';

export interface UseExternalCourseHandlersArgs {
  playerRef: React.MutableRefObject<PlayerState>;
  commitPlayer: (updater: (prev: PlayerState) => PlayerState) => PlayerState;
}

export function useExternalCourseHandlers({
  playerRef,
  commitPlayer,
}: UseExternalCourseHandlersArgs) {
  const handleUpsertExternalCourse = useCallback(
    (track: ExternalCourseTrack) => {
      commitPlayer((prev) => upsertExternalCourseTrack(prev, track));
    },
    [commitPlayer],
  );

  const handleDeleteExternalCourse = useCallback(
    (courseId: string) => {
      commitPlayer((prev) => deleteExternalCourseTrack(prev, courseId));
    },
    [commitPlayer],
  );

  const handleUpdateExternalCoursePace = useCallback(
    (courseId: string, lessonsPerWeek: number) => {
      commitPlayer((prev) => updateExternalCoursePace(prev, courseId, lessonsPerWeek));
    },
    [commitPlayer],
  );

  const handleToggleSkipExternalLesson = useCallback(
    (courseId: string, lessonId: string) => {
      commitPlayer((prev) => toggleSkipExternalLesson(prev, courseId, lessonId));
    },
    [commitPlayer],
  );

  const handleTogglePriorCompletedExternalLesson = useCallback(
    (courseId: string, lessonId: string) => {
      commitPlayer((prev) => togglePriorCompletedExternalLesson(prev, courseId, lessonId));
    },
    [commitPlayer],
  );

  const handleMarkExternalLessonsPriorCompletedUpTo = useCallback(
    (courseId: string, lessonId: string) => {
      commitPlayer((prev) => markExternalLessonsPriorCompletedUpTo(prev, courseId, lessonId));
    },
    [commitPlayer],
  );

  const handleSetCourseAllPriorCompleted = useCallback(
    (courseId: string, markDone: boolean) => {
      commitPlayer((prev) => setCourseAllPriorCompleted(prev, courseId, markDone));
    },
    [commitPlayer],
  );

  const handleRemoveExternalLesson = useCallback(
    (courseId: string, lessonId: string) => {
      commitPlayer((prev) => removeLessonFromCourseTrack(prev, courseId, lessonId));
    },
    [commitPlayer],
  );

  const handleUpdateExternalLessonFlashcards = useCallback(
    (courseId: string, lessonId: string, cards: ExternalCustomFlashcard[]) => {
      commitPlayer((prev) =>
        updateExternalLessonVerification(prev, courseId, lessonId, { customFlashcards: cards }),
      );
    },
    [commitPlayer],
  );

  const handleRenameExternalLesson = useCallback(
    (courseId: string, lessonId: string, newTitle: string) => {
      commitPlayer((prev) => renameExternalLesson(prev, courseId, lessonId, newTitle));
    },
    [commitPlayer],
  );

  const handleSetReturnTaiwanTargetDate = useCallback(
    (dateKey: string | undefined) => {
      commitPlayer((prev) => setReturnTaiwanTargetDate(prev, dateKey));
    },
    [commitPlayer],
  );

  const handleUpdateReturnTaiwanBlueprint = useCallback(
    (patch: Partial<ReturnTaiwanBlueprintConfig>) => {
      commitPlayer((prev) => setReturnTaiwanBlueprint(prev, patch));
    },
    [commitPlayer],
  );

  const handleApplyRecommendedPaces = useCallback(() => {
    commitPlayer((prev) => applyRecommendedPacesToCourses(prev));
  }, [commitPlayer]);

  const handleReviewExternalLesson = useCallback(
    (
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
    },
    [commitPlayer, playerRef],
  );

  const handleSubmitExternalCheckIn = useCallback(
    (payload: {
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
    },
    [commitPlayer, playerRef],
  );

  const handleCompleteDelayedRecall = useCallback(
    (payload: {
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
    },
    [commitPlayer, playerRef],
  );

  const handleDismissParentVerifiedBonus = useCallback(() => {
    commitPlayer((prev) => acknowledgeParentVerifiedBonus(prev));
  }, [commitPlayer]);

  return {
    handleUpsertExternalCourse,
    handleDeleteExternalCourse,
    handleUpdateExternalCoursePace,
    handleToggleSkipExternalLesson,
    handleTogglePriorCompletedExternalLesson,
    handleMarkExternalLessonsPriorCompletedUpTo,
    handleSetCourseAllPriorCompleted,
    handleRemoveExternalLesson,
    handleUpdateExternalLessonFlashcards,
    handleRenameExternalLesson,
    handleSetReturnTaiwanTargetDate,
    handleUpdateReturnTaiwanBlueprint,
    handleApplyRecommendedPaces,
    handleReviewExternalLesson,
    handleSubmitExternalCheckIn,
    handleCompleteDelayedRecall,
    handleDismissParentVerifiedBonus,
  };
}
