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
  renderToStaticMarkup(
    <CombatScreen fight={{ ...fight, ...over }} dispatch={() => {}} t={createT('en')} />,
  );

describe('CombatScreen', () => {
  it('shows cats, enemies with their intent, energy and the piles', () => {
    const html = render();
    for (const text of [
      'Sir Biscuit',
      'Cinder',
      'Cora the Crow',
      'Rizzo the Rat',
      'class="intent"',
      'Energy 3',
    ])
      expect(html).toContain(text);
    expect(html.match(/<button class="card /g)).toHaveLength(fight.hand.length);
    expect(html).toContain('threatened');
  });

  it('gives a multicolor card both color classes', () => {
    expect(render({ hand: ['multi.crusade'] })).toMatch(/class="card white red multi/);
  });

  it('dims unplayable cards and shows fallen cats asleep', () => {
    expect(render()).not.toContain('aria-disabled="true"');
    expect(render({ energy: 0 })).toContain('aria-disabled="true"');
    const cats = fight.cats.map((cat, i) => (i === 0 ? { ...cat, hp: 0 } : cat));
    expect(render({ cats })).toContain('asleep');
  });

  it('shows a defeated enemy dimmed, labelled, without intent and disabled', () => {
    const enemies = fight.enemies.map((enemy, i) => (i === 0 ? { ...enemy, hp: 0 } : enemy));
    const html = render({ enemies });
    expect(html).toContain('Defeated');
    expect(html.match(/class="intent">(<img[^>]*>)?[^<]/g)).toHaveLength(enemies.length - 1);
    expect(html).toMatch(/class="unit\s+asleep"[^>]*disabled/);
  });

  it('names the cat a debuff intent targets', () => {
    const intent = { def: { type: 'debuff', status: 'weak', amount: 1 }, target: 0 } as const;
    const enemies = fight.enemies.map((enemy, i) => (i === 0 ? { ...enemy, intent } : enemy));
    expect(render({ enemies })).toContain('→ Sir Biscuit');
  });

  it('gives cards, cats and enemies accessible names', () => {
    const html = render();
    expect(html).toContain('aria-label="Sir Biscuit, HP 51/51"');
    expect(html).toMatch(/aria-label="Rizzo the Rat, HP 16\/16, Attack 5 → Sir Biscuit"/);
    expect(html).toMatch(/aria-label="Paw Tap, Cost 1\. Deal 7 damage\."/);
  });

  it('colors a card by its owner and greys colorless cards and curses', () => {
    const red = content.cards.find((c) => c.colors[0] === 'red')!;
    const curse = content.cards.find((c) => c.type === 'curse')!;
    const html = render({ hand: [red.id, curse.id] });
    expect(html).toContain('class="card red');
    expect(html).toContain('class="card curse');
  });

  it('shows the Scry dialog over the top cards and blocks play until it is answered', () => {
    const html = render({ scry: 2 });
    expect(html).toContain('role="dialog"');
    expect(html).toContain('class="scry"');
    expect(html).toContain('aria-label="Scry"');
    expect(render()).not.toContain('class="scry"');
    expect(html).toMatch(/<button disabled="">End turn/);
    expect(html).toContain('aria-disabled="true"');
  });

  it('shows Delayed without a number, then that it cannot be Delayed yet', () => {
    const withDelay = (delay: number) =>
      render({
        enemies: fight.enemies.map((enemy, i) =>
          i === 0 ? { ...enemy, statuses: { delay } } : enemy,
        ),
      });
    expect(withDelay(1)).toContain('>Delayed</span>');
    expect(withDelay(1)).not.toMatch(/Delayed [12]/);
    expect(withDelay(2)).toContain('Cannot be Delayed yet');
    expect(withDelay(2)).not.toMatch(/Delayed 2/);
  });

  it('marks the intent of a Delayed enemy', () => {
    const delayed = fight.enemies.map((enemy, i) =>
      i === 0 ? { ...enemy, statuses: { delay: 1 } } : enemy,
    );
    expect(render({ enemies: delayed })).toContain('Delayed: ');
    expect(render()).not.toContain('Delayed: ');
  });
});
