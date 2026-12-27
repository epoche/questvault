import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Brain,
  Check,
  Copy,
  Flame,
  Printer,
  Sparkles,
} from 'lucide-react';
import { getAdventureMapSnapshot } from '../../core/adventureMap';
import {
  compute14DayTrend,
  computeLogicLabOverview,
  computeWeeklySnapshot,
  formatWeeklyReportText,
  PARENT_PIN_HASH_RE,
} from '../../core/analytics';
import { getLocalDateKey } from '../../core/date';
import type {
  FocusTrackId,
  PlayerState,
  SpeechRateMode,
  WeeklyGoalConfig,
} from '../../core/types';
import { BUILTIN_MEASURE_IDIOM_SETS } from '../../subjects/chinese/measureIdiomSets';
import { BUILTIN_SENTENCE_PATTERN_SETS } from '../../subjects/chinese/sentencePatternSets';
import type { ChineseWordSet } from '../../subjects/chinese/types';
import { BUILTIN_ENGLISH_CHAPTER_SERIES } from '../../subjects/english/englishChapterStories';
import { ENGLISH_GRAMMAR_SETS } from '../../subjects/english/grammarSets';
import { ENGLISH_ROOT_FAMILIES } from '../../subjects/english/rootFamilies';
import { ENGLISH_SPELLING_SETS } from '../../subjects/english/spellingSets';
import type { SpellingSet } from '../../subjects/english/spellingTypes';
import type { WordSet } from '../../subjects/english/types';
import { BAR_MODEL_UNITS } from '../../subjects/math/barModelEngine';
import { CLOCK_MEASURE_UNITS } from '../../subjects/math/clockMeasureEngine';
import {
  classifyHeatmapCell,
  getFactHeatmapKey,
} from '../../subjects/math/factFluencyEngine';
import { ParentTrendSvg } from '../artwork/ParentTrendSvg';
import { DeviceVoiceSyncPanel } from '../components/DeviceVoiceSyncPanel';
import { PrintableCertificateModal } from '../components/PrintableCertificateModal';
import { useSafeTimers } from '../hooks/useSafeTimers';
import { ParentPinGate } from './parent/ParentPinGate';
import { ParentSpellingRadar } from './parent/ParentSpellingRadar';
import { ParentWeakSpotAndSecurityPanel } from './parent/ParentWeakSpotAndSecurityPanel';
import { ParentWeeklyPlanner } from './parent/ParentWeeklyPlanner';

interface ParentViewProps {
  player: PlayerState;
  onExit: () => void;
  onStartEnglishRun: (wordSet: WordSet) => void;
  onStartChineseRun: (wordSet: ChineseWordSet) => void;
  onStartSpellingSet?: (set: SpellingSet, initialMode?: 'practice' | 'stage') => void;
  onOpenCustomImporter: (subjectId: 'english' | 'chinese') => void;
  onDeleteCustomSet: (id: string) => void;
  onOpenCustomSpellingImporter?: () => void;
  onDeleteCustomSpellingSet?: (id: string) => void;
  onSetParentPin: (pin: string | undefined) => void;
  onUpdateWeeklyGoal?: (goal: WeeklyGoalConfig) => void;
  onUpdateWeeklyFocusTracks?: (tracks: FocusTrackId[]) => void;
  onRedeemWeeklyReward?: (weekKey: string) => void;
  onRecordBackup?: () => void;
  onImportState?: (nextState: PlayerState) => void;
  onChangeSpeechRateMode?: (mode: SpeechRateMode) => void;
}

const VALID_MEASURE_IDIOM_IDS = new Set(BUILTIN_MEASURE_IDIOM_SETS.map((s) => s.id));
const VALID_SENTENCE_PATTERN_IDS = new Set(BUILTIN_SENTENCE_PATTERN_SETS.map((s) => s.id));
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

export const ParentView: React.FC<ParentViewProps> = ({
  player,
  onExit,
  onStartEnglishRun,
  onStartChineseRun,
  onStartSpellingSet,
  onOpenCustomImporter,
  onDeleteCustomSet,
  onOpenCustomSpellingImporter,
  onDeleteCustomSpellingSet,
  onSetParentPin,
  onUpdateWeeklyGoal,
  onUpdateWeeklyFocusTracks,
  onRedeemWeeklyReward,
  onRecordBackup,
  onImportState,
  onChangeSpeechRateMode,
}) => {
  const { scheduleTimeout } = useSafeTimers({ stopSpeechOnUnmount: false });
  const hasSavedPin = Boolean(
    player.parentPinHash && PARENT_PIN_HASH_RE.test(player.parentPinHash),
  );
  const [unlocked, setUnlocked] = useState(false);
  const [unlockedViaMathReset, setUnlockedViaMathReset] = useState(false);
  const [showCertificate, setShowCertificate] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyFallbackText, setCopyFallbackText] = useState<string | null>(null);

  const completedCounts = useMemo(
    () => ({
      measure: countValidUnique(player.completedMeasureIds, VALID_MEASURE_IDIOM_IDS),
      sentence: countValidUnique(player.completedSentencePatternIds, VALID_SENTENCE_PATTERN_IDS),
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
      player.completedBarModelIds,
      player.completedClockMeasureIds,
      player.completedEnglishChapterIds,
      player.completedSpellingIds,
      player.completedEnglishRootIds,
      player.completedGrammarIds,
    ],
  );

  const snapshot = useMemo(() => computeWeeklySnapshot(player), [player]);
  const trend14d = useMemo(() => compute14DayTrend(player, getLocalDateKey()), [player]);
  const logicOverview = useMemo(() => computeLogicLabOverview(player), [player]);
  const reportText = useMemo(() => formatWeeklyReportText(player), [player]);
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

  const handleCopyReport = async () => {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(reportText);
        setCopied(true);
        setCopyFallbackText(null);
        scheduleTimeout(() => setCopied(false), 2000);
        return;
      }
    } catch {
      // Fall through to inline copy box in strict sandbox environments
    }
    setCopyFallbackText(reportText);
  };

  const handlePrint = () => {
    try {
      if (typeof window.print === 'function') {
        window.print();
      }
    } catch {
      // Safe no-op in restricted sandbox
    }
  };

  if (!unlocked) {
    return (
      <ParentPinGate
        hasSavedPin={hasSavedPin}
        parentPinHash={player.parentPinHash}
        onExit={onExit}
        onUnlock={(viaMathReset) => {
          setUnlockedViaMathReset(viaMathReset);
          setUnlocked(true);
        }}
      />
    );
  }

  const adv = getAdventureMapSnapshot(player, getLocalDateKey());

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onExit}
            className="qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5DFD3] bg-white px-3.5 py-2 text-xs font-extrabold text-[#57534E]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>離開家長室</span>
          </button>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1C1917]">
              家長檢視室 · {player.displayName}
            </h1>
            <p className="text-xs font-semibold text-[#57534E]">
              近 7 天學習總覽、弱點雷達、每週錯題複習與造句作品集
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCertificate(true)}
            className="qv-arcade-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 border-[#1C1917] bg-[#F59E0B] px-3.5 py-2 text-xs font-extrabold text-[#1C1917]"
            style={{ borderBottomColor: '#B45309' }}
          >
            <Award className="h-4 w-4" />
            <span>列印榮譽獎狀</span>
          </button>
          <button
            type="button"
            onClick={handleCopyReport}
            className="qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 border-[#1C1917] bg-[#EFF6FF] px-3.5 py-2 text-xs font-extrabold text-[#1D4ED8]"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            <span>{copied ? '已複製週報！' : '複製文字週報'}</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5DFD3] bg-white px-3.5 py-2 text-xs font-extrabold text-[#1C1917]"
          >
            <Printer className="h-4 w-4" />
            <span>列印週報</span>
          </button>
        </div>
      </div>

      {/* Inline Copy Fallback (for strict sandbox where Clipboard API is disabled) */}
      {copyFallbackText && (
        <div className="qv-surface rounded-2xl p-4 space-y-2 border-2 border-[#2563EB]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-[#1D4ED8]">
              沙盒環境無法自動存取剪貼簿，請直接選取下方週報文字複製：
            </span>
            <button
              type="button"
              onClick={() => setCopyFallbackText(null)}
              className="text-xs font-extrabold text-[#57534E]"
            >
              關閉
            </button>
          </div>
          <textarea
            readOnly
            value={copyFallbackText}
            rows={7}
            className="w-full rounded-xl border border-[#E5DFD3] bg-[#FAF7F2] p-3 font-mono text-xs text-[#1C1917]"
          />
        </div>
      )}

      {/* Backup Reminder, Weekly Focus Auto-Pilot & Weekly Goal Voucher */}
      <ParentWeeklyPlanner
        player={player}
        onUpdateWeeklyGoal={onUpdateWeeklyGoal}
        onUpdateWeeklyFocusTracks={onUpdateWeeklyFocusTracks}
        onRedeemWeeklyReward={onRedeemWeeklyReward}
        onRecordBackup={onRecordBackup}
      />

      {/* 1. Weekly Snapshot */}
      <section className="qv-surface rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-extrabold text-[#1C1917]">
            本週學習總覽（近 7 天）
          </h2>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#E0F2FE] border border-[#7DD3FC] px-3 py-1 text-xs font-extrabold text-[#0369A1] tabular-nums">
              🗺️ 本週尋寶 {adv.stampedCount}/7 天
              {(player.adventureWeeksCleared ?? 0) > 0
                ? ` · 全勤 ${player.adventureWeeksCleared} 週`
                : ''}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF7ED] border border-[#FED7AA] px-3 py-1 text-xs font-extrabold text-[#C2410C] tabular-nums">
              <Flame className="h-3.5 w-3.5 fill-current" />
              連勝 {snapshot.streakDays} 天 · 活躍 {snapshot.activeDays} 天
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] p-3.5">
            <div className="text-xs font-bold text-[#1D4ED8]">本週完成關卡</div>
            <div className="mt-1 font-display text-2xl font-extrabold text-[#1E3A8A] tabular-nums">
              {snapshot.totalRuns}
            </div>
            <div className="mt-1 text-[11px] font-semibold text-[#1D4ED8] tabular-nums">
              英 {snapshot.runsBySubject.english} · 數 {snapshot.runsBySubject.math} · 中 {snapshot.runsBySubject.chinese}
            </div>
          </div>

          <div className="rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] p-3.5">
            <div className="text-xs font-bold text-[#047857]">本週平均正確率</div>
            <div className="mt-1 font-display text-2xl font-extrabold text-[#065F46] tabular-nums">
              {snapshot.totalRuns > 0 ? `${snapshot.avgAccuracyPct}%` : '—'}
            </div>
            <div className="mt-1 text-[11px] font-semibold text-[#047857] tabular-nums">
              精熟 {snapshot.masteredWordsCount} / {snapshot.practicedWordsCount} 詞
            </div>
          </div>

          <div className="rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] p-3.5">
            <div className="text-xs font-bold text-[#B45309]">本週賺取 Tokens</div>
            <div className="mt-1 font-display text-2xl font-extrabold text-[#92400E] tabular-nums">
              +{snapshot.tokensEarned}
            </div>
            <div className="mt-1 text-[11px] font-semibold text-[#B45309] tabular-nums">
              目前持有 {player.tokens} Tokens
            </div>
          </div>

          <div className="rounded-2xl bg-[#FDF2F8] border border-[#FBCFE8] p-3.5">
            <div className="text-xs font-bold text-[#BE185D]">本週造句產出</div>
            <div className="mt-1 font-display text-2xl font-extrabold text-[#9D174D] tabular-nums">
              {snapshot.writingCountThisWeek} 句
            </div>
            <div className="mt-1 text-[11px] font-semibold text-[#BE185D] tabular-nums">
              累積 {player.writingLog.length} 篇作品
            </div>
          </div>
        </div>

        {/* Cross-Subject Progress Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="rounded-2xl bg-[#F0FDFA] border border-[#99F6E4] p-3.5">
            <div className="text-xs font-bold text-[#0F766E]">🧩 中文部首・量詞 & ⚡ 數學專訓</div>
            <div className="mt-1 font-display text-base font-extrabold text-[#115E59] tabular-nums">
              部首 {snapshot.completedRadicalsCount}/{snapshot.totalRadicalsCount} · 量詞{' '}
              {completedCounts.measure}/{VALID_MEASURE_IDIOM_IDS.size} · 句型{' '}
              {completedCounts.sentence}/{VALID_SENTENCE_PATTERN_IDS.size}
            </div>
            <div className="mt-0.5 text-[11px] font-semibold text-[#0F766E] tabular-nums">
              數學圖解 {completedCounts.barModel}/{VALID_BAR_MODEL_IDS.size} · 時鐘度量衡{' '}
              {completedCounts.clockMeasure}/{VALID_CLOCK_MEASURE_IDS.size} · 12×12 心算精熟{' '}
              {masteredFactCount}/121 格
            </div>
          </div>

          <div className="rounded-2xl bg-[#F5F3FF] border border-[#DDD6FE] p-3.5">
            <div className="text-xs font-bold text-[#6D28D9]">📚 小說閱讀 & 🧬 英文專訓</div>
            <div className="mt-1 font-display text-base font-extrabold text-[#5B21B6] tabular-nums">
              中小說 {snapshot.completedChapterEpisodesCount}/{snapshot.totalChapterEpisodesCount} ·
              英小說 {completedCounts.enChapter}/{VALID_EN_CHAPTER_EP_IDS.size} · 拼字{' '}
              {completedCounts.spelling}/{VALID_EN_SPELLING_IDS.size}
            </div>
            <div className="mt-0.5 text-[11px] font-semibold text-[#6D28D9] tabular-nums">
              字根 {completedCounts.enRoot}/{VALID_EN_ROOT_IDS.size} · 文法{' '}
              {completedCounts.enGrammar}/{VALID_EN_GRAMMAR_IDS.size} · 中文全系列{' '}
              {snapshot.completedChapterSeriesCount}/{snapshot.totalChapterSeriesCount}
            </div>
          </div>

          <div className="rounded-2xl bg-[#ECFEFF] border border-[#A5F3FC] p-3.5">
            <div className="text-xs font-bold text-[#0E7490]">🕹️ 街機＆閃電賽最高紀錄</div>
            <div className="mt-1 text-xs font-extrabold text-[#155E75] space-y-0.5 tabular-nums">
              <div>
                ⚡ Blitz 最佳：
                {Math.max(
                  0,
                  player.blitzHighScores?.english ?? 0,
                  player.blitzHighScores?.math ?? 0,
                  player.blitzHighScores?.chinese ?? 0,
                )}{' '}
                分
              </div>
              <div>🐝 90 秒 Spell-Off 最佳：{player.bestSpellOffScore ?? 0} 詞</div>
              <div>
                🧋 Boba Café 最佳：$
                {Math.max(
                  0,
                  player.cafeHighScores?.english ?? 0,
                  player.cafeHighScores?.math ?? 0,
                  player.cafeHighScores?.chinese ?? 0,
                )}
              </div>
              <div>
                🎣 星海釣魚最佳：
                {Math.max(
                  0,
                  player.fishingHighScores?.english ?? 0,
                  player.fishingHighScores?.math ?? 0,
                  player.fishingHighScores?.chinese ?? 0,
                ).toLocaleString()}{' '}
                lbs
              </div>
              <div>
                ⚔️ 夥伴打魔王最佳：
                {Math.max(
                  0,
                  player.bossHighScores?.english ?? 0,
                  player.bossHighScores?.math ?? 0,
                  player.bossHighScores?.chinese ?? 0,
                ).toLocaleString()}{' '}
                分
              </div>
              <div>
                🏰 夥伴塔防最佳：
                {Math.max(
                  0,
                  player.towerHighScores?.english ?? 0,
                  player.towerHighScores?.math ?? 0,
                  player.towerHighScores?.chinese ?? 0,
                ).toLocaleString()}{' '}
                分
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Spelling Bee 3-Level Progress & Top Weak Origins */}
      <ParentSpellingRadar player={player} />

      {/* 14-Day Learning Trend SVG Chart + 5-Hall Progress */}
      <section
        data-testid="parent-14d-trend-section"
        className="qv-surface rounded-3xl p-5 sm:p-6 space-y-4 border-2 border-[#BFDBFE] bg-[#F8FBFF]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#2563EB]" />
            <h2 className="font-display text-lg font-extrabold text-[#1C1917]">
              📊 近 14 天學習趨勢曲線＆五大學習館完成進度
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#93C5FD] px-3 py-1 text-xs font-extrabold text-[#1D4ED8] tabular-nums">
            近 14 天共 {trend14d.totalRuns14d} 關 · 活躍 {trend14d.activeDays14d} 天
            {trend14d.avgAccuracy14d !== null ? ` · 平均正確率 ${trend14d.avgAccuracy14d}%` : ''}
          </span>
        </div>

        <ParentTrendSvg trend={trend14d} />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {trend14d.labCoverage.map((lab) => (
            <div
              key={lab.id}
              className="rounded-2xl border border-[#E5DFD3] p-3 space-y-2"
              style={{ backgroundColor: lab.bgHex }}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-extrabold text-[#1C1917]">
                  {lab.emoji} {lab.zhLabel}
                </span>
                <span
                  className="font-display text-xs font-extrabold tabular-nums"
                  style={{ color: lab.colorHex }}
                >
                  {lab.pct}%
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-white/80 overflow-hidden border border-[#E5DFD3]/70">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${lab.pct}%`, backgroundColor: lab.colorHex }}
                />
              </div>
              <div className="text-[11px] font-bold text-[#57534E] tabular-nums">
                已通關 {lab.completed} / {lab.total} 單元
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Logic & Spatial Lab Breakdown */}
      <section className="qv-surface rounded-3xl p-5 sm:p-6 space-y-4 border-2 border-[#DDD6FE] bg-[#FCFAFF]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-[#7C3AED]" />
            <h2 className="font-display text-lg font-extrabold text-[#1C1917]">
              🧠 邏輯與空間思維分項統計（Logic & Spatial Lab）
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F3FF] border border-[#C4B5FD] px-3 py-1 text-xs font-extrabold text-[#6D28D9] tabular-nums">
            已通關 {logicOverview.totalCleared} / {logicOverview.totalModules} 模組 · 累計{' '}
            {logicOverview.totalRuns} 回合
            {logicOverview.avgAccuracyPct !== null
              ? ` · 平均正確率 ${logicOverview.avgAccuracyPct}%`
              : ''}
          </span>
        </div>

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
              <div className="text-xs font-extrabold text-[#047857]">🧩 邏輯與運算思維（Logic & Coding）</div>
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
                item.cleared
                  ? 'border-[#10B981] bg-[#ECFDF5]'
                  : 'border-[#E5DFD3] bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-xs font-extrabold text-[#1C1917] truncate">
                  {item.meta.emoji} {item.meta.zhTitle}
                </span>
                {item.cleared ? (
                  <span className="rounded-full bg-[#059669] px-1.5 py-0.5 text-[10px] font-extrabold text-white shrink-0">
                    通關
                  </span>
                ) : (
                  <span className="rounded-full bg-[#F5F5F4] px-1.5 py-0.5 text-[10px] font-bold text-[#78716C] shrink-0">
                    未通關
                  </span>
                )}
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
      </section>

      {/* Weekly Review Launchers, Weak-Spot Radar, Custom Lists, Writing Log & PIN Security */}
      <ParentWeakSpotAndSecurityPanel
        player={player}
        hasSavedPin={hasSavedPin}
        unlockedViaMathReset={unlockedViaMathReset}
        onStartEnglishRun={onStartEnglishRun}
        onStartChineseRun={onStartChineseRun}
        onStartSpellingSet={onStartSpellingSet}
        onOpenCustomImporter={onOpenCustomImporter}
        onDeleteCustomSet={onDeleteCustomSet}
        onOpenCustomSpellingImporter={onOpenCustomSpellingImporter}
        onDeleteCustomSpellingSet={onDeleteCustomSpellingSet}
        onSetParentPin={onSetParentPin}
        onPinUpdated={() => setUnlockedViaMathReset(false)}
      />

      {/* iPad Voice, Portable Sync Code & Add-to-Home-Screen Guide */}
      <DeviceVoiceSyncPanel
        player={player}
        onImportState={onImportState}
        onRecordBackup={onRecordBackup}
        onChangeSpeechRateMode={onChangeSpeechRateMode}
        compact
      />

      {showCertificate && (
        <PrintableCertificateModal
          player={player}
          onClose={() => setShowCertificate(false)}
        />
      )}
    </div>
  );
};
