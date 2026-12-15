import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import { cardDef } from '../../engine/run/upgrade';
import { createT } from '../../i18n/t';
import { ScryDialog, scryCommand, toggle } from './ScryDialog';

describe('ScryDialog', () => {
  it('toggles cards on and off, keeping them in order', () => {
    expect(toggle([], 1)).toEqual([1]);
    expect(toggle([1], 0)).toEqual([0, 1]);
    expect(toggle([0, 1], 0)).toEqual([1]);
  });

  it('maps digits to cards, Enter to confirm and ignores other keys', () => {
    expect(scryCommand('1', 2)).toEqual({ type: 'toggle', index: 0 });
    expect(scryCommand('2', 2)).toEqual({ type: 'toggle', index: 1 });
    expect(scryCommand('3', 2)).toBeNull();
    expect(scryCommand('0', 2)).toBeNull();
    expect(scryCommand('Enter', 2)).toEqual({ type: 'confirm' });
    expect(scryCommand('e', 2)).toBeNull();
  });

  it('is a named dialog listing each card with a way to confirm', () => {
    const cards = ['blue.swat', 'curse.hairball'].map((id) => cardDef(content, id));
    const html = renderToStaticMarkup(
      <ScryDialog cards={cards} t={createT('en')} onConfirm={() => {}} />,
    );
    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-label="Scry"');
    expect(html).toContain('aria-label="1. Swat, Cost 1. Deal 5 damage. (keep)"');
    expect(html.match(/aria-pressed="false"/g)).toHaveLength(2);
    expect(html).toContain('>Confirm<');
  });
});
