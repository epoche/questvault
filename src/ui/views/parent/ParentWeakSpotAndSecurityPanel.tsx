import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Play,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  buildWeeklyReviewChineseSet,
  buildWeeklyReviewEnglishSet,
  getWeakSpotRadar,
} from '../../../core/analytics';
import type { PlayerState, SubjectId } from '../../../core/types';
import { customChineseRecordToWordSet } from '../../../subjects/chinese/chineseCustomParser';
import type { ChineseWordSet } from '../../../subjects/chinese/types';
import { customRecordToWordSet } from '../../../subjects/english/customParser';
import { getSpellingItemLookup } from '../../../subjects/english/spellingSets';
import {
  customSpellingRecordToSet,
  type SpellingSet,
} from '../../../subjects/english/spellingTypes';
import type { WordSet } from '../../../subjects/english/types';

interface ParentWeakSpotAndSecurityPanelProps {
  player: PlayerState;
  hasSavedPin: boolean;
  unlockedViaMathReset: boolean;
  onStartEnglishRun: (wordSet: WordSet) => void;
  onStartChineseRun: (wordSet: ChineseWordSet) => void;
  onStartSpellingSet?: (set: SpellingSet, initialMode?: 'practice' | 'stage') => void;
  onOpenCustomImporter: (subjectId: 'english' | 'chinese') => void;
  onDeleteCustomSet: (id: string) => void;
  onOpenCustomSpellingImporter?: () => void;
  onDeleteCustomSpellingSet?: (id: string) => void;
  onSetParentPin: (pin: string | undefined) => void;
  onPinUpdated: () => void;
}

export const ParentWeakSpotAndSecurityPanel: React.FC<ParentWeakSpotAndSecurityPanelProps> = ({
  player,
  hasSavedPin,
  unlockedViaMathReset,
  onStartEnglishRun,
  onStartChineseRun,
  onStartSpellingSet,
  onOpenCustomImporter,
  onDeleteCustomSet,
  onOpenCustomSpellingImporter,
  onDeleteCustomSpellingSet,
  onSetParentPin,
  onPinUpdated,
}) => {
  const spellingLookup = useMemo(() => getSpellingItemLookup(), []);
  const [radarSubject, setRadarSubject] = useState<'all' | SubjectId>('all');
  const [newPinInput, setNewPinInput] = useState('');
  const [pinStatusMsg, setPinStatusMsg] = useState<string | null>(null);

  const enWeeklySet = useMemo(() => buildWeeklyReviewEnglishSet(player), [player]);
  const zhWeeklySet = useMemo(() => buildWeeklyReviewChineseSet(player), [player]);
  const weakSpots = useMemo(
    () =>
      getWeakSpotRadar(
        player.wordMastery,
        radarSubject === 'all' ? undefined : radarSubject,
        10,
      ),
    [player.wordMastery, radarSubject],
  );

  const handleSaveNewPin = () => {
    if (!/^\d{4}$/.test(newPinInput)) {
      setPinStatusMsg('請輸入 4 位數字（例如 0824）！');
      return;
    }
    onSetParentPin(newPinInput);
    setNewPinInput('');
    onPinUpdated();
    setPinStatusMsg('✅ 已儲存 4 位數家長 PIN 碼！下次可直接快速輸入解鎖。');
  };

  const handleClearPin = () => {
    onSetParentPin(undefined);
    setNewPinInput('');
    onPinUpdated();
    setPinStatusMsg('已清除 PIN 碼，將恢復使用預設國中數學題解鎖。');
  };

  return (
    <>
      {/* One-Click Weekly Review Launchers */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="qv-surface rounded-3xl p-5 flex items-center justify-between gap-4 border-2 border-[#BFDBFE]">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-extrabold text-[#1D4ED8]">
              <Sparkles className="h-3 w-3" /> 1.5× Weekly Review
            </span>
            <h3 className="font-display text-lg font-extrabold text-[#1C1917]">
              英文每週錯題複習考
            </h3>
            <p className="text-xs font-semibold text-[#57534E]">
              精選詞：{enWeeklySet.words.map((w) => w.word).join(', ')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onStartEnglishRun(enWeeklySet)}
            className="qv-arcade-btn inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#2563EB] px-4 py-2 font-display text-sm font-extrabold text-white"
            style={{ borderBottomColor: '#1E3A8A' }}
          >
            <Play className="h-4 w-4 fill-current" />
            <span>立即開考</span>
          </button>
        </div>

        <div className="qv-surface rounded-3xl p-5 flex items-center justify-between gap-4 border-2 border-[#FBCFE8]">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FDF2F8] px-2.5 py-0.5 text-[11px] font-extrabold text-[#BE185D]">
              <Sparkles className="h-3 w-3" /> 1.5× 每週特訓
            </span>
            <h3 className="font-display text-lg font-extrabold text-[#1C1917]">
              中文每週錯題複習考
            </h3>
            <p className="text-xs font-semibold text-[#57534E]">
              精選詞：{zhWeeklySet.words.map((w) => w.word).join('、')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onStartChineseRun(zhWeeklySet)}
            className="qv-arcade-btn inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#DB2777] px-4 py-2 font-display text-sm font-extrabold text-white"
            style={{ borderBottomColor: '#9D174D' }}
          >
            <Play className="h-4 w-4 fill-current" />
            <span>立即開考</span>
          </button>
        </div>
      </section>

      {/* Weak-Spot Radar */}
      <section className="qv-surface rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="inline-flex items-center gap-2 font-display text-lg font-extrabold text-[#1C1917]">
            <AlertTriangle className="h-5 w-5 text-[#EA580C]" />
            <span>弱點雷達（最常錯 Top 10）</span>
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'english', 'chinese', 'math'] as const).map((sid) => {
              const label =
                sid === 'all' ? '全部' : sid === 'english' ? 'English' : sid === 'chinese' ? '中文' : 'Math';
              const active = radarSubject === sid;
              return (
                <button
                  key={sid}
                  type="button"
                  onClick={() => setRadarSubject(sid)}
                  className={`qv-btn min-h-[34px] rounded-xl border px-3 py-1 text-xs font-extrabold ${
                    active
                      ? 'border-[#1C1917] bg-[#1C1917] text-white'
                      : 'border-[#E5DFD3] bg-white text-[#57534E]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {weakSpots.length === 0 ? (
          <div className="rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] p-4 text-sm font-bold text-[#047857]">
            目前沒有高頻錯題！小朋友表現非常穩定，可以直接點選上方「每週錯題複習考」做定期鞏固。
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {weakSpots.map((item) => (
              <div
                key={`${item.subjectId}-${item.word}`}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#E5DFD3] bg-[#FAF7F2] px-4 py-2.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-base font-extrabold text-[#1C1917] truncate">
                      {item.word}
                    </span>
                    <span className="rounded-full bg-white border border-[#E5DFD3] px-2 py-0.5 text-[10px] font-extrabold text-[#57534E]">
                      {item.subjectId === 'chinese' ? '中文' : item.subjectId === 'math' ? 'Math' : 'EN'} · G{item.tier + 1}
                    </span>
                  </div>
                  <div className="text-[11px] font-semibold text-[#57534E] tabular-nums">
                    練習 {item.seen} 次 · 首次正確率 {item.accuracyPct}% · 熟練度 Lv.{item.srsLevel}
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-[#FEF2F2] border border-[#FECACA] px-2.5 py-1 text-xs font-extrabold text-[#DC2626] tabular-nums">
                  錯 {item.missed} 次
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Custom Weekly Word Lists Manager + Writing Showcase */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="qv-surface rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-extrabold text-[#1C1917]">
              每週自訂生字表
            </h2>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => onOpenCustomImporter('english')}
                className="qv-btn inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[#2563EB] bg-[#EFF6FF] px-3 py-1 text-xs font-extrabold text-[#1D4ED8]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>英文表</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenCustomImporter('chinese')}
                className="qv-btn inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[#DB2777] bg-[#FDF2F8] px-3 py-1 text-xs font-extrabold text-[#BE185D]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>中文表</span>
              </button>
              {onOpenCustomSpellingImporter && (
                <button
                  type="button"
                  onClick={onOpenCustomSpellingImporter}
                  className="qv-btn inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[#D97706] bg-[#FFFBEB] px-3 py-1 text-xs font-extrabold text-[#B45309]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>🐝 拼字考單</span>
                </button>
              )}
            </div>
          </div>

          {player.customWordSets.length === 0 && (player.customSpellingSets ?? []).length === 0 ? (
            <p className="rounded-2xl bg-[#FAF7F2] border border-[#E5DFD3] p-4 text-xs font-semibold text-[#57534E]">
              尚未建立自訂生字表或每週拼字考單。點選右上方按鈕即可匯入學校每週英文、中文生字或 Spelling Bee 考單！
            </p>
          ) : (
            <div className="space-y-2.5">
              {(player.customSpellingSets ?? []).map((rec) => (
                <div
                  key={rec.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="font-display text-sm font-extrabold text-[#1C1917] truncate">
                      🐝 {rec.title}
                    </div>
                    <div className="text-[11px] font-semibold text-[#92400E] truncate">
                      Spelling Bee 考單（{rec.words.length} 詞） · {rec.words.map((w) => w.word).join(', ')}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {onStartSpellingSet && (
                      <button
                        type="button"
                        onClick={() =>
                          onStartSpellingSet(
                            customSpellingRecordToSet(rec, spellingLookup),
                            'stage',
                          )
                        }
                        className="qv-btn inline-flex min-h-[34px] items-center gap-1 rounded-xl bg-[#D97706] px-3 py-1 text-xs font-extrabold text-white"
                      >
                        <Play className="h-3 w-3 fill-current" />
                        <span>開練</span>
                      </button>
                    )}
                    {onDeleteCustomSpellingSet && (
                      <button
                        type="button"
                        aria-label={`刪除 ${rec.title}`}
                        onClick={() => onDeleteCustomSpellingSet(rec.id)}
                        className="qv-btn inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#FECACA] bg-white text-[#DC2626]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {player.customWordSets.map((rec) => (
                <div
                  key={rec.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#E5DFD3] bg-[#FAF7F2] px-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="font-display text-sm font-extrabold text-[#1C1917] truncate">
                      {rec.title}
                    </div>
                    <div className="text-[11px] font-semibold text-[#57534E] truncate">
                      {rec.subjectId === 'chinese' ? '中文' : 'English'} · {rec.words.map((w) => w.word).join('、')}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        if (rec.subjectId === 'chinese') {
                          onStartChineseRun(customChineseRecordToWordSet(rec));
                        } else {
                          onStartEnglishRun(customRecordToWordSet(rec));
                        }
                      }}
                      className="qv-btn inline-flex min-h-[34px] items-center gap-1 rounded-xl bg-[#2563EB] px-3 py-1 text-xs font-extrabold text-white"
                    >
                      <Play className="h-3 w-3 fill-current" />
                      <span>開玩</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`刪除 ${rec.title}`}
                      onClick={() => onDeleteCustomSet(rec.id)}
                      className="qv-btn inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#FECACA] bg-white text-[#DC2626]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="qv-surface rounded-3xl p-5 sm:p-6 space-y-4">
          <h2 className="inline-flex items-center gap-2 font-display text-lg font-extrabold text-[#1C1917]">
            <BookOpen className="h-5 w-5 text-[#2563EB]" />
            <span>近期造句作品集（最新 8 篇）</span>
          </h2>

          {player.writingLog.length === 0 ? (
            <p className="rounded-2xl bg-[#FAF7F2] border border-[#E5DFD3] p-4 text-xs font-semibold text-[#57534E]">
              小朋友完成英文或中文 Stage 3 造句寶箱後，句子會自動收錄在這裡讓家長檢閱！
            </p>
          ) : (
            <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
              {player.writingLog.slice(0, 8).map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-2xl border border-[#E5DFD3] bg-[#FAF7F2] px-4 py-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold text-[#57534E]">
                    <span>
                      {entry.subjectId === 'chinese' ? '中文' : 'English'} · {entry.questSetTitle}
                    </span>
                    <span className="tabular-nums">{entry.createdAt.slice(0, 10)}</span>
                  </div>
                  <p className="text-sm font-bold text-[#1C1917] leading-relaxed">
                    {entry.sentence}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Parent Gate Security & 4-Digit Quick PIN Settings */}
      <section
        className={`qv-surface rounded-3xl p-5 sm:p-6 space-y-4 ${
          unlockedViaMathReset ? 'border-2 border-[#2563EB] bg-[#F0F9FF]' : ''
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#0F766E]" />
            <h2 className="font-display text-lg font-extrabold text-[#1C1917]">
              家長鎖定設定（4 位數快速 PIN 碼）
            </h2>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-extrabold ${
              hasSavedPin
                ? 'bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857]'
                : 'bg-[#FEF3C7] border border-[#FDE68A] text-[#92400E]'
            }`}
          >
            {hasSavedPin ? '已啟用 4 位數 PIN 快速登入' : '目前使用預設國中數學題'}
          </span>
        </div>

        <p className="text-xs sm:text-sm font-semibold text-[#57534E]">
          {unlockedViaMathReset
            ? '您剛才透過國中數學題解鎖！現在可以直接設定新的 4 位數 PIN 碼，或清除舊 PIN 碼改回數學題驗證。'
            : '設定 4 位數專屬 PIN 碼後，下次點開家長檢視室可直接快速輸入解鎖；PIN 碼僅以單向雜湊存於本機瀏覽器，且不會寫入匯出的備份檔。'}
        </p>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="password"
            inputMode="numeric"
            maxLength={4}
            value={newPinInput}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
              setNewPinInput(digits);
              setPinStatusMsg(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSaveNewPin();
            }}
            placeholder={hasSavedPin ? '輸入新 4 位數 PIN' : '輸入 4 位數 PIN'}
            aria-label="設定新 4 位數家長 PIN 碼"
            className="w-44 rounded-xl border-2 border-[#1C1917] bg-white px-3.5 py-2 text-center font-display text-base font-extrabold tracking-[0.25em] text-[#1C1917] tabular-nums focus:outline-none"
          />
          <button
            type="button"
            disabled={newPinInput.length < 4}
            onClick={handleSaveNewPin}
            className={`qv-btn min-h-[42px] rounded-xl border-2 px-4 py-2 text-xs sm:text-sm font-extrabold ${
              newPinInput.length === 4
                ? 'border-[#1C1917] bg-[#0F766E] text-white'
                : 'border-[#DDD5C7] bg-[#EFECE4] text-[#9A948A] cursor-not-allowed'
            }`}
          >
            {hasSavedPin ? '更新 PIN 碼' : '儲存 PIN 碼'}
          </button>
          {hasSavedPin && (
            <button
              type="button"
              onClick={handleClearPin}
              className="qv-btn min-h-[42px] rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2 text-xs font-extrabold text-[#DC2626]"
            >
              清除 PIN 碼（改回數學題）
            </button>
          )}
        </div>

        {pinStatusMsg && (
          <p className="text-xs font-extrabold text-[#047857]">{pinStatusMsg}</p>
        )}
      </section>
    </>
  );
};
