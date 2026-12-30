import type { PlayerState, WeeklyReportEmailConfig } from './types';

export const MAX_WEEKLY_REPORT_RECIPIENTS = 5;
export const MAX_WEBHOOK_URL_LENGTH = 300;

const EMAIL_RE = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;
const IPV4_LITERAL_RE = /^\d{1,3}(?:\.\d{1,3}){3}$/;
const INTEGER_OR_HEX_HOST_RE = /^(?:0x[0-9a-f]+|\d+)$/i;
const WEBHOOK_SECRET_RE = /^[A-Za-z0-9_-]{12,64}$/;

export function sanitizeEmailAddress(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed || trimmed.length > 120) return null;
  if (/[\s<>()[\]\\,;:"\r\n]/.test(trimmed)) return null;
  if (!EMAIL_RE.test(trimmed)) return null;
  return trimmed;
}

export function parseRecipientsInput(raw: string): { valid: string[]; invalid: string[] } {
  const tokens = raw
    .split(/[\s,;，、\r\n]+/)
    .map((t) => t.trim())
    .filter(Boolean);
  const valid: string[] = [];
  const invalid: string[] = [];
  const seen = new Set<string>();
  for (const token of tokens) {
    const clean = sanitizeEmailAddress(token);
    if (!clean) {
      invalid.push(token);
      continue;
    }
    if (seen.has(clean)) continue;
    seen.add(clean);
    if (valid.length < MAX_WEEKLY_REPORT_RECIPIENTS) {
      valid.push(clean);
    }
  }
  return { valid, invalid };
}

export function sanitizeWebhookUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_WEBHOOK_URL_LENGTH) return undefined;
  if (/[\s\r\n]/.test(trimmed)) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return undefined;
    // Never allow embedded user:pass@ credentials in webhook URLs
    if (parsed.username || parsed.password) return undefined;
    const host = parsed.hostname.toLowerCase().replace(/\.+$/, '');
    if (!host || !host.includes('.')) return undefined;
    // Block IPv6 bracket literals, bare IPv4 literals (loopback/RFC1918/metadata), and internal domains
    if (host.startsWith('[') || host.includes(':')) return undefined;
    if (IPV4_LITERAL_RE.test(host) || INTEGER_OR_HEX_HOST_RE.test(host)) return undefined;
    if (
      host === 'localhost' ||
      host.endsWith('.localhost') ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host.endsWith('.arpa')
    ) {
      return undefined;
    }
    return parsed.toString();
  } catch {
    return undefined;
  }
}

export function sanitizeWebhookSecret(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!WEBHOOK_SECRET_RE.test(trimmed)) return undefined;
  return trimmed;
}

export function generateWebhookSecret(): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const length = 24;
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    let out = '';
    for (let i = 0; i < length; i += 1) {
      out += alphabet[bytes[i] % alphabet.length];
    }
    return out;
  }
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

export function sanitizeWeeklyReportEmailConfig(
  raw: unknown,
): WeeklyReportEmailConfig | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  const recipients: string[] = [];
  const seen = new Set<string>();
  if (Array.isArray(obj.recipients)) {
    for (const r of obj.recipients) {
      if (recipients.length >= MAX_WEEKLY_REPORT_RECIPIENTS) break;
      const clean = sanitizeEmailAddress(r);
      if (clean && !seen.has(clean)) {
        seen.add(clean);
        recipients.push(clean);
      }
    }
  }
  const webhookUrl = sanitizeWebhookUrl(obj.webhookUrl);
  const webhookSecret = sanitizeWebhookSecret(obj.webhookSecret);
  if (recipients.length === 0 && !webhookUrl && !webhookSecret) return undefined;
  return {
    recipients,
    ...(webhookUrl ? { webhookUrl } : {}),
    ...(webhookSecret ? { webhookSecret } : {}),
  };
}

export function setWeeklyReportEmailConfig(
  state: PlayerState,
  config: WeeklyReportEmailConfig | undefined,
): PlayerState {
  const clean = sanitizeWeeklyReportEmailConfig(config);
  if (!clean) {
    if (!state.weeklyReportEmailConfig) return state;
    const next = { ...state };
    delete next.weeklyReportEmailConfig;
    return next;
  }
  return {
    ...state,
    weeklyReportEmailConfig: clean,
  };
}
