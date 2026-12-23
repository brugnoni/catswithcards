import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createT } from '../i18n/t';
import { PartySelect } from './PartySelect';

const render = (suggesting: boolean, openLevel = 0, level = 0) =>
  renderToStaticMarkup(
    <PartySelect
      t={createT('en')}
      onStart={() => {}}
      onCollection={() => {}}
      party={suggesting ? ['white'] : []}
      onChange={() => {}}
      confirming={false}
      onConfirming={() => {}}
      suggesting={suggesting}
      openLevel={openLevel}
      level={level}
      onLevel={() => {}}
    />,
  );

describe('PartySelect first-Run suggestion', () => {
  it('preselects White alone with a note until a Run has finished', () => {
    const html = render(true);
    expect(html).toContain('Suggested for your first Run');
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(html).toMatch(/aria-pressed="true"[^>]*>[\s\S]*?Sir Biscuit[\s\S]*?Suggested/);
    expect(html).not.toMatch(/<button[^>]*disabled=""[^>]*>\s*Start/);
  });

  it('shows neither once a Run has finished, and leaves every cat selectable', () => {
    const html = render(false);
    expect(html).not.toContain('Suggested');
    expect(html).not.toContain('aria-pressed="true"');
    expect(html).not.toMatch(/aria-pressed="false"[^>]*disabled/);
  });
});

describe('PartySelect Mischief selector', () => {
  it('is hidden until a win opens a level', () => {
    expect(render(false)).not.toContain('Mischief level');
  });

  it('offers Normal up to the open level and lists every active modifier', () => {
    const html = render(false, 3, 3);
    expect(html).toContain('Mischief level');
    expect(html.match(/<option/g)).toHaveLength(4);
    expect(html).toContain('15% more damage');
    expect(html).toContain('One more elite');
    expect(html).toContain('stay down');
    expect(html).not.toContain('15% more HP');
  });
});

describe('PartySelect cosmetics', () => {
  it('shows each hat on its cat and the collar on every cat', () => {
    const html = renderToStaticMarkup(
      <PartySelect
        t={createT('en')}
        onStart={() => {}}
        onCollection={() => {}}
        party={[]}
        onChange={() => {}}
        confirming={false}
        onConfirming={() => {}}
        openLevel={0}
        level={0}
        onLevel={() => {}}
        cosmetics={['redHat', 'goldenCollar']}
      />,
    );
    expect(html.match(/<img[^>]*cosmetics\/redHat\.png/g)).toHaveLength(1);
    expect(html.match(/<img[^>]*cosmetics\/\w+Hat\.png/g)).toHaveLength(1);
    expect(html.match(/<img[^>]*cosmetics\/goldenCollar\.png/g)).toHaveLength(5);
  });
});
