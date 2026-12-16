// Shapes of the game's content. Content is plain data; the engine receives a ContentSet as an argument.

export const COLORS = ['white', 'blue', 'black', 'red', 'green'] as const;
export type Color = (typeof COLORS)[number];

export type CardId = string;
export type EnemyId = string;

export type Status =
  | 'weak'
  | 'exposed'
  | 'taunt'
  | 'poison'
  | 'regen'
  | 'enraged'
  | 'strength'
  | 'grow'
  | 'scorch'
  | 'delay'
  | 'focus'
  | 'thorns'
  | 'bark';

export type Effect =
  /** `selfDamage` and `discard` are what the owner pays for Overheat, `sacrifice` for Sacrifice, `scry` is how many top cards to look at, `delay` is always 1, `moonBurst` is damage and `moonVeil` block per other card in hand, `focus` and the Bark status are always 1, `recall` is how many cards to take back from the discard pile, `fester` is damage per point of the enemy's Poison. */
  | {
      op:
        | 'damage'
        | 'block'
        | 'heal'
        | 'draw'
        | 'gainEnergy'
        | 'selfDamage'
        | 'discard'
        | 'sacrifice'
        | 'scry'
        | 'delay'
        | 'moonBurst'
        | 'moonVeil'
        | 'focus'
        | 'recall'
        | 'fester';
      amount: number;
    }
  | { op: 'applyStatus'; status: Status; amount: number };

/** `basic` cards (starting decks, curses) are never offered and do not count toward pool quotas. */
export type Rarity = 'basic' | 'common' | 'uncommon' | 'rare';
export type CardType = 'attack' | 'skill' | 'curse';
export type Target = 'enemy' | 'allEnemies' | 'ally' | 'allAllies' | 'none';
export type Keyword =
  | 'taunt'
  | 'rally'
  | 'scry'
  | 'delay'
  | 'poison'
  | 'sacrifice'
  | 'overheat'
  | 'grow'
  | 'regen'
  | 'exhaust'
  | 'retain';
export type FunctionTag = 'damage' | 'debuff' | 'block' | 'heal' | 'draw' | 'energy';

export interface CardDef {
  id: CardId;
  /** Empty for colorless cards and curses, two for multicolor cards. */
  colors: readonly Color[];
  cost: number;
  rarity: Rarity;
  type: CardType;
  target: Target;
  effects: readonly Effect[];
  keywords: readonly Keyword[];
  tags: readonly FunctionTag[];
  /** What the upgraded card (+) replaces. */
  upgrade?: Partial<Pick<CardDef, 'cost' | 'target' | 'effects' | 'keywords'>>;
}

export interface CatDef {
  color: Color;
  baseHp: number;
  basicAttack: CardId;
  basicBlock: CardId;
  signature: CardId;
}

export type IntentDef =
  | { type: 'attack' | 'attackAll' | 'block' | 'buffSelf'; amount: number }
  | { type: 'debuff'; status: 'weak' | 'exposed'; amount: number }
  | { type: 'addCurse'; cardId: CardId };

export type Pattern =
  | { kind: 'sequence'; intents: readonly IntentDef[] }
  | { kind: 'weighted'; choices: readonly { weight: number; intent: IntentDef }[] }
  | { kind: 'threshold'; belowHpPercent: number; above: Pattern; below: Pattern };

export interface EnemyDef {
  id: EnemyId;
  hp: { min: number; max: number };
  pattern: Pattern;
}

export interface EncounterDef {
  id: string;
  act: 1 | 2 | 3;
  kind: 'fight' | 'elite' | 'boss';
  enemies: readonly EnemyId[];
}

/** What an event outcome does; a closed set. A negative `gold` amount loses gold. */
export type EventOp =
  | { op: 'gold'; amount: number }
  | { op: 'damage' | 'heal'; amount: number; cat: Color | 'random' }
  | { op: 'addCard'; cardId: CardId }
  | { op: 'removeCard' | 'upgradeRandom' | 'gainRelic' }
  | { op: 'startFight'; encounter: 'fight' | 'elite' };

export interface EventDef {
  id: string;
  /**
   * Each outcome's `chance` is a percent, shown to the player; a choice's chances sum to 100.
   * A choice with a `cost` takes that much gold first and cannot be chosen without it.
   */
  choices: readonly {
    cost?: number;
    outcomes: readonly { chance: number; ops: readonly EventOp[] }[];
  }[];
}

/** Content a player buys with Fish; it joins the pools from the next Run on. */
export interface UnlockDef {
  id: string;
  price: number;
  /** Ids of the events it adds. An event in no unlock is there from the start. */
  events: readonly string[];
  /** Ids of the cards it adds. A card in no unlock is there from the start. */
  cards: readonly string[];
  /** Ids of the relics it adds; a relic in no unlock is there from the start. */
  relics?: readonly string[];
}

export type RelicTrigger =
  'startOfFight' | 'startOfTurn' | 'endOfTurn' | 'afterFightWon' | 'passive';
/** The closed set of passive modifiers a relic with the `passive` trigger may carry. */
export type PassiveOp =
  | 'extraEnergy'
  | 'extraDraw'
  | 'goldGain'
  | 'removalDiscount'
  /** Percent off the vendor's cards and relics. */
  | 'vendorDiscount'
  /** Cards a won fight's reward offers in addition. */
  | 'extraChoice'
  /** Percent points of max HP a campfire Rest heals in addition. */
  | 'restBonus'
  /** Percent of max HP fallen cats stand up with after a won fight, at any Mischief level. */
  | 'standUp';

export interface RelicDef {
  id: string;
  rarity: 'common' | 'uncommon' | 'rare';
  /** Where it drops besides treasure, which gives any relic not yet owned. */
  source: 'elite' | 'boss' | 'vendor';
  trigger: RelicTrigger;
  /** Card ops act on the whole party (damage on all enemies); passive ops only with `passive`. */
  effects: readonly (Effect | { op: PassiveOp; amount: number })[];
}

export interface ContentSet {
  cats: readonly CatDef[];
  cards: readonly CardDef[];
  enemies: readonly EnemyDef[];
  encounters: readonly EncounterDef[];
  relics: readonly RelicDef[];
  events: readonly EventDef[];
  unlocks: readonly UnlockDef[];
  /** Colors whose card pool is finished, so the pool quotas apply. */
  completePools: readonly Color[];
}
