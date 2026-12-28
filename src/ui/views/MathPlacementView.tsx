import React from 'react';
import type { DifficultyTier } from '../../core/types';
import {
  createMathPlacementSession,
  MATH_PLACEMENT_BONUS_TOKENS,
  submitMathPlacementAnswer,
} from '../../subjects/math/mathPlacement';
import { BUILTIN_MATH_SETS, MATH_TIER_META } from '../../subjects/math/questSets';
import { MathVisual } from '../artwork/MathVisual';
import { MathText } from '../components/MathText';
import { PlacementShell, type PlacementShellCopy } from '../components/PlacementShell';

interface MathPlacementViewProps {
  equippedCollectibleId: string;
  alreadyCompleted?: boolean;
  onExit: () => void;
  onComplete: (recommendedTier: DifficultyTier) => void;
  onGoToMarket: () => void;
}

const MATH_PLACEMENT_COPY: PlacementShellCopy = {
  exitLabel: 'Exit',
  progressLabel: (cur, total) => `Math Warm-Up ${cur} of ${total}`,
  correctBadgeText: 'Nice!',
  continueAfterWrongLabel: 'Got It, Next',
  recommendedPrefix: 'Recommended: ',
  completeHeading: 'Math Warm-Up Complete!',
  scoreSummaryLabel: (score, total) => `${score}/${total} clean hits`,
  firstRunRewardSuffix: (bonusAmount) => (
    <>
      Unlocked <strong className="text-[#D97706]">+{bonusAmount} Tokens</strong> (2 Mystery Packs!)
    </>
  ),
  recheckNotice: 'Level updated! (Recheck · +0 Tokens)',
  marketCtaFirstRun: 'Open 2 Packs Now!',
  marketCtaRecheck: 'Visit Pack Market',
  startQuestsCta: (shortLabel) => `Start ${shortLabel} Math Quests`,
  choiceButtonTabular: true,
};

export const MathPlacementView: React.FC<MathPlacementViewProps> = ({
  equippedCollectibleId,
  alreadyCompleted = false,
  onExit,
  onComplete,
  onGoToMarket,
}) => (
  <PlacementShell
    equippedCollectibleId={equippedCollectibleId}
    alreadyCompleted={alreadyCompleted}
    bonusTokens={MATH_PLACEMENT_BONUS_TOKENS}
    createSession={() => createMathPlacementSession(BUILTIN_MATH_SETS)}
    submitAnswer={submitMathPlacementAnswer}
    getTierInfo={(tier) => MATH_TIER_META[tier]}
    copy={MATH_PLACEMENT_COPY}
    getQuestionModel={(session) => {
      const q = session.currentQuestion;
      if (!q) return null;
      return {
        index: q.index,
        tier: q.tier,
        correctKey: q.correctAnswer,
        choices: q.choices.map((c) => ({ key: c, content: <MathText text={c} /> })),
        speechText: q.promptText,
        speechLang: 'en-US',
        speechAriaLabel: 'Read math problem aloud',
        correctAnswerDisplay: q.correctAnswer,
        wrongFeedbackText: <MathText text={`${q.correctAnswer} · ${q.explanation}`} />,
        renderPrompt: () => (
          <>
            <p className="font-display text-xl sm:text-2xl font-extrabold text-[#1C1917] leading-snug tabular-nums">
              <MathText text={q.promptText} />
            </p>
            {q.visual && (
              <div className="rounded-xl bg-white border border-[#E7E2D8] p-3">
                <MathVisual spec={q.visual} />
              </div>
            )}
          </>
        ),
      };
    }}
    onExit={onExit}
    onComplete={onComplete}
    onGoToMarket={onGoToMarket}
  />
);
