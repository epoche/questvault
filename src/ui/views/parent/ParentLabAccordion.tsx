import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import {
  computeExploreLabOverview,
  computeLogicLabOverview,
  computeWeeklySnapshot,
} from '../../../core/analytics';
import type { PlayerState } from '../../../core/types';
import { BUILTIN_CHINESE_RHETORIC_SETS } from '../../../subjects/chinese/chineseRhetoricSets';
import { BUILTIN_LOOK_ALIKE_SETS } from '../../../subjects/chinese/lookAlikeSets';
import { BUILTIN_MEASURE_IDIOM_SETS } from '../../../subjects/chinese/measureIdiomSets';
import { BUILTIN_SENTENCE_PATTERN_SETS } from '../../../subjects/chinese/sentencePatternSets';
import { BUILTIN_SHORT_ESSAY_PROMPTS } from '../../../subjects/chinese/shortEssayPrompts';
import { BUILTIN_TYPO_PUNCTUATION_SETS } from '../../../subjects/chinese/typoPunctuationSets';
import { BUILTIN_ENGLISH_CHAPTER_SERIES } from '../../../subjects/english/englishChapterStories';
import { ENGLISH_GRAMMAR_SETS } from '../../../subjects/english/grammarSets';
import { ENGLISH_ROOT_FAMILIES } from '../../../subjects/english/rootFamilies';
import { ENGLISH_SPELLING_SETS } from '../../../subjects/english/spellingSets';
import { BAR_MODEL_UNITS } from '../../../subjects/math/barModelEngine';
import { CLOCK_MEASURE_UNITS } from '../../../subjects/math/clockMeasureEngine';
import {
  classifyHeatmapCell,
  getFactHeatmapKey,
} from '../../../subjects/math/factFluencyEngine';
import { ParentSpellingRadar } from './ParentSpellingRadar';

export type LabAccordionId = 'spelling' | 'explore' | 'logic' | 'subject-labs' | 'arcade';

interface ParentLabAccordionProps {
  player: PlayerState;
  initialOpenSection?: LabAccordionId | null;
  onOpenSpellingExamSetup?: () => void;
  onOpenSpellingPronouncer?: () => void;
  onOpenSpellingPrintPrep?: () => void;
}

const VALID_MEASURE_IDIOM_IDS = new Set(BUILTIN_MEASURE_IDIOM_SETS.map((s) => s.id));
const VALID_SENTENCE_PATTERN_IDS = new Set(BUILTIN_SENTENCE_PATTERN_SETS.map((s) => s.id));
const VALID_LOOK_ALIKE_IDS = new Set(BUILTIN_LOOK_ALIKE_SETS.map((s) => s.id));
const VALID_TYPO_PUNCT_IDS = new Set(BUILTIN_TYPO_PUNCTUATION_SETS.map((s) => s.id));
const VALID_CHINESE_RHETORIC_IDS = new Set(BUILTIN_CHINESE_RHETORIC_SETS.map((s) => s.id));
const VALID_SHORT_ESSAY_IDS = new Set(BUILTIN_SHORT_ESSAY_PROMPTS.map((p) => p.id));
const VALID_BAR_MODEL_IDS = new Set(BAR_MODEL_UNITS.map((u) => u.id));
const VALID_CLOCK_MEASURE_IDS = new Set(CLOCK_MEASURE_UNITS.map((u) => u.id));
const VALID_EN_CHAPTER_EP_IDS = new Set(
  BUILTIN_ENGLISH_CHAPTER_SERIES.flatMap((sr) => sr.episodes.map((ep) => ep.id)),
);
const VALID_EN_SPELLING_IDS = new Set(ENGLISH_SPELLING_SETS.map((s) => s.id));
const VALID_EN_ROOT_IDS = new Set(ENGLISH_ROOT_FAMILIES.map((f) => f.id));
const VALID_EN_GRAMMAR_IDS = new Set(ENGLISH_GRAMMAR_SETS.map((g) => g.id));

function countValidUnique(
  ids: readonly string[] | undefined,
  validSet: ReadonlySet<string>,
): number {
  if (!ids || ids.length === 0) return 0;
  const seen = new Set<string>();
  for (const id of ids) {
    if (validSet.has(id)) seen.add(id);
  }
  return seen.size;
}

export const ParentLabAccordion: React.FC<ParentLabAccordionProps> = ({
  player,
  initialOpenSection = null,
  onOpenSpellingExamSetup,
  onOpenSpellingPronouncer,
  onOpenSpellingPrintPrep,
}) => {
  const [openSections, setOpenSections] = useState<Record<LabAccordionId, boolean>>(() => ({
    spelling: initialOpenSection === 'spelling',
    explore: initialOpenSection === 'explore',
    logic: initialOpenSection === 'logic',
    'subject-labs': initialOpenSection === 'subject-labs',
    arcade: initialOpenSection === 'arcade',
  }));

  useEffect(() => {
    if (initialOpenSection) {
      setOpenSections((prev) => ({ ...prev, [initialOpenSection]: true }));
    }
  }, [initialOpenSection]);

  const toggle = (id: LabAccordionId) => {
    setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const snapshot = useMemo(() => computeWeeklySnapshot(player), [player]);
  const logicOverview = useMemo(() => computeLogicLabOverview(player), [player]);
  const exploreOverview = useMemo(() => computeExploreLabOverview(player), [player]);

  const counts = useMemo(
    () => ({
      measure: countValidUnique(player.completedMeasureIds, VALID_MEASURE_IDIOM_IDS),
      sentence: countValidUnique(player.completedSentencePatternIds, VALID_SENTENCE_PATTERN_IDS),
      lookAlike: countValidUnique(player.completedLookAlikeIds, VALID_LOOK_ALIKE_IDS),
      typoPunct: countValidUnique(player.completedTypoPunctuationIds, VALID_TYPO_PUNCT_IDS),
      zhRhetoric: countValidUnique(player.completedChineseRhetoricIds, VALID_CHINESE_RHETORIC_IDS),
      shortEssay: countValidUnique(player.completedShortEssayIds, VALID_SHORT_ESSAY_IDS),
      barModel: countValidUnique(player.completedBarModelIds, VALID_BAR_MODEL_IDS),
      clockMeasure: countValidUnique(player.completedClockMeasureIds, VALID_CLOCK_MEASURE_IDS),
      enChapter: countValidUnique(player.completedEnglishChapterIds, VALID_EN_CHAPTER_EP_IDS),
      spelling: countValidUnique(player.completedSpellingIds, VALID_EN_SPELLING_IDS),
      enRoot: countValidUnique(player.completedEnglishRootIds, VALID_EN_ROOT_IDS),
      enGrammar: countValidUnique(player.completedGrammarIds, VALID_EN_GRAMMAR_IDS),
    }),
    [
      player.completedMeasureIds,
      player.completedSentencePatternIds,
      player.completedLookAlikeIds,
      player.completedTypoPunctuationIds,
      player.completedChineseRhetoricIds,
      player.completedShortEssayIds,
      player.completedBarModelIds,
      player.completedClockMeasureIds,
      player.completedEnglishChapterIds,
      player.completedSpellingIds,
      player.completedEnglishRootIds,
      player.completedGrammarIds,
    ],
  );

  const masteredFactCount = useMemo(() => {
    let mastered = 0;
    for (let a = 2; a <= 12; a += 1) {
      for (let b = 2; b <= 12; b += 1) {
        if (classifyHeatmapCell(player.mathFactMastery?.[getFactHeatmapKey(a, b)]) === 'mastered') {
          mastered += 1;
        }
      }
    }
    return mastered;
  }, [player.mathFactMastery]);

  const sections: {
    id: LabAccordionId;
    emoji: string;
    title: string;
    summary: string;
    accentCls: string;
    renderBody: () => React.ReactNode;
  }[] = [
    {
      id: 'spelling',
      emoji: '🐝',
      title: `Spelling Bee 備賽倒數與弱字源（${VALID_EN_SPELLING_IDS.size} 組）`,
      summary: `${
        player.spellingExamPlan ? `🎯 ${player.spellingExamPlan.title} (${player.spellingExamPlan.examDate}) · ` : ''
      }已過關 ${counts.spelling}/${VALID_EN_SPELLING_IDS.size} 組 · Spell-Off 最佳 ${player.bestSpellOffScore ?? 0} 詞`,
      accentCls: 'border-[#FDE68A] bg-[#FFFDF7]',
      renderBody: () => (
        <ParentSpellingRadar
          player={player}
          embedded
          onOpenExamSetup={onOpenSpellingExamSetup}
          onOpenPronouncer={onOpenSpellingPronouncer}
          onOpenPrintPrepSheet={onOpenSpellingPrintPrep}
        />
      ),
    },
    {
      id: 'explore',
      emoji: '🔬',
      title: `自然科學＆台灣社會探索館（108 課綱 ${exploreOverview.totalUnits} 單元）`,
      summary: `已過關 ${exploreOverview.totalCleared}/${exploreOverview.totalUnits} 單元（自然 ${exploreOverview.scienceCleared}/${exploreOverview.scienceTotal} · 社會 ${exploreOverview.socialCleared}/${exploreOverview.socialTotal}）`,
      accentCls: 'border-[#99F6E4] bg-[#F0FDFA]/50',
      renderBody: () => (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-2xl border border-[#99F6E4] bg-white px-4 py-3 flex items-center justify-between">
              <div className="text-xs font-extrabold text-[#0F766E]">🔬 自然科學（G2–G6）</div>
              <div className="font-display text-lg font-extrabold text-[#115E59] tabular-nums">
                {exploreOverview.scienceCleared} / {exploreOverview.scienceTotal}
              </div>
            </div>
            <div className="rounded-2xl border border-[#FDE68A] bg-white px-4 py-3 flex items-center justify-between">
              <div className="text-xs font-extrabold text-[#B45309]">🗺️ 台灣社會與史地（G2–G6）</div>
              <div className="font-display text-lg font-extrabold text-[#92400E] tabular-nums">
                {exploreOverview.socialCleared} / {exploreOverview.socialTotal}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {exploreOverview.units.map((u) => (
              <div
                key={u.id}
                className={`rounded-xl border px-2.5 py-2 flex items-center justify-between gap-1.5 text-[11px] font-bold ${
                  u.cleared
                    ? 'border-[#10B981] bg-[#ECFDF5] text-[#065F46]'
                    : 'border-[#E5DFD3] bg-white text-[#57534E]'
                }`}
              >
                <span className="truncate">
                  {u.emoji} {u.title}
                </span>
                <span className="shrink-0 text-[10px] font-extrabold opacity-75">
                  G{u.tier + 1}
                </span>
              </div>
            ))}
          </div>
        </div>
      ),
    },
    {
      id: 'logic',
      emoji: '🧠',
      title: `邏輯與空間思維館（${logicOverview.totalModules} 模組）`,
      summary: `已過關 ${logicOverview.totalCleared}/${logicOverview.totalModules} 模組 · 累計 ${logicOverview.totalRuns} 回合${logicOverview.avgAccuracyPct !== null ? ` · 正確率 ${logicOverview.avgAccuracyPct}%` : ''}`,
      accentCls: 'border-[#DDD6FE] bg-[#FCFAFF]',
      renderBody: () => (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-3 flex items-center justify-between">
              <div>
                <div className="text-xs font-extrabold text-[#1D4ED8]">📐 空間視覺推理（Spatial）</div>
                <div className="text-[11px] font-semibold text-[#1E40AF]">
                  旋轉鏡像 · 3D 積木 · 正方體展開圖 · 摺紙對稱
                </div>
              </div>
              <div className="font-display text-xl font-extrabold text-[#1E3A8A] tabular-nums">
                {logicOverview.spatialCleared} / {logicOverview.spatialTotal}
              </div>
            </div>
            <div className="rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-3 flex items-center justify-between">
              <div>
                <div className="text-xs font-extrabold text-[#047857]">🧩 邏輯與運算思維</div>
                <div className="text-[11px] font-semibold text-[#065F46]">
                  天平代數 · 圖形矩陣 · 3×3 偵探網格 · 機器人積木
                </div>
              </div>
              <div className="font-display text-xl font-extrabold text-[#065F46] tabular-nums">
                {logicOverview.logicCleared} / {logicOverview.logicTotal}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {logicOverview.modules.map((item) => (
              <div
                key={item.meta.id}
                className={`rounded-2xl border p-3 flex flex-col justify-between gap-1.5 ${
                  item.cleared ? 'border-[#10B981] bg-[#ECFDF5]' : 'border-[#E5DFD3] bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-xs font-extrabold text-[#1C1917] truncate">
                    {item.meta.emoji} {item.meta.zhTitle}
                  </span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold shrink-0 ${
                      item.cleared ? 'bg-[#059669] text-white' : 'bg-[#F5F5F4] text-[#78716C]'
                    }`}
                  >
                    {item.cleared ? '過關' : '未過關'}
                  </span>
                </div>
                <div className="text-[11px] font-bold text-[#57534E] tabular-nums">
                  {item.runs > 0
                    ? item.accuracyPct !== null
                      ? `${item.runs} 回合 · 正確率 ${item.accuracyPct}% (${item.totalCorrect}/${item.totalQuestions})`
                      : `${item.runs} 回合`
                    : '尚未挑戰'}
                </div>
              </div>
            ))}
          </div>
        </div>
      ),
    },
    {
      id: 'subject-labs',
      emoji: '🧩',
      title: '中文專訓・英文專訓＆數學心算專訓細項',
      summary: `部首 ${snapshot.completedRadicalsCount}/${snapshot.totalRadicalsCount} · 時鐘度量衡 ${counts.clockMeasure}/${VALID_CLOCK_MEASURE_IDS.size} · 12×12 心算 ${masteredFactCount}/121`,
      accentCls: 'border-[#E5DFD3] bg-white',
      renderBody: () => (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-2xl bg-[#F0FDFA] border border-[#99F6E4] p-4 space-y-1.5">
            <div className="text-xs font-extrabold text-[#0F766E]">🏮 中文專訓 & 🧮 數學專訓</div>
            <div className="font-display text-sm font-extrabold text-[#115E59] tabular-nums">
              部首 {snapshot.completedRadicalsCount}/{snapshot.totalRadicalsCount} · 量詞{' '}
              {counts.measure}/{VALID_MEASURE_IDIOM_IDS.size} · 句型{' '}
              {counts.sentence}/{VALID_SENTENCE_PATTERN_IDS.size} · 形近字{' '}
              {counts.lookAlike}/{VALID_LOOK_ALIKE_IDS.size}
            </div>
            <div className="text-xs font-extrabold text-[#0F766E] tabular-nums">
              改錯標點 {counts.typoPunct}/{VALID_TYPO_PUNCT_IDS.size} · 修辭{' '}
              {counts.zhRhetoric}/{VALID_CHINESE_RHETORIC_IDS.size} · 短文工坊{' '}
              {counts.shortEssay}/{VALID_SHORT_ESSAY_IDS.size}
            </div>
            <div className="text-xs font-semibold text-[#0F766E] tabular-nums">
              數學圖解 {counts.barModel}/{VALID_BAR_MODEL_IDS.size} · 時鐘度量衡{' '}
              {counts.clockMeasure}/{VALID_CLOCK_MEASURE_IDS.size} · 12×12 心算精熟{' '}
              {masteredFactCount}/121 格
            </div>
          </div>

          <div className="rounded-2xl bg-[#F5F3FF] border border-[#DDD6FE] p-4 space-y-1.5">
            <div className="text-xs font-extrabold text-[#6D28D9]">📚 章節小說 & 🧬 英文專訓</div>
            <div className="font-display text-sm font-extrabold text-[#5B21B6] tabular-nums">
              中小說 {snapshot.completedChapterEpisodesCount}/{snapshot.totalChapterEpisodesCount} ·
              英小說 {counts.enChapter}/{VALID_EN_CHAPTER_EP_IDS.size} · 拼字{' '}
              {counts.spelling}/{VALID_EN_SPELLING_IDS.size}
            </div>
            <div className="text-xs font-semibold text-[#6D28D9] tabular-nums">
              字根 {counts.enRoot}/{VALID_EN_ROOT_IDS.size} · 文法{' '}
              {counts.enGrammar}/{VALID_EN_GRAMMAR_IDS.size} · 中文全系列{' '}
              {snapshot.completedChapterSeriesCount}/{snapshot.totalChapterSeriesCount}
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'arcade',
      emoji: '🕹️',
      title: '5 款街機＆90 秒 Spell-Off 最高紀錄',
      summary: `Blitz ${Math.max(0, player.blitzHighScores?.english ?? 0, player.blitzHighScores?.math ?? 0, player.blitzHighScores?.chinese ?? 0)} 分 · Spell-Off ${player.bestSpellOffScore ?? 0} 詞`,
      accentCls: 'border-[#A5F3FC] bg-[#ECFEFF]/50',
      renderBody: () => (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs font-extrabold text-[#155E75] tabular-nums">
          <div className="rounded-xl border border-[#A5F3FC] bg-white px-3 py-2.5">
            ⚡ Blitz 最佳：
            {Math.max(
              0,
              player.blitzHighScores?.english ?? 0,
              player.blitzHighScores?.math ?? 0,
              player.blitzHighScores?.chinese ?? 0,
            )}{' '}
            分
          </div>
          <div className="rounded-xl border border-[#A5F3FC] bg-white px-3 py-2.5">
            🐝 90 秒 Spell-Off：{player.bestSpellOffScore ?? 0} 詞
          </div>
          <div className="rounded-xl border border-[#A5F3FC] bg-white px-3 py-2.5">
            🧋 Boba Café：$
            {Math.max(
              0,
              player.cafeHighScores?.english ?? 0,
              player.cafeHighScores?.math ?? 0,
              player.cafeHighScores?.chinese ?? 0,
            )}
          </div>
          <div className="rounded-xl border border-[#A5F3FC] bg-white px-3 py-2.5">
            🎣 星海釣魚：
            {Math.max(
              0,
              player.fishingHighScores?.english ?? 0,
              player.fishingHighScores?.math ?? 0,
              player.fishingHighScores?.chinese ?? 0,
            ).toLocaleString()}{' '}
            lbs
          </div>
          <div className="rounded-xl border border-[#A5F3FC] bg-white px-3 py-2.5">
            ⚔️ 夥伴打魔王：
            {Math.max(
              0,
              player.bossHighScores?.english ?? 0,
              player.bossHighScores?.math ?? 0,
              player.bossHighScores?.chinese ?? 0,
            ).toLocaleString()}{' '}
            分
          </div>
          <div className="rounded-xl border border-[#A5F3FC] bg-white px-3 py-2.5">
            🏰 夥伴塔防：
            {Math.max(
              0,
              player.towerHighScores?.english ?? 0,
              player.towerHighScores?.math ?? 0,
              player.towerHighScores?.chinese ?? 0,
            ).toLocaleString()}{' '}
            分
          </div>
        </div>
      ),
    },
  ];

  return (
    <section className="space-y-3" data-testid="parent-lab-accordion">
      <div className="flex items-center justify-between gap-2 px-1">
        <h2 className="font-display text-lg font-extrabold text-[#1C1917]">
          📂 各專館深度進度（點選展開細項）
        </h2>
      </div>

      {sections.map((sec) => {
        const isOpen = openSections[sec.id];
        return (
          <div
            key={sec.id}
            className={`qv-surface rounded-3xl border-2 overflow-hidden ${sec.accentCls}`}
          >
            <button
              type="button"
              data-testid={`accordion-toggle-${sec.id}`}
              aria-expanded={isOpen}
              onClick={() => toggle(sec.id)}
              className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-black/[0.02] transition-colors"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="font-display text-sm sm:text-base font-extrabold text-[#1C1917]">
                  {sec.emoji} {sec.title}
                </div>
                <div className="text-xs font-semibold text-[#57534E] tabular-nums truncate">
                  {sec.summary}
                </div>
              </div>
              <span className="shrink-0 inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#E5DFD3] bg-white text-[#57534E]">
                {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </span>
            </button>
            {isOpen && <div className="px-5 pb-5 pt-1">{sec.renderBody()}</div>}
          </div>
        );
      })}
    </section>
  );
};
