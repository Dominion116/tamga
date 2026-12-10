<!-- prettier-ignore -->
<div align="center">

# Tamga

*A pixel-art story game in a city of glass, where every secret is sealed with Zama FHEVM on Sepolia.*

[![Play](https://img.shields.io/badge/Play-tamgagame.pages.dev-c8873a?style=flat-square)](https://tamgagame.pages.dev/?judge=1)
[![Sepolia](https://img.shields.io/badge/Network-Sepolia-6b7fd7?style=flat-square&logo=ethereum)](https://sepolia.etherscan.io)
[![Zama FHEVM](https://img.shields.io/badge/Zama-FHEVM%200.11-ffd208?style=flat-square)](https://docs.zama.org/protocol)
[![Node version](https://img.shields.io/badge/Node.js-%3E%3D20.19-3c873a?style=flat-square&logo=node.js)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-blue?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![License](https://img.shields.io/badge/License-MIT-yellow?style=flat-square)](LICENSE)

[Overview](#overview) • [The games](#the-sealed-games) • [Judging criteria](#how-tamga-meets-the-judging-criteria) • [Verify a reveal](#how-to-verify-a-reveal) • [Getting started](#getting-started) • [Architecture](#architecture)

</div>

Tamga is a story game about privacy. In Vitrea, a city made of glass, the law says that nobody may
keep anything private. You are Wren, a 17-year-old courier. Tamsin, the inventor who raised you, is
arrested for making a wax seal that hides a value from everyone and still proves it is honest. You
carry her letter across the city to the Governor, and change his mind on the way.

Along the way you play seven short games. In each one, something stays hidden from everyone, and
that is what makes it fair.

The city stands for a public blockchain, where everyone can see everything, and the seal (the tamga)
stands for fully homomorphic encryption. Each game is built to run on
**Zama's FHEVM on Sepolia**: its hidden state is encrypted onchain, its chance is drawn onchain, and
its reveals are verified onchain. *Nothing peeked, everything proven.*

> [!TIP]
> **Judging?** Open the [Judge's Path](https://tamgagame.pages.dev/?judge=1) (`?judge=1`, or the button on the main menu).
> It creates a guest wallet, asks the faucet for Sepolia ETH and opens the first game
> within a minute, rules included. No browser extension, no sign-up, and no wallet popup on every move.

## Overview

- **A whole story.** A prologue and five chapters, playable from New Game to the Midwinter ending in
  45–75 minutes, with dialogue, items, notes, a world map and saves. The screen always shows your
  goal and your next step, and every game explains its rules before it starts.
- **Seven sealed games, six contracts.** Each chapter's game is a contract on Sepolia that keeps its
  secrets as ciphertexts, computes on them under seal and grants each value only to whoever the
  rules say may read it.
- **Encryption without jargon.** The story never says "FHE". It talks about sealing something, looking
  at it privately and revealing the result, which ends with a VERIFIED stamp and a transaction link.
  "Technical details" under each game shows the real contract calls, and Ledger's notes explain how
  each idea really works.
- **Onchain opponents.** Story mode plays against NPCs whose secrets and choices are drawn inside
  the contracts, so not even the developers can peek. The Tidegate also lets a friend take the
  inspector's seat from an invite link.
- **Friction-free entry.** Play as a guest (a key kept in the browser) or sign in with Privy for an
  embedded wallet. A faucet tops up the purse with Sepolia ETH and confidential Wax tokens.

## The sealed games

| Chapter | Game and goal | What stays hidden | Why it has to be hidden |
|---|---|---|---|
| I · The Lamplit Market | **The Long Wick**: burn the last piece of a wick to win the pot | the wick's length, how much each turn burns | if people could see it, they would wait for the last turn and steal the pot |
| II · Brinehook Docks | **The Tidegates**: get two machine parts past a customs inspector | what is in each crate, the inspector's plan | you can't bluff if the inspector can see inside |
| III · The Millreach | **Granary Nights**: make a village's food last five nights | what each family takes, how much is left | when people see food running out, they panic and take too much |
| III · The Millreach | **The Lantern Vote**: pass a petition in a secret vote | every vote | only the total is public, so nobody can be punished for a vote |
| IV · The Glass Spire | **Lanternfall**: cross three guarded floors without being caught | where Wren is, every move | guards are looking for her, so a visible position ends the game |
| IV · The Glass Spire | **The Appraisal**: beat Silas with a card you can't see | both cards; each player sees only the other's | the whole game is not knowing your own card |
| V · The Longest Night | **The Gift Ring**: a secret gift exchange, then guess your giver | who gives to whom, the gifts, the guesses | a surprise only works if nobody knows |
| all | **Wax** (ERC-7984) | every balance | how much money you have is your business |

Each game reveals only what its rules need: whether the wick burned out after each turn, whether a
checked label is true, the total of a vote, warm or cold for each guard's lantern. The last seal in
Chapter V is never granted to the player: opening it is a real decryption request that the network
refuses (*"This seal is not addressed to you"*). Full details are in [docs/contracts.md](docs/contracts.md).

## How Tamga meets the judging criteria

| Criterion | Where to look |
|---|---|
| **Gameplay and UX** | A story people want to finish, plain-language rules before every game, a next step always on screen, a one-click guest start, and the Judge's Path. Every game can also be played offline in a labelled practice mode, so the story never waits on the chain. |
| **Confidentiality design** | [The table above](#the-sealed-games): every game states what is sealed and why it has to be. Access is granted per value with FHEVM's ACL ([docs/contracts.md](docs/contracts.md)). |
| **Fairness** | Every random draw is `FHE.randEuint8/16` inside a transaction (the Moon Well), including NPC choices. Every reveal is a `finalize` call checked with `FHE.checkSignatures`, linked from the VERIFIED stamp. |
| **Functionality** | A full round of every game plays on Sepolia from the browser. `npm run rounds:sepolia` plays one scripted round of each and records every transaction in [docs/tx-hashes.md](docs/tx-hashes.md). |
| **Demo quality** | A 3-minute video told through the story, pitched in person. |
| **Code quality** | One shared contract base (`SealedTable`), 32 contract tests on the FHEVM mock with 98.6% statement coverage, a test that keeps every action under 80% of the HCU limits ([docs/contracts-hcu.md](docs/contracts-hcu.md)), API route tests, content schema tests and a Playwright smoke test. |

## How to verify a reveal

Every unsealing in the game ends with a VERIFIED stamp and a transaction link.

1. **Open the link.** It is a `finalize(revealId, cleartexts, proof)` call on the game's contract, and
   it emits `Revealed(revealId, tableId, kind)`.
2. **Trust the check, not the client.** `finalize` runs `FHE.checkSignatures`: the KMS signatures must
   cover exactly those handles and cleartexts, or the transaction reverts. A mined `finalize` proves
   the values shown are the values that were sealed.
3. **Or check it yourself.** Read `revealHandles(revealId)` on the contract (the same handles as the
   earlier `RevealRequested` event), public-decrypt them with the Zama relayer SDK, and compare them
   with the `cleartexts` in the transaction's input.

Every sealed action links its own transaction too, so a whole round can be followed on Etherscan.

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org) `^20.19.0 || >=22.12.0`
- [Git](https://git-scm.com)
- For Sepolia: a funded deployer key and an [Etherscan API key](https://etherscan.io/apis) (contracts),
  and a faucet key, a [MongoDB Atlas](https://www.mongodb.com/atlas) cluster and optionally a
  [Privy](https://www.privy.io) app (API)

### Run the game locally

```bash
git clone https://github.com/Dominion116/tamga.git
cd tamga
npm install
npm run dev -w @tamga/game     # the game, in practice mode until contracts are deployed
npm test                       # content checks (schemas and cross-references)
npm run build                  # typecheck and production build (what Vercel runs)
```

Open `/#dev` in a development build for the design-system page, and press the backquote key in game
for the dev menu.

> [!NOTE]
> Without any settings the game plays offline as a guest, and every game runs in
> **practice mode** (`MockEngine`), the same rules in the browser. A line under each board says
> whether the game is live on Sepolia or in practice mode, and why.

### Test the contracts

`packages/contracts` is its own package, outside the npm workspaces.

```bash
cd packages/contracts
npm install
npx hardhat test       # every game on the FHEVM mock; writes docs/contracts-hcu.md and docs/contracts-gas.md
npm run coverage
```

### Deploy

1. **Contracts on Sepolia.** In `packages/contracts`, set `DEPLOYER_PRIVATE_KEY` and `ETHERSCAN_API_KEY` with
   `npx hardhat vars set`, then:

   ```bash
   WAX_MINTER=<faucet address> npm run deploy:sepolia   # deploys, verifies, writes the addresses
   npm run rounds:sepolia                               # one scripted round per game → docs/tx-hashes.md
   ```

2. **The API on Render** ([apps/api](apps/api/README.md), [`render.yaml`](render.yaml)). Set the variables in
   [`apps/api/.env.example`](apps/api/.env.example): `MONGODB_URI`, `JWT_SECRET`, `FAUCET_PRIVATE_KEY`,
   `WAX_ADDRESS`, and `PRIVY_APP_ID` / `PRIVY_APP_SECRET` for accounts.
3. **The game on Cloudflare Pages.** Root directory empty, build command `npm run build`, output directory
   `apps/game/dist`, and `NODE_VERSION` = `24.22.1`. Set `VITE_API_URL` and `VITE_PRIVY_APP_ID`
   ([`apps/game/.env.example`](apps/game/.env.example)).

> [!IMPORTANT]
> The game reads contract addresses at build time from
> [`packages/shared/src/addresses.sepolia.json`](packages/shared/src/addresses.sepolia.json). Commit the file
> the deploy writes, and the next build plays on Sepolia. After a contract change, `npm run abis`
> rewrites the ABIs in `packages/shared/src/abis.ts`.

The faucet gives each player 0.05 Sepolia ETH a day, sized from the measured gas of each game
([docs/contracts-gas.md](docs/contracts-gas.md)). A table opens on Sepolia only when the purse covers it.

## Architecture

```text
 browser ─────────────────────────────────────────────────────────────┐
 │ React screens and overlays · Phaser city (src/phaser)               │
 │ sealed boards (src/sealed/boards) ── one SealedGameEngine interface │
 │      ├─ ChainEngine (src/sealed/chain): viem + the Zama SDK         │
 │      └─ MockEngine  (src/sealed/mock): practice, same rules     │
 │ wallet (src/wallet): guest key in IndexedDB, or Privy               │
 └──────────┬───────────────────────────────┬──────────────────────────┘
            │ HTTPS (token)                 │ transactions, reads,
            ▼                               ▼ encrypt / decrypt
 apps/api on Render              Sepolia: Wax + six game contracts
 Fastify + MongoDB Atlas         Zama relayer, KMS and coprocessors
 guest/Privy auth, cloud saves,
 the faucet (ETH + Wax), friend invites
```

- **One interface, two engines.** Every board talks to `SealedGameEngine` (`open`, `act`, `readOwn`,
  `reveal`, `subscribe`), and [`engines.ts`](apps/game/src/sealed/engines.ts) picks Sepolia or
  practice mode per table.
- **A sealed action** encrypts its input in the browser, sends it with its proof and waits for the
  receipt. **A reveal** reads the handles the contract made public, fetches their cleartexts and the
  KMS proof from the relayer, and sends `finalize`. Anyone may finalize, so a table never waits on its host.
- **Contracts** share one base, `SealedTable`: tables and seats, a turn lock while a reveal is pending,
  ACL helpers, and the reveal pipeline.
- **Saves** are written to the browser first and synced to Atlas when a session exists. Nothing is
  ever decrypted on a server Tamga runs.

| Path | What it holds |
|---|---|
| [`apps/game`](apps/game) | the game client: Vite, React 19, Phaser 4, viem, Privy, `@zama-fhe/sdk` |
| [`apps/api`](apps/api) | the API: Fastify 5, MongoDB Atlas, the faucet and friend invites |
| [`packages/contracts`](packages/contracts) | Solidity 0.8.27 on FHEVM: `SealedTable`, the six games, `Wax` |
| [`packages/content`](packages/content) | the story as data: chapters, scenes, items, codex, locations |
| [`packages/shared`](packages/shared) | shared types, contract ABIs and addresses |
| [`docs`](docs) | contracts, HCU and gas measurements, transactions, asset licences |
| [`e2e`](e2e) | the Playwright smoke test (its own package) |

## Resources

- [Zama Protocol documentation](https://docs.zama.org/protocol)
- [FHEVM Hardhat template](https://github.com/zama-ai/fhevm-hardhat-template), which `packages/contracts` is built from
- [OpenZeppelin Confidential Contracts](https://github.com/OpenZeppelin/openzeppelin-confidential-contracts) (ERC-7984)
- [The product requirements](PRD.md), the full plan this game was built from

## Credits

Story, design and code: the Tamga team. Built on Zama FHEVM and OpenZeppelin Confidential
Contracts, with Phaser, React, Vite, viem, Privy, Hardhat, Fastify and MongoDB Atlas. All art is
authored for a 320×180 canvas and scaled by whole numbers only; every asset and its licence is
listed in [docs/asset-licences.md](docs/asset-licences.md) and on the in-game Credits screen.

## License

Code: [MIT](LICENSE). Fonts (Pixelify Sans, Silkscreen): SIL Open Font License 1.1, served by Google Fonts.
