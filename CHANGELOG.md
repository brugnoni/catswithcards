# Changelog

The format follows Keep a Changelog.

## [0.6.0] - 2026-12-16

- Spec for v0.6: unlocks, screens and five new effects (#146)
- Card rewards offer colorless and multicolor cards (#169)
- Settings keeps the abandon-Run confirmation (#170)
- Fish: every Run pays, and the end screen lists it (#168)
- Collection: buy unlocks, starting with Friendly Neighbors (#171)
- Export and import the save in Settings (#173)
- White pack and Recall (#174)
- Blue pack and Moon veil (#176)
- Mischief selector and levels 1 to 5 (#175)
- Mischief levels 6 to 10 (#178)
- Red pack and Thorns (#177)
- Green pack and Bark (#179)
- Achievements 1 to 12: notice, Collection tab, 20 Fish each (#180)
- Night Walk events (#181)
- Black pack and Fester (#183)
- Advanced multicolor pack (#184)
- Toy Box and Long Walk relics (#185)
- The other 13 achievements (#186)
- Cosmetics: hats, card backs and the golden collar (#187)
- The casual bot plays every kind of card (#189)
- Cozy Corner relics (#188)
- Measure start pools, everything unlocked and Mischief 10 in the balance report (#190)
- Make enemies harder and retune base HP and solo HP (#192)
- Tune Mischief 2 and 4 until the tryhard bot wins under half (#193)

## [0.5.0] - 2026-12-15

- Upgraded cards show their upgraded numbers (#109)
- Roadmap: link the v0.5 tickets (#123)
- Tryhard speed test no longer times out under load (#125)
- Black cat with Stab, Cloak and Venom Fang, and the Sacrifice rule (#126)
- Blue cat with Swat, Veil and Stargaze, and the Scry choice (#127)
- White, Red and Green to 20 offered cards each (#128)
- Blue Delay cards (Hush, Eclipse, Time Stop) and an anti-lock guard (#129)
- Black pool: 20 cards (#130)
- Blue pool: Moon burst, Focus and 17 more cards (#131)
- Multicolor cards: rules and the first three (#132)
- Ten more colorless cards (#133)
- Balance the White, Red and Green base: casual outliers (#134)
- First Run suggests White alone (#135)
- The other seven multicolor cards (#136)
- Opening Settings on party select keeps the chosen party (#138)
- Pool quotas and balance over the 25 compositions (#140)
- Readable Scry dialog and accurate combat texts (#142)
- Release v0.5: playtest script and changelog (#144)

## [0.4.0] - 2026-12-15

- Three acts in a Run and the treasure node (#92)
- Act 2 content: the Rooftops (#94)
- Act 3 content: the Old House (#95)
- Relics engine; treasure gives a relic (#96)
- Events engine and the event node (#97)
- About 8 events (#98)
- Saves: versioned save and load with migrations (#99)
- Save after every action and resume on load (#100)
- Settings screen with language, saved in the profile (#101)
- Event screen (#102)
- About 12 relics and their sources: elite, boss, vendor (#104)
- Bots, CI sample and balance report over three-act Runs (#105)
- Release v0.3: playtest script and changelog (#103)
- Relic bar and relic rewards on screen (#106)
- Release v0.4: playtest script and changelog (#107)

## [0.3.0] - 2026-12-15

- Plan v0.3 as bots and balance, v0.4 as three acts (#81)
- Combat screen: defeated enemies and intent targets (#82)
- Headless Run runner and the casual bot (#83)
- Separate the enemy buff from Enraged (#84)
- Casual bot Run decisions: path, rewards, campfire, vendor (#85)
- Accessible names and owner colors in combat (#86)
- Upgraded versions for every White, Red, Green and colorless card (#87)
- Tryhard bot: fight search (#88)
- CI balance sample and exploit tests (#89)
- Tryhard bot: rewards, upgrades and removals by lookahead (#90)
- pnpm balance writes docs/BALANCE_REPORT.md (#91)
- First balance tuning pass on act 1 (#93)

## [0.2.0] - 2026-12-15

- End-to-end test of a full act (#54)
- Release v0.2: playtest script and changelog

## [0.1.0] - 2026-12-15

- Add game spec, roadmap, art direction and process rules
- Point the roadmap at the v0.1 and v0.2 issues (#24)
- Write the autonomous ticket flow into the agent rules (#26)
- Add the toolchain scaffold: Vite, React, strict TypeScript, Vitest, Playwright (#25)
- Add seeded RNG with independent named streams (#30)
- Deploy to GitHub Pages after check on main, add playtest issue form (#29)
- Translations: t(), English and Spanish catalogs, missing-key test (#32)
- Add content types and content validation, forbid impure globals in the engine (#31)
- Count only production code in the ticket size rule; ignore @types/node majors (#34)
- Start fights and run player turns through apply() (#33)
- Generate the act map (#37)
- Apply card effects, targeting and per-turn caps (#36)
- Enemy intents, AI patterns, Enrage and the turn cap (#35)
- Add Taunt, Rally, Overheat, Grow, Regen and Scorch (#38)
- Falling, reviving, win and loss (#39)
- Add v0.1 cats, White, Red and Green cards and three enemies (#40)
- Run state and flow (#41)
- Fight rewards: gold and 1-of-3 cards (#43)
- Add card upgrades (#44)
- Vendor: buy cards and remove a card (#46)
- Add the campfire: rest, upgrade or remove a card (#47)
- Act 1 content: enemies, elites, bosses and 14 cards per color (#48)
- Add the act map screen (#49)
- Add the reward, campfire, vendor and deck screens (#50)
- Show the fight on a combat screen (#51)
- Play fights with mouse and keyboard (#52)
- Choose a party, see the result, switch language (#53)
