import React, { useMemo } from 'react';
import { Play, Plus, Trash2 } from 'lucide-react';
import type { PlayerState } from '../../../core/types';
import { customChineseRecordToWordSet } from '../../../subjects/chinese/chineseCustomParser';
import type { ChineseWordSet } from '../../../subjects/chinese/types';
import { customRecordToWordSet } from '../../../subjects/english/customParser';
import { getSpellingItemLookup } from '../../../subjects/english/spellingSets';
import {
  customSpellingRecordToSet,
  type SpellingSet,
} from '../../../subjects/english/spellingTypes';
import type { WordSet } from '../../../subjects/english/types';

interface ParentCustomListsPanelProps {
  player: PlayerState;
  onStartEnglishRun: (wordSet: WordSet) => void;
  onStartChineseRun: (wordSet: ChineseWordSet) => void;
  onStartSpellingSet?: (set: SpellingSet, initialMode?: 'practice' | 'stage') => void;
  onOpenCustomImporter: (subjectId: 'english' | 'chinese') => void;
  onDeleteCustomSet: (id: string) => void;
  onOpenCustomSpellingImporter?: (initialKind?: 'weekly' | 'competition') => void;
  onDeleteCustomSpellingSet?: (id: string) => void;
}

export const ParentCustomListsPanel: React.FC<ParentCustomListsPanelProps> = ({
  player,
  onStartEnglishRun,
  onStartChineseRun,
  onStartSpellingSet,
  onOpenCustomImporter,
  onDeleteCustomSet,
  onOpenCustomSpellingImporter,
  onDeleteCustomSpellingSet,
}) => {
  const spellingLookup = useMemo(() => getSpellingItemLookup(), []);

  return (
    <section className="qv-surface rounded-3xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-lg font-extrabold text-[#1C1917]">
          📝 每週自訂生字表與拼字考單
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
            <>
              <button
                type="button"
                onClick={() => onOpenCustomSpellingImporter('weekly')}
                className="qv-btn inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[#D97706] bg-[#FFFBEB] px-3 py-1 text-xs font-extrabold text-[#B45309]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>🐝 拼字考單</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenCustomSpellingImporter('competition')}
                className="qv-btn inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[#7C3AED] bg-[#F5F3FF] px-3 py-1 text-xs font-extrabold text-[#5B21B6]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>🏆 比賽字表</span>
              </button>
            </>
          )}
        </div>
      </div>

      {player.customWordSets.length === 0 && (player.customSpellingSets ?? []).length === 0 ? (
        <p className="rounded-2xl bg-[#FAF7F2] border border-[#E5DFD3] p-4 text-xs font-semibold text-[#57534E]">
          尚未建立自訂生字表或每週拼字考單。點選右上方按鈕即可匯入學校每週英文、中文生字或 Spelling Bee 考單／官方比賽字表！
        </p>
      ) : (
        <div className="space-y-2.5">
          {(player.customSpellingSets ?? []).map((rec) => (
            <div
              key={rec.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-display text-sm font-extrabold text-[#1C1917] truncate">
                    {rec.kind === 'competition' ? '🏆' : '🐝'} {rec.title}
                  </span>
                  {rec.kind === 'competition' && (
                    <span className="rounded-full bg-[#EDE9FE] border border-[#C4B5FD] px-2 py-0.5 text-[10px] font-extrabold text-[#5B21B6]">
                      官方比賽字表
                    </span>
                  )}
                </div>
                <div className="text-[11px] font-semibold text-[#92400E] truncate">
                  {rec.kind === 'competition' ? '官方比賽名單' : 'Spelling Bee 考單'}（{rec.words.length} 詞） ·{' '}
                  {rec.words.slice(0, 12).map((w) => w.word).join(', ')}
                  {rec.words.length > 12 ? ` 等 ${rec.words.length} 詞` : ''}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {onStartSpellingSet && (
                  <button
                    type="button"
                    onClick={() =>
                      onStartSpellingSet(customSpellingRecordToSet(rec, spellingLookup), 'stage')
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
                  {rec.subjectId === 'chinese' ? '中文' : 'English'} ·{' '}
                  {rec.words.map((w) => w.word).join('、')}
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
  );
};
