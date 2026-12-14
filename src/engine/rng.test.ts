import { describe, expect, it } from 'vitest';
import {
  createStreams,
  nextFloat,
  nextInt,
  pick,
  shuffle,
  type StreamName,
  type Streams,
} from './rng';

function draw(streams: Streams, names: StreamName[]) {
  const drawn: Record<StreamName, number[]> = { shuffle: [], ai: [], loot: [], map: [] };
  for (const name of names) {
    const [value, next] = nextFloat(streams, name);
    drawn[name].push(value);
    streams = next;
  }
  return { drawn, streams };
}

const five = (name: StreamName) => Array<StreamName>(5).fill(name);

describe('rng streams', () => {
  it('gives the same sequence per stream for the same seed', () => {
    const a = draw(createStreams('cats'), five('ai')).drawn.ai;
    expect(draw(createStreams('cats'), five('ai')).drawn.ai).toEqual(a);
    expect(draw(createStreams('dogs'), five('ai')).drawn.ai).not.toEqual(a);
    expect(draw(createStreams('cats'), five('map')).drawn.map).not.toEqual(a);
    expect(a.every((v) => v >= 0 && v < 1)).toBe(true);
  });

  it('keeps each stream sequence when draws are interleaved', () => {
    const names: StreamName[] = ['shuffle', 'ai', 'loot', 'map'];
    const mixed = draw(
      createStreams('cats'),
      names.flatMap((n) => [n, ...names]),
    ).drawn;
    for (const name of names) {
      const alone = draw(createStreams('cats'), Array<StreamName>(mixed[name].length).fill(name));
      expect(mixed[name]).toEqual(alone.drawn[name]);
    }
  });

  it('never mutates its input', () => {
    const streams = createStreams('cats');
    const items = [1, 2, 3, 4, 5];
    shuffle(streams, 'shuffle', items);
    expect(streams).toEqual(createStreams('cats'));
    expect(items).toEqual([1, 2, 3, 4, 5]);
  });

  it('continues the same sequence after a JSON round trip', () => {
    const { streams } = draw(createStreams('cats'), five('loot'));
    const reloaded = JSON.parse(JSON.stringify(streams)) as Streams;
    expect(draw(reloaded, five('loot')).drawn).toEqual(draw(streams, five('loot')).drawn);
  });

  it('keeps nextInt within inclusive bounds over 10,000 draws', () => {
    let streams = createStreams('cats');
    const seen = new Set<number>();
    for (let i = 0; i < 10_000; i++) {
      const [value, next] = nextInt(streams, 'loot', -2, 3);
      seen.add(value);
      streams = next;
    }
    expect([...seen].sort((a, b) => a - b)).toEqual([-2, -1, 0, 1, 2, 3]);
  });

  it('picks an item and shuffles into a permutation', () => {
    const items = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const [picked, streams] = pick(createStreams('cats'), 'loot', items);
    expect(items).toContain(picked);
    const [shuffled] = shuffle(streams, 'shuffle', items);
    expect(shuffled).not.toEqual(items);
    expect([...shuffled].sort()).toEqual(items);
  });

  it('fails loudly when picking from nothing', () => {
    expect(() => pick(createStreams('cats'), 'loot', [])).toThrow('loot');
  });
});
