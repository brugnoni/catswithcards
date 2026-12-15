import { describe, expect, it } from 'vitest';
import { createStreams } from '../rng';
import { generateMap, type ActMap } from './generate';

const mapFor = (seed: string) => generateMap(createStreams(seed))[0];
const maps = Array.from({ length: 500 }, (_, i) => mapFor(`seed-${i}`));
const floor = (map: ActMap, number: number) => map[number - 1] ?? [];
const kinds = (number: number) =>
  new Set(maps.flatMap((map) => floor(map, number).map((node) => node.kind)));

describe('generateMap', () => {
  it('gives the same map for the same seed and advances only the map stream', () => {
    const streams = createStreams('seed');
    const [map, next] = generateMap(streams);
    expect(mapFor('seed')).toEqual(map);
    expect(next.map).not.toEqual(streams.map);
    expect({ ...next, map: streams.map }).toEqual(streams);
  });

  it('has 8 floors of 3 or 4 columns and a single boss node', () => {
    const widths = new Set<number>();
    for (const map of maps) {
      expect(map).toHaveLength(8);
      widths.add(floor(map, 1).length);
      for (const nodes of map.slice(0, 7)) expect(nodes).toHaveLength(floor(map, 1).length);
      expect(floor(map, 8)).toEqual([{ kind: 'boss', next: [] }]);
    }
    expect(widths).toEqual(new Set([3, 4]));
  });

  it('places the node kinds on their floors', () => {
    expect(kinds(1)).toEqual(new Set(['fight']));
    expect(kinds(4)).toEqual(new Set(['treasure']));
    expect(kinds(7)).toEqual(new Set(['campfire']));
    for (const number of [2, 3])
      expect(kinds(number)).toEqual(new Set(['fight', 'vendor', 'event']));
    for (const number of [5, 6])
      expect(kinds(number)).toEqual(new Set(['fight', 'elite', 'vendor', 'event']));
  });

  it('only links adjacent columns, without crossing paths', () => {
    for (const map of maps)
      for (const nodes of map.slice(0, 6))
        nodes.forEach((node, column) => {
          for (const to of node.next) expect(Math.abs(to - column)).toBeLessThanOrEqual(1);
          if (node.next.includes(column + 1)) expect(nodes[column + 1]?.next).not.toContain(column);
        });
  });

  it('reaches every node from floor 1 and the boss from every node', () => {
    for (const map of maps)
      map.slice(0, 7).forEach((nodes, i) => {
        for (const node of nodes) expect(node.next.length).toBeGreaterThan(0);
        const reached = new Set(nodes.flatMap((node) => node.next));
        expect(reached.size).toBe(map[i + 1]?.length);
      });
  });

  it('branches', () => {
    expect(maps.every((map) => map.flat().some((node) => node.next.length > 1))).toBe(true);
  });
});
