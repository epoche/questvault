import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Filter,
  Mic,
  Sparkles,
  Trash2,
  Trophy,
  Zap,
} from 'lucide-react';
import { getLocalDateKey } from '../../core/date';
import { getQuestRewardPolicy } from '../../core/economy';
import type { DifficultyTier, PlayerState } from '../../core/types';
import { BEE_LEVEL_META, type SpellingBeeLevel } from '../../subjects/english/spellingOrigins';
import {
  ENGLISH_SPELLING_SETS,
  getSpellingItemLookup,
  getSpellingSetsByBeeLevel,
  getSpellingSetsByTier,
} from '../../subjects/english/spellingSets';
import { customSpellingRecordToSet, type SpellingSet } from '../../subjects/english/spellingTypes';
import { QuestCard } from '../components/QuestCard';
import type { SpellingBeeMode } from './SpellingBeeView';

interface SpellingHubViewProps {
  player: PlayerState;
  activeTier: DifficultyTier;
  onStartSpellingSet: (set: SpellingSet, initialMode?: SpellingBeeMode) => void;
  onOpenStudyList: () => void;
  onStartSpellOff: () => void;
  onOpenCustomImporter: () => void;
  onDeleteCustomSet: (id: string) => void;
  onExit: () => void;
}

type HubFilter = 'grade' | SpellingBeeLevel | 'all';

/**
 * Dedicated lazy-loaded Spelling Bee Arena lobby (launched from the Home Hero quick-launch dock).
 * Unifies the 90-set / 450-word Scripps SLSL catalog, 450-word Study List handbook, 90-second
 * Spell-Off tiebreaker, and Parent Weekly School Spelling Lists under one focused hub.
 */
export const SpellingHubView: React.FC<SpellingHubViewProps> = ({
  player,
  activeTier,
  onStartSpellingSet,
  onOpenStudyList,
  onStartSpellOff,
  onOpenCustomImporter,
  onDeleteCustomSet,
  onExit,
}) => {
  const [hubFilter, setHubFilter] = useState<HubFilter>('grade');
  const [hideCompleted, setHideCompleted] = useState(false);

  const todayKey = getLocalDateKey();
  const completedIdSet = useMemo(
    () => new Set(player.completedSpellingIds ?? []),
    [player.completedSpellingIds],
  );

  const gradeSets = useMemo(() => getSpellingSetsByTier(activeTier), [activeTier]);
  const oneBeeSets = useMemo(() => getSpellingSetsByBeeLevel('one-bee'), []);
  const twoBeeSets = useMemo(() => getSpellingSetsByBeeLevel('two-bee'), []);
  const threeBeeSets = useMemo(() => getSpellingSetsByBeeLevel('three-bee'), []);
  const spellingLookup = useMemo(() => getSpellingItemLookup(), []);

  const stats = useMemo(() => {
    const countDone = (sets: readonly SpellingSet[]) =>
      sets.reduce((acc, s) => acc + (completedIdSet.has(s.id) ? 1 : 0), 0);
    const totalSets = ENGLISH_SPELLING_SETS.length;
    const totalWords = ENGLISH_SPELLING_SETS.reduce((acc, s) => acc + s.items.length, 0);
    const doneOne = countDone(oneBeeSets);
    const doneTwo = countDone(twoBeeSets);
    const doneThree = countDone(threeBeeSets);
    const doneSets = doneOne + doneTwo + doneThree;
    const doneWords = ENGLISH_SPELLING_SETS.reduce(
      (acc, s) => acc + (completedIdSet.has(s.id) ? s.items.length : 0),
      0,
    );
    return {
      totalSets,
      totalWords,
      doneSets,
      doneWords,
      doneOne,
      doneTwo,
      doneThree,
      pct: Math.round((doneSets / Math.max(1, totalSets)) * 100),
    };
  }, [completedIdSet, oneBeeSets, twoBeeSets, threeBeeSets]);

  const baseDisplayedSets = useMemo(() => {
    if (hubFilter === 'grade') return gradeSets;
    if (hubFilter === 'one-bee') return oneBeeSets;
    if (hubFilter === 'two-bee') return twoBeeSets;
    if (hubFilter === 'three-bee') return threeBeeSets;
    return ENGLISH_SPELLING_SETS;
  }, [hubFilter, gradeSets, oneBeeSets, twoBeeSets, threeBeeSets]);

  const displayedSets = useMemo(
    () =>
      hideCompleted
        ? baseDisplayedSets.filter((sp) => !completedIdSet.has(sp.id))
        : baseDisplayedSets,
    [baseDisplayedSets, hideCompleted, completedIdSet],
  );

  const customLists = player.customSpellingSets ?? [];

  return (
    <div data-testid="spelling-hub-view" className="space-y-5 pb-10">
      {/* Top Return Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onExit}
          className="qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border-2 border-[#E5DFD3] bg-white px-3.5 py-1.5 text-xs sm:text-sm font-extrabold text-[#57534E]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Home</span>
        </button>

        <div className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-1 text-xs font-extrabold text-[#B45309] tabular-nums">
          <Trophy className="h-3.5 w-3.5 text-[#D97706]" />
          <span>
            {stats.doneSets}/{stats.totalSets} Sets · {stats.doneWords}/{stats.totalWords} Words
          </span>
        </div>
      </div>

      {/* Hero Arena Card (Single semantic H1 + 3 Core Actions + 450-Word Progress) */}
      <section className="rounded-3xl border-3 border-[#1C1917] bg-gradient-to-br from-[#FFFBEB] via-white to-[#FEF3C7]/60 p-5 sm:p-6 shadow-[0_6px_0_#1C1917] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#F59E0B] bg-[#FEF3C7] px-3 py-0.5 text-[11px] font-extrabold text-[#92400E]">
              <Sparkles className="h-3.5 w-3.5 text-[#D97706]" />
              <span>SCRIPPS STUDY & STAGE ARENA · 美式拼字大賽專館</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1C1917]">
              🐝 Spelling Bee Arena
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-[#57534E]">
              {stats.totalSets} 組 / {stats.totalWords} 詞分級題庫 · 新關卡先背 <strong>5 詞預習卡</strong>，再進{' '}
              <strong>Practice</strong> 或 <strong>Stage Bee 發音官賽場</strong>（完成照常累計 English 進度與今日三科任務）！
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenStudyList}
              className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#EFF6FF] px-4 py-2 font-display text-xs sm:text-sm font-extrabold text-[#1D4ED8]"
            >
              <BookOpen className="h-4 w-4 text-[#2563EB]" />
              <span>Study List ({stats.totalWords})</span>
            </button>
            <button
              type="button"
              onClick={onStartSpellOff}
              className="qv-arcade-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#F59E0B] px-4 py-2 font-display text-xs sm:text-sm font-extrabold text-white"
              style={{ borderBottomColor: '#B45309' }}
            >
              <Zap className="h-4 w-4 fill-current" />
              <span>
                90s Spell-Off
                {(player.bestSpellOffScore ?? 0) > 0
                  ? ` · Best ${player.bestSpellOffScore}`
                  : ''}
              </span>
            </button>
            <button
              type="button"
              onClick={onOpenCustomImporter}
              className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-white px-4 py-2 font-display text-xs sm:text-sm font-extrabold text-[#1C1917]"
            >
              <ClipboardList className="h-4 w-4 text-[#2563EB]" />
              <span>Import Weekly List</span>
            </button>
          </div>
        </div>

        {/* 450-Word Progress Bar + 3-Bee Mini Breakdown */}
        <div className="rounded-2xl border border-[#FDE68A] bg-white/90 p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold">
            <span className="text-[#78350F]">
              450-Word Catalog Progress · 全館通關進度（{stats.pct}%）
            </span>
            <div className="flex flex-wrap items-center gap-1.5 tabular-nums">
              <span className="rounded-full bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 text-[11px] text-[#047857]">
                🐝 One Bee {stats.doneOne}/{oneBeeSets.length}
              </span>
              <span className="rounded-full bg-[#FFFBEB] border border-[#FDE68A] px-2 py-0.5 text-[11px] text-[#B45309]">
                🐝🐝 Two Bee {stats.doneTwo}/{twoBeeSets.length}
              </span>
              <span className="rounded-full bg-[#F5F3FF] border border-[#DDD6FE] px-2 py-0.5 text-[11px] text-[#6D28D9]">
                🐝🐝🐝 Three Bee {stats.doneThree}/{threeBeeSets.length}
              </span>
            </div>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full border border-[#FCD34D] bg-[#FEF3C7]/60">
            <div
              className="h-full rounded-full bg-[#F59E0B] transition-all duration-300"
              style={{ width: `${Math.max(stats.doneSets > 0 ? 3 : 0, stats.pct)}%` }}
            />
          </div>
        </div>
      </section>

      {/* Parent Imported Weekly Spelling Lists */}
      {customLists.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#57534E]">
            📋 My Weekly School Spelling Lists ({customLists.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {customLists.map((rec) => {
              const playableSet = customSpellingRecordToSet(rec, spellingLookup);
              const done = completedIdSet.has(rec.id);
              return (
                <div
                  key={rec.id}
                  className="rounded-3xl border-2 border-[#1C1917] bg-white p-4 shadow-[0_4px_0_#1C1917] flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-[#EFF6FF] border border-[#BFDBFE] px-2.5 py-0.5 text-[11px] font-extrabold text-[#1D4ED8]">
                        📋 Weekly List · {rec.words.length} words
                      </span>
                      {done && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 text-[10px] font-extrabold text-[#047857]">
                          <CheckCircle2 className="h-3 w-3" />
                          Spelled
                        </span>
                      )}
                    </div>
                    <h3 className="font-display text-base font-extrabold text-[#1C1917] truncate">
                      {rec.title}
                    </h3>
                    <p className="text-xs font-semibold text-[#57534E] truncate">
                      {rec.words.map((w) => w.word).join(', ')}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onStartSpellingSet(playableSet, 'practice')}
                      className="qv-btn flex-1 min-h-[38px] rounded-xl border-2 border-[#1C1917] bg-[#FEF3C7] px-2.5 py-1.5 text-xs font-extrabold text-[#92400E]"
                    >
                      {done ? '📝 Practice' : '📖 Study & Practice'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartSpellingSet(playableSet, 'stage')}
                      className="qv-btn flex-1 min-h-[38px] inline-flex items-center justify-center gap-1 rounded-xl border-2 border-[#1C1917] bg-[#1E1B4B] px-2.5 py-1.5 text-xs font-extrabold text-[#FDE047]"
                    >
                      <Mic className="h-3.5 w-3.5" />
                      <span>Stage Bee</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${rec.title}`}
                      onClick={() => onDeleteCustomSet(rec.id)}
                      className="qv-btn inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl border border-[#FECACA] bg-white text-[#DC2626]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Bee Level & Grade Filter Strip */}
      <section className="space-y-4">
        <div className="rounded-3xl border-2 border-[#E5DFD3] bg-white p-3.5 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              aria-pressed={hubFilter === 'grade'}
              onClick={() => setHubFilter('grade')}
              className={`qv-btn min-h-[36px] rounded-full border-2 px-3 py-1 text-xs font-extrabold ${
                hubFilter === 'grade'
                  ? 'border-[#1C1917] bg-[#1C1917] text-white'
                  : 'border-[#E5DFD3] bg-white text-[#57534E]'
              }`}
            >
              Grade {activeTier + 1} ({gradeSets.length})
            </button>
            <button
              type="button"
              aria-pressed={hubFilter === 'one-bee'}
              onClick={() => setHubFilter('one-bee')}
              className={`qv-btn min-h-[36px] rounded-full border-2 px-3 py-1 text-xs font-extrabold ${
                hubFilter === 'one-bee'
                  ? 'border-[#059669] bg-[#059669] text-white'
                  : 'border-[#A7F3D0] bg-white text-[#047857]'
              }`}
            >
              🐝 One Bee ({oneBeeSets.length})
            </button>
            <button
              type="button"
              aria-pressed={hubFilter === 'two-bee'}
              onClick={() => setHubFilter('two-bee')}
              className={`qv-btn min-h-[36px] rounded-full border-2 px-3 py-1 text-xs font-extrabold ${
                hubFilter === 'two-bee'
                  ? 'border-[#D97706] bg-[#D97706] text-white'
                  : 'border-[#FDE68A] bg-white text-[#B45309]'
              }`}
            >
              🐝🐝 Two Bee ({twoBeeSets.length})
            </button>
            <button
              type="button"
              aria-pressed={hubFilter === 'three-bee'}
              onClick={() => setHubFilter('three-bee')}
              className={`qv-btn min-h-[36px] rounded-full border-2 px-3 py-1 text-xs font-extrabold ${
                hubFilter === 'three-bee'
                  ? 'border-[#7C3AED] bg-[#7C3AED] text-white'
                  : 'border-[#DDD6FE] bg-white text-[#6D28D9]'
              }`}
            >
              🐝🐝🐝 Three Bee ({threeBeeSets.length})
            </button>
            <button
              type="button"
              aria-pressed={hubFilter === 'all'}
              onClick={() => setHubFilter('all')}
              className={`qv-btn min-h-[36px] rounded-full border-2 px-3 py-1 text-xs font-extrabold ${
                hubFilter === 'all'
                  ? 'border-[#2563EB] bg-[#2563EB] text-white'
                  : 'border-[#BFDBFE] bg-white text-[#1D4ED8]'
              }`}
            >
              All ({stats.totalSets})
            </button>
          </div>

          <button
            type="button"
            aria-pressed={hideCompleted}
            onClick={() => setHideCompleted((v) => !v)}
            className={`qv-btn inline-flex min-h-[34px] items-center gap-1.5 rounded-full border-2 px-3 py-1 text-xs font-extrabold ${
              hideCompleted
                ? 'border-[#059669] bg-[#ECFDF5] text-[#047857]'
                : 'border-[#E5DFD3] bg-[#FAF8F4] text-[#57534E]'
            }`}
          >
            <Filter className="h-3.5 w-3.5" />
            <span>{hideCompleted ? 'Showing To-Learn Only' : 'Hide Completed'}</span>
          </button>
        </div>

        {/* Built-in Graded Spelling Bee Sets */}
        {displayedSets.length === 0 ? (
          <div className="rounded-3xl border-2 border-[#A7F3D0] bg-[#ECFDF5] p-8 text-center space-y-3">
            <p className="font-display text-lg font-extrabold text-[#065F46]">
              🎉 這個分級的題組你已經全部通關囉！
            </p>
            <p className="text-xs sm:text-sm font-semibold text-[#047857]">
              可以點「Show Completed Sets」複習，或挑戰更高階的 Two Bee / Three Bee 冠軍題組！
            </p>
            <button
              type="button"
              onClick={() => setHideCompleted(false)}
              className="qv-btn inline-flex min-h-[40px] items-center rounded-2xl border-2 border-[#1C1917] bg-white px-4 py-1.5 text-xs font-extrabold text-[#1C1917]"
            >
              Show Completed Sets
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {displayedSets.map((sp) => {
              const done = completedIdSet.has(sp.id);
              const beeMeta = BEE_LEVEL_META[sp.beeLevel];
              const policy = getQuestRewardPolicy(player, {
                questSetId: sp.id,
                kind: 'static',
                subjectId: 'english',
                todayKey,
                completedIds: player.completedSpellingIds ?? [],
                words: sp.items.map((it) => it.word),
              });
              return (
                <QuestCard
                  key={sp.id}
                  emblemCollectibleId={sp.emblemCollectibleId}
                  bgHex={beeMeta.bgHex}
                  accentHex={beeMeta.accentHex}
                  tag={`${beeMeta.bees} ${beeMeta.label} · ${sp.badge}`}
                  done={done}
                  policy={policy}
                  doneDefaultLabel="Spelled"
                  rewardRange="+25–35"
                  title={sp.title}
                  subtitle={sp.subtitle}
                  onClick={() => onStartSpellingSet(sp, 'practice')}
                >
                  <p className="text-[11px] font-extrabold text-[#57534E]">
                    📖 5 Words · Study Warm-Up · Practice & Stage Bee
                  </p>
                </QuestCard>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
