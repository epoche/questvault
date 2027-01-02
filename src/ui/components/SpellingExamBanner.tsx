import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Gift,
  Mic,
  Play,
  Settings2,
  Target,
} from 'lucide-react';
import { getLocalDateKey } from '../../core/date';
import type { PlayerState, SpellingExamMilestonePct } from '../../core/types';
import type { SpellingExamSnapshot } from '../../subjects/english/spellingExamEngine';
import {
  getSpellingNeedReviewStats,
  SPELLING_EXAM_MILESTONE_REWARDS,
} from '../../subjects/english/spellingStateHelpers';
import { useIsChildZh } from '../i18n/ChildLangContext';

interface SpellingExamBannerProps {
  player: PlayerState;
  isZh?: boolean;
  onStartDailyPrep: () => void;
  onStartMistakeRetest?: (scope: 'today' | 'all') => void;
  onOpenPronouncer?: () => void;
  onOpenSetup?: () => void;
  onClaimMilestone?: (milestone: SpellingExamMilestonePct) => void;
}

/**
 * Compact HomeView countdown banner rendered ONLY when an active SpellingExamPlan exists.
 * Lazily imports `spellingExamEngine` so users without a Spelling Bee exam date pay zero bundle cost.
 * Stacks vertically on narrow 390px mobile screens (`flex-col sm:flex-row`) to avoid badge collisions.
 */
export const SpellingExamBanner: React.FC<SpellingExamBannerProps> = ({
  player,
  isZh: isZhProp,
  onStartDailyPrep,
  onStartMistakeRetest,
  onOpenPronouncer,
  onOpenSetup,
  onClaimMilestone,
}) => {
  const ctxIsZh = useIsChildZh();
  const isZh = isZhProp ?? ctxIsZh;
  const [snap, setSnap] = useState<SpellingExamSnapshot | null>(null);
  const hasPlan = Boolean(player.spellingExamPlan);
  const todayKey = getLocalDateKey();
  const mistakeStats = useMemo(
    () => getSpellingNeedReviewStats(player, todayKey),
    [player.spellingWordFlags, player.spellingVerifiedWords, todayKey],
  );

  useEffect(() => {
    if (!hasPlan) {
      setSnap(null);
      return;
    }
    let active = true;
    void import('../../subjects/english/spellingExamEngine')
      .then(({ computeSpellingExamSnapshot }) => {
        if (active) {
          setSnap(computeSpellingExamSnapshot(player, todayKey));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [
    hasPlan,
    player.spellingExamPlan,
    player.spellingWordFlags,
    player.spellingVerifiedWords,
    player.customSpellingSets,
    player.spellingExamDailyBonusDateKey,
    player.spellingExamMilestoneClaimedDates,
    todayKey,
  ]);

  if (!hasPlan || !snap) return null;

  const nextMilestone = snap.claimableMilestones[0] ?? null;
  const countdownText =
    snap.daysUntilExam > 0
      ? isZh
        ? `倒數 ${snap.daysUntilExam} 天`
        : `${snap.daysUntilExam}d left`
      : snap.daysUntilExam === 0
        ? isZh
          ? '🌟 今天比賽！'
          : '🌟 Exam Day!'
        : isZh
          ? '🏆 已完賽'
          : '🏆 Completed';

  const paceBadge =
    snap.paceStatus === 'behind'
      ? {
          cls: 'border-[#FDBA74] bg-[#FFF7ED] text-[#C2410C]',
          text: isZh ? '⚡ 進度稍緊' : '⚡ Catch Up',
        }
      : snap.paceStatus === 'ahead' || snap.paceStatus === 'completed'
        ? {
            cls: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]',
            text: isZh ? '✨ 節奏超前' : '✨ Ahead',
          }
        : {
            cls: 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]',
            text: isZh ? '✅ 穩定推進' : '✅ On Track',
          };

  return (
    <section
      data-testid="home-spelling-exam-banner"
      className="rounded-3xl border-2 border-[#1C1917] bg-gradient-to-r from-[#FFFBEB] via-white to-[#FEF3C7]/75 px-4 py-3.5 sm:px-5 shadow-[0_4px_0_#1C1917] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full border border-[#F59E0B] bg-[#FEF3C7] px-2.5 py-0.5 text-[11px] font-extrabold text-[#92400E] tabular-nums">
            <CalendarClock className="h-3.5 w-3.5" />
            <span>{countdownText}</span>
          </span>
          <span
            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-extrabold ${paceBadge.cls}`}
          >
            {paceBadge.text}
          </span>
          <span className="rounded-full border border-[#DDD6FE] bg-[#F5F3FF] px-2 py-0.5 text-[11px] font-extrabold text-[#6D28D9] tabular-nums">
            {isZh ? `備戰度 ${snap.readinessPct}%` : `Ready ${snap.readinessPct}%`}
          </span>
          {snap.tileOnlyVerifiedCount > 0 && (
            <span
              data-testid="home-spelling-tile-only-badge"
              className="rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2 py-0.5 text-[11px] font-extrabold text-[#92400E] tabular-nums"
            >
              ⌨️ {isZh ? `待盲拼 ${snap.tileOnlyVerifiedCount}` : `${snap.tileOnlyVerifiedCount} blind-check`}
            </span>
          )}
          {snap.dueReviewCount > 0 && (
            <span className="rounded-full border border-[#FED7AA] bg-[#FFF7ED] px-2 py-0.5 text-[11px] font-extrabold text-[#C2410C] tabular-nums">
              🔄 {isZh ? `到期 ${snap.dueReviewCount}` : `${snap.dueReviewCount} due`}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <h2 className="font-display text-sm sm:text-base font-extrabold text-[#1C1917] truncate">
            🐝 {snap.plan.title}
          </h2>
          <span className="text-xs font-bold text-[#57534E] tabular-nums">
            {snap.todayProgress.goalMet ? (
              <span className="text-[#047857]">
                {isZh
                  ? `✅ 今日目標達標（${snap.todayProgress.practiced}/${snap.dailyQuota.totalTarget} 詞）`
                  : `✅ Today's Goal Met (${snap.todayProgress.practiced}/${snap.dailyQuota.totalTarget} words)`}
              </span>
            ) : isZh ? (
              `今日備賽 ${snap.todayProgress.practiced}/${snap.dailyQuota.totalTarget} 詞（新字 ${snap.dailyQuota.newWordsTarget} · 複習 ${snap.dailyQuota.reviewWordsTarget}）`
            ) : (
              `Today ${snap.todayProgress.practiced}/${snap.dailyQuota.totalTarget} words (${snap.dailyQuota.newWordsTarget} new · ${snap.dailyQuota.reviewWordsTarget} review)`
            )}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {nextMilestone && onClaimMilestone && (
          <button
            type="button"
            data-testid="home-spelling-claim-milestone"
            onClick={() => onClaimMilestone(nextMilestone)}
            className="qv-arcade-btn inline-flex min-h-[40px] items-center gap-1 rounded-2xl border-2 border-[#1C1917] bg-[#F59E0B] px-3 py-1.5 font-display text-xs font-extrabold text-[#1C1917] tabular-nums"
            style={{ borderBottomColor: '#B45309' }}
          >
            <Gift className="h-3.5 w-3.5" />
            <span>
              {nextMilestone}% +{SPELLING_EXAM_MILESTONE_REWARDS[nextMilestone]}
            </span>
          </button>
        )}

        <button
          type="button"
          data-testid="home-spelling-start-daily-prep"
          onClick={onStartDailyPrep}
          className={`qv-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] px-3.5 py-1.5 font-display text-xs sm:text-sm font-extrabold ${
            snap.todayProgress.goalMet
              ? 'bg-[#ECFDF5] text-[#047857]'
              : 'bg-[#7C3AED] text-white shadow-[0_3px_0_#4C1D95]'
          }`}
        >
          {snap.todayProgress.goalMet ? (
            <>
              <CheckCircle2 className="h-4 w-4" />
              <span>{isZh ? '再加練一輪' : 'Bonus Prep'}</span>
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>
                {isZh
                  ? `今日備賽 (${snap.todayProgress.remaining || snap.dailyQuota.totalTarget} 詞)`
                  : `Daily Prep (${snap.todayProgress.remaining || snap.dailyQuota.totalTarget})`}
              </span>
            </>
          )}
        </button>

        {onStartMistakeRetest && mistakeStats.totalCount > 0 && (
          <button
            type="button"
            data-testid="home-spelling-retest-mistakes"
            onClick={() =>
              onStartMistakeRetest(mistakeStats.todayCount > 0 ? 'today' : 'all')
            }
            className="qv-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#EA580C] px-3 py-1.5 font-display text-xs font-extrabold text-white tabular-nums"
          >
            <Target className="h-3.5 w-3.5 shrink-0" />
            <span>
              {mistakeStats.todayCount > 0
                ? isZh
                  ? `重考今日錯字 (${mistakeStats.todayCount})`
                  : `Retest Missed (${mistakeStats.todayCount})`
                : isZh
                  ? `重考錯字 (${mistakeStats.totalCount})`
                  : `Retest Weak (${mistakeStats.totalCount})`}
            </span>
          </button>
        )}

        {onOpenPronouncer && (
          <button
            type="button"
            data-testid="home-spelling-open-pronouncer"
            onClick={onOpenPronouncer}
            className="qv-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#1E1B4B] px-3 py-1.5 font-display text-xs font-extrabold text-[#FDE047]"
          >
            <Mic className="h-3.5 w-3.5" />
            <span>{isZh ? '多語音口考' : 'Oral Quiz'}</span>
          </button>
        )}

        {onOpenSetup && (
          <button
            type="button"
            aria-label={isZh ? '調整備賽倒數設定' : 'Edit Spelling Bee exam plan'}
            onClick={onOpenSetup}
            className="qv-btn inline-flex h-[42px] w-[42px] items-center justify-center rounded-2xl border-2 border-[#E5DFD3] bg-white text-[#57534E]"
          >
            <Settings2 className="h-4 w-4" />
          </button>
        )}
      </div>
    </section>
  );
};
