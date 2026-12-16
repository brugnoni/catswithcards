import { describe, expect, it, vi } from 'vitest';
import type { Audio } from './audio';
import { createSfx, SOUNDS, type SoundName } from './sfx';

/** The little of Web Audio the sounds touch. Every node records what happens to it. */
interface FakeNode {
  kind: string;
  connect: ReturnType<typeof vi.fn>;
  start: ReturnType<typeof vi.fn>;
  stop: ReturnType<typeof vi.fn>;
  onended: (() => void) | null;
}

function fake() {
  const nodes: FakeNode[] = [];
  const param = () => ({
    setValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
  });
  const node = (kind: string) => {
    const made: FakeNode & Record<string, unknown> = {
      kind,
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
      onended: null,
      frequency: param(),
      gain: param(),
      type: '',
      buffer: null as unknown,
    };
    nodes.push(made);
    return made;
  };
  const context = {
    currentTime: 1,
    sampleRate: 8000,
    createOscillator: () => node('oscillator'),
    createGain: () => node('gain'),
    createBufferSource: () => node('noise'),
    createBiquadFilter: () => node('filter'),
    createBuffer: (_channels: number, length: number) => ({
      getChannelData: () => new Float32Array(length),
    }),
  };
  const effects = {} as AudioNode;
  const audio: Audio = {
    context: () => context as unknown as AudioContext,
    input: (channel) => (channel === 'effects' ? effects : null),
    setVolume() {},
    setMuted() {},
    resume() {},
  };
  const sources = () => nodes.filter((n) => n.kind === 'oscillator' || n.kind === 'noise');
  return { audio, nodes, sources, effects };
}

const NAMES = Object.keys(SOUNDS) as SoundName[];

describe('sound set', () => {
  it('has the sounds the game plays', () => {
    expect([...NAMES].sort()).toEqual(
      [
        'absorb',
        'achievement',
        'attack',
        'block',
        'card',
        'catHit',
        'click',
        'endTurn',
        'fall',
        'fightWon',
        'heal',
        'runLost',
        'runWon',
      ].sort(),
    );
  });

  it.each(NAMES)('%s starts and stops every source and reaches the effects channel', (name) => {
    const { audio, nodes, sources, effects } = fake();
    createSfx(audio).play(name);
    expect(sources().length).toBeGreaterThan(0);
    for (const source of sources()) {
      expect(source.start).toHaveBeenCalledTimes(1);
      expect(source.stop).toHaveBeenCalledTimes(1);
      expect(source.start.mock.calls[0]![0]).toBeGreaterThanOrEqual(1);
    }
    expect(nodes.some((n) => n.connect.mock.calls.some(([to]) => to === effects))).toBe(true);
  });
});

describe('createSfx', () => {
  it('drops sounds past the voice limit and takes new ones when a voice ends', () => {
    const { audio, sources } = fake();
    const sfx = createSfx(audio, 3);
    for (let i = 0; i < 10; i++) sfx.play('click');
    expect(sources()).toHaveLength(3);
    sources()[0]!.onended!();
    sfx.play('click');
    sfx.play('click');
    expect(sources()).toHaveLength(4);
  });

  it('plays nothing without audio support', () => {
    const none: Audio = {
      context: () => null,
      input: () => null,
      setVolume() {},
      setMuted() {},
      resume() {},
    };
    expect(() => createSfx(none).play('card')).not.toThrow();
  });
});
