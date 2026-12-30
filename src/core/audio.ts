import type {
  Rarity,
  SpeechRateMode,
  SpellingPronouncerAccentFilter,
  SpellingPronouncerVoicePref,
} from './types';

export const SPEECH_RATE_MULTIPLIER: Record<SpeechRateMode, number> = {
  normal: 1.0,
  slow: 0.82,
};

export interface VoiceLike {
  name: string;
  lang: string;
  voiceURI?: string;
  default?: boolean;
  localService?: boolean;
}

export type PronouncerAccentGroup = 'en-US' | 'en-GB' | 'en-AU' | 'en-CA' | 'en-other';

export interface PronouncerVoiceInfo {
  voiceURI: string;
  name: string;
  lang: string;
  accentGroup: PronouncerAccentGroup;
  accentLabelZh: string;
  localService: boolean;
  isEnhanced: boolean;
  /** Present only for synthetic persona fallbacks when a device exposes <= 1 English voice */
  syntheticPreset?: {
    id: string;
    labelZh: string;
    rateOffset: number;
    pitch: number;
  };
}

export const SYNTHETIC_PRONOUNCER_PERSONAS: readonly PronouncerVoiceInfo[] = [
  {
    voiceURI: 'synthetic:clear-host',
    name: 'Clara · 溫和標準主考官',
    lang: 'en-US',
    accentGroup: 'en-US',
    accentLabelZh: '🇺🇸 標準',
    localService: true,
    isEnhanced: false,
    syntheticPreset: { id: 'clear-host', labelZh: '溫和標準', rateOffset: 0, pitch: 1.04 },
  },
  {
    voiceURI: 'synthetic:deep-judge',
    name: 'Arthur · 沉穩低沉評審',
    lang: 'en-US',
    accentGroup: 'en-US',
    accentLabelZh: '🇺🇸 低沉',
    localService: true,
    isEnhanced: false,
    syntheticPreset: { id: 'deep-judge', labelZh: '沉穩低音', rateOffset: -0.05, pitch: 0.84 },
  },
  {
    voiceURI: 'synthetic:brisk-stage',
    name: 'Hannah · 明快賽場主考',
    lang: 'en-GB',
    accentGroup: 'en-GB',
    accentLabelZh: '🇬🇧 明快',
    localService: true,
    isEnhanced: false,
    syntheticPreset: { id: 'brisk-stage', labelZh: '明快節奏', rateOffset: 0.08, pitch: 1.12 },
  },
  {
    voiceURI: 'synthetic:warm-coach',
    name: 'Liam · 慢速清晰教練',
    lang: 'en-AU',
    accentGroup: 'en-AU',
    accentLabelZh: '🇦🇺 清晰',
    localService: true,
    isEnhanced: false,
    syntheticPreset: { id: 'warm-coach', labelZh: '清晰慢速', rateOffset: -0.1, pitch: 0.92 },
  },
];

/** Filters out Apple macOS/iOS novelty & robotic joke voices that break Spelling Bee listening */
const NOVELTY_ENGLISH_VOICE_RE =
  /\b(?:albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|good news|hysterical|jester|organ|pipe organ|superstar|trinoids|whisper|wobble|zarvox)\b/i;

const ENHANCED_VOICE_RE = /\b(?:enhanced|premium|siri|natural|neural|online)\b/i;

const ACCENT_META: Record<PronouncerAccentGroup, { labelZh: string; order: number }> = {
  'en-US': { labelZh: '🇺🇸 美式', order: 0 },
  'en-GB': { labelZh: '🇬🇧 英式', order: 1 },
  'en-AU': { labelZh: '🇦🇺 澳式', order: 2 },
  'en-CA': { labelZh: '🇨🇦 加拿大', order: 3 },
  'en-other': { labelZh: '🌍 其他英語', order: 4 },
};

const ZH_TW_PREFERRED_NAMES = [
  'meijia',
  'mei-jia',
  'yating',
  'google 國語（臺灣）',
  'google 國語(臺灣)',
  'google 國語',
  'hsiaochen',
  'hsiaoyu',
  'han-han',
  'hanhan',
  'zhiwei',
];

const EN_US_PREFERRED_NAMES = [
  'samantha',
  'ava',
  'allison',
  'nicky',
  'zoe',
  'google us english',
  'aria',
  'jenny',
];

function normalizeLangTag(lang: string): string {
  return lang.trim().toLowerCase().replace(/_/g, '-');
}

export function resolvePronouncerAccentGroup(lang: string): PronouncerAccentGroup {
  const norm = normalizeLangTag(lang);
  if (norm === 'en-us' || norm.startsWith('en-us-')) return 'en-US';
  if (norm === 'en-gb' || norm.startsWith('en-gb-') || norm === 'en-uk') return 'en-GB';
  if (norm === 'en-au' || norm.startsWith('en-au-')) return 'en-AU';
  if (norm === 'en-ca' || norm.startsWith('en-ca-')) return 'en-CA';
  return 'en-other';
}

/**
 * Classifies and ranks all usable natural English voices exposed by the device/browser,
 * excluding novelty/robotic joke voices and deduplicating by URI/name.
 */
export function classifyEnglishVoices<T extends VoiceLike>(
  voices: readonly T[],
): PronouncerVoiceInfo[] {
  if (!voices || voices.length === 0) return [];
  const seen = new Set<string>();
  const out: PronouncerVoiceInfo[] = [];
  for (const v of voices) {
    const normLang = normalizeLangTag(v.lang);
    if (!normLang.startsWith('en')) continue;
    if (NOVELTY_ENGLISH_VOICE_RE.test(v.name)) continue;
    const uri = (v.voiceURI && v.voiceURI.trim()) || `${v.name}::${normLang}`;
    const dedupeKey = `${v.name.trim().toLowerCase()}::${normLang}`;
    if (seen.has(uri) || seen.has(dedupeKey)) continue;
    seen.add(uri);
    seen.add(dedupeKey);
    const accentGroup = resolvePronouncerAccentGroup(v.lang);
    out.push({
      voiceURI: uri,
      name: v.name.trim() || uri,
      lang: v.lang || 'en-US',
      accentGroup,
      accentLabelZh: ACCENT_META[accentGroup].labelZh,
      localService: Boolean(v.localService),
      isEnhanced: ENHANCED_VOICE_RE.test(v.name),
    });
  }
  return out.sort((a, b) => {
    const accentDiff = ACCENT_META[a.accentGroup].order - ACCENT_META[b.accentGroup].order;
    if (accentDiff !== 0) return accentDiff;
    if (a.isEnhanced !== b.isEnhanced) return a.isEnhanced ? -1 : 1;
    if (a.localService !== b.localService) return a.localService ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
}

/**
 * Deterministically picks the Pronouncer voice for a Spelling Bee question based on
 * the parent's `SpellingPronouncerVoicePref`.
 * - In `'shuffle'` mode, rotates across distinct available voices (respecting accentFilter)
 *   and avoids repeating `prevVoiceURI` back-to-back whenever >= 2 candidates exist.
 * - Falls back gracefully to `SYNTHETIC_PRONOUNCER_PERSONAS` when a device exposes <= 1 real voice.
 */
export function pickNextPronouncerVoice(
  availableVoices: readonly PronouncerVoiceInfo[],
  pref: SpellingPronouncerVoicePref | undefined,
  questionIndex: number,
  prevVoiceURI?: string,
  salt = 0,
): PronouncerVoiceInfo | null {
  const mode = pref?.mode ?? 'shuffle';
  if (mode === 'parent-read') return null;

  const usablePool =
    availableVoices.length >= 2
      ? availableVoices
      : availableVoices.length === 1 && mode === 'fixed'
        ? availableVoices
        : availableVoices.length <= 1 && mode === 'shuffle'
          ? SYNTHETIC_PRONOUNCER_PERSONAS
          : availableVoices;

  if (mode === 'auto') {
    return availableVoices[0] ?? SYNTHETIC_PRONOUNCER_PERSONAS[0];
  }

  if (mode === 'fixed' && pref?.mode === 'fixed') {
    const exact =
      availableVoices.find((v) => v.voiceURI === pref.voiceURI || v.name === pref.voiceName) ??
      SYNTHETIC_PRONOUNCER_PERSONAS.find((v) => v.voiceURI === pref.voiceURI);
    return exact ?? availableVoices[0] ?? SYNTHETIC_PRONOUNCER_PERSONAS[0];
  }

  const accentFilter: SpellingPronouncerAccentFilter =
    pref?.mode === 'shuffle' && pref.accentFilter ? pref.accentFilter : 'all';
  const filtered =
    accentFilter === 'all'
      ? usablePool
      : usablePool.filter((v) => v.accentGroup === accentFilter);
  const candidates = filtered.length > 0 ? filtered : usablePool;
  if (candidates.length === 0) return SYNTHETIC_PRONOUNCER_PERSONAS[0];
  if (candidates.length === 1) return candidates[0];

  const idx = Math.abs(Math.floor(questionIndex * 3 + salt * 7 + 1)) % candidates.length;
  const candidate = candidates[idx];
  if (prevVoiceURI && candidate.voiceURI === prevVoiceURI) {
    return candidates[(idx + 1) % candidates.length];
  }
  return candidate;
}

function isCantoneseVoice(v: VoiceLike): boolean {
  const lang = normalizeLangTag(v.lang);
  const name = v.name.toLowerCase();
  return (
    lang === 'zh-hk' ||
    lang.startsWith('zh-hk-') ||
    lang === 'zh-mo' ||
    lang.startsWith('zh-mo-') ||
    lang.startsWith('zh-hant-hk') ||
    lang.startsWith('zh-hant-mo') ||
    lang === 'yue' ||
    lang.startsWith('yue-') ||
    lang === 'zh-yue' ||
    lang.startsWith('zh-yue-') ||
    name.includes('cantonese') ||
    name.includes('sinji') ||
    name.includes('sin-ji') ||
    name.includes('hong kong') ||
    name.includes('香港') ||
    name.includes('粵語') ||
    name.includes('粤语')
  );
}

function isTaiwanMandarinVoice(v: VoiceLike): boolean {
  if (isCantoneseVoice(v)) return false;
  const lang = normalizeLangTag(v.lang);
  const name = v.name.toLowerCase();
  if (lang === 'zh-tw' || lang.startsWith('zh-tw-') || lang.startsWith('zh-hant-tw')) {
    return true;
  }
  if (lang.startsWith('zh-hant')) {
    return true;
  }
  return (
    lang.startsWith('zh') &&
    (name.includes('taiwan') ||
      name.includes('臺灣') ||
      name.includes('台灣') ||
      name.includes('meijia') ||
      name.includes('mei-jia'))
  );
}

/**
 * Deterministically ranks available Web Speech API voices for iPad / Safari / Chrome.
 * - `zh-TW`: prioritizes Meijia / Mei-Jia / Yating / Google 國語（臺灣）, excludes Cantonese (`zh-HK` / `yue`)
 *   when falling back to Mandarin (`zh-CN` / `zh-SG`), and avoids `zh-CN` whenever any `zh-TW` voice exists.
 * - `en-US`: prioritizes Samantha / Ava / Allison / Nicky / Google US English.
 */
export function selectPreferredVoice<T extends VoiceLike>(
  voices: readonly T[],
  targetLang: string,
): T | null {
  if (!voices || voices.length === 0) return null;
  const normTarget = normalizeLangTag(targetLang);

  if (normTarget.startsWith('zh')) {
    const twVoices = voices.filter(isTaiwanMandarinVoice);
    if (twVoices.length > 0) {
      for (const kw of ZH_TW_PREFERRED_NAMES) {
        const hit = twVoices.find((v) => v.name.toLowerCase().includes(kw));
        if (hit) return hit;
      }
      return twVoices.find((v) => v.localService) ?? twVoices[0];
    }
    const mandarinFallback = voices.filter(
      (v) => normalizeLangTag(v.lang).startsWith('zh') && !isCantoneseVoice(v),
    );
    if (mandarinFallback.length > 0) {
      return mandarinFallback.find((v) => v.localService) ?? mandarinFallback[0];
    }
    return null;
  }

  if (normTarget.startsWith('en')) {
    const usVoices = voices.filter((v) => {
      const l = normalizeLangTag(v.lang);
      return l === 'en-us' || l.startsWith('en-us-');
    });
    if (usVoices.length > 0) {
      for (const kw of EN_US_PREFERRED_NAMES) {
        const hit = usVoices.find((v) => v.name.toLowerCase().includes(kw));
        if (hit) return hit;
      }
      return usVoices.find((v) => v.localService) ?? usVoices[0];
    }
    const anyEn = voices.filter((v) => normalizeLangTag(v.lang).startsWith('en'));
    if (anyEn.length > 0) {
      return anyEn.find((v) => v.localService) ?? anyEn[0];
    }
    return null;
  }

  const exact = voices.find((v) => normalizeLangTag(v.lang) === normTarget);
  return exact ?? null;
}

/**
 * Computes final Web Speech utterance rate with safe clamping [0.55, 1.3].
 */
export function computeEffectiveSpeechRate(baseRate: number, mode: SpeechRateMode): number {
  const safeBase = Number.isFinite(baseRate) && baseRate > 0 ? baseRate : 0.94;
  const mult = SPEECH_RATE_MULTIPLIER[mode] ?? 1.0;
  const raw = safeBase * mult;
  return Math.max(0.55, Math.min(1.3, Math.round(raw * 100) / 100));
}

export interface SpeakCallbacks {
  onEnd?: () => void;
  onError?: () => void;
  onCancel?: () => void;
  /** Optional explicit Web Speech voiceURI (e.g. multi-voice Spelling Bee pronouncer) */
  voiceURI?: string;
  /** Optional utterance pitch (clamped 0.75..1.25, default 1.02) */
  pitch?: number;
}

export interface AudioService {
  setMuted(muted: boolean): void;
  isMuted(): boolean;
  subscribeMute(listener: (muted: boolean) => void): () => void;
  setSpeechRateMode(mode: SpeechRateMode): void;
  getSpeechRateMode(): SpeechRateMode;
  listEnglishVoices(): PronouncerVoiceInfo[];
  subscribeVoices(listener: () => void): () => void;
  speak(text: string, lang?: string, rate?: number, callbacks?: SpeakCallbacks): void;
  stopSpeech(): void;
  playCorrect(combo: number): void;
  playNudge(): void;
  playChest(): void;
  playPackShake(): void;
  playPackTear(): void;
  playPackReveal(rarity: Rarity): void;
  playToken(): void;
  playFishingSplash(): void;
  playFishingReel(perfect?: boolean): void;
  playCafeBell(): void;
  playBossHit(isUltimate?: boolean): void;
  playBossCounter(): void;
  playTowerLaser(isShiny?: boolean): void;
  playFeverChime(): void;
}

/**
 * Micro-delay (ms) after `speechSynthesis.cancel()` when WebKit was actively speaking,
 * preventing iPad Safari from silently dropping the immediately queued utterance.
 */
const SAFARI_CANCEL_SPEAK_DELAY_MS = 40;

class BrowserAudioService implements AudioService {
  private ctx: AudioContext | null = null;
  private muted = false;
  private muteListeners = new Set<(muted: boolean) => void>();
  private voiceListeners = new Set<() => void>();
  private speechRateMode: SpeechRateMode = 'normal';
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private voicesListenerAttached = false;
  private unlockListenerAttached = false;
  private speechToken = 0;
  private activeCancelHandler: (() => void) | null = null;
  /** Retained strong reference so WebKit GC does not collect active utterances mid-sentence. */
  private activeUtterance: SpeechSynthesisUtterance | null = null;
  private pendingSpeakTimer: number | null = null;
  private lastCancelAt = 0;

  constructor() {
    this.ensureVoicesLoaded();
    this.attachGestureUnlock();
  }

  private clearPendingSpeakTimer(): void {
    if (this.pendingSpeakTimer !== null && typeof window !== 'undefined') {
      try {
        window.clearTimeout(this.pendingSpeakTimer);
      } catch {
        // Ignore
      }
      this.pendingSpeakTimer = null;
    }
  }

  private attachGestureUnlock(): void {
    if (this.unlockListenerAttached || typeof window === 'undefined') return;
    this.unlockListenerAttached = true;
    const unlock = () => {
      if (this.muted) return;
      try {
        const ctx = this.ctx ?? this.getContext();
        if (ctx && (ctx.state as string) !== 'running' && ctx.state !== 'closed') {
          const maybePromise = ctx.resume();
          if (maybePromise && typeof maybePromise.catch === 'function') {
            void maybePromise.catch(() => {});
          }
        }
      } catch {
        // Ignore restricted AudioContext unlock
      }
    };
    try {
      window.addEventListener('pointerdown', unlock, { passive: true });
      window.addEventListener('keydown', unlock, { passive: true });
    } catch {
      // Ignore in restricted runtimes
    }
  }

  private flushActiveCancel(): void {
    const cancel = this.activeCancelHandler;
    this.activeCancelHandler = null;
    if (!cancel) return;
    try {
      cancel();
    } catch {
      // Ignore callback error
    }
  }

  private notifyVoiceListeners(): void {
    for (const listener of this.voiceListeners) {
      try {
        listener();
      } catch {
        // Ignore subscriber error
      }
    }
  }

  private ensureVoicesLoaded(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const synth = window.speechSynthesis;
      const list = synth.getVoices();
      if (Array.isArray(list) && list.length > 0) {
        this.cachedVoices = list;
      }
      if (!this.voicesListenerAttached) {
        this.voicesListenerAttached = true;
        const onVoicesChanged = () => {
          try {
            const next = window.speechSynthesis.getVoices();
            if (Array.isArray(next) && next.length > 0) {
              this.cachedVoices = next;
            }
            this.notifyVoiceListeners();
          } catch {
            // Ignore restricted speechSynthesis reads
          }
        };
        if (typeof synth.addEventListener === 'function') {
          synth.addEventListener('voiceschanged', onVoicesChanged);
        } else if ('onvoiceschanged' in synth) {
          synth.onvoiceschanged = onVoicesChanged;
        }
      }
    } catch {
      // Ignore blocked speechSynthesis in strict sandboxes
    }
  }

  listEnglishVoices(): PronouncerVoiceInfo[] {
    this.ensureVoicesLoaded();
    let pool = this.cachedVoices;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        const live = window.speechSynthesis.getVoices();
        if (Array.isArray(live) && live.length > 0) {
          this.cachedVoices = live;
          pool = live;
        }
      } catch {
        // Ignore
      }
    }
    return classifyEnglishVoices(pool);
  }

  subscribeVoices(listener: () => void): () => void {
    this.ensureVoicesLoaded();
    this.voiceListeners.add(listener);
    return () => {
      this.voiceListeners.delete(listener);
    };
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopSpeech();
    }
    for (const listener of this.muteListeners) {
      try {
        listener(muted);
      } catch {
        // Ignore subscriber error
      }
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  subscribeMute(listener: (muted: boolean) => void): () => void {
    this.muteListeners.add(listener);
    return () => {
      this.muteListeners.delete(listener);
    };
  }

  setSpeechRateMode(mode: SpeechRateMode): void {
    this.speechRateMode = mode === 'slow' ? 'slow' : 'normal';
  }

  getSpeechRateMode(): SpeechRateMode {
    return this.speechRateMode;
  }

  stopSpeech(): void {
    this.speechToken += 1;
    this.clearPendingSpeakTimer();
    this.activeUtterance = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        const synth = window.speechSynthesis;
        if (synth.speaking || synth.pending) {
          this.lastCancelAt = Date.now();
        }
        synth.cancel();
      } catch {
        // Ignore blocked speech synthesis in restricted sandboxes
      }
    }
    this.flushActiveCancel();
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      if (this.ctx && this.ctx.state === 'closed') {
        this.ctx = null;
      }
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private scheduleTone(
    ctx: AudioContext,
    freq: number,
    durationSec: number,
    type: OscillatorType,
    gainLevel: number,
    delaySec: number,
  ): void {
    if (this.muted || ctx.state === 'closed') return;
    try {
      const now = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainLevel, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.onended = () => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {
          // Ignore already-disconnected nodes
        }
      };

      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    } catch {
      // Fail silently in strict sandboxes or when AudioContext rejects scheduling
    }
  }

  private tone(
    freq: number,
    durationSec: number,
    type: OscillatorType = 'triangle',
    gainLevel = 0.12,
    delaySec = 0,
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      if ((ctx.state as string) !== 'running' && ctx.state !== 'closed' && typeof ctx.resume === 'function') {
        const maybePromise = ctx.resume();
        if (maybePromise && typeof maybePromise.then === 'function') {
          void maybePromise
            .then(() => {
              this.scheduleTone(ctx, freq, durationSec, type, gainLevel, delaySec);
            })
            .catch(() => {});
          return;
        }
      }
      this.scheduleTone(ctx, freq, durationSec, type, gainLevel, delaySec);
    } catch {
      // Fail silently in strict sandboxes or when AudioContext rejects scheduling
    }
  }

  speak(text: string, lang = 'en-US', rate = 0.94, callbacks?: SpeakCallbacks): void {
    this.speechToken += 1;
    const myToken = this.speechToken;
    const hadPendingTimer = this.pendingSpeakTimer !== null;
    this.clearPendingSpeakTimer();
    this.activeUtterance = null;
    this.flushActiveCancel();
    if (
      this.muted ||
      typeof window === 'undefined' ||
      !('speechSynthesis' in window) ||
      typeof SpeechSynthesisUtterance === 'undefined'
    ) {
      try {
        callbacks?.onError?.();
      } catch {
        // Ignore callback error
      }
      return;
    }
    try {
      this.ensureVoicesLoaded();
      const synth = window.speechSynthesis;
      const liveVoices = synth.getVoices();
      const pool = Array.isArray(liveVoices) && liveVoices.length > 0 ? liveVoices : this.cachedVoices;

      const requestedUri = callbacks?.voiceURI?.trim();
      const explicitVoice =
        requestedUri && !requestedUri.startsWith('synthetic:')
          ? pool.find(
              (v) =>
                v.voiceURI === requestedUri ||
                v.name === requestedUri ||
                `${v.name}::${normalizeLangTag(v.lang)}` === requestedUri,
            ) ?? null
          : null;
      const preferred = explicitVoice ?? selectPreferredVoice(pool, lang);

      const wasBusy = Boolean(synth.speaking || synth.pending);
      if (wasBusy) {
        this.lastCancelAt = Date.now();
      }
      synth.cancel();

      const elapsedSinceCancel = Date.now() - this.lastCancelAt;
      const remainingDelay =
        wasBusy
          ? SAFARI_CANCEL_SPEAK_DELAY_MS
          : hadPendingTimer ||
              (this.lastCancelAt > 0 &&
                elapsedSinceCancel >= 0 &&
                elapsedSinceCancel < SAFARI_CANCEL_SPEAK_DELAY_MS)
            ? Math.max(10, SAFARI_CANCEL_SPEAK_DELAY_MS - Math.max(0, elapsedSinceCancel))
            : 0;

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = preferred?.lang || lang;
      if (preferred) {
        utterance.voice = preferred;
      }
      utterance.rate = computeEffectiveSpeechRate(rate, this.speechRateMode);
      const safePitch =
        typeof callbacks?.pitch === 'number' && Number.isFinite(callbacks.pitch)
          ? Math.max(0.75, Math.min(1.25, Math.round(callbacks.pitch * 100) / 100))
          : 1.02;
      utterance.pitch = safePitch;
      let settled = false;
      utterance.onend = () => {
        if (settled || this.speechToken !== myToken) return;
        settled = true;
        if (this.activeUtterance === utterance) this.activeUtterance = null;
        this.activeCancelHandler = null;
        try {
          callbacks?.onEnd?.();
        } catch {
          // Ignore callback error
        }
      };
      utterance.onerror = () => {
        if (settled || this.speechToken !== myToken) return;
        settled = true;
        if (this.activeUtterance === utterance) this.activeUtterance = null;
        this.activeCancelHandler = null;
        try {
          callbacks?.onError?.();
        } catch {
          // Ignore callback error
        }
      };

      this.activeUtterance = utterance;
      this.activeCancelHandler = callbacks?.onCancel ?? null;

      const dispatchSpeak = () => {
        if (this.speechToken !== myToken || this.muted) return;
        try {
          synth.speak(utterance);
        } catch {
          if (this.speechToken !== myToken) return;
          if (this.activeUtterance === utterance) this.activeUtterance = null;
          this.activeCancelHandler = null;
          try {
            callbacks?.onError?.();
          } catch {
            // Ignore callback error
          }
        }
      };

      if (remainingDelay > 0) {
        this.pendingSpeakTimer = window.setTimeout(() => {
          this.pendingSpeakTimer = null;
          dispatchSpeak();
        }, remainingDelay);
      } else {
        dispatchSpeak();
      }
    } catch {
      this.activeUtterance = null;
      this.activeCancelHandler = null;
      try {
        callbacks?.onError?.();
      } catch {
        // Ignore callback error
      }
    }
  }

  playCorrect(combo: number): void {
    const lift = Math.min(combo, 6) * 32;
    this.tone(523.25 + lift, 0.12, 'triangle', 0.13, 0);
    this.tone(659.25 + lift, 0.18, 'triangle', 0.14, 0.075);
  }

  playNudge(): void {
    this.tone(240, 0.14, 'sine', 0.09, 0);
    this.tone(210, 0.16, 'sine', 0.07, 0.08);
  }

  playToken(): void {
    this.tone(987.77, 0.08, 'sine', 0.1, 0);
    this.tone(1318.51, 0.16, 'sine', 0.11, 0.06);
  }

  playChest(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.tone(n, 0.22, 'triangle', 0.13, idx * 0.075);
    });
  }

  playPackShake(): void {
    this.tone(280, 0.07, 'triangle', 0.08, 0);
    this.tone(330, 0.07, 'triangle', 0.09, 0.11);
    this.tone(392, 0.09, 'triangle', 0.1, 0.22);
  }

  playPackTear(): void {
    // Crisp foil zip ascending sweep + airy top shimmer
    this.tone(520, 0.045, 'sawtooth', 0.055, 0);
    this.tone(760, 0.05, 'sawtooth', 0.06, 0.035);
    this.tone(1080, 0.06, 'triangle', 0.08, 0.075);
    this.tone(1480, 0.12, 'sine', 0.09, 0.12);
  }

  playPackReveal(rarity: Rarity): void {
    if (rarity === 'chroma' || rarity === 'legendary') {
      const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
      fanfare.forEach((n, i) => {
        this.tone(n, 0.3, 'triangle', 0.14, i * 0.065);
      });
      return;
    }
    if (rarity === 'epic' || rarity === 'rare') {
      const arpeggio = [440, 554.37, 659.25, 880];
      arpeggio.forEach((n, i) => {
        this.tone(n, 0.24, 'triangle', 0.13, i * 0.065);
      });
      return;
    }
    this.tone(440, 0.14, 'triangle', 0.11, 0);
    this.tone(587.33, 0.2, 'triangle', 0.12, 0.07);
  }

  playFishingSplash(): void {
    this.tone(260, 0.09, 'sine', 0.11, 0);
    this.tone(390, 0.11, 'sine', 0.1, 0.06);
    this.tone(580, 0.14, 'triangle', 0.08, 0.13);
  }

  playFishingReel(perfect = false): void {
    if (perfect) {
      [587.33, 739.99, 880, 1174.66].forEach((n, i) => {
        this.tone(n, 0.2, 'triangle', 0.13, i * 0.055);
      });
      return;
    }
    this.tone(493.88, 0.1, 'triangle', 0.11, 0);
    this.tone(659.25, 0.15, 'triangle', 0.12, 0.065);
  }

  playCafeBell(): void {
    this.tone(1046.5, 0.12, 'sine', 0.11, 0);
    this.tone(1318.51, 0.24, 'sine', 0.12, 0.08);
  }

  playBossHit(isUltimate = false): void {
    if (isUltimate) {
      this.tone(196, 0.14, 'sawtooth', 0.11, 0);
      [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => {
        this.tone(n, 0.22, 'triangle', 0.14, 0.05 + i * 0.055);
      });
      return;
    }
    this.tone(220, 0.09, 'triangle', 0.12, 0);
    this.tone(440, 0.14, 'triangle', 0.13, 0.05);
  }

  playBossCounter(): void {
    this.tone(240, 0.12, 'sawtooth', 0.09, 0);
    this.tone(175, 0.18, 'sawtooth', 0.09, 0.09);
  }

  playTowerLaser(isShiny = false): void {
    const start = isShiny ? 784 : 622;
    this.tone(start, 0.08, 'triangle', 0.11, 0);
    this.tone(start * 1.25, 0.09, 'triangle', 0.11, 0.055);
    this.tone(start * 1.5, 0.14, 'sine', 0.1, 0.11);
  }

  playFeverChime(): void {
    [659.25, 783.99, 987.77, 1318.51].forEach((n, i) => {
      this.tone(n, 0.18, 'triangle', 0.13, i * 0.05);
    });
  }
}

export const audioService: AudioService = new BrowserAudioService();
