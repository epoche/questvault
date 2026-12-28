import React, { useMemo } from 'react';
import { BookText, CheckCircle2, Gift } from 'lucide-react';
import { getQuestRewardPolicy } from '../../../core/economy';
import type { ReadingQuestSet } from '../../../core/readingTypes';
import type { DifficultyTier, PlayerState } from '../../../core/types';
import {
  BUILTIN_ENGLISH_CHAPTER_SERIES,
  getEnglishSeriesCompletedCount,
  isEnglishSeriesFullyCompleted,
  type EnglishChapterSeries,
} from '../../../subjects/english/englishChapterStories';
import {
  getFigurativeSetsByTier,
  type FigurativeQuestSet,
} from '../../../subjects/english/figurativeSets';
import { getEnglishGrammarSetsByTier } from '../../../subjects/english/grammarSets';
import { getEnglishReadingByTier } from '../../../subjects/english/readingQuests';
import { getEnglishRootFamiliesByTier } from '../../../subjects/english/rootFamilies';
import type {
  EnglishRootFamily,
  GrammarRepairSet,
} from '../../../subjects/english/rootsGrammarTypes';
import { QuestCard } from '../../components/QuestCard';

export type EnglishExtraMode = 'stories' | 'roots' | 'grammar' | 'figurative' | 'enChapters';

interface HomeEnglishExtrasProps {
  player: PlayerState;
  activeTier: DifficultyTier;
  todayKey: string;
  mode: EnglishExtraMode;
  onStartReadingRun: (questSet: ReadingQuestSet) => void;
  onStartEnglishRootFamily: (family: EnglishRootFamily) => void;
  onStartGrammarRepairSet: (set: GrammarRepairSet) => void;
  onStartFigurativeSet?: (set: FigurativeQuestSet) => void;
  onStartEnglishChapterSeries?: (series: EnglishChapterSeries) => void;
}

export const HomeEnglishExtras: React.FC<HomeEnglishExtrasProps> = ({
  player,
  activeTier,
  todayKey,
  mode,
  onStartReadingRun,
  onStartEnglishRootFamily,
  onStartGrammarRepairSet,
  onStartFigurativeSet,
  onStartEnglishChapterSeries,
}) => {
  const enReadingSets = useMemo(() => getEnglishReadingByTier(activeTier), [activeTier]);
  const enRootFamilies = useMemo(() => getEnglishRootFamiliesByTier(activeTier), [activeTier]);
  const enGrammarSets = useMemo(() => getEnglishGrammarSetsByTier(activeTier), [activeTier]);
  const enFigurativeSets = useMemo(() => getFigurativeSetsByTier(activeTier), [activeTier]);

  if (mode === 'stories') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {enReadingSets.map((rq) => {
          const done = player.completedQuestSetIds.includes(rq.id);
          const policy = getQuestRewardPolicy(player, {
            questSetId: rq.id,
            kind: 'static',
            subjectId: rq.subjectId,
            todayKey,
            questTier: rq.tier,
          });
          return (
            <QuestCard
              key={rq.id}
              emblemCollectibleId={rq.emblemCollectibleId}
              emblemSize={68}
              bgHex={rq.bgHex}
              accentHex={rq.accentHex}
              tag={rq.shortTag}
              done={done}
              policy={policy}
              doneDefaultLabel="Read"
              rewardRange="+50–65"
              title={rq.title}
              titleSize="xl"
              onClick={() => onStartReadingRun(rq)}
            >
              <div className="space-y-1">
                {rq.passages.map((p, idx) => (
                  <div
                    key={p.id}
                    className="text-xs font-bold text-[#57534E] flex items-center gap-1.5"
                  >
                    <BookText className="h-3.5 w-3.5 text-[#2563EB] shrink-0" />
                    <span className="truncate">Story {idx + 1}: {p.title}</span>
                  </div>
                ))}
              </div>
            </QuestCard>
          );
        })}
      </div>
    );
  }

  if (mode === 'roots') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {enRootFamilies.map((fam) => {
          const done = (player.completedEnglishRootIds ?? []).includes(fam.id);
          const policy = getQuestRewardPolicy(player, {
            questSetId: fam.id,
            kind: 'static',
            subjectId: 'english',
            todayKey,
            questTier: fam.tier,
            completedIds: player.completedEnglishRootIds ?? [],
            words: fam.items.map((it) => it.word),
          });
          return (
            <QuestCard
              key={fam.id}
              emblemCollectibleId={fam.emblemCollectibleId}
              emblemSize={58}
              emblemExtra={
                <span className="rounded-2xl border-2 border-[#1C1917] bg-white px-3 py-1.5 font-display text-xl font-extrabold text-[#1C1917]">
                  {fam.morpheme}
                </span>
              }
              bgHex={fam.bgHex}
              accentHex={fam.accentHex}
              tag={fam.kind === 'prefix' ? 'Prefix' : fam.kind === 'suffix' ? 'Suffix' : 'Root'}
              done={done}
              policy={policy}
              doneDefaultLabel="Mastered"
              rewardRange="+35–50"
              title={fam.title}
              subtitle={`“${fam.morpheme}” = ${fam.morphemeMeaning}`}
              onClick={() => onStartEnglishRootFamily(fam)}
            >
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {fam.items.map((it) => (
                  <span
                    key={it.word}
                    className="rounded-lg bg-[#F3EFE7] px-2 py-0.5 text-xs font-bold text-[#44403C]"
                  >
                    {it.word}
                  </span>
                ))}
              </div>
            </QuestCard>
          );
        })}
      </div>
    );
  }

  if (mode === 'grammar') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {enGrammarSets.map((gs) => {
          const done = (player.completedGrammarIds ?? []).includes(gs.id);
          const policy = getQuestRewardPolicy(player, {
            questSetId: gs.id,
            kind: 'static',
            subjectId: 'english',
            todayKey,
            questTier: gs.tier,
            completedIds: player.completedGrammarIds ?? [],
            words: gs.questions.map((q) => q.targetAnswer),
          });
          return (
            <QuestCard
              key={gs.id}
              emblemCollectibleId={gs.emblemCollectibleId}
              bgHex={gs.bgHex}
              accentHex={gs.accentHex}
              tag={gs.categoryTag}
              done={done}
              policy={policy}
              doneDefaultLabel="Repaired"
              rewardRange="+45–60"
              title={gs.title}
              subtitle={gs.subtitle}
              onClick={() => onStartGrammarRepairSet(gs)}
            >
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                {gs.questions.map((q) => (
                  <span
                    key={q.id}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#F3EFE7] text-base"
                    aria-hidden="true"
                  >
                    {q.emoji}
                  </span>
                ))}
                <span className="rounded-lg bg-[#F3EFE7] px-2 py-1 text-[11px] font-extrabold text-[#57534E]">
                  5 Fixes
                </span>
              </div>
            </QuestCard>
          );
        })}
      </div>
    );
  }

  if (mode === 'figurative') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {enFigurativeSets.map((fg) => {
          const done = (player.completedFigurativeIds ?? []).includes(fg.id);
          const policy = getQuestRewardPolicy(player, {
            questSetId: fg.id,
            kind: 'static',
            subjectId: 'english',
            todayKey,
            questTier: fg.tier,
            completedIds: player.completedFigurativeIds ?? [],
          });
          return (
            <QuestCard
              key={fg.id}
              emblemCollectibleId={fg.emblemCollectibleId}
              bgHex={fg.bgHex}
              accentHex={fg.accentHex}
              tag={`💬 ${fg.categoryTag}`}
              done={done}
              policy={policy}
              doneDefaultLabel="Mastered"
              rewardRange="+15–40"
              title={fg.title}
              subtitle={fg.subtitle}
              onClick={() => onStartFigurativeSet?.(fg)}
            >
              <p className="text-[11px] font-extrabold text-[#0D9488]">
                ✨ 5 Literary &amp; Context Clue Quests · Bilingual Tips
              </p>
            </QuestCard>
          );
        })}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {BUILTIN_ENGLISH_CHAPTER_SERIES.map((series) => {
        const epDone = getEnglishSeriesCompletedCount(
          series,
          player.completedEnglishChapterIds ?? [],
        );
        const fullDone = isEnglishSeriesFullyCompleted(
          series,
          player.completedEnglishChapterIds ?? [],
        );
        const claimed = (player.claimedEnglishChapterSeriesIds ?? []).includes(series.id);
        const badge =
          fullDone && !claimed ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F59E0B] px-2.5 py-0.5 text-xs font-extrabold text-[#1C1917]">
              <Gift className="h-3.5 w-3.5" />
              +40 Chest Ready!
            </span>
          ) : fullDone ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-xs font-extrabold text-[#047857]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              All 5 Chapters Done!
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-xs font-extrabold text-[#1C1917] tabular-nums">
              {epDone}/5 Chapters
            </span>
          );
        return (
          <QuestCard
            key={series.id}
            emblemCollectibleId={series.emblemCollectibleId}
            emblemSize={66}
            bgHex={series.bgHex}
            accentHex={series.accentHex}
            tag={`${series.genreTag} · Grade ${series.tier + 1}`}
            statusBadge={badge}
            title={series.title}
            titleSize="xl"
            subtitle={series.subtitle}
            onClick={() => onStartEnglishChapterSeries?.(series)}
          >
            <div className="flex items-center gap-1.5 pt-1">
              {series.episodes.map((ep) => {
                const done = (player.completedEnglishChapterIds ?? []).includes(ep.id);
                return (
                  <span
                    key={ep.id}
                    className={`rounded-lg px-2 py-0.5 text-[11px] font-extrabold tabular-nums ${
                      done
                        ? 'bg-[#ECFDF5] text-[#047857] border border-[#6EE7B7]'
                        : 'bg-[#F3EFE7] text-[#57534E]'
                    }`}
                  >
                    Ch.{ep.episodeNumber}
                  </span>
                );
              })}
            </div>
          </QuestCard>
        );
      })}
    </div>
  );
};
