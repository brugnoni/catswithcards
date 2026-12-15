# Cats with Cards: game spec

The rules and content targets for v1.0. Numbers marked _(tune)_ are starting values that the balance report may change; any other change goes to the user first. Terms follow `GLOSSARY.md`.

## 1. Pillars

- **Choosing the party is choosing the colors.** 1, 2 or 3 cats, one per color, all 25 compositions available from the first Run.
- **Every color can do everything, at different strength.** No composition is forced to include a "healer".
- **Cosy on Normal.** A casual player wins within a few Runs. Mischief levels bring the challenge.
- **Short Runs:** 25–40 minutes.

## 2. Colors

Each function has a primary color (●●●), secondary colors (●●) and minor colors (●). A minor or secondary version delivers about 60–70 % of the primary's value for the same energy, or costs more, and always has a form that fits the color's theme.

| Function      | White                                 | Blue                                   | Black                              | Red                                    | Green                        |
| ------------- | ------------------------------------- | -------------------------------------- | ---------------------------------- | -------------------------------------- | ---------------------------- |
| Damage        | ● small, cheap hits                   | ● burst that scales with cards in hand | ●●                                 | ●●● burst and area                     | ●● grows during the fight    |
| Debuff        | ● Condemn: Exposed                    | ●● Weak, Delay                         | ●●● Poison, heavy Weak and Exposed | ● Scorch: one-turn damage              | ● Entangle: Weak             |
| Block         | ●●● to any ally, Taunt, Rally         | ●● barrier, evade                      | ● paid with HP                     | ● thorns: block that deals damage back | ●● bark: block that persists |
| Heal          | ●● heal an ally                       | ● moonlight, tied to Scry              | ●● lifesteal                       | ● cauterize, with a cost               | ●●● Regen                    |
| Draw and deck | ● return a card from the discard pile | ●●● draw, Scry                         | ●● search the deck, paid with HP   | ●● discard to draw                     | ● forage: look at 3, take 1  |
| Energy        | —                                     | ● reduce one card's cost               | ● Sacrifice HP for energy          | ● energy now, self-damage              | ●● at most +1 per turn       |

### Keywords (exclusive)

A keyword appears only on cards of its color and on multicolor cards that include it.

| Color | Keywords                                                                                                                                                                                                                                                                                                                                  |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| White | **Taunt**: single-target intents hit this cat until its next turn. **Rally**: the effect applies to every cat.                                                                                                                                                                                                                            |
| Blue  | **Scry N**: look at the top N cards of the draw pile (shuffling the discard pile in first if the pile is empty), discard any; the rest keep their order. Until the player answers, the fight accepts nothing else, and a save mid-Scry resumes the choice. **Delay**: the target enemy skips its next intent, which moves one turn later. |
| Black | **Poison N**: at the start of its turn the enemy loses N HP, then Poison drops by 1. **Sacrifice N**: the owner pays N HP; the card cannot be played if the owner has N HP or less.                                                                                                                                                       |
| Red   | **Overheat**: a stronger effect, after which the owner takes the listed damage (block absorbs it) or discards the listed number of cards, picked at random.                                                                                                                                                                               |
| Green | **Grow N**: the owner's damage and block cards gain N for the rest of the fight. **Regen N**: at the end of the turn the target heals N, then Regen drops by 1.                                                                                                                                                                           |

**Scorch N** (Red): the enemy takes N damage once, at the end of its next turn; block absorbs it.

Shared statuses, any color: **Weak** (deals 25 % less damage), **Exposed** (takes 50 % more damage), each lasting N turns. A turn is counted off at the end of the enemy turn, and only for turns the unit already had when that enemy turn began, so a debuff from an enemy lasts through the next player turn. Card keywords, any color: **Exhaust** (removed until the fight ends), **Retain** (stays in hand at end of turn).

### Pool quotas

Each color's pool has 25 cards at v1.0 (20 at start, 5 unlockable): 12 common, 9 uncommon, 4 rare. Every card carries function tags. A content test fails when a color's pool has fewer than 4 damage, 3 block, 2 heal and 3 draw-and-deck cards.

## 3. Party

- 1, 2 or 3 cats, each a different color. Cats are placeholders named by color (White cat, Blue cat, …) until v0.7.
- **Base HP** _(tune)_: White 36, Green 32, Red 38, Black 28, Blue 26.
- **HP multiplier by party size** _(tune)_: ×2.4 for 1 cat, ×1.5 for 2, ×1.25 for 3, rounded down.
- **Starting deck: 12 cards.** Each color has its own basic attack, basic block and signature card.

| Party size | Per cat                                   |
| ---------- | ----------------------------------------- |
| 1          | 5 attack, 4 block, 3 signature (3 copies) |
| 2          | 3 attack, 2 block, 1 signature            |
| 3          | 2 attack, 1 block, 1 signature            |

- **Card owner.** A card belongs to the cat of its color. Support cards (block, heal, buffs) may target any cat and default to the owner: one click plays it on the owner; `Tab` or a click on another cat changes the target.
- **Multicolor cards**: 2 per color pair (20 at v1.0). Offered only when both colors are in the party, playable only while both cats stand. The player picks which owner pays HP costs.
- **Colorless cards** (~20): offered to every party. Never unplayable because of a fall. An HP cost is paid by a cat the player picks.
- **Sphynx:** the colorless pool's mascot. As a party member it is an unlock after v1.0 and out of scope here.

## 4. Combat

### Turn

1. **Player turn starts:** each cat's block resets to 0, energy becomes 3, draw 5 cards (hand limit 10; cards past the limit are discarded).
2. **Player plays cards** in any order, each costing energy.
3. **End turn:** the hand is discarded except Retain cards.
4. **Enemy turn:** for each enemy in order, its block resets, Poison ticks, then it performs its intent.
5. **New intents** are announced, each with its target cat.

The draw pile reshuffles from the discard pile with the `shuffle` stream when empty.

### Enemies and intents

- A fight has 1 to 3 enemies. Each enemy follows a data-defined pattern (fixed sequence, weighted choice, or HP-threshold switch).
- **Intent types:** attack one cat, attack all cats, block, buff self, debuff a cat, add a curse card to the draw pile.
- The target of a single-target intent is chosen with the `ai` stream when announced, and shown. Taunt overrides it. If the target falls before the intent resolves, a standing cat is chosen with the `ai` stream.
- **Strength:** a buff-self intent gives the enemy Strength: +N damage on its attacks, cumulative, never decays.
- **Enrage:** from turn 12, every enemy gains Enraged: +2 damage per turn, cumulative _(tune)_. Strength and Enraged add together.

### Falling and reviving

- A cat at 0 HP falls: its block and statuses clear, enemies stop targeting it, its cards and multicolor cards that include it are unplayable (they still cycle through hand and discard).
- **The Run is lost** when every cat has fallen.
- **Revive:** on Normal, at the end of a won fight, fallen cats stand with 1 HP. From Mischief 3 they revive only at a campfire.

### Caps (exploit guards)

| Cap                                 | Value    | When reached                                                       |
| ----------------------------------- | -------- | ------------------------------------------------------------------ |
| Actions per player turn             | 60       | Further actions are invalid; only End turn works.                  |
| Extra energy per turn (beyond 3)    | 2        | Further energy gains do nothing.                                   |
| Extra draws per turn (beyond the 5) | 10       | Further draws do nothing.                                          |
| Fight length                        | 30 turns | The fight is lost. A test fails if any simulated fight reaches it. |

### Controls

Mouse: click a card, then its target if it needs one. Keyboard: `1`–`0` select a hand card, `Tab` cycles targets, `Enter` plays, `E` ends the turn, `Esc` cancels, `D` opens the draw pile, `S` the discard pile. Drag-to-play is out of scope for v1.0.

## 5. Run

### Map

- 3 acts, each a map of 8 floors with 3–4 columns and branching paths, generated with the `map` stream.
- Fixed floors: 1 fight, 4 treasure, 7 campfire, 8 boss. Floors 2, 3, 5 and 6 mix fights, elites (floors 5–6 only), events and vendors.
- Typical Run: 12–15 fights, about 2 minutes each, plus map, events and shops.

**Act themes** (proposal, open to change): Act 1 the Backyard, Act 2 the Rooftops, Act 3 the Old House. Enemies are pests and household threats (beetles, crows, rats, pigeons, a stray dog, a vacuum cleaner).

### Nodes

| Node     | What happens                                                                                                                                                                                                                                                                                        |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fight    | 1–3 common enemies. Reward: gold 15–20 _(tune)_, pick 1 of 3 cards or skip.                                                                                                                                                                                                                         |
| Elite    | A tougher enemy. Reward: gold ~30, a card choice, a relic.                                                                                                                                                                                                                                          |
| Boss     | Reward: gold ~75, a card choice with boosted rarity, pick 1 of 3 relics.                                                                                                                                                                                                                            |
| Event    | A short scene with 2–3 choices. Risky choices show their real chance (for example "60 %: gain a relic; 40 %: the White cat loses 8 HP"). Rolls use the `loot` stream. Each event comes at most once per Run; when none is left the node is empty. A fight an event starts pays like a normal fight. |
| Vendor   | 5 cards of the party's colors, 2 colorless cards, 3 relics. Removes one card for 75 gold, +25 each time _(tune)_.                                                                                                                                                                                   |
| Campfire | Choose one: Rest (each cat heals 30 % of max HP; fallen cats revive), Upgrade a card, or Remove a card.                                                                                                                                                                                             |
| Treasure | A relic, or gold if the relic pool is empty. Until relics exist: 50 gold _(tune)_, taken on entering.                                                                                                                                                                                               |

### Rewards

- Each offered card comes from one of the party's colors, all colors weighted equally.
- With 2–3 colors: ~8 % chance per slot of a multicolor card and ~8 % of a colorless card _(tune)_. With 1 color: ~15 % colorless.
- Rarity odds per slot _(tune)_: fight 60 / 33 / 7 % (common / uncommon / rare), elite 50 / 40 / 10 %, boss rare only.
- Each card has one upgrade (+), defined in its data. Rule of thumb _(tune)_: +40 % on damage, block, heal and status numbers (at least +1) and +1 draw; a card with none of those costs 1 less, or at cost 0 pays 1 less HP. Curses have none.

### Content at v1.0

| Content          | Count                                                              |
| ---------------- | ------------------------------------------------------------------ |
| Color cards      | 5 × 25 = 125 (100 at start)                                        |
| Multicolor cards | 20                                                                 |
| Colorless cards  | ~20                                                                |
| Enemies          | per act 6 common, 3 elites, 2 bosses (one boss drawn per Run): ~33 |
| Relics           | ~30                                                                |
| Events           | ~15                                                                |

## 6. Meta progression

- **Fish** _(tune)_: 1 per floor reached, +5 per elite, +10 per boss, +20 per new achievement. Earned on wins and losses.
- **All 5 colors are open from the first Run.** The first Run suggests "White alone" as a learning party without locking anything.

**Unlock tree** _(costs tune)_:

| Unlock                   | Cost         | Adds                                                               |
| ------------------------ | ------------ | ------------------------------------------------------------------ |
| Card pack, one per color | 60 Fish each | 5 cards to that color's pool                                       |
| Advanced multicolor pack | 80 Fish      | 10 of the 20 multicolor cards (the other 10 are in from the start) |
| Relic groups (3)         | 80 Fish each | ~5 relics each to the pools                                        |
| Event groups (2)         | 50 Fish each | ~4 events each                                                     |
| Sphynx party member      | after v1.0   | out of scope                                                       |

- **Mischief levels** unlock by winning: a win on level N opens N+1. Normal is level 0.
- **Cosmetics** (hats, card backs, a collar) unlock only through achievements.

## 7. Mischief levels

Each level adds its modifier and keeps all lower ones _(tune)_.

| Level | Modifier                                                    |
| ----- | ----------------------------------------------------------- |
| 1     | +1 elite per act                                            |
| 2     | Common enemies deal +10 % damage                            |
| 3     | Fallen cats revive only at a campfire (Rest)                |
| 4     | Elites and bosses have +15 % HP                             |
| 5     | Rest heals 20 % instead of 30 %                             |
| 6     | Each Run starts with a Hairball curse card in the deck      |
| 7     | Gold rewards −25 %                                          |
| 8     | Enemies enrage from turn 9 instead of 12                    |
| 9     | Rare cards appear half as often                             |
| 10    | The Act 3 boss has +25 % HP and acts twice every third turn |

## 8. Achievements

Local only, stored in the profile. 25 at v1.0; _(c)_ marks one that unlocks a cosmetic.

| #    | Name                                        | Condition                                                    |
| ---- | ------------------------------------------- | ------------------------------------------------------------ |
| 1    | First Pounce                                | Win a fight                                                  |
| 2    | Backyard Cleared                            | Beat the Act 1 boss                                          |
| 3    | Top Cat                                     | Win a Run                                                    |
| 4    | Lone Paw                                    | Win with 1 color                                             |
| 5    | Best Friends                                | Win with 2 colors                                            |
| 6    | Full Litter                                 | Win with 3 colors _(c: card back)_                           |
| 7–11 | White / Blue / Black / Red / Green Champion | Win a Run with that color in the party _(c: that cat's hat)_ |
| 12   | Rainbow                                     | Win with every color at least once _(c: card back)_          |
| 13   | Nine Lives                                  | Win a Run in which cats fell 3 or more times                 |
| 14   | Untouchable                                 | Win a boss fight without any cat losing HP                   |
| 15   | Fat Purse                                   | Hold 500 gold                                                |
| 16   | Minimalist                                  | Win with a deck of 10 cards or fewer                         |
| 17   | Hoarder                                     | Win with a deck of 40 cards or more                          |
| 18   | Overkill                                    | Deal 60 damage with one card                                 |
| 19   | Toxic                                       | Have 50 Poison on one enemy                                  |
| 20   | Fortress                                    | Have 60 block on one cat                                     |
| 21   | Zoomies                                     | Win a Run in under 25 minutes of play                        |
| 22   | Explorer                                    | See every event                                              |
| 23   | Relic Hunter                                | Hold 10 relics in one Run                                    |
| 24   | Troublemaker                                | Win on Mischief 5 _(c: card back)_                           |
| 25   | Agent of Chaos                              | Win on Mischief 10 _(c: golden collar)_                      |

## 9. Saves

- `localStorage` keys under the prefix `cwc:`: `cwc:profile` (Fish, unlocks, settings, achievements, stats) and `cwc:run` (the active Run, RNG streams included).
- Saved after every action; reloading resumes exactly, so reloading cannot change an outcome. One profile, one active Run.
- Every save carries a version number. Migrations upgrade old saves step by step; a test loads a fixture of every past version.
- **Export** downloads one JSON file with both keys. **Import** validates version and shape; an invalid file changes nothing and shows an error.

## 10. Language, audio and art

- **Languages:** English and Spanish from v0.1, switchable in settings, default from the browser language. Every visible string goes through `t()`.
- **Sound effects:** synthesized with the Web Audio API.
- **Music:** 3–4 calm CC0 loops chosen in v0.7, each downloaded only with the user's approval, licenses recorded in `ASSET_LICENSES.md`.
- **Volume:** master, music and effects sliders, plus mute, saved in the profile.
- **Art:** pixel art described in `ART_DIRECTION.md`. Placeholders until the user supplies final images.

## 11. Balance

### Bots

- **Casual bot:** each turn it plays a lethal card if one exists, blocks when incoming damage on a cat exceeds its block, otherwise plays the highest damage per energy. It answers Scry by discarding curses and cards that cost more than a turn's energy. It picks reward cards by a simple color-and-rarity score, rests below 50 % HP and paths toward fights and campfires.
- **Tryhard bot:** each turn it searches play orders (beam search, fixed node budget) with an evaluation of enemy HP, party HP and block against intents; it answers Scry like the casual bot. It picks rewards, upgrades and removals by evaluating each option with short simulated lookahead. Its budget is fixed so a Run takes seconds.

### Targets

| Measure                               | Target                                                                                |
| ------------------------------------- | ------------------------------------------------------------------------------------- |
| Casual bot, Normal, every composition | ~85 % wins                                                                            |
| Casual bot, fight length              | median 3–6 turns                                                                      |
| Tryhard bot, Normal                   | 70–90 % wins                                                                          |
| Tryhard bot, Mischief 10              | under 50 % wins                                                                       |
| Any composition, tryhard              | within 10 points of the average                                                       |
| Any color                             | in at most 3 of the tryhard bot's 5 best compositions                                 |
| Any single card or relic              | runs that hold it win at most 15 points more than runs that do not (full report only) |
| Any simulated fight                   | ends before the 30-turn cap; no turn reaches the action cap                           |

### CI sample and full report

- **CI** (inside `pnpm check`): fixed seeds, ~20 casual Runs and ~3 tryhard Runs per composition, with wider thresholds to absorb the small sample. If it takes more than ~5 minutes, the sample shrinks.
- **Full report:** `pnpm balance` runs large samples on the user's machine and writes `docs/BALANCE_REPORT.md`, committed.

## 12. Out of scope for v1.0

Potions and consumables, the Sphynx as party member, drag-to-play, mobile and touch, gamepad, multiplayer, accounts, backend, telemetry, cloud saves.
