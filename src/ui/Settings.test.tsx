import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createT } from '../i18n/t';
import { Settings } from './Settings';

describe('Settings', () => {
  it('offers the other language and a way back', () => {
    const html = renderToStaticMarkup(
      <Settings
        lang="en"
        t={createT('en')}
        fish={0}
        hasRun={false}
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
});
