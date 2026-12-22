# Level Up

Turn real-life progress into an RPG: quests earn XP, skills level up, streaks build. Mobile-first PWA, works offline, all data stays on your device.

## Develop
```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests (XP, levels, recurrence, streaks, store, persistence)
npm run build      # typecheck + production build into dist/
npm run e2e        # four browser journeys in parallel (needs a build and Playwright available)
```

## Deploy (GitHub Pages)
Every push to `main` runs `.github/workflows/pages.yml`: install, test, build, deploy. Nothing else to do for updates.
The build uses relative asset paths (`base: './'`) and hash routing (`/#/skills`), so it works under the `/<repo>/` sub-path without server rewrites.

## Install on a Samsung phone
1. Open the site's HTTPS address in **Chrome** or **Samsung Internet**.
2. Chrome: ⋮ menu → **Add to Home screen** → **Install**. Samsung Internet: ☰ menu → **Add page to** → **Home screen**.
   (Or use **Profile → Install app on home screen** inside Level Up.)
3. Open it from the new icon: full-screen, works offline.

Back up your progress any time: **Profile → Export backup** (JSON). Restore with **Import backup**.

## Architecture
```
src/domain/     pure TypeScript rules: XP, levels/ranks, quest recurrence, streaks, milestones (unit-tested)
src/store/      Zustand store (actions) + schema migrations + UI store (toasts, sheets, effects)
src/storage/    StorageAdapter interface; localStorage implementation (swap for IndexedDB / cloud later)
src/features/   one folder per area: dashboard, missions, quests, discover, campaigns, skills, bosses, map, nova, stats, share, showcase...
src/components/ ui kit (Sheet, AscentBar, LevelCrest...), art (scenes) and fx (Nova, cinematics, XP orbs)
```
XP and levels are never stored; they are derived from the log of completions, so undo, history and future cloud sync stay simple. Data is versioned (`schemaVersion` + `migrations.ts`).

## XP rules
- Level L→L+1 needs `round(100 × L^1.5)` XP. Skills use the same curve.
- Quest XP: Trivial 10 · Easy 25 · Medium 50 · Hard 100 · Epic 250 (or custom).
- Streak bonus: +2% per streak day, capped at +30%.
- The player earns the quest XP once; each linked skill earns the full amount.
- Daily quests reset at local midnight, weekly quests at the start of your chosen week.

## V3: Odyssey

- **Quest library** (Quests > Find a quest): 176 editable templates in 12 categories, with search and filters. Suggestions come from local rules in `domain/recommend.ts` (skills, goals, recent activity). No AI service is called.
- **Nova**: five evolution stages, alternative forms, accessories, idle animations and a colour mixer in the Wardrobe. Nova follows your finger, reacts to taps and can be dragged.
- **Studio**: backdrop, frame, nameplate, title, emblem, XP bar, theme and celebration.
- **Skill trees**: branching trees with templates per skill; every node, link and goal can be edited.
- **Campaigns**: goals as ordered steps. Finishing one opens the next.
- **Bosses**: nine opponents with phases and three difficulties, a boss of the week that never expires once accepted, custom bosses, and drops that are always shown before the fight.
- **Adventure map**: eight regions charted by real progress.
- **Coins, shop and inventory**: coins are derived from finished goals and are separate from XP, so spending never lowers a level. Fixed prices, nothing random, no real money.
- **Missions**: a daily and weekly board with adjustable workload and swaps. Missed days become rest days (up to a week) and never cost anything.
- **Challenges**: versus and team modes, templates, share cards, history. Peer-to-peer links and codes (`LU1.` / `LU1R.`); results are self-reported and labelled so. There is no server. `ChallengeTransport` in `src/domain/challenges.ts` is the seam for real multiplayer later.
- **Statistics** (Activity): calendar, weekly XP, skills, rhythm, records, goals and a shareable weekly report.
- **Showcase Mode**: a guided, interactive tour in seven stops on an in-memory sample profile. It never writes to storage.
- **Level Up Plus**: a labelled product preview. No payments, nothing is sold.
- Data schema is v3. V1 and V2 saves migrate on first load.
