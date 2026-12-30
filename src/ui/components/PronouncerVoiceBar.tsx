import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Shuffle,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  audioService,
  SYNTHETIC_PRONOUNCER_PERSONAS,
  type PronouncerVoiceInfo,
} from '../../core/audio';
import type {
  SpellingPronouncerAccentFilter,
  SpellingPronouncerVoicePref,
} from '../../core/types';

interface PronouncerVoiceBarProps {
  pref: SpellingPronouncerVoicePref;
  onChangePref: (next: SpellingPronouncerVoicePref) => void;
  activeVoice: PronouncerVoiceInfo | null;
  allowParentRead?: boolean;
  compact?: boolean;
  onVoicesReady?: (voices: PronouncerVoiceInfo[]) => void;
}

const ACCENT_FILTERS: ReadonlyArray<{ id: SpellingPronouncerAccentFilter; label: string }> = [
  { id: 'all', label: '🌍 全部英語' },
  { id: 'en-US', label: '🇺🇸 美式' },
  { id: 'en-GB', label: '🇬🇧 英式' },
  { id: 'en-AU', label: '🇦🇺 澳式' },
  { id: 'en-CA', label: '🇨🇦 加拿大' },
];

/**
 * Reusable multi-voice Computer Pronouncer selector bar (100% via `audioService`, zero bare Web Speech API calls).
 * Lists all natural English voices exposed by the device via `audioService.listEnglishVoices()`,
 * supports per-question random voice rotation, fixed voice selection with instant audition,
 * accent filtering, and automatic 4-persona fallback + iPad voice guide on single-voice devices.
 */
export const PronouncerVoiceBar: React.FC<PronouncerVoiceBarProps> = ({
  pref,
  onChangePref,
  activeVoice,
  allowParentRead = true,
  compact = false,
  onVoicesReady,
}) => {
  const [realVoices, setRealVoices] = useState<PronouncerVoiceInfo[]>(() =>
    audioService.listEnglishVoices(),
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const onVoicesReadyRef = useRef(onVoicesReady);
  onVoicesReadyRef.current = onVoicesReady;

  useEffect(() => {
    const refresh = () => {
      const next = audioService.listEnglishVoices();
      setRealVoices(next);
      onVoicesReadyRef.current?.(next);
    };
    refresh();
    return audioService.subscribeVoices(refresh);
  }, []);

  const usingSyntheticFallback = realVoices.length <= 1;
  const selectableVoices = useMemo(
    () => (usingSyntheticFallback ? SYNTHETIC_PRONOUNCER_PERSONAS : realVoices),
    [usingSyntheticFallback, realVoices],
  );

  const accentFilter: SpellingPronouncerAccentFilter =
    pref.mode === 'shuffle' && pref.accentFilter ? pref.accentFilter : 'all';

  const filteredVoices = useMemo(
    () =>
      accentFilter === 'all'
        ? selectableVoices
        : selectableVoices.filter((v) => v.accentGroup === accentFilter),
    [selectableVoices, accentFilter],
  );

  const handleAudition = (voice: PronouncerVoiceInfo) => {
    const rate = Math.max(0.7, Math.min(1.15, 0.92 + (voice.syntheticPreset?.rateOffset ?? 0)));
    audioService.speak('chrysanthemum', voice.lang, rate, {
      voiceURI: voice.voiceURI,
      pitch: voice.syntheticPreset?.pitch ?? 1.0,
    });
  };

  return (
    <div
      data-testid="pronouncer-voice-bar"
      className={`rounded-2xl border-2 border-[#DDD6FE] bg-[#F5F3FF]/75 ${
        compact ? 'p-2.5 space-y-2' : 'p-3.5 space-y-2.5'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Pronouncer mode">
          <button
            type="button"
            data-testid="pronouncer-mode-shuffle"
            aria-pressed={pref.mode === 'shuffle'}
            onClick={() => onChangePref({ mode: 'shuffle', accentFilter })}
            className={`qv-btn inline-flex min-h-[34px] items-center gap-1 rounded-full border-2 px-2.5 py-1 text-[11px] font-extrabold ${
              pref.mode === 'shuffle'
                ? 'border-[#1C1917] bg-[#7C3AED] text-white'
                : 'border-[#DDD6FE] bg-white text-[#5B21B6]'
            }`}
          >
            <Shuffle className="h-3 w-3 shrink-0" />
            <span>每題隨機換發音官</span>
          </button>

          <button
            type="button"
            data-testid="pronouncer-mode-fixed"
            aria-pressed={pref.mode === 'fixed'}
            onClick={() => {
              const first = selectableVoices[0];
              if (first) {
                onChangePref({
                  mode: 'fixed',
                  voiceURI: first.voiceURI,
                  voiceName: first.name,
                  lang: first.lang,
                });
              }
              setPickerOpen(true);
            }}
            className={`qv-btn inline-flex min-h-[34px] items-center gap-1 rounded-full border-2 px-2.5 py-1 text-[11px] font-extrabold ${
              pref.mode === 'fixed'
                ? 'border-[#1C1917] bg-[#2563EB] text-white'
                : 'border-[#BFDBFE] bg-white text-[#1D4ED8]'
            }`}
          >
            <Volume2 className="h-3 w-3 shrink-0" />
            <span>指定電腦語音</span>
          </button>

          {allowParentRead && (
            <button
              type="button"
              data-testid="pronouncer-mode-parent-read"
              aria-pressed={pref.mode === 'parent-read'}
              onClick={() => {
                audioService.stopSpeech();
                onChangePref({ mode: 'parent-read' });
                setPickerOpen(false);
              }}
              className={`qv-btn inline-flex min-h-[34px] items-center gap-1 rounded-full border-2 px-2.5 py-1 text-[11px] font-extrabold ${
                pref.mode === 'parent-read'
                  ? 'border-[#1C1917] bg-[#1C1917] text-white'
                  : 'border-[#E5DFD3] bg-white text-[#57534E]'
              }`}
            >
              <VolumeX className="h-3 w-3 shrink-0" />
              <span>家長自己唸</span>
            </button>
          )}
        </div>

        {pref.mode !== 'parent-read' && (
          <button
            type="button"
            data-testid="pronouncer-toggle-picker"
            onClick={() => setPickerOpen((v) => !v)}
            className="qv-btn inline-flex min-h-[32px] items-center gap-1 rounded-xl border border-[#C4B5FD] bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#5B21B6]"
          >
            <span>
              {usingSyntheticFallback
                ? `4 種聲線預設`
                : `共 ${realVoices.length} 種英語發音官`}
            </span>
            {pickerOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        )}
      </div>

      {/* Current Active Voice Readout */}
      {pref.mode !== 'parent-read' && activeVoice && (
        <div
          data-testid="pronouncer-active-voice-badge"
          className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-[#5B21B6]"
        >
          <span>
            🎙️ 本題發音官：<strong>{activeVoice.name}</strong>（{activeVoice.accentLabelZh}
            {activeVoice.isEnhanced ? ' · 高音質' : ''}）
          </span>
          {pref.mode === 'shuffle' && (
            <div className="flex flex-wrap items-center gap-1">
              {ACCENT_FILTERS.map((af) => (
                <button
                  key={af.id}
                  type="button"
                  aria-pressed={accentFilter === af.id}
                  onClick={() => onChangePref({ mode: 'shuffle', accentFilter: af.id })}
                  className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${
                    accentFilter === af.id
                      ? 'border-[#5B21B6] bg-[#5B21B6] text-white'
                      : 'border-[#DDD6FE] bg-white text-[#6D28D9]'
                  }`}
                >
                  {af.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Expandable Voice Picker Drawer (scroll-contained for iPad landscape) */}
      {pickerOpen && pref.mode !== 'parent-read' && (
        <div
          data-testid="pronouncer-voice-picker-drawer"
          className="max-h-[44vh] overflow-y-auto rounded-xl border border-[#DDD6FE] bg-white p-2.5 space-y-2"
        >
          {usingSyntheticFallback && (
            <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-1.5 text-[11px] font-semibold text-[#92400E]">
              💡 目前裝置僅偵測到 {realVoices.length} 個系統英文語音，已自動啟用 4 種音色／語速發音官。若使用 iPad／iPhone，可到「設定 → 輔助使用 → 朗讀內容 → 聲音 → 英文」免費下載美式男聲、英式或澳式真人語音，回來立刻自動出現！
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {(filteredVoices.length > 0 ? filteredVoices : selectableVoices).map((v) => {
              const isSelected = pref.mode === 'fixed' && pref.voiceURI === v.voiceURI;
              return (
                <div
                  key={v.voiceURI}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 ${
                    isSelected
                      ? 'border-[#2563EB] bg-[#EFF6FF]'
                      : 'border-[#E5DFD3] bg-[#FAF8F4]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      onChangePref({
                        mode: 'fixed',
                        voiceURI: v.voiceURI,
                        voiceName: v.name,
                        lang: v.lang,
                      })
                    }
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="text-xs font-extrabold text-[#1C1917] truncate">
                      {isSelected ? '✓ ' : ''}
                      {v.name}
                    </div>
                    <div className="text-[10px] font-bold text-[#57534E]">
                      {v.accentLabelZh} · {v.lang}
                      {v.isEnhanced ? ' · ✨高音質' : ''}
                    </div>
                  </button>
                  <button
                    type="button"
                    aria-label={`試聽 ${v.name}`}
                    onClick={() => handleAudition(v)}
                    className="qv-btn shrink-0 inline-flex items-center gap-1 rounded-lg border border-[#BFDBFE] bg-white px-2 py-1 text-[10px] font-extrabold text-[#1D4ED8]"
                  >
                    <Volume2 className="h-3 w-3" />
                    <span>試聽</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
