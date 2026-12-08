# Tamga

A five-chapter pixel-art story game set in a city made of glass, where everything is visible —
except what a courier seals. Every hidden thing in the game (NPC secrets, hidden choices, sealed
bids and votes) is encrypted with **Zama FHEVM** on Sepolia, so not even the developers can peek.

> Status: early development. Phases 1–8 of 12 are done, and Phases 9–10 (the API, and wallets, accounts and cloud saves) are written: the pixel design system, the app shell and
> menus, Chapter Select with progression, the World Map, the gameplay viewport with its HUD and
> pause menu, dialogue, the satchel and the Codex, and all seven sealed games on a mock engine,
> with the whole story playable from New Game to the Midwinter ending. A Playwright smoke test
> lives in `e2e/` (`npm install` and `npm test` there). The API is in [`apps/api`](apps/api/README.md), for Render. Players
> start as a guest (a key kept in the browser) or sign in with Privy, and saves sync through the API.
> The full plan is in [`PRD.md`](PRD.md).

## Stack

- **Game client** — Vite, React 19 and TypeScript; Phaser for gameplay (from Phase 5); viem, Privy
  (`@privy-io/react-auth`, loaded only on sign-in) and the Zama SDK (`@zama-fhe/sdk`, loaded on the first seal).
- **Contracts** — Solidity 0.8.27 on Zama FHEVM (`@fhevm/solidity` 0.11), OpenZeppelin's confidential ERC-7984, Hardhat.
- **API** — Node.js, Fastify and MongoDB Atlas (Phase 9).
- **Hosting** — Vercel.

## Repository layout

```text
apps/game          the game client (Vite + React)
apps/api           backend API (Phase 9)
packages/shared    shared TypeScript types, ABIs, addresses
packages/content   story data: chapters, scenes, dialogue, items
packages/contracts Solidity contracts: Wax and the six sealed games
docs/              contracts, HCU measurements, transactions, asset licences
```

## Running it

```sh
npm install
npm run dev -w @tamga/game     # local dev server
npm run build                  # typecheck + production build (what Vercel runs)
npm test                       # content checks (schemas and cross-references)
```

Requires Node `^20.19.0 || >=22.12.0`. Open `/#dev` for the design-system page, which shows every UI
primitive in every state at 2×–6× scale.

## Contracts

`packages/contracts` is its own package (outside the npm workspaces). See [docs/contracts.md](docs/contracts.md).

```sh
cd packages/contracts
npm install
npx hardhat test        # every game on the FHEVM mock; writes docs/contracts-hcu.md
npm run coverage
```

Tests: 32 passing on the FHEVM mock. Coverage (`npm run coverage`, 2026-12-08): **98.6% statements, 92.1% branches, 96.1% functions, 99.1% lines**. Under coverage the Gift Ring invariant runs 20 seeds instead of 200, and the scripted-rounds dry run is skipped (instrumentation makes FHE transactions about 4× slower).

## Deployment (Vercel)

The Vercel project's **Root Directory is `apps/game`**, with "Include files outside the root
directory" enabled so the workspace packages are available. Its settings live in
[`apps/game/vercel.json`](apps/game/vercel.json), whose paths are relative to `apps/game`: the build
runs the game's `build` script (typecheck, then `vite build`) and serves `apps/game/dist`.
The game's optional settings (`VITE_API_URL`, `VITE_PRIVY_APP_ID`, `VITE_SEPOLIA_RPC_URL`) are listed
in [`apps/game/.env.example`](apps/game/.env.example); without them it plays offline, as a guest.

## Art direction

All art is authored for a 320×180 canvas and scaled by whole numbers only. Two palettes carry the
story: cold **glass** for the transparent city, warm **candle** for seals and the restored city.
Assets come from free CC0 / CC-BY packs, recoloured; every file and its licence is recorded in
[`docs/asset-licences.md`](docs/asset-licences.md).

## Licence

Code: MIT. Fonts (Pixelify Sans, Silkscreen): SIL Open Font License 1.1, served by Google Fonts.
