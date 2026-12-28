import React, { useMemo } from 'react';
import { BarChart3, Brain, Calculator, Clock, Flame } from 'lucide-react';
import { getQuestRewardPolicy } from '../../../core/economy';
import { getTrickyWords } from '../../../core/mastery';
import type { DifficultyTier, PlayerState } from '../../../core/types';
import { BAR_MODEL_UNITS, type BarModelUnitMeta } from '../../../subjects/math/barModelEngine';
import {
  CLOCK_MEASURE_UNITS,
  type ClockMeasureUnitMeta,
} from '../../../subjects/math/clockMeasureEngine';
import { buildMathSrsReviewSet, buildMathTrickyRematchSet } from '../../../subjects/math/mathEngine';
import { BUILTIN_MATH_SETS, getMathSetsByTier } from '../../../subjects/math/questSets';
import type { MathQuestSet } from '../../../subjects/math/types';
import { CollectibleArt } from '../../artwork/CollectibleArt';
import { QuestCard } from '../../components/QuestCard';

export type MathShelfMode = 'words' | 'barModels' | 'clockMeasure';

interface HomeMathShelfProps {
  player: PlayerState;
  activeTier: DifficultyTier;
  todayKey: string;
  mode: MathShelfMode;
  onSelectMode: (mode: MathShelfMode) => void;
  onStartMathRun: (questSet: MathQuestSet) => void;
  onStartBarModelUnit?: (unit: BarModelUnitMeta) => void;
  onStartClockMeasureUnit?: (unit: ClockMeasureUnitMeta) => void;
}

export const HomeMathShelf: React.FC<HomeMathShelfProps> = ({
  player,
  activeTier,
  todayKey,
  mode,
  onSelectMode,
  onStartMathRun,
  onStartBarModelUnit,
  onStartClockMeasureUnit,
}) => {
  const mathSets = useMemo(() => getMathSetsByTier(activeTier), [activeTier]);
  const bossDate = player.subjectBossRematchDate?.math;

  const { mathRematch, mathSrs, dueSrsCount, trickyCount } = useMemo(() => {
    const srs = buildMathSrsReviewSet(player.wordMastery, BUILTIN_MATH_SETS);
    return {
      mathRematch: buildMathTrickyRematchSet(player.wordMastery, BUILTIN_MATH_SETS, bossDate),
      mathSrs: srs,
      dueSrsCount: srs?.items.length ?? 0,
      trickyCount: getTrickyWords(player.wordMastery, 'math').length,
    };
  }, [player.wordMastery, bossDate]);

  const tabClass = (target: MathShelfMode) =>
    `qv-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-4 py-1.5 font-display text-xs sm:text-sm font-extrabold transition-colors shrink-0 ${
      mode === target ? 'bg-white text-[#1C1917] shadow-xs' : 'text-[#57534E] hover:text-[#1C1917]'
    }`;

  return (
    <div className="space-y-4">
      {mathSrs && (
        <button
          type="button"
          onClick={() => onStartMathRun(mathSrs)}
          className="qv-arcade-btn w-full rounded-3xl border-2 border-[#1C1917] bg-[#F0F9FF] p-4 flex items-center justify-between gap-4 text-left"
          style={{ borderBottomColor: '#0284C7' }}
        >
          <div className="flex items-center gap-3.5">
            <CollectibleArt
              id={mathSrs.emblemCollectibleId}
              size={56}
              className="border-2 border-[#1C1917]"
            />
            <div>
              <div className="inline-flex items-center gap-1 rounded-full bg-[#0284C7] px-2.5 py-0.5 text-xs font-extrabold text-white">
                <Brain className="h-3.5 w-3.5" />
                DAILY MEMORY REVIEW
              </div>
              <h2 className="mt-1 font-display text-lg sm:text-xl font-extrabold text-[#1C1917] tabular-nums">
                {dueSrsCount} Math Skills Ready for Memory Review!
              </h2>
            </div>
          </div>
          <span className="shrink-0 rounded-2xl border-2 border-[#1C1917] bg-[#0284C7] px-4 py-2 font-display text-sm font-extrabold text-white">
            Review →
          </span>
        </button>
      )}

      {mathRematch && (
        <button
          type="button"
          onClick={() => onStartMathRun(mathRematch)}
          className="qv-arcade-btn w-full rounded-3xl border-2 border-[#1C1917] bg-[#FFF1F2] p-4 flex items-center justify-between gap-4 text-left"
          style={{ borderBottomColor: '#E11D48' }}
        >
          <div className="flex items-center gap-3.5">
            <CollectibleArt
              id={mathRematch.emblemCollectibleId}
              size={56}
              className="border-2 border-[#1C1917]"
            />
            <div>
              <div className="inline-flex items-center gap-1 rounded-full bg-[#E11D48] px-2.5 py-0.5 text-xs font-extrabold text-white">
                <Flame className="h-3.5 w-3.5 fill-current" />
                1.5× DAILY BOSS REMATCH
              </div>
              <h2 className="mt-1 font-display text-lg sm:text-xl font-extrabold text-[#1C1917] tabular-nums">
                Beat Your {trickyCount} Tricky Math Skills!
              </h2>
            </div>
          </div>
          <span className="shrink-0 rounded-2xl border-2 border-[#1C1917] bg-[#E11D48] px-4 py-2 font-display text-sm font-extrabold text-white">
            Battle →
          </span>
        </button>
      )}

      {/* Math Mode Switcher */}
      <div className="inline-flex flex-wrap items-center gap-1.5 rounded-2xl border-2 border-[#E5DFD3] bg-[#F3EFE7] p-1">
        <button type="button" onClick={() => onSelectMode('words')} className={tabClass('words')}>
          <Calculator className="h-4 w-4 text-[#059669]" />
          <span>Math Quests ({mathSets.length})</span>
        </button>
        <button
          type="button"
          onClick={() => onSelectMode('barModels')}
          className={tabClass('barModels')}
        >
          <BarChart3 className="h-4 w-4 text-[#2563EB]" />
          <span>Bar Model Lab ({BAR_MODEL_UNITS.length})</span>
        </button>
        <button
          type="button"
          onClick={() => onSelectMode('clockMeasure')}
          className={tabClass('clockMeasure')}
        >
          <Clock className="h-4 w-4 text-[#D97706]" />
          <span>Clock &amp; Measure ({CLOCK_MEASURE_UNITS.length})</span>
        </button>
      </div>

      {/* Math Two-Step Bar Model Lab Grid */}
      {mode === 'barModels' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {BAR_MODEL_UNITS.map((unit) => {
            const done = (player.completedBarModelIds ?? []).includes(unit.id);
            const policy = getQuestRewardPolicy(player, {
              questSetId: unit.id,
              kind: 'math',
              subjectId: 'math',
              todayKey,
              questTier: unit.tier,
              completedIds: player.completedBarModelIds ?? [],
            });
            return (
              <QuestCard
                key={unit.id}
                emblemCollectibleId={unit.emblemCollectibleId}
                emblemSize={64}
                bgHex={unit.bgHex}
                accentHex={unit.accentHex}
                tag={`Grade ${unit.tier + 1} · Bar Model`}
                done={done}
                policy={policy}
                doneDefaultLabel="Solved"
                rewardRange="+30–40"
                title={`📊 ${unit.title}`}
                subtitle={unit.subtitle}
                onClick={() => onStartBarModelUnit?.(unit)}
              >
                <p className="text-[11px] font-extrabold text-[#2563EB]">
                  ♾️ Fresh Dynamic Numbers · Tape Diagram Guide
                </p>
              </QuestCard>
            );
          })}
        </div>
      )}

      {/* Math Clock & Measure Lab Grid */}
      {mode === 'clockMeasure' && (
        <div className="space-y-5">
          {[
            {
              category: 'clock' as const,
              heading: `⏰ Time & Analog Clocks (${CLOCK_MEASURE_UNITS.filter((u) => u.category === 'clock').length} units · interactive hands & 24h time)`,
              badgeColor: '#2563EB',
            },
            {
              category: 'measure' as const,
              heading: `📏 Measurement & Units (${CLOCK_MEASURE_UNITS.filter((u) => u.category === 'measure').length} units · US Customary + Metric)`,
              badgeColor: '#059669',
            },
          ].map((group) => (
            <div key={group.category} className="space-y-3">
              <h2
                className="font-display text-sm sm:text-base font-extrabold"
                style={{ color: group.badgeColor }}
              >
                {group.heading}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {CLOCK_MEASURE_UNITS.filter((u) => u.category === group.category).map((unit) => {
                  const done = (player.completedClockMeasureIds ?? []).includes(unit.id);
                  const policy = getQuestRewardPolicy(player, {
                    questSetId: unit.id,
                    kind: 'math',
                    subjectId: 'math',
                    todayKey,
                    questTier: unit.tier,
                    completedIds: player.completedClockMeasureIds ?? [],
                  });
                  return (
                    <QuestCard
                      key={unit.id}
                      emblemCollectibleId={unit.emblemCollectibleId}
                      emblemSize={64}
                      bgHex={unit.bgHex}
                      accentHex={unit.accentHex}
                      tag={`Grade ${unit.tier + 1} · ${unit.shortTag}`}
                      done={done}
                      policy={policy}
                      doneDefaultLabel="Mastered"
                      rewardRange="+10–30"
                      title={`${unit.emoji} ${unit.title}`}
                      subtitle={unit.description}
                      onClick={() => onStartClockMeasureUnit?.(unit)}
                    >
                      <p className="text-[11px] font-extrabold text-[#57534E]">
                        {unit.zhTitle} · ♾️ Fresh Dynamic Visuals
                      </p>
                    </QuestCard>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Math Quests Grid */}
      {mode === 'words' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {mathSets.map((ms) => {
            const done = player.completedQuestSetIds.includes(ms.id);
            const policy = getQuestRewardPolicy(player, {
              questSetId: ms.id,
              kind: 'math',
              subjectId: 'math',
              todayKey,
              questTier: ms.tier,
            });
            return (
              <QuestCard
                key={ms.id}
                emblemCollectibleId={ms.emblemCollectibleId}
                emblemSize={68}
                bgHex={ms.bgHex}
                accentHex={ms.accentHex}
                tag={ms.shortTag}
                done={done}
                policy={policy}
                doneDefaultLabel="Cleared"
                rewardRange="+60–80"
                title={ms.title}
                titleSize="xl"
                onClick={() => onStartMathRun(ms)}
              >
                <div className="flex flex-wrap gap-1.5">
                  {ms.items.map((item) => (
                    <span
                      key={item.id}
                      className="rounded-lg bg-[#F3EFE7] px-2 py-0.5 text-xs font-bold text-[#44403C]"
                    >
                      {item.skillLabel}
                    </span>
                  ))}
                </div>
              </QuestCard>
            );
          })}
        </div>
      )}
    </div>
  );
};
