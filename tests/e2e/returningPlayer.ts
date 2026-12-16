import type { Page } from '@playwright/test';
import { SAVE_VERSION } from '../../src/save/migrations';

/** A profile that has finished a Run, so party select suggests nothing and starts empty. */
export const returningPlayer = (page: Page) =>
  page.addInitScript((version) => {
    if (!localStorage.getItem('cwc:profile'))
      localStorage.setItem(
        'cwc:profile',
        JSON.stringify({
          version,
          profile: {
            settings: {},
            finishedRun: true,
            fish: 0,
            unlocks: [],
            openLevel: 0,
            lastLevel: 0,
            achievements: [],
            wonWith: [],
            seenEvents: [],
            cosmetics: [],
          },
        }),
      );
  }, SAVE_VERSION);
