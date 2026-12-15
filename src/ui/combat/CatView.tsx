import type { CatState, Statuses } from '../../engine/state';
import type { createT } from '../../i18n/t';
import { Sprite } from './Sprite';

export type T = ReturnType<typeof createT>;

/** HP, block and status counters of a cat or an enemy. */
export function Vitals({
  unit,
  t,
}: {
  unit: { hp: number; maxHp: number; block: number; statuses: Statuses };
  t: T;
}) {
  return (
    <>
      <span>{t('ui.hp', { hp: unit.hp, max: unit.maxHp })}</span>
      {unit.block > 0 && <span className="block">{t('ui.block', { amount: unit.block })}</span>}
      <span className="statuses">
        {Object.entries(unit.statuses).map(([status, amount]) => (
          <span key={status}>
            {t(`status.${status}`)} {amount}
          </span>
        ))}
      </span>
    </>
  );
}

interface Props {
  cat: CatState;
  t: T;
  /** An enemy intends to hit it. */
  threatened: boolean;
}

export function CatView({ cat, t, threatened }: Props) {
  const name = t(`cat.${cat.color}.name`);
  const fallen = cat.hp <= 0;
  return (
    <div className={`unit ${threatened ? 'threatened' : ''} ${fallen ? 'asleep' : ''}`}>
      <Sprite art={`cats/${cat.color}`} label={name} tone={cat.color} />
      <strong>{name}</strong>
      {fallen ? <span>{t('ui.asleep')}</span> : <Vitals unit={cat} t={t} />}
    </div>
  );
}
