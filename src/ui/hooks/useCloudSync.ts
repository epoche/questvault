import { useCallback, useEffect, useRef, useState } from 'react';
import type { BidirectionalSyncOutcome } from '../../core/cloudSync';
import {
  clearCloudSyncConfig,
  generateMutationId,
  loadCloudSyncConfig,
  saveCloudSyncConfig,
  type CloudSyncLocalConfig,
} from '../../core/cloudSyncConfig';
import type { PlayerState } from '../../core/types';
import { useSafeTimers } from './useSafeTimers';

export type CloudSyncStatus = 'disabled' | 'idle' | 'syncing' | 'synced' | 'offline' | 'error';

export interface CloudSyncController {
  config: CloudSyncLocalConfig | null;
  status: CloudSyncStatus;
  statusMessage: string | null;
  lastError: string | null;
  hasPendingRemoteUpdate: boolean;
  syncNow: (mode?: 'sync' | 'pull-only') => Promise<BidirectionalSyncOutcome | null>;
  saveAndEnableConfig: (
    next: CloudSyncLocalConfig,
    opts?: { syncImmediately?: boolean; unlockStorage?: boolean },
  ) => Promise<BidirectionalSyncOutcome | null>;
  updateConfigPatch: (patch: Partial<CloudSyncLocalConfig>) => void;
  disableSync: (clearCredentials?: boolean) => void;
}

export interface UseCloudSyncArgs {
  playerRef: React.MutableRefObject<PlayerState>;
  isProtectedQuizSession: boolean;
  /** True while repository has an active corrupt-storage write lock — blocks all auto-sync/pushes */
  storageLocked?: boolean;
  onApplyRemotePlayer: (nextPlayer: PlayerState) => void;
  fetchImpl?: typeof fetch;
}

interface DeferredRemotePayload {
  player: PlayerState;
  nextConfig: CloudSyncLocalConfig;
  capturedEpoch: number;
  capturedVaultEpoch: number;
  capturedTokenDelta: number;
  capturedDustDelta: number;
  /** True if local edits had already occurred while the originating merged-and-pushed request was in flight */
  requiresTrailingPush: boolean;
  configEpoch: number;
}

const AUTO_PUSH_DEBOUNCE_MS = 3_500;
const VISIBILITY_PULL_THROTTLE_MS = 30_000;
const INITIAL_BOOT_PULL_DELAY_MS = 600;
const TRAILING_SYNC_DELAY_MS = 1_200;

function isNavigatorOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

function didTouchVaultOrRoom(prev: PlayerState, next: PlayerState): boolean {
  return (
    prev.vault !== next.vault ||
    prev.shinyVault !== next.shinyVault ||
    prev.favoriteCollectibleIds !== next.favoriteCollectibleIds ||
    prev.critterRoom !== next.critterRoom ||
    prev.roomPresets !== next.roomPresets ||
    prev.roomCozyLights !== next.roomCozyLights ||
    prev.equippedCollectibleId !== next.equippedCollectibleId ||
    prev.packPityCounter !== next.packPityCounter ||
    prev.packLegendaryPityCounter !== next.packLegendaryPityCounter
  );
}

export function useCloudSync({
  playerRef,
  isProtectedQuizSession,
  storageLocked = false,
  onApplyRemotePlayer,
  fetchImpl,
}: UseCloudSyncArgs): {
  cloudSync: CloudSyncController;
  notifyLocalPlayerMutation: (prev: PlayerState, next: PlayerState) => void;
} {
  const { scheduleTimeout, cancelTimeout, unmountedRef } = useSafeTimers({
    stopSpeechOnUnmount: false,
  });

  const [config, setConfig] = useState<CloudSyncLocalConfig | null>(() => loadCloudSyncConfig());
  const [status, setStatus] = useState<CloudSyncStatus>(() => {
    const initial = loadCloudSyncConfig();
    if (!initial || !initial.enabled) return 'disabled';
    return isNavigatorOffline() ? 'offline' : 'idle';
  });
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);
  const [hasPendingRemoteUpdate, setHasPendingRemoteUpdate] = useState(false);

  const configRef = useRef<CloudSyncLocalConfig | null>(config);
  const protectedQuizRef = useRef(isProtectedQuizSession);
  const storageLockedRef = useRef(storageLocked);
  const onApplyRemoteRef = useRef(onApplyRemotePlayer);
  const fetchImplRef = useRef(fetchImpl);
  const isApplyingRemoteRef = useRef(false);
  const inFlightRef = useRef(false);
  const editEpochRef = useRef(0);
  const vaultTouchEpochRef = useRef(0);
  const configEpochRef = useRef(0);
  const lastAutoPullMsRef = useRef(0);
  const pendingRemoteRef = useRef<DeferredRemotePayload | null>(null);
  const queuedAfterFlightRef = useRef<{
    mode: 'sync' | 'pull-only';
    configEpoch: number;
    resolveList: Array<(res: BidirectionalSyncOutcome | null) => void>;
  } | null>(null);
  const debounceTimerRef = useRef<number | null>(null);
  const trailingTimerRef = useRef<number | null>(null);

  protectedQuizRef.current = isProtectedQuizSession;
  storageLockedRef.current = storageLocked;
  onApplyRemoteRef.current = onApplyRemotePlayer;
  fetchImplRef.current = fetchImpl;

  const commitConfig = useCallback(
    (next: CloudSyncLocalConfig | null) => {
      configRef.current = next;
      if (!unmountedRef.current) {
        setConfig(next);
      }
      if (next) {
        saveCloudSyncConfig(next);
      } else {
        clearCloudSyncConfig();
      }
    },
    [unmountedRef],
  );

  const applyRemoteImmediately = useCallback((remotePlayer: PlayerState) => {
    isApplyingRemoteRef.current = true;
    try {
      onApplyRemoteRef.current(remotePlayer);
    } finally {
      isApplyingRemoteRef.current = false;
    }
  }, []);

  const runSyncRef = useRef<
    (
      mode?: 'sync' | 'pull-only',
      overrideConfig?: CloudSyncLocalConfig,
    ) => Promise<BidirectionalSyncOutcome | null>
  >(async () => null);

  const scheduleTrailingSync = useCallback(() => {
    if (trailingTimerRef.current !== null) {
      cancelTimeout(trailingTimerRef.current);
    }
    trailingTimerRef.current = scheduleTimeout(() => {
      trailingTimerRef.current = null;
      if (!protectedQuizRef.current && !storageLockedRef.current) {
        void runSyncRef.current('sync');
      }
    }, TRAILING_SYNC_DELAY_MS);
  }, [cancelTimeout, scheduleTimeout]);

  /**
   * Safely folds a remote/merged cloud state (`remoteState` at `remoteRev`) into `playerRef.current`
   * when local mutations occurred after `capturedEpoch` (either mid-flight or during a protected quiz).
   * Preserves ALL remote changes AND exact post-capture PN-Counter local deltas without ever erasing either side.
   */
  const foldDeferredOrMidFlightMerge = useCallback(
    async (params: {
      remotePlayer: PlayerState;
      remoteConfig: CloudSyncLocalConfig;
      capturedEpoch: number;
      capturedVaultEpoch: number;
      capturedTokenDelta: number;
      capturedDustDelta: number;
      expectedConfigEpoch: number;
    }) => {
      const latestCfg = configRef.current;
      if (!latestCfg || configEpochRef.current !== params.expectedConfigEpoch) return;

      const { mergePlayerStates } = await import('../../core/stateMerge');
      if (unmountedRef.current || configEpochRef.current !== params.expectedConfigEpoch) return;

      const currentLatestCfg = configRef.current ?? latestCfg;
      const freshPostTokenDelta = currentLatestCfg.pendingTokenDelta - params.capturedTokenDelta;
      const freshPostDustDelta = currentLatestCfg.pendingStarDustDelta - params.capturedDustDelta;
      const freshPostVaultTouched = vaultTouchEpochRef.current !== params.capturedVaultEpoch;

      // Preserve any unpushed deltas already carried by a deferred pull-only merge (Pass-2 Bug #2)
      const baseTokenDelta = params.remoteConfig.hasLocalChanges
        ? params.remoteConfig.pendingTokenDelta
        : 0;
      const baseDustDelta = params.remoteConfig.hasLocalChanges
        ? params.remoteConfig.pendingStarDustDelta
        : 0;
      const baseVaultTouched = Boolean(
        params.remoteConfig.hasLocalChanges && params.remoteConfig.localVaultTouched,
      );

      const merged = mergePlayerStates(playerRef.current, params.remotePlayer, {
        economyMode: 'delta-over-incoming',
        localTokenDelta: freshPostTokenDelta,
        localStarDustDelta: freshPostDustDelta,
        trustIncomingVaultAndRoom: !freshPostVaultTouched,
      }).merged;

      applyRemoteImmediately(merged);
      commitConfig({
        ...currentLatestCfg,
        lastSyncedRev: params.remoteConfig.lastSyncedRev,
        lastSyncedAt: params.remoteConfig.lastSyncedAt,
        ...(params.remoteConfig.lastRemoteDeviceName
          ? { lastRemoteDeviceName: params.remoteConfig.lastRemoteDeviceName }
          : {}),
        ...(params.remoteConfig.lastRemoteUpdatedAt
          ? { lastRemoteUpdatedAt: params.remoteConfig.lastRemoteUpdatedAt }
          : {}),
        ...(params.remoteConfig.sheetUrl ? { sheetUrl: params.remoteConfig.sheetUrl } : {}),
        hasLocalChanges: true,
        localVaultTouched: baseVaultTouched || freshPostVaultTouched,
        pendingTokenDelta: baseTokenDelta + freshPostTokenDelta,
        pendingStarDustDelta: baseDustDelta + freshPostDustDelta,
        pendingMutationId: generateMutationId(),
      });
      if (!unmountedRef.current) {
        setStatus('idle');
        setStatusMessage('已合併新進度，即將自動補傳…');
      }
      scheduleTrailingSync();
    },
    [applyRemoteImmediately, commitConfig, playerRef, scheduleTrailingSync, unmountedRef],
  );

  // Flush any deferred remote state safely as soon as the child finishes/leaves an active quiz
  useEffect(() => {
    if (isProtectedQuizSession || !pendingRemoteRef.current) return;
    const queued = pendingRemoteRef.current;
    pendingRemoteRef.current = null;
    setHasPendingRemoteUpdate(false);

    if (configEpochRef.current !== queued.configEpoch) {
      return;
    }

    const mutatedDuringDefer =
      editEpochRef.current !== queued.capturedEpoch || queued.requiresTrailingPush;

    if (!mutatedDuringDefer) {
      commitConfig(queued.nextConfig);
      applyRemoteImmediately(queued.player);
      if (queued.nextConfig.hasLocalChanges) {
        setStatus('idle');
        setStatusMessage('已合併雲端進度，即將自動補傳本機變更…');
        scheduleTrailingSync();
      } else {
        setStatus('synced');
      }
      return;
    }

    void foldDeferredOrMidFlightMerge({
      remotePlayer: queued.player,
      remoteConfig: queued.nextConfig,
      capturedEpoch: queued.capturedEpoch,
      capturedVaultEpoch: queued.capturedVaultEpoch,
      capturedTokenDelta: queued.capturedTokenDelta,
      capturedDustDelta: queued.capturedDustDelta,
      expectedConfigEpoch: queued.configEpoch,
    });
  }, [
    applyRemoteImmediately,
    commitConfig,
    foldDeferredOrMidFlightMerge,
    isProtectedQuizSession,
    scheduleTrailingSync,
  ]);

  const runSync = useCallback(
    async (
      mode: 'sync' | 'pull-only' = 'sync',
      overrideConfig?: CloudSyncLocalConfig,
    ): Promise<BidirectionalSyncOutcome | null> => {
      if (storageLockedRef.current) {
        if (!unmountedRef.current) {
          setStatus('error');
          setLastError('本機存檔鎖定保護中，已暫停雲端同步以防覆蓋。');
        }
        return null;
      }
      const activeCfg = overrideConfig ?? configRef.current;
      if (!activeCfg || !activeCfg.enabled) return null;
      if (isNavigatorOffline()) {
        if (!unmountedRef.current) {
          setStatus('offline');
          setStatusMessage('目前離線，進度已安全存於本機，恢復連線後自動同步。');
        }
        return null;
      }
      if (inFlightRef.current) {
        if (overrideConfig) {
          // Explicit re-config / pairing while an older flight is winding down: queue and await it!
          return new Promise<BidirectionalSyncOutcome | null>((resolve) => {
            if (!queuedAfterFlightRef.current) {
              queuedAfterFlightRef.current = {
                mode,
                configEpoch: configEpochRef.current,
                resolveList: [resolve],
              };
            } else {
              queuedAfterFlightRef.current.mode = mode;
              queuedAfterFlightRef.current.configEpoch = configEpochRef.current;
              queuedAfterFlightRef.current.resolveList.push(resolve);
            }
          });
        }
        return null;
      }

      inFlightRef.current = true;
      const launchedConfigEpoch = configEpochRef.current;
      const launchedEpoch = editEpochRef.current;
      const launchedVaultEpoch = vaultTouchEpochRef.current;
      const launchedTokenDelta = activeCfg.pendingTokenDelta;
      const launchedDustDelta = activeCfg.pendingStarDustDelta;
      const launchedPlayer = playerRef.current;

      if (!unmountedRef.current) {
        setStatus('syncing');
        setLastError(null);
      }

      try {
        // Lazy-load cloudSync (and stateMerge) so disabled/boot users pay 0 KB in index chunk (Bug #10)
        const { executeBidirectionalCloudSync } = await import('../../core/cloudSync');
        if (unmountedRef.current || configEpochRef.current !== launchedConfigEpoch) {
          return null;
        }

        const outcome = await executeBidirectionalCloudSync({
          config: activeCfg,
          localPlayer: launchedPlayer,
          mode,
          fetchImpl: fetchImplRef.current,
        });

        // Strict config-epoch guard: if user disabled/cleared/re-paired during flight, discard completely! (Bug #4)
        if (unmountedRef.current || configEpochRef.current !== launchedConfigEpoch) {
          return null;
        }

        if (!outcome.ok) {
          // Only persist mutationId from failed push if NO newer local edit happened during flight (Pass-2 Bug #3 Case A)
          if (
            outcome.nextConfig.pendingMutationId &&
            configRef.current &&
            editEpochRef.current === launchedEpoch
          ) {
            commitConfig({
              ...configRef.current,
              pendingMutationId: outcome.nextConfig.pendingMutationId,
            });
          }
          setStatus('error');
          setLastError(outcome.message);
          setStatusMessage(outcome.message);
          return outcome;
        }

        const localEditedDuringFlight = editEpochRef.current !== launchedEpoch;

        if (localEditedDuringFlight) {
          const latestCfg = configRef.current ?? activeCfg;
          if (outcome.action === 'pushed') {
            // Pure push succeeded with zero remote content missed: preserve only post-launch local deltas
            commitConfig({
              ...latestCfg,
              lastSyncedRev: outcome.nextConfig.lastSyncedRev,
              lastSyncedAt: outcome.nextConfig.lastSyncedAt,
              lastRemoteDeviceName: outcome.nextConfig.lastRemoteDeviceName,
              lastRemoteUpdatedAt: outcome.nextConfig.lastRemoteUpdatedAt,
              ...(outcome.nextConfig.sheetUrl ? { sheetUrl: outcome.nextConfig.sheetUrl } : {}),
              hasLocalChanges: true,
              localVaultTouched: vaultTouchEpochRef.current !== launchedVaultEpoch,
              pendingTokenDelta: latestCfg.pendingTokenDelta - launchedTokenDelta,
              pendingStarDustDelta: latestCfg.pendingStarDustDelta - launchedDustDelta,
              pendingMutationId: generateMutationId(),
            });
            setStatus('idle');
            setStatusMessage('偵測到新進度，即將自動補傳…');
            scheduleTrailingSync();
            return outcome;
          }

          if (outcome.action === 'merged-and-pushed' && outcome.nextPlayer) {
            // Bug #1 fix: outcome.nextPlayer contains remote changes committed at outcome.nextConfig.lastSyncedRev.
            // Always capture THIS flight's own baseline (never inherit prevDef, Pass-2 Bug #1).
            if (protectedQuizRef.current) {
              pendingRemoteRef.current = {
                player: outcome.nextPlayer,
                nextConfig: outcome.nextConfig,
                capturedEpoch: launchedEpoch,
                capturedVaultEpoch: launchedVaultEpoch,
                capturedTokenDelta: launchedTokenDelta,
                capturedDustDelta: launchedDustDelta,
                requiresTrailingPush: true,
                configEpoch: launchedConfigEpoch,
              };
              setHasPendingRemoteUpdate(true);
              setStatus('idle');
              return outcome;
            }
            await foldDeferredOrMidFlightMerge({
              remotePlayer: outcome.nextPlayer,
              remoteConfig: outcome.nextConfig,
              capturedEpoch: launchedEpoch,
              capturedVaultEpoch: launchedVaultEpoch,
              capturedTokenDelta: launchedTokenDelta,
              capturedDustDelta: launchedDustDelta,
              expectedConfigEpoch: launchedConfigEpoch,
            });
            return outcome;
          }

          // Racing fast-forward / noop while local mutated: do NOT advance lastSyncedRev or clobber local;
          // let trailing sync conflict-merge cleanly against server rev.
          commitConfig({
            ...latestCfg,
            ...(outcome.nextConfig.sheetUrl ? { sheetUrl: outcome.nextConfig.sheetUrl } : {}),
            hasLocalChanges: true,
          });
          setStatus('idle');
          setStatusMessage('偵測到新進度，即將自動補傳…');
          scheduleTrailingSync();
          return outcome;
        }

        // No mid-flight local mutations:
        if (outcome.nextPlayer) {
          if (protectedQuizRef.current) {
            // Always record THIS flight's own baseline — outcome.nextPlayer already folded all edits up to launchedEpoch (Pass-2 Bug #1)
            pendingRemoteRef.current = {
              player: outcome.nextPlayer,
              nextConfig: outcome.nextConfig,
              capturedEpoch: launchedEpoch,
              capturedVaultEpoch: launchedVaultEpoch,
              capturedTokenDelta: launchedTokenDelta,
              capturedDustDelta: launchedDustDelta,
              requiresTrailingPush: false,
              configEpoch: launchedConfigEpoch,
            };
            setHasPendingRemoteUpdate(true);
            setStatus('synced');
            setLastError(null);
            setStatusMessage('已收到雲端更新，測驗結束後將自動套用。');
            return outcome;
          }
          commitConfig(outcome.nextConfig);
          applyRemoteImmediately(outcome.nextPlayer);
        } else {
          commitConfig(outcome.nextConfig);
        }

        setStatus('synced');
        setLastError(null);
        setStatusMessage(outcome.message);
        return outcome;
      } finally {
        inFlightRef.current = false;
        const queued = queuedAfterFlightRef.current;
        if (queued) {
          queuedAfterFlightRef.current = null;
          if (
            unmountedRef.current ||
            configEpochRef.current !== queued.configEpoch ||
            !configRef.current?.enabled
          ) {
            for (const resolve of queued.resolveList) resolve(null);
          } else {
            void runSyncRef.current(queued.mode, configRef.current).then((res) => {
              for (const resolve of queued.resolveList) resolve(res);
            });
          }
        }
      }
    },
    [
      applyRemoteImmediately,
      commitConfig,
      foldDeferredOrMidFlightMerge,
      playerRef,
      scheduleTrailingSync,
      unmountedRef,
    ],
  );
  runSyncRef.current = runSync;

  const notifyLocalPlayerMutation = useCallback(
    (prev: PlayerState, next: PlayerState) => {
      if (isApplyingRemoteRef.current) return;
      if (prev === next) return;
      if (storageLockedRef.current) return;
      const current = configRef.current;
      if (!current || !current.enabled) return;

      editEpochRef.current += 1;
      const tokenDiff = next.tokens - prev.tokens;
      const dustDiff = (next.starDust ?? 0) - (prev.starDust ?? 0);
      const vaultChanged = didTouchVaultOrRoom(prev, next);
      if (vaultChanged) {
        vaultTouchEpochRef.current += 1;
      }

      const updated: CloudSyncLocalConfig = {
        ...current,
        hasLocalChanges: true,
        localVaultTouched: current.localVaultTouched || vaultChanged,
        pendingTokenDelta: current.pendingTokenDelta + tokenDiff,
        pendingStarDustDelta: current.pendingStarDustDelta + dustDiff,
        pendingMutationId: generateMutationId(),
      };
      commitConfig(updated);

      if (!updated.autoSync) return;
      if (isNavigatorOffline()) {
        if (!unmountedRef.current) {
          setStatus('offline');
          setStatusMessage('目前離線，進度已暫存於本機，恢復連線後自動上傳。');
        }
        return;
      }

      if (debounceTimerRef.current !== null) {
        cancelTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = scheduleTimeout(() => {
        debounceTimerRef.current = null;
        if (!protectedQuizRef.current && !storageLockedRef.current) {
          void runSyncRef.current('sync');
        }
      }, AUTO_PUSH_DEBOUNCE_MS);
    },
    [cancelTimeout, commitConfig, scheduleTimeout, unmountedRef],
  );

  // When a quiz ends and we have pending auto-push changes (and no deferred remote waiting to flush), flush them smoothly
  useEffect(() => {
    if (isProtectedQuizSession || storageLocked || pendingRemoteRef.current) return;
    const current = configRef.current;
    if (!current || !current.enabled || !current.autoSync || !current.hasLocalChanges) return;
    if (isNavigatorOffline()) return;
    if (debounceTimerRef.current !== null) {
      cancelTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = scheduleTimeout(() => {
      debounceTimerRef.current = null;
      void runSyncRef.current('sync');
    }, TRAILING_SYNC_DELAY_MS);
  }, [cancelTimeout, isProtectedQuizSession, scheduleTimeout, storageLocked]);

  // Initial boot pull/sync + visibilitychange & online/offline listeners
  useEffect(() => {
    const bootTimer = scheduleTimeout(() => {
      if (storageLockedRef.current) return;
      const current = configRef.current;
      if (!current || !current.enabled || !current.autoSync) return;
      lastAutoPullMsRef.current = Date.now();
      void runSyncRef.current(current.hasLocalChanges ? 'sync' : 'pull-only');
    }, INITIAL_BOOT_PULL_DELAY_MS);

    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return () => cancelTimeout(bootTimer);
    }

    const handleVisibility = () => {
      if (document.visibilityState !== 'visible' || storageLockedRef.current) return;
      const current = configRef.current;
      if (!current || !current.enabled || !current.autoSync) return;
      const nowMs = Date.now();
      if (nowMs - lastAutoPullMsRef.current < VISIBILITY_PULL_THROTTLE_MS && !current.hasLocalChanges) {
        return;
      }
      lastAutoPullMsRef.current = nowMs;
      void runSyncRef.current(current.hasLocalChanges ? 'sync' : 'pull-only');
    };

    const handleOnline = () => {
      if (storageLockedRef.current) return;
      const current = configRef.current;
      if (!current || !current.enabled) return;
      setStatus('idle');
      if (current.autoSync) {
        lastAutoPullMsRef.current = Date.now();
        void runSyncRef.current('sync');
      }
    };

    const handleOffline = () => {
      const current = configRef.current;
      if (!current || !current.enabled) return;
      setStatus('offline');
      setStatusMessage('網路中斷，進度將先存於本機，連線後自動同步。');
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      cancelTimeout(bootTimer);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [cancelTimeout, scheduleTimeout]);

  const saveAndEnableConfig = useCallback(
    async (
      next: CloudSyncLocalConfig,
      opts?: { syncImmediately?: boolean; unlockStorage?: boolean },
    ): Promise<BidirectionalSyncOutcome | null> => {
      if (opts?.unlockStorage) {
        storageLockedRef.current = false;
      }
      configEpochRef.current += 1;
      pendingRemoteRef.current = null;
      setHasPendingRemoteUpdate(false);
      commitConfig(next);
      if (!next.enabled) {
        if (debounceTimerRef.current !== null) {
          cancelTimeout(debounceTimerRef.current);
          debounceTimerRef.current = null;
        }
        if (trailingTimerRef.current !== null) {
          cancelTimeout(trailingTimerRef.current);
          trailingTimerRef.current = null;
        }
        if (queuedAfterFlightRef.current) {
          const pending = queuedAfterFlightRef.current;
          queuedAfterFlightRef.current = null;
          for (const resolve of pending.resolveList) resolve(null);
        }
        setStatus('disabled');
        setLastError(null);
        setStatusMessage('已暫停家庭雲端同步。');
        return null;
      }
      setStatus(isNavigatorOffline() ? 'offline' : 'idle');
      setLastError(null);
      if (opts?.syncImmediately !== false) {
        return runSyncRef.current('sync', next);
      }
      return null;
    },
    [cancelTimeout, commitConfig],
  );

  const updateConfigPatch = useCallback(
    (patch: Partial<CloudSyncLocalConfig>) => {
      const current = configRef.current;
      if (!current) return;
      if (
        patch.endpointUrl !== undefined ||
        patch.secret !== undefined ||
        patch.enabled !== undefined ||
        patch.lastSyncedRev === 0
      ) {
        configEpochRef.current += 1;
        pendingRemoteRef.current = null;
        setHasPendingRemoteUpdate(false);
      }
      const merged: CloudSyncLocalConfig = {
        ...current,
        ...patch,
      };
      commitConfig(merged);
      if (!merged.enabled) {
        setStatus('disabled');
      } else if (status === 'disabled') {
        setStatus(isNavigatorOffline() ? 'offline' : 'idle');
      }
    },
    [commitConfig, status],
  );

  const disableSync = useCallback(
    (clearCredentials = false) => {
      configEpochRef.current += 1;
      if (debounceTimerRef.current !== null) {
        cancelTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      if (trailingTimerRef.current !== null) {
        cancelTimeout(trailingTimerRef.current);
        trailingTimerRef.current = null;
      }
      pendingRemoteRef.current = null;
      if (queuedAfterFlightRef.current) {
        const pending = queuedAfterFlightRef.current;
        queuedAfterFlightRef.current = null;
        for (const resolve of pending.resolveList) resolve(null);
      }
      setHasPendingRemoteUpdate(false);
      if (clearCredentials || !configRef.current) {
        commitConfig(null);
        setStatus('disabled');
        setLastError(null);
        setStatusMessage('已清除本機家庭雲端同步憑證（不影響本機學習進度）。');
        return;
      }
      commitConfig({ ...configRef.current, enabled: false });
      setStatus('disabled');
      setLastError(null);
      setStatusMessage('已暫停雲端同步。');
    },
    [cancelTimeout, commitConfig],
  );

  const syncNow = useCallback(
    (mode: 'sync' | 'pull-only' = 'sync') => runSyncRef.current(mode),
    [],
  );

  return {
    cloudSync: {
      config,
      status,
      statusMessage,
      lastError,
      hasPendingRemoteUpdate,
      syncNow,
      saveAndEnableConfig,
      updateConfigPatch,
      disableSync,
    },
    notifyLocalPlayerMutation,
  };
}
