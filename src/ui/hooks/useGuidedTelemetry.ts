import { useCallback, useRef, useState } from 'react';

/**
 * Shared hook for quiz views to track parent-assisted guided mode and session elapsed seconds.
 * Keeps ref mirrors so completion callbacks read synchronous latest values without stale closures.
 */
export function useGuidedTelemetry() {
  const [assisted, setAssistedState] = useState(false);
  const assistedRef = useRef(false);
  const startedAtRef = useRef<number>(Date.now());

  const toggleAssisted = useCallback(() => {
    const next = !assistedRef.current;
    assistedRef.current = next;
    setAssistedState(next);
  }, []);

  const resetTelemetry = useCallback(() => {
    startedAtRef.current = Date.now();
    assistedRef.current = false;
    setAssistedState(false);
  }, []);

  const getDurationSec = useCallback(() => {
    const elapsedMs = Date.now() - startedAtRef.current;
    return Math.max(1, Math.min(7200, Math.round(elapsedMs / 1000)));
  }, []);

  return {
    assisted,
    assistedRef,
    toggleAssisted,
    resetTelemetry,
    getDurationSec,
  };
}
