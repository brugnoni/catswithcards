// Seeded randomness as plain data: every draw returns the next streams, so a saved Run replays exactly.

const STREAM_NAMES = ['shuffle', 'ai', 'loot', 'map'] as const;
export type StreamName = (typeof STREAM_NAMES)[number];
type Sfc32State = readonly [number, number, number, number];
export type Streams = Readonly<Record<StreamName, Sfc32State>>;

/** String hash to four 32-bit words. */
function cyrb128(text: string): Sfc32State {
  let h1 = 1779033703;
  let h2 = 3144134277;
  let h3 = 1013904242;
  let h4 = 2773480762;
  for (let i = 0; i < text.length; i++) {
    const k = text.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  h1 ^= h2 ^ h3 ^ h4;
  return [h1 >>> 0, (h2 ^ h1) >>> 0, (h3 ^ h1) >>> 0, (h4 ^ h1) >>> 0];
}

export function createStreams(seed: string): Streams {
  const entries = STREAM_NAMES.map((name) => [name, cyrb128(`${seed}:${name}`)]);
  return Object.fromEntries(entries) as Streams;
}

/** sfc32: a value in [0, 1). */
export function nextFloat(streams: Streams, name: StreamName): [number, Streams] {
  const [a, b, c, d] = streams[name];
  const t = (((a + b) | 0) + d) | 0;
  const state: Sfc32State = [
    (b ^ (b >>> 9)) >>> 0,
    (c + (c << 3)) >>> 0,
    (((c << 21) | (c >>> 11)) + t) >>> 0,
    (d + 1) >>> 0,
  ];
  return [(t >>> 0) / 4294967296, { ...streams, [name]: state }];
}

/** An integer from min to max, both included. */
export function nextInt(
  streams: Streams,
  name: StreamName,
  min: number,
  max: number,
): [number, Streams] {
  const [value, next] = nextFloat(streams, name);
  return [min + Math.floor(value * (max - min + 1)), next];
}

export function pick<T>(streams: Streams, name: StreamName, items: readonly T[]): [T, Streams] {
  if (items.length === 0) throw new Error(`pick: no items to draw from the ${name} stream`);
  const [index, next] = nextInt(streams, name, 0, items.length - 1);
  return [items[index] as T, next];
}

/** A shuffled copy (Fisher-Yates). */
export function shuffle<T>(
  streams: Streams,
  name: StreamName,
  items: readonly T[],
): [T[], Streams] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const [j, next] = nextInt(streams, name, 0, i);
    streams = next;
    [result[i], result[j]] = [result[j] as T, result[i] as T];
  }
  return [result, streams];
}
