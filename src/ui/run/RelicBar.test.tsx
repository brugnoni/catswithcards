import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createT } from '../../i18n/t';
import { RelicBar, RelicChoices } from './RelicBar';
import { TreasureScreen } from './TreasureScreen';
import { apply } from '../../engine/apply';
import { content } from '../../content';
import { createGame } from '../../engine/state';

const t = createT('en');

describe('RelicBar', () => {
  it('lists owned relics, each with its text for hover and focus', () => {
    const html = renderToStaticMarkup(<RelicBar relics={['woolBlanket', 'fishBowl']} t={t} />);
    expect(html).toContain('Wool Blanket');
    expect(html).toContain('Each cat starts a fight with 6 block.');
    expect(html).toContain('aria-label="Fish Bowl: After a won fight, each cat heals 6."');
    expect(html.match(/tabindex="0"/g)).toHaveLength(2);
  });

  it('shows nothing without relics', () => {
    expect(renderToStaticMarkup(<RelicBar relics={[]} t={t} />)).toBe('');
  });
});

describe('RelicChoices', () => {
  it('prices relics for sale and disables what the party cannot afford', () => {
    const html = renderToStaticMarkup(
      <RelicChoices ids={['silverBell', 'catnipPouch']} t={t} gold={120} onPick={() => {}} />,
    );
    expect(html).toContain('Gold 100');
    expect(html).toContain('Gold 250');
    expect(html.match(/disabled=""/g)).toHaveLength(1);
  });
});

describe('TreasureScreen', () => {
  const run = apply(
    createGame('s'),
    { type: 'startRun', party: ['white'], seed: 's' },
    content,
  ).run!;
  const render = (treasure: NonNullable<typeof run.treasure>) =>
    renderToStaticMarkup(<TreasureScreen run={{ ...run, treasure }} dispatch={() => {}} t={t} />);

  it('says what was found and offers Continue', () => {
    expect(render({ relic: 'fishBowl', gold: 0 })).toContain('You found Fish Bowl.');
    expect(render({ relic: null, gold: 50 })).toContain('The chest held 50 gold.');
    expect(render({ relic: null, gold: 50 })).toContain('Continue');
  });
});
