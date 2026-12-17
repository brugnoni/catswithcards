# Cats with Cards

The language of the game: its rules, content and progression. Code, docs, tickets and both translations use these terms.

## Language

**Run**:
One attempt from team choice to winning the third act or losing every cat.
_Avoid_: game, playthrough, session

**Party**:
The 1 to 3 cats the player brings into a Run, one per color.
_Avoid_: team (in code), squad

**Cat**:
A party member: a unit with its own HP and block, tied to exactly one color. Names: Sir Biscuit (White), Nimbus (Blue), Shade (Black), Cinder (Red), Clover (Green).
_Avoid_: hero, character

**Color**:
One of White, Blue, Black, Red, Green. It names a card pool and the cat that brings it. Colorless cards belong to no color.

**Composition**:
The set of colors in a party. There are 25: 5 with one color, 10 with two, 10 with three.

**Owner**:
The cat of a card's color. It pays the card's HP costs, and its fall makes the card unplayable. The first color of a multicolor card owns it (a card with an HP cost will let the player pick).

**Multicolor card**:
A card of two colors, with id `multi.<name>`. It appears only when both colors are in the party and is playable only while both cats stand.
_Avoid_: gold card

**Colorless card**:
A card with no color, offered to every party. Its owner is the cat chosen when it is played.

**Fall / Fallen**:
A cat at 0 HP has fallen: enemies stop targeting it and its cards are unplayable until it revives.
_Avoid_: dead, KO

**Intent**:
What an enemy will do on its next turn, shown to the player, including its target cat.

**Block**:
Damage a cat or enemy absorbs before losing HP. Each cat has its own.
_Avoid_: shield, armor

**Keyword**:
A named mechanic owned by one color (for example Poison for Black). Other colors reach the same function through other mechanics.

**Scry**:
Blue's keyword: the player looks at the top cards of the draw pile and discards any of them. The fight waits for the answer.

**Delay**:
Blue's keyword: the target enemy skips its next intent, which moves one turn later. An enemy cannot be Delayed again until it has acted once. It is stored as the status Delayed (1: skips its next turn; 2: has skipped and must act).

**Moon burst**:
Blue's damage per other card in the player's hand when the card is played.

**Focus**:
Blue's card effect: the next card played this turn costs 1 less. It is kept as the status Focus on the cat that played it.

**Recall**:
White's keyword: the last cards of the discard pile return to the hand.

**Moon veil**:
Blue's block per other card in the player's hand when the card is played.

**Fester**:
Black's damage equal to a multiple of the enemy's Poison, which stays.

**Thorns**:
Red's keyword: until the cat's next turn, each enemy attack on it deals damage back.

**Bark**:
Green's keyword: the cat's block survives the start of its next turn once.

**Status**:
A counter on a cat or enemy that changes rules for a while (Weak, Exposed, Poison, Regen, Strength, Enraged, Taunt, Grow, Scorch, Thorns, Bark).

**Act**:
One map of 8 floors ending in a boss. A Run has 3.

**Floor / Node**:
A floor is a row of the map. A node is one point on it: fight, elite, event, vendor, campfire, treasure or boss.

**Relic**:
A passive bonus for the whole party, kept for the rest of the Run.

**Gold**:
Currency spent inside one Run.

**Fish**:
The permanent currency, earned in every Run and spent on unlocks. Shown as "Pescaditos" in Spanish.
_Avoid_: coins, gems

**Unlock**:
A permanent option bought with Fish: card packs, relic groups, event groups, the Sphynx as party member. Never raw power.

**Collection**:
The screen with the unlocks, the achievements and the cosmetics.

**Cosmetic**:
A hat, card back or collar earned through an achievement. It changes only looks.

**Mischief level**:
A difficulty level above Normal. Level N adds one modifier and stacks all lower ones.
_Avoid_: ascension, heat

**Casual bot / Tryhard bot**:
Simulated players. The casual bot plays greedily like a normal player; the tryhard bot searches ahead for the best play and build.
