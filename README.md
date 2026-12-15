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

[Overview](#overview) • [Screenshots](#screenshots) • [The games](#the-three-games) • [Judging criteria](#how-tamga-meets-the-judging-criteria) • [Verify a reveal](#how-to-verify-a-reveal) • [Getting started](#getting-started) • [Architecture](#architecture)

</div>

Tamga is a story game about privacy. In Vitrea, a city made of glass, the law says that nobody may
keep anything private. You are Wren, a 17-year-old courier. Tamsin, the inventor who raised you, is
arrested for making a wax seal that hides a value from everyone and still proves it is honest. You
carry her letter across the city to the Governor, and change his mind on the way.

Along the way you play three short games. In each one, something stays hidden from everyone, and
that is what makes it fair.

The city stands for a public blockchain, where everyone can see everything, and the seal (the tamga)
stands for fully homomorphic encryption. Each game is built to run on
**Zama's FHEVM on Sepolia**: its hidden state is encrypted onchain, its chance is drawn onchain, and
its reveals are verified onchain. *Nothing peeked, everything proven.*

> [!WARNING]
> This project is not audited, endorsed or operated by Zama. Use at your own risk.

> [!TIP]
> **Judging?** Open the [Judge's Path](https://tamgagame.pages.dev/?judge=1) (`?judge=1`, or the button on the main menu).
> It creates a guest wallet, asks the faucet for Sepolia ETH and opens the first game
> within a minute, rules included. No browser extension, no sign-up, and no wallet popup on every move.

## Overview

- **A whole story.** A prologue and three chapters, playable from New Game to the Midwinter ending in
  30–50 minutes, with dialogue, items, notes, a world map and saves. The screen always shows your
  goal and your next step, and every game explains its rules before it starts.
- **Three sealed games on Sepolia.** Each chapter's game is a contract on Sepolia that keeps its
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
  embedded wallet. A faucet tops up the purse with Sepolia ETH for gas and with confidential cUSDT, the coins the games are played for.

## Screenshots

| | |
|---|---|
| ![The landing page](docs/screenshots/landing.png) | ![A story scene on the quayside](docs/screenshots/story-dialogue.png) |
| *The landing page.* | *A story scene. The next step is always shown top right.* |
| ![The world map, with the next place marked](docs/screenshots/world-map.png) | ![The Long Wick, live on Sepolia](docs/screenshots/long-wick-hidden-round.png) |
| *The world map. A gold arrow marks where to go next.* | *The Long Wick, live on Sepolia: a hidden wick, chosen at random by the Moon Well.* |

## The three games

Each chapter ends at a table, and each table is a contract on Sepolia. All three share one rule: the
game keeps its secrets as **ciphertexts**, computes on them while they stay sealed, and unseals only the
single fact its rules say everyone must see. (The Prologue teaches the idea with Tamsin's seal.)

### How every game uses Zama

| What the game does | The Zama feature behind it |
|---|---|
| You pick a hidden value (a crate's contents, a gift) | The browser encrypts it with the Zama relayer SDK. The contract receives `externalEbool` or `externalEuint8` plus an `inputProof` and checks it with `FHE.fromExternal`. |
| The game draws chance (a wick's length, Grell's plan, the gift ring) | `FHE.randEuint8/16` runs inside the transaction, so nobody, not even the player who sent it, knows the number before it is used. |
| The game decides something from hidden values | Arithmetic and comparisons on sealed numbers: `FHE.add`, `mul`, `gt`, `ge`, `lt`, `eq`, `xor`, `min`, `max`, and `FHE.select` instead of an `if`. |
| One player may read a private value (the lamp reading) | The contract grants that single handle to that single address with `FHE.allow`. The player decrypts it in the browser with a signed request (`decryptOwn`). |
| Everyone must see one fact (burst or not, was the label true) | The contract marks just those handles publicly decryptable. The Zama relayer returns the cleartexts and a KMS proof, and anyone calls `finalize(revealId, cleartexts, proof)`. The contract runs `FHE.checkSignatures`, so a client cannot lie about what was sealed. |
| Stakes, tolls, gifts and prizes (the coins) | The games play for **cUSDT**, Zama's own Confidential USDT (Mock) on Sepolia, an ERC-7984 token whose balances are encrypted. A game takes a coin with `confidentialTransferFrom` (the player lets it once with `setOperator`) and pays prizes with `confidentialTransfer`. Every amount is a sealed value, and a stake the player cannot afford moves nothing, so a short balance is never revealed. |

The plain-language story never says "FHE": sealing, a private look and a reveal are the three verbs.

> [!NOTE]
> **Games take a few minutes.** Every sealed move is a real transaction on Sepolia, and each reveal waits for Zama's
> network to decrypt it, so a step takes about 20 to 30 seconds. Chance is drawn on-chain too, so no two games last the
> same time. Each game's rules card says what is random and how long to allow, before you start.

**Technical details** under each board shows the real calls, and each reveal ends with a VERIFIED
stamp and a transaction link. See [How to verify a reveal](#how-to-verify-a-reveal).

### Chapter I · The Long Wick (`LongWick.sol`)

![The Long Wick, hidden round](docs/screenshots/long-wick-hidden-round.png)

**The game.** A candle wick burns down. On your turn you pay a coin and burn some of it. Whoever burns the last
bit takes the whole pot. In round 1 the wick is visible, and the story shows why that is unfair: a
bureau player waits, then burns the last 12 and takes everything. In round 2 the wick is hidden.

**What stays sealed.** The wick's length (`FHE.add(FHE.randEuint16(256), 128)`), how much each spark
burns (`FHE.randEuint8(64) + 1`), and every stake and the pot (cUSDT amounts). All are encrypted and live only on chain.

**How it uses Zama.**
- Each spark adds the sealed burn to the sealed total and compares it with the sealed length:
  `burst = FHE.ge(burned, length)`. Only that one yes/no bit is made publicly decryptable and
  revealed with a proof. Nobody learns how much wick is left.
- You may take a private look at a rough band (plenty, low or embers). The contract
  computes it with `FHE.gt`, `FHE.mul` and `FHE.select`, and grants it to you alone.
- When the wick bursts, the length and every burn are unsealed, so you can check the story was honest.
- **Coins.** Each spark moves one coin (0.1 cUSDT) from you into a sealed pot with `confidentialTransferFrom`. The player who
  burns the last piece is paid the whole pot with `confidentialTransfer`. Nobody learns the pot or your balance.

**Why it has to be sealed.** If anyone could see the wick, they would wait for the last turn and steal the pot.

**What is random.** How long the wick is, and how much each turn burns, are chosen at random by the Moon Well, the
game's random draw. Nobody picks them, not even the game.

**How long it takes.** You never know how long the wick is, so you do not know how long the game will last. It may end
in a few turns or take many. Each turn waits for the network, about 20 to 30 seconds, so allow 5 to 10 minutes.

### Chapter II · The Tidegates (`Tidegate.sol`)

![The Tidegates, two gates and one part to get through, live on Sepolia](docs/screenshots/tidegate-board.png)

**The game.** You smuggle a machine part past two customs gates. At each gate you pack a crate in
secret (a part inside, or not) and write a label on it, which may be a lie. Grell the inspector waves
you through, asks for a toll, or opens the crate. A false label that is checked costs you; an honest
one that is checked pays you. Grell's ear twitches when he plans to check, right three times in four.
A friend can take Grell's seat from an invite link.

**What stays sealed.** What is in each crate, how many parts have got through, and Grell's choice before
he makes it.

**How it uses Zama.**
- Your crate is an encrypted boolean you send as `externalEbool` with its `inputProof`.
- Grell's decision is drawn under seal: `FHE.randEuint8()` against a threshold that rises with the
  parts through (`FHE.mul`, `FHE.add`, `FHE.lt`, `FHE.select`). His ear twitch is `FHE.xor` of his
  plan with a random lie bit, so it is a public hint that is not always true.
- An inspection unseals exactly one bit: does the crate hold a part? The parts through
  (`FHE.add`) stay sealed until the last gate, when only the total is unsealed.

- **Coins.** A toll is 2 coins and a fine is 3, taken from your sealed cUSDT balance with `confidentialTransferFrom`. An honest
  crate that gets checked is paid 2 coins by the game with `confidentialTransfer`. All of it stays sealed.

**Why it has to be sealed.** You cannot bluff if the inspector can see inside the crate.

**What is random.** Grell's decision at each gate is drawn at random, in secret, before you pack your crate. His ear
twitch is a hint that is right 3 times out of 4, so it is not a promise.

**How long it takes.** There are 2 gates, and every step waits for the network, about 20 to 30 seconds. Your first move
can take longer while the sealing tools load. Allow 5 to 10 minutes.

### Chapter III · The Gift Ring (`GiftRing.sol`)

![The Gift Ring, a private lamp reading](docs/screenshots/gift-ring-lamp.png)

**The game.** Eight people give each other secret presents. The Moon Well tells each of them who to
give to, and only they see it. Each person seals a gift, and the next morning everyone guesses who gave
theirs. A right guess scores a point, and so does a giver nobody guessed. Then the whole ring is revealed.

**What stays sealed.** Who gives to whom, how much each gift holds and every guess.

**How it uses Zama.**
- Every seat gets a sealed random key (`FHE.randEuint16`). The keys are sorted under seal with a
  sorting network of 19 compare-and-swaps (`FHE.gt` and `FHE.select`), spread over four transactions.
  The seat at position k gives to position k+1, so the ring is one cycle and nobody draws themselves.
- Each giver is granted only their own receiver (`FHE.allow` to one address), which is the lamp reading.
- Gifts and guesses are encrypted inputs (`externalEuint8`). A gift is clamped to 1 to 5 with `FHE.min` and `FHE.max`.
  The seven NPC seats draw theirs with `FHE.randEuint8`, so the host learns nothing from triggering them.
- In the morning the ring and the guesses are unsealed together and scored.
- **The last seal.** The letter's final seal is addressed to the Governor. The game asks the network to decrypt
  it for you, and the network refuses (*"This seal is not addressed to you"*): a real access-control
  denial, shown in the story.

- **Coins.** Your gift is a sealed amount of cUSDT that leaves your balance, and the present your giver sent you is paid to you the
  same way, a sealed `confidentialTransfer`. Nobody sees either amount.

**Why it has to be sealed.** A surprise only works if nobody knows.

**What is random.** Who gives to whom is shuffled at random by the Moon Well. The other seven people's gifts and guesses
are random too.

**How long it takes.** The shuffle takes four steps on the network, and the game has two sittings: tonight, and tomorrow
morning. Each step takes about 20 to 30 seconds, so allow 10 to 15 minutes in all (the morning sitting is about 5 of them).

### Under all of them: Wax and the shared base

- **cUSDT** is what the games are played for: Zama's Confidential USDT (Mock) at
  [`0x4E7B…4491`](https://sepolia.etherscan.io/address/0x4E7B06D78965594eB5EF5414c357ca21E1554491) on Sepolia, an ERC-7984
  wrapper over a test USDT that anyone can mint. **One coin is 0.1 cUSDT.** `Staked.sol` is the base the three games share:
  it holds the token, takes a player's coins with `confidentialTransferFrom` and pays prizes from the game's own purse with
  `confidentialTransfer`. Each game contract holds a house purse (cUSDT wrapped into it) that pays the computer players'
  stakes and the prizes. The faucet wraps 5 cUSDT (50 coins) for each new player. In practice mode, with no live network,
  coins are counted in the browser instead.
- **`Wax`** is our own small ERC-7984 token, kept for the story's last seal: asking the network to decrypt Wax's total
  supply is a real access-control refusal that the story shows.
- **`SealedTable`** is the base contract that holds the tables, seats, the reveal pipeline
  (`RevealRequested` then `finalize`), the turn lock, and the access-control helpers. Every game inherits it.
- The contracts for four more games (Granary Nights, the Lantern Vote, Lanternfall and the Appraisal) are also
  deployed and verified on Sepolia, but the story now plays only the three above. Full details are in
  [docs/contracts.md](docs/contracts.md).

## How Tamga meets the judging criteria

| Criterion | Where to look |
|---|---|
| **Gameplay and UX** | A story people want to finish, plain-language rules before every game, a next step always on screen, a one-click guest start, and the Judge's Path. Every game can also be played offline in a labelled practice mode, so the story never waits on the chain. |
| **Confidentiality design** | [The games above](#the-three-games): every game states what is sealed and why it has to be. Access is granted per value with FHEVM's ACL ([docs/contracts.md](docs/contracts.md)). |
| **Fairness** | Every random draw is `FHE.randEuint8/16` inside a transaction (the Moon Well), including NPC choices. Every reveal is a `finalize` call checked with `FHE.checkSignatures`, linked from the VERIFIED stamp. |
| **Functionality** | A full round of every game plays on Sepolia from the browser. `npm run rounds:sepolia` plays one scripted round of each and records every transaction in [docs/tx-hashes.md](docs/tx-hashes.md). |
| **Demo quality** | A 3-minute video told through the story, pitched in person. |
| **Code quality** | One shared contract base (`SealedTable`), 32 contract tests on the FHEVM mock with 98.6% statement coverage, a test that keeps every action under 80% of the HCU limits ([docs/contracts-hcu.md](docs/contracts-hcu.md)), API route tests, content schema tests and a Playwright smoke test. |

## How to verify a reveal

Every unsealing in the game ends with a VERIFIED stamp and a transaction link.

![A verified reveal: the Long Wick burned out, live on Sepolia](docs/screenshots/verified-reveal.png)

*A real reveal on Sepolia: the wick burned out, and Ledger's VERIFIED stamp links to the transaction (block 12338619).
Open **Technical details** under any board for every transaction in the round:*

![Technical details: the contract calls and their transactions](docs/screenshots/verified-reveal-details.png)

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
| [`packages/contracts`](packages/contracts) | Solidity 0.8.27 on FHEVM: `SealedTable`, the game contracts, `Wax` |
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

## Disclaimer

This project is not audited, endorsed or operated by Zama. Use at your own risk.

## License

Code: [MIT](LICENSE). Fonts (Pixelify Sans, Silkscreen): SIL Open Font License 1.1, served by Google Fonts.
