import React from 'react';
import type { DifficultyTier } from '../../core/types';
import {
  CHINESE_PLACEMENT_BONUS_TOKENS,
  createChinesePlacementSession,
  submitChinesePlacementAnswer,
} from '../../subjects/chinese/chinesePlacement';
import { BUILTIN_CHINESE_SETS, CHINESE_TIER_META } from '../../subjects/chinese/wordSets';
import { PlacementShell, type PlacementShellCopy } from '../components/PlacementShell';
import { RubyWord } from '../components/RubyWord';

interface ChinesePlacementViewProps {
  equippedCollectibleId: string;
  alreadyCompleted?: boolean;
  showZhuyin: boolean;
  onToggleZhuyin: () => void;
  onExit: () => void;
  onComplete: (recommendedTier: DifficultyTier) => void;
  onGoToMarket: () => void;
}

const CHINESE_PLACEMENT_COPY: PlacementShellCopy = {
  exitLabel: '離開',
  progressLabel: (cur, total) => `中文暖身 ${cur} / ${total}`,
  correctBadgeText: '答對了！',
  continueAfterWrongLabel: '懂了，下一題',
  recommendedPrefix: '推薦起始等級：',
  completeHeading: '中文暖身完成！',
  scoreSummaryLabel: (score, total) => `答對 ${score}/${total} 題`,
  firstRunRewardSuffix: (bonusAmount) => (
    <>
      獲得 <strong className="text-[#D97706]">+{bonusAmount} Tokens</strong>（可抽 2 包盲盒！）
    </>
  ),
  recheckNotice: '已完成等級調整（重測不重複發放代幣）',
  marketCtaFirstRun: '立刻抽 2 包盲盒！',
  marketCtaRecheck: '前往盲盒商店',
  startQuestsCta: (shortLabel) => `開始 ${shortLabel} 中文關卡`,
};

export const ChinesePlacementView: React.FC<ChinesePlacementViewProps> = ({
  equippedCollectibleId,
  alreadyCompleted = false,
  onExit,
  onComplete,
  onGoToMarket,
}) => {
  // Default Zhuyin OFF during calibration so strong oral speakers are placed by genuine Hanzi reading
  const [placementZhuyin, setPlacementZhuyin] = React.useState(false);

  return (
    <PlacementShell
      equippedCollectibleId={equippedCollectibleId}
      alreadyCompleted={alreadyCompleted}
      bonusTokens={CHINESE_PLACEMENT_BONUS_TOKENS}
      createSession={() => createChinesePlacementSession(BUILTIN_CHINESE_SETS)}
      submitAnswer={submitChinesePlacementAnswer}
      getTierInfo={(tier) => CHINESE_TIER_META[tier]}
      copy={CHINESE_PLACEMENT_COPY}
      headerLeftExtra={
        <button
          type="button"
          onClick={() => setPlacementZhuyin((v) => !v)}
          className={`qv-btn min-h-[40px] rounded-full border-2 px-3 py-1 text-xs font-extrabold ${
            placementZhuyin
              ? 'border-[#1C1917] bg-[#FEF3C7] text-[#92400E]'
              : 'border-[#E7E2D8] bg-white text-[#57534E]'
          }`}
        >
          測驗注音：{placementZhuyin ? '開' : '關（測認字）'}
        </button>
      }
      getQuestionModel={(session) => {
        const q = session.currentQuestion;
        if (!q) return null;
        return {
          index: q.index,
          tier: q.tier,
          correctKey: q.correctWord,
          choices: q.choices.map((c) => ({
            key: c.word,
            content: (
              <RubyWord
                word={c.word}
                zhuyin={c.zhuyin}
                showZhuyin={placementZhuyin}
                zhuyinClassName="text-white/90"
              />
            ),
          })),
          speechText: q.promptText.replace('___', '空格'),
          speechLang: 'zh-TW',
          speechAriaLabel: '朗讀題目',
          correctAnswerDisplay: q.correctWord,
          wrongFeedbackText: `${q.correctWord} = ${q.targetWord.plainBridge} (${q.targetWord.englishBridge})`,
          renderPrompt: (revealedAnswer) => (
            <p className="font-display text-xl sm:text-2xl font-extrabold text-[#1C1917] leading-relaxed">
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
};
