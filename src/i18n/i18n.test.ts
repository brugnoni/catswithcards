import { afterEach, describe, expect, it, vi } from 'vitest';
import { en } from './en';
import { es } from './es';
import { createT, detectLanguage } from './t';

afterEach(() => vi.unstubAllEnvs());

describe('createT', () => {
  const catalog = { 'ui.hit': '{cat} hits for {amount}, {cat}!' };
  const t = createT('en', { en: catalog, es: catalog });

  it('translates in the chosen language', () => {
    expect(createT('es', { en: {}, es: { 'ui.yes': 'sí' } })('ui.yes')).toBe('sí');
  });

  it('replaces every placeholder', () => {
    expect(t('ui.hit', { cat: 'Mo', amount: 0 })).toBe('Mo hits for 0, Mo!');
  });

  it('throws on a missing key or param', () => {
    expect(() => t('ui.nope')).toThrow('ui.nope');
    expect(() => t('toString')).toThrow('toString');
    expect(() => t('ui.hit', { cat: 'Mo' })).toThrow('amount');
  });

  it('shows the key or placeholder in production', () => {
    vi.stubEnv('PROD', true);
    expect(t('ui.nope')).toBe('ui.nope');
    expect(t('ui.hit', { cat: 'Mo' })).toBe('Mo hits for {amount}, Mo!');
  });
});

describe('detectLanguage', () => {
  it.each([
    ['es', 'es'],
    ['es-AR', 'es'],
    ['en-US', 'en'],
    ['est', 'en'],
    ['', 'en'],
  ])('maps %j to %s', (navigatorLanguage, lang) => {
    expect(detectLanguage(navigatorLanguage)).toBe(lang);
  });
});

describe('catalogs', () => {
  const sources = import.meta.glob<string>(['../**/*.{ts,tsx}', '!../**/*.test.{ts,tsx}'], {
    query: '?raw',
    import: 'default',
    eager: true,
  });
  const used = Object.values(sources).flatMap((source) =>
    [...source.matchAll(/\bt\(\s*['"`](ui\.[^'"`]+)['"`]/g)].map((match) => match[1]),
  );
  const uiKeys = (catalog: object) =>
    Object.keys(catalog)
      .filter((key) => key.startsWith('ui.'))
      .sort();

  it('have the same key set', () => {
    expect(Object.keys(es).sort()).toEqual(Object.keys(en).sort());
  });

  it('hold exactly the ui. keys used in src/', () => {
    const expected = [...new Set(used)].sort();
    expect(uiKeys(en)).toEqual(expected);
    expect(uiKeys(es)).toEqual(expected);
  });
});
