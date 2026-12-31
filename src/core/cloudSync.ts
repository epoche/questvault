import type { CloudSyncLocalConfig } from './cloudSyncConfig';
import {
  generateMutationId,
  sanitizeCloudSyncSecret,
  sanitizeDeviceName,
} from './cloudSyncConfig';
import { buildDailyProgressDigest, type DailyProgressDigest } from './dailyProgressDigest';
import {
  exportPlayerStateCompactJson,
  importPlayerStateJson,
  mergePreservedLocalSecurity,
} from './repository';
import { mergePlayerStates } from './stateMerge';
import type { PlayerState } from './types';
import { sanitizeWebhookUrl } from './weeklyReportConfig';

export const CLOUD_SYNC_TIMEOUT_MS = 15_000;
const MAX_CONFLICT_RETRIES = 2;

export interface CloudPingResult {
  ok: boolean;
  message: string;
  rev?: number;
  updatedAt?: string;
  updatedByDevice?: string;
  hasData?: boolean;
  sheetUrl?: string;
  scriptVersion?: number;
}

export type CloudPullResult =
  | {
      ok: true;
      status: 'empty';
      rev: 0;
      sheetUrl?: string;
    }
  | {
      ok: true;
      status: 'unchanged';
      rev: number;
      updatedAt?: string;
      updatedByDevice?: string;
      sheetUrl?: string;
    }
  | {
      ok: true;
      status: 'updated';
      rev: number;
      updatedAt?: string;
      updatedByDevice?: string;
      state: PlayerState;
      sheetUrl?: string;
    }
  | {
      ok: false;
      error: string;
    };

export type CloudPushResult =
  | {
      ok: true;
      rev: number;
      updatedAt?: string;
      updatedByDevice?: string;
      sheetUrl?: string;
      idempotent?: boolean;
      remoteState?: PlayerState;
    }
  | {
      ok: false;
      conflict: true;
      rev: number;
      updatedAt?: string;
      updatedByDevice?: string;
      remoteState: PlayerState;
      sheetUrl?: string;
    }
  | {
      ok: false;
      conflict?: false;
      error: string;
    };

async function postCloudJson(
  endpointUrl: string,
  payload: Record<string, unknown>,
  fetchImpl: typeof fetch = fetch,
): Promise<{ ok: true; data: Record<string, unknown> } | { ok: false; error: string }> {
  const safeUrl = sanitizeWebhookUrl(endpointUrl);
  if (!safeUrl) {
    return {
      ok: false,
      error: '同步端點網址格式不正確，須為 https:// 開頭的正式網址。',
    };
  }
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), CLOUD_SYNC_TIMEOUT_MS);
  try {
    // Use text/plain;charset=utf-8 to avoid CORS OPTIONS preflight rejected by Google Apps Script
    const res = await fetchImpl(safeUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      redirect: 'follow',
      signal: controller.signal,
    });
    const rawText = await res.text().catch(() => '');
    if (!res.ok) {
      return {
        ok: false,
        error: `雲端同步服務回傳錯誤（HTTP ${res.status}），請確認 Apps Script 已部署為「任何人皆可存取」。`,
      };
    }
    if (!rawText.trim()) {
      return {
        ok: false,
        error: '雲端同步服務回傳空白內容，請確認貼上的程式碼為「家庭雲端同步整合版」。',
      };
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      return {
        ok: false,
        error:
          '雲端同步服務未回傳 JSON（常見原因：Apps Script 尚未授權或部署權限未選「任何人」）。',
      };
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: '雲端回應格式異常，請重新確認部署網址。' };
    }
    return { ok: true, data: parsed as Record<string, unknown> };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return { ok: false, error: '雲端同步逾時（超過 15 秒），稍後將自動重試。' };
    }
    return {
      ok: false,
      error: '無法連線至家庭雲端同步站，請確認網路連線與 Apps Script 部署權限。',
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function pingCloudSync(
  endpointUrl: string,
  secret: string,
  fetchImpl: typeof fetch = fetch,
): Promise<CloudPingResult> {
  const cleanSecret = sanitizeCloudSyncSecret(secret);
  if (!cleanSecret) {
    return { ok: false, message: '同步密鑰格式須為 16～64 碼英數、底線或連字號。' };
  }
  const resp = await postCloudJson(endpointUrl, { action: 'ping', secret: cleanSecret }, fetchImpl);
  if (!resp.ok) return { ok: false, message: resp.error };
  const d = resp.data;
  if (d.ok !== true) {
    return {
      ok: false,
      message:
        typeof d.error === 'string' && d.error.trim()
          ? `連線驗證失敗：${d.error}`
          : '連線驗證失敗，請確認密鑰與 Apps Script 程式碼一致。',
    };
  }
  const rev = typeof d.rev === 'number' && Number.isFinite(d.rev) ? Math.max(0, Math.floor(d.rev)) : 0;
  const sheetUrl = sanitizeWebhookUrl(d.sheetUrl);
  const updatedAt = typeof d.updatedAt === 'string' ? d.updatedAt : undefined;
  const updatedByDevice = typeof d.updatedByDevice === 'string' ? d.updatedByDevice : undefined;
  const hasData = Boolean(d.hasData || rev > 0);
  const scriptVersion =
    typeof d.scriptVersion === 'number' && Number.isFinite(d.scriptVersion)
      ? d.scriptVersion
      : undefined;
  return {
    ok: true,
    rev,
    hasData,
    ...(updatedAt ? { updatedAt } : {}),
    ...(updatedByDevice ? { updatedByDevice } : {}),
    ...(sheetUrl ? { sheetUrl } : {}),
    ...(scriptVersion !== undefined ? { scriptVersion } : {}),
    message: hasData
      ? `✅ 連線成功！雲端已有存檔（版本 #${rev}${updatedByDevice ? ` · 來源：${updatedByDevice}` : ''}）。`
      : '✅ 連線成功！雲端資料夾已就緒，首次同步將自動上傳目前進度。',
  };
}

export async function pullCloudSync(
  endpointUrl: string,
  secret: string,
  opts?: { ifNoneMatchRev?: number },
  fetchImpl: typeof fetch = fetch,
): Promise<CloudPullResult> {
  const cleanSecret = sanitizeCloudSyncSecret(secret);
  if (!cleanSecret) {
    return { ok: false, error: '同步密鑰格式不正確。' };
  }
  const resp = await postCloudJson(
    endpointUrl,
    {
      action: 'pull',
      secret: cleanSecret,
      ...(opts?.ifNoneMatchRev && opts.ifNoneMatchRev > 0
        ? { ifNoneMatchRev: Math.floor(opts.ifNoneMatchRev) }
        : {}),
    },
    fetchImpl,
  );
  if (!resp.ok) return { ok: false, error: resp.error };
  const d = resp.data;
  if (d.ok !== true) {
    return {
      ok: false,
      error: typeof d.error === 'string' && d.error.trim() ? d.error : '拉取雲端進度失敗。',
    };
  }
  const sheetUrl = sanitizeWebhookUrl(d.sheetUrl);
  const rev = typeof d.rev === 'number' && Number.isFinite(d.rev) ? Math.max(0, Math.floor(d.rev)) : 0;
  const updatedAt = typeof d.updatedAt === 'string' ? d.updatedAt : undefined;
  const updatedByDevice = typeof d.updatedByDevice === 'string' ? d.updatedByDevice : undefined;

  if (d.empty === true || rev === 0) {
    return { ok: true, status: 'empty', rev: 0, ...(sheetUrl ? { sheetUrl } : {}) };
  }
  if (d.unchanged === true) {
    return {
      ok: true,
      status: 'unchanged',
      rev,
      ...(updatedAt ? { updatedAt } : {}),
      ...(updatedByDevice ? { updatedByDevice } : {}),
      ...(sheetUrl ? { sheetUrl } : {}),
    };
  }
  const stateJson = typeof d.stateJson === 'string' ? d.stateJson : '';
  if (!stateJson) {
    return { ok: false, error: '雲端存檔內容為空，已保留本機進度。' };
  }
  const imported = importPlayerStateJson(stateJson);
  if (!imported.ok) {
    return { ok: false, error: `雲端存檔格式無法讀取：${imported.error}` };
  }
  return {
    ok: true,
    status: 'updated',
    rev,
    ...(updatedAt ? { updatedAt } : {}),
    ...(updatedByDevice ? { updatedByDevice } : {}),
    state: imported.state,
    ...(sheetUrl ? { sheetUrl } : {}),
  };
}

export async function pushCloudSync(
  endpointUrl: string,
  secret: string,
  params: {
    baseRev: number;
    state: PlayerState;
    deviceName: string;
    mutationId?: string;
    force?: boolean;
    now?: Date;
    dailySummary?: DailyProgressDigest;
  },
  fetchImpl: typeof fetch = fetch,
): Promise<CloudPushResult> {
  const cleanSecret = sanitizeCloudSyncSecret(secret);
  if (!cleanSecret) {
    return { ok: false, error: '同步密鑰格式不正確。' };
  }
  const now = params.now ?? new Date();
  // exportPlayerStateCompactJson strips parentPinHash, parentRecoveryHash, webhookUrl & webhookSecret
  const stateJson = exportPlayerStateCompactJson(params.state);
  const dailySummary = params.dailySummary ?? buildDailyProgressDigest(params.state, now);

  const resp = await postCloudJson(
    endpointUrl,
    {
      action: 'push',
      secret: cleanSecret,
      baseRev: Math.max(0, Math.floor(params.baseRev)),
      deviceName: sanitizeDeviceName(params.deviceName, 'QuestVault 裝置'),
      ...(params.mutationId ? { mutationId: params.mutationId } : {}),
      ...(params.force ? { force: true } : {}),
      stateJson,
      dailySummary,
    },
    fetchImpl,
  );
  if (!resp.ok) return { ok: false, error: resp.error };
  const d = resp.data;
  const sheetUrl = sanitizeWebhookUrl(d.sheetUrl);
  const rev = typeof d.rev === 'number' && Number.isFinite(d.rev) ? Math.max(0, Math.floor(d.rev)) : 0;
  const updatedAt = typeof d.updatedAt === 'string' ? d.updatedAt : undefined;
  const updatedByDevice = typeof d.updatedByDevice === 'string' ? d.updatedByDevice : undefined;

  if (d.ok === true) {
    let idempotentRemoteState: PlayerState | undefined;
    if (d.idempotent === true && typeof d.stateJson === 'string' && d.stateJson.trim()) {
      const parsed = importPlayerStateJson(d.stateJson);
      if (parsed.ok) {
        idempotentRemoteState = parsed.state;
      }
    }
    return {
      ok: true,
      rev,
      ...(updatedAt ? { updatedAt } : {}),
      ...(updatedByDevice ? { updatedByDevice } : {}),
      ...(sheetUrl ? { sheetUrl } : {}),
      ...(d.idempotent === true ? { idempotent: true } : {}),
      ...(idempotentRemoteState ? { remoteState: idempotentRemoteState } : {}),
    };
  }
  if (d.conflict === true && typeof d.stateJson === 'string') {
    const parsedRemote = importPlayerStateJson(d.stateJson);
    if (parsedRemote.ok) {
      return {
        ok: false,
        conflict: true,
        rev,
        ...(updatedAt ? { updatedAt } : {}),
        ...(updatedByDevice ? { updatedByDevice } : {}),
        remoteState: parsedRemote.state,
        ...(sheetUrl ? { sheetUrl } : {}),
      };
    }
  }
  return {
    ok: false,
    error: typeof d.error === 'string' && d.error.trim() ? d.error : '上傳雲端進度失敗。',
  };
}

/** Heuristic: determines whether a local PlayerState is still a pristine blank starter save. */
export function isBlankStarterPlayerState(player: PlayerState): boolean {
  return (
    player.runHistory.length === 0 &&
    player.completedQuestSetIds.length === 0 &&
    Object.keys(player.vault).length <= 1 &&
    (player.externalCourses?.length ?? 0) === 0 &&
    Object.keys(player.weeklySchedules ?? {}).length === 0 &&
    player.customWordSets.length === 0 &&
    (player.customSpellingSets?.length ?? 0) === 0 &&
    player.writingLog.length === 0
  );
}

export interface BidirectionalSyncInput {
  config: CloudSyncLocalConfig;
  localPlayer: PlayerState;
  mode: 'pull-only' | 'sync';
  now?: Date;
  fetchImpl?: typeof fetch;
}

export interface BidirectionalSyncOutcome {
  ok: boolean;
  action: 'noop' | 'fast-forward' | 'pushed' | 'merged-and-pushed' | 'error';
  nextConfig: CloudSyncLocalConfig;
  nextPlayer?: PlayerState;
  message: string;
}

function clearPendingFields(cfg: CloudSyncLocalConfig): CloudSyncLocalConfig {
  const next: CloudSyncLocalConfig = {
    ...cfg,
    hasLocalChanges: false,
    localVaultTouched: false,
    pendingTokenDelta: 0,
    pendingStarDustDelta: 0,
  };
  delete next.pendingMutationId;
  return next;
}

/**
 * Deterministic bidirectional sync state machine:
 * 1. Fresh/unmodified device (`!hasLocalChanges` or `mode === 'pull-only'`):
 *    Calls `pull(ifNoneMatchRev)`. If cloud is newer:
 *    - If local has NO unsynced changes and is aligned (or blank starter), performs a clean Fast-Forward mirror
 *      (preserving local device PIN/webhook secrets) with zero token inflation.
 *    - If local DOES have unsynced changes (or unpaired local progress), safely merges using PN-Counter delta
 *      (when `lastSyncedRev > 0`) or standard smart merge (when `lastSyncedRev === 0`), preserving exact remaining deltas!
 * 2. Locally modified device (`hasLocalChanges && mode === 'sync'`):
 *    Calls `push(baseRev: lastSyncedRev, mutationId)` (idempotent on timeout retries!).
 *    On optimistic-lock conflict (`conflict: true`), resolves using `mergePlayerStates` with exact PN-Counter
 *    token/starDust deltas (when `lastSyncedRev > 0`) and `trustIncomingVaultAndRoom` (when local didn't touch vault/room),
 *    then retries up to 2 times with a fresh mutationId.
 */
export async function executeBidirectionalCloudSync(
  input: BidirectionalSyncInput,
): Promise<BidirectionalSyncOutcome> {
  const { config, localPlayer, mode, fetchImpl = fetch } = input;
  const now = input.now ?? new Date();
  const nowIso = now.toISOString();

  // Path A: Pull / Fast-Forward (or initial alignment when lastSyncedRev === 0 on a blank device)
  const shouldPullFirst =
    mode === 'pull-only' ||
    !config.hasLocalChanges ||
    (config.lastSyncedRev === 0 && isBlankStarterPlayerState(localPlayer));

  if (shouldPullFirst) {
    const pullRes = await pullCloudSync(
      config.endpointUrl,
      config.secret,
      { ifNoneMatchRev: config.lastSyncedRev > 0 ? config.lastSyncedRev : undefined },
      fetchImpl,
    );
    if (!pullRes.ok) {
      return { ok: false, action: 'error', nextConfig: config, message: pullRes.error };
    }

    if (pullRes.status === 'unchanged') {
      return {
        ok: true,
        action: 'noop',
        nextConfig: {
          ...config,
          lastSyncedRev: pullRes.rev,
          lastSyncedAt: nowIso,
          ...(pullRes.updatedByDevice ? { lastRemoteDeviceName: pullRes.updatedByDevice } : {}),
          ...(pullRes.updatedAt ? { lastRemoteUpdatedAt: pullRes.updatedAt } : {}),
          ...(pullRes.sheetUrl ? { sheetUrl: pullRes.sheetUrl } : {}),
        },
        message: '目前已是雲端最新進度。',
      };
    }

    if (pullRes.status === 'empty') {
      if (mode === 'sync' && (!isBlankStarterPlayerState(localPlayer) || config.deviceRole === 'child-primary')) {
        const seedMutationId = config.pendingMutationId ?? generateMutationId();
        const seedRes = await pushCloudSync(
          config.endpointUrl,
          config.secret,
          {
            baseRev: 0,
            state: localPlayer,
            deviceName: config.deviceName,
            mutationId: seedMutationId,
            now,
          },
          fetchImpl,
        );
        if (seedRes.ok) {
          return {
            ok: true,
            action: 'pushed',
            nextConfig: clearPendingFields({
              ...config,
              lastSyncedRev: seedRes.rev,
              lastSyncedAt: nowIso,
              lastRemoteDeviceName: config.deviceName,
              lastRemoteUpdatedAt: seedRes.updatedAt ?? nowIso,
              ...(seedRes.sheetUrl ? { sheetUrl: seedRes.sheetUrl } : {}),
            }),
            message: `已將目前進度上傳至家庭雲端（版本 #${seedRes.rev}）。`,
          };
        }
        return {
          ok: false,
          action: 'error',
          nextConfig: { ...config, pendingMutationId: seedMutationId },
          message: seedRes.conflict ? '雲端剛有其他裝置上傳，請再按一次立即同步。' : seedRes.error,
        };
      }
      return {
        ok: true,
        action: 'noop',
        nextConfig: {
          ...config,
          lastSyncedAt: nowIso,
          ...(pullRes.sheetUrl ? { sheetUrl: pullRes.sheetUrl } : {}),
        },
        message: '雲端目前尚無存檔，請先在孩子主力裝置開啟同步上傳一次。',
      };
    }

    // pullRes.status === 'updated':
    // Never silently clobber unsynced local changes OR non-blank unpaired local progress!
    const hasUnsyncedOrUnpairedLocal =
      config.hasLocalChanges ||
      (config.lastSyncedRev === 0 && !isBlankStarterPlayerState(localPlayer));

    if (hasUnsyncedOrUnpairedLocal) {
      const useExactDelta = config.lastSyncedRev > 0;
      const merged = mergePlayerStates(
        localPlayer,
        pullRes.state,
        useExactDelta
          ? {
              economyMode: 'delta-over-incoming',
              localTokenDelta: config.pendingTokenDelta,
              localStarDustDelta: config.pendingStarDustDelta,
              trustIncomingVaultAndRoom: !config.localVaultTouched,
            }
          : undefined,
      ).merged;

      const deltaTokensVsRemote = merged.tokens - pullRes.state.tokens;
      const deltaDustVsRemote = (merged.starDust ?? 0) - (pullRes.state.starDust ?? 0);

      if (mode === 'pull-only') {
        return {
          ok: true,
          action: 'fast-forward',
          nextPlayer: merged,
          nextConfig: {
            ...config,
            lastSyncedRev: pullRes.rev,
            lastSyncedAt: nowIso,
            ...(pullRes.updatedByDevice ? { lastRemoteDeviceName: pullRes.updatedByDevice } : {}),
            ...(pullRes.updatedAt ? { lastRemoteUpdatedAt: pullRes.updatedAt } : {}),
            hasLocalChanges: true,
            localVaultTouched: config.lastSyncedRev === 0 ? true : config.localVaultTouched,
            pendingTokenDelta: deltaTokensVsRemote,
            pendingStarDustDelta: deltaDustVsRemote,
            pendingMutationId: generateMutationId(),
            ...(pullRes.sheetUrl ? { sheetUrl: pullRes.sheetUrl } : {}),
          },
          message: `已將本機與雲端版本 #${pullRes.rev} 智慧合併。`,
        };
      }

      const mergePushMutationId = generateMutationId();
      const pushMerged = await pushCloudSync(
        config.endpointUrl,
        config.secret,
        {
          baseRev: pullRes.rev,
          state: merged,
          deviceName: config.deviceName,
          mutationId: mergePushMutationId,
          now,
        },
        fetchImpl,
      );
      if (pushMerged.ok) {
        return {
          ok: true,
          action: 'merged-and-pushed',
          nextPlayer: merged,
          nextConfig: clearPendingFields({
            ...config,
            lastSyncedRev: pushMerged.rev,
            lastSyncedAt: nowIso,
            lastRemoteDeviceName: config.deviceName,
            lastRemoteUpdatedAt: pushMerged.updatedAt ?? nowIso,
            ...(pushMerged.sheetUrl ? { sheetUrl: pushMerged.sheetUrl } : {}),
          }),
          message: `首次配對完成：已智慧合併雙邊進度並更新至雲端版本 #${pushMerged.rev}。`,
        };
      }
      return {
        ok: false,
        action: 'error',
        nextConfig: {
          ...config,
          pendingMutationId: mergePushMutationId,
        },
        message: pushMerged.conflict ? '同步碰撞，請稍後再試一次。' : pushMerged.error,
      };
    }

    // Clean Fast-Forward mirror (preserves local device PIN & private webhook secrets!)
    const fastForwarded = mergePreservedLocalSecurity(localPlayer, pullRes.state);
    return {
      ok: true,
      action: 'fast-forward',
      nextPlayer: fastForwarded,
      nextConfig: clearPendingFields({
        ...config,
        lastSyncedRev: pullRes.rev,
        lastSyncedAt: nowIso,
        ...(pullRes.updatedByDevice ? { lastRemoteDeviceName: pullRes.updatedByDevice } : {}),
        ...(pullRes.updatedAt ? { lastRemoteUpdatedAt: pullRes.updatedAt } : {}),
        ...(pullRes.sheetUrl ? { sheetUrl: pullRes.sheetUrl } : {}),
      }),
      message: `已拉取雲端最新進度（版本 #${pullRes.rev}${pullRes.updatedByDevice ? ` · 來自 ${pullRes.updatedByDevice}` : ''}）。`,
    };
  }

  // Path B: Push local changes with optimistic concurrency, idempotency token, & PN-Counter conflict retry
  let currentState = localPlayer;
  let currentBaseRev = config.lastSyncedRev;
  let currentMutationId = config.pendingMutationId ?? generateMutationId();
  let didMerge = false;
  let latestSheetUrl = config.sheetUrl;

  for (let attempt = 0; attempt <= MAX_CONFLICT_RETRIES; attempt += 1) {
    const pushRes = await pushCloudSync(
      config.endpointUrl,
      config.secret,
      {
        baseRev: currentBaseRev,
        state: currentState,
        deviceName: config.deviceName,
        mutationId: currentMutationId,
        now,
      },
      fetchImpl,
    );

    if (pushRes.ok) {
      const recoveredFromIdempotent = Boolean(pushRes.idempotent && pushRes.remoteState && !didMerge);
      const resolvedNextPlayer = didMerge
        ? currentState
        : recoveredFromIdempotent && pushRes.remoteState
          ? mergePreservedLocalSecurity(localPlayer, pushRes.remoteState)
          : undefined;
      const resolvedAction = didMerge || recoveredFromIdempotent ? 'merged-and-pushed' : 'pushed';
      return {
        ok: true,
        action: resolvedAction,
        ...(resolvedNextPlayer ? { nextPlayer: resolvedNextPlayer } : {}),
        nextConfig: clearPendingFields({
          ...config,
          lastSyncedRev: pushRes.rev,
          lastSyncedAt: nowIso,
          lastRemoteDeviceName: pushRes.updatedByDevice ?? config.deviceName,
          lastRemoteUpdatedAt: pushRes.updatedAt ?? nowIso,
          ...(pushRes.sheetUrl ?? latestSheetUrl
            ? { sheetUrl: pushRes.sheetUrl ?? latestSheetUrl }
            : {}),
        }),
        message:
          didMerge || recoveredFromIdempotent
            ? `已自動合併雙邊最新變更並同步至版本 #${pushRes.rev}。`
            : `已同步至家庭雲端（版本 #${pushRes.rev}）。`,
      };
    }

    if (!pushRes.conflict) {
      return {
        ok: false,
        action: 'error',
        nextConfig: {
          ...config,
          pendingMutationId: currentMutationId,
        },
        message: pushRes.error,
      };
    }

    if (pushRes.sheetUrl) latestSheetUrl = pushRes.sheetUrl;
    if (attempt >= MAX_CONFLICT_RETRIES) {
      return {
        ok: false,
        action: 'error',
        nextConfig: {
          ...config,
          pendingMutationId: currentMutationId,
        },
        message: '多台裝置同時寫入頻繁，請稍候幾秒再點「立即同步」。',
      };
    }

    // Resolve conflict cleanly using PN-Counter deltas relative to known ancestor (config.lastSyncedRev > 0)
    const useExactDelta = config.lastSyncedRev > 0;
    const mergedRes = mergePlayerStates(
      currentState,
      pushRes.remoteState,
      useExactDelta
        ? {
            economyMode: 'delta-over-incoming',
            localTokenDelta: config.pendingTokenDelta,
            localStarDustDelta: config.pendingStarDustDelta,
            trustIncomingVaultAndRoom: !config.localVaultTouched,
          }
        : undefined,
    );
    currentState = mergedRes.merged;
    currentBaseRev = pushRes.rev;
    currentMutationId = generateMutationId();
    didMerge = true;
  }

  return { ok: false, action: 'error', nextConfig: config, message: '同步未完成，請稍後再試。' };
}
