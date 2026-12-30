import React, { useRef } from 'react';
import {
  Brain,
  CalendarCheck2,
  CheckCircle2,
  ExternalLink,
  Gift,
  Mic,
  Play,
  RotateCcw,
  Sparkles,
  Tv,
  X,
  Zap,
} from 'lucide-react';
import type {
  DelayedReviewItem,
  ParentVerifiedBonusNotice,
  SubjectId,
} from '../../core/types';
import {
  DAILY_MISSION_CHEST_BONUS,
  SCHEDULE_DAY_LABELS,
  type TodayMissionSnapshot,
} from '../../core/weeklySchedule';

import { useIsChildZh } from '../i18n/ChildLangContext';

interface TodayMissionBoardProps {
  snapshot: TodayMissionSnapshot;
  isZh: boolean;
  onLaunchMission: (questSetId: string) => void;
  onOpenTestOut?: (questSetId: string) => void;
  supportsTestOutIds?: ReadonlySet<string>;
  onClaimDailyMissionChest: () => void;
  onOpenExternalCheckIn?: (courseId: string, lessonId: string) => void;
  onOpenDelayedRecall?: (reviewId: string) => void;
  delayedReviewsById?: ReadonlyMap<string, DelayedReviewItem>;
  pendingParentVerifiedBonus?: ParentVerifiedBonusNotice;
  onDismissParentVerifiedBonus?: () => void;
}

const SUBJECT_BADGE: Record<
  SubjectId,
  { label: string; bg: string; text: string; accent: string }
> = {
  english: { label: 'English', bg: '#EFF6FF', text: '#1D4ED8', accent: '#2563EB' },
  math: { label: 'Math', bg: '#ECFDF5', text: '#047857', accent: '#059669' },
  chinese: { label: '中文', bg: '#FDF2F8', text: '#BE185D', accent: '#DB2777' },
};

export const TodayMissionBoard: React.FC<TodayMissionBoardProps> = ({
  snapshot,
  isZh: isZhProp,
  onLaunchMission,
  onOpenTestOut,
  supportsTestOutIds,
  onClaimDailyMissionChest,
  onOpenExternalCheckIn,
  onOpenDelayedRecall,
  delayedReviewsById,
  pendingParentVerifiedBonus,
  onDismissParentVerifiedBonus,
}) => {
  const ctxIsZh = useIsChildZh();
  const isZh = isZhProp || ctxIsZh;
  const claimingRef = useRef(false);

  const handleClaimChest = () => {
    if (claimingRef.current || !snapshot.canClaimChest) return;
    claimingRef.current = true;
    try {
      onClaimDailyMissionChest();
    } finally {
      claimingRef.current = false;
    }
  };

  const firstPendingIdx = snapshot.missions.findIndex((m) => !m.done);
  const dayLabel = snapshot.isWeekend
    ? isZh
      ? '週末補課／自由挑戰'
      : 'Weekend Catch-Up'
    : isZh
      ? SCHEDULE_DAY_LABELS[snapshot.effectiveDay].zh
      : `${SCHEDULE_DAY_LABELS[snapshot.effectiveDay].en} Missions`;

  return (
    <section
      data-testid="today-mission-board"
      className="qv-surface rounded-3xl p-4 sm:p-5 space-y-3.5 border-2 border-[#1C1917] bg-gradient-to-br from-[#FFFDF9] via-white to-[#EFF6FF]/60"
    >
      {/* Parent-verified voice teach-back celebration notice */}
      {pendingParentVerifiedBonus && pendingParentVerifiedBonus.tokens > 0 && (
        <div
          data-testid="parent-verified-bonus-banner"
          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#34D399] bg-gradient-to-r from-[#ECFDF5] to-[#FEF3C7] px-3.5 py-2.5"
        >
          <div className="flex items-center gap-2 min-w-0 text-xs sm:text-sm font-extrabold text-[#065F46]">
            <Sparkles className="h-4 w-4 shrink-0 text-[#D97706]" />
            <span>
              爸媽聽完你的小老師語音，認證真懂！額外加碼 +{pendingParentVerifiedBonus.tokens} 代幣
              {pendingParentVerifiedBonus.titles.length > 0
                ? `（${pendingParentVerifiedBonus.titles.slice(0, 2).join('、')}）`
                : ''}
            </span>
          </div>
          {onDismissParentVerifiedBonus && (
            <button
              type="button"
              onClick={onDismissParentVerifiedBonus}
              aria-label="收到通知"
              className="qv-btn inline-flex items-center gap-1 rounded-xl border border-[#A7F3D0] bg-white px-2.5 py-1 text-xs font-extrabold text-[#047857]"
            >
              <span>太棒了！</span>
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <div className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border-2 border-[#1C1917] bg-[#DBEAFE] text-[#1D4ED8]">
            <CalendarCheck2 className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-base sm:text-lg font-extrabold text-[#1C1917]">
                {snapshot.hasParentSchedule
                  ? snapshot.isWeekend
                    ? isZh
                      ? `🌴 週末緩衝補完日 · ${dayLabel}`
                      : `🌴 Weekend Buffer · ${dayLabel}`
                    : isZh
                      ? `今日課表任務 · ${dayLabel}`
                      : `Today’s Missions · ${dayLabel}`
                  : isZh
                    ? '今日循序學習任務'
                    : 'Today’s Guided Path'}
              </h2>
              {snapshot.hasParentSchedule && (
                <span className="rounded-full bg-[#EFF6FF] border border-[#BFDBFE] px-2.5 py-0.5 text-[11px] font-extrabold text-[#1D4ED8] tabular-nums">
                  {isZh
                    ? `本週 ${snapshot.weekCompleted}/${snapshot.weekTotal} 關`
                    : `Week ${snapshot.weekCompleted}/${snapshot.weekTotal}`}
                </span>
              )}
              {snapshot.carryoverCount > 0 && (
                <span className="rounded-full bg-[#FEF3C7] border border-[#FCD34D] px-2.5 py-0.5 text-[11px] font-extrabold text-[#B45309]">
                  {snapshot.isWeekend
                    ? isZh
                      ? `🌴 週末緩衝補完 ${snapshot.carryoverCount} 關`
                      : `🌴 ${snapshot.carryoverCount} Weekend Catch-Up`
                    : isZh
                      ? `⏳ 含順延 ${snapshot.carryoverCount} 關`
                      : `⏳ ${snapshot.carryoverCount} Rollover`}
                </span>
              )}
              {!snapshot.isWeekend && snapshot.weekendBufferCount > 0 && (
                <span
                  data-testid="today-weekend-buffer-pill"
                  className="rounded-full bg-[#F0FDF4] border border-[#BBF7D0] px-2.5 py-0.5 text-[11px] font-extrabold text-[#15803D]"
                >
                  {isZh
                    ? `🌴 週末緩衝區待補 ${snapshot.weekendBufferCount} 關`
                    : `🌴 ${snapshot.weekendBufferCount} in Weekend Buffer`}
                </span>
              )}
            </div>
            <p className="text-[11px] sm:text-xs font-semibold text-[#57534E]">
              {snapshot.hasParentSchedule
                ? snapshot.isWeekend
                  ? isZh
                    ? '把平日還沒做完的課在週末輕鬆補完，下週課表就不堆積！'
                    : 'Catch up on unfinished weekday lessons this weekend so next week stays light!'
                  : isZh
                    ? '照順序完成今日課表享 100% 全額代幣，全數過關立刻開寶箱！'
                    : 'Complete your scheduled steps in order for 100% tokens & unlock today’s chest!'
                : isZh
                  ? '依各科基準年級自動排好今日順序（家長可在檢視室自訂週一～週五課表）'
                  : 'Auto-ordered by your grade path (parents can customize Mon–Fri in Parent Corner)'}
            </p>
          </div>
        </div>

        {/* Daily Mission Chest CTA */}
        <div className="shrink-0">
          {snapshot.chestClaimed ? (
            <span
              data-testid="mission-chest-claimed"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-2xl border-2 border-[#A7F3D0] bg-[#ECFDF5] px-3.5 py-1.5 font-display text-xs font-extrabold text-[#047857]"
            >
              <CheckCircle2 className="h-4 w-4" />
              {isZh ? '今日課表寶箱已領' : 'Mission Chest Claimed'}
            </span>
          ) : snapshot.canClaimChest ? (
            <button
              type="button"
              data-testid="claim-mission-chest-btn"
              onClick={handleClaimChest}
              className="qv-arcade-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#F59E0B] px-4 py-2 font-display text-xs sm:text-sm font-extrabold text-[#1C1917] tabular-nums"
              style={{ borderBottomColor: '#B45309' }}
            >
              <Gift className="h-4 w-4" />
              <span>
                {isZh
                  ? `開啟今日寶箱 (+${DAILY_MISSION_CHEST_BONUS})`
                  : `Open Mission Chest (+${DAILY_MISSION_CHEST_BONUS})`}
              </span>
            </button>
          ) : (
            <span className="inline-flex min-h-[38px] items-center gap-1.5 rounded-2xl border border-[#FCD34D] bg-[#FFFBEB] px-3 py-1.5 font-display text-xs font-extrabold text-[#92400E] tabular-nums">
              <Gift className="h-4 w-4 text-[#D97706]" />
              {isZh
                ? `今日 ${snapshot.todayCompleted}/${snapshot.todayTotal} · 滿關拿 +${DAILY_MISSION_CHEST_BONUS}`
                : `${snapshot.todayCompleted}/${snapshot.todayTotal} · +${DAILY_MISSION_CHEST_BONUS} Chest`}
            </span>
          )}
        </div>
      </div>

      {/* Mission Step Cards */}
      {snapshot.missions.length === 0 ? (
        (() => {
          const allWeekCleared =
            snapshot.weekCompleted >= snapshot.weekTotal && snapshot.weekendBufferCount === 0;
          const hasWeekendBuffer = snapshot.weekendBufferCount > 0;
          return (
            <div
              data-testid="today-missions-empty-banner"
              className={`rounded-2xl border-2 p-4 flex flex-wrap items-center justify-between gap-3 ${
                allWeekCleared
                  ? 'border-[#A7F3D0] bg-[#ECFDF5]'
                  : hasWeekendBuffer
                    ? 'border-[#86EFAC] bg-[#F0FDF4]'
                    : 'border-[#BFDBFE] bg-[#EFF6FF]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Sparkles
                  className={`h-5 w-5 shrink-0 ${
                    allWeekCleared
                      ? 'text-[#059669]'
                      : hasWeekendBuffer
                        ? 'text-[#15803D]'
                        : 'text-[#2563EB]'
                  }`}
                />
                <div>
                  <div
                    className={`font-display text-sm sm:text-base font-extrabold ${
                      allWeekCleared
                        ? 'text-[#065F46]'
                        : hasWeekendBuffer
                          ? 'text-[#166534]'
                          : 'text-[#1E40AF]'
                    }`}
                  >
                    {allWeekCleared
                      ? isZh
                        ? '🎉 本週課表已全部完成！'
                        : '🎉 All Weekly Missions Cleared!'
                      : hasWeekendBuffer
                        ? isZh
                          ? `🌴 今日無待做課表（另有 ${snapshot.weekendBufferCount} 關安排在週末緩衝區）`
                          : `🌴 Today Clear! (${snapshot.weekendBufferCount} saved for Weekend Buffer)`
                        : isZh
                          ? `✨ 今日無排定新課表（本週進度 ${snapshot.weekCompleted}/${snapshot.weekTotal} 關）`
                          : `✨ No Missions Today (${snapshot.weekCompleted}/${snapshot.weekTotal} this week)`}
                  </div>
                  <p
                    className={`text-xs font-semibold ${
                      allWeekCleared
                        ? 'text-[#047857]'
                        : hasWeekendBuffer
                          ? 'text-[#15803D]'
                          : 'text-[#1D4ED8]'
                    }`}
                  >
                    {allWeekCleared
                      ? isZh
                        ? '太厲害了！可以展開下方「自由探索書架」挑戰新關卡，或去小屋跟夥伴玩喔！'
                        : 'Amazing discipline! Open the Explore Library below or visit your Critter Room!'
                      : hasWeekendBuffer
                        ? isZh
                          ? '已改排到週末緩衝補完日的關卡會在週六、週日自動出現；今天可以先休息或自由探索！'
                          : 'Buffered missions will appear on Saturday & Sunday — feel free to rest or explore!'
                        : isZh
                          ? '可以展開下方「自由探索書架」挑選想練的主題，或去小屋看看夥伴喔！'
                          : 'Open the Explore Library below to pick a topic or visit your Critter Room!'}
                  </p>
                </div>
              </div>
            </div>
          );
        })()
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {snapshot.missions.map((mission, idx) => {
            const { item, isCarryover, done, assisted } = mission;
            const subj = SUBJECT_BADGE[item.subjectId];
            const isNextStep = idx === firstPendingIdx;
            const isExternal = item.kind === 'external' && Boolean(item.externalCourseId && item.externalLessonId);
            const isDelayedReview = item.kind === 'delayed-review';
            const isSpellingPrep = item.kind === 'spelling-prep';
            const delayedRecord = item.delayedReviewId
              ? delayedReviewsById?.get(item.delayedReviewId)
              : undefined;
            const isRecallModalReview =
              isDelayedReview &&
              Boolean(item.delayedReviewId) &&
              (delayedRecord ? delayedRecord.mode !== 'paired-quest' : item.questSetId.startsWith('dr:'));

            const canTestOut =
              !done &&
              !isExternal &&
              !isDelayedReview &&
              !isSpellingPrep &&
              Boolean(onOpenTestOut) &&
              Boolean(supportsTestOutIds?.has(item.questSetId));

            return (
              <div
                key={item.id}
                data-testid={`mission-step-${idx + 1}`}
                className={`rounded-2xl border-2 p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                  done
                    ? 'border-[#A7F3D0] bg-[#ECFDF5]/70'
                    : isDelayedReview
                      ? 'border-[#7C3AED] bg-gradient-to-br from-white to-[#F5F3FF]'
                      : isExternal
                        ? 'border-[#DB2777] bg-gradient-to-br from-white to-[#FFF8FB]'
                        : isSpellingPrep
                          ? 'border-[#D97706] bg-gradient-to-br from-white to-[#FFFBEB]'
                          : isNextStep
                            ? 'border-[#2563EB] bg-white shadow-[0_4px_0_#2563EB]'
                            : 'border-[#E5DFD3] bg-white'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                          done
                            ? 'bg-[#059669] text-white'
                            : isDelayedReview
                              ? 'bg-[#7C3AED] text-white'
                              : isExternal
                                ? 'bg-[#DB2777] text-white'
                                : isSpellingPrep
                                  ? 'bg-[#D97706] text-white'
                                  : isNextStep
                                    ? 'bg-[#2563EB] text-white'
                                    : 'bg-[#F3EFE7] text-[#57534E]'
                        }`}
                      >
                        {done ? '✓' : `Step ${idx + 1}`}
                      </span>
                      {isExternal ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FDF2F8] border border-[#FBCFE8] px-2 py-0.5 text-[11px] font-extrabold text-[#BE185D]">
                          <Tv className="h-3 w-3" />
                          {item.externalPlatform || 'OneStudy+'}
                        </span>
                      ) : isDelayedReview ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#F5F3FF] border border-[#DDD6FE] px-2 py-0.5 text-[11px] font-extrabold text-[#6D28D9]">
                          <Brain className="h-3 w-3" />
                          3 天延遲驗收
                        </span>
                      ) : isSpellingPrep ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] border border-[#FCD34D] px-2 py-0.5 text-[11px] font-extrabold text-[#92400E]">
                          🐝 {isZh ? '備賽配額' : 'Bee Prep'}
                        </span>
                      ) : (
                        <span
                          className="rounded-full px-2 py-0.5 text-[11px] font-extrabold"
                          style={{ backgroundColor: subj.bg, color: subj.text }}
                        >
                          {subj.label}
                        </span>
                      )}
                    </div>

                    {(mission.rolloverBadgeZh || isCarryover) && !done && (
                      <span
                        data-testid={`mission-rollover-badge-${item.id}`}
                        className={`inline-flex items-center gap-0.5 rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${
                          mission.rolloverReason === 'weekend-buffer'
                            ? 'bg-[#F0FDF4] border-[#86EFAC] text-[#15803D]'
                            : mission.rolloverReason === 'prior-week'
                              ? 'bg-[#FFF7ED] border-[#FDBA74] text-[#C2410C]'
                              : 'bg-[#FEF3C7] border-[#FCD34D] text-[#B45309]'
                        }`}
                      >
                        {!mission.rolloverBadgeZh && <RotateCcw className="h-3 w-3" />}
                        {mission.rolloverBadgeZh ?? (isZh ? '順延' : 'Rollover')}
                      </span>
                    )}
                    {!mission.rolloverBadgeZh && !isCarryover && !done && snapshot.hasParentSchedule && !isExternal && !isDelayedReview && !isSpellingPrep && (
                      <span className="rounded-full bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-extrabold text-[#1D4ED8]">
                        100%
                      </span>
                    )}
                    {done && assisted && (
                      <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-extrabold text-[#92400E]">
                        {isZh ? '🤝 陪練' : 'Guided'}
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="font-display text-sm sm:text-base font-extrabold text-[#1C1917] leading-snug">
                      {item.title}
                    </h3>
                    {item.tag && (
                      <p className="text-[11px] font-bold text-[#78716C] mt-0.5">{item.tag}</p>
                    )}
                  </div>
                </div>

                {/* Action buttons per mission flavor */}
                {isExternal && item.externalCourseId && item.externalLessonId ? (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {item.externalUrl && !done && (
                      <a
                        href={item.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="qv-btn inline-flex min-h-[38px] items-center justify-center gap-1 rounded-xl border-2 border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-1.5 text-xs font-extrabold text-[#1D4ED8] hover:bg-[#DBEAFE]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>開啟影片</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        onOpenExternalCheckIn?.(item.externalCourseId!, item.externalLessonId!)
                      }
                      className={`qv-btn flex-1 inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border-2 px-3 py-1.5 font-display text-xs font-extrabold ${
                        done
                          ? 'border-[#A7F3D0] bg-white text-[#047857]'
                          : 'border-[#1C1917] bg-[#EC4899] text-white'
                      }`}
                    >
                      {done ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>已交小老師語音</span>
                        </>
                      ) : (
                        <>
                          <Mic className="h-3.5 w-3.5" />
                          <span>看完了！60秒教爸媽</span>
                        </>
                      )}
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (isRecallModalReview && item.delayedReviewId) {
                          onOpenDelayedRecall?.(item.delayedReviewId);
                        } else {
                          onLaunchMission(item.questSetId);
                        }
                      }}
                      className={`qv-btn flex-1 inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border-2 px-3 py-1.5 font-display text-xs font-extrabold ${
                        done
                          ? 'border-[#A7F3D0] bg-white text-[#047857]'
                          : isDelayedReview
                            ? 'border-[#1C1917] bg-[#7C3AED] text-white'
                            : isSpellingPrep
                              ? 'border-[#1C1917] bg-[#F59E0B] text-[#1C1917]'
                              : isNextStep
                                ? 'border-[#1C1917] bg-[#2563EB] text-white'
                                : 'border-[#1C1917] bg-[#FAF7F2] text-[#1C1917] hover:bg-[#F3EFE7]'
                      }`}
                    >
                      {done ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>{isZh ? '已完成' : 'Done'}</span>
                        </>
                      ) : isDelayedReview ? (
                        <>
                          <Brain className="h-3.5 w-3.5" />
                          <span>開始 3 天驗收</span>
                        </>
                      ) : isSpellingPrep ? (
                        <>
                          <Play className="h-3.5 w-3.5 fill-current" />
                          <span>{isZh ? '開始今日備賽' : 'Start Bee Prep'}</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-3.5 w-3.5 fill-current" />
                          <span>
                            {isNextStep
                              ? isZh
                                ? '開始這關'
                                : 'Start Next'
                              : isZh
                                ? '開始'
                                : 'Play'}
                          </span>
                        </>
                      )}
                    </button>

                    {canTestOut && (
                      <button
                        type="button"
                        onClick={() => onOpenTestOut?.(item.questSetId)}
                        title={
                          isZh
                            ? '已經都會了？做 3 題無提示快考全對直接跳關！'
                            : 'Already know this? Pass 3 quick questions to test out!'
                        }
                        className="qv-btn inline-flex min-h-[38px] items-center gap-1 rounded-xl border-2 border-[#FCD34D] bg-[#FFFBEB] px-2.5 py-1.5 text-[11px] font-extrabold text-[#B45309] hover:border-[#F59E0B]"
                      >
                        <Zap className="h-3.5 w-3.5 fill-[#F59E0B]" />
                        <span>{isZh ? '快考跳關' : 'Test Out'}</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
