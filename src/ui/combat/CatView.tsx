import type { CatState, Statuses } from '../../engine/state';
import type { createT } from '../../i18n/t';
import { CatSprite } from './Sprite';

export type T = ReturnType<typeof createT>;

/** HP and block in words, for a button's accessible name. */
export function vitalsLabel(unit: { hp: number; maxHp: number; block: number }, t: T) {
  const hp = t('ui.hp', { hp: unit.hp, max: unit.maxHp });
  return unit.block > 0 ? `${hp}, ${t('ui.block', { amount: unit.block })}` : hp;
}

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
            {status === 'delay'
              ? // Delay 1 is Delayed; Delay 2 is the anti-lock marker, not a turn count.
                t(amount === 1 ? 'status.delay' : 'status.delayRecovering')
              : `${t(`status.${status}`)} ${amount}`}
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
  /** Targeted by the selected card, or marked for the next support card. */
  chosen: boolean;
  onClick: () => void;
  cosmetics?: readonly string[];
}

export function CatView({ cat, t, threatened, chosen, onClick, cosmetics = [] }: Props) {
  const name = t(`cat.${cat.color}.name`);
  const fallen = cat.hp <= 0;
  return (
    <button
      className={`unit ${chosen ? 'chosen' : ''} ${threatened ? 'threatened' : ''} ${fallen ? 'asleep' : ''}`}
      aria-label={`${name}, ${fallen ? t('ui.asleep') : vitalsLabel(cat, t)}`}
      onClick={onClick}
      disabled={fallen}
    >
      <CatSprite color={cat.color} label={name} cosmetics={cosmetics} />
      <strong>{name}</strong>
      {fallen ? <span>{t('ui.asleep')}</span> : <Vitals unit={cat} t={t} />}
    </button>
  );
}
