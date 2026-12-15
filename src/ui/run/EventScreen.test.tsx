import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import { apply } from '../../engine/apply';
import { createGame } from '../../engine/state';
import { createT } from '../../i18n/t';
import { EventScreen } from './EventScreen';

const begin = apply(createGame('s'), { type: 'startRun', party: ['white'], seed: 's' }, content);
const at = (eventResult: { choice: number; outcome: number } | null) => ({
  ...begin.run!,
  event: 'sunbeam',
  eventResult,
});
const render = (run: ReturnType<typeof at>, lang: 'en' | 'es' = 'en') =>
  renderToStaticMarkup(<EventScreen run={run} dispatch={() => {}} t={createT(lang)} />);

describe('EventScreen', () => {
  it('shows the text and every choice with its odds', () => {
    const html = render(at(null));
    for (const text of [
      'A warm sunbeam',
      'Nap in the sun',
      'A random cat heals 10 HP',
      'Chase the dust motes',
      '60 %: Gain 30 gold',
      '40 %: A random cat loses 6 HP',
    ])
      expect(html).toContain(text);
    expect(html.match(/<button/g)).toHaveLength(2);
  });

  it('shows the outcome and Continue after a choice', () => {
    const html = render(at({ choice: 1, outcome: 0 }));
    expect(html).toContain('Chase the dust motes: Gain 30 gold');
    expect(html).toContain('Continue');
    expect(html).not.toContain('40 %');
  });

  it('speaks Spanish', () => {
    expect(render(at(null), 'es')).toContain('60 %: Ganás 30 de oro');
  });
});
