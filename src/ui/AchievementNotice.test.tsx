import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createT } from '../i18n/t';
import { DEFAULT_AUDIO } from '../save/save';
import { AchievementNotice } from './AchievementNotice';
import { CollectionScreen } from './CollectionScreen';

const t = createT('en');

describe('AchievementNotice', () => {
  it('announces the achievement and its Fish in a live region', () => {
    const html = renderToStaticMarkup(
      <AchievementNotice id="firstPounce" t={t} onDone={() => {}} />,
    );
    expect(html).toContain('role="status"');
    expect(html).toContain('Achievement earned: First Pounce (+20 Fish)');
  });

  it('keeps the live region mounted and empty without one', () => {
    const html = renderToStaticMarkup(<AchievementNotice id={undefined} t={t} onDone={() => {}} />);
    expect(html).toContain('role="status"');
    expect(html).not.toContain('<p>');
  });
});

describe('CollectionScreen', () => {
  it('opens on the Unlocks tab with an Achievements tab beside it', () => {
    const profile = {
      settings: {},
      fish: 0,
      unlocks: [],
      openLevel: 0,
      lastLevel: 0,
      achievements: [],
      wonWith: [],
      seenEvents: [],
      cosmetics: [],
      ...DEFAULT_AUDIO,
    };
    const html = renderToStaticMarkup(
      <CollectionScreen
        profile={profile}
        t={t}
        onBuy={() => {}}
        onToggle={() => {}}
        onClose={() => {}}
      />,
    );
    expect(html).toContain('>Unlocks<');
    expect(html).toContain('>Achievements<');
    expect(html).toContain('An open window');
  });
});
