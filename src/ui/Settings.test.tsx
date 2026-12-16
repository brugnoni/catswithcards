import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createT } from '../i18n/t';
import { DEFAULT_AUDIO } from '../save/save';
import { Settings } from './Settings';

const noop = () => {};

describe('Settings', () => {
  it('offers the other language and a way back', () => {
    const html = renderToStaticMarkup(
      <Settings
        lang="en"
        t={createT('en')}
        fish={0}
        hasRun={false}
        audio={DEFAULT_AUDIO}
        onVolume={noop}
        onMuted={noop}
        onChange={() => {}}
        onExport={() => {}}
        onImport={() => {}}
        onClose={() => {}}
      />,
    );
    expect(html).toContain('>Settings<');
    expect(html).toContain('lang="es"');
    expect(html).toContain('>Español<');
    expect(html).toContain('>Export save<');
    expect(html).toContain('>Import save<');
    expect(html).toContain('>Close<');
  });

  it('shows the saved volumes and the mute switch, in both languages', () => {
    const show = (lang: 'en' | 'es', muted: boolean) =>
      renderToStaticMarkup(
        <Settings
          lang={lang}
          t={createT(lang)}
          fish={0}
          hasRun={false}
          audio={{ volume: { master: 0.3, music: 0, effects: 1 }, muted }}
          onVolume={noop}
          onMuted={noop}
          onChange={noop}
          onExport={noop}
          onImport={noop}
          onClose={noop}
        />,
      );
    const en = show('en', true);
    const sliders = [...en.matchAll(/type="range"[^>]*value="(\d+)"/g)].map((m) => m[1]);
    expect(sliders).toEqual(['30', '0', '100']);
    for (const name of ['Master volume', 'Music volume', 'Effects volume', 'Mute'])
      expect(en).toContain(name);
    expect(en).toMatch(/type="checkbox"[^>]*checked/);
    expect(show('en', false)).not.toMatch(/type="checkbox"[^>]*checked/);
    const es = show('es', false);
    expect(es).toContain('Volumen general');
    expect(es).toContain('Silenciar');
  });
});
