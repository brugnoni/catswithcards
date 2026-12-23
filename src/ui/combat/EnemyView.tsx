import { attackAmount, hit } from '../../engine/combat/damage';
import { intentTarget, isSkipping } from '../../engine/combat/enemy';
import type { CatState, EnemyState } from '../../engine/state';
import { Vitals, vitalsLabel, type T } from './CatView';
import { Icon, Sprite } from './Sprite';

const INTENT_ICON = {
  attack: 'intent-attack',
  attackAll: 'intent-attack-all',
  block: 'intent-block',
  buffSelf: 'intent-buff',
  debuff: 'intent-debuff',
  addCurse: 'intent-curse',
} as const;

/** The announced intent in words, with the damage it would do now. */
function intentText(enemy: EnemyState, cats: readonly CatState[], extraDamage: number, t: T) {
  const def = enemy.intent!.def;
  if (def.type === 'addCurse') return t('intent.addCurse');
  if (def.type === 'debuff') {
    const status = t(`status.${def.status}`);
    const target = cats[intentTarget(cats, enemy.intent!) ?? -1];
    return target
      ? t('intent.debuffTo', { status, amount: def.amount, cat: t(`cat.${target.color}.name`) })
      : t('intent.debuff', { status, amount: def.amount });
  }
  if (def.type !== 'attack' && def.type !== 'attackAll')
    return t(`intent.${def.type}`, { amount: def.amount });
  const target = def.type === 'attack' ? cats[intentTarget(cats, enemy.intent!) ?? -1] : undefined;
  const probe = { ...enemy, hp: 999, block: 0, statuses: target?.statuses ?? {} };
  const amount =
    999 - hit(probe, attackAmount(def.amount, enemy.statuses, extraDamage), enemy.statuses).hp;
  return target
    ? t('intent.attack', { amount, cat: t(`cat.${target.color}.name`) })
    : t('intent.attackAll', { amount });
}

/** The intent text, marked as delayed while the enemy is about to skip it. */
function shownIntent(enemy: EnemyState, cats: readonly CatState[], extraDamage: number, t: T) {
  const base = intentText(enemy, cats, extraDamage, t);
  const text = enemy.intent?.twice ? t('intent.twice', { intent: base }) : base;
  return isSkipping(enemy) ? t('intent.delayed', { intent: text }) : text;
}

interface Props {
  enemy: EnemyState;
  cats: readonly CatState[];
  /** Percent of extra damage the fight's enemies deal. */
  extraDamage: number;
  t: T;
  chosen: boolean;
  onClick: () => void;
}

export function EnemyView({ enemy, cats, extraDamage, t, chosen, onClick }: Props) {
  const name = t(`enemy.${enemy.id}.name`);
  const defeated = enemy.hp <= 0;
  const label = defeated
    ? t('ui.defeated')
    : [vitalsLabel(enemy, t), enemy.intent && shownIntent(enemy, cats, extraDamage, t)]
        .filter(Boolean)
        .join(', ');
  return (
    <button
      className={`unit ${chosen ? 'chosen' : ''} ${defeated ? 'asleep' : ''}`}
      aria-label={`${name}, ${label}`}
      onClick={onClick}
      disabled={defeated}
    >
      <span className="intent">
        {enemy.intent && !defeated && <Icon name={INTENT_ICON[enemy.intent.def.type]} />}
        {enemy.intent && !defeated && shownIntent(enemy, cats, extraDamage, t)}
      </span>
      <Sprite art={`enemies/${enemy.id}`} label={name} />
      <strong>{name}</strong>
      {defeated ? <span>{t('ui.defeated')}</span> : <Vitals unit={enemy} t={t} />}
    </button>
  );
}
