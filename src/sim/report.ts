// Formats the full balance report (docs/BALANCE_REPORT.md) from simulated Runs.

import { baseId } from '../engine/run/upgrade';
import type { Color } from '../engine/types';
import type { RunResult } from './runner';

export interface Sample {
  bot: 'casual' | 'tryhard';
  party: readonly Color[];
  /** The pools the Run offers: the start pools, or with everything unlocked. */
  pool: 'start' | 'all';
  mischief: number;
  result: RunResult;
}

/** Targets of docs/SPEC.md §11. The casual band is in percent. */
const CASUAL_TARGET = [80, 90] as const;
const MEDIAN_TURNS = [3, 6] as const;
const TRYHARD_MAX_AT_TOP = 50;
const PARTY_SPREAD = 10;
const COLOR_LIMIT = 3;
const BEST = 5;
const CARD_GAP_LIMIT = 15;
const MIN_CARD_RUNS = 30;
const TURN_CAP = 30;
const ACTION_CAP = 60;

const percent = (part: number, whole: number) => (whole ? (100 * part) / whole : 0);
const pct = (value: number) => `${value.toFixed(1)} %`;
const signed = (value: number) => `${value >= 0 ? '+' : ''}${value.toFixed(1)}`;
const mark = (met: boolean) => (met ? '✓' : '✗');
const table = (head: string[], rows: (string | number)[][]) =>
  [head, head.map(() => '---'), ...rows].map((row) => `| ${row.join(' | ')} |`).join('\n');
const wins = (samples: readonly Sample[]) => samples.filter((s) => s.result.won).length;
const rateOf = (samples: readonly Sample[]) => percent(wins(samples), samples.length);
const inBand = (rate: number) => rate >= CASUAL_TARGET[0] && rate <= CASUAL_TARGET[1];

// Not Math.max(...values): a full report has too many fights for a spread.
const highest = (values: number[]) => values.reduce((max, value) => Math.max(max, value), 0);

function median(values: number[]): number {
  const sorted = values.toSorted((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
}

/** Win rate of each composition in a group of samples, in the order they were run. */
function byParty(samples: readonly Sample[]) {
  const parties = [...new Set(samples.map((s) => s.party.join('+')))];
  return parties.map((party) => {
    const own = samples.filter((s) => s.party.join('+') === party);
    return { party, runs: own.length, rate: rateOf(own) };
  });
}

function casualTable(samples: readonly Sample[]) {
  const rows = byParty(samples);
  return table(
    ['Composition', `wins (${rows[0]?.runs ?? 0} runs)`],
    rows.map((r) => [r.party, `${pct(r.rate)} ${mark(inBand(r.rate))}`]),
  );
}

/** The tryhard measures at one Mischief level: average, spread and the colors of the best. */
function tryhardStats(samples: readonly Sample[]) {
  const rows = byParty(samples);
  const average = rows.reduce((sum, r) => sum + r.rate, 0) / (rows.length || 1);
  const best = rows.toSorted((a, b) => b.rate - a.rate).slice(0, BEST);
  const colors = new Map<string, number>();
  for (const color of best.flatMap((r) => r.party.split('+'))) {
    colors.set(color, (colors.get(color) ?? 0) + 1);
  }
  return {
    rows,
    average,
    best,
    colors: [...colors].toSorted((a, b) => b[1] - a[1]),
    far: rows.filter((r) => Math.abs(r.rate - average) > PARTY_SPREAD).length,
  };
}

function tryhardSection(samples: readonly Sample[]) {
  const { rows, average, best, colors } = tryhardStats(samples);
  return `${table(
    ['Composition', `wins (${rows[0]?.runs ?? 0} runs)`, 'From the average'],
    rows.map((r) => [
      r.party,
      pct(r.rate),
      `${signed(r.rate - average)} ${mark(Math.abs(r.rate - average) <= PARTY_SPREAD)}`,
    ]),
  )}

Average ${pct(average)}. Best ${best.length}: ${best.map((r) => r.party).join(', ')}. Their colors: ${colors.map(([color, n]) => `${color} ${n}`).join(', ')}.`;
}

/** Win rate of the Runs holding a card or relic minus the Runs without it. */
function gaps(samples: readonly Sample[], held: (result: RunResult) => readonly string[]) {
  const ids = [...new Set(samples.flatMap((s) => held(s.result)))].sort();
  return ids
    .flatMap((id) => {
      const withIt = samples.filter((s) => held(s.result).includes(id));
      const without = samples.length - withIt.length;
      if (withIt.length < MIN_CARD_RUNS || without < MIN_CARD_RUNS) return [];
      const gap = rateOf(withIt) - percent(wins(samples) - wins(withIt), without);
      return [{ id, gap, runs: withIt.length }];
    })
    .toSorted((a, b) => b.gap - a.gap);
}

export function formatReport(samples: readonly Sample[], seconds: number): string {
  const top = highest(samples.map((s) => s.mischief));
  const casualStart = samples.filter((s) => s.bot === 'casual' && s.pool === 'start');
  const casualAll = samples.filter((s) => s.bot === 'casual' && s.pool === 'all');
  const tryhard = samples.filter((s) => s.bot === 'tryhard');
  const tryhardNormal = tryhard.filter((s) => s.mischief === 0);
  const tryhardTop = tryhard.filter((s) => s.mischief === top);
  const fights = (group: readonly Sample[]) => group.flatMap((s) => s.result.fights);

  const normal = samples.filter((s) => s.pool === 'all' && s.mischief === 0);
  const cardGaps = gaps(normal, (r) => [...new Set(r.deck.map(baseId))]);
  const relicGaps = gaps(normal, (r) => r.relics);
  const gapTable = (name: string, rows: ReturnType<typeof gaps>) =>
    table(
      [name, 'Runs holding it', 'Win rate difference', `At most ${CARD_GAP_LIMIT}`],
      rows.map((r) => [r.id, r.runs, `${signed(r.gap)} points`, mark(r.gap <= CARD_GAP_LIMIT)]),
    );

  const casualTarget = (name: string, group: readonly Sample[]) => {
    const rows = byParty(group);
    const inside = rows.filter((r) => inBand(r.rate)).length;
    return [
      `Casual, ${name}: every composition ${CASUAL_TARGET.join('–')} %`,
      `${inside} of ${rows.length} inside`,
      mark(inside === rows.length),
    ];
  };
  const turns = median(fights([...casualStart, ...casualAll]).map((f) => f.turns));
  const longest = highest(fights(samples).map((f) => f.turns));
  const actions = highest(fights(samples).map((f) => f.maxActionsInTurn));
  const atTop = tryhardStats(tryhardTop);
  const atNormal = tryhardStats(tryhardNormal);
  const spread = (level: number, stats: ReturnType<typeof tryhardStats>) => [
    `Tryhard, Mischief ${level}: compositions within ${PARTY_SPREAD} points of the average`,
    `${stats.far} of ${stats.rows.length} outside`,
    mark(stats.far === 0),
  ];
  const colorTarget = (level: number, stats: ReturnType<typeof tryhardStats>) => [
    `Tryhard, Mischief ${level}: a color in at most ${COLOR_LIMIT} of the ${BEST} best`,
    stats.colors[0] ? `${stats.colors[0][0]} in ${stats.colors[0][1]}` : 'no runs',
    mark((stats.colors[0]?.[1] ?? 0) <= COLOR_LIMIT),
  ];
  const overGap = (rows: ReturnType<typeof gaps>) => rows.filter((r) => r.gap > CARD_GAP_LIMIT);
  const targets = table(
    ['Target', 'Measured', 'Met'],
    [
      casualTarget('start pools', casualStart),
      casualTarget('everything unlocked', casualAll),
      [
        `Casual: median fight ${MEDIAN_TURNS.join('–')} turns`,
        `${turns} turns`,
        mark(turns >= MEDIAN_TURNS[0] && turns <= MEDIAN_TURNS[1]),
      ],
      [
        `Tryhard, Mischief ${top}: under ${TRYHARD_MAX_AT_TOP} % wins`,
        pct(rateOf(tryhardTop)),
        mark(rateOf(tryhardTop) < TRYHARD_MAX_AT_TOP),
      ],
      spread(0, atNormal),
      spread(top, atTop),
      colorTarget(0, atNormal),
      colorTarget(top, atTop),
      [
        `Cards: holding one adds at most ${CARD_GAP_LIMIT} points`,
        `${overGap(cardGaps).length} over`,
        mark(overGap(cardGaps).length === 0),
      ],
      [
        `Relics: holding one adds at most ${CARD_GAP_LIMIT} points`,
        `${overGap(relicGaps).length} over`,
        mark(overGap(relicGaps).length === 0),
      ],
      [
        `Fights: under ${TURN_CAP} turns and ${ACTION_CAP} actions in a turn`,
        `${longest} turns, ${actions} actions`,
        mark(longest < TURN_CAP && actions < ACTION_CAP),
      ],
    ],
  );

  const deaths = new Map<string, number>();
  for (const { bot, mischief, result } of samples) {
    const last = result.fights.at(-1);
    if (result.won || !last) continue;
    const key = `${last.encounterId} | ${bot} | ${mischief}`;
    deaths.set(key, (deaths.get(key) ?? 0) + 1);
  }
  const lost = table(
    ['Encounter', 'Bot', 'Mischief', 'Runs lost'],
    [...deaths].toSorted((a, b) => b[1] - a[1]).map(([key, n]) => [...key.split(' | '), n]),
  );

  return `# Balance report

Generated by \`pnpm balance\` (\`docs/CI_CD.md\`). Fixed seeds: the same code gives the same report except this run time. Run time: ${seconds.toFixed(0)} s. ${samples.length} three-act Runs. Each composition has half the casual Runs and 40 % of the tryhard Runs of v0.5 (200 and 50), to keep the report under an hour.

## Targets (docs/SPEC.md §11)

${targets}

## Casual bot, Normal, start pools

${casualTable(casualStart)}

## Casual bot, Normal, everything unlocked

${casualTable(casualAll)}

## Tryhard bot, Normal, everything unlocked

${tryhardSection(tryhardNormal)}

## Tryhard bot, Mischief ${top}, everything unlocked

${tryhardSection(tryhardTop)}

## Runs lost, by the encounter that ended them

${lost}

## Cards and relics: win rate of Runs holding one minus Runs without it

Normal with everything unlocked, both bots. Only those held in at least ${MIN_CARD_RUNS} Runs and absent from at least ${MIN_CARD_RUNS}. The deck and relics at the end of the Run count, cards upgraded or not.

${gapTable('Card', cardGaps)}

${gapTable('Relic', relicGaps)}
`;
}
