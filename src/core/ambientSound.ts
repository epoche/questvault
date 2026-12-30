import { audioService } from './audio';

export type AmbientSoundMode = 'off' | 'music-box' | 'soft-rain' | 'cafe-chords';

export interface AmbientModeMeta {
  id: AmbientSoundMode;
  emoji: string;
  labelEn: string;
  labelZh: string;
}

export const AMBIENT_SOUND_MODES: readonly AmbientModeMeta[] = [
  { id: 'off', emoji: '🔇', labelEn: 'Sound Off', labelZh: '關閉背景音' },
  { id: 'music-box', emoji: '🎼', labelEn: 'Music Box', labelZh: '星空音樂盒' },
  { id: 'soft-rain', emoji: '🌧️', labelEn: 'Soft Rain', labelZh: '窗邊暖雨聲' },
  { id: 'cafe-chords', emoji: '☕', labelEn: 'Cozy Café', labelZh: '咖啡廳和弦' },
];

// Gentle C-major pentatonic music-box melody (Hz)
const MUSIC_BOX_NOTES = [523.25, 659.25, 783.99, 987.77, 1046.5, 783.99, 659.25, 587.33];
// Cozy Rhodes-like major-7th chord progression (Hz)
const CAFE_CHORDS: readonly number[][] = [
  [261.63, 329.63, 392.0, 493.88], // Cmaj7
  [220.0, 261.63, 329.63, 392.0], // Am7
  [174.61, 220.0, 261.63, 329.63], // Fmaj7
  [196.0, 246.94, 293.66, 329.63], // G6
];

class AmbientSoundBox {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private rainFilter: BiquadFilterNode | null = null;
  private intervalId: number | null = null;
  private fadeDisconnectTimer: number | null = null;
  private rainSource: AudioBufferSourceNode | null = null;
  private mode: AmbientSoundMode = 'off';
  private step = 0;
  private sessionToken = 0;
  private unsubscribeMute: (() => void) | null = null;
  private modeListeners = new Set<(mode: AmbientSoundMode) => void>();

  private ensureContext(): { ctx: AudioContext; resumePromise: Promise<void> | null } | null {
    if (typeof window === 'undefined') return null;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx || this.ctx.state === 'closed') {
        this.ctx = new AudioCtx();
      }
      let resumePromise: Promise<void> | null = null;
      const stateStr = this.ctx.state as string;
      // Cover both standard 'suspended' and iOS Safari 'interrupted' AudioContext states
      if (stateStr !== 'running' && stateStr !== 'closed' && typeof this.ctx.resume === 'function') {
        const maybePromise = this.ctx.resume();
        if (maybePromise && typeof maybePromise.then === 'function') {
          resumePromise = maybePromise.catch(() => {});
        }
      }
      return { ctx: this.ctx, resumePromise };
    } catch {
      return null;
    }
  }

  private notifyModeListeners() {
    for (const fn of this.modeListeners) {
      try {
        fn(this.mode);
      } catch {
        // Ignore listener errors
      }
    }
  }

  subscribeMode(listener: (mode: AmbientSoundMode) => void): () => void {
    this.modeListeners.add(listener);
    return () => {
      this.modeListeners.delete(listener);
    };
  }

  getMode(): AmbientSoundMode {
    return this.mode;
  }

  stop(): void {
    this.sessionToken += 1;
    if (this.intervalId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.intervalId);
      this.intervalId = null;
    }
    if (this.fadeDisconnectTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.fadeDisconnectTimer);
      this.fadeDisconnectTimer = null;
    }
    if (this.rainSource) {
      try {
        this.rainSource.stop();
        this.rainSource.disconnect();
      } catch {
        // Safe cleanup
      }
      this.rainSource = null;
    }
    if (this.rainFilter) {
      try {
        this.rainFilter.disconnect();
      } catch {
        // Safe cleanup
      }
      this.rainFilter = null;
    }
    const prevMaster = this.masterGain;
    this.masterGain = null;
    if (prevMaster) {
      if (this.ctx && this.ctx.state !== 'closed') {
        try {
          const now = this.ctx.currentTime;
          prevMaster.gain.cancelScheduledValues(now);
          prevMaster.gain.setValueAtTime(prevMaster.gain.value, now);
          prevMaster.gain.linearRampToValueAtTime(0.0001, now + 0.15);
          if (typeof window !== 'undefined') {
            this.fadeDisconnectTimer = window.setTimeout(() => {
              this.fadeDisconnectTimer = null;
              try {
                prevMaster.disconnect();
              } catch {
                // Safe cleanup
              }
            }, 180);
          } else {
            prevMaster.disconnect();
          }
        } catch {
          try {
            prevMaster.disconnect();
          } catch {
            // Safe cleanup
          }
        }
      } else {
        try {
          prevMaster.disconnect();
        } catch {
          // Safe cleanup
        }
      }
    }
    if (this.unsubscribeMute) {
      this.unsubscribeMute();
      this.unsubscribeMute = null;
    }
    this.mode = 'off';
    this.step = 0;
    this.notifyModeListeners();
  }

  start(nextMode: AmbientSoundMode): AmbientSoundMode {
    this.stop();
    if (nextMode === 'off' || audioService.isMuted()) {
      return 'off';
    }

    const ensured = this.ensureContext();
    if (!ensured) return 'off';
    const { ctx, resumePromise } = ensured;
    const myToken = this.sessionToken;

    try {
      const master = ctx.createGain();
      const now = ctx.currentTime;
      master.gain.setValueAtTime(0.0001, now);
      master.gain.linearRampToValueAtTime(0.09, now + 0.4);
      master.connect(ctx.destination);
      this.masterGain = master;
      this.mode = nextMode;
      this.step = 0;

      // Auto-silence whenever the global QuestVault mute toggle is switched on
      this.unsubscribeMute = audioService.subscribeMute((muted) => {
        if (muted) this.stop();
      });

      const runWhenRunning = (fn: () => void) => {
        if (ctx.state === 'running') {
          fn();
        } else if (resumePromise) {
          resumePromise.then(() => {
            if (this.sessionToken === myToken && this.ctx === ctx && ctx.state === 'running') {
              fn();
            }
          });
        }
      };

      if (nextMode === 'soft-rain') {
        const sampleRate = ctx.sampleRate || 44100;
        const length = sampleRate * 2;
        const buffer = ctx.createBuffer(1, length, sampleRate);
        const data = buffer.getChannelData(0);
        // Warm brown/pink-filtered raindrop texture
        let last = 0;
        for (let i = 0; i < length; i += 1) {
          const white = Math.random() * 2 - 1;
          last = (last + 0.03 * white) / 1.03;
          data[i] = last * 2.8;
        }
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(920, now);

        src.connect(filter);
        filter.connect(master);
        src.start(now);
        this.rainSource = src;
        this.rainFilter = filter;
      } else if (nextMode === 'music-box') {
        const playPluck = () => {
          if (
            this.sessionToken !== myToken ||
            !this.ctx ||
            !this.masterGain ||
            this.ctx.state !== 'running'
          ) {
            return;
          }
          const t = this.ctx.currentTime;
          const freq = MUSIC_BOX_NOTES[this.step % MUSIC_BOX_NOTES.length];
          this.step += 1;

          const osc = this.ctx.createOscillator();
          const noteGain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t);
          noteGain.gain.setValueAtTime(0.0001, t);
          noteGain.gain.linearRampToValueAtTime(0.45, t + 0.02);
          noteGain.gain.exponentialRampToValueAtTime(0.0001, t + 1.35);

          osc.connect(noteGain);
          noteGain.connect(this.masterGain);
          osc.onended = () => {
            try {
              osc.disconnect();
              noteGain.disconnect();
            } catch {
              // Safe cleanup
            }
          };
          osc.start(t);
          osc.stop(t + 1.4);
        };
        runWhenRunning(playPluck);
        this.intervalId = window.setInterval(playPluck, 860);
      } else if (nextMode === 'cafe-chords') {
        const playChord = () => {
          if (
            this.sessionToken !== myToken ||
            !this.ctx ||
            !this.masterGain ||
            this.ctx.state !== 'running'
          ) {
            return;
          }
          const t = this.ctx.currentTime;
          const chord = CAFE_CHORDS[this.step % CAFE_CHORDS.length];
          this.step += 1;

          for (const freq of chord) {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, t);
            g.gain.setValueAtTime(0.0001, t);
            g.gain.linearRampToValueAtTime(0.16, t + 0.28);
            g.gain.exponentialRampToValueAtTime(0.0001, t + 2.8);
            osc.connect(g);
            g.connect(this.masterGain);
            osc.onended = () => {
              try {
                osc.disconnect();
                g.disconnect();
              } catch {
                // Safe cleanup
              }
            };
            osc.start(t);
            osc.stop(t + 2.9);
          }
        };
        runWhenRunning(playChord);
        this.intervalId = window.setInterval(playChord, 2900);
      }

      this.notifyModeListeners();
      return this.mode;
    } catch {
      this.stop();
      return 'off';
    }
  }
}

export const ambientSoundBox = new AmbientSoundBox();
