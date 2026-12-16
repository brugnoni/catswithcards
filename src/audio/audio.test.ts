import { describe, expect, it, vi } from 'vitest';
import { createAudio, listenForGesture } from './audio';

/** The little of Web Audio the module touches. */
function fakeContext() {
  const gains: { gain: { value: number }; connect: ReturnType<typeof vi.fn> }[] = [];
  const context = {
    destination: { name: 'destination' },
    state: 'suspended',
    resume: vi.fn(() => Promise.resolve()),
    createGain: () => {
      const node = { gain: { value: 1 }, connect: vi.fn() };
      gains.push(node);
      return node;
    },
  };
  return { context: context as unknown as AudioContext, gains, raw: context };
}

const start = { volume: { master: 0.8, music: 0.5, effects: 0.8 }, muted: false };

describe('audio', () => {
  it('creates the context only when first needed', () => {
    const { context } = fakeContext();
    const make = vi.fn(() => context);
    const audio = createAudio(start, make);
    expect(make).not.toHaveBeenCalled();
    audio.context();
    audio.input('music');
    expect(make).toHaveBeenCalledTimes(1);
  });

  it('routes music and effects through master to the output', () => {
    const { context, gains, raw } = fakeContext();
    const audio = createAudio(start, () => context);
    const music = audio.input('music');
    const effects = audio.input('effects');
    const [master, musicGain, effectsGain] = gains;
    expect(music).toBe(musicGain);
    expect(effects).toBe(effectsGain);
    expect(master!.connect).toHaveBeenCalledWith(raw.destination);
    expect(musicGain!.connect).toHaveBeenCalledWith(master);
    expect(effectsGain!.connect).toHaveBeenCalledWith(master);
    expect(gains.map((g) => g.gain.value)).toEqual([0.8, 0.5, 0.8]);
  });

  it('clamps volumes to 0..1, also before the context exists', () => {
    const { context, gains } = fakeContext();
    const audio = createAudio(start, () => context);
    audio.setVolume('music', 7);
    audio.setVolume('effects', -2);
    audio.setVolume('master', Number.NaN);
    audio.context();
    expect(gains.map((g) => g.gain.value)).toEqual([0.8, 1, 0]);
  });

  it('mutes without losing the slider values', () => {
    const { context, gains } = fakeContext();
    const audio = createAudio(start, () => context);
    audio.context();
    audio.setMuted(true);
    expect(gains[0]!.gain.value).toBe(0);
    audio.setVolume('master', 0.4);
    expect(gains[0]!.gain.value).toBe(0);
    audio.setMuted(false);
    expect(gains[0]!.gain.value).toBe(0.4);
    expect(gains[1]!.gain.value).toBe(0.5);
  });

  it('starts muted when the profile says so', () => {
    const { context, gains } = fakeContext();
    createAudio({ ...start, muted: true }, () => context).context();
    expect(gains[0]!.gain.value).toBe(0);
  });

  it('resumes a suspended context', () => {
    const { context, raw } = fakeContext();
    createAudio(start, () => context).resume();
    expect(raw.resume).toHaveBeenCalledTimes(1);
  });

  it('is a silent no-op without audio support', () => {
    const none = createAudio(start, () => null);
    expect(none.context()).toBeNull();
    expect(none.input('music')).toBeNull();
    expect(() => {
      none.setVolume('master', 0.2);
      none.setMuted(true);
      none.resume();
    }).not.toThrow();
    const broken = createAudio(start, () => {
      throw new Error('no audio');
    });
    expect(broken.context()).toBeNull();
    expect(() => broken.resume()).not.toThrow();
  });
});

describe('listenForGesture', () => {
  it('resumes the audio on the first gesture only', () => {
    const { context, raw } = fakeContext();
    const target = new EventTarget();
    listenForGesture(
      createAudio(start, () => context),
      target,
    );
    expect(raw.resume).not.toHaveBeenCalled();
    target.dispatchEvent(new Event('pointerdown'));
    target.dispatchEvent(new Event('keydown'));
    target.dispatchEvent(new Event('pointerdown'));
    expect(raw.resume).toHaveBeenCalledTimes(1);
  });
});
