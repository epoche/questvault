import { useCallback, useEffect, useRef } from 'react';
import { audioService } from '../../core/audio';

export interface UseSafeTimersOptions {
  /** Also invoke audioService.stopSpeech() when the component unmounts (default: true) */
  stopSpeechOnUnmount?: boolean;
}

export interface SafeTimersApi {
  /** Schedule a tracked setTimeout that auto-cancels on unmount and never fires after unmount */
  scheduleTimeout: (fn: () => void, ms: number) => number;
  /** Cancel a specific tracked timeout */
  cancelTimeout: (id: number | null) => void;
  /** Schedule a tracked setInterval that auto-cancels on unmount */
  scheduleInterval: (fn: () => void, ms: number) => number;
  /** Cancel a specific tracked interval */
  cancelInterval: (id: number | null) => void;
  /** Cancel every active timeout and interval owned by this hook */
  clearAll: () => void;
  /** Mutable ref indicating whether the owning component has unmounted */
  unmountedRef: React.MutableRefObject<boolean>;
}

/**
 * Shared lifecycle-safe timer manager for QuestVault interactive views.
 * Eliminates duplicated `timersRef` / `unmountedRef` / `window.clearTimeout` boilerplate
 * and guarantees zero stray callbacks or TTS audio leaks after route exits.
 */
export function useSafeTimers(options: UseSafeTimersOptions = {}): SafeTimersApi {
  const { stopSpeechOnUnmount = true } = options;
  const stopSpeechOnUnmountRef = useRef(stopSpeechOnUnmount);
  stopSpeechOnUnmountRef.current = stopSpeechOnUnmount;
  const timeoutsRef = useRef<Set<number>>(new Set());
  const intervalsRef = useRef<Set<number>>(new Set());
  const unmountedRef = useRef(false);

  const cancelTimeout = useCallback((id: number | null) => {
    if (id === null) return;
    window.clearTimeout(id);
    timeoutsRef.current.delete(id);
  }, []);

  const cancelInterval = useCallback((id: number | null) => {
    if (id === null) return;
    window.clearInterval(id);
    intervalsRef.current.delete(id);
  }, []);

  const clearAll = useCallback(() => {
    timeoutsRef.current.forEach((id) => window.clearTimeout(id));
    timeoutsRef.current.clear();
    intervalsRef.current.forEach((id) => window.clearInterval(id));
    intervalsRef.current.clear();
  }, []);

  const scheduleTimeout = useCallback((fn: () => void, ms: number): number => {
    const id = window.setTimeout(() => {
      timeoutsRef.current.delete(id);
      if (unmountedRef.current) return;
      fn();
    }, ms);
    timeoutsRef.current.add(id);
    return id;
  }, []);

  const scheduleInterval = useCallback((fn: () => void, ms: number): number => {
    const id = window.setInterval(() => {
      if (unmountedRef.current) return;
      fn();
    }, ms);
    intervalsRef.current.add(id);
    return id;
  }, []);

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
      clearAll();
      if (stopSpeechOnUnmountRef.current) {
        audioService.stopSpeech();
      }
    };
  }, [clearAll]);

  return {
    scheduleTimeout,
    cancelTimeout,
    scheduleInterval,
    cancelInterval,
    clearAll,
    unmountedRef,
  };
}
