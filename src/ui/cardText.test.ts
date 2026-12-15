import { describe, expect, it } from 'vitest';
import { content } from '../content';
import { cardDef } from '../engine/run/upgrade';
import { createT } from '../i18n/t';
import { cardText } from './cardText';

describe.each(['en', 'es'] as const)('cardText in %s', (lang) => {
  const t = createT(lang);

  it('fills every placeholder of every card', () => {
    for (const card of content.cards) expect(cardText(t, card)).not.toMatch(/\{\d+\}/);
  });

  it('shows the upgraded numbers on an upgraded card', () => {
    for (const card of content.cards.filter((c) => c.upgrade?.effects)) {
      const upgraded = cardDef(content, `${card.id}+`);
      expect(cardText(t, upgraded), card.id).not.toBe(cardText(t, card));
    }
  });

  it('shows the draw an upgrade adds to Sunlight', () => {
    expect(cardText(t, cardDef(content, 'green.sunlight+'))).toBe(
      lang === 'en' ? 'Gain 1 energy. Exhaust. Draw 1.' : 'Gana 1 de energía. Agotar. Roba 1.',
    );
  });

  it('shows the draw an upgrade adds to Glimpse and Focus', () => {
    expect(cardText(t, cardDef(content, 'blue.glimpse+'))).toBe(
      lang === 'en' ? 'Scry 3. Draw 1.' : 'Escruta 3. Roba 1.',
    );
    expect(cardText(t, cardDef(content, 'blue.focus+'))).toBe(
      lang === 'en'
        ? 'Your next card this turn costs 1 less. Exhaust. Draw 1.'
        : 'Tu próxima carta de este turno cuesta 1 menos. Agotar. Roba 1.',
    );
  });

  it('says a cat for every card that targets an ally', () => {
    for (const card of content.cards.filter((c) => c.target === 'ally'))
      expect(cardText(t, card), card.id).toMatch(lang === 'en' ? /cat/i : /gato/i);
  });

  it('keeps the base text', () => {
    expect(cardText(t, cardDef(content, 'white.tailSwat'))).toBe(
      lang === 'en' ? 'Deal 3 damage.' : 'Hace 3 de daño.',
    );
    expect(cardText(t, cardDef(content, 'white.tailSwat+'))).toBe(
      lang === 'en' ? 'Deal 5 damage.' : 'Hace 5 de daño.',
    );
  });
});
