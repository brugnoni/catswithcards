import { describe, expect, it } from 'vitest';
import { formatReport, type Sample } from './report';

const sample = (
  bot: Sample['bot'],
  won: boolean,
  deck: string[],
  {
    encounterId = 'rats',
    party = 'white',
    pool = 'all' as Sample['pool'],
    mischief = 0,
    relics = [] as string[],
  } = {},
): Sample => ({
  bot,
  party: [party as Sample['party'][number]],
  pool,
  mischief,
  result: {
    won,
    floorReached: 8,
    hpLeft: 0,
    deck,
    relics,
    fights: [{ encounterId, turns: 4, maxActionsInTurn: 7 }],
  },
});

describe('formatReport', () => {
  // 60 casual Runs with everything unlocked: 30 hold white.paw+ and a bell and win all; 30 do not
  // and win 24 (6 lost to rats). 10 with the start pools all lose.
  // Tryhard: white always wins; red wins on Normal and loses at Mischief 10.
  const samples = [
    ...Array.from({ length: 30 }, () =>
      sample('casual', true, ['white.paw+'], { encounterId: 'crow', relics: ['bell'] }),
    ),
    ...Array.from({ length: 30 }, (_, i) => sample('casual', i < 24, ['white.guard'])),
    ...Array.from({ length: 10 }, () =>
      sample('casual', false, ['white.guard'], { encounterId: 'owl', pool: 'start' }),
    ),
    sample('tryhard', true, ['white.paw']),
    sample('tryhard', true, [], { party: 'red' }),
    sample('tryhard', true, [], { mischief: 10 }),
    sample('tryhard', false, [], { party: 'red', mischief: 10 }),
  ];
  const report = formatReport(samples, 12);

  it('shows the casual tables with the start pools and with everything unlocked', () => {
    expect(report).toContain(
      'start pools\n\n| Composition | wins (10 runs) |\n| --- | --- |\n| white | 0.0 % ✗ |',
    );
    expect(report).toContain(
      'everything unlocked\n\n| Composition | wins (60 runs) |\n| --- | --- |\n| white | 90.0 % ✓ |',
    );
  });

  it('shows each composition from the tryhard average and the colors of the best', () => {
    expect(report).toContain('| white | 100.0 % | +50.0 ✗ |');
    expect(report).toContain('Average 50.0 %. Best 2: white, red. Their colors: white 1, red 1.');
  });

  it('marks each target as met or missed', () => {
    expect(report).toContain(
      '| Casual, start pools: every composition 80–90 % | 0 of 1 inside | ✗ |',
    );
    expect(report).toContain(
      '| Casual, everything unlocked: every composition 80–90 % | 1 of 1 inside | ✓ |',
    );
    expect(report).toContain('| Casual: median fight 3–6 turns | 4 turns | ✓ |');
    expect(report).toContain('| Tryhard, Mischief 10: under 50 % wins | 50.0 % | ✗ |');
    expect(report).toContain(
      '| Tryhard, Mischief 10: a color in at most 3 of the 5 best | white in 1 | ✓ |',
    );
    expect(report).toContain(
      '| Fights: under 30 turns and 60 actions in a turn | 4 turns, 7 actions | ✓ |',
    );
  });

  it('shows the encounter that ended lost Runs', () => {
    expect(report).toContain('| rats | casual | 0 | 6 |');
  });

  it('shows the win rate gap of a card and a relic, counting upgraded copies', () => {
    // 62 Normal Runs with everything unlocked: 31 hold the paw.
    expect(report).toContain('| white.paw | 31 | +19.4 points | ✗ |');
    expect(report).toContain('| bell | 30 | +18.8 points | ✗ |');
  });

  it('handles as many fights as a full report has', () => {
    const big = sample('casual', true, []);
    const fight = big.result.fights[0]!;
    big.result = { ...big.result, fights: Array.from({ length: 500_000 }, () => fight) };
    expect(formatReport([big], 1)).toContain('4 turns, 7 actions');
  });

  it('states the run time', () => {
    expect(report).toContain('Run time: 12 s');
  });
});
