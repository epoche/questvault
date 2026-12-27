import React from 'react';
import type { DifficultyTier } from '../../core/types';
import {
  createPlacementSession,
  PLACEMENT_BONUS_TOKENS,
  submitPlacementAnswer,
} from '../../subjects/english/placement';
import { BUILTIN_WORD_SETS, TIER_META } from '../../subjects/english/wordSets';
import { PlacementShell, type PlacementShellCopy } from '../components/PlacementShell';

interface PlacementViewProps {
  equippedCollectibleId: string;
  alreadyCompleted?: boolean;
  onExit: () => void;
  onComplete: (recommendedTier: DifficultyTier) => void;
  onGoToMarket: () => void;
}

const ENGLISH_PLACEMENT_COPY: PlacementShellCopy = {
  exitLabel: 'Exit',
  progressLabel: (cur, total) => `Warm-Up ${cur} of ${total}`,
  correctBadgeText: 'Nice!',
  continueAfterWrongLabel: 'Got It, Next',
  recommendedPrefix: 'Recommended: ',
  completeHeading: 'Warm-Up Complete!',
  scoreSummaryLabel: (score, total) => `${score}/${total} clean hits`,
  firstRunRewardSuffix: (bonusAmount) => (
    <>
      Unlocked <strong className="text-[#D97706]">+{bonusAmount} Tokens</strong> (2 Mystery Packs!)
    </>
  ),
  recheckNotice: 'Level updated! (Recheck · +0 Tokens)',
  marketCtaFirstRun: 'Open 2 Packs Now!',
  marketCtaRecheck: 'Visit Pack Market',
  startQuestsCta: (shortLabel) => `Start ${shortLabel} Quests`,
};

export const PlacementView: React.FC<PlacementViewProps> = ({
  equippedCollectibleId,
  alreadyCompleted = false,
  onExit,
  onComplete,
  onGoToMarket,
}) => (
  <PlacementShell
    equippedCollectibleId={equippedCollectibleId}
    alreadyCompleted={alreadyCompleted}
    bonusTokens={PLACEMENT_BONUS_TOKENS}
    createSession={() => createPlacementSession(BUILTIN_WORD_SETS)}
    submitAnswer={submitPlacementAnswer}
    getTierInfo={(tier) => TIER_META[tier]}
    copy={ENGLISH_PLACEMENT_COPY}
    getQuestionModel={(session) => {
      const q = session.currentQuestion;
      if (!q) return null;
      return {
        index: q.index,
        tier: q.tier,
        correctKey: q.correctWord,
        choices: q.choices.map((c) => ({ key: c, content: c })),
        speechText: q.promptText.replace('___', 'blank'),
        speechLang: 'en-US',
        speechAriaLabel: 'Read sentence aloud',
        correctAnswerDisplay: q.correctWord,
        wrongFeedbackText: `${q.correctWord} = ${q.targetWord.plainBridge}`,
        renderPrompt: (revealedAnswer) => (
          <p className="font-display text-xl sm:text-2xl font-extrabold text-[#1C1917] leading-snug">
            {q.promptText.split('___').map((part, i, arr) => (
              <React.Fragment key={i}>
                {part}
                {i < arr.length - 1 && (
                  <span className="mx-1.5 inline-block rounded-xl border-2 border-dashed border-[#2563EB] bg-[#EFF6FF] px-3 py-0.5 text-[#2563EB]">
                    {revealedAnswer ?? '_____'}
                  </span>
                )}
              </React.Fragment>
            ))}
          </p>
        ),
      };
    }}
    onExit={onExit}
    onComplete={onComplete}
    onGoToMarket={onGoToMarket}
  />
);
