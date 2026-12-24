# Art direction

Style rules and one prompt per image asset. The user generates the final images; until an image exists, the game draws a placeholder. A ticket that adds a cat, enemy, card, relic or event also adds its prompt here.

## Style rules

- **Pixel art, cosy and round.** Soft shapes, friendly faces, no gore. Threats look mischievous, not scary.
- **High definition, shown at 1:1 (2× the on-screen size, so it stays sharp on high-DPI screens).** Pixel-art look: crisp edges, flat shading, no blur and no stray pixels. Never scaled by a non-integer factor with nearest-neighbor.
- **Outline:** 1 px in ink `#1a1423` around characters and objects; backgrounds have no outline.
- **Light** comes from the top left. Each material uses at most 3 shades.
- **Cats** (Sir Biscuit, Nimbus, Shade, Cinder, Clover) are chibi: the head is about 45 % of the height. They face right. Each cat wears one item that shows its color.
- **Enemies** face left, toward the cats.
- **Transparent background** for characters, icons and card art windows' foreground layers; card art itself is a full rectangle.

## Palette (32 colors)

Only these colors. Mapping an image to the palette is the last step before saving.

| Group               | Colors                                                                          |
| ------------------- | ------------------------------------------------------------------------------- |
| Neutrals            | `#1a1423` `#2e2338` `#4a3b52` `#6e5d73` `#9a8a95` `#c7b9b9` `#ede3d6` `#fff8ee` |
| White (cream, gold) | `#f4e9c8` `#e2c27a` `#b88a3e`                                                   |
| Blue (moon)         | `#1f2f5c` `#35589a` `#6f9ad6` `#b8d3f2`                                         |
| Black (violet)      | `#2a1b33` `#5a3466` `#8c5aa0`                                                   |
| Red (fire)          | `#7a1e24` `#c2412f` `#f0793a` `#ffc15e`                                         |
| Green (herb)        | `#1f4030` `#3e7a45` `#7fb85a` `#c9e59a`                                         |
| Browns              | `#4b2f25` `#7d5038` `#b07f5a`                                                   |
| Accents             | `#e89aa8` (noses, cheeks) `#4fb3a9` (teal) `#c9a6e0` (lavender)                 |

## Sizes and files

| Asset                        | Size (px) | Path                                |
| ---------------------------- | --------- | ----------------------------------- |
| Cat                          | 288×288   | `public/art/cats/<color>.png`       |
| Enemy (all sizes)            | 288×288   | `public/art/enemies/<id>.png`       |
| Card art                     | 264×160   | `public/art/cards/<id>.png`         |
| Card frame                   | 352×484   | `public/art/ui/frame-<color>.png`   |
| Icon (intent, status, relic) | 64×64     | `public/art/icons/<id>.png`         |
| Act background               | 960×540   | `public/art/backgrounds/act<N>.png` |

`<id>` is the content id: the Red card `red.emberSwipe` is `public/art/cards/red.emberSwipe.png`.

## How to generate

1. Paste the shared prefix, then the asset's prompt, into the image generator.
2. Generate large (about 8× the target, for example 384×384 for a cat).
3. Cut the sprite out with a clean 1-bit alpha and fit it to the size in the table; keep the 1 px ink outline sharp and remove stray pixels.
4. The 32-color palette is the guide for new art; the HD cut-outs keep the generated colors.
5. Save as PNG at the path in the table. Placeholders are replaced automatically when the file exists.

**Status:** every asset in the tables below has a file, cut from the generated atlases in high definition (clean alpha, ink outline): cats (including the sphynx), all 33 enemies, all card arts, the 3 act backgrounds, the icons (intents, block, energy and every relic), the 6 card frames and the cosmetics. Card arts reuse atlas scenes, some mirrored or with a cat or object drawn on top, so several cards share a base image. The game draws all of them: the act background behind each screen, card frames (the atlas frames, one per color), relic, intent and energy icons (shown at 32 px), and hats, collar and card backs.

**Shared prefix:** `Pixel art sprite, cozy fantasy, limited 32-color palette, 1-pixel dark purple outline, soft top-left lighting, no anti-aliasing, no gradients, flat background,`

## Prompts

### Cats

| Asset         | Prompt                                                                                                                               |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `cats/white`  | `a cream-furred chibi cat knight facing right, small gold-trimmed helmet and round shield, proud gentle pose, full body`             |
| `cats/blue`   | `a grey-blue chibi cat mystic facing right, deep blue hooded cape with a crescent moon clasp, holding a tiny glowing orb, full body` |
| `cats/black`  | `a black chibi cat rogue facing right, violet scarf over the mouth, small dagger, sly half-closed eyes, full body`                   |
| `cats/red`    | `an orange tabby chibi cat facing right, red bandana, small flames dancing around its paws, eager pose, full body`                   |
| `cats/green`  | `a calico chibi cat herbalist facing right, leaf-green apron, small satchel of herbs, sprout on its head, full body`                 |
| `cats/sphynx` | `a hairless pink-grey sphynx chibi cat facing right, brass goggles and a tool belt with small gadgets, curious pose, full body`      |

### Cosmetics

Hats and collar are 288×288 overlays aligned to the cat sprite; card backs are 192×128.

| Asset                    | Prompt                                                   |
| ------------------------ | -------------------------------------------------------- |
| `cosmetics/whiteHat`     | `a small gold-trimmed knight helmet with a white plume`  |
| `cosmetics/blueHat`      | `a deep blue pointed mystic hat with a crescent moon`    |
| `cosmetics/blackHat`     | `a violet-black rogue hood with two ear holes`           |
| `cosmetics/redHat`       | `a red knotted bandana cap with a small flame emblem`    |
| `cosmetics/greenHat`     | `a woven leaf cap with a tiny sprout`                    |
| `cosmetics/goldenCollar` | `a golden cat collar with a round bell`                  |
| `cosmetics/litterBack`   | `a card back with three curled-up kittens in a basket`   |
| `cosmetics/rainbowBack`  | `a card back with a five-color paw print wheel`          |
| `cosmetics/mischiefBack` | `a card back with a grinning cat and a tipped-over vase` |

### Cozy Corner relics

| Asset                | Prompt                                       |
| -------------------- | -------------------------------------------- |
| `icons/warmRadiator` | `a small warm radiator with soft heat waves` |
| `icons/milkSaucer`   | `a shallow saucer of milk`                   |
| `icons/cactusPot`    | `a round cactus in a clay pot`               |
| `icons/oldSofa`      | `a sagging patched sofa`                     |
| `icons/spareLife`    | `a glowing paw print inside a tiny bottle`   |

### Start-pool relics added in v0.7

| Asset               | Prompt                                                       |
| ------------------- | ------------------------------------------------------------ |
| `icons/fluffyTail`  | `a big fluffy striped cat tail puffed up with spikes of fur` |
| `icons/sleepyDog`   | `a small dog asleep on a cushion with a floating z`          |
| `icons/spoiledMilk` | `a saucer of curdled milk with green stink lines`            |

### Act 1 enemies

| Asset                | Prompt                                                                                     |
| -------------------- | ------------------------------------------------------------------------------------------ |
| `enemies/beetle`     | `a round shiny garden beetle facing left, teal shell, grumpy face, small enemy`            |
| `enemies/crow`       | `a scruffy crow facing left, puffed feathers, mischievous grin, small enemy`               |
| `enemies/rat`        | `a plump grey rat facing left, patched ear, holding a bottle cap as a shield, small enemy` |
| `enemies/snail`      | `a slow round snail facing left, swirly brown shell, sleepy eyes, small enemy`             |
| `enemies/wasp`       | `a chubby wasp facing left, striped body, tiny angry eyebrows, small enemy`                |
| `enemies/pigeon`     | `a plump city pigeon facing left, puffed chest, smug face, small enemy`                    |
| `enemies/raccoon`    | `a bandit raccoon facing left, holding a bin lid, elite enemy, 64x64`                      |
| `enemies/hedgehog`   | `a big grumpy hedgehog facing left, bristling spines, elite enemy, 64x64`                  |
| `enemies/gardenHose` | `a coiled green garden hose rearing like a snake, facing left, elite enemy, 64x64`         |
| `enemies/lawnmower`  | `a red lawnmower with a grinning grille facing left, boss, 96x96`                          |
| `enemies/strayDog`   | `a scruffy large stray dog facing left, torn ear, playful but fierce, boss, 96x96`         |

### Interface

| Asset                                                              | Prompt                                                                                                                                                                               |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ui/frame-<color>` (×6: white, blue, black, red, green, colorless) | `an empty playing card frame, rounded corners, ornate border in <color family> tones, a rectangular window in the upper half for art, a banner below for the title, blank text area` |
| `icons/energy`                                                     | `a small glowing yarn ball icon, warm gold`                                                                                                                                          |
| `icons/intent-attack`                                              | `a small paw with claws out icon, red`                                                                                                                                               |
| `icons/intent-attack-all`                                          | `three small claw slashes icon, red`                                                                                                                                                 |
| `icons/intent-block`                                               | `a small round shield icon, blue-grey`                                                                                                                                               |
| `icons/intent-buff`                                                | `a small upward arrow with sparkles icon, gold`                                                                                                                                      |
| `icons/intent-debuff`                                              | `a small swirling purple cloud icon`                                                                                                                                                 |
| `icons/intent-curse`                                               | `a small hairball icon, brown-grey`                                                                                                                                                  |
| `icons/block`                                                      | `a small shield icon, cream and gold`                                                                                                                                                |

### Backgrounds

| Asset              | Prompt                                                                                                         |
| ------------------ | -------------------------------------------------------------------------------------------------------------- |
| `backgrounds/act1` | `a wide backyard garden at golden hour, flower beds, a wooden fence, a garden gnome in the distance, calm`     |
| `backgrounds/act2` | `wide moonlit rooftops of a small town, chimneys, a laundry line, soft stars, calm`                            |
| `backgrounds/act3` | `the inside of a dusty old house, tall bookshelves, a grandfather clock, warm lamp light, slightly mysterious` |

### Cards

Content tickets add a prompt for each card they create.

| Asset                            | Prompt                                                                                 |
| -------------------------------- | -------------------------------------------------------------------------------------- |
| `cards/white.paw`                | `a cream paw tapping forward, small gold sparkle`                                      |
| `cards/white.guard`              | `a gold-trimmed round shield held up by cream paws`                                    |
| `cards/white.standGuard`         | `a cream cat knight planted firmly behind a tall shield`                               |
| `cards/white.purr`               | `a curled cream cat purring with soft golden waves`                                    |
| `cards/white.condemn`            | `a glowing golden paw print marking a shadow`                                          |
| `cards/white.keepWatch`          | `a cream cat watching from a windowsill at dusk`                                       |
| `cards/white.rally`              | `three small cats gathered under a gold banner`                                        |
| `cards/white.groom`              | `two cats grooming each other in warm light`                                           |
| `cards/white.sentry`             | `a cream cat sitting upright on a fence post, watching`                                |
| `cards/white.patrol`             | `a cream cat pacing along a wall with raised paw`                                      |
| `cards/white.shelter`            | `a cream cat curled under a small wooden roof`                                         |
| `cards/white.lickWounds`         | `a cream cat licking a front paw`                                                      |
| `cards/white.formation`          | `three cream cats standing in a tight row`                                             |
| `cards/white.markPrey`           | `a golden paw print glowing on a fleeing mouse`                                        |
| `cards/white.steadfast`          | `a cream cat standing firm against a gust of wind`                                     |
| `cards/white.guardian`           | `a large cream cat in golden armor blocking a doorway`                                 |
| `cards/white.sanctuary`          | `a warm golden glow over a basket of sleeping cats`                                    |
| `cards/blue.swat`                | `a pale blue paw batting forward, small silver spark`                                  |
| `cards/blue.veil`                | `a sheer blue veil of moonlight held up by a small cat`                                |
| `cards/blue.stargaze`            | `a blue cat on a rooftop looking up at a sky full of stars`                            |
| `cards/blue.hush`                | `a blue cat raising one paw to its lips under a pale moon`                             |
| `cards/blue.eclipse`             | `a dark blue moon sliding over a silver sun, a small cat watching`                     |
| `cards/blue.timeStop`            | `a blue cat with a glowing clock face frozen mid-tick among drifting stars`            |
| `cards/blue.ripple`              | `a blue paw tapping still water, rings spreading under stars`                          |
| `cards/blue.moonbeam`            | `a narrow moonbeam striking a startled mouse`                                          |
| `cards/blue.mistVeil`            | `a cat wrapped in drifting blue mist`                                                  |
| `cards/blue.tideReading`         | `a blue cat reading a scroll of waves by moonlight`                                    |
| `cards/blue.lull`                | `a sleepy cat yawning beside a drooping weasel`                                        |
| `cards/blue.moonlight`           | `a crescent moon pouring soft light onto a hurt kitten`                                |
| `cards/blue.evade`               | `a blue cat sliding through a blur of afterimages`                                     |
| `cards/blue.undertow`            | `a swirling blue current dragging at a beetle`                                         |
| `cards/blue.reflection`          | `a cat gazing at its mirror image in a still pond`                                     |
| `cards/blue.tidalWave`           | `a tall blue wave rising behind a small cat`                                           |
| `cards/blue.starChart`           | `a rolled star map spread on a rooftop with a small cat on it`                         |
| `cards/blue.mindBlast`           | `a blue cat with glowing eyes and a ring of drifting cards`                            |
| `cards/blue.mirrorVeil`          | `a veil of silver glass held by a blue cat`                                            |
| `cards/blue.prepare`             | `a blue cat laying out cards under the stars`                                          |
| `cards/blue.fullMoon`            | `a huge full moon over a rooftop, a cat silhouette howling`                            |
| `cards/blue.glimpse`             | `a blue cat peeking through a gap in a cloud at the stars`                             |
| `cards/blue.lunarTide`           | `a blue cat resting on a shore while a silver tide washes over it`                     |
| `cards/blue.moonShell`           | `a small blue cat curled inside a glowing crescent shell`                              |
| `cards/blue.comet`               | `a blue comet streaking over rooftops, a cat's eyes following it`                      |
| `cards/blue.crescentBarrier`     | `a wall of pale crescent moons ringing three sleeping cats`                            |
| `cards/blue.lucidDream`          | `a blue cat asleep with open glowing eyes among floating stars`                        |
| `cards/blue.focus`               | `a blue cat staring unblinking at one glowing point of light`                          |
| `cards/red.scratch`              | `three fiery claw marks across the frame`                                              |
| `cards/red.dodge`                | `an orange tabby leaping sideways with a speed trail`                                  |
| `cards/red.emberSwipe`           | `an orange paw swiping with a trail of embers`                                         |
| `cards/red.wildfire`             | `a low wave of friendly flames sweeping a garden path`                                 |
| `cards/red.scorch`               | `a small singed beetle shell with rising smoke`                                        |
| `cards/red.thornCoat`            | `an orange tabby with bristling fur shaped like thorns`                                |
| `cards/red.restless`             | `a tabby chasing its own tail in a whirl`                                              |
| `cards/red.cauterize`            | `a tiny warm flame sealing a bandage on a paw`                                         |
| `cards/red.flare`                | `an orange paw flicking a bright spark`                                                |
| `cards/red.bristle`              | `a small red cat with every hair standing on end like thorns`                          |
| `cards/red.warmEmbers`           | `a circle of cats resting around a glowing pile of embers`                             |
| `cards/red.hotStreak`            | `a red cat sprinting with a trail of sparks, eyes wide`                                |
| `cards/red.burningFur`           | `a red cat whose fur is edged with flame, spikes of fire outward`                      |
| `cards/red.supernova`            | `a red cat at the center of a huge golden-orange starburst`                            |
| `cards/red.cinders`              | `glowing embers drifting over a dark floor`                                            |
| `cards/red.hotPaws`              | `two glowing orange paws striking together`                                            |
| `cards/red.spark`                | `a single bright spark jumping from a tabby's whisker`                                 |
| `cards/red.rummage`              | `an orange tabby digging through a pile of boxes`                                      |
| `cards/red.ashCloud`             | `a swirl of grey ash hiding a small tabby`                                             |
| `cards/red.ignite`               | `a tiny flame catching on a straw broom`                                               |
| `cards/red.meteor`               | `a small flaming rock streaking over the rooftops`                                     |
| `cards/red.blaze`                | `a wide wall of orange flames sweeping a yard`                                         |
| `cards/black.shadowStep`         | `a black cat slipping between two shadows, one paw lifted`                             |
| `cards/black.bloodWard`          | `a black cat behind a dark red shimmering wall`                                        |
| `cards/black.fester`             | `a green-purple mist creeping over a startled rat`                                     |
| `cards/black.nightFeast`         | `a black cat feasting under a full moon, shadows crowding the table`                   |
| `cards/black.reapersDue`         | `a tiny hooded black cat holding a scythe and a small ledger`                          |
| `cards/black.stab`               | `a black cat's paw thrusting a thin dagger out of the shadows`                         |
| `cards/black.cloak`              | `a black cat wrapped in a dark flowing cloak`                                          |
| `cards/black.venomFang`          | `a black cat's fang dripping green venom`                                              |
| `cards/black.toxin`              | `a vial of green liquid dripping onto a mouse trap`                                    |
| `cards/black.backstab`           | `a black cat's claw striking from behind a curtain`                                    |
| `cards/black.hex`                | `a purple rune glowing under a startled pigeon`                                        |
| `cards/black.siphon`             | `a thin dark thread of light flowing from a rat to a black cat`                        |
| `cards/black.bloodPact`          | `a black cat pressing a pawprint of blood onto a scroll`                               |
| `cards/black.smokeCloak`         | `a black cat vanishing inside a swirl of grey smoke`                                   |
| `cards/black.creepingRot`        | `green mold creeping across an alley floor`                                            |
| `cards/black.dirtyTrick`         | `a black cat tossing sand into a dog's eyes`                                           |
| `cards/black.darkBargain`        | `a black cat shaking paws with a shadow`                                               |
| `cards/black.leech`              | `a plump leech clinging to a boot`                                                     |
| `cards/black.nightshade`         | `a sprig of dark purple berries on a night garden wall`                                |
| `cards/black.ambush`             | `two glowing eyes leaping out of a dark doorway`                                       |
| `cards/black.plague`             | `a sickly green cloud drifting over a crowded yard`                                    |
| `cards/black.frailty`            | `a cracked clay figure about to crumble`                                               |
| `cards/black.bloodRitual`        | `a black cat in a circle of red candles`                                               |
| `cards/black.drainLife`          | `a dark spiral pulling light from a dog into a black cat`                              |
| `cards/black.venomStrike`        | `a black cat's paw with dripping green claws`                                          |
| `cards/black.forbiddenTome`      | `an old black book with a glowing red clasp`                                           |
| `cards/black.deathMark`          | `a glowing skull-shaped mark on a rooftop weathervane`                                 |
| `cards/black.soulHarvest`        | `a black cat holding a scythe-shaped claw over drifting lights`                        |
| `cards/green.claw`               | `a calico paw with claws out among leaves`                                             |
| `cards/green.bark`               | `a small shield made of tree bark and moss`                                            |
| `cards/green.followTheTrail`     | `a green cat nose-down on a trail of paw prints through tall grass`                    |
| `cards/green.ironbark`           | `a green cat sheltered by a thick gnarled tree trunk`                                  |
| `cards/green.overgrowth`         | `vines and leaves bursting up through a stone path around a cat`                       |
| `cards/green.elderBark`          | `an ancient tree whose bark wraps around three small cats like a shield`               |
| `cards/green.springRain`         | `soft green rain falling on a meadow of napping cats`                                  |
| `cards/green.sprout`             | `a tiny sprout unfurling from dark soil`                                               |
| `cards/green.nap`                | `a calico cat asleep in a sunny patch of grass`                                        |
| `cards/green.entangle`           | `curling vines wrapping around a small shadow`                                         |
| `cards/green.forage`             | `a paw picking herbs into a small satchel`                                             |
| `cards/green.thicket`            | `a dense round hedge with two cat ears peeking out`                                    |
| `cards/green.pounce`             | `a calico cat mid-leap over tall grass`                                                |
| `cards/curse.hairball`           | `a brown-grey hairball with a grumpy little face`                                      |
| `cards/white.tailSwat`           | `a fluffy cream tail swishing fast with a small spark`                                 |
| `cards/white.shieldBash`         | `a cream cat bumping forward with a round gold shield`                                 |
| `cards/white.vigil`              | `a cream cat sitting awake beside a small candle`                                      |
| `cards/white.bulwark`            | `a tall golden wall of stacked cushions`                                               |
| `cards/white.nineShields`        | `nine small gold shields floating in a circle`                                         |
| `cards/white.judgement`          | `a huge glowing golden paw descending from a cloud`                                    |
| `cards/white.rollCall`           | `a row of small cats sitting at attention, one paw raised`                             |
| `cards/white.regroup`            | `scattered small cats padding back toward a gold shield`                               |
| `cards/white.valiantCharge`      | `a cream cat leaping forward behind a round gold shield`                               |
| `cards/white.callToArms`         | `a cream cat on a rooftop calling out, gold horn sound rings`                          |
| `cards/white.blessing`           | `a soft golden light falling on a circle of sleeping cats`                             |
| `cards/red.doubleSlash`          | `two crossed fiery claw arcs`                                                          |
| `cards/red.flamePounce`          | `an orange tabby leaping down wrapped in flame`                                        |
| `cards/red.firestorm`            | `swirling friendly flames filling a garden`                                            |
| `cards/red.kindling`             | `a small pile of twigs catching a bright flame`                                        |
| `cards/red.blazingClaws`         | `two orange paws with white-hot claws`                                                 |
| `cards/red.inferno`              | `a tall pillar of fire shaped like a cat`                                              |
| `cards/green.swipe`              | `a calico paw swiping through flying leaves`                                           |
| `cards/green.moss`               | `a soft round cushion of green moss`                                                   |
| `cards/green.bramble`            | `a tangle of thorny bramble spreading along the ground`                                |
| `cards/green.deepRoots`          | `thick roots reaching down through layered soil`                                       |
| `cards/green.ancientOak`         | `a wide old oak with three cats resting under it`                                      |
| `cards/green.apexHunter`         | `a calico cat eyes glowing in tall grass`                                              |
| `cards/green.seedling`           | `a green seedling pushing through a cracked pot`                                       |
| `cards/green.thornBush`          | `a thorny bush with a calico cat sleeping inside`                                      |
| `cards/green.vine`               | `a green vine lashing out from a wall`                                                 |
| `cards/green.herbalTea`          | `a small steaming cup of tea with mint leaves`                                         |
| `cards/green.burrow`             | `a calico cat disappearing into a hole under roots`                                    |
| `cards/green.sunlight`           | `a warm beam of sunlight falling on a calico cat`                                      |
| `cards/green.rake`               | `a garden rake dragged across the grass`                                               |
| `cards/green.bloom`              | `a field of flowers opening at once`                                                   |
| `cards/green.wildGrowth`         | `a calico cat bursting through tangled vines`                                          |
| `cards/multi.crusade`            | `a cream cat and an orange tabby charging side by side under a golden banner`          |
| `cards/multi.sacredGrove`        | `a calico cat and a cream cat resting in a glowing ring of trees`                      |
| `cards/multi.firebloom`          | `a field of flowers whose petals are small flames`                                     |
| `cards/multi.moonlitWard`        | `a white cat and a blue cat sheltering under one moonlit silver cloak`                 |
| `cards/multi.penance`            | `a cream cat and a black cat standing over a cracked, glowing gold seal`               |
| `cards/multi.nightmare`          | `a blue cat and a black cat among dark swirling dream clouds`                          |
| `cards/multi.stormSurge`         | `a blue cat and an orange tabby riding a wave lit by lightning`                        |
| `cards/multi.tidepool`           | `a blue cat and a calico cat beside a glowing tide pool full of green sea plants`      |
| `cards/multi.hellfire`           | `a black cat and an orange tabby in front of a wall of dark purple flames`             |
| `cards/multi.carrion`            | `a black cat and a calico cat over a wilted, toxic-looking flower bed`                 |
| `cards/multi.rallyingRoar`       | `an orange tabby and a cream cat roaring together, spines bristling along their backs` |
| `cards/multi.hedgeWall`          | `a calico cat peeking over a thick thorny hedge wall`                                  |
| `cards/multi.wildBlaze`          | `a calico cat leaping through a wildfire of tall grass`                                |
| `cards/multi.nightWatch`         | `a gray cat and a cream cat keeping watch on a moonlit rooftop`                        |
| `cards/multi.martyr`             | `a black cat stepping in front of a cream cat with a pale glow around it`              |
| `cards/multi.darkOmen`           | `a black cat reading a dark omen in a cloud of violet smoke under a crescent moon`     |
| `cards/multi.steamBurst`         | `an orange tabby beside a boiling kettle bursting with steam and moonlight`            |
| `cards/multi.deepSpring`         | `a calico cat beside a glowing blue spring welling up between roots`                   |
| `cards/multi.venomousFlame`      | `green-tinged flames licking along the claws of a black cat`                           |
| `cards/multi.compost`            | `a calico cat and a black cat sitting on a warm heap of leaves with tiny mushrooms`    |
| `cards/colorless.yarnBall`       | `a bright red yarn ball flying with a trailing thread`                                 |
| `cards/colorless.cardboardBox`   | `a cardboard box with two cat ears peeking out`                                        |
| `cards/colorless.catnip`         | `a cat rolling blissfully in a patch of catnip leaves`                                 |
| `cards/colorless.laserPointer`   | `a red laser dot on the floor with a dizzy beetle chasing it`                          |
| `cards/colorless.scratchingPost` | `a tall sisal scratching post with claw marks`                                         |
| `cards/colorless.featherToy`     | `a feather on a stick mid-swing with a few loose feathers flying`                      |
| `cards/colorless.warmBlanket`    | `a folded warm blanket with a sleeping cat curled on top`                              |
| `cards/colorless.treat`          | `a small fish-shaped treat glowing on a saucer`                                        |
| `cards/colorless.zoomies`        | `a blur of a cat racing across a hallway at night, speed lines`                        |
| `cards/colorless.hiss`           | `a cat with an arched back and bristling fur hissing`                                  |
| `cards/colorless.bigStretch`     | `a cat in a long full-body stretch in a sunbeam`                                       |
| `cards/colorless.ninthLife`      | `a golden glowing ninth heart-shaped light rising over a cat`                          |
| `cards/colorless.tailWhip`       | `a cat's fluffy tail sweeping across the frame, knocking over several tiny mice`       |
| `cards/colorless.pounce`         | `a cat in mid-leap with claws out, shadow stretching below`                            |
| `cards/colorless.warmLap`        | `a cat curled in a lap with a soft green glow of leaves drifting up`                   |
| `cards/colorless.oldTuna`        | `an open tuna can with green stink lines rising and a fly circling`                    |
| `cards/colorless.spikedCollar`   | `a cat wearing a leather collar with small silver spikes`                              |
| `cards/colorless.huddle`         | `three cats huddled together in a warm ball under a blanket`                           |
| `cards/colorless.stalk`          | `a crouching cat with wide eyes and a twitching tail creeping through tall grass`      |
| `cards/colorless.knockItOff`     | `a cat's paw pushing a row of jars and books off a shelf, everything tumbling`         |

## How the art was upscaled

Every image except the five cats is cut from the six source atlases and upscaled 4× with the Real-ESRGAN anime model, then resized to the sizes above. Sources are only 60 to 130 px wide, so plain resizing leaves blocky edges; the model redraws them smooth. The atlases hold 86 distinct card scenes for 181 cards, so some cards still share a picture.
