import { extraElite } from '../mischief';
import { nextFloat, nextInt, type Streams } from '../rng';

export type NodeKind = 'fight' | 'elite' | 'vendor' | 'campfire' | 'treasure' | 'event' | 'boss';

export interface MapNode {
  kind: NodeKind;
  /** Indexes into the next floor. */
  next: readonly number[];
}

/** `map[floor - 1][column]`; the last floor is the single boss node. */
export type ActMap = readonly (readonly MapNode[])[];

const FLOORS = 8;
const DIAGONAL_CHANCE = 0.35;

/** Weights per floor (tune). */
const EARLY = { fight: 60, vendor: 15, event: 25 };
const LATE = { fight: 45, elite: 25, vendor: 10, event: 20 };
const FLOOR_KINDS: readonly Partial<Record<NodeKind, number>>[] = [
  { fight: 1 },
  EARLY,
  EARLY,
  { treasure: 1 },
  LATE,
  LATE,
  { campfire: 1 },
];

export function generateMap(streams: Streams, mischief = 0): [ActMap, Streams] {
  const chance = (probability: number) => {
    let value: number;
    [value, streams] = nextFloat(streams, 'map');
    return value < probability;
  };
  const kind = (weights: Partial<Record<NodeKind, number>>): NodeKind => {
    const entries = Object.entries(weights) as [NodeKind, number][];
    const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
    let roll: number;
    [roll, streams] = nextInt(streams, 'map', 1, total);
    return entries.find(([, weight]) => (roll -= weight) <= 0)![0];
  };

  let width: number;
  [width, streams] = nextInt(streams, 'map', 3, 4);

  const floors: MapNode[][] = FLOOR_KINDS.map((weights, floor) => {
    // Every node keeps its straight path, so all nodes are reachable and reach the boss.
    const next = Array.from({ length: width }, (_, column) => [column]);
    if (floor < FLOORS - 2) {
      for (let column = 0; column + 1 < width; column++) {
        // At most one diagonal between two neighbours, so paths never cross.
        const [rightward, leftward] = [chance(DIAGONAL_CHANCE), chance(DIAGONAL_CHANCE)];
        if (rightward) next[column]!.push(column + 1);
        else if (leftward) next[column + 1]!.push(column);
      }
    } else next.fill([0]);
    return next.map((to) => ({ kind: kind(weights), next: to }));
  });

  if (extraElite(mischief)) {
    // One node of floors 5 and 6 becomes an elite, when one of them is not an elite yet.
    const room = [4, 5].flatMap((floor) =>
      floors[floor]!.flatMap((node, column) => (node.kind === 'elite' ? [] : [{ floor, column }])),
    );
    if (room.length > 0) {
      let at: number;
      [at, streams] = nextInt(streams, 'map', 0, room.length - 1);
      const { floor, column } = room[at]!;
      floors[floor]![column] = { ...floors[floor]![column]!, kind: 'elite' };
    }
  }
  return [[...floors, [{ kind: 'boss', next: [] }]], streams];
}
