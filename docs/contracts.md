# Tamga's contracts

Seven contracts in `packages/contracts` (PRD §9), on Zama's FHEVM (the story plays three of the games): the play token and six sealed
games. Every secret in a game (a wick's length, a crate's piece, a household's take, a courier's
place, a card, a ring) is a ciphertext handle on-chain. The contract computes on it under seal and
grants each handle only to whoever the rules say may read it. Values become public only through a
**reveal**, and each game unseals only what its rules say must be shown.

| Contract | Game | Chapter | What stays sealed | What is unsealed |
|---|---|---|---|---|
| `LongWick` | The Long Wick | I | the wick's length, each spark's burn | burst or not after each spark; the whole log once it bursts |
| `Tidegate` | The Tidegate | II | the piece in each crate, Grell's draw, pieces through | Grell's tell and call; a crate's bit only when inspected; the pieces at the end |
| `Granary` | Granary Nights | III | every household's take, the stock, the host's pantry | survived or not and a rough band each morning; hungry nights at the end |
| `Granary` | The Lantern Vote | III | every ballot | the count, and only the count |
| `Lanternfall` | Lanternfall | IV | her place and every step | caught or not, at the stairs or not, warm or cold for each lit lantern, her quarter every fifth turn |
| `Appraisal` | The Appraisal | IV | both cards (each granted only to the opponent) | Silas's action each round; both cards at the end |
| `GiftRing` | The Gift Ring | V | the ring, the gifts, the guesses | each giver's own receiver (to them); the ring and guesses together at the end |
| `Wax` | the play token | all | every balance (ERC-7984) | the amount ever minted |

## Playing for coins: `Staked` and cUSDT

The Long Wick, the Tidegate and the Gift Ring inherit `Staked.sol`, which takes the confidential token at construction. On Sepolia
that is Zama's **Confidential USDT (Mock)** (`0x4E7B06D78965594eB5EF5414c357ca21E1554491`), an ERC-7984 wrapper over a test
USDT that anyone can mint. **One coin is 0.1 cUSDT** (`COIN = 100_000` at 6 decimals).

- `_charge(from, amount)` takes a player's coins into the game with `token.confidentialTransferFrom`. The player lets the game do
  this once with `setOperator(game, until)`. It returns the amount actually moved, which is zero if the player could not pay: an
  ERC-7984 transfer never reverts on a short balance, because that would leak it.
- `_pay(to, amount)` pays from the game's own purse with `token.confidentialTransfer`. The deployer wraps cUSDT straight into each
  game contract as its house purse (`scripts/setupCoins.ts`); it pays the computer players' stakes and the prizes.
- Long Wick: each spark's stake goes into a sealed pot, and the player who bursts the wick is paid it. Tidegate: the toll and the
  fine are taken, the compensation paid. Gift Ring: the gift leaves the player's balance and the present they are given arrives.
- The tests use `MockConfidentialToken`, a plain ERC-7984 anyone can mint, in place of cUSDT.

## The shared base: `SealedTable`

`SealedTable.sol` is abstract and inherits `ZamaEthereumConfig`. It holds:

- **Tables and seats.** `_createTable` makes seat 0 the host's Player seat. The other seats are
  `Npc` (played by the contract, triggered by the host's client) or `Friend` (taken with
  `joinSeat`). Each table has a phase, a turn and a `closed` flag.
- **The reveal pipeline.** An action that must unseal something marks the handles publicly
  decryptable and calls `_requestReveal`, which emits `RevealRequested(revealId, tableId, kind, handles)`.
  Off-chain, anyone fetches the cleartexts and the KMS proof (the relayer's public decryption) and
  calls `finalize(revealId, cleartexts, proof)`. `finalize` then:
  1. checks the reveal exists and is not done;
  2. checks the cleartexts are one 32-byte word per handle;
  3. calls `FHE.checkSignatures`;
  4. marks the reveal done and hands the values to the game's `_onReveal`.
- **The turn lock.** While a reveal is pending, `_ready` refuses every action on the table. Anyone
  may finalize, so a table is never stuck on its host.
- **ACL helpers.** `_grant` (allowThis plus allow), `_grantAllBut` (the Appraisal: everyone
  seated but the holder) and `_public` (makePubliclyDecryptable, returning the handle).

## Randomness and NPCs

All draws use `FHE.randEuint8/16(bound)` with power-of-two bounds, inside transactions. NPC
choices are drawn on-chain under seal, so the client that triggers an NPC's turn learns nothing
by doing so. Public inputs from the story (influence flags, trust) only shift the public base of
a draw.

## Tests

`npx hardhat test` in `packages/contracts` runs on the FHEVM mock. Per PRD §9.4, every game has:

- a full round from start to verified reveal;
- its phase guards;
- a replayed `finalize` that reverts;
- an action while a reveal is pending that reverts.

The invariants:

- **The Appraisal:** after every step, `wrenCardGrantedTo(host)` is false, and decrypting her own card fails.
- **The Gift Ring:** over 200 seeds, the order is a permutation of the eight seats and the ring is one cycle with no self-gifts.
- **Lanternfall:** her decrypted place matches the planned path and stays in 0–11, across all three floors.
- **The Granary:** the stock never wraps below zero and never grows by more than the largest regrowth. A starved night leaves it at exactly 0.
- **Wax:** supply equals minted minus burned. `discloseSupply` grants the total to the owner, who decrypts it. A burn larger than the balance takes nothing.

The mock's debugger (`fhevm.debugger.decryptEuint`) reads values granted to nobody, such as the
stock and the ring, for the invariants only.

**HCU.** Every transaction's HCU is measured with `fhevm.computeTransactionHCU`. The worst case per
function is written to [`contracts-hcu.md`](contracts-hcu.md) after each run, and `test/zzBudget.ts`
fails the suite if any function reaches 80% of Sepolia's limits. Those limits are 20,000,000 HCU and
5,000,000 depth per transaction, from `HCULimit.sol` in `@fhevm/host-contracts`.

## Versions

From Zama's `fhevm-hardhat-template`, as of 2026-12-08:

- `@fhevm/solidity` 0.11.1, which `@openzeppelin/confidential-contracts` 0.5.3 pins as a peer;
- `@fhevm/hardhat-plugin` 0.4.2 and `@fhevm/mock-utils` 0.4.2;
- Hardhat 2.28;
- solc 0.8.27 with EVM target cancun.

## Deploying (Sepolia)

```sh
cd packages/contracts
npx hardhat vars set DEPLOYER_PRIVATE_KEY      # funded with Sepolia ETH
npx hardhat vars set ETHERSCAN_API_KEY
npx hardhat vars set SEPOLIA_RPC_URL           # optional; defaults to publicnode
WAX_MINTER=0x…faucet address npm run deploy:sepolia
npm run rounds:sepolia                          # one full round per game → docs/tx-hashes.md
```

`scripts/deploy.ts` deploys `Wax` (owned by the deployer) and the six games. It writes
`packages/shared/src/addresses.sepolia.json`, makes `WAX_MINTER` the Wax minter, and verifies each
contract on Etherscan with `hardhat-verify`. `scripts/rounds.ts` plays one scripted round of every
game and records each transaction. Its dry run is the test `test/Rounds.ts`, on the mock, which
also totals the gas of each round in [contracts-gas.md](contracts-gas.md).

Commit the new `addresses.sepolia.json`: the game reads it at build time (`@tamga/shared`'s
`contractAddress`), with the ABIs in `packages/shared/src/abis.ts` (`npm run abis` after a
contract change). Until it holds addresses, every table plays on the stand-in.

The API faucet mints Wax when `WAX_ADDRESS` is set on Render, and the faucet key must be the
minter.
