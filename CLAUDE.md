# Tamga — project rules

These rules override the global "reuse before downloading" dependency rule for this project.

## The machine is slow: nothing heavy runs locally
1. **No local dependency installs.** Never run `npm install`, `npm ci`, `pnpm`/`yarn` installs, and never copy packages into a `node_modules` folder in this repo. When a dependency is needed, add it to the right `package.json` with a version range and stop there. Vercel installs dependencies when it builds.
2. **Never run a dev server, a build, a preview, tests, Hardhat or any other long-running process.** That includes `vite`, `vite build`, `npm run dev/build/test`, `hardhat test/node/compile` and Playwright.
3. **The only allowed check is a typecheck**, using a TypeScript compiler that is already installed in a sibling project:
   ```sh
   node ../Relay/node_modules/typescript/bin/tsc -p apps/game/tsconfig.local.json
   ```
   `tsconfig.local.json` resolves type packages (for example `@types/react`) from sibling projects' existing `node_modules` (read-only) instead of this repo. When a new package's types are needed and no sibling has them, say so, and let Vercel's build (`tsc` runs before `vite build`) be the check.
4. Pick dependency versions that are known to exist: prefer the versions already installed in sibling projects under `C:\Users\USER\mynuclearcode\`, and never guess a version number.

## Pace
5. **Work one PRD phase at a time.** At the end of each phase, report what was built, the typecheck result and what's left, then stop and wait for the user before starting the next.

## Status (2026-12-07)
Phase 1 is done and deployed at https://tamgagame.vercel.app (Vercel Root Directory = `apps/game`, config in `apps/game/vercel.json`).
Phases 2 and 3 are merged. Phase 3 added: content records + zod schemas in `packages/content/src/` (types.ts, chapters.ts, objectives.ts, lookup.ts; schemas.ts/validate.ts/content.test.ts are test-only and never imported by the game, so zod stays out of the bundle; check them with `tsc -p packages/content/tsconfig.local.json`); progress rules as pure functions in `apps/game/src/state/progress.ts` (autosave `tamga:v1:save:auto`, versioned); screens ChapterSelect, ChapterComplete (+ complete/proofImage.ts); DevMenu overlay (backquote key).
Phase 4 (World Map) added: `packages/content/src/locations.ts` (30 locations, hub first per chapter, COURIER_ROUTE, 640×360 map; validate.ts checks every objective/collectible/sealed game sits at exactly one location); `Progress.currentLocation` (always in currentChapter; old saves get the hub); map rules as pure functions in `apps/game/src/state/map.ts` (marker states, travelBlock/travel, nightsToMidwinter); `travelTo` action; screen `screens/WorldMap.tsx` with `components/map/` (MapLocation, LocationPanel, NightCounter, CourierWipe, CourierRoute) and procedural `art/VitreaMap.tsx`.
Phase 5 (gameplay) added: `phaser@^4.2.1` (no sibling has it, so `tsconfig.local.json` maps 'phaser' to the loose stub `apps/game/local-types/phaser.d.ts`; Vercel's tsc checks the real types. For a stricter local check, Phaser's own `types/phaser.d.ts` can be fetched to a temp folder and mapped in a temp tsconfig, never into the repo); `src/phaser/` (bridge.ts typed event bus, sceneData.ts builds each location's scene from content+progress, art.ts procedural canvas art, LocationScene.ts, createGame.ts lazily imported); `screens/Gameplay.tsx` + `components/game/` (GameViewport, RotateCard) + `components/hud/` (GameHUD, TouchControls, ControlGlyph); `overlays/PauseMenu.tsx`; store `player` slice (Nerve/Lamp oil, `state/player.ts`) and `session.spawn`; 3 manual save slots in `state/saves.ts`; `app/inputDevice.ts`, `app/useGamepadNav.ts` (controller drives DOM menus). Phase 6 has not started.

## Project
- The PRD is `PRD.md`. Story: `TAMGA_Story_Bible.pdf` in the user's Downloads.
- Commit only when the user asks.
- Never push to `main` directly. Work on a descriptively named branch (e.g. `phase-3/chapter-select`), open a PR, merge it with a merge commit (not squash), then delete the branch locally and on GitHub.
