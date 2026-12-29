import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Crown,
  Play,
  Printer,
  Settings2,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  WEEKLY_EXAM_CROWN_STAR_DUST,
  WEEKLY_EXAM_CROWN_THRESHOLDS,
  WEEKLY_EXAM_PASS_STAR_DUST,
  WEEKLY_EXAM_PASS_THRESHOLDS,
  WEEKLY_EXAM_PASS_TOKENS,
  WEEKLY_EXAM_QUESTION_COUNTS,
  WEEKLY_EXAM_TIME_LIMITS,
  type CustomExamQuestion,
  type GeneratedExamPaper,
  type WeeklyExamConfig,
} from '../../../core/exam/examTypes';
import {
  countCrownExamWeeks,
  countPassedExamWeeks,
  getWeeklyExamRecord,
  resolveWeeklyExamConfig,
  weekSeedFromKey,
} from '../../../core/exam/weeklyExamLedger';
import { collectWeeklyExamScope } from '../../../core/exam/weeklyScopeCollector';
import { getIsoWeekKey } from '../../../core/playerHelpers';
import type { PlayerState } from '../../../core/types';
import { ExamAiImportModal } from '../../components/ExamAiImportModal';
import { PrintableExamModal } from '../../components/PrintableExamModal';

interface ParentWeeklyExamPanelProps {
  player: PlayerState;
  onUpdateConfig: (patch: Partial<WeeklyExamConfig>) => void;
  onImportCustomQuestions: (questions: CustomExamQuestion[]) => { addedCount: number };
  onDeleteCustomQuestion: (questionId: string) => void;
  onOpenExamForChild?: (initialMode?: 'lobby' | 'review' | 'official') => void;
}

export const ParentWeeklyExamPanel: React.FC<ParentWeeklyExamPanelProps> = ({
  player,
  onUpdateConfig,
  onImportCustomQuestions,
  onDeleteCustomQuestion,
  onOpenExamForChild,
}) => {
  const weekKey = getIsoWeekKey();
  const config = useMemo(() => resolveWeeklyExamConfig(player), [player]);
  const weekRecord = getWeeklyExamRecord(player, weekKey);
  const scope = useMemo(
    () => collectWeeklyExamScope(player, weekKey, config),
    [config, player, weekKey],
  );

  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [printPaper, setPrintPaper] = useState<GeneratedExamPaper | null>(null);
  const [generatingPrint, setGeneratingPrint] = useState(false);
  const [printError, setPrintError] = useState<string | null>(null);

  const totalPassedWeeks = countPassedExamWeeks(player);
  const totalCrownWeeks = countCrownExamWeeks(player);

  const recentWeeks = useMemo(() => {
    const map = player.weeklyExamHistory ?? {};
    return Object.values(map)
      .sort((a, b) => b.weekKey.localeCompare(a.weekKey))
      .slice(0, 8);
  }, [player.weeklyExamHistory]);

  const handleGeneratePrintable = (mode: 'official' | 'review') => {
    if (generatingPrint) return;
    setGeneratingPrint(true);
    setPrintError(null);
    void import('../../../core/exam/examGenerator')
      .then((mod) => {
        const paper =
          mode === 'review'
            ? mod.generatePreExamReviewPaper(player, { weekKey, maxQuestions: 10 })
            : mod.generateWeeklyOfficialExam(player, {
                weekKey,
                seed: weekRecord?.seed ?? weekSeedFromKey(weekKey),
                configOverride: config,
              });
        setPrintPaper(paper);
      })
      .catch(() => {
        setPrintError('目前無法載入考卷生成模組，請確認網路連線或重新整理後再試。');
      })
      .finally(() => {
        setGeneratingPrint(false);
      });
  };

  return (
    <div data-testid="parent-weekly-exam-panel" className="space-y-5">
      {printError && (
        <div
          role="alert"
          className="rounded-2xl border-2 border-[#FCA5A5] bg-[#FFF1F2] px-4 py-2.5 text-xs font-extrabold text-[#9F1239]"
        >
          ⚠️ {printError}
        </div>
      )}
      {/* Summary Header Card */}
      <section className="qv-surface rounded-3xl border-2 border-[#4A3426] bg-gradient-to-br from-[#FFFDF9] to-[#EEF2FF]/60 p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#4A3426]">
              📝 每週把關考卷中心 · {weekKey}
            </h2>
            <p className="text-xs font-semibold text-[#57534E] mt-0.5">
              自動依本週實學、常錯弱點、家長陪練複驗與 OneStudy+ 課綱產出全新不重複考卷；達標每週限領 1 次 +{WEEKLY_EXAM_PASS_TOKENS} 代幣與 +{WEEKLY_EXAM_PASS_STAR_DUST} 星塵（皇冠再 +{WEEKLY_EXAM_CROWN_STAR_DUST} 星塵）。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onOpenExamForChild && (
              <button
                type="button"
                data-testid="parent-launch-exam-btn"
                onClick={() => onOpenExamForChild('lobby')}
                className="qv-arcade-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border-2 border-[#4A3426] bg-[#4F46E5] px-3.5 py-1.5 text-xs font-extrabold text-white"
                style={{ borderBottomColor: '#312E81' }}
              >
                <Play className="h-3.5 w-3.5" />
                <span>開啟孩子考試大廳</span>
              </button>
            )}
            <button
              type="button"
              data-testid="parent-print-official-exam-btn"
              disabled={generatingPrint}
              onClick={() => handleGeneratePrintable('official')}
              className="qv-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border-2 border-[#4A3426] bg-white px-3.5 py-1.5 text-xs font-extrabold text-[#4A3426]"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>{generatingPrint ? '組卷中…' : '列印 A4 正式考卷＋解答'}</span>
            </button>
            <button
              type="button"
              disabled={generatingPrint}
              onClick={() => handleGeneratePrintable('review')}
              className="qv-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#FECDD3] bg-[#FFF1F2] px-3 py-1.5 text-xs font-extrabold text-[#BE123C]"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>列印考前常錯複習卷</span>
            </button>
          </div>
        </div>

        {/* KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="rounded-2xl border border-[#E5DFD3] bg-white p-3">
            <p className="text-[11px] font-bold text-[#78716C]">本週把關狀態</p>
            <p className="font-display text-base font-extrabold text-[#4A3426]">
              {weekRecord?.crownAt
                ? `👑 特優 ${weekRecord.bestScorePct}%`
                : weekRecord?.passedAt
                  ? `🏆 已過關 ${weekRecord.bestScorePct}%`
                  : weekRecord && weekRecord.attempts.length > 0
                    ? `📝 最高 ${weekRecord.bestScorePct}%`
                    : '⏳ 尚未施測'}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E5DFD3] bg-white p-3">
            <p className="text-[11px] font-bold text-[#78716C]">累計把關過關</p>
            <p className="font-display text-base font-extrabold text-[#047857] tabular-nums">
              {totalPassedWeeks} 週（👑 {totalCrownWeeks} 次）
            </p>
          </div>
          <div className="rounded-2xl border border-[#E5DFD3] bg-white p-3">
            <p className="text-[11px] font-bold text-[#78716C]">本週出題素材</p>
            <p className="font-display text-base font-extrabold text-[#1D4ED8] tabular-nums">
              實學 {scope.learnedQuestIds.length} · 錯題 {scope.weeklyMistakeEvents.length + scope.weeklyMissedMastery.length}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E5DFD3] bg-white p-3">
            <p className="text-[11px] font-bold text-[#78716C]">已匯入客製題庫</p>
            <p className="font-display text-base font-extrabold text-[#0F766E] tabular-nums">
              {(player.customExamQuestions ?? []).length} 題
            </p>
          </div>
        </div>
      </section>

      {/* OneStudy+ Blind-Spot Inspector & AI Importer */}
      <section className="qv-surface rounded-3xl border border-[#E5DFD3] bg-white p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-extrabold text-[#4A3426]">
              📺 OneStudy+ 本週出題覆蓋與盲區補題
            </h3>
            <p className="text-xs font-semibold text-[#57534E]">
              自動排除「先前已上過」與「略過」的課，只檢核本週實做、模糊或 +3 天抽考未熟單元。
            </p>
          </div>
          <button
            type="button"
            data-testid="parent-open-ai-import-btn"
            onClick={() => setAiModalOpen(true)}
            className="qv-arcade-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border-2 border-[#4A3426] bg-[#F59E0B] px-3.5 py-1.5 text-xs font-extrabold text-[#4A3426]"
            style={{ borderBottomColor: '#B45309' }}
          >
            <Upload className="h-3.5 w-3.5" />
            <span>AI Prompt / JSON 匯入補題</span>
          </button>
        </div>

        {scope.oneStudyLessons.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[#D6CEC2] bg-[#FAF8F4] px-4 py-3 text-xs font-bold text-[#6B5B4D]">
            本週目前沒有新回報的 OneStudy+ 單元（先前已上過之課程已自動排除不汙染考卷）。
          </p>
        ) : (
          <div className="space-y-2">
            {scope.oneStudyLessons.map((entry) => {
              const s = entry.summary;
              const isBlind = s.coverageTier === 'tier3-blind-spot';
              return (
                <div
                  key={`${s.courseId}-${s.lessonId}`}
                  className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-xs ${
                    isBlind
                      ? 'border-[#FCD34D] bg-[#FFFBEB]'
                      : 'border-[#A7F3D0] bg-[#ECFDF5]/60'
                  }`}
                >
                  <div className="space-y-0.5 min-w-0">
                    <p className="font-extrabold text-[#4A3426]">
                      {isBlind ? '⚠️' : '✅'} [{s.publisherLabelZh} {s.gradeLabelZh}
                      {s.subjectLabelZh}] {s.lessonTitle}
                    </p>
                    <p className="text-[11px] font-semibold text-[#57534E]">
                      {s.coverageTier === 'tier2-custom-json'
                        ? `已連結 ${s.customQuestionCount} 題家長／AI 匯入專屬考題`
                        : s.coverageTier === 'tier1-paired'
                          ? `已自動配對 QuestVault 單元（${s.pairedQuestTitle ?? '動態／保留考題庫'}）`
                          : s.coverageTier === 'tier2-flashcard'
                            ? `已由 ${s.flashcardCount} 張抽考卡自動轉換 4 選 1 選擇題`
                            : '無配對題庫與抽考卡：考卷將附「小老師口述評分題」，或點右上用 AI Prompt 一鍵補題'}
                    </p>
                  </div>
                  {isBlind && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] border border-[#F59E0B] px-2.5 py-0.5 text-[11px] font-extrabold text-[#92400E]">
                      <AlertTriangle className="h-3 w-3" />
                      <span>待補題／口述把關</span>
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Exam Rules Configurator */}
      <section className="qv-surface rounded-3xl border border-[#E5DFD3] bg-white p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Settings2 className="h-5 w-5 text-[#4F46E5]" />
          <h3 className="font-display text-base font-extrabold text-[#4A3426]">
            考卷規則與把關門檻設定
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          {/* Question Count */}
          <div className="space-y-1.5">
            <span className="font-extrabold text-[#4A3426]">每回正式考卷題數</span>
            <div className="flex flex-wrap gap-1.5">
              {WEEKLY_EXAM_QUESTION_COUNTS.map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => onUpdateConfig({ questionCount: cnt })}
                  className={`qv-btn rounded-xl border px-3 py-1.5 font-extrabold ${
                    config.questionCount === cnt
                      ? 'border-[#4A3426] bg-[#4F46E5] text-white'
                      : 'border-[#E5DFD3] bg-[#FAF6EE] text-[#57534E]'
                  }`}
                >
                  {cnt} 題
                </button>
              ))}
            </div>
          </div>

          {/* Time Limit */}
          <div className="space-y-1.5">
            <span className="font-extrabold text-[#4A3426]">考試倒數時間限制</span>
            <div className="flex flex-wrap gap-1.5">
              {WEEKLY_EXAM_TIME_LIMITS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => onUpdateConfig({ timeLimitMinutes: mins })}
                  className={`qv-btn rounded-xl border px-3 py-1.5 font-extrabold ${
                    config.timeLimitMinutes === mins
                      ? 'border-[#4A3426] bg-[#4F46E5] text-white'
                      : 'border-[#E5DFD3] bg-[#FAF6EE] text-[#57534E]'
                  }`}
                >
                  {mins} 分鐘
                </button>
              ))}
            </div>
          </div>

          {/* Pass Threshold */}
          <div className="space-y-1.5">
            <span className="font-extrabold text-[#4A3426]">達標過關門檻（領印章與獎勵）</span>
            <div className="flex flex-wrap gap-1.5">
              {WEEKLY_EXAM_PASS_THRESHOLDS.map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => onUpdateConfig({ passThresholdPct: pct })}
                  className={`qv-btn rounded-xl border px-3 py-1.5 font-extrabold ${
                    config.passThresholdPct === pct
                      ? 'border-[#4A3426] bg-[#10B981] text-white'
                      : 'border-[#E5DFD3] bg-[#FAF6EE] text-[#57534E]'
                  }`}
                >
                  {pct}%
                </button>
              ))}
            </div>
          </div>

          {/* Crown Threshold */}
          <div className="space-y-1.5">
            <span className="font-extrabold text-[#4A3426]">特優皇冠門檻（額外 +15 星塵）</span>
            <div className="flex flex-wrap gap-1.5">
              {WEEKLY_EXAM_CROWN_THRESHOLDS.map((pct) => (
                <button
                  key={pct}
                  type="button"
                  disabled={pct <= config.passThresholdPct}
                  onClick={() => onUpdateConfig({ crownThresholdPct: pct })}
                  className={`qv-btn rounded-xl border px-3 py-1.5 font-extrabold disabled:opacity-40 ${
                    config.crownThresholdPct === pct
                      ? 'border-[#4A3426] bg-[#F59E0B] text-[#4A3426]'
                      : 'border-[#E5DFD3] bg-[#FAF6EE] text-[#57534E]'
                  }`}
                >
                  👑 {pct}%
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Blind-Spot Injection Toggles */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-[#E5DFD3] text-xs">
          {[
            {
              key: 'includeOneStudy' as const,
              label: '納入 OneStudy+ 本週單元',
              active: config.includeOneStudy,
            },
            {
              key: 'includeSoloChecks' as const,
              label: '悄悄抽考「家長陪練待複驗」',
              active: config.includeSoloChecks,
            },
            {
              key: 'includeSpellingSelfKnown' as const,
              label: '抽查 Spelling「自己勾會」的字',
              active: config.includeSpellingSelfKnown,
            },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => onUpdateConfig({ [item.key]: !item.active })}
              className={`qv-btn flex items-center justify-between gap-2 rounded-2xl border px-3 py-2 font-extrabold ${
                item.active
                  ? 'border-[#34D399] bg-[#ECFDF5] text-[#047857]'
                  : 'border-[#E5DFD3] bg-[#FAF8F4] text-[#78716C]'
              }`}
            >
              <span>{item.label}</span>
              <span>{item.active ? '開' : '關'}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Historical Weekly Exam Records */}
      <section className="qv-surface rounded-3xl border border-[#E5DFD3] bg-white p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Award className="h-5 w-5 text-[#D97706]" />
          <h3 className="font-display text-base font-extrabold text-[#4A3426]">
            歷週把關成績紀錄
          </h3>
        </div>
        {recentWeeks.length === 0 ? (
          <p className="text-xs font-semibold text-[#6B5B4D]">
            尚無歷週考卷紀錄，完成第一次每週把關考卷後就會顯示在這裡並自動納入每週總覽報告！
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {recentWeeks.map((rec) => {
              const officialCount = rec.attempts.filter((a) => a.mode === 'official').length;
              const reviewCount = rec.attempts.filter((a) => a.mode === 'review').length;
              return (
                <div
                  key={rec.weekKey}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-[#E5DFD3] bg-[#FAF8F4] px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-extrabold text-[#4A3426]">{rec.weekKey}</p>
                    <p className="text-[11px] font-semibold text-[#6B5B4D]">
                      正式考 {officialCount} 次 · 考前複習 {reviewCount} 次
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-base font-extrabold text-[#4F46E5] tabular-nums">
                      {rec.bestScorePct}%
                    </p>
                    <span className="inline-flex items-center gap-1 text-[11px] font-extrabold">
                      {rec.crownAt ? (
                        <span className="text-[#B45309] inline-flex items-center gap-0.5">
                          <Crown className="h-3 w-3" /> 特優皇冠
                        </span>
                      ) : rec.passedAt ? (
                        <span className="text-[#047857] inline-flex items-center gap-0.5">
                          <CheckCircle2 className="h-3 w-3" /> 達標過關
                        </span>
                      ) : (
                        <span className="text-[#78716C] inline-flex items-center gap-0.5">
                          <Sparkles className="h-3 w-3" /> 練習中
                        </span>
                      )}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <ExamAiImportModal
        open={aiModalOpen}
        displayName={player.displayName}
        weekKey={weekKey}
        blindSpotLessons={scope.blindSpotLessons}
        existingCustomQuestions={player.customExamQuestions ?? []}
        defaultTier={player.activeTier}
        onImportQuestions={onImportCustomQuestions}
        onDeleteQuestion={onDeleteCustomQuestion}
        onClose={() => setAiModalOpen(false)}
      />

      {printPaper && (
        <PrintableExamModal
          paper={printPaper}
          displayName={player.displayName}
          initialShowZhuyin={Boolean(player.showZhuyin)}
          onClose={() => setPrintPaper(null)}
        />
      )}
    </div>
  );
};
