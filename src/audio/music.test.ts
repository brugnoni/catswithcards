import { describe, expect, it, vi } from 'vitest';
import { createAudio } from './audio';
import { createMusic } from './music';

function setup(state = 'running', ok = true) {
  const gains: { gain: Record<string, unknown>; connect: ReturnType<typeof vi.fn> }[] = [];
  const sources: {
    loop: boolean;
    start: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
  }[] = [];
  const listeners: (() => void)[] = [];
  const context = {
    state,
    currentTime: 5,
    destination: {},
    resume: vi.fn(() => Promise.resolve()),
    addEventListener: (_: string, fn: () => void) => listeners.push(fn),
    decodeAudioData: vi.fn(() => Promise.resolve({})),
    createGain: () => {
      const node = {
        gain: { value: 1, setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn() },
        connect: vi.fn(),
      };
      gains.push(node);
      return node;
    },
    createBufferSource: () => {
      const node = { loop: false, buffer: null, connect: vi.fn(), start: vi.fn(), stop: vi.fn() };
      sources.push(node);
      return node;
    },
  };
  const audio = createAudio(
    { volume: { master: 1, music: 1, effects: 1 }, muted: false },
    () => context as unknown as AudioContext,
  );
  const fetchFile = vi.fn((url: string) =>
    Promise.resolve({ ok, arrayBuffer: () => Promise.resolve(new ArrayBuffer(1)), url }),
  ) as unknown as typeof fetch;
  const music = createMusic(audio, fetchFile, '/b/');
  return { context, gains, sources, listeners, fetchFile, music };
}
const flush = () => new Promise((resolve) => setTimeout(resolve));

describe('music', () => {
  it('loops the track through the music gain', async () => {
    const { music, sources, gains, fetchFile } = setup();
    music.play('map');
    await flush();
    expect(fetchFile).toHaveBeenCalledWith('/b/music/map.ogg');
    expect(sources[0]!.loop).toBe(true);
    expect(sources[0]!.start).toHaveBeenCalled();
    // gains: master, music, effects, then the track's
    expect(gains[3]!.connect).toHaveBeenCalledWith(gains[1]);
  });

  it('crossfades into the next track for about a second', async () => {
    const { music, sources, gains } = setup();
    music.play('map');
    await flush();
    music.play('fight');
    await flush();
    expect(gains[4]!.gain.linearRampToValueAtTime).toHaveBeenCalledWith(1, 6);
    expect(gains[3]!.gain.linearRampToValueAtTime).toHaveBeenCalledWith(0, 6);
    expect(sources[0]!.stop).toHaveBeenCalledWith(6);
  });

  it('plays nothing until the context runs', async () => {
    const { music, sources, listeners, context, fetchFile } = setup('suspended');
    music.play('map');
    await flush();
    expect(fetchFile).not.toHaveBeenCalled();
    context.state = 'running';
    listeners.forEach((fn) => fn());
    await flush();
    expect(sources).toHaveLength(1);
  });

  it('skips a failed file without an error', async () => {
    const { music, sources } = setup('running', false);
    music.play('boss');
    await flush();
    expect(sources).toHaveLength(0);
  });
});
