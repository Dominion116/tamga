import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect } from "chai";
import { ethers, fhevm } from "hardhat";
import { ALL, gasByGame, playRounds } from "../scripts/playRounds";

/* The dry run of scripts/rounds.ts: the same scripted round of every game, on the mock. */
describe("Scripted rounds (dry run)", function () {
  it("plays one full round of every game, and writes the gas each takes", async function () {
    // Under coverage it would only repeat the games' own tests, at ~4× the time.
    if (!fhevm.isMock || process.env.SOLIDITY_COVERAGE) this.skip();
    const [owner] = await ethers.getSigners();
    const addresses: Record<string, string> = {};
    // The games that play for coins take the confidential token (a mock here; cUSDT on Sepolia).
    addresses.Token = await (await (await ethers.getContractFactory("MockConfidentialToken")).deploy()).getAddress();
    const args: Record<string, unknown[]> = { Wax: [owner.address], LongWick: [addresses.Token], Tidegate: [addresses.Token], GiftRing: [addresses.Token] };
    for (const name of ["Wax", "LongWick", "Tidegate", "Granary", "Lanternfall", "Appraisal", "GiftRing"]) {
      const c = await (await ethers.getContractFactory(name)).deploy(...(args[name] ?? []));
      addresses[name] = await c.getAddress();
    }
    const sections = await playRounds(addresses);
    expect(sections).to.have.length(ALL.length);
    sections.forEach((s) => expect(s).to.match(/\| 1 \| /));

    // Gas per game round (PRD Phase 12: tune the faucet). The player's wallet pays for every one.
    const gwei = (gas: bigint, price: number) => ((Number(gas) * price) / 1e9).toFixed(4);
    const rows = [...gasByGame.entries()].map(
      ([game, { gas, txs }]) => `| ${game} | ${txs} | ${gas.toLocaleString("en")} | ${gwei(gas, 1)} | ${gwei(gas, 5)} | ${gwei(gas, 20)} |`,
    );
    const total = [...gasByGame.values()].reduce((sum, g) => sum + g.gas, 0n);
    writeFileSync(
      join(__dirname, "..", "..", "..", "docs", "contracts-gas.md"),
      [
        "# Gas per game (measured)",
        "",
        "Written by `test/Rounds.ts`: one scripted round of each game (`scripts/playRounds.ts`) on the FHEVM mock,",
        "every transaction counted, the finalize calls included. The player's wallet pays for all of them.",
        "ETH at a given gas price is gas × price; Sepolia's price moves, so three are shown.",
        "",
        "| Round | Transactions | Gas | ETH at 1 gwei | ETH at 5 gwei | ETH at 20 gwei |",
        "|---|---:|---:|---:|---:|---:|",
        ...rows,
        `| **All** | ${[...gasByGame.values()].reduce((n, g) => n + g.txs, 0)} | ${total.toLocaleString("en")} | ${gwei(total, 1)} | ${gwei(total, 5)} | ${gwei(total, 20)} |`,
        "",
        "Chapters: I is the Long Wick, II the Tidegate, III Granary Nights and the Lantern Vote, IV Lanternfall and the",
        "Appraisal, V the Gift Ring. Wax is the faucet's mint, paid by the faucet, not the player.",
        "",
        "## The faucet",
        "",
        "- The game opens a table on Sepolia only when the purse holds that game's gas (`ROUND_GAS` in",
        "  `apps/game/src/sealed/engines.ts`, these figures rounded up) × the current gas price × 1.5. Otherwise it",
        "  asks the faucet once and waits, then plays the table on the stand-in, and the table's frame says why.",
        "- `FAUCET_DRIP_WEI` defaults to 0.05 ETH, once a day: a whole table of every game but Lanternfall at",
        "  1–2 gwei. Lanternfall is the long one (one sealed move and one reveal per step); it fits in one drip",
        "  only while Sepolia's gas price stays under about 0.35 gwei, which it usually does.",
        "- At 0.05 ETH, the 1 ETH daily cap serves 20 new players a day. Fund the faucet key to match.",
        "",
      ].join("\n"),
    );
  });
});
