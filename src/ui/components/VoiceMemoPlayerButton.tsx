import React, { useEffect, useRef, useState } from 'react';
import { Mic, Play } from 'lucide-react';
import { loadVoiceMemo } from '../../core/voiceMemoStore';

interface VoiceMemoPlayerButtonProps {
  voiceMemoId: string;
  durationSec?: number;
  labelZh?: string;
}

/**
 * Reusable on-demand voice memo loader & `<audio>` player for spoken sentences
 * recorded in Stage 3 (`ScaffoldedSentenceStudio`). Properly revokes Object URLs on unmount.
 */
export const VoiceMemoPlayerButton: React.FC<VoiceMemoPlayerButtonProps> = ({
  voiceMemoId,
  durationSec,
  labelZh,
}) => {
  const [state, setState] = useState<'idle' | 'loading' | 'ready' | 'missing'>('idle');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const urlRef = useRef<string | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (urlRef.current) {
        URL.revokeObjectURL(urlRef.current);
        urlRef.current = null;
      }
    };
  }, []);

  const handleLoad = async () => {
    if (state === 'loading' || state === 'ready') return;
    setState('loading');
    try {
      const rec = await loadVoiceMemo(voiceMemoId);
      if (!mountedRef.current) return;
      if (!rec?.blob) {
        setState('missing');
        return;
      }
      const nextUrl = URL.createObjectURL(rec.blob);
      urlRef.current = nextUrl;
      setAudioUrl(nextUrl);
      setState('ready');
    } catch {
      if (mountedRef.current) setState('missing');
    }
  };

  if (state === 'ready' && audioUrl) {
    return (
      <div className="pt-1" data-testid={`voice-memo-player-${voiceMemoId}`}>
        <audio controls src={audioUrl} className="w-full h-9" />
      </div>
    );
  }

  if (state === 'missing') {
    return (
      <p
        data-testid={`voice-memo-missing-${voiceMemoId}`}
        className="text-[11px] font-bold text-[#78716C]"
      >
        🎙️ （本機未找到此語音檔：可能已超過本機保留上限自動清理，或錄製於另一台裝置）
      </p>
    );
  }

  return (
    <button
      type="button"
      data-testid={`voice-memo-load-${voiceMemoId}`}
      disabled={state === 'loading'}
      onClick={() => void handleLoad()}
      className="qv-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#FBCFE8] bg-[#FDF2F8] px-3 py-1 text-xs font-extrabold text-[#BE185D] hover:bg-[#FCE7F3] disabled:opacity-60"
    >
      {state === 'loading' ? (
        <Mic className="h-3.5 w-3.5 animate-pulse" />
      ) : (
        <Play className="h-3.5 w-3.5 fill-current" />
      )}
      <span>
        {state === 'loading'
          ? '載入錄音中…'
          : labelZh ??
            `播放孩子錄音${durationSec ? `（${durationSec} 秒）` : ''}`}
      </span>
    </button>
  );
};
