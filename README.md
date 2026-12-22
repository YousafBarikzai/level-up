# Level Up

Turn real-life progress into an RPG: real missions fuel your own spaceship, level up your skills and open a galaxy. Mobile-first PWA, works offline, all data stays on your device.

## Develop
```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests (XP, levels, recurrence, streaks, store, persistence)
npm run build      # typecheck + production build into dist/
npm run e2e        # six browser journeys in parallel (needs a build and Playwright available)
```

## Deploy (GitHub Pages)
Every push to `main` runs `.github/workflows/pages.yml`: install, test, build, deploy. Nothing else to do for updates.
The build uses relative asset paths (`base: './'`) and hash routing (`/#/skills`), so it works under the `/<repo>/` sub-path without server rewrites.

## Install on a Samsung phone
1. Open the site's HTTPS address in **Chrome** or **Samsung Internet**.
2. Chrome: ⋮ menu → **Add to Home screen** → **Install**. Samsung Internet: ☰ menu → **Add page to** → **Home screen**.
   (Or use **Profile → Settings and backup → Install app on home screen** inside Level Up.)
3. Open it from the new icon: full-screen, works offline.

Back up your progress any time: **Profile → Settings and backup → Export backup** (JSON). Restore with **Import backup**.

## Architecture
```
src/domain/     pure TypeScript rules: XP, levels/ranks, quest recurrence, streaks, milestones (unit-tested)
src/store/      Zustand store (actions) + schema migrations + UI store (toasts, sheets, effects)
src/storage/    StorageAdapter interface; localStorage implementation (swap for IndexedDB / cloud later)
src/features/   one folder per area: dashboard, missions, quests, discover, campaigns, skills, bosses, command, galaxy, hangar, nova, stats, share, showcase...
src/components/ ui kit (Sheet, AscentBar, LevelCrest...), art (scenes), ship, space (worlds) and fx (Nova, cinematics, XP orbs)
```
XP and levels are never stored; they are derived from the log of completions, so undo, history and future cloud sync stay simple. Data is versioned (`schemaVersion` + `migrations.ts`).

## XP rules
_In code and saves a mission is still called a quest, so older backups keep working._

- Level L→L+1 needs `round(100 × L^1.5)` XP. Skills use the same curve.
- Mission XP: Trivial 10 · Easy 25 · Medium 50 · Hard 100 · Epic 250 (or custom).
- Streak bonus: +2% per streak day, capped at +30%.
- The player earns the mission XP once; each linked skill earns the full amount.
- Daily missions reset at local midnight, weekly missions at the start of your chosen week.

## How it plays
Complete a real-life mission → earn XP and coins → upgrade the ship and Nova → reach new worlds → unlock their missions and bosses.

| Area | What lives there |
|---|---|
| **Command Centre** | the ship's view of the next world, the current objective, today's board, your missions, what unlocks next |
| **Missions** | your missions, the 176-template library, campaigns, bosses, challenges |
| **Galaxy** | twelve worlds, two of them uncharted; jump, land, special missions |
| **Hangar** | the ship (upgrade, customise), Nova's wardrobe, shop, inventory |
| **Profile** | player card and studio, skills and trees, statistics and history, settings and backup, Plus preview, Showcase Mode |

- **Ship** (`domain/ship.ts`): six classes from the player level; engine, shield, wings and cockpit upgrade from Mark I to V with coins. Each has an effect: jump range, days of rest cover, bonus coins on daily missions, special missions per world.
- **Galaxy** (`domain/map.ts`): requirements come from level, engine range and real progress. `travel` checks them again, so a link cannot skip ahead. Nothing already discovered is ever locked.
- **Current objective** (`domain/objective.ts`): one next step, worked out from the save, with an estimate of missions to go.
- **Nova** (`domain/talk.ts`): answers are written by hand and filled in from local data. No AI service is called.
- **Library suggestions** (`domain/recommend.ts`): local rules over skills, goals and recent activity.
- **Skill trees, campaigns, bosses**: templates plus full editing. Boss drops are always shown before the fight; only real missions do damage.
- **Coins** are derived from finished goals and separate from XP. Fixed prices, nothing random, no real money.
- **Rest days**: missed days become rest days (a week of cover, up to three with a better shield) and never cost anything.
- **Challenges**: peer-to-peer links and codes (`LU1.` / `LU1R.`). Results are self-reported and labelled so. There is no server. `ChallengeTransport` in `src/domain/challenges.ts` is the seam for real multiplayer later.
- **Showcase Mode**: a six-step voyage on an in-memory sample profile. It never writes to storage.
- **Level Up Plus**: a labelled product preview. No payments, nothing is sold.
- **Cinematics** (`components/fx`): skippable at once, and shown as a finished scene under reduced motion. Artwork outside the screen is paused (`app/rest.ts`).
- Data schema is v4. V1, V2 and V3 saves migrate on first load.
