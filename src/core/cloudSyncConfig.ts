import type { KeyValueStorage } from './repository';
import { sanitizeWebhookUrl } from './weeklyReportConfig';

export const CLOUD_SYNC_STORAGE_KEY = 'questvault.cloudSync.v1';
export const CLOUD_PAIR_HASH_PREFIX = '#qv-pair=';
export const MAX_CLOUD_PAIR_HASH_LENGTH = 2048;

const CLOUD_SECRET_RE = /^[A-Za-z0-9_-]{16,64}$/;
const DEVICE_ID_RE = /^[A-Za-z0-9_-]{6,48}$/;
const MUTATION_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;
const TIMEZONE_RE = /^[A-Za-z0-9_/+.-]{2,64}$/;
// Allows only official Google Apps Script Web App deployments:
// - Personal Google account: https://script.google.com/macros/s/<deploymentId>/exec
// - Google Workspace domain: https://script.google.com/a/macros/<domain>/s/<deploymentId>/exec
const CLOUD_ENDPOINT_PATH_RE =
  /^\/(?:macros\/s\/|a\/macros\/[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+\/s\/)[A-Za-z0-9_-]{3,200}\/exec$/;
const GOOGLE_SHEET_PATH_RE = /^\/spreadsheets\/d\/[A-Za-z0-9_-]{4,160}(?:\/(?:edit|view)?)?$/;

export function sanitizeCloudSyncEndpointUrl(raw: unknown): string | undefined {
  const clean = sanitizeWebhookUrl(raw);
  if (!clean) return undefined;
  try {
    const parsed = new URL(clean);
    if (parsed.protocol !== 'https:') return undefined;
    if (parsed.port || parsed.username || parsed.password) return undefined;
    if (parsed.hostname.toLowerCase() !== 'script.google.com') return undefined;
    if (parsed.search || parsed.hash) return undefined;
    if (parsed.pathname.includes('..')) return undefined;
    if (!CLOUD_ENDPOINT_PATH_RE.test(parsed.pathname)) return undefined;
    return parsed.toString();
  } catch {
    return undefined;
  }
}

export function sanitizeGoogleSheetUrl(raw: unknown): string | undefined {
  const clean = sanitizeWebhookUrl(raw);
  if (!clean) return undefined;
  try {
    const parsed = new URL(clean);
    if (parsed.protocol !== 'https:') return undefined;
    if (parsed.port || parsed.username || parsed.password) return undefined;
    if (parsed.hostname.toLowerCase() !== 'docs.google.com') return undefined;
    if (parsed.search) return undefined;
    if (parsed.hash && !/^#gid=\d+$/.test(parsed.hash)) return undefined;
    if (parsed.pathname.includes('..')) return undefined;
    if (!GOOGLE_SHEET_PATH_RE.test(parsed.pathname)) return undefined;
    return parsed.toString();
  } catch {
    return undefined;
  }
}

export type CloudSyncDeviceRole = 'child-primary' | 'parent-remote';

export interface CloudSyncScriptOptions {
  enableDailySheet: boolean;
  enableDailyEmail: boolean;
  dailyDigestHour: number;
  notifyIfNoActivity: boolean;
  timeZone: string;
}

export interface CloudSyncLocalConfig {
  version: 1;
  enabled: boolean;
  endpointUrl: string;
  secret: string;
  deviceId: string;
  deviceName: string;
  deviceRole: CloudSyncDeviceRole;
  autoSync: boolean;
  /** On parent-remote devices, jump straight to Parent View when opening the app */
  startInParentView: boolean;
  /** Last revision number successfully aligned with the cloud (0 = never aligned yet) */
  lastSyncedRev: number;
  lastSyncedAt?: string;
  lastRemoteDeviceName?: string;
  lastRemoteUpdatedAt?: string;
  /** True when local PlayerState has unpushed edits since lastSyncedRev */
  hasLocalChanges: boolean;
  /** True when local edits modified vault, shinyVault, critterRoom, roomPresets, favorites, cozyLights, or equipped avatar */
  localVaultTouched: boolean;
  /** Net token change accumulated locally since lastSyncedRev (for exact PN-Counter conflict merge) */
  pendingTokenDelta: number;
  /** Net starDust change accumulated locally since lastSyncedRev (for exact PN-Counter conflict merge) */
  pendingStarDustDelta: number;
  /** Idempotency token for the current pending batch of local edits (prevents double-applying deltas on timeout retries) */
  pendingMutationId?: string;
  /** Optional Google Sheet URL returned by the unified Apps Script */
  sheetUrl?: string;
  scriptOptions?: CloudSyncScriptOptions;
}

export interface CloudPairingPayload {
  endpointUrl: string;
  secret: string;
  deviceRole: CloudSyncDeviceRole;
  deviceName: string;
}

export function detectBrowserTimeZone(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (typeof tz === 'string' && TIMEZONE_RE.test(tz.trim())) {
      return tz.trim();
    }
  } catch {
    // Fallback below
  }
  return 'America/Los_Angeles';
}

export function createDefaultScriptOptions(): CloudSyncScriptOptions {
  return {
    enableDailySheet: true,
    enableDailyEmail: true,
    dailyDigestHour: 21,
    notifyIfNoActivity: true,
    timeZone: detectBrowserTimeZone(),
  };
}

export function generateCloudSyncSecret(length = 32): string {
  const safeLen = Math.max(16, Math.min(64, Math.floor(length)));
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(safeLen);
    crypto.getRandomValues(bytes);
    let out = '';
    for (let i = 0; i < safeLen; i += 1) {
      out += alphabet[bytes[i] % alphabet.length];
    }
    return out;
  }
  let out = '';
  for (let i = 0; i < safeLen; i += 1) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

export function generateDeviceId(): string {
  return `dev_${generateCloudSyncSecret(16)}`;
}

export function generateMutationId(): string {
  return `mut_${generateCloudSyncSecret(16)}`;
}

export function sanitizeCloudSyncSecret(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!CLOUD_SECRET_RE.test(trimmed)) return undefined;
  return trimmed;
}

export function sanitizeDeviceName(raw: unknown, fallback = '我的裝置'): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 24);
  return cleaned || fallback;
}

export function sanitizeCloudSyncScriptOptions(raw: unknown): CloudSyncScriptOptions | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  const defaults = createDefaultScriptOptions();
  const rawHour =
    typeof obj.dailyDigestHour === 'number' && Number.isFinite(obj.dailyDigestHour)
      ? Math.max(0, Math.min(23, Math.floor(obj.dailyDigestHour)))
      : defaults.dailyDigestHour;
  const rawTz =
    typeof obj.timeZone === 'string' && TIMEZONE_RE.test(obj.timeZone.trim())
      ? obj.timeZone.trim()
      : defaults.timeZone;
  return {
    enableDailySheet:
      typeof obj.enableDailySheet === 'boolean' ? obj.enableDailySheet : defaults.enableDailySheet,
    enableDailyEmail:
      typeof obj.enableDailyEmail === 'boolean' ? obj.enableDailyEmail : defaults.enableDailyEmail,
    dailyDigestHour: rawHour,
    notifyIfNoActivity:
      typeof obj.notifyIfNoActivity === 'boolean'
        ? obj.notifyIfNoActivity
        : defaults.notifyIfNoActivity,
    timeZone: rawTz,
  };
}

export function sanitizeCloudSyncConfig(raw: unknown): CloudSyncLocalConfig | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const endpointUrl = sanitizeCloudSyncEndpointUrl(obj.endpointUrl);
  const secret = sanitizeCloudSyncSecret(obj.secret);
  if (!endpointUrl || !secret) return null;

  const deviceRole: CloudSyncDeviceRole =
    obj.deviceRole === 'parent-remote' ? 'parent-remote' : 'child-primary';
  const defaultName = deviceRole === 'parent-remote' ? '家長裝置' : '小孩主力裝置';
  const deviceId =
    typeof obj.deviceId === 'string' && DEVICE_ID_RE.test(obj.deviceId.trim())
      ? obj.deviceId.trim()
      : generateDeviceId();
  const lastSyncedRev =
    typeof obj.lastSyncedRev === 'number' &&
    Number.isFinite(obj.lastSyncedRev) &&
    obj.lastSyncedRev >= 0
      ? Math.floor(obj.lastSyncedRev)
      : 0;
  const pendingTokenDelta =
    typeof obj.pendingTokenDelta === 'number' && Number.isFinite(obj.pendingTokenDelta)
      ? Math.max(-100_000, Math.min(100_000, Math.trunc(obj.pendingTokenDelta)))
      : 0;
  const pendingStarDustDelta =
    typeof obj.pendingStarDustDelta === 'number' && Number.isFinite(obj.pendingStarDustDelta)
      ? Math.max(-100_000, Math.min(100_000, Math.trunc(obj.pendingStarDustDelta)))
      : 0;
  const pendingMutationId =
    typeof obj.pendingMutationId === 'string' && MUTATION_ID_RE.test(obj.pendingMutationId.trim())
      ? obj.pendingMutationId.trim()
      : undefined;
  const lastSyncedAt =
    typeof obj.lastSyncedAt === 'string' && Number.isFinite(Date.parse(obj.lastSyncedAt))
      ? obj.lastSyncedAt
      : undefined;
  const lastRemoteUpdatedAt =
    typeof obj.lastRemoteUpdatedAt === 'string' &&
    Number.isFinite(Date.parse(obj.lastRemoteUpdatedAt))
      ? obj.lastRemoteUpdatedAt
      : undefined;
  const lastRemoteDeviceName =
    typeof obj.lastRemoteDeviceName === 'string' && obj.lastRemoteDeviceName.trim()
      ? sanitizeDeviceName(obj.lastRemoteDeviceName, '')
      : undefined;
  const sheetUrl = sanitizeGoogleSheetUrl(obj.sheetUrl);
  const scriptOptions = sanitizeCloudSyncScriptOptions(obj.scriptOptions);

  return {
    version: 1,
    enabled: obj.enabled !== false,
    endpointUrl,
    secret,
    deviceId,
    deviceName: sanitizeDeviceName(obj.deviceName, defaultName),
    deviceRole,
    autoSync: obj.autoSync !== false,
    startInParentView:
      typeof obj.startInParentView === 'boolean'
        ? obj.startInParentView
        : deviceRole === 'parent-remote',
    lastSyncedRev,
    ...(lastSyncedAt ? { lastSyncedAt } : {}),
    ...(lastRemoteDeviceName ? { lastRemoteDeviceName } : {}),
    ...(lastRemoteUpdatedAt ? { lastRemoteUpdatedAt } : {}),
    hasLocalChanges: Boolean(obj.hasLocalChanges),
    localVaultTouched: Boolean(obj.localVaultTouched),
    pendingTokenDelta,
    pendingStarDustDelta,
    ...(pendingMutationId ? { pendingMutationId } : {}),
    ...(sheetUrl ? { sheetUrl } : {}),
    ...(scriptOptions ? { scriptOptions } : {}),
  };
}

function resolveStorage(storage?: KeyValueStorage | null): KeyValueStorage | null {
  if (storage !== undefined) return storage;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage ?? null;
  } catch {
    return null;
  }
}

export function loadCloudSyncConfig(storage?: KeyValueStorage | null): CloudSyncLocalConfig | null {
  const store = resolveStorage(storage);
  if (!store) return null;
  try {
    const raw = store.getItem(CLOUD_SYNC_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return sanitizeCloudSyncConfig(parsed);
  } catch {
    return null;
  }
}

export function saveCloudSyncConfig(
  config: CloudSyncLocalConfig | null,
  storage?: KeyValueStorage | null,
): boolean {
  const store = resolveStorage(storage);
  if (!store) return false;
  try {
    if (!config) {
      store.removeItem?.(CLOUD_SYNC_STORAGE_KEY);
      return true;
    }
    const clean = sanitizeCloudSyncConfig(config);
    if (!clean) return false;
    store.setItem(CLOUD_SYNC_STORAGE_KEY, JSON.stringify(clean));
    return true;
  } catch {
    return false;
  }
}

export function clearCloudSyncConfig(storage?: KeyValueStorage | null): boolean {
  return saveCloudSyncConfig(null, storage);
}

/**
 * Resets cloud sync revision/dirty baseline after an AppErrorBoundary safe reset or rollback restore
 * so the reloaded page NEVER pushes a blank or rolled-back save over the family's Google Drive save.
 * - 'blank-reset': sets lastSyncedRev=0, hasLocalChanges=false -> reload cleanly fast-forwards from cloud.
 * - 'rollback-restore': sets lastSyncedRev=0, hasLocalChanges=true -> reload smart-merges instead of clobbering.
 */
export function resetCloudSyncBaselineAfterRecovery(
  mode: 'blank-reset' | 'rollback-restore',
  storage?: KeyValueStorage | null,
): boolean {
  const existing = loadCloudSyncConfig(storage);
  if (!existing) return false;
  const next: CloudSyncLocalConfig = {
    ...existing,
    lastSyncedRev: 0,
    hasLocalChanges: mode === 'rollback-restore',
    localVaultTouched: mode === 'rollback-restore',
    pendingTokenDelta: 0,
    pendingStarDustDelta: 0,
  };
  delete next.pendingMutationId;
  return saveCloudSyncConfig(next, storage);
}

function utf8ToBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToUtf8(b64url: string): string | null {
  if (!b64url || !/^[A-Za-z0-9_-]+$/.test(b64url)) return null;
  try {
    const padLen = (4 - (b64url.length % 4)) % 4;
    const base64 = b64url.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(padLen);
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

/**
 * Encodes pairing credentials strictly into the URL `#hash` fragment (never transmitted in HTTP requests
 * to static hosting servers or proxy logs) so a second device can pair via QR scan or link click.
 */
export function encodeCloudPairingUrl(
  baseHref: string,
  payload: CloudPairingPayload,
): string | null {
  const cleanUrl = sanitizeCloudSyncEndpointUrl(payload.endpointUrl);
  const cleanSecret = sanitizeCloudSyncSecret(payload.secret);
  if (!cleanUrl || !cleanSecret) return null;
  const role: CloudSyncDeviceRole =
    payload.deviceRole === 'child-primary' ? 'child-primary' : 'parent-remote';
  const name = sanitizeDeviceName(
    payload.deviceName,
    role === 'parent-remote' ? '家長裝置' : '小孩主力裝置',
  );
  try {
    const parsedBase = new URL(baseHref);
    parsedBase.hash = '';
    parsedBase.search = role === 'parent-remote' ? '?view=parent' : '';
    const compact = JSON.stringify({
      v: 1,
      u: cleanUrl,
      s: cleanSecret,
      r: role,
      n: name,
    });
    const encoded = utf8ToBase64Url(compact);
    const hash = `${CLOUD_PAIR_HASH_PREFIX}${encoded}`;
    if (hash.length > MAX_CLOUD_PAIR_HASH_LENGTH) return null;
    return `${parsedBase.toString()}${hash}`;
  } catch {
    return null;
  }
}

export function decodeCloudPairingHash(rawHash: string): CloudPairingPayload | null {
  if (typeof rawHash !== 'string') return null;
  const trimmed = rawHash.trim();
  if (!trimmed.startsWith(CLOUD_PAIR_HASH_PREFIX)) return null;
  if (trimmed.length > MAX_CLOUD_PAIR_HASH_LENGTH) return null;
  const encoded = trimmed.slice(CLOUD_PAIR_HASH_PREFIX.length);
  const decodedText = base64UrlToUtf8(encoded);
  if (!decodedText) return null;
  try {
    const obj = JSON.parse(decodedText) as Record<string, unknown>;
    if (!obj || typeof obj !== 'object' || obj.v !== 1) return null;
    const endpointUrl = sanitizeCloudSyncEndpointUrl(obj.u);
    const secret = sanitizeCloudSyncSecret(obj.s);
    if (!endpointUrl || !secret) return null;
    const deviceRole: CloudSyncDeviceRole =
      obj.r === 'child-primary' ? 'child-primary' : 'parent-remote';
    const deviceName = sanitizeDeviceName(
      obj.n,
      deviceRole === 'parent-remote' ? '家長裝置' : '小孩主力裝置',
    );
    return {
      endpointUrl,
      secret,
      deviceRole,
      deviceName,
    };
  } catch {
    return null;
  }
}

/**
 * Builds a clean bookmark URL (`?view=parent`) with zero hash secrets for parent home-screen pinning.
 */
export function buildParentQuickBookmarkUrl(currentHref: string): string {
  try {
    const u = new URL(currentHref);
    u.hash = '';
    u.searchParams.set('view', 'parent');
    return u.toString();
  } catch {
    return 'https://epoche.github.io/questvault/?view=parent';
  }
}
