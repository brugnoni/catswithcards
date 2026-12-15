import { describe, expect, it } from 'vitest';
import { moveSelection, reachable } from './MapScreen';

const node = (next: number[]) => ({ kind: 'fight' as const, next });
const map = [
  [node([0, 1]), node([1]), node([2])],
  [node([]), node([]), node([])],
];

describe('map keyboard navigation', () => {
  it('reaches the whole first floor, then the linked nodes', () => {
    expect(reachable({ map, position: null })).toEqual([0, 1, 2]);
    expect(reachable({ map, position: { floor: 1, column: 0 } })).toEqual([0, 1]);
  });

  it('cycles between reachable nodes with the arrows', () => {
    expect(moveSelection([0, 2], 0, 'ArrowRight')).toBe(2);
    expect(moveSelection([0, 2], 2, 'ArrowRight')).toBe(0);
    expect(moveSelection([0, 2], 0, 'ArrowLeft')).toBe(2);
    expect(moveSelection([2, 1], 1, 'ArrowRight')).toBe(2);
    expect(moveSelection([0, 2], 2, 'a')).toBe(2);
  });
});
