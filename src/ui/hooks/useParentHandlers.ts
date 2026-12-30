import { useCallback } from 'react';
import { audioService } from '../../core/audio';
import { getLocalDateKey } from '../../core/date';
import type {
  CustomExamQuestion,
  ExamQuestion,
  OralGradeValue,
  WeeklyExamConfig,
} from '../../core/exam/examTypes';
import {
  addCustomExamQuestions,
  applyParentOralGrades,
  deleteCustomExamQuestion,
  settlePreExamReviewPaper,
  settleWeeklyOfficialExam,
  setWeeklyExamConfig,
  type ExamAnswerOutcome,
  type SettleOfficialExamResult,
} from '../../core/exam/weeklyExamLedger';
import { sanitizeFocusTracks } from '../../core/focusTrackMeta';
import { hashParentPin, hashParentRecoveryPhrase } from '../../core/playerHelpers';
import {
  applyTestOutOutcome,
  consumeTestOutAttempt,
  type TestOutOutcomeInput,
} from '../../core/questCompletion';
import { removeSoloCheckFromPlayer } from '../../core/soloCheck';
import { deleteHandwritingSnapshot } from '../../core/handwritingMemoStore';
import { MAX_HANDWRITING_LOG } from '../../core/repository';
import type {
  DifficultyTier,
  FocusTrackId,
  HandwritingRecord,
  PlayerState,
  ScheduleRolloverPolicy,
  SpeechRateMode,
  SubjectId,
  WeeklyGoalConfig,
  WeeklyReportEmailConfig,
  WeeklySchedule,
} from '../../core/types';
import { setWeeklyReportEmailConfig } from '../../core/weeklyReportConfig';
import {
  claimDailyMissionChest,
  deleteWeeklySchedule,
  saveWeeklySchedule,
  setScheduleRolloverPolicy,
  setSubjectBaselineTier,
  toggleDeferScheduleItemToWeekend,
  verifyDailyMissionChestEligibility,
} from '../../core/weeklySchedule';

export interface UseParentHandlersArgs {
  playerRef: React.MutableRefObject<PlayerState>;
  commitPlayer: (updater: (prev: PlayerState) => PlayerState) => PlayerState;
}

export function useParentHandlers({ playerRef, commitPlayer }: UseParentHandlersArgs) {
  const handleSetParentPin = useCallback(
    (pin: string | undefined, recoveryPhrase?: string) => {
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
      });
    },
    [commitPlayer],
  );

  const handleUpdateWeeklyGoal = useCallback(
    (goal: WeeklyGoalConfig) => {
      commitPlayer((prev) => ({ ...prev, weeklyGoal: goal }));
    },
    [commitPlayer],
  );

  const handleUpdateWeeklyFocusTracks = useCallback(
    (tracks: FocusTrackId[]) => {
      commitPlayer((prev) => {
        const cleaned = sanitizeFocusTracks(tracks);
        return {
          ...prev,
          weeklyFocusTracks: cleaned.length > 0 ? cleaned : undefined,
        };
      });
    },
    [commitPlayer],
  );

  const handleRedeemWeeklyReward = useCallback(
    (weekKey: string) => {
      commitPlayer((prev) => ({
        ...prev,
        weeklyGoal: {
          enTarget: prev.weeklyGoal?.enTarget ?? 0,
          zhTarget: prev.weeklyGoal?.zhTarget ?? 0,
          mathTarget: prev.weeklyGoal?.mathTarget ?? 0,
          rewardText: prev.weeklyGoal?.rewardText ?? '',
          redeemedWeekKey: weekKey,
        },
      }));
    },
    [commitPlayer],
  );

  const handleSetBaselineTier = useCallback(
    (subjectId: SubjectId, tier: DifficultyTier) => {
      commitPlayer((prev) => setSubjectBaselineTier(prev, subjectId, tier));
    },
    [commitPlayer],
  );

  const handleSaveWeeklySchedule = useCallback(
    (schedule: WeeklySchedule) => {
      commitPlayer((prev) => saveWeeklySchedule(prev, schedule));
    },
    [commitPlayer],
  );

  const handleDeleteWeeklySchedule = useCallback(
    (weekKey: string) => {
      commitPlayer((prev) => deleteWeeklySchedule(prev, weekKey));
    },
    [commitPlayer],
  );

  const handleSetScheduleRolloverPolicy = useCallback(
    (policy: ScheduleRolloverPolicy) => {
      commitPlayer((prev) => setScheduleRolloverPolicy(prev, policy));
    },
    [commitPlayer],
  );

  const handleToggleDeferScheduleItemToWeekend = useCallback(
    (weekKey: string, itemId: string) => {
      commitPlayer((prev) => toggleDeferScheduleItemToWeekend(prev, weekKey, itemId));
    },
    [commitPlayer],
  );

  const handleClaimDailyMissionChest = useCallback(() => {
    const now = new Date();
    const eligible = verifyDailyMissionChestEligibility(playerRef.current, now);
    const res = claimDailyMissionChest(playerRef.current, getLocalDateKey(now), eligible);
    if (!res.ok) return;
    commitPlayer(() => res.state);
    audioService.playChest();
  }, [commitPlayer, playerRef]);

  const handleConsumeTestOutAttempt = useCallback(
    (questSetId: string, dateKey: string): boolean => {
      const res = consumeTestOutAttempt(playerRef.current, questSetId, dateKey);
      if (!res.ok) return false;
      commitPlayer(() => res.state);
      return true;
    },
    [commitPlayer, playerRef],
  );

  const handleRecordTestOutOutcome = useCallback(
    (input: TestOutOutcomeInput) => {
      const res = applyTestOutOutcome(playerRef.current, input);
      commitPlayer(() => res.state);
      return res;
    },
    [commitPlayer, playerRef],
  );

  const handleUpdateWeeklyReportEmailConfig = useCallback(
    (config: WeeklyReportEmailConfig | undefined) => {
      commitPlayer((prev) => setWeeklyReportEmailConfig(prev, config));
    },
    [commitPlayer],
  );

  const handleUpdateWeeklyExamConfig = useCallback(
    (patch: Partial<WeeklyExamConfig>) => {
      commitPlayer((prev) => setWeeklyExamConfig(prev, patch));
    },
    [commitPlayer],
  );

  const handleImportCustomExamQuestions = useCallback(
    (questions: CustomExamQuestion[]): { addedCount: number } => {
      const res = addCustomExamQuestions(playerRef.current, questions);
      commitPlayer(() => res.state);
      return { addedCount: res.addedCount };
    },
    [commitPlayer, playerRef],
  );

  const handleDeleteCustomExamQuestion = useCallback(
    (questionId: string) => {
      commitPlayer((prev) => deleteCustomExamQuestion(prev, questionId));
    },
    [commitPlayer],
  );

  const handleSettleWeeklyOfficialExam = useCallback(
    (input: {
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
    },
    [commitPlayer, playerRef],
  );

  const handleSettlePreExamReview = useCallback(
    (input: {
      weekKey: string;
      seed: number;
      config: WeeklyExamConfig;
      outcomes: { question: ExamQuestion; firstTryCorrect: boolean }[];
      elapsedSec: number;
    }): { healedCount: number; accuracyPct: number } => {
      const res = settlePreExamReviewPaper(playerRef.current, input);
      commitPlayer(() => res.state);
      return { healedCount: res.healedCount, accuracyPct: res.accuracyPct };
    },
    [commitPlayer, playerRef],
  );

  const handleGradeExamOralChecks = useCallback(
    (weekKey: string, attemptId: string, grades: Record<string, OralGradeValue>) => {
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
    },
    [commitPlayer, playerRef],
  );

  const handleToggleRunGuided = useCallback(
    (runId: string) => {
      void import('../../core/parentSoloCheck')
        .then(({ toggleRunGuidedStatus }) => {
          commitPlayer((prev) => toggleRunGuidedStatus(prev, runId));
        })
        .catch(() => {});
    },
    [commitPlayer],
  );

  const handleRemoveSoloCheck = useCallback(
    (questSetId: string) => {
      commitPlayer((prev) => removeSoloCheckFromPlayer(prev, questSetId));
    },
    [commitPlayer],
  );

  const handleRecordBackup = useCallback(() => {
    commitPlayer((prev) => ({ ...prev, lastBackupAt: new Date().toISOString() }));
  }, [commitPlayer]);

  const handleChangeSpeechRateMode = useCallback(
    (mode: SpeechRateMode) => {
      commitPlayer((prev) => ({
        ...prev,
        speechRateMode: mode === 'slow' ? 'slow' : 'normal',
      }));
    },
    [commitPlayer],
  );

  const handleSaveHandwritingRecord = useCallback(
    (record: HandwritingRecord) => {
      commitPlayer((prev) => {
        const existing = prev.handwritingLog ?? [];
        const deduped = existing.filter((r) => r.id !== record.id);
        return {
          ...prev,
          handwritingLog: [record, ...deduped].slice(0, MAX_HANDWRITING_LOG),
        };
      });
    },
    [commitPlayer],
  );

  const handleDeleteHandwritingRecord = useCallback(
    (recordId: string, memoId?: string) => {
      if (memoId) {
        void deleteHandwritingSnapshot(memoId);
      }
      commitPlayer((prev) => {
        const next = (prev.handwritingLog ?? []).filter((r) => r.id !== recordId);
        if (next.length === 0) {
          const rest = { ...prev };
          delete rest.handwritingLog;
          return rest;
        }
        return { ...prev, handwritingLog: next };
      });
    },
    [commitPlayer],
  );

  return {
    handleSetParentPin,
    handleUpdateWeeklyGoal,
    handleUpdateWeeklyFocusTracks,
    handleRedeemWeeklyReward,
    handleSetBaselineTier,
    handleSaveWeeklySchedule,
    handleDeleteWeeklySchedule,
    handleSetScheduleRolloverPolicy,
    handleToggleDeferScheduleItemToWeekend,
    handleClaimDailyMissionChest,
    handleConsumeTestOutAttempt,
    handleRecordTestOutOutcome,
    handleUpdateWeeklyReportEmailConfig,
    handleUpdateWeeklyExamConfig,
    handleImportCustomExamQuestions,
    handleDeleteCustomExamQuestion,
    handleSettleWeeklyOfficialExam,
    handleSettlePreExamReview,
    handleGradeExamOralChecks,
    handleToggleRunGuided,
    handleRemoveSoloCheck,
    handleRecordBackup,
    handleChangeSpeechRateMode,
    handleSaveHandwritingRecord,
    handleDeleteHandwritingRecord,
  };
}
