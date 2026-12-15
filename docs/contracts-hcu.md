# HCU per transaction (measured)

Written by `packages/contracts` tests (`npx hardhat test`): the worst case seen for each public
function on the FHEVM mock, against Sepolia's limits of 20,000,000 HCU and
5,000,000 depth per transaction. The budget is 80% of each.

| Function | HCU | % of limit | Depth | % of limit |
|---|---:|---:|---:|---:|
| `Appraisal.createTable` | 46,000 | 0.2% | 23,000 | 0.5% |
| `Appraisal.finalize` | 0 | 0.0% | 0 | 0.0% |
| `Appraisal.silasMove` | 369,096 | 1.8% | 162,000 | 3.2% |
| `Appraisal.unseal` | 0 | 0.0% | 0 | 0.0% |
| `Appraisal.wrenMove` | 168,000 | 0.8% | 84,000 | 1.7% |
| `GiftRing.createTable` | 0 | 0.0% | 0 | 0.0% |
| `GiftRing.finalize` | 0 | 0.0% | 0 | 0.0% |
| `GiftRing.form` | 2,400,256 | 12.0% | 579,000 | 11.6% |
| `GiftRing.gift` | 173,000 | 0.9% | 173,000 | 3.5% |
| `GiftRing.guess` | 0 | 0.0% | 0 | 0.0% |
| `GiftRing.morning` | 770,032 | 3.9% | 440,000 | 8.8% |
| `GiftRing.npcGifts` | 749,000 | 3.7% | 107,000 | 2.1% |
| `GiftRing.npcGuesses` | 161,000 | 0.8% | 23,000 | 0.5% |
| `GiftRing.unsealRing` | 0 | 0.0% | 0 | 0.0% |
| `Granary.castBallot` | 88,032 | 0.4% | 88,032 | 1.8% |
| `Granary.createGranary` | 96 | 0.0% | 32 | 0.0% |
| `Granary.createVote` | 32 | 0.0% | 32 | 0.0% |
| `Granary.dawn` | 1,236,352 | 6.2% | 871,032 | 17.4% |
| `Granary.finalize` | 0 | 0.0% | 0 | 0.0% |
| `Granary.npcBallot` | 163,032 | 0.8% | 163,032 | 3.3% |
| `Granary.npcTakes` | 535,000 | 2.7% | 107,000 | 2.1% |
| `Granary.take` | 451,064 | 2.3% | 312,032 | 6.2% |
| `Granary.tally` | 0 | 0.0% | 0 | 0.0% |
| `Lanternfall.createTable` | 64 | 0.0% | 32 | 0.0% |
| `Lanternfall.finalize` | 64 | 0.0% | 32 | 0.0% |
| `Lanternfall.move` | 3,022,128 | 15.1% | 540,032 | 10.8% |
| `LongWick.createTable` | 116,096 | 0.6% | 116,000 | 2.3% |
| `LongWick.finalize` | 0 | 0.0% | 0 | 0.0% |
| `LongWick.revealLog` | 0 | 0.0% | 0 | 0.0% |
| `LongWick.spark` | 1,898,192 | 9.5% | 596,032 | 11.9% |
| `Tidegate.createTable` | 388,032 | 1.9% | 287,032 | 5.7% |
| `Tidegate.finalize` | 476,032 | 2.4% | 375,032 | 7.5% |
| `Tidegate.inspect` | 0 | 0.0% | 0 | 0.0% |
| `Tidegate.inspectorMove` | 518,096 | 2.6% | 459,000 | 9.2% |
| `Tidegate.pack` | 0 | 0.0% | 0 | 0.0% |
| `Tidegate.payToll` | 476,032 | 2.4% | 375,032 | 7.5% |
| `Wax.burn` | 586,032 | 2.9% | 369,000 | 7.4% |
| `Wax.drip` | 217,128 | 1.1% | 217,032 | 4.3% |
