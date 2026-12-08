import { expect } from "chai";
import { ethers, fhevm } from "hardhat";
import { ALL, playRounds } from "../scripts/playRounds";

/* The dry run of scripts/rounds.ts: the same scripted round of every game, on the mock. */
describe("Scripted rounds (dry run)", function () {
  it("plays one full round of every game", async function () {
    // Under coverage it would only repeat the games' own tests, at ~4× the time.
    if (!fhevm.isMock || process.env.SOLIDITY_COVERAGE) this.skip();
    const [owner] = await ethers.getSigners();
    const addresses: Record<string, string> = {};
    for (const name of ["Wax", "LongWick", "Tidegate", "Granary", "Lanternfall", "Appraisal", "GiftRing"]) {
      const c = await (await ethers.getContractFactory(name)).deploy(...(name === "Wax" ? [owner.address] : []));
      addresses[name] = await c.getAddress();
    }
    const sections = await playRounds(addresses);
    expect(sections).to.have.length(ALL.length);
    sections.forEach((s) => expect(s).to.match(/\| 1 \| /));
  });
});
