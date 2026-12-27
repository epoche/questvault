import { useCallback, useRef, useState } from 'react';

export interface MasteryQueueState<TItem> {
  queue: TItem[];
  totalInitial: number;
  masteredCount: number;
  attemptsCount: number;
  firstTryHits: number;
  combo: number;
  maxCombo: number;
  missedIndices: Set<number>;
}

interface IndexedItem<TItem> {
  item: TItem;
  originIndex: number;
}

interface InternalMasteryQueueState<TItem> {
  queue: IndexedItem<TItem>[];
  totalInitial: number;
  masteredCount: number;
  attemptsCount: number;
  firstTryHits: number;
  combo: number;
  maxCombo: number;
  missedOrigins: Set<number>;
}

export interface MasteryQueueApi<TItem> {
  currentItem: TItem | null;
  remainingCount: number;
  masteredCount: number;
  totalCount: number;
  attemptsCount: number;
  firstTryHits: number;
  combo: number;
  maxCombo: number;
  isComplete: boolean;
  /** Advance queue: on correct pops head; on miss re-queues head at tail (anti-brute-force) */
  recordAnswer: (correct: boolean) => { completedNow: boolean; nextCombo: number };
  /** Reset the queue with a fresh item list */
  reset: (nextItems: readonly TItem[]) => void;
}

function buildInitial<TItem>(items: readonly TItem[]): InternalMasteryQueueState<TItem> {
  return {
    queue: items.map((item, idx): IndexedItem<TItem> => ({ item, originIndex: idx })),
    totalInitial: items.length,
    masteredCount: 0,
    attemptsCount: 0,
    firstTryHits: 0,
    combo: 0,
    maxCombo: 0,
    missedOrigins: new Set<number>(),
  };
}

function advanceQueueState<TItem>(
  prev: InternalMasteryQueueState<TItem>,
  correct: boolean,
): {
  next: InternalMasteryQueueState<TItem>;
  completedNow: boolean;
  nextCombo: number;
} {
  if (prev.queue.length === 0) {
    return { next: prev, completedNow: false, nextCombo: prev.combo };
  }
  const [head, ...rest] = prev.queue;
  const nextAttempts = prev.attemptsCount + 1;
  if (correct) {
    const wasFirstTry = !prev.missedOrigins.has(head.originIndex);
    const nextCombo = prev.combo + 1;
    return {
      next: {
        ...prev,
        queue: rest,
        masteredCount: prev.masteredCount + 1,
        attemptsCount: nextAttempts,
        firstTryHits: prev.firstTryHits + (wasFirstTry ? 1 : 0),
        combo: nextCombo,
        maxCombo: Math.max(prev.maxCombo, nextCombo),
      },
      completedNow: rest.length === 0,
      nextCombo,
    };
  }
  const nextMissed = new Set(prev.missedOrigins);
  nextMissed.add(head.originIndex);
  return {
    next: {
      ...prev,
      queue: [...rest, head],
      attemptsCount: nextAttempts,
      combo: 0,
      missedOrigins: nextMissed,
    },
    completedNow: false,
    nextCombo: 0,
  };
}

/**
 * Reusable pure Mastery Queue hook:
 * - Correct answers pop the current item, increment combo & masteredCount.
 * - Wrong answers reset combo and move the item to the tail until answered cleanly.
 * - Uses a synchronous stateRef so same-tick reset()+recordAnswer() or rapid calls never drift.
 */
export function useMasteryQueue<TItem>(initialItems: readonly TItem[]): MasteryQueueApi<TItem> {
  const [state, setState] = useState<InternalMasteryQueueState<TItem>>(() =>
    buildInitial(initialItems),
  );
  const stateRef = useRef(state);
  stateRef.current = state;

  const recordAnswer = useCallback(
    (correct: boolean): { completedNow: boolean; nextCombo: number } => {
      const { next, completedNow, nextCombo } = advanceQueueState(stateRef.current, correct);
      if (next !== stateRef.current) {
        stateRef.current = next;
        setState(next);
      }
      return { completedNow, nextCombo };
    },
    [],
  );

  const reset = useCallback((nextItems: readonly TItem[]) => {
    const fresh = buildInitial(nextItems);
    stateRef.current = fresh;
    setState(fresh);
  }, []);

  return {
    currentItem: state.queue.length > 0 ? state.queue[0].item : null,
    remainingCount: state.queue.length,
    masteredCount: state.masteredCount,
    totalCount: state.totalInitial,
    attemptsCount: state.attemptsCount,
    firstTryHits: state.firstTryHits,
    combo: state.combo,
    maxCombo: state.maxCombo,
    isComplete: state.queue.length === 0,
    recordAnswer,
    reset,
  };
}
