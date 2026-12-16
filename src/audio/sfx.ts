// Sound effects made of oscillators and noise: no audio files. Calm and short.

import type { Audio } from './audio';

type Wave = 'sine' | 'triangle' | 'square';

/** A sound starts nodes at `t` and returns the one that ends last, so the voice can be freed. */
type Sound = (ctx: AudioContext, out: AudioNode, t: number) => AudioScheduledSourceNode;

/** A pitch gliding from `from` to `to` Hz over `length` seconds, fading out. */
function tone(
  ctx: AudioContext,
  out: AudioNode,
  t: number,
  from: number,
  to: number,
  length: number,
  peak = 0.2,
  wave: Wave = 'sine',
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = wave;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + length);
  gain.gain.setValueAtTime(peak, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain);
  gain.connect(out);
  osc.start(t);
  osc.stop(t + length + 0.02);
  return osc;
}

/** A burst of noise through a low-pass filter that closes from `from` to `to` Hz. */
function thump(
  ctx: AudioContext,
  out: AudioNode,
  t: number,
  from: number,
  to: number,
  length: number,
  peak = 0.25,
) {
  const source = ctx.createBufferSource();
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(from, t);
  filter.frequency.exponentialRampToValueAtTime(to, t + length);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(peak, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(out);
  source.start(t);
  source.stop(t + length + 0.02);
  return source;
}

/** Notes one after another, `gap` seconds apart; the last one rings for `last` seconds. */
const notes =
  (pitches: number[], gap: number, last = 0.2, wave: Wave = 'sine'): Sound =>
  (ctx, out, t) =>
    pitches
      .map((pitch, i) =>
        tone(
          ctx,
          out,
          t + i * gap,
          pitch,
          pitch,
          i === pitches.length - 1 ? last : gap * 1.6,
          0.15,
          wave,
        ),
      )
      .at(-1)!;

export const SOUNDS = {
  click: (ctx, out, t) => tone(ctx, out, t, 880, 660, 0.05, 0.12),
  card: (ctx, out, t) => tone(ctx, out, t, 440, 520, 0.09, 0.15, 'triangle'),
  attack: (ctx, out, t) => {
    thump(ctx, out, t, 2000, 300, 0.12);
    return tone(ctx, out, t, 180, 80, 0.14, 0.25);
  },
  block: (ctx, out, t) => {
    tone(ctx, out, t, 330, 330, 0.16, 0.12, 'triangle');
    return tone(ctx, out, t + 0.04, 495, 495, 0.16, 0.1, 'triangle');
  },
  heal: notes([523, 659, 784], 0.08, 0.25),
  catHit: (ctx, out, t) => {
    thump(ctx, out, t, 1200, 200, 0.18, 0.25);
    return tone(ctx, out, t, 220, 110, 0.2, 0.2, 'triangle');
  },
  absorb: (ctx, out, t) => tone(ctx, out, t, 150, 100, 0.12, 0.25),
  fall: (ctx, out, t) => tone(ctx, out, t, 330, 110, 0.5, 0.2, 'triangle'),
  endTurn: (ctx, out, t) => tone(ctx, out, t, 392, 294, 0.22, 0.15),
  fightWon: notes([523, 659, 784, 1047], 0.12, 0.35),
  runWon: notes([523, 659, 784, 1047, 1319], 0.14, 0.7),
  runLost: notes([330, 277, 233], 0.2, 0.5, 'triangle'),
  achievement: notes([784, 1047, 1568], 0.1, 0.3),
} satisfies Record<string, Sound>;

export type SoundName = keyof typeof SOUNDS;

/** A busy turn must not pile up into noise: sounds past this many at once are dropped. */
const MAX_VOICES = 6;

/** `play` does nothing where the browser has no audio. */
export function createSfx(audio: Audio, maxVoices = MAX_VOICES) {
  let voices = 0;
  return {
    play(name: SoundName) {
      const ctx = audio.context();
      const out = audio.input('effects');
      if (!ctx || !out || voices >= maxVoices) return;
      voices++;
      try {
        SOUNDS[name](ctx, out, ctx.currentTime).onended = () => voices--;
      } catch {
        voices--;
      }
    },
  };
}
