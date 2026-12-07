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
Phase 2 code is complete and typechecks clean: store and slices in `apps/game/src/state/` (store.ts, actions.ts, settings.ts, saves.ts, persist.ts), shell in `src/app/` (Shell, ScreenRouter + Wipe, OverlayStack, motion, applySettings, controls), screens in `src/screens/` (BootLoader, MainMenu + menu/, Credits, PlaceholderScreen), overlays in `src/overlays/` (SettingsPanel, JudgeIntro). Not yet done: the user's visual check on the deployed build. Phase 3 has not started.

## Project
- The PRD is `PRD.md`. Story: `TAMGA_Story_Bible.pdf` in the user's Downloads.
- Commit only when the user asks.
- Never push to `main` directly. Work on a descriptively named branch (e.g. `phase-3/chapter-select`), open a PR, merge it with a merge commit (not squash), then delete the branch locally and on GitHub.
