import React, { useMemo, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  BookText,
  Brain,
  CheckCircle2,
  Flame,
  Gift,
  Palette,
  PenLine,
  PenTool,
  Puzzle,
  Ruler,
  ScanSearch,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { getQuestRewardPolicy } from '../../../core/economy';
import { getTrickyWords } from '../../../core/mastery';
import type { ReadingQuestSet } from '../../../core/readingTypes';
import type { DifficultyTier, PlayerState } from '../../../core/types';
import {
  BUILTIN_CHAPTER_SERIES,
  getSeriesCompletedCount,
  isSeriesFullyCompleted,
  type ChapterSeries,
} from '../../../subjects/chinese/chapterStories';
import { customChineseRecordToWordSet } from '../../../subjects/chinese/chineseCustomParser';
import {
  buildChineseSrsReviewSet,
  buildChineseTrickyRematchSet,
} from '../../../subjects/chinese/chineseEngine';
import { getChineseRhetoricSetsByTier } from '../../../subjects/chinese/chineseRhetoricSets';
import {
  getLookAlikeSetsByTier,
  type LookAlikeHanziSet,
} from '../../../subjects/chinese/lookAlikeSets';
import {
  getMeasureIdiomSetsByTier,
  type MeasureIdiomSet,
} from '../../../subjects/chinese/measureIdiomSets';
import {
  getRadicalFamiliesByTier,
  type RadicalFamily,
} from '../../../subjects/chinese/radicalFamilies';
import { getChineseReadingByTier } from '../../../subjects/chinese/readingQuests';
import {
  getSentencePatternSetsByTier,
  type SentencePatternSet,
} from '../../../subjects/chinese/sentencePatternSets';
import { getShortEssayPromptsByTier } from '../../../subjects/chinese/shortEssayPrompts';
import type {
  ChineseRhetoricSet,
  ShortEssayPrompt,
  TypoPunctuationSet,
} from '../../../subjects/chinese/twPracticalTypes';
import type { ChineseWordSet } from '../../../subjects/chinese/types';
import { getTypoPunctuationSetsByTier } from '../../../subjects/chinese/typoPunctuationSets';
import {
  BUILTIN_CHINESE_SETS,
  CHINESE_TIER_META,
  getChineseSetsByTier,
} from '../../../subjects/chinese/wordSets';
import { CollectibleArt } from '../../artwork/CollectibleArt';
import {
  ChineseHandwritingPractice,
  type HandwritingCharItem,
} from '../../components/ChineseHandwritingPractice';
import { QuestCard } from '../../components/QuestCard';
import { RubyWord } from '../../components/RubyWord';

export type ChineseShelfMode =
  | 'words'
  | 'radicals'
  | 'measures'
  | 'patterns'
  | 'lookAlike'
  | 'typoPunct'
  | 'zhRhetoric'
  | 'shortEssay'
  | 'stories'
  | 'chapters';

interface HomeChineseShelfProps {
  player: PlayerState;
  activeTier: DifficultyTier;
  todayKey: string;
  showZhuyin: boolean;
  mode: ChineseShelfMode;
  onSelectMode: (mode: ChineseShelfMode) => void;
  onDeleteCustomSet: (id: string) => void;
  onStartChineseRun: (wordSet: ChineseWordSet) => void;
  onStartRadicalFamily: (family: RadicalFamily) => void;
  onStartMeasureIdiomSet: (set: MeasureIdiomSet) => void;
  onStartSentencePatternSet?: (set: SentencePatternSet) => void;
  onStartLookAlikeSet?: (set: LookAlikeHanziSet) => void;
  onStartTypoPunctuationSet?: (set: TypoPunctuationSet) => void;
  onStartChineseRhetoricSet?: (set: ChineseRhetoricSet) => void;
  onStartShortEssayPrompt?: (prompt: ShortEssayPrompt) => void;
  onStartChapterSeries: (series: ChapterSeries) => void;
  onStartReadingRun: (questSet: ReadingQuestSet) => void;
  onSaveHandwritingRecord?: (record: import('../../../core/types').HandwritingRecord) => void;
}

export const HomeChineseShelf: React.FC<HomeChineseShelfProps> = ({
  player,
  activeTier,
  todayKey,
  showZhuyin,
  mode,
  onSelectMode,
  onDeleteCustomSet,
  onStartChineseRun,
  onStartRadicalFamily,
  onStartMeasureIdiomSet,
  onStartSentencePatternSet,
  onStartLookAlikeSet,
  onStartTypoPunctuationSet,
  onStartChineseRhetoricSet,
  onStartShortEssayPrompt,
  onStartChapterSeries,
  onStartReadingRun,
  onSaveHandwritingRecord,
}) => {
  const [handwritingSourceMode, setHandwritingSourceMode] = useState<'practice-book' | 'custom' | null>(null);
  const zhSets = useMemo(() => getChineseSetsByTier(activeTier), [activeTier]);
  const zhRadicalFamilies = useMemo(() => getRadicalFamiliesByTier(activeTier), [activeTier]);
  const zhMeasureIdiomSets = useMemo(() => getMeasureIdiomSetsByTier(activeTier), [activeTier]);
  const zhSentencePatterns = useMemo(() => getSentencePatternSetsByTier(activeTier), [activeTier]);
  const zhLookAlikeSets = useMemo(() => getLookAlikeSetsByTier(activeTier), [activeTier]);
  const zhTypoPunctSets = useMemo(() => {
    const exact = getTypoPunctuationSetsByTier(activeTier);
    return exact.length > 0 ? exact : getTypoPunctuationSetsByTier(2);
  }, [activeTier]);
  const zhTypoPunctIsPreview = activeTier < 2;
  const zhRhetoricSets = useMemo(() => {
    const exact = getChineseRhetoricSetsByTier(activeTier);
    return exact.length > 0 ? exact : getChineseRhetoricSetsByTier(3);
  }, [activeTier]);
  const zhRhetoricIsPreview = activeTier < 3;
  const zhShortEssayPrompts = useMemo(() => {
    const exact = getShortEssayPromptsByTier(activeTier);
    return exact.length > 0 ? exact : getShortEssayPromptsByTier(3);
  }, [activeTier]);
  const zhShortEssayIsPreview = activeTier < 3;
  const zhReadingSets = useMemo(() => getChineseReadingByTier(activeTier), [activeTier]);

  const zhCustomSets = useMemo(
    () =>
      player.customWordSets
        .filter((s) => s.subjectId === 'chinese')
        .map(customChineseRecordToWordSet),
    [player.customWordSets],
  );

  const bossDate = player.subjectBossRematchDate?.chinese;
  const { zhRematch, zhSrs, dueSrsCount, trickyCount } = useMemo(() => {
    const srs = buildChineseSrsReviewSet(player.wordMastery, BUILTIN_CHINESE_SETS);
    return {
      zhRematch: buildChineseTrickyRematchSet(player.wordMastery, BUILTIN_CHINESE_SETS, bossDate),
      zhSrs: srs,
      dueSrsCount: srs?.words.length ?? 0,
      trickyCount: getTrickyWords(player.wordMastery, 'chinese').length,
    };
  }, [player.wordMastery, bossDate]);

  const effectiveMode: ChineseShelfMode =
    (mode === 'radicals' && zhRadicalFamilies.length === 0) ||
    (mode === 'patterns' && zhSentencePatterns.length === 0) ||
    (mode === 'measures' && zhMeasureIdiomSets.length === 0) ||
    (mode === 'lookAlike' && zhLookAlikeSets.length === 0) ||
    (mode === 'typoPunct' && zhTypoPunctSets.length === 0) ||
    (mode === 'zhRhetoric' && zhRhetoricSets.length === 0) ||
    (mode === 'shortEssay' && zhShortEssayPrompts.length === 0) ||
    (mode === 'stories' && zhReadingSets.length === 0)
      ? 'words'
      : mode;

  const tabClass = (target: ChineseShelfMode) =>
    `qv-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 font-display text-xs sm:text-sm font-extrabold transition-colors shrink-0 ${
      effectiveMode === target ? 'bg-white text-[#1C1917] shadow-xs' : 'text-[#57534E] hover:text-[#1C1917]'
    }`;

  return (
    <div className="space-y-4">
      {zhSrs && (
        <button
          type="button"
          onClick={() => onStartChineseRun(zhSrs)}
          className="qv-arcade-btn w-full rounded-3xl border-2 border-[#1C1917] bg-[#F0F9FF] p-4 flex items-center justify-between gap-4 text-left"
          style={{ borderBottomColor: '#0284C7' }}
        >
          <div className="flex items-center gap-3.5">
            <CollectibleArt
              id={zhSrs.emblemCollectibleId}
              size={56}
              className="border-2 border-[#1C1917]"
            />
            <div>
              <div className="inline-flex items-center gap-1 rounded-full bg-[#0284C7] px-2.5 py-0.5 text-xs font-extrabold text-white">
                <Brain className="h-3.5 w-3.5" />
                記憶曲線每日複習
              </div>
              <h2 className="mt-1 font-display text-lg sm:text-xl font-extrabold text-[#1C1917] tabular-nums">
                今天有 {dueSrsCount} 個詞語到期複習，鎖進長期記憶！
              </h2>
            </div>
          </div>
          <span className="shrink-0 rounded-2xl border-2 border-[#1C1917] bg-[#0284C7] px-4 py-2 font-display text-sm font-extrabold text-white">
            複習 →
          </span>
        </button>
      )}

      {zhRematch && (
        <button
          type="button"
          onClick={() => onStartChineseRun(zhRematch)}
          className="qv-arcade-btn w-full rounded-3xl border-2 border-[#1C1917] bg-[#FFF1F2] p-4 flex items-center justify-between gap-4 text-left"
          style={{ borderBottomColor: '#E11D48' }}
        >
          <div className="flex items-center gap-3.5">
            <CollectibleArt
              id={zhRematch.emblemCollectibleId}
              size={56}
              className="border-2 border-[#1C1917]"
            />
            <div>
              <div className="inline-flex items-center gap-1 rounded-full bg-[#E11D48] px-2.5 py-0.5 text-xs font-extrabold text-white">
                <Flame className="h-3.5 w-3.5 fill-current" />
                1.5× 每日錯詞魔王戰
              </div>
              <h2 className="mt-1 font-display text-lg sm:text-xl font-extrabold text-[#1C1917] tabular-nums">
                擊敗你的 {trickyCount} 個常錯詞語！
              </h2>
            </div>
          </div>
          <span className="shrink-0 rounded-2xl border-2 border-[#1C1917] bg-[#E11D48] px-4 py-2 font-display text-sm font-extrabold text-white">
            挑戰 →
          </span>
        </button>
      )}

      {/* Chinese Handwriting Tracing Practice Book Card (Tricky + Tier + Custom School Words) */}
      {(() => {
        const buildItems = (
          words: { word: string; zhuyin?: string; plainBridge: string; englishBridge: string }[],
          limit: number,
        ): HandwritingCharItem[] => {
          const out: HandwritingCharItem[] = [];
          const seenChars = new Set<string>();
          for (const w of words) {
            const chars = Array.from(w.word).filter((ch) => /[\u4e00-\u9fff]/.test(ch));
            const pick = chars.find((ch) => !seenChars.has(ch));
            if (!pick) continue;
            seenChars.add(pick);
            out.push({
              char: pick,
              word: w.word,
              wordZhuyin: w.zhuyin,
              meaning: `${w.plainBridge}${w.englishBridge ? `（${w.englishBridge}）` : ''}`,
            });
            if (out.length >= limit) break;
          }
          return out;
        };

        const trickySet = new Set(getTrickyWords(player.wordMastery, 'chinese').map((t) => t.word));
        const allTierWords = zhSets.flatMap((s) => s.words);
        const prioritized = [
          ...allTierWords.filter((w) => trickySet.has(w.word)),
          ...allTierWords.filter((w) => !trickySet.has(w.word)),
        ];
        const handwritingItems = buildItems(prioritized, 6);
        const customHandwritingItems = buildItems(
          zhCustomSets.flatMap((s) => s.words),
          6,
        );
        if (handwritingItems.length === 0 && customHandwritingItems.length === 0) return null;

        const activeItems =
          handwritingSourceMode === 'custom' && customHandwritingItems.length > 0
            ? customHandwritingItems
            : handwritingItems;
        const activeTitle =
          handwritingSourceMode === 'custom'
            ? '自訂中文生字米字格練寫本'
            : `${CHINESE_TIER_META[activeTier].label}國字米字格練寫本`;

        return (
          <>
            <div className="rounded-3xl border-2 border-[#4A3426] bg-[#FFFBEB] p-4 shadow-[0_4px_0_#D97706] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-[#4A3426] bg-[#FEF3C7] text-[#B45309]">
                  <PenTool className="h-6 w-6" />
                </span>
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-1 rounded-full bg-[#D97706] px-2.5 py-0.5 text-xs font-extrabold text-white">
                    ✍️ Apple Pencil 防誤觸 · 米字格練寫本
                  </div>
                  <h2 className="mt-1 font-display text-base sm:text-lg font-extrabold text-[#4A3426] truncate">
                    {CHINESE_TIER_META[activeTier].label}國字描紅＆盲寫收藏（
                    {handwritingItems.map((i) => i.char).join(' ')}）
                  </h2>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {customHandwritingItems.length > 0 && (
                  <button
                    type="button"
                    data-testid="open-custom-chinese-handwriting-btn"
                    onClick={() => setHandwritingSourceMode('custom')}
                    className="qv-btn min-h-[44px] rounded-2xl border-2 border-[#4A3426] bg-white px-3.5 py-2 font-display text-xs sm:text-sm font-extrabold text-[#92400E]"
                  >
                    📚 練寫自訂生字 ({customHandwritingItems.length})
                  </button>
                )}
                <button
                  type="button"
                  data-testid="open-chinese-handwriting-btn"
                  onClick={() => setHandwritingSourceMode('practice-book')}
                  className="qv-btn min-h-[44px] rounded-2xl border-2 border-[#4A3426] bg-[#F59E0B] px-4 py-2 font-display text-sm font-extrabold text-[#4A3426]"
                >
                  開始描寫 →
                </button>
              </div>
            </div>
            <ChineseHandwritingPractice
              open={handwritingSourceMode !== null}
              title={activeTitle}
              items={activeItems}
              showZhuyin={showZhuyin}
              source={handwritingSourceMode === 'custom' ? 'custom' : 'practice-book'}
              onClose={() => setHandwritingSourceMode(null)}
              onSaveSnapshot={onSaveHandwritingRecord}
            />
          </>
        );
      })()}

      {/* Chinese Mode Switcher */}
      <div className="inline-flex flex-wrap items-center gap-1.5 rounded-2xl border-2 border-[#E5DFD3] bg-[#F3EFE7] p-1">
        <button type="button" onClick={() => onSelectMode('words')} className={tabClass('words')}>
          <BookOpen className="h-4 w-4 text-[#2563EB]" />
          <span>詞彙關卡 ({zhSets.length})</span>
        </button>
        {zhRadicalFamilies.length > 0 && (
          <button
            type="button"
            onClick={() => onSelectMode('radicals')}
            className={tabClass('radicals')}
          >
            <Puzzle className="h-4 w-4 text-[#0D9488]" />
            <span>部首工廠 ({zhRadicalFamilies.length})</span>
          </button>
        )}
        {zhMeasureIdiomSets.length > 0 && (
          <button
            type="button"
            onClick={() => onSelectMode('measures')}
            className={tabClass('measures')}
          >
            <Ruler className="h-4 w-4 text-[#4F46E5]" />
            <span>量詞與成語 ({zhMeasureIdiomSets.length})</span>
          </button>
        )}
        {zhSentencePatterns.length > 0 && (
          <button
            type="button"
            onClick={() => onSelectMode('patterns')}
            className={tabClass('patterns')}
          >
            <Sparkles className="h-4 w-4 text-[#EA580C]" />
            <span>句型魔方 ({zhSentencePatterns.length})</span>
          </button>
        )}
        {zhLookAlikeSets.length > 0 && (
          <button
            type="button"
            onClick={() => onSelectMode('lookAlike')}
            className={tabClass('lookAlike')}
          >
            <Search className="h-4 w-4 text-[#DB2777]" />
            <span>形近字館 ({zhLookAlikeSets.length})</span>
          </button>
        )}
        {zhTypoPunctSets.length > 0 && (
          <button
            type="button"
            data-testid="zh-tab-typo-punct"
            onClick={() => onSelectMode('typoPunct')}
            className={tabClass('typoPunct')}
          >
            <ScanSearch className="h-4 w-4 text-[#D97706]" />
            <span>改錯標點 ({zhTypoPunctSets.length})</span>
          </button>
        )}
        {zhRhetoricSets.length > 0 && (
          <button
            type="button"
            data-testid="zh-tab-rhetoric"
            onClick={() => onSelectMode('zhRhetoric')}
            className={tabClass('zhRhetoric')}
          >
            <Palette className="h-4 w-4 text-[#7C3AED]" />
            <span>中文修辭 ({zhRhetoricSets.length})</span>
          </button>
        )}
        {zhShortEssayPrompts.length > 0 && (
          <button
            type="button"
            data-testid="zh-tab-short-essay"
            onClick={() => onSelectMode('shortEssay')}
            className={tabClass('shortEssay')}
          >
            <PenLine className="h-4 w-4 text-[#059669]" />
            <span>短文工坊 ({zhShortEssayPrompts.length})</span>
          </button>
        )}
        {zhReadingSets.length > 0 && (
          <button
            type="button"
            onClick={() => onSelectMode('stories')}
            className={tabClass('stories')}
          >
            <BookText className="h-4 w-4 text-[#DB2777]" />
            <span>短篇閱讀 ({zhReadingSets.length})</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => onSelectMode('chapters')}
          className={tabClass('chapters')}
        >
          <BookMarked className="h-4 w-4 text-[#7C3AED]" />
          <span>章節小說 ({BUILTIN_CHAPTER_SERIES.length})</span>
        </button>
      </div>

      {/* Saved Custom Chinese School Word Sets */}
      {effectiveMode === 'words' && zhCustomSets.length > 0 && (
        <div className="space-y-2.5">
          <h2 className="font-display text-base font-extrabold text-[#0F766E]">
            我的中文學校生字表 ({zhCustomSets.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {zhCustomSets.map((set) => (
              <div
                key={set.id}
                className="qv-surface rounded-3xl p-4 flex items-center justify-between gap-3 border-[#0D9488]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <CollectibleArt
                    id={set.emblemCollectibleId}
                    size={52}
                    className="border-2 border-[#1C1917]"
                  />
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-extrabold truncate">{set.title}</h3>
                    <span className="text-xs font-bold text-[#0F766E] tabular-nums">
                      {set.words.length} 個生字語詞
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onStartChineseRun(set)}
                    className="qv-btn min-h-[42px] rounded-xl border-2 border-[#1C1917] bg-[#0D9488] px-3.5 py-2 text-xs font-extrabold text-white"
                  >
                    開始
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCustomSet(set.id)}
                    aria-label={`刪除 ${set.title}`}
                    className="qv-btn inline-flex h-[42px] w-[42px] items-center justify-center rounded-xl text-[#78716C] hover:text-[#E11D48]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Chinese Chapter Story Series Grid */}
      {effectiveMode === 'chapters' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {BUILTIN_CHAPTER_SERIES.map((series) => {
            const epDone = getSeriesCompletedCount(series, player.completedChapterEpisodeIds ?? []);
            const allDone = isSeriesFullyCompleted(series, player.completedChapterEpisodeIds ?? []);
            const claimed = (player.claimedChapterSeriesIds ?? []).includes(series.id);
            const badge =
              allDone && !claimed ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F59E0B] px-2.5 py-0.5 text-xs font-extrabold text-[#1C1917]">
                  <Gift className="h-3.5 w-3.5" />
                  +40 寶箱可領！
                </span>
              ) : claimed ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-xs font-extrabold text-[#047857]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  全 5 集過關！
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-xs font-extrabold text-[#1C1917] tabular-nums">
                  已讀 {epDone}/5 集
                </span>
              );
            return (
              <QuestCard
                key={series.id}
                emblemCollectibleId={series.emblemCollectibleId}
                emblemSize={68}
                bgHex={series.bgHex}
                accentHex={series.accentHex}
                tag={`${CHINESE_TIER_META[series.tier].shortLabel} · ${series.genreTag}`}
                statusBadge={badge}
                title={`《${series.title}》`}
                titleSize="xl"
                subtitle={series.tagline}
                onClick={() => onStartChapterSeries(series)}
              >
                <div className="flex items-center gap-1.5 pt-1">
                  {series.episodes.map((ep) => {
                    const done = (player.completedChapterEpisodeIds ?? []).includes(ep.id);
                    return (
                      <span
                        key={ep.id}
                        className={`rounded-lg px-2 py-0.5 text-[11px] font-extrabold tabular-nums ${
                          done
                            ? 'bg-[#ECFDF5] text-[#047857] border border-[#6EE7B7]'
                            : 'bg-[#F3EFE7] text-[#57534E]'
                        }`}
                      >
                        EP{ep.episodeNumber}
                      </span>
                    );
                  })}
                </div>
              </QuestCard>
            );
          })}
        </div>
      )}

      {/* Chinese Radical Builder Grid */}
      {effectiveMode === 'radicals' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {zhRadicalFamilies.map((fam) => {
            const done = (player.completedRadicalIds ?? []).includes(fam.id);
            const isPhonetic = fam.kind === 'phonetic';
            const policy = getQuestRewardPolicy(player, {
              questSetId: fam.id,
              kind: 'static',
              subjectId: 'chinese',
              todayKey,
              questTier: fam.tier,
              completedIds: player.completedRadicalIds ?? [],
              words: fam.items.map((it) => it.char),
            });
            return (
              <QuestCard
                key={fam.id}
                emblemCollectibleId={fam.emblemCollectibleId}
                emblemSize={58}
                emblemExtra={
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-[#1C1917] bg-white font-display text-2xl font-extrabold text-[#1C1917] shadow-xs">
                    {fam.anchor}
                  </div>
                }
                bgHex={isPhonetic ? '#F0FDFA' : '#FDF2F8'}
                accentHex={isPhonetic ? '#0D9488' : '#DB2777'}
                tag={isPhonetic ? '同聲旁家族' : '同部首家族'}
                done={done}
                policy={policy}
                isZh
                doneDefaultLabel="已解鎖"
                rewardRange="+25–30"
                title={fam.title}
                subtitle={fam.subtitle}
                onClick={() => onStartRadicalFamily(fam)}
              >
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {fam.items.map((it) => (
                    <span
                      key={it.char}
                      className="rounded-lg bg-[#F3EFE7] px-2.5 py-1 text-sm font-extrabold text-[#1C1917]"
                    >
                      <RubyWord word={it.char} zhuyin={it.zhuyin} showZhuyin={showZhuyin} />
                    </span>
                  ))}
                </div>
              </QuestCard>
            );
          })}
        </div>
      )}

      {/* Chinese Measure Words & Idiom Context Grid */}
      {effectiveMode === 'measures' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {zhMeasureIdiomSets.map((ms) => {
            const done = (player.completedMeasureIds ?? []).includes(ms.id);
            const isMeasure = ms.kind === 'measure';
            const policy = getQuestRewardPolicy(player, {
              questSetId: ms.id,
              kind: 'static',
              subjectId: 'chinese',
              todayKey,
              questTier: ms.tier,
              completedIds: player.completedMeasureIds ?? [],
              words: ms.questions.map((q) => q.targetAnswer),
            });
            return (
              <QuestCard
                key={ms.id}
                emblemCollectibleId={ms.emblemCollectibleId}
                bgHex={ms.bgHex}
                accentHex={isMeasure ? '#4F46E5' : '#EA580C'}
                tag={isMeasure ? '📏 量詞大作戰' : '💡 易混詞／成語'}
                done={done}
                policy={policy}
                isZh
                doneDefaultLabel="已完成"
                rewardRange="+45–60"
                title={ms.title}
                subtitle={ms.subtitle}
                onClick={() => onStartMeasureIdiomSet(ms)}
              >
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  {ms.questions.map((q) => (
                    <span
                      key={q.id}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#F3EFE7] text-base"
                      aria-hidden="true"
                    >
                      {q.visualEmoji}
                    </span>
                  ))}
                  <span className="rounded-lg bg-[#F3EFE7] px-2 py-1 text-[11px] font-extrabold text-[#57534E]">
                    5 題挑戰
                  </span>
                </div>
              </QuestCard>
            );
          })}
        </div>
      )}

      {/* Chinese Sentence Pattern Lab Grid */}
      {effectiveMode === 'patterns' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {zhSentencePatterns.map((sp) => {
            const done = (player.completedSentencePatternIds ?? []).includes(sp.id);
            const policy = getQuestRewardPolicy(player, {
              questSetId: sp.id,
              kind: 'static',
              subjectId: 'chinese',
              todayKey,
              questTier: sp.tier,
              completedIds: player.completedSentencePatternIds ?? [],
            });
            return (
              <QuestCard
                key={sp.id}
                emblemCollectibleId={sp.emblemCollectibleId}
                bgHex={sp.bgHex}
                accentHex={sp.accentHex}
                tag={`🧱 ${sp.patternBadge}`}
                done={done}
                policy={policy}
                isZh
                doneDefaultLabel="已過關"
                rewardRange="+35–50"
                title={sp.title}
                subtitle={sp.subtitle}
                onClick={() => onStartSentencePatternSet?.(sp)}
              >
                <p className="text-[11px] font-extrabold text-[#EA580C]">
                  ✨ 關聯詞填空 ＋ 句型積木重組（5 題雙關卡）
                </p>
              </QuestCard>
            );
          })}
        </div>
      )}

      {/* Chinese Look-Alike Hanzi Lab Grid */}
      {effectiveMode === 'lookAlike' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {zhLookAlikeSets.map((la) => {
            const done = (player.completedLookAlikeIds ?? []).includes(la.id);
            const policy = getQuestRewardPolicy(player, {
              questSetId: la.id,
              kind: 'static',
              subjectId: 'chinese',
              todayKey,
              questTier: la.tier,
              completedIds: player.completedLookAlikeIds ?? [],
              words: la.questions.map((q) => q.targetChar),
            });
            return (
              <QuestCard
                key={la.id}
                emblemCollectibleId={la.emblemCollectibleId}
                bgHex={la.bgHex}
                accentHex={la.accentHex}
                tag={`🔍 ${la.shortTag}`}
                done={done}
                policy={policy}
                isZh
                doneDefaultLabel="已過關"
                rewardRange="+15–40"
                title={la.title}
                subtitle={la.subtitle}
                onClick={() => onStartLookAlikeSet?.(la)}
              >
                <p className="text-[11px] font-extrabold text-[#DB2777]">
                  🔎 雙胞胎放大鏡對比 ＋ 5 題情境辨字衝刺
                </p>
              </QuestCard>
            );
          })}
        </div>
      )}

      {/* Chinese Typo & Punctuation Clinic Grid */}
      {effectiveMode === 'typoPunct' && (
        <div className="space-y-3" data-testid="zh-grid-typo-punct">
          {zhTypoPunctIsPreview && (
            <p className="rounded-2xl border border-[#FCD34D] bg-[#FFFBEB] px-3.5 py-2 text-xs font-extrabold text-[#92400E]">
              ✨ 改錯字與標點診所為小三～小六實戰專訓，以下為小三搶先看關卡！
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {zhTypoPunctSets.map((tp) => {
              const done = (player.completedTypoPunctuationIds ?? []).includes(tp.id);
              const policy = getQuestRewardPolicy(player, {
                questSetId: tp.id,
                kind: 'static',
                subjectId: 'chinese',
                todayKey,
                questTier: tp.tier,
                completedIds: player.completedTypoPunctuationIds ?? [],
                words: tp.items.map((it) => it.focusWord),
              });
              return (
                <QuestCard
                  key={tp.id}
                  emblemCollectibleId={tp.emblemCollectibleId}
                  bgHex={tp.bgHex}
                  accentHex={tp.accentHex}
                  tag={`🔎 ${CHINESE_TIER_META[tp.tier].shortLabel} · ${tp.shortTag}`}
                  done={done}
                  policy={policy}
                  isZh
                  doneDefaultLabel="已過關"
                  rewardRange="+28–38"
                  title={tp.title}
                  subtitle={
                    tp.modeKind === 'typo'
                      ? '火眼金睛找錯別字並選對正字'
                      : tp.modeKind === 'punctuation'
                        ? '標點符號空位定位診所'
                        : '改錯字＋標點符號綜合實戰'
                  }
                  onClick={() => onStartTypoPunctuationSet?.(tp)}
                >
                  <p className="text-[11px] font-extrabold text-[#B45309]">
                    🔍 點出錯別字或標點空位立即修正（{tp.items.length} 題實戰）
                  </p>
                </QuestCard>
              );
            })}
          </div>
        </div>
      )}

      {/* Chinese Rhetoric Lab Grid */}
      {effectiveMode === 'zhRhetoric' && (
        <div className="space-y-3" data-testid="zh-grid-rhetoric">
          {zhRhetoricIsPreview && (
            <p className="rounded-2xl border border-[#DDD6FE] bg-[#F5F3FF] px-3.5 py-2 text-xs font-extrabold text-[#6D28D9]">
              🎨 中文修辭實驗室為小四～小六月考必考專訓，以下為小四搶先看關卡！
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {zhRhetoricSets.map((rh) => {
              const done = (player.completedChineseRhetoricIds ?? []).includes(rh.id);
              const policy = getQuestRewardPolicy(player, {
                questSetId: rh.id,
                kind: 'static',
                subjectId: 'chinese',
                todayKey,
                questTier: rh.tier,
                completedIds: player.completedChineseRhetoricIds ?? [],
                words: rh.items.map((it) => it.focusKey),
              });
              return (
                <QuestCard
                  key={rh.id}
                  emblemCollectibleId={rh.emblemCollectibleId}
                  bgHex={rh.bgHex}
                  accentHex={rh.accentHex}
                  tag={`🎨 ${CHINESE_TIER_META[rh.tier].shortLabel} · ${rh.shortTag}`}
                  done={done}
                  policy={policy}
                  isZh
                  doneDefaultLabel="已過關"
                  rewardRange="+28–38"
                  title={rh.title}
                  subtitle={rh.guides.map((g) => g.name).join('・') + '修辭辨析'}
                  onClick={() => onStartChineseRhetoricSet?.(rh)}
                >
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {rh.guides.map((g) => (
                      <span
                        key={g.name}
                        className="rounded-lg bg-[#F3EFE7] px-2 py-0.5 text-[11px] font-extrabold text-[#5B21B6]"
                      >
                        ✨ {g.name}
                      </span>
                    ))}
                  </div>
                </QuestCard>
              );
            })}
          </div>
        </div>
      )}

      {/* Chinese 3-Step Short Essay Workshop Grid */}
      {effectiveMode === 'shortEssay' && (
        <div className="space-y-3" data-testid="zh-grid-short-essay">
          {zhShortEssayIsPreview && (
            <p className="rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] px-3.5 py-2 text-xs font-extrabold text-[#047857]">
              ✍️ 三段式小短文工作坊為小四～小六寫作專訓，以下為小四暖身題目，歡迎搶先體驗！
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {zhShortEssayPrompts.map((ep) => {
              const done = (player.completedShortEssayIds ?? []).includes(ep.id);
              const policy = getQuestRewardPolicy(player, {
                questSetId: ep.id,
                kind: 'static',
                subjectId: 'chinese',
                todayKey,
                questTier: ep.tier,
                completedIds: player.completedShortEssayIds ?? [],
              });
              return (
                <QuestCard
                  key={ep.id}
                  emblemCollectibleId={ep.emblemCollectibleId}
                  bgHex={ep.bgHex}
                  accentHex={ep.accentHex}
                  tag={`✍️ ${CHINESE_TIER_META[ep.tier].shortLabel} · ${ep.genreTag}`}
                  done={done}
                  policy={policy}
                  isZh
                  doneDefaultLabel="已成篇"
                  rewardRange="+32"
                  title={ep.title}
                  subtitle={ep.scenarioPrompt}
                  onClick={() => onStartShortEssayPrompt?.(ep)}
                >
                  <p className="text-[11px] font-extrabold text-[#047857]">
                    🎤 語音先說 → 🧩 起・承轉・合三段卡片 → 💾 收入作品集
                  </p>
                </QuestCard>
              );
            })}
          </div>
        </div>
      )}

      {/* Chinese Story Quests Grid */}
      {effectiveMode === 'stories' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {zhReadingSets.map((rq) => {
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
                isZh
                doneDefaultLabel="已讀完"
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
                      <span className="truncate">短文 {idx + 1}：{p.title}</span>
                    </div>
                  ))}
                </div>
              </QuestCard>
            );
          })}
        </div>
      )}

      {/* Chinese Word Quests Grid */}
      {effectiveMode === 'words' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {zhSets.map((ws) => {
            const done = player.completedQuestSetIds.includes(ws.id);
            const policy = getQuestRewardPolicy(player, {
              questSetId: ws.id,
              kind: 'static',
              subjectId: 'chinese',
              todayKey,
              questTier: ws.tier,
              words: ws.words.map((w) => w.word),
            });
            return (
              <QuestCard
                key={ws.id}
                emblemCollectibleId={ws.emblemCollectibleId}
                emblemSize={68}
                bgHex={ws.bgHex}
                accentHex={ws.accentHex}
                tag={ws.shortTag}
                done={done}
                policy={policy}
                isZh
                doneDefaultLabel="已過關"
                rewardRange="+55–75"
                title={ws.title}
                titleSize="xl"
                onClick={() => onStartChineseRun(ws)}
              >
                <div className="flex flex-wrap gap-1.5">
                  {ws.words.map((w) => (
                    <span
                      key={w.word}
                      className="rounded-lg bg-[#F3EFE7] px-2 py-0.5 text-xs font-bold text-[#44403C]"
                    >
                      <RubyWord word={w.word} zhuyin={w.zhuyin} showZhuyin={showZhuyin} />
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
