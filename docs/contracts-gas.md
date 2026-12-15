# Gas per game (measured)

Written by `test/Rounds.ts`: one scripted round of each game (`scripts/playRounds.ts`) on the FHEVM mock,
every transaction counted, the finalize calls included. The player's wallet pays for all of them.
ETH at a given gas price is gas × price; Sepolia's price moves, so three are shown.

| Round | Transactions | Gas | ETH at 1 gwei | ETH at 5 gwei | ETH at 20 gwei |
|---|---:|---:|---:|---:|---:|
| Wax | 1 | 318,542 | 0.0003 | 0.0016 | 0.0064 |
| The Long Wick | 23 | 7,505,915 | 0.0075 | 0.0375 | 0.1501 |
| The Tidegate | 12 | 2,730,323 | 0.0027 | 0.0137 | 0.0546 |
| Granary Nights | 21 | 7,326,957 | 0.0073 | 0.0366 | 0.1465 |
| The Lantern Vote | 11 | 1,788,284 | 0.0018 | 0.0089 | 0.0358 |
| Lanternfall | 133 | 80,828,763 | 0.0808 | 0.4041 | 1.6166 |
| The Appraisal | 12 | 1,957,622 | 0.0020 | 0.0098 | 0.0392 |
| The Gift Ring | 12 | 7,649,847 | 0.0076 | 0.0382 | 0.1530 |
| **All** | 225 | 110,106,253 | 0.1101 | 0.5505 | 2.2021 |

Chapters: I is the Long Wick, II the Tidegate, III Granary Nights and the Lantern Vote, IV Lanternfall and the
Appraisal, V the Gift Ring. Wax is the faucet's mint, paid by the faucet, not the player.

## The faucet

- The game opens a table on Sepolia only when the purse holds that game's gas (`ROUND_GAS` in
  `apps/game/src/sealed/engines.ts`, these figures rounded up) × the current gas price × 1.5. Otherwise it
  asks the faucet once and waits, then plays the table on the stand-in, and the table's frame says why.
- `FAUCET_DRIP_WEI` defaults to 0.05 ETH, once a day: a whole table of every game but Lanternfall at
  1–2 gwei. Lanternfall is the long one (one sealed move and one reveal per step); it fits in one drip
  only while Sepolia's gas price stays under about 0.35 gwei, which it usually does.
- At 0.05 ETH, the 1 ETH daily cap serves 20 new players a day. Fund the faucet key to match.
