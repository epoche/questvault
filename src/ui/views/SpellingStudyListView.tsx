import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Dices,
  Eye,
  EyeOff,
  Mic,
  Play,
  Printer,
  RotateCcw,
  Search,
  Sparkles,
  Square,
  Target,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import { audioService } from '../../core/audio';
import type {
  CustomSpellingSetRecord,
  SpellingVerifiedRecord,
  SpellingWordFlag,
  WordMasteryRecord,
} from '../../core/types';
import {
  getSpellingWordGraduationStreak,
  getSpellingWordMasteryStatus,
  REVIEW_GRADUATION_STREAK,
  type SpellingWordMasteryStatus,
} from '../../subjects/english/spellingDiagnosticEngine';
import {
  ALL_SPELLING_ORIGIN_IDS,
  BEE_LEVEL_META,
  PART_OF_SPEECH_LABELS,
  SPELLING_ORIGIN_GUIDES,
  type SpellingBeeLevel,
} from '../../subjects/english/spellingOrigins';
import {
  ENGLISH_SPELLING_SETS,
  getSpellingItemLookup,
} from '../../subjects/english/spellingSets';
import {
  buildStudyListEntries,
  customSpellingRecordToSet,
  maskSpoilerWords,
  splitSyllablesWithStress,
  splitWordTrickyHighlight,
  type SpellingSet,
  type StudyListEntry,
  type StudyListLevelFilter,
  type StudyListOriginFilter,
} from '../../subjects/english/spellingTypes';
import { getSpellingZhMeaning } from '../../subjects/english/spellingZhMeanings';
import type { SpellingBeeMode } from './SpellingBeeView';

interface SpellingStudyListViewProps {
  completedSpellingIds: readonly string[];
  wordMastery: Record<string, WordMasteryRecord>;
  customSpellingSets: readonly CustomSpellingSetRecord[];
  spellingWordFlags?: Record<string, SpellingWordFlag>;
  spellingVerifiedWords?: Record<string, SpellingVerifiedRecord>;
  onSetWordFlag?: (word: string, flag: SpellingWordFlag | null) => void;
  onStartFocusReview?: (levelFilter: 'all' | SpellingBeeLevel) => void;
  onStartSpotCheck?: (levelFilter: 'all' | SpellingBeeLevel) => void;
  onPracticeSet: (set: SpellingSet, mode: SpellingBeeMode, startWithStudy?: boolean) => void;
  onExit: () => void;
}

type StudyMasteryFilter = 'all' | SpellingWordMasteryStatus;

interface EnrichedStudyEntry extends StudyListEntry {
  masteryStatus: SpellingWordMasteryStatus;
  graduationStreak: number;
  zhMeaning?: string;
}

const PAGE_SIZE = 30;

/**
 * Full 450-word Scripps-style Spelling Bee Study List handbook (lazy-loaded).
 * Supports multi-axis filtering (One/Two/Three Bee + Weekly Lists, 10 World Origins, 4-State
 * Mastery Status, bilingual EN/ZH search), Taiwan Traditional Chinese meanings + zh-TW TTS,
 * one-tap familiarity flagging, Quick Triage flashcard mode, Cover & Peek self-test,
 * sequential Auto-Read Page playback, targeted weak-word/spot-check launch, and clean print sheets.
 */
export const SpellingStudyListView: React.FC<SpellingStudyListViewProps> = ({
  completedSpellingIds,
  wordMastery,
  customSpellingSets,
  spellingWordFlags,
  spellingVerifiedWords,
  onSetWordFlag,
  onStartFocusReview,
  onStartSpotCheck,
  onPracticeSet,
  onExit,
}) => {
  const [levelFilter, setLevelFilter] = useState<StudyListLevelFilter>('all');
  const [originFilter, setOriginFilter] = useState<StudyListOriginFilter>('all');
  const [masteryFilter, setMasteryFilter] = useState<StudyMasteryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);

  const [coverWords, setCoverWords] = useState(false);
  const [peekedKeys, setPeekedKeys] = useState<Record<string, boolean>>({});
  const [readingEntryKey, setReadingEntryKey] = useState<string | null>(null);
  const [printNote, setPrintNote] = useState<string | null>(null);

  // Quick Triage Flashcard Mode state
  const [triageOpen, setTriageOpen] = useState(false);
  const [triageQueue, setTriageQueue] = useState<EnrichedStudyEntry[]>([]);
  const [triageIdx, setTriageIdx] = useState(0);
  const [triageTallies, setTriageTallies] = useState({ needReview: 0, selfKnown: 0, skipped: 0 });

  const readSeqRef = useRef(0);
  const readTimerRef = useRef<number | null>(null);
  const triageActionLockRef = useRef(false);

  const spellingLookup = useMemo(() => getSpellingItemLookup(), []);

  const customPlayableSets = useMemo(
    () => customSpellingSets.map((rec) => customSpellingRecordToSet(rec, spellingLookup)),
    [customSpellingSets, spellingLookup],
  );

  const masterySlice = useMemo(
    () => ({ spellingWordFlags, spellingVerifiedWords }),
    [spellingWordFlags, spellingVerifiedWords],
  );

  const allEntries = useMemo<EnrichedStudyEntry[]>(() => {
    const base = buildStudyListEntries(
      ENGLISH_SPELLING_SETS,
      customPlayableSets,
      completedSpellingIds,
      wordMastery,
      spellingVerifiedWords,
    );
    return base.map((entry) => ({
      ...entry,
      masteryStatus: getSpellingWordMasteryStatus(entry.item.word, masterySlice),
      graduationStreak: getSpellingWordGraduationStreak(entry.item.word, masterySlice),
      zhMeaning: entry.item.zhMeaning || getSpellingZhMeaning(entry.item.word),
    }));
  }, [customPlayableSets, completedSpellingIds, wordMastery, spellingVerifiedWords, masterySlice]);

  const activeBeeLevelScope: 'all' | SpellingBeeLevel =
    levelFilter === 'one-bee' || levelFilter === 'two-bee' || levelFilter === 'three-bee'
      ? levelFilter
      : 'all';

  const counts = useMemo(() => {
    let one = 0;
    let two = 0;
    let three = 0;
    let custom = 0;
    let verified = 0;
    let needReview = 0;
    let selfKnown = 0;
    let unseen = 0;

    // Scoped counts (include parent-imported custom lists when viewing All or Custom!)
    let scopedNeedReview = 0;
    let scopedSelfKnown = 0;
    const seenScopedReviewKeys = new Set<string>();
    const seenScopedSelfKeys = new Set<string>();

    for (const entry of allEntries) {
      if (entry.isCustom) custom += 1;
      else if (entry.set.beeLevel === 'one-bee') one += 1;
      else if (entry.set.beeLevel === 'two-bee') two += 1;
      else if (entry.set.beeLevel === 'three-bee') three += 1;

      if (entry.masteryStatus === 'verified') verified += 1;
      else if (entry.masteryStatus === 'need-review') needReview += 1;
      else if (entry.masteryStatus === 'self-known') selfKnown += 1;
      else unseen += 1;

      const inDrillScope =
        levelFilter === 'custom'
          ? entry.isCustom
          : activeBeeLevelScope === 'all'
            ? true
            : !entry.isCustom && entry.set.beeLevel === activeBeeLevelScope;
      if (inDrillScope) {
        const wKey = entry.item.word.trim().toLowerCase();
        if (entry.masteryStatus === 'need-review' && !seenScopedReviewKeys.has(wKey)) {
          seenScopedReviewKeys.add(wKey);
          scopedNeedReview += 1;
        } else if (
          !entry.isCustom &&
          entry.masteryStatus === 'self-known' &&
          !seenScopedSelfKeys.has(wKey)
        ) {
          seenScopedSelfKeys.add(wKey);
          scopedSelfKnown += 1;
        }
      }
    }

    return {
      total: allEntries.length,
      builtinTotal: one + two + three,
      one,
      two,
      three,
      custom,
      verified,
      needReview,
      selfKnown,
      unseen,
      scopedNeedReview,
      scopedSelfKnown,
    };
  }, [allEntries, activeBeeLevelScope, levelFilter]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allEntries.filter((entry) => {
      if (levelFilter === 'custom') {
        if (!entry.isCustom) return false;
      } else if (levelFilter !== 'all') {
        if (entry.isCustom || entry.set.beeLevel !== levelFilter) return false;
      }

      if (originFilter !== 'all') {
        if (entry.item.isUnenrichedCustom || entry.item.languageOfOrigin !== originFilter) {
          return false;
        }
      }

      if (masteryFilter !== 'all' && entry.masteryStatus !== masteryFilter) {
        return false;
      }

      if (q) {
        const originSearch = entry.item.isUnenrichedCustom
          ? ''
          : `${entry.item.languageOfOrigin.replace(/-/g, ' ')} ${SPELLING_ORIGIN_GUIDES[entry.item.languageOfOrigin].label} ${SPELLING_ORIGIN_GUIDES[entry.item.languageOfOrigin].zhLabel}`;
        const haystack =
          `${entry.item.word} ${entry.item.syllables} ${entry.item.definition} ${entry.item.contextSentence} ${entry.zhMeaning ?? ''} ${entry.item.ruleTag} ${entry.set.title} ${originSearch}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [allEntries, levelFilter, originFilter, masteryFilter, searchQuery]);

  const renderStressedSyllables = (word: string, syllables: string) => {
    const { parts, stressIndex } = splitSyllablesWithStress(word, syllables);
    return (
      <span
        data-testid="syllable-stress-guide"
        title="粗體底線＋ˈ 表示主重音音節"
        className="inline-flex flex-wrap items-center justify-center gap-0.5"
      >
        {parts.map((part, pIdx) => {
          const isStressed = parts.length > 1 && pIdx === stressIndex;
          return (
            <React.Fragment key={`${part}-${pIdx}`}>
              {pIdx > 0 && <span className="text-[#A8A29E]">·</span>}
              {isStressed ? (
                <span
                  data-stressed-syllable="true"
                  className="rounded bg-[#EDE9FE] px-1 font-black text-[#5B21B6] underline decoration-[#8B5CF6] decoration-2 underline-offset-2"
                >
                  ˈ{part}
                </span>
              ) : (
                <span>{part}</span>
              )}
            </React.Fragment>
          );
        })}
      </span>
    );
  };

  const triageCandidates = useMemo(() => {
    const byWord = new Map<string, EnrichedStudyEntry>();
    for (const entry of filteredEntries) {
      const key = entry.item.word.trim().toLowerCase();
      const existing = byWord.get(key);
      if (!existing || (existing.isCustom && !entry.isCustom)) {
        byWord.set(key, entry);
      }
    }
    return Array.from(byWord.values());
  }, [filteredEntries]);

  const totalPages = Math.max(1, Math.ceil(filteredEntries.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const pageEntries = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredEntries.slice(start, start + PAGE_SIZE);
  }, [filteredEntries, safePage]);

  const stopAutoRead = useCallback(() => {
    readSeqRef.current += 1;
    if (readTimerRef.current !== null) {
      window.clearTimeout(readTimerRef.current);
      readTimerRef.current = null;
    }
    setReadingEntryKey(null);
    audioService.stopSpeech();
  }, []);

  // Scope print CSS while Study List is mounted & guarantee clean speech teardown on unmount
  useEffect(() => {
    try {
      document.body.classList.add('qv-printing-study-list');
    } catch {
      // Ignore in restricted environments
    }
    return () => {
      stopAutoRead();
      try {
        document.body.classList.remove('qv-printing-study-list');
      } catch {
        // Ignore in restricted environments
      }
    };
  }, [stopAutoRead]);

  // Stop auto-read & reset page whenever filters change
  useEffect(() => {
    stopAutoRead();
    setPage(1);
    setPeekedKeys({});
  }, [levelFilter, originFilter, masteryFilter, searchQuery, stopAutoRead]);

  // Release Quick Triage re-entrancy lock ONLY after React commits the updated triageIdx/triageOpen state
  useEffect(() => {
    triageActionLockRef.current = false;
  }, [triageIdx, triageOpen]);

  const handleToggleAutoReadPage = () => {
    if (readingEntryKey !== null) {
      stopAutoRead();
      return;
    }
    if (pageEntries.length === 0) return;

    const seq = readSeqRef.current + 1;
    readSeqRef.current = seq;

    const readAt = (idx: number) => {
      if (readSeqRef.current !== seq) return;
      if (idx >= pageEntries.length) {
        setReadingEntryKey(null);
        return;
      }
      const entry = pageEntries[idx];
      setReadingEntryKey(entry.entryKey);
      audioService.speak(entry.item.word, 'en-US', 0.88, {
        onEnd: () => {
          if (readSeqRef.current !== seq) return;
          readTimerRef.current = window.setTimeout(() => {
            readTimerRef.current = null;
            readAt(idx + 1);
          }, 680);
        },
        onError: () => {
          if (readSeqRef.current === seq) {
            setReadingEntryKey(null);
          }
        },
        onCancel: () => {
          if (readSeqRef.current === seq) {
            setReadingEntryKey(null);
          }
        },
      });
    };

    readAt(0);
  };

  const handleOpenQuickTriage = () => {
    stopAutoRead();
    if (triageCandidates.length === 0) return;
    const unseenFirst = triageCandidates.filter((e) => e.masteryStatus === 'unseen');
    const rest = triageCandidates.filter((e) => e.masteryStatus !== 'unseen');
    const queue = masteryFilter === 'all' ? [...unseenFirst, ...rest] : [...triageCandidates];
    setTriageQueue(queue);
    setTriageIdx(0);
    setTriageTallies({ needReview: 0, selfKnown: 0, skipped: 0 });
    triageActionLockRef.current = false;
    setTriageOpen(true);
  };

  const handleCloseQuickTriage = () => {
    stopAutoRead();
    triageActionLockRef.current = false;
    setTriageOpen(false);
  };

  const handleTriageDecision = (decision: 'need-review' | 'self-known' | 'skip') => {
    if (triageActionLockRef.current) return;
    const current = triageQueue[triageIdx];
    if (!current) return;
    triageActionLockRef.current = true;
    audioService.stopSpeech();

    if (decision === 'need-review') {
      onSetWordFlag?.(current.item.word, 'need-review');
      audioService.playNudge();
      setTriageTallies((prev) => ({ ...prev, needReview: prev.needReview + 1 }));
    } else if (decision === 'self-known') {
      onSetWordFlag?.(current.item.word, 'self-known');
      audioService.playCorrect(1);
      setTriageTallies((prev) => ({ ...prev, selfKnown: prev.selfKnown + 1 }));
    } else {
      audioService.playToken();
      setTriageTallies((prev) => ({ ...prev, skipped: prev.skipped + 1 }));
    }

    setTriageIdx((prev) => prev + 1);
  };

  const handlePrint = () => {
    stopAutoRead();
    setPrintNote(null);
    try {
      window.print();
    } catch {
      setPrintNote(
        'Auto-print is restricted in this sandbox. Use your browser’s Print / Save as PDF menu to keep this study list!',
      );
    }
  };

  const handleSafeExit = () => {
    stopAutoRead();
    onExit();
  };

  const activeOriginGuide =
    originFilter !== 'all' ? SPELLING_ORIGIN_GUIDES[originFilter] : null;

  const activeAdvancedFilterCount =
    (masteryFilter !== 'all' ? 1 : 0) + (originFilter !== 'all' ? 1 : 0);

  const filterTitleSummary = useMemo(() => {
    const parts: string[] = [];
    if (levelFilter === 'all') parts.push(`All Words (${counts.total})`);
    else if (levelFilter === 'custom') parts.push('My Weekly Lists');
    else parts.push(BEE_LEVEL_META[levelFilter].label);
    if (originFilter !== 'all') parts.push(SPELLING_ORIGIN_GUIDES[originFilter].label);
    if (masteryFilter === 'need-review') parts.push('Need Review');
    else if (masteryFilter === 'self-known') parts.push('Self-Marked');
    else if (masteryFilter === 'verified') parts.push('Verified');
    else if (masteryFilter === 'unseen') parts.push('Unseen');
    if (searchQuery.trim()) parts.push(`"${searchQuery.trim()}"`);
    return parts.join(' · ');
  }, [levelFilter, originFilter, masteryFilter, searchQuery, counts.total]);

  const currentTriageEntry = triageOpen ? triageQueue[triageIdx] ?? null : null;
  const triageDone = triageOpen && triageIdx >= triageQueue.length;

  return (
    <div className="mx-auto max-w-4xl space-y-3.5 pb-10">
      {/* Interactive Screen UI (hidden when printing clean study sheet) */}
      <div className="qv-no-print space-y-3.5">
        {/* Top Navigation Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleSafeExit}
            className="qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border-2 border-[#E5DFD3] bg-white px-3.5 py-1.5 text-xs sm:text-sm font-extrabold text-[#57534E]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Spelling Bee</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            disabled={filteredEntries.length === 0}
            className="qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-white px-3.5 py-1.5 text-xs sm:text-sm font-extrabold text-[#1C1917] disabled:opacity-50"
          >
            <Printer className="h-4 w-4 text-[#2563EB]" />
            <span>Print ({filteredEntries.length})</span>
          </button>
        </div>

        {printNote && (
          <div className="rounded-2xl border-2 border-[#FDE68A] bg-[#FFFBEB] px-4 py-2.5 text-xs font-bold text-[#92400E]">
            {printNote}
          </div>
        )}

        {/* Compact Header + Action Dock + Collapsible Filters (keeps words directly above the fold on iPad!) */}
        <div className="rounded-3xl border-3 border-[#1C1917] bg-white p-3.5 sm:p-4 shadow-[0_6px_0_#1C1917] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#1C1917]">
              📚 Spelling Bee Study List
            </h1>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0 text-xs font-extrabold tabular-nums">
              <span className="rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-1 text-[#047857]">
                ✅ Verified {counts.verified}/{counts.total}
              </span>
              <span className="rounded-full border border-[#FED7AA] bg-[#FFF7ED] px-2.5 py-1 text-[#C2410C]">
                🟠 Review {counts.needReview}
              </span>
              <span className="rounded-full border border-[#BAE6FD] bg-[#F0F9FF] px-2.5 py-1 text-[#0369A1]">
                👀 Self-Marked {counts.selfKnown}
              </span>
            </div>
          </div>

          {/* Targeted Practice & Quick Triage Action Bar */}
          <div className="flex flex-wrap items-center gap-2">
            {onStartFocusReview && (
              <button
                type="button"
                data-testid="study-start-focus-review"
                disabled={counts.scopedNeedReview === 0}
                onClick={() => {
                  stopAutoRead();
                  onStartFocusReview(activeBeeLevelScope);
                }}
                className="qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#EA580C] px-3.5 py-1.5 font-display text-xs sm:text-sm font-extrabold text-white disabled:opacity-45"
              >
                <Target className="h-4 w-4" />
                <span>Review Weak Words ({counts.scopedNeedReview})</span>
              </button>
            )}

            {onStartSpotCheck && (
              <button
                type="button"
                data-testid="study-start-spotcheck"
                disabled={counts.scopedSelfKnown === 0}
                onClick={() => {
                  stopAutoRead();
                  onStartSpotCheck(activeBeeLevelScope);
                }}
                className="qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#0284C7] px-3.5 py-1.5 font-display text-xs sm:text-sm font-extrabold text-white disabled:opacity-45"
              >
                <Dices className="h-4 w-4" />
                <span>Spot-Check ({counts.scopedSelfKnown})</span>
              </button>
            )}

            {onSetWordFlag && (
              <button
                type="button"
                data-testid="study-quick-triage-btn"
                disabled={triageCandidates.length === 0}
                onClick={() => (triageOpen ? handleCloseQuickTriage() : handleOpenQuickTriage())}
                className={`qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border-2 px-3.5 py-1.5 font-display text-xs sm:text-sm font-extrabold disabled:opacity-45 ${
                  triageOpen
                    ? 'border-[#7C3AED] bg-[#7C3AED] text-white'
                    : 'border-[#1C1917] bg-[#FEF3C7] text-[#92400E]'
                }`}
              >
                <Zap className="h-4 w-4" />
                <span>
                  {triageOpen ? 'Close Quick Sort' : `Quick Sort (${triageCandidates.length})`}
                </span>
              </button>
            )}
          </div>

          {!triageOpen && (
            <>
              {/* Search + Collapsible Advanced Filters Row */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <div className="relative flex-1 min-w-0">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
                  <input
                    type="text"
                    aria-label="Search spelling words, definitions, or sets"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="搜尋英文單字、中文意思（如「海嘯」「花道」）、字源或例句…"
                    className="w-full min-h-[42px] rounded-2xl border-2 border-[#E5DFD3] bg-[#FAF8F4] pl-10 pr-10 py-2 text-base font-bold text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#1C1917] focus:bg-white focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      aria-label="Clear search"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#E7E5E4] text-[#44403C]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  data-testid="study-toggle-filters"
                  aria-expanded={filtersOpen}
                  onClick={() => setFiltersOpen((v) => !v)}
                  className={`qv-btn shrink-0 inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border-2 px-3.5 py-1.5 font-display text-xs sm:text-sm font-extrabold ${
                    filtersOpen || activeAdvancedFilterCount > 0
                      ? 'border-[#1C1917] bg-[#F5F3FF] text-[#6D28D9]'
                      : 'border-[#E5DFD3] bg-white text-[#57534E]'
                  }`}
                >
                  <span>Filters &amp; Origins</span>
                  {activeAdvancedFilterCount > 0 && (
                    <span className="rounded-full bg-[#7C3AED] px-1.5 py-0.5 text-[10px] font-extrabold text-white tabular-nums">
                      {activeAdvancedFilterCount}
                    </span>
                  )}
                </button>
              </div>

              {/* Row 1: Compact Single-Row Bee Level Filter Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                <button
                  type="button"
                  aria-pressed={levelFilter === 'all'}
                  onClick={() => setLevelFilter('all')}
                  className={`qv-btn shrink-0 min-h-[36px] rounded-full border-2 px-3 py-1 text-xs font-extrabold ${
                    levelFilter === 'all'
                      ? 'border-[#1C1917] bg-[#1C1917] text-white'
                      : 'border-[#E5DFD3] bg-white text-[#57534E]'
                  }`}
                >
                  All ({counts.total})
                </button>
                <button
                  type="button"
                  aria-pressed={levelFilter === 'one-bee'}
                  onClick={() => setLevelFilter('one-bee')}
                  className={`qv-btn shrink-0 min-h-[36px] rounded-full border-2 px-3 py-1 text-xs font-extrabold ${
                    levelFilter === 'one-bee'
                      ? 'border-[#059669] bg-[#059669] text-white'
                      : 'border-[#A7F3D0] bg-white text-[#047857]'
                  }`}
                >
                  🐝 One Bee ({counts.one})
                </button>
                <button
                  type="button"
                  aria-pressed={levelFilter === 'two-bee'}
                  onClick={() => setLevelFilter('two-bee')}
                  className={`qv-btn shrink-0 min-h-[36px] rounded-full border-2 px-3 py-1 text-xs font-extrabold ${
                    levelFilter === 'two-bee'
                      ? 'border-[#D97706] bg-[#D97706] text-white'
                      : 'border-[#FDE68A] bg-white text-[#B45309]'
                  }`}
                >
                  🐝🐝 Two Bee ({counts.two})
                </button>
                <button
                  type="button"
                  aria-pressed={levelFilter === 'three-bee'}
                  onClick={() => setLevelFilter('three-bee')}
                  className={`qv-btn shrink-0 min-h-[36px] rounded-full border-2 px-3 py-1 text-xs font-extrabold ${
                    levelFilter === 'three-bee'
                      ? 'border-[#7C3AED] bg-[#7C3AED] text-white'
                      : 'border-[#DDD6FE] bg-white text-[#6D28D9]'
                  }`}
                >
                  🐝🐝🐝 Three Bee ({counts.three})
                </button>
                {counts.custom > 0 && (
                  <button
                    type="button"
                    aria-pressed={levelFilter === 'custom'}
                    onClick={() => setLevelFilter('custom')}
                    className={`qv-btn shrink-0 min-h-[36px] rounded-full border-2 px-3 py-1 text-xs font-extrabold ${
                      levelFilter === 'custom'
                        ? 'border-[#2563EB] bg-[#2563EB] text-white'
                        : 'border-[#BFDBFE] bg-white text-[#1D4ED8]'
                    }`}
                  >
                    📋 Weekly Lists ({counts.custom})
                  </button>
                )}
              </div>

              {/* Collapsible Mastery + 10 World Origins Drawer */}
              {filtersOpen && (
                <div
                  data-testid="study-filters-drawer"
                  className="grid grid-cols-1 md:grid-cols-2 gap-3 rounded-2xl border border-[#E5DFD3] bg-[#FAF8F4] p-3"
                >
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#78716C]">
                      Mastery Status
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { id: 'all', label: `All (${counts.total})`, activeCls: 'border-[#1C1917] bg-[#1C1917] text-white' },
                          { id: 'need-review', label: `🟠 Need Review (${counts.needReview})`, activeCls: 'border-[#EA580C] bg-[#EA580C] text-white' },
                          { id: 'self-known', label: `👀 Self-Marked (${counts.selfKnown})`, activeCls: 'border-[#0284C7] bg-[#0284C7] text-white' },
                          { id: 'verified', label: `✅ Verified (${counts.verified})`, activeCls: 'border-[#059669] bg-[#059669] text-white' },
                          { id: 'unseen', label: `⬜ Unseen (${counts.unseen})`, activeCls: 'border-[#57534E] bg-[#57534E] text-white' },
                        ] as const
                      ).map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          data-testid={`study-filter-${st.id}`}
                          aria-pressed={masteryFilter === st.id}
                          onClick={() => setMasteryFilter(st.id)}
                          className={`qv-btn min-h-[34px] rounded-full border px-2.5 py-1 text-[11px] font-extrabold ${
                            masteryFilter === st.id
                              ? st.activeCls
                              : 'border-[#E5DFD3] bg-white text-[#57534E]'
                          }`}
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#78716C]">
                      Language of Origin
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        aria-pressed={originFilter === 'all'}
                        onClick={() => setOriginFilter('all')}
                        className={`qv-btn min-h-[32px] rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${
                          originFilter === 'all'
                            ? 'border-[#7C3AED] bg-[#7C3AED] text-white'
                            : 'border-[#E5DFD3] bg-white text-[#57534E]'
                        }`}
                      >
                        All Origins
                      </button>
                      {ALL_SPELLING_ORIGIN_IDS.map((oid) => {
                        const guide = SPELLING_ORIGIN_GUIDES[oid];
                        return (
                          <button
                            key={oid}
                            type="button"
                            aria-pressed={originFilter === oid}
                            onClick={() => setOriginFilter(oid)}
                            className={`qv-btn min-h-[32px] rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${
                              originFilter === oid
                                ? 'border-[#7C3AED] bg-[#7C3AED] text-white'
                                : 'border-[#DDD6FE] bg-white text-[#6D28D9]'
                            }`}
                          >
                            {guide.emoji} {guide.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Active Origin Cheat Sheet Banner (hidden while Cover & Peek is active to avoid example-word spoilers) */}
              {activeOriginGuide && !coverWords && (
                <div
                  data-testid="study-origin-guide"
                  className="rounded-2xl border-2 border-[#DDD6FE] bg-[#F5F3FF] p-3.5 space-y-1"
                >
                  <div className="text-xs sm:text-sm font-extrabold text-[#5B21B6]">
                    {activeOriginGuide.emoji} {activeOriginGuide.label} Spelling Cheat Sheet
                  </div>
                  <p className="text-xs font-bold text-[#4C1D95]">{activeOriginGuide.decodingTip}</p>
                  <ul className="space-y-0.5 text-xs font-semibold text-[#5B21B6]">
                    {activeOriginGuide.signatureClues.map((clue) => (
                      <li key={clue}>• {clue}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Study Controls Bar: Auto-Read Page + Cover Mode */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#E5DFD3] bg-[#FAF8F4] px-3 py-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={pageEntries.length === 0}
                    onClick={handleToggleAutoReadPage}
                    className={`qv-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border-2 px-3.5 py-1.5 text-xs font-extrabold disabled:opacity-50 ${
                      readingEntryKey !== null
                        ? 'border-[#DC2626] bg-[#FEF2F2] text-[#DC2626]'
                        : 'border-[#1C1917] bg-[#2563EB] text-white'
                    }`}
                  >
                    {readingEntryKey !== null ? (
                      <>
                        <Square className="h-3.5 w-3.5 fill-current" />
                        <span>Stop Auto-Read</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5 fill-current" />
                        <span>Auto-Read Page ({pageEntries.length})</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    aria-pressed={coverWords}
                    onClick={() => {
                      setCoverWords((prev) => !prev);
                      setPeekedKeys({});
                    }}
                    className={`qv-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border-2 px-3.5 py-1.5 text-xs font-extrabold ${
                      coverWords
                        ? 'border-[#7C3AED] bg-[#7C3AED] text-white'
                        : 'border-[#1C1917] bg-white text-[#1C1917]'
                    }`}
                  >
                    {coverWords ? (
                      <>
                        <Eye className="h-4 w-4" />
                        <span>Show All Words</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-4 w-4" />
                        <span>Cover & Peek 遮字自測</span>
                      </>
                    )}
                  </button>
                </div>

                <span className="text-xs font-extrabold text-[#57534E] tabular-nums">
                  Showing {filteredEntries.length} {filteredEntries.length === 1 ? 'word' : 'words'}
                  {totalPages > 1 ? ` · Page ${safePage}/${totalPages}` : ''}
                </span>
              </div>
            </>
          )}
        </div>

        {/* ═══════════ QUICK TRIAGE FLASHCARD MODE ═══════════ */}
        {triageOpen ? (
          <div
            data-testid="study-quick-triage-panel"
            className="rounded-3xl border-3 border-[#1C1917] bg-white p-4 sm:p-5 shadow-[0_6px_0_#1C1917] space-y-4"
          >
            {triageDone || !currentTriageEntry ? (
              <div className="text-center space-y-4 py-4">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-1 text-xs font-extrabold text-[#047857]">
                  <Sparkles className="h-4 w-4" />
                  <span>快速分類完成！</span>
                </div>
                <h2 className="font-display text-2xl font-extrabold text-[#1C1917]">
                  🎉 這一輪分類完 {triageQueue.length} 個單字
                </h2>
                <div className="mx-auto grid max-w-md grid-cols-3 gap-2.5">
                  <div className="rounded-2xl border border-[#FED7AA] bg-[#FFF7ED] p-3">
                    <div className="text-[11px] font-extrabold text-[#9A3412]">🟠 不熟加入</div>
                    <div className="font-display text-2xl font-extrabold text-[#EA580C] tabular-nums">
                      {triageTallies.needReview}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-[#BAE6FD] bg-[#F0F9FF] p-3">
                    <div className="text-[11px] font-extrabold text-[#075985]">👀 我會拼</div>
                    <div className="font-display text-2xl font-extrabold text-[#0284C7] tabular-nums">
                      {triageTallies.selfKnown}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-[#E5DFD3] bg-[#FAF8F4] p-3">
                    <div className="text-[11px] font-extrabold text-[#57534E]">略過</div>
                    <div className="font-display text-2xl font-extrabold text-[#57534E] tabular-nums">
                      {triageTallies.skipped}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                  {onStartFocusReview && counts.scopedNeedReview > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        handleCloseQuickTriage();
                        onStartFocusReview(activeBeeLevelScope);
                      }}
                      className="qv-btn inline-flex min-h-[46px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#EA580C] px-5 py-2.5 font-display text-sm font-extrabold text-white"
                    >
                      <Target className="h-4 w-4" />
                      <span>立刻複習不熟單字 ({counts.scopedNeedReview})</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleCloseQuickTriage}
                    className="qv-btn inline-flex min-h-[46px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-white px-5 py-2.5 font-display text-sm font-extrabold text-[#1C1917]"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>返回單字列表</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Progress Header */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold text-[#57534E]">
                    <span>
                      ⚡ 快速分類閃卡 · 第 {triageIdx + 1} / {triageQueue.length} 題
                    </span>
                    <span className="tabular-nums">
                      本輪：🟠 {triageTallies.needReview} · 👀 {triageTallies.selfKnown}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full border border-[#DDD6FE] bg-[#F5F3FF]">
                    <div
                      className="h-full rounded-full bg-[#7C3AED] transition-all duration-200"
                      style={{
                        width: `${Math.max(4, Math.round(((triageIdx + 1) / Math.max(1, triageQueue.length)) * 100))}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Big Triage Card */}
                {(() => {
                  const { item, set, zhMeaning } = currentTriageEntry;
                  const beeMeta = BEE_LEVEL_META[set.beeLevel];
                  const originGuide = SPELLING_ORIGIN_GUIDES[item.languageOfOrigin];
                  const posMeta = PART_OF_SPEECH_LABELS[item.partOfSpeech];
                  const parts = splitWordTrickyHighlight(
                    item.word,
                    item.trickyPart,
                    Boolean(item.isUnenrichedCustom),
                  );
                  const liveStatus = getSpellingWordMasteryStatus(item.word, masterySlice);

                  return (
                    <div className="rounded-3xl border-2 border-[#E5DFD3] bg-[#FAF8F4] p-5 sm:p-6 text-center space-y-4">
                      <div className="flex flex-wrap items-center justify-center gap-1.5">
                        <span
                          className="rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold"
                          style={{
                            backgroundColor: currentTriageEntry.isCustom ? '#EFF6FF' : beeMeta.bgHex,
                            borderColor: currentTriageEntry.isCustom ? '#BFDBFE' : beeMeta.accentHex,
                            color: currentTriageEntry.isCustom ? '#1D4ED8' : beeMeta.accentHex,
                          }}
                        >
                          {currentTriageEntry.isCustom
                            ? '📋 Weekly'
                            : `${beeMeta.bees} ${beeMeta.label}`}
                        </span>
                        {!item.isUnenrichedCustom && (
                          <>
                            <span className="rounded-full border border-[#DDD6FE] bg-[#F5F3FF] px-2.5 py-0.5 text-[11px] font-extrabold text-[#6D28D9]">
                              {originGuide.emoji} {originGuide.label}
                            </span>
                            <span className="rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-extrabold text-[#065F46]">
                              {posMeta.label}
                            </span>
                          </>
                        )}
                        {liveStatus === 'verified' && (
                          <span className="rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-extrabold text-[#047857]">
                            ✅ 已考過關
                          </span>
                        )}
                      </div>

                      <div className="space-y-1">
                        <div
                          data-testid="triage-current-word"
                          className="font-display text-3xl sm:text-4xl font-extrabold text-[#1C1917] break-all"
                        >
                          {parts.before}
                          {parts.match && (
                            <mark className="rounded bg-[#FDE68A] px-1 text-[#92400E]">
                              {parts.match}
                            </mark>
                          )}
                          {parts.after}
                        </div>
                        {!item.isUnenrichedCustom && (
                          <div className="text-sm font-extrabold text-[#78716C]">
                            {renderStressedSyllables(item.word, item.syllables)}
                          </div>
                        )}
                      </div>

                      {zhMeaning && (
                        <div className="inline-flex items-center gap-2 rounded-2xl border-2 border-[#FDE68A] bg-[#FFFBEB] px-4 py-1.5">
                          <span className="text-base sm:text-lg font-extrabold text-[#92400E]">
                            🇹🇼 {zhMeaning}
                          </span>
                          <button
                            type="button"
                            aria-label="Speak Chinese meaning"
                            onClick={() => audioService.speak(zhMeaning, 'zh-TW', 0.92)}
                            className="qv-btn inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#F59E0B] bg-white text-[#B45309]"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}

                      <p className="mx-auto max-w-lg text-sm font-bold text-[#44403C]">
                        {item.definition}
                      </p>

                      {/* Audio Playback Row */}
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => audioService.speak(item.word, 'en-US', 0.92)}
                          className="qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 border-[#1C1917] bg-[#2563EB] px-4 py-1.5 text-xs font-extrabold text-white"
                        >
                          <Volume2 className="h-4 w-4" />
                          <span>聽英文發音</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => audioService.speak(item.word, 'en-US', 0.72)}
                          className="qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-3.5 py-1.5 text-xs font-extrabold text-[#1D4ED8]"
                        >
                          <span>🐢 慢速發音</span>
                        </button>
                      </div>

                      {/* 3 Tactile Triage Decisions */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
                        <button
                          type="button"
                          data-testid="triage-mark-review"
                          onClick={() => handleTriageDecision('need-review')}
                          className="qv-btn min-h-[54px] rounded-2xl border-3 border-[#1C1917] bg-[#EA580C] px-4 py-3 font-display text-sm sm:text-base font-extrabold text-white shadow-[0_4px_0_#9A3412]"
                        >
                          🟠 不熟，加入複習
                        </button>
                        <button
                          type="button"
                          data-testid="triage-mark-known"
                          onClick={() => handleTriageDecision('self-known')}
                          className="qv-btn min-h-[54px] rounded-2xl border-3 border-[#1C1917] bg-[#0284C7] px-4 py-3 font-display text-sm sm:text-base font-extrabold text-white shadow-[0_4px_0_#075985]"
                        >
                          👀 這個我會拼！
                        </button>
                        <button
                          type="button"
                          data-testid="triage-skip"
                          onClick={() => handleTriageDecision('skip')}
                          className="qv-btn min-h-[54px] rounded-2xl border-2 border-[#E5DFD3] bg-white px-4 py-3 font-display text-sm font-extrabold text-[#57534E]"
                        >
                          略過 →
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </>
            )}
          </div>
        ) : filteredEntries.length === 0 ? (
          /* Empty State */
          <div className="rounded-3xl border-2 border-[#E5DFD3] bg-white p-8 text-center space-y-3">
            <p className="font-display text-lg font-extrabold text-[#1C1917]">
              找不到符合條件的單字
            </p>
            <p className="text-xs sm:text-sm font-semibold text-[#57534E]">
              試試切換分級、清除搜尋關鍵字或檢視全部熟悉度狀態！
            </p>
            <button
              type="button"
              onClick={() => {
                setLevelFilter('all');
                setOriginFilter('all');
                setMasteryFilter('all');
                setSearchQuery('');
              }}
              className="qv-btn inline-flex min-h-[40px] items-center rounded-2xl border-2 border-[#1C1917] bg-[#FEF3C7] px-4 py-1.5 text-xs font-extrabold text-[#92400E]"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <>
            {/* Word Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {pageEntries.map((entry, idx) => {
                const { item, set, masteryStatus, graduationStreak, zhMeaning } = entry;
                const beeMeta = BEE_LEVEL_META[set.beeLevel];
                const originGuide = SPELLING_ORIGIN_GUIDES[item.languageOfOrigin];
                const posMeta = PART_OF_SPEECH_LABELS[item.partOfSpeech];
                const isMasked = coverWords && !peekedKeys[entry.entryKey];
                const isReading = readingEntryKey === entry.entryKey;
                const globalIndex = (safePage - 1) * PAGE_SIZE + idx + 1;
                const parts = splitWordTrickyHighlight(
                  item.word,
                  item.trickyPart,
                  Boolean(item.isUnenrichedCustom),
                );

                return (
                  <div
                    key={entry.entryKey}
                    data-testid={`study-list-item-${idx}`}
                    className={`rounded-2xl border-2 p-4 transition-all flex flex-col justify-between gap-2.5 ${
                      isReading
                        ? 'border-[#F59E0B] bg-[#FFFBEB] shadow-[0_3px_0_#F59E0B]'
                        : masteryStatus === 'need-review'
                          ? 'border-[#FDBA74] bg-[#FFFBF5]'
                          : 'border-[#E5DFD3] bg-white'
                    }`}
                  >
                    <div className="space-y-2">
                      {/* Top Row: Index + Word + Audio Buttons */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] font-extrabold text-[#A8A29E] tabular-nums">
                              #{globalIndex}
                            </span>
                            {isMasked ? (
                              <span
                                data-testid={`study-list-masked-${idx}`}
                                className="font-display text-xl font-extrabold tracking-widest text-[#A8A29E] select-none"
                              >
                                {'•'.repeat(Math.min(12, item.word.length))}
                              </span>
                            ) : (
                              <span className="font-display text-xl sm:text-2xl font-extrabold text-[#1C1917] break-all">
                                {parts.before}
                                {parts.match && (
                                  <mark className="rounded bg-[#FDE68A] px-0.5 text-[#92400E]">
                                    {parts.match}
                                  </mark>
                                )}
                                {parts.after}
                              </span>
                            )}
                          </div>

                          {!isMasked && !item.isUnenrichedCustom && (
                            <div className="text-xs font-extrabold text-[#78716C]">
                              {renderStressedSyllables(item.word, item.syllables)}
                            </div>
                          )}
                          {isMasked && (
                            <div className="text-[11px] font-extrabold text-[#78716C] tabular-nums">
                              {item.word.length} letters
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            aria-label={`Speak word ${globalIndex}`}
                            onClick={() => {
                              stopAutoRead();
                              audioService.speak(item.word, 'en-US', 0.92);
                            }}
                            className="qv-btn inline-flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#1C1917] bg-[#2563EB] text-white"
                          >
                            <Volume2 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Speak word ${globalIndex} slowly`}
                            onClick={() => {
                              stopAutoRead();
                              audioService.speak(item.word, 'en-US', 0.72);
                            }}
                            className="qv-btn inline-flex h-9 items-center justify-center rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-2 text-xs font-extrabold text-[#1D4ED8]"
                          >
                            🐢
                          </button>
                          {coverWords && (
                            <button
                              type="button"
                              onClick={() =>
                                setPeekedKeys((prev) => ({
                                  ...prev,
                                  [entry.entryKey]: !prev[entry.entryKey],
                                }))
                              }
                              className="qv-btn inline-flex h-9 items-center gap-1 rounded-xl border border-[#7C3AED] bg-[#F5F3FF] px-2 text-xs font-extrabold text-[#6D28D9]"
                            >
                              {isMasked ? 'Peek' : 'Hide'}
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Taiwan Traditional Chinese Meaning Row + zh-TW TTS */}
                      {zhMeaning && (
                        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-1">
                          <span
                            data-testid={`study-list-zh-${idx}`}
                            className="text-xs font-extrabold text-[#92400E]"
                          >
                            🇹🇼 {zhMeaning}
                          </span>
                          <button
                            type="button"
                            aria-label={`Speak Chinese meaning ${globalIndex}`}
                            onClick={() => {
                              stopAutoRead();
                              audioService.speak(zhMeaning, 'zh-TW', 0.92);
                            }}
                            className="qv-btn inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[#F59E0B] bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#B45309] shrink-0"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                            <span>唸中文</span>
                          </button>
                        </div>
                      )}

                      {/* Metadata & 4-State Mastery Badges */}
                      <div className="flex flex-wrap items-center gap-1">
                        <span
                          className="rounded-full border px-2 py-0.5 text-[10px] font-extrabold"
                          style={{
                            backgroundColor: entry.isCustom ? '#EFF6FF' : beeMeta.bgHex,
                            borderColor: entry.isCustom ? '#BFDBFE' : beeMeta.accentHex,
                            color: entry.isCustom ? '#1D4ED8' : beeMeta.accentHex,
                          }}
                        >
                          {entry.isCustom ? '📋 Weekly' : `${beeMeta.bees} ${beeMeta.label}`}
                        </span>
                        {!item.isUnenrichedCustom && (
                          <>
                            <span className="rounded-full bg-[#F5F3FF] border border-[#DDD6FE] px-2 py-0.5 text-[10px] font-extrabold text-[#6D28D9]">
                              {originGuide.emoji} {originGuide.label}
                            </span>
                            <span className="rounded-full bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 text-[10px] font-extrabold text-[#065F46]">
                              {posMeta.label}
                            </span>
                          </>
                        )}
                        {masteryStatus === 'verified' && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 text-[10px] font-extrabold text-[#047857]">
                            <CheckCircle2 className="h-3 w-3" />
                            Verified
                          </span>
                        )}
                        {masteryStatus === 'need-review' && (
                          <span className="rounded-full bg-[#FFF7ED] border border-[#FDBA74] px-2 py-0.5 text-[10px] font-extrabold text-[#C2410C]">
                            🟠 Need Review
                            {graduationStreak > 0
                              ? ` · ${graduationStreak}/${REVIEW_GRADUATION_STREAK}`
                              : ''}
                          </span>
                        )}
                        {masteryStatus === 'self-known' && (
                          <span className="rounded-full bg-[#F0F9FF] border border-[#BAE6FD] px-2 py-0.5 text-[10px] font-extrabold text-[#0369A1]">
                            👀 Self-Marked
                          </span>
                        )}
                      </div>

                      {/* Definition & Tip */}
                      <p className="text-xs font-bold text-[#1C1917] leading-snug">
                        {item.definition}
                      </p>
                      {!isMasked && (
                        <p className="rounded-xl bg-[#FAF8F4] border border-[#E5DFD3] px-2.5 py-1 text-[11px] font-semibold text-[#57534E]">
                          💡 {item.memoryTip}
                        </p>
                      )}

                      {/* 3-State Self-Flagging Controls */}
                      {onSetWordFlag && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          <button
                            type="button"
                            data-testid={`study-flag-review-${idx}`}
                            aria-pressed={masteryStatus === 'need-review'}
                            onClick={() =>
                              onSetWordFlag(
                                item.word,
                                masteryStatus === 'need-review' ? null : 'need-review',
                              )
                            }
                            className={`qv-btn inline-flex min-h-[36px] items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-extrabold ${
                              masteryStatus === 'need-review'
                                ? 'border-[#EA580C] bg-[#EA580C] text-white'
                                : 'border-[#FED7AA] bg-white text-[#C2410C]'
                            }`}
                          >
                            <span>🟠 Need Review</span>
                          </button>

                          <button
                            type="button"
                            data-testid={`study-flag-known-${idx}`}
                            aria-pressed={
                              masteryStatus === 'self-known' || masteryStatus === 'verified'
                            }
                            disabled={masteryStatus === 'verified'}
                            onClick={() =>
                              onSetWordFlag(
                                item.word,
                                masteryStatus === 'self-known' ? null : 'self-known',
                              )
                            }
                            className={`qv-btn inline-flex min-h-[30px] items-center gap-1 rounded-lg border px-2.5 py-0.5 text-[11px] font-extrabold disabled:opacity-75 ${
                              masteryStatus === 'verified'
                                ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]'
                                : masteryStatus === 'self-known'
                                  ? 'border-[#0284C7] bg-[#0284C7] text-white'
                                  : 'border-[#BAE6FD] bg-white text-[#0369A1]'
                            }`}
                          >
                            <span>
                              {masteryStatus === 'verified' ? '✅ 已考過關' : '👀 我會了'}
                            </span>
                          </button>

                          {(masteryStatus === 'need-review' || masteryStatus === 'self-known') && (
                            <button
                              type="button"
                              data-testid={`study-flag-clear-${idx}`}
                              aria-label={`Clear mark for ${item.word}`}
                              onClick={() => onSetWordFlag(item.word, null)}
                              className="qv-btn inline-flex min-h-[30px] items-center gap-0.5 rounded-lg border border-[#E5DFD3] bg-[#FAF8F4] px-2 py-0.5 text-[10px] font-extrabold text-[#78716C]"
                            >
                              <X className="h-3 w-3" />
                              <span>清除</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Footer: Set Name + Quick Launch Practice / Stage Bee */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F3EFE7] pt-2">
                      <span className="text-[11px] font-bold text-[#78716C] truncate max-w-[190px]">
                        Set: {isMasked ? maskSpoilerWords(set.title, [item.word]) : set.title}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            stopAutoRead();
                            onPracticeSet(set, 'practice', false);
                          }}
                          className="qv-btn rounded-lg border border-[#F59E0B] bg-[#FEF3C7] px-2.5 py-1 text-[11px] font-extrabold text-[#92400E]"
                        >
                          Practice Set
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            stopAutoRead();
                            onPracticeSet(set, 'stage', false);
                          }}
                          className="qv-btn inline-flex items-center gap-1 rounded-lg border border-[#1C1917] bg-[#1E1B4B] px-2.5 py-1 text-[11px] font-extrabold text-[#FDE047]"
                        >
                          <Mic className="h-3 w-3" />
                          <span>Stage Bee</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination Bar */}
            {totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => {
                    stopAutoRead();
                    setPage((p) => Math.max(1, p - 1));
                    try {
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    } catch {
                      // Ignore in non-DOM test environments
                    }
                  }}
                  className="qv-btn inline-flex min-h-[40px] items-center gap-1 rounded-2xl border-2 border-[#1C1917] bg-white px-3.5 py-1.5 text-xs font-extrabold text-[#1C1917] disabled:opacity-40"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Prev</span>
                </button>
                <span className="rounded-full bg-[#F3EFE7] border border-[#E5DFD3] px-4 py-1.5 text-xs font-extrabold text-[#44403C] tabular-nums">
                  Page {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => {
                    stopAutoRead();
                    setPage((p) => Math.min(totalPages, p + 1));
                    try {
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    } catch {
                      // Ignore in non-DOM test environments
                    }
                  }}
                  className="qv-btn inline-flex min-h-[40px] items-center gap-1 rounded-2xl border-2 border-[#1C1917] bg-white px-3.5 py-1.5 text-xs font-extrabold text-[#1C1917] disabled:opacity-40"
                >
                  <span>Next</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Dedicated Clean Printable Study Sheet (hidden on screen, displayed only via @media print) */}
      <div className="qv-study-print-sheet hidden">
        <div className="mb-4 border-b-2 border-[#1C1917] pb-2 flex items-baseline justify-between">
          <div>
            <div className="text-lg font-extrabold text-[#1C1917]">
              QuestVault · Spelling Bee Study List
            </div>
            <div className="text-xs font-semibold text-[#57534E]">
              {filterTitleSummary} · {filteredEntries.length} words
            </div>
          </div>
          <div className="text-xs font-bold text-[#57534E]">
            ☐ Check off each word after spelling it 2× cleanly!
          </div>
        </div>

        <div className="qv-study-print-grid">
          {filteredEntries.map((entry, idx) => (
            <div key={`print-${entry.entryKey}`} className="qv-study-print-row">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-extrabold text-sm text-[#1C1917]">
                  ☐ {idx + 1}. {entry.item.word}
                  {entry.zhMeaning ? ` — ${entry.zhMeaning}` : ''}
                </span>
                {!entry.item.isUnenrichedCustom && (
                  <span className="text-[11px] font-semibold text-[#57534E]">
                    {entry.item.syllables} ·{' '}
                    {SPELLING_ORIGIN_GUIDES[entry.item.languageOfOrigin].label}
                  </span>
                )}
              </div>
              <div className="text-[11px] text-[#44403C] mt-0.5">{entry.item.definition}</div>
              <div className="text-[10px] text-[#78716C] mt-0.5">Tip: {entry.item.memoryTip}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
