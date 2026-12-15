import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import { apply } from '../../engine/apply';
import { createGame, type Fight } from '../../engine/state';
import { createT } from '../../i18n/t';
import { CombatScreen } from './CombatScreen';

const fight = apply(
  createGame('seed'),
  { type: 'startFight', party: ['white', 'red'], encounterId: 'act1.crowAndRat' },
  content,
).fight!;
const render = (over: Partial<Fight> = {}) =>
  renderToStaticMarkup(<CombatScreen fight={{ ...fight, ...over }} t={createT('en')} />);

describe('CombatScreen', () => {
  it('shows cats, enemies with their intent, energy and the piles', () => {
    const html = render();
    for (const text of ['White cat', 'Red cat', 'Crow', 'Rat', 'class="intent"', 'Energy 3'])
      expect(html).toContain(text);
    expect(html).toContain('threatened');
  });

  it('shows fallen cats asleep', () => {
    const cats = fight.cats.map((cat, i) => (i === 0 ? { ...cat, hp: 0 } : cat));
    expect(render({ cats })).toContain('asleep');
  });
});
