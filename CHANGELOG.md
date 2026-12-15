# Changelog

The format follows Keep a Changelog.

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
- Relic bar and relic rewards on screen (#106)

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
