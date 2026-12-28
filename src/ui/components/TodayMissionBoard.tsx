import React, { useRef } from 'react';
import {
  CalendarCheck2,
  CheckCircle2,
  Gift,
  Play,
  RotateCcw,
  Sparkles,
  Zap,
} from 'lucide-react';
import type { SubjectId } from '../../core/types';
import {
  DAILY_MISSION_CHEST_BONUS,
  SCHEDULE_DAY_LABELS,
  type TodayMissionSnapshot,
} from '../../core/weeklySchedule';

interface TodayMissionBoardProps {
  snapshot: TodayMissionSnapshot;
  isZh: boolean;
  onLaunchMission: (questSetId: string) => void;
  onOpenTestOut?: (questSetId: string) => void;
  supportsTestOutIds?: ReadonlySet<string>;
  onClaimDailyMissionChest: () => void;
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
  isZh,
  onLaunchMission,
  onOpenTestOut,
  supportsTestOutIds,
  onClaimDailyMissionChest,
}) => {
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
                  ? isZh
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
                  {isZh
                    ? `↪️ 含順延 ${snapshot.carryoverCount} 關`
                    : `↪️ ${snapshot.carryoverCount} Rollover`}
                </span>
              )}
            </div>
            <p className="text-[11px] sm:text-xs font-semibold text-[#57534E]">
              {snapshot.hasParentSchedule
                ? isZh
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
        <div className="rounded-2xl border-2 border-[#A7F3D0] bg-[#ECFDF5] p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-5 w-5 text-[#059669] shrink-0" />
            <div>
              <div className="font-display text-sm sm:text-base font-extrabold text-[#065F46]">
                {isZh
                  ? '🎉 本週課表已全部完成！'
                  : '🎉 All Weekly Missions Cleared!'}
              </div>
              <p className="text-xs font-semibold text-[#047857]">
                {isZh
                  ? '太厲害了！可以展開下方「自由探索書架」挑戰新關卡，或去小屋跟夥伴玩喔！'
                  : 'Amazing discipline! Open the Explore Library below or visit your Critter Room!'}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {snapshot.missions.map((mission, idx) => {
            const { item, isCarryover, done, assisted } = mission;
            const subj = SUBJECT_BADGE[item.subjectId];
            const isNextStep = idx === firstPendingIdx;
            const canTestOut =
              !done &&
              Boolean(onOpenTestOut) &&
              Boolean(supportsTestOutIds?.has(item.questSetId));

            return (
              <div
                key={item.id}
                data-testid={`mission-step-${idx + 1}`}
                className={`rounded-2xl border-2 p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                  done
                    ? 'border-[#A7F3D0] bg-[#ECFDF5]/70'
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
                            : isNextStep
                              ? 'bg-[#2563EB] text-white'
                              : 'bg-[#F3EFE7] text-[#57534E]'
                        }`}
                      >
                        {done ? '✓' : `Step ${idx + 1}`}
                      </span>
                      <span
                        className="rounded-full px-2 py-0.5 text-[11px] font-extrabold"
                        style={{ backgroundColor: subj.bg, color: subj.text }}
                      >
                        {subj.label}
                      </span>
                    </div>

                    {isCarryover && !done && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-extrabold text-[#B45309]">
                        <RotateCcw className="h-3 w-3" />
                        {isZh ? '順延' : 'Rollover'}
                      </span>
                    )}
                    {!isCarryover && !done && snapshot.hasParentSchedule && (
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

                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => onLaunchMission(item.questSetId)}
                    className={`qv-btn flex-1 inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border-2 px-3 py-1.5 font-display text-xs font-extrabold ${
                      done
                        ? 'border-[#A7F3D0] bg-white text-[#047857]'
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
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
