// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ambientSoundBox, type AmbientSoundMode } from '../src/core/ambientSound';
import { audioService } from '../src/core/audio';

interface MockAudioParam {
  value: number;
  setValueAtTime: ReturnType<typeof vi.fn>;
  linearRampToValueAtTime: ReturnType<typeof vi.fn>;
  exponentialRampToValueAtTime: ReturnType<typeof vi.fn>;
  cancelScheduledValues: ReturnType<typeof vi.fn>;
}

function makeAudioParam(initial = 0.09): MockAudioParam {
  return {
    value: initial,
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    cancelScheduledValues: vi.fn(),
  };
}

class MockOscillatorNode {
  type = 'sine';
  frequency = makeAudioParam(440);
  onended: (() => void) | null = null;
  connect = vi.fn();
  disconnect = vi.fn();
  start = vi.fn();
  stop = vi.fn();
}

class MockGainNode {
  gain = makeAudioParam(0.09);
  connect = vi.fn();
  disconnect = vi.fn();
}

class MockBufferSourceNode {
  buffer: unknown = null;
  loop = false;
  connect = vi.fn();
  disconnect = vi.fn();
  start = vi.fn();
  stop = vi.fn();
}

class MockBiquadFilterNode {
  type = 'lowpass';
  frequency = makeAudioParam(920);
  connect = vi.fn();
  disconnect = vi.fn();
}

class MockAudioContext {
  static instances: MockAudioContext[] = [];
  static nextInitialState: string = 'running';
  static deferResume = false;

  state: string;
  currentTime = 1.0;
  sampleRate = 44100;
  destination = { kind: 'destination' };

  oscillators: MockOscillatorNode[] = [];
  gains: MockGainNode[] = [];
  bufferSources: MockBufferSourceNode[] = [];
  filters: MockBiquadFilterNode[] = [];
  resumeCalls = 0;
  private resumeResolvers: Array<() => void> = [];

  constructor() {
    this.state = MockAudioContext.nextInitialState;
    MockAudioContext.instances.push(this);
  }

  resume = vi.fn(() => {
    this.resumeCalls += 1;
    if (MockAudioContext.deferResume) {
      return new Promise<void>((resolve) => {
        this.resumeResolvers.push(() => {
          this.state = 'running';
          resolve();
        });
      });
    }
    this.state = 'running';
    return Promise.resolve();
  });

  resolveNextDeferredResume() {
    const fn = this.resumeResolvers.shift();
    fn?.();
  }

  createGain = vi.fn(() => {
    const g = new MockGainNode();
    this.gains.push(g);
    return g;
  });

  createOscillator = vi.fn(() => {
    const osc = new MockOscillatorNode();
    this.oscillators.push(osc);
    return osc;
  });

  createBuffer = vi.fn((_channels: number, length: number) => ({
    getChannelData: () => new Float32Array(length),
  }));

  createBufferSource = vi.fn(() => {
    const src = new MockBufferSourceNode();
    this.bufferSources.push(src);
    return src;
  });

  createBiquadFilter = vi.fn(() => {
    const f = new MockBiquadFilterNode();
    this.filters.push(f);
    return f;
  });
}

describe('ambientSound.ts — iOS Safari interrupted recovery, sessionToken race guard & mute sync', () => {
  const originalAudioContext = window.AudioContext;

  beforeEach(() => {
    vi.useFakeTimers();
    // Close any prior MockAudioContext instances BEFORE clearing & resetting singleton state
    for (const ctx of MockAudioContext.instances) {
      ctx.state = 'closed';
    }
    ambientSoundBox.stop();
    audioService.setMuted(false);
    MockAudioContext.instances = [];
    MockAudioContext.nextInitialState = 'running';
    MockAudioContext.deferResume = false;
    (window as unknown as { AudioContext: unknown }).AudioContext = MockAudioContext;
  });

  afterEach(() => {
    ambientSoundBox.stop();
    audioService.setMuted(false);
    for (const ctx of MockAudioContext.instances) {
      ctx.state = 'closed';
    }
    (window as unknown as { AudioContext: unknown }).AudioContext = originalAudioContext;
    vi.useRealTimers();
  });

  it('recovers from iOS Safari non-standard "interrupted" state, emits initial pluck once resumed, and disconnects nodes on osc.onended', async () => {
    MockAudioContext.nextInitialState = 'interrupted';
    MockAudioContext.deferResume = true;

    const mode = ambientSoundBox.start('music-box');
    expect(mode).toBe('music-box');
    expect(MockAudioContext.instances).toHaveLength(1);
    const ctx = MockAudioContext.instances[0];

    expect(ctx.resumeCalls).toBe(1);
    expect(ctx.oscillators).toHaveLength(0); // waiting for async resume

    // Resolve iOS resume -> initial music-box pluck fires immediately
    ctx.resolveNextDeferredResume();
    await Promise.resolve();
    await Promise.resolve();

    expect(ctx.oscillators).toHaveLength(1);
    const firstOsc = ctx.oscillators[0];
    const noteGain = ctx.gains[1]; // index 0 is masterGain, index 1 is noteGain
    expect(firstOsc.start).toHaveBeenCalledTimes(1);
    expect(firstOsc.stop).toHaveBeenCalledTimes(1);
    expect(typeof firstOsc.onended).toBe('function');

    // Trigger onended -> both oscillator and noteGain disconnect cleanly (no iOS node leak)
    firstOsc.onended?.();
    expect(firstOsc.disconnect).toHaveBeenCalledTimes(1);
    expect(noteGain.disconnect).toHaveBeenCalledTimes(1);
  });

  it('blocks ghost audio solely via monotonic sessionToken when switching modes before stale async resume() resolves (masterGain stays non-null)', async () => {
    MockAudioContext.nextInitialState = 'interrupted';
    MockAudioContext.deferResume = true;

    // Session #1: music-box awaiting deferred resume #1
    ambientSoundBox.start('music-box');
    const ctx = MockAudioContext.instances[0];
    expect(ctx.resumeCalls).toBe(1);
    expect(ctx.oscillators).toHaveLength(0);

    // Before resume #1 resolves, user switches to soft-rain -> masterGain is NOW NON-NULL (active session #2!)
    expect(ambientSoundBox.start('soft-rain')).toBe('soft-rain');
    expect(ctx.bufferSources).toHaveLength(1);

    // Now stale resume #1 resolves (ctx.state becomes 'running' AND this.masterGain is non-null!)
    // ONLY monotonic sessionToken prevents stale music-box playPluck from firing ghost oscillators
    ctx.resolveNextDeferredResume();
    await Promise.resolve();
    await Promise.resolve();
    vi.advanceTimersByTime(3000);

    expect(ctx.oscillators).toHaveLength(0);
    expect(ambientSoundBox.getMode()).toBe('soft-rain');
  });

  it('auto-silences immediately when global audioService mute turns ON and refuses to start while muted', () => {
    const seenModes: AmbientSoundMode[] = [];
    const unsub = ambientSoundBox.subscribeMode((m) => seenModes.push(m));

    expect(ambientSoundBox.start('cafe-chords')).toBe('cafe-chords');
    const ctx = MockAudioContext.instances[MockAudioContext.instances.length - 1];
    // Cmaj7 chord = 4 triangle oscillators
    expect(ctx.oscillators).toHaveLength(4);
    for (const osc of ctx.oscillators) {
      osc.onended?.();
      expect(osc.disconnect).toHaveBeenCalledTimes(1);
    }

    // Global mute immediately silences ambientSoundBox and notifies mode subscribers
    audioService.setMuted(true);
    expect(ambientSoundBox.getMode()).toBe('off');
    expect(seenModes[seenModes.length - 1]).toBe('off');

    // Trying to start while muted returns 'off' without spawning new nodes
    const oscCountBefore = ctx.oscillators.length;
    expect(ambientSoundBox.start('music-box')).toBe('off');
    expect(ctx.oscillators.length).toBe(oscCountBefore);

    unsub();
  });

  it('synthesizes looping low-pass soft-rain noise and stops/disconnects source, filter & masterGain cleanly on stop()', () => {
    expect(ambientSoundBox.start('soft-rain')).toBe('soft-rain');
    const ctx = MockAudioContext.instances[MockAudioContext.instances.length - 1];
    expect(ctx.bufferSources).toHaveLength(1);
    expect(ctx.bufferSources[0].loop).toBe(true);
    expect(ctx.bufferSources[0].start).toHaveBeenCalledTimes(1);
    expect(ctx.filters).toHaveLength(1);
    expect(ctx.filters[0].type).toBe('lowpass');

    const masterGain = ctx.gains[0];
    ambientSoundBox.stop();
    expect(ctx.bufferSources[0].stop).toHaveBeenCalledTimes(1);
    expect(ctx.bufferSources[0].disconnect).toHaveBeenCalledTimes(1);
    expect(ctx.filters[0].disconnect).toHaveBeenCalledTimes(1);

    // Master gain fades out and disconnects after 180ms timer
    vi.advanceTimersByTime(200);
    expect(masterGain.disconnect).toHaveBeenCalledTimes(1);
  });
});
