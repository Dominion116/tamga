import { expect } from "chai";
import { fhevm } from "hardhat";
import { BUDGET, HCU_DEPTH_LIMIT, HCU_LIMIT, hcuReport } from "./helpers";

/* Runs last (files load in name order): every measured function's worst case, against the budget. */
describe("HCU budget", function () {
  it("keeps every public function under 80% of Sepolia's HCU and depth limits", function () {
    if (!fhevm.isMock) this.skip();
    const rows = hcuReport();
    expect(rows.length).to.be.gt(0);
    const over = rows.filter((r) => r.global >= HCU_LIMIT * BUDGET || r.depth >= HCU_DEPTH_LIMIT * BUDGET);
    expect(over, JSON.stringify(over)).to.deep.eq([]);
  });
});
