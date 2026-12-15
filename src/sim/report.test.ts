import { describe, expect, it } from 'vitest';
import { formatReport, type Sample } from './report';

const sample = (
  bot: Sample['bot'],
  won: boolean,
  deck: string[],
  encounterId = 'rats',
): Sample => ({
  bot,
  party: ['white'],
  result: {
    won,
    floorReached: 8,
    hpLeft: 0,
    deck,
    fights: [{ encounterId, turns: 4, maxActionsInTurn: 7 }],
  },
});

describe('formatReport', () => {
  // 60 casual Runs: 30 hold white.paw+ and win all; 30 do not and win 24 (6 lost to rats).
  // The tryhard Run holds it too and wins.
  const samples = [
    ...Array.from({ length: 30 }, () => sample('casual', true, ['white.paw+'], 'crow')),
    ...Array.from({ length: 30 }, (_, i) => sample('casual', i < 24, ['white.guard'], 'rats')),
    sample('tryhard', true, ['white.paw']),
  ];
  const report = formatReport(samples, 12);

  it('shows win rates against the target', () => {
    expect(report).toContain('| white | 90.0 % ✓ | 100.0 % ✗ |');
  });

  it('shows fight length, actions and the encounter that ended lost Runs', () => {
    expect(report).toContain('| casual | 4 | 7 | median 3–6 turns |');
    expect(report).toContain('| rats | casual | 6 |');
  });

  it('shows the win rate gap of a card, counting upgraded copies', () => {
    expect(report).toContain('| white.paw | 31 | +20.0 points | ✗ |');
  });

  it('states the run time', () => {
    expect(report).toContain('Run time: 12 s');
  });
});
