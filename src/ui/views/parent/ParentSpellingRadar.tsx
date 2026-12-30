import React, { useMemo } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  Mic,
  Printer,
  Settings2,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { getLocalDateKey } from '../../../core/date';
import type { PlayerState } from '../../../core/types';
import {
  computeBeeLevelMastery,
  computeTopWeakOriginsForParent,
  getGlobalSpellingFlagCounts,
} from '../../../subjects/english/spellingDiagnosticEngine';
import { computeSpellingExamSnapshot } from '../../../subjects/english/spellingExamEngine';
import {
  BEE_LEVEL_META,
  SPELLING_ORIGIN_GUIDES,
  type SpellingBeeLevel,
} from '../../../subjects/english/spellingOrigins';
import { getSpellingZhMeaning } from '../../../subjects/english/spellingZhMeanings';

interface ParentSpellingRadarProps {
  player: PlayerState;
  embedded?: boolean;
  onOpenExamSetup?: () => void;
  onOpenPronouncer?: () => void;
  onOpenPrintPrepSheet?: () => void;
}

export const ParentSpellingRadar: React.FC<ParentSpellingRadarProps> = ({
  player,
  embedded = false,
  onOpenExamSetup,
  onOpenPronouncer,
  onOpenPrintPrepSheet,
}) => {
  const todayKey = getLocalDateKey();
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
  const examSnap = useMemo(
    () => computeSpellingExamSnapshot(player, todayKey),
    [player, todayKey],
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
            🐝 Spelling Bee 備賽倒數、記憶曲線與弱字分析（{spellingFlagCounts.totalWords} 詞）
          </h2>
          <p className="text-xs font-semibold text-[#57534E]">
            分開記錄「✅ 考過已會」、「🔄 SRS 到期需確認」與「👀 自己勾會」，支援學校 500 詞大字表與多語音發音官口考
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

      {/* Exam Countdown & Pacing Control Card */}
      {examSnap ? (
        <div
          data-testid="parent-spelling-exam-card"
          className="rounded-2xl border-2 border-[#F59E0B] bg-gradient-to-br from-[#FFFBEB] via-white to-[#FEF3C7]/60 p-4 space-y-3"
        >
          <div className="flex flex-wrap items-start justify-between gap-2.5">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] border border-[#F59E0B] px-2.5 py-0.5 text-[11px] font-extrabold text-[#92400E] tabular-nums">
                  <CalendarClock className="h-3.5 w-3.5" />
                  <span>
                    {examSnap.daysUntilExam > 0
                      ? `倒數 ${examSnap.daysUntilExam} 天（${examSnap.plan.examDate}）`
                      : examSnap.daysUntilExam === 0
                        ? `🌟 今天比賽日（${examSnap.plan.examDate}）`
                        : `🏆 已過考期（${examSnap.plan.examDate}）`}
                  </span>
                </span>
                <span className="rounded-full border border-[#DDD6FE] bg-[#F5F3FF] px-2.5 py-0.5 text-[11px] font-extrabold text-[#6D28D9]">
                  {examSnap.phaseLabelZh}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${
                    examSnap.paceStatus === 'behind'
                      ? 'border-[#FCA5A5] bg-[#FEF2F2] text-[#B91C1C]'
                      : examSnap.paceStatus === 'ahead' || examSnap.paceStatus === 'completed'
                        ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]'
                        : 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]'
                  }`}
                >
                  {examSnap.paceStatus === 'behind'
                    ? '⚠️ 進度落後（建議加密練習）'
                    : examSnap.paceStatus === 'completed'
                      ? '👑 已達考前完熟'
                      : examSnap.paceStatus === 'ahead'
                        ? '✨ 節奏超前'
                        : '✅ 進度穩健'}
                </span>
              </div>
              <h3 className="font-display text-base font-extrabold text-[#1C1917]">
                🎯 {examSnap.plan.title} · {examSnap.scopeLabelZh}（{examSnap.totalWords} 詞）
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {onOpenPronouncer && (
                <button
                  type="button"
                  data-testid="parent-spelling-open-pronouncer"
                  onClick={onOpenPronouncer}
                  className="qv-btn inline-flex items-center gap-1 rounded-xl border-2 border-[#1C1917] bg-[#1E1B4B] px-3 py-1.5 text-xs font-extrabold text-[#FDE047]"
                >
                  <Mic className="h-3.5 w-3.5" />
                  <span>多語音發音官口考</span>
                </button>
              )}
              {onOpenPrintPrepSheet && (
                <button
                  type="button"
                  data-testid="parent-spelling-open-print"
                  onClick={onOpenPrintPrepSheet}
                  className="qv-btn inline-flex items-center gap-1 rounded-xl border-2 border-[#1C1917] bg-white px-3 py-1.5 text-xs font-extrabold text-[#1C1917]"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>印高危小抄</span>
                </button>
              )}
              {onOpenExamSetup && (
                <button
                  type="button"
                  data-testid="parent-spelling-edit-plan"
                  onClick={onOpenExamSetup}
                  className="qv-btn inline-flex items-center gap-1 rounded-xl border border-[#D6C7B2] bg-white px-2.5 py-1.5 text-xs font-extrabold text-[#57534E]"
                >
                  <Settings2 className="h-3.5 w-3.5" />
                  <span>調整計畫</span>
                </button>
              )}
            </div>
          </div>

          {/* Readiness & 5-State KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs tabular-nums">
            <div className="rounded-xl border border-[#DDD6FE] bg-[#F5F3FF]/70 p-2.5">
              <div className="text-[11px] font-bold text-[#6D28D9]">誠實備戰度</div>
              <div className="font-display text-lg font-extrabold text-[#5B21B6]">
                {examSnap.readinessPct}%
              </div>
              <div className="text-[10px] font-semibold text-[#7C3AED]">
                預期基準 {examSnap.expectedReadinessPct}%
              </div>
            </div>
            <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5]/70 p-2.5">
              <div className="text-[11px] font-bold text-[#047857]">✅ 穩固已精熟</div>
              <div className="font-display text-lg font-extrabold text-[#065F46]">
                {examSnap.freshVerifiedCount}
              </div>
              <div className="text-[10px] font-semibold text-[#047857]">
                口考／無方塊 {examSnap.oralVerifiedCount} 詞
              </div>
            </div>
            <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-2.5">
              <div className="text-[11px] font-bold text-[#B45309]">🔄 SRS 到期確認</div>
              <div className="font-display text-lg font-extrabold text-[#92400E]">
                {examSnap.dueReviewCount}
              </div>
              <div className="text-[10px] font-semibold text-[#B45309]">
                未來 3 天到期 +{examSnap.upcomingDue3DaysCount}
              </div>
            </div>
            <div className="rounded-xl border border-[#FED7AA] bg-[#FFF7ED] p-2.5">
              <div className="text-[11px] font-bold text-[#C2410C]">🟠 不熟待複習</div>
              <div className="font-display text-lg font-extrabold text-[#9A3412]">
                {examSnap.needReviewCount}
              </div>
              <div className="text-[10px] font-semibold text-[#C2410C]">
                高危候選共 {examSnap.troubleWords.length} 詞
              </div>
            </div>
            <div className="rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] p-2.5">
              <div className="text-[11px] font-bold text-[#57534E]">⬜ 尚未考過</div>
              <div className="font-display text-lg font-extrabold text-[#1C1917]">
                {examSnap.untestedCount}
              </div>
              <div className="text-[10px] font-semibold text-[#57534E]">
                每日建議 {examSnap.dailyQuota.totalTarget} 詞
              </div>
            </div>
          </div>

          {examSnap.dailyQuota.exceedsComfortableCap && (
            <div className="flex items-center gap-2 rounded-xl border border-[#F59E0B] bg-[#FEF3C7]/70 px-3 py-2 text-xs font-extrabold text-[#92400E]">
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#D97706]" />
              <span>
                距離考前緩衝期每天至少需新掃 {examSnap.dailyQuota.requiredNewPerStudyDay} 詞（合計{' '}
                {examSnap.dailyQuota.totalTarget} 詞，已超過設定舒適上限{' '}
                {examSnap.dailyQuota.comfortableCap} 詞），建議週末多安排 1–2 次口考！
              </span>
            </div>
          )}

          {/* Top 10 Chronic Trouble Words */}
          {examSnap.troubleWords.length > 0 && (
            <div className="rounded-xl border border-[#FED7AA] bg-white p-3 space-y-2">
              <div className="text-xs font-extrabold text-[#9A3412]">
                🔥 最需盯緊的 Top {Math.min(10, examSnap.troubleWords.length)} 高危頑固字（依錯誤次數與 SRS 到期急迫度排序）
              </div>
              <div className="flex flex-wrap gap-1.5">
                {examSnap.troubleWords.slice(0, 10).map((tw) => {
                  const zh = tw.item.zhMeaning || getSpellingZhMeaning(tw.item.word);
                  return (
                    <span
                      key={tw.item.word}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-extrabold ${
                        tw.status === 'need-review'
                          ? 'border-[#FDBA74] bg-[#FFF7ED] text-[#9A3412]'
                          : 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]'
                      }`}
                    >
                      <span>{tw.item.word}</span>
                      {zh && <span className="font-bold opacity-80">({zh})</span>}
                      {tw.missedCount > 0 && (
                        <span className="rounded-full bg-white px-1.5 text-[10px] text-[#DC2626] tabular-nums">
                          錯 {tw.missedCount}×
                        </span>
                      )}
                      {tw.dueForReview && tw.status !== 'need-review' && (
                        <span className="text-[10px] text-[#B45309]">🔄到期</span>
                      )}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {/* Recent Mock Bee & Oral Pronouncer History */}
          {(examSnap.plan.mockHistory?.length ?? 0) > 0 && (
            <div className="rounded-xl border border-[#E5DFD3] bg-white p-3 space-y-1.5">
              <div className="text-xs font-extrabold text-[#1C1917] inline-flex items-center gap-1.5">
                <Trophy className="h-3.5 w-3.5 text-[#D97706]" />
                <span>近期全真模擬賽 ／ 多語音口考紀錄（最新 5 場）</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {examSnap.plan.mockHistory!.slice(0, 5).map((mh) => (
                  <div
                    key={mh.id}
                    className="rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] px-2.5 py-1.5 text-[11px] font-bold text-[#44403C] tabular-nums"
                  >
                    <span className="font-extrabold text-[#1C1917]">
                      {mh.mode === 'oral-pronouncer' ? '🎙️ 口考' : '🎭 模擬賽'}
                    </span>{' '}
                    · {mh.dateKey} ·{' '}
                    <span
                      className={
                        mh.accuracyPct >= 85
                          ? 'text-[#059669] font-extrabold'
                          : 'text-[#C2410C] font-extrabold'
                      }
                    >
                      {mh.correctCount}/{mh.totalWords} ({mh.accuracyPct}%)
                    </span>
                    {mh.maxStreak > 0 && <span> · 連對 {mh.maxStreak}</span>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        onOpenExamSetup && (
          <div className="rounded-2xl border-2 border-dashed border-[#F59E0B] bg-[#FFFBEB]/70 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="font-display text-sm font-extrabold text-[#92400E] inline-flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-[#D97706]" />
                <span>即將參加學校或區域 Spelling Bee？開啟考期倒數與考前記憶曲線！</span>
              </div>
              <p className="text-xs font-semibold text-[#78350F]">
                可選擇內建三級或匯入學校 500 詞官方字表，自動算出每天配額、排入首頁課表，並解鎖多語音電腦發音官口考！
              </p>
            </div>
            <button
              type="button"
              data-testid="parent-spelling-setup-plan-btn"
              onClick={onOpenExamSetup}
              className="qv-arcade-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#F59E0B] px-4 py-1.5 font-display text-xs font-extrabold text-[#1C1917]"
              style={{ borderBottomColor: '#B45309' }}
            >
              <CalendarClock className="h-4 w-4" />
              <span>設定比賽倒數計畫</span>
            </button>
          </div>
        )
      )}

      {/* 3-Level Built-in Mastery Grid */}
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

      {/* Top 5 Weak Word Origins */}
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
