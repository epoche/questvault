import React, { useMemo } from 'react';
import type { PlayerState } from '../../../core/types';
import {
  computeBeeLevelMastery,
  computeTopWeakOriginsForParent,
  getGlobalSpellingFlagCounts,
} from '../../../subjects/english/spellingDiagnosticEngine';
import {
  BEE_LEVEL_META,
  SPELLING_ORIGIN_GUIDES,
  type SpellingBeeLevel,
} from '../../../subjects/english/spellingOrigins';

interface ParentSpellingRadarProps {
  player: PlayerState;
  embedded?: boolean;
}

export const ParentSpellingRadar: React.FC<ParentSpellingRadarProps> = ({
  player,
  embedded = false,
}) => {
  const spellingDiagnosticSummaries = useMemo(
    () =>
      (['one-bee', 'two-bee', 'three-bee'] as const satisfies readonly SpellingBeeLevel[]).map(
        (lvl) => computeBeeLevelMastery(lvl, player),
      ),
    [player],
  );
  const spellingFlagCounts = useMemo(() => getGlobalSpellingFlagCounts(player), [player]);
  const topWeakSpellingOrigins = useMemo(
    () => computeTopWeakOriginsForParent(player, 5),
    [player],
  );

  return (
    <section
      data-testid="parent-spelling-diagnostic-radar"
      className={
        embedded
          ? 'space-y-4'
          : 'qv-surface rounded-3xl p-5 sm:p-6 space-y-4 border-2 border-[#FDE68A] bg-[#FFFDF7]'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-extrabold text-[#1C1917]">
            🐝 Spelling Bee 分級測驗與弱字分析（{spellingFlagCounts.totalWords} 詞）
          </h2>
          <p className="text-xs font-semibold text-[#57534E]">
            分開記錄「✅ 考過已會」與「👀 自己勾會」，一眼看懂三級進度與常錯字源
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-extrabold tabular-nums">
          <span className="rounded-full border border-[#FED7AA] bg-[#FFF7ED] px-3 py-1 text-[#C2410C]">
            🟠 待複習不熟：{spellingFlagCounts.needReview} 詞
          </span>
          <span className="rounded-full border border-[#BAE6FD] bg-[#F0F9FF] px-3 py-1 text-[#0369A1]">
            👀 自己勾會（待抽考）：{spellingFlagCounts.selfKnown} 詞
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {spellingDiagnosticSummaries.map((m) => {
          const meta = BEE_LEVEL_META[m.level];
          return (
            <div
              key={m.level}
              className="rounded-2xl border-2 border-[#E5DFD3] bg-white p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="font-display text-sm font-extrabold"
                  style={{ color: meta.accentHex }}
                >
                  {meta.bees} {meta.label}
                </span>
                {m.earnedTier === 'crown' ? (
                  <span className="rounded-full border border-[#F59E0B] bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-extrabold text-[#92400E]">
                    👑 金色皇冠
                  </span>
                ) : m.earnedTier === 'trophy' ? (
                  <span className="rounded-full border border-[#34D399] bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-extrabold text-[#047857]">
                    🏅 過關金盃
                  </span>
                ) : (
                  <span className="rounded-full border border-[#E5DFD3] bg-[#FAF8F4] px-2 py-0.5 text-[10px] font-extrabold text-[#57534E]">
                    挑戰中
                  </span>
                )}
              </div>

              <div className="space-y-1 text-xs font-bold text-[#44403C] tabular-nums">
                <div className="flex justify-between">
                  <span>已考過進度</span>
                  <span className="text-[#2563EB] font-extrabold">
                    {m.testedCount}/{m.totalWords} ({m.testedPct}%)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>✅ 考過已會</span>
                  <span className="text-[#059669] font-extrabold">
                    {m.verifiedCount}/{m.totalWords} ({m.verifiedPct}%)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>🩺 小測最高分</span>
                  <span className="text-[#6D28D9] font-extrabold">
                    {m.quickAttempts > 0 ? `${m.bestQuickPct}%（共 ${m.quickAttempts} 次）` : '還沒測過'}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-[#FDE68A] bg-white p-3.5 space-y-2">
        <div className="text-xs font-extrabold text-[#92400E]">
          🧭 最常錯的前五大字源（依「🟠 不熟待複習」詞數排序）
        </div>
        {topWeakSpellingOrigins.length === 0 ? (
          <p className="text-xs font-semibold text-[#78716C]">
            目前還沒有不熟單字。讓孩子先做一次「分級測驗／考全部」或在 Study List 標記不熟的字，這裡就會自動列出最常錯的字源規則！
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {topWeakSpellingOrigins.map((row) => {
              const guide = SPELLING_ORIGIN_GUIDES[row.originId];
              return (
                <div
                  key={row.originId}
                  className="rounded-xl border border-[#FED7AA] bg-[#FFF7ED]/70 px-3 py-2 space-y-0.5"
                >
                  <div className="flex items-center justify-between gap-1 text-xs font-extrabold text-[#9A3412]">
                    <span>
                      {row.emoji} {row.label}（{row.zhLabel}）
                    </span>
                    <span className="tabular-nums">🟠 {row.needReviewCount} 詞</span>
                  </div>
                  <p className="text-[11px] font-semibold text-[#78350F] line-clamp-2">
                    {guide.decodingTip}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
