# Tamga

A five-chapter pixel-art story game set in a city made of glass, where everything is visible —
except what a courier seals. Every hidden thing in the game (NPC secrets, hidden choices, sealed
bids and votes) is encrypted with **Zama FHEVM** on Sepolia, so not even the developers can peek.

> Status: all twelve phases are written. The whole story plays from New Game to the Midwinter
> ending, and every sealed table plays on Sepolia through a `ChainEngine` once the contracts are
> deployed, falling back to a clearly labelled stand-in (the `MockEngine`) when the chain, a seal or
> gas is missing. The full plan is in [`PRD.md`](PRD.md).

**Play it:** https://tamgagame.vercel.app (the Judge's Path, `?judge=1`, starts a guest, tops up its
purse and seats you at the Long Wick).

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

## Architecture

```text
 browser ─────────────────────────────────────────────────────────────┐
 │ React screens and overlays · Phaser city (src/phaser)               │
 │ sealed boards (src/sealed/boards) ── one SealedGameEngine interface │
 │      ├─ ChainEngine (src/sealed/chain): viem + the Zama SDK         │
 │      └─ MockEngine  (src/sealed/mock): the stand-in, same rules     │
 │ wallet (src/wallet): guest key in IndexedDB, or Privy               │
 └──────────┬───────────────────────────────┬──────────────────────────┘
            │ HTTPS (token)                 │ transactions, reads,
            ▼                               ▼ encrypt / decrypt
 apps/api on Render              Sepolia: Wax + six game contracts
 Fastify + MongoDB Atlas         Zama relayer, KMS and coprocessors
 guest/Privy auth, cloud saves,
 the faucet (ETH + Wax), friend invites
```

- **One interface, two engines.** Every board talks to `SealedGameEngine` (`open`, `act`,
  `readOwn`, `reveal`, `subscribe`). `src/sealed/engines.ts` picks per table: Sepolia when the
  contracts are in this build, a seal is held, the chain answers and the purse covers the table's
  gas (`docs/contracts-gas.md`); otherwise the stand-in, and the frame under the board says which and why.
- **A sealed action** encrypts the input in the browser (`src/fhe`), sends it with its proof, and
  waits for the receipt. **A reveal** reads the handles the contract marked public, fetches their
  cleartexts and the KMS proof from the relayer, and sends `finalize`; the board's ceremony shows
  VERIFIED only once that transaction is mined.
- **The friend seat** (the Tidegate): the host's table id goes to the API as a 6-letter invite;
  the friend's browser makes its own guest wallet, gets a drip and calls `joinSeat`.
- **Saves** live in the browser and sync to Atlas; the story never waits on the chain.

## What's encrypted, and why

The city is glass: on a public chain every value is visible to everyone. The games only work if
some things are not. So each secret is an FHEVM ciphertext, computed on under seal, and readable
only by whoever the rules name. Nothing is ever decrypted on a server Tamga runs.

| Game (chapter) | Sealed | Why it must be |
|---|---|---|
| The Long Wick (I) | the wick's length, each burn | if the length showed, nobody would ever be the one to burst it |
| The Tidegate (II) | the piece in each crate, the inspector's draw | a bluff that can be read isn't a bluff |
| Granary Nights (III) | every household's take, the stock | the point is that nobody can see who took more |
| The Lantern Vote (III) | every ballot | only the count is public, so nobody can be punished for a vote |
| Lanternfall (IV) | her place and every step | the wardens hunt her; a visible position ends the game |
| The Appraisal (IV) | both cards, each readable only by the opponent | you must play the card you cannot see |
| The Gift Ring (V) | the ring, the gifts, the guesses | each giver learns only their own receiver until morning |
| Wax (all) | every balance (ERC-7984) | your purse is yours alone |

The last seal in Chapter V is never granted to the player: opening it is a real decryption request
that the network refuses ("This seal is not addressed to you"). The full table is in
[docs/contracts.md](docs/contracts.md).

## How to verify a reveal

Every unsealing in the game ends with a VERIFIED stamp and a transaction link.

1. Open the link. It is a `finalize(revealId, cleartexts, proof)` call on the game's contract
   (addresses in [`packages/shared/src/addresses.sepolia.json`](packages/shared/src/addresses.sepolia.json),
   verified on Etherscan), and it emits `Revealed(revealId, tableId, kind)`.
2. `finalize` runs `FHE.checkSignatures`: the KMS signatures must cover exactly those handles and
   cleartexts, or the transaction reverts. A mined `finalize` is the proof that the values shown
   are what was sealed.
3. To check it yourself, read `revealHandles(revealId)` on the contract (the same handles as the
   earlier `RevealRequested` event), public-decrypt them with the Zama relayer SDK
   (`publicDecrypt`), and compare with the `cleartexts` in the transaction's input.

Every sealed action also links its own transaction, so a whole round can be followed on Etherscan.
A scripted round of each game is recorded in [`docs/tx-hashes.md`](docs/tx-hashes.md) once deployed.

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
npx hardhat test        # every game on the FHEVM mock; writes docs/contracts-hcu.md and docs/contracts-gas.md
npm run coverage
```

Tests: 32 passing on the FHEVM mock. Coverage (`npm run coverage`, 2026-12-08): **98.6% statements, 92.1% branches, 96.1% functions, 99.1% lines**. Under coverage the Gift Ring invariant runs 20 seeds instead of 200, and the scripted-rounds dry run is skipped (instrumentation makes FHE transactions about 4× slower).

## Setting up the whole thing

The game runs alone (offline, on the stand-in). Each piece below adds to it, in this order:

1. **Contracts on Sepolia** (`packages/contracts`; see [docs/contracts.md](docs/contracts.md#deploying-sepolia)).
   Set `DEPLOYER_PRIVATE_KEY` and `ETHERSCAN_API_KEY` with `npx hardhat vars set`, then
   `WAX_MINTER=<faucet address> npm run deploy:sepolia`. It writes
   `packages/shared/src/addresses.sepolia.json`; commit it, and the next game build plays on Sepolia.
   `npm run rounds:sepolia` then plays one round of each game and writes `docs/tx-hashes.md`.
   If a contract changes, `npm run abis` rewrites `packages/shared/src/abis.ts`.
2. **The API on Render** ([apps/api/README.md](apps/api/README.md), [`render.yaml`](render.yaml)):
   `MONGODB_URI`, `JWT_SECRET`, `FAUCET_PRIVATE_KEY` (a key funded with Sepolia ETH and used for
   nothing else), `WAX_ADDRESS`, and `PRIVY_APP_ID`/`PRIVY_APP_SECRET` for accounts. All are listed
   in [`apps/api/.env.example`](apps/api/.env.example). The faucet gives 0.05 ETH a day per player
   (sized in [docs/contracts-gas.md](docs/contracts-gas.md)).
3. **The game on Vercel**: `VITE_API_URL` (the Render URL) and `VITE_PRIVY_APP_ID`, as below.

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

## Credits

Story, design and code: the Tamga team. Built on Zama FHEVM and OpenZeppelin Confidential
Contracts, with Phaser, React, Vite, viem, Privy, Hardhat, Fastify and MongoDB Atlas. Art and audio
credits are on the in-game Credits screen and in [`docs/asset-licences.md`](docs/asset-licences.md).

## Licence

Code: MIT. Fonts (Pixelify Sans, Silkscreen): SIL Open Font License 1.1, served by Google Fonts.
