import { useState } from 'react';
import { ACHIEVEMENTS } from '../content/achievements';
import { COSMETICS } from '../content/cosmetics';
import { unlockedCosmetic } from '../progress/progress';
import { content } from '../content';
import { cardText } from './cardText';
import type { UnlockDef } from '../engine/types';
import type { Profile } from '../save/save';
import type { T } from './run/DeckView';

interface Props {
  profile: Profile;
  t: T;
  onBuy: (unlock: UnlockDef) => void;
  onClose: () => void;
  onToggle: (cosmetic: string) => void;
}

/** The Collection: Unlocks, Achievements and Cosmetics. */
export function CollectionScreen({ profile, t, onBuy, onClose, onToggle }: Props) {
  const [tab, setTab] = useState<'unlocks' | 'achievements' | 'cosmetics'>('unlocks');
  return (
    <main className="node-screen">
      <h2>{t('ui.collection')}</h2>
      <p>{t('ui.fishTotal', { total: profile.fish })}</p>
      <div className="choices">
        <button aria-pressed={tab === 'unlocks'} onClick={() => setTab('unlocks')}>
          {t('ui.unlocksTab')}
        </button>
        <button aria-pressed={tab === 'achievements'} onClick={() => setTab('achievements')}>
          {t('ui.achievementsTab')}
        </button>
        <button aria-pressed={tab === 'cosmetics'} onClick={() => setTab('cosmetics')}>
          {t('ui.cosmeticsTab')}
        </button>
      </div>
      {tab === 'cosmetics' ? (
        <ul>
          {COSMETICS.map((cosmetic) => (
            <li key={cosmetic.id}>
              <h3>{t(`cosmetic.${cosmetic.id}`)}</h3>
              <p>
                {t(`achievement.${cosmetic.achievement}.name`)}:{' '}
                {t(`achievement.${cosmetic.achievement}.condition`)}
              </p>
              {unlockedCosmetic(profile, cosmetic) ? (
                <button
                  aria-pressed={profile.cosmetics.includes(cosmetic.id)}
                  onClick={() => onToggle(cosmetic.id)}
                >
                  {profile.cosmetics.includes(cosmetic.id)
                    ? t('ui.cosmeticOn')
                    : t('ui.cosmeticOff')}
                </button>
              ) : (
                <p>{t('ui.locked')}</p>
              )}
            </li>
          ))}
        </ul>
      ) : tab === 'achievements' ? (
        <ul>
          {ACHIEVEMENTS.map(({ id }) => (
            <li key={id}>
              <h3>{t(`achievement.${id}.name`)}</h3>
              <p>{t(`achievement.${id}.condition`)}</p>
              <p>{profile.achievements.includes(id) ? t('ui.earned') : t('ui.notEarned')}</p>
            </li>
          ))}
        </ul>
      ) : (
        <ul>
          {content.unlocks.map((unlock) => {
            const owned = profile.unlocks.includes(unlock.id);
            return (
              <li key={unlock.id}>
                <h3>{t(`unlock.${unlock.id}.name`)}</h3>
                {unlock.events.length > 0 && (
                  <p>{unlock.events.map((id) => t(`event.${id}.name`)).join(', ')}</p>
                )}
                {unlock.cards.length > 0 && (
                  <ul>
                    {unlock.cards.map((id) => {
                      const card = content.cards.find((c) => c.id === id)!;
                      return (
                        <li key={id}>
                          <strong>{t(`card.${id}.name`)}</strong> ({card.cost}): {cardText(t, card)}
                        </li>
                      );
                    })}
                  </ul>
                )}
                {(unlock.relics ?? []).length > 0 && (
                  <ul>
                    {unlock.relics!.map((id) => (
                      <li key={id}>
                        <strong>{t(`relic.${id}.name`)}</strong>: {t(`relic.${id}.desc`)}
                      </li>
                    ))}
                  </ul>
                )}
                {owned ? (
                  <p>{t('ui.owned')}</p>
                ) : (
                  <button disabled={profile.fish < unlock.price} onClick={() => onBuy(unlock)}>
                    {t('ui.buy', { price: unlock.price })}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <button autoFocus onClick={onClose}>
        {t('ui.close')}
      </button>
    </main>
  );
}
