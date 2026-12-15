# Art direction

Style rules and one prompt per image asset. The user generates the final images; until an image exists, the game draws a placeholder. A ticket that adds a cat, enemy, card, relic or event also adds its prompt here.

## Style rules

- **Pixel art, cosy and round.** Soft shapes, friendly faces, no gore. Threats look mischievous, not scary.
- **Native resolution, shown at ×3** with nearest-neighbor scaling. No anti-aliasing, no blur, no gradients. Dithering only as a 2-color checker on large backgrounds.
- **Outline:** 1 px in ink `#1a1423` around characters and objects; backgrounds have no outline.
- **Light** comes from the top left. Each material uses at most 3 shades.
- **Cats** are chibi: the head is about 45 % of the height. They face right. Each cat wears one item that shows its color.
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
| Cat                          | 48×48     | `public/art/cats/<color>.png`       |
| Common enemy                 | 48×48     | `public/art/enemies/<id>.png`       |
| Elite enemy                  | 64×64     | `public/art/enemies/<id>.png`       |
| Boss                         | 96×96     | `public/art/enemies/<id>.png`       |
| Card art                     | 48×32     | `public/art/cards/<id>.png`         |
| Card frame                   | 64×88     | `public/art/ui/frame-<color>.png`   |
| Icon (intent, status, relic) | 16×16     | `public/art/icons/<id>.png`         |
| Act background               | 320×180   | `public/art/backgrounds/act<N>.png` |

`<id>` is the content id: the Red card `red.emberSwipe` is `public/art/cards/red.emberSwipe.png`.

## How to generate

1. Paste the shared prefix, then the asset's prompt, into the image generator.
2. Generate large (about 8× the target, for example 384×384 for a cat).
3. In a pixel editor (Aseprite, LibreSprite or Pixelorama), scale down to the target size with nearest neighbor.
4. Map the image to the palette above and clean stray pixels by hand.
5. Save as PNG at the path in the table. Placeholders are replaced automatically when the file exists.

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

| Asset                          | Prompt                                                         |
| ------------------------------ | -------------------------------------------------------------- |
| `cards/white.paw`              | `a cream paw tapping forward, small gold sparkle`              |
| `cards/white.guard`            | `a gold-trimmed round shield held up by cream paws`            |
| `cards/white.standGuard`       | `a cream cat knight planted firmly behind a tall shield`       |
| `cards/white.purr`             | `a curled cream cat purring with soft golden waves`            |
| `cards/white.condemn`          | `a glowing golden paw print marking a shadow`                  |
| `cards/white.keepWatch`        | `a cream cat watching from a windowsill at dusk`               |
| `cards/white.rally`            | `three small cats gathered under a gold banner`                |
| `cards/white.groom`            | `two cats grooming each other in warm light`                   |
| `cards/red.scratch`            | `three fiery claw marks across the frame`                      |
| `cards/red.dodge`              | `an orange tabby leaping sideways with a speed trail`          |
| `cards/red.emberSwipe`         | `an orange paw swiping with a trail of embers`                 |
| `cards/red.wildfire`           | `a low wave of friendly flames sweeping a garden path`         |
| `cards/red.scorch`             | `a small singed beetle shell with rising smoke`                |
| `cards/red.thornCoat`          | `an orange tabby with bristling fur shaped like thorns`        |
| `cards/red.restless`           | `a tabby chasing its own tail in a whirl`                      |
| `cards/red.cauterize`          | `a tiny warm flame sealing a bandage on a paw`                 |
| `cards/black.stab`             | `a black cat's paw thrusting a thin dagger out of the shadows` |
| `cards/black.cloak`            | `a black cat wrapped in a dark flowing cloak`                  |
| `cards/black.venomFang`        | `a black cat's fang dripping green venom`                      |
| `cards/green.claw`             | `a calico paw with claws out among leaves`                     |
| `cards/green.bark`             | `a small shield made of tree bark and moss`                    |
| `cards/green.sprout`           | `a tiny sprout unfurling from dark soil`                       |
| `cards/green.nap`              | `a calico cat asleep in a sunny patch of grass`                |
| `cards/green.entangle`         | `curling vines wrapping around a small shadow`                 |
| `cards/green.forage`           | `a paw picking herbs into a small satchel`                     |
| `cards/green.thicket`          | `a dense round hedge with two cat ears peeking out`            |
| `cards/green.pounce`           | `a calico cat mid-leap over tall grass`                        |
| `cards/curse.hairball`         | `a brown-grey hairball with a grumpy little face`              |
| `cards/white.tailSwat`         | `a fluffy cream tail swishing fast with a small spark`         |
| `cards/white.shieldBash`       | `a cream cat bumping forward with a round gold shield`         |
| `cards/white.vigil`            | `a cream cat sitting awake beside a small candle`              |
| `cards/white.bulwark`          | `a tall golden wall of stacked cushions`                       |
| `cards/white.nineShields`      | `nine small gold shields floating in a circle`                 |
| `cards/white.judgement`        | `a huge glowing golden paw descending from a cloud`            |
| `cards/red.doubleSlash`        | `two crossed fiery claw arcs`                                  |
| `cards/red.flamePounce`        | `an orange tabby leaping down wrapped in flame`                |
| `cards/red.firestorm`          | `swirling friendly flames filling a garden`                    |
| `cards/red.kindling`           | `a small pile of twigs catching a bright flame`                |
| `cards/red.blazingClaws`       | `two orange paws with white-hot claws`                         |
| `cards/red.inferno`            | `a tall pillar of fire shaped like a cat`                      |
| `cards/green.swipe`            | `a calico paw swiping through flying leaves`                   |
| `cards/green.moss`             | `a soft round cushion of green moss`                           |
| `cards/green.bramble`          | `a tangle of thorny bramble spreading along the ground`        |
| `cards/green.deepRoots`        | `thick roots reaching down through layered soil`               |
| `cards/green.ancientOak`       | `a wide old oak with three cats resting under it`              |
| `cards/green.apexHunter`       | `a calico cat eyes glowing in tall grass`                      |
| `cards/colorless.yarnBall`     | `a bright red yarn ball flying with a trailing thread`         |
| `cards/colorless.cardboardBox` | `a cardboard box with two cat ears peeking out`                |
