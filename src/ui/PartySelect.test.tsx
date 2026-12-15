import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createT } from '../i18n/t';
import { PartySelect } from './PartySelect';

const render = (suggesting: boolean) =>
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
    />,
  );

describe('PartySelect first-Run suggestion', () => {
  it('preselects White alone with a note until a Run has finished', () => {
    const html = render(true);
    expect(html).toContain('Suggested for your first Run');
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(html).toMatch(/aria-pressed="true"[^>]*>[\s\S]*?White cat[\s\S]*?Suggested/);
    expect(html).not.toMatch(/<button[^>]*disabled=""[^>]*>\s*Start/);
  });

  it('shows neither once a Run has finished, and leaves every cat selectable', () => {
    const html = render(false);
    expect(html).not.toContain('Suggested');
    expect(html).not.toContain('aria-pressed="true"');
    expect(html).not.toMatch(/aria-pressed="false"[^>]*disabled/);
  });
});
