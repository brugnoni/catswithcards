import { intentTarget } from '../../engine/combat/enemy';
import type { Fight } from '../../engine/state';
import { CatView, type T } from './CatView';
import { EnemyView } from './EnemyView';
import './combat.css';

export function CombatScreen({ fight, t }: { fight: Fight; t: T }) {
  const threatened = new Set(
    fight.enemies.flatMap((enemy) => {
      const def = enemy.hp > 0 ? enemy.intent?.def : undefined;
      if (def?.type === 'attackAll') return fight.cats.map((_, i) => i);
      if (def?.type !== 'attack' && def?.type !== 'debuff') return [];
      return intentTarget(fight.cats, enemy.intent!) ?? [];
    }),
  );

  return (
    <main className="combat">
      <div className="field">
        <div className="side">
          {fight.cats.map((cat, i) => (
            <CatView key={cat.color} cat={cat} t={t} threatened={threatened.has(i)} />
          ))}
        </div>
        <div className="side">
          {fight.enemies.map((enemy, i) => (
            <EnemyView key={i} enemy={enemy} cats={fight.cats} t={t} />
          ))}
        </div>
      </div>
      {fight.outcome && (
        <p className="outcome" role="status">
          {fight.outcome === 'won' ? t('ui.won') : t('ui.lost')}
        </p>
      )}
      <div className="bar">
        <strong>{t('ui.energy', { amount: fight.energy })}</strong>
        <span>{t('ui.drawPile', { count: fight.drawPile.length })}</span>
        <span>{t('ui.discardPile', { count: fight.discardPile.length })}</span>
      </div>
    </main>
  );
}
