// The Web Audio context and its three volumes: master, music and effects.
// Without audio support every call does nothing and nothing throws.

export type Channel = 'master' | 'music' | 'effects';

export interface AudioSettings {
  volume: Record<Channel, number>;
  muted: boolean;
}

export interface Audio {
  /** The context, created on first use; null where the browser has no audio. */
  context(): AudioContext | null;
  /** Where a music or effects sound connects to; null where the browser has no audio. */
  input(channel: 'music' | 'effects'): AudioNode | null;
  setVolume(channel: Channel, value: number): void;
  /** Silences everything and keeps the slider values. */
  setMuted(muted: boolean): void;
  /** Browsers start the context suspended until a user gesture; call this from one. */
  resume(): void;
}

const makeContext = (): AudioContext | null =>
  typeof AudioContext === 'undefined' ? null : new AudioContext();

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** `make` is a parameter so tests need no browser. */
export function createAudio(
  settings: AudioSettings,
  make: () => AudioContext | null = makeContext,
): Audio {
  const volume = { ...settings.volume };
  let muted = settings.muted;
  let nodes: { context: AudioContext; gains: Record<Channel, GainNode> } | null = null;
  let failed = false;

  const apply = () => {
    if (!nodes) return;
    nodes.gains.master.gain.value = muted ? 0 : volume.master;
    nodes.gains.music.gain.value = volume.music;
    nodes.gains.effects.gain.value = volume.effects;
  };

  const open = () => {
    if (nodes || failed) return nodes;
    try {
      const context = make();
      if (!context) throw new Error('no audio');
      const master = context.createGain();
      const music = context.createGain();
      const effects = context.createGain();
      master.connect(context.destination);
      music.connect(master);
      effects.connect(master);
      nodes = { context, gains: { master, music, effects } };
      apply();
    } catch {
      failed = true;
    }
    return nodes;
  };

  return {
    context: () => open()?.context ?? null,
    input: (channel) => open()?.gains[channel] ?? null,
    setVolume(channel, value) {
      if (!Number.isFinite(value)) return;
      volume[channel] = clamp(value);
      apply();
    },
    setMuted(value) {
      muted = value;
      apply();
    },
    resume() {
      void open()?.context.resume();
    },
  };
}

/** Resumes the audio on the first click, tap or key press. */
export function listenForGesture(audio: Audio, target: EventTarget = document) {
  const events = ['pointerdown', 'keydown'];
  const resume = () => {
    audio.resume();
    for (const event of events) target.removeEventListener(event, resume);
  };
  for (const event of events) target.addEventListener(event, resume);
}
