import type { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import { expect } from "chai";
import { ethers, fhevm } from "hardhat";
import { FhevmType } from "@fhevm/hardhat-plugin";
import type { LongWick } from "../typechain-types";
import { decryptPending, finalizePending, measure } from "./helpers";

describe("LongWick", function () {
  let host: HardhatEthersSigner;
  let other: HardhatEthersSigner;
  let wick: LongWick;
  let address: string;

  before(async function () {
    [host, other] = await ethers.getSigners();
  });

  beforeEach(async function () {
    if (!fhevm.isMock) this.skip();
    wick = await (await ethers.getContractFactory("LongWick")).deploy();
    address = await wick.getAddress();
  });

  async function newTable(seats = 4): Promise<bigint> {
    await measure("LongWick.createTable", wick.createTable(seats));
    return wick.tableCount();
  }

  /** Sparks in turn until it bursts; returns the bursting seat and the number of sparks. */
  async function burnOut(id: bigint): Promise<{ winner: number; sparks: number }> {
    for (let i = 0; i < 400; i++) {
      const { turn } = await wick.getTable(id);
      await measure("LongWick.spark", wick.spark(id, turn));
      const [burst] = await finalizePending(wick, id, "LongWick.finalize");
      if (burst === 1n) return { winner: Number(turn), sparks: i + 1 };
    }
    throw new Error("The wick never burst");
  }

  it("plays a full round: sparks until it bursts, then unseals the log", async function () {
    const id = await newTable();
    const { winner, sparks } = await burnOut(id);
    const t = await wick.getTable(id);
    expect(t.phase).to.eq(await wick.PHASE_BURST());
    const state = await wick.wickState(id);
    expect(state.winner).to.eq(winner);
    expect(state.sparks).to.eq(sparks);

    await measure("LongWick.revealLog", wick.revealLog(id));
    const values = await finalizePending(wick, id, "LongWick.finalize");
    const [length, ...burns] = values;
    expect(length).to.be.gte(128n).and.lte(383n);
    expect(burns).to.have.length(sparks);
    burns.forEach((b) => expect(b).to.be.gte(1n).and.lte(64n));
    const total = burns.reduce((a, b) => a + b, 0n);
    // It burst on the last spark, and not before.
    expect(total).to.be.gte(length);
    expect(total - burns[burns.length - 1]).to.be.lt(length);
    expect((await wick.getTable(id)).closed).to.eq(true);
  });

  it("lets the host read the band left, and nobody else", async function () {
    const id = await newTable();
    const band = await fhevm.userDecryptEuint(FhevmType.euint8, await wick.bandOf(id), address, host);
    expect(band).to.eq(0n);
    await wick.spark(id, 0);
    await finalizePending(wick, id, "LongWick.finalize");
    const after = await fhevm.userDecryptEuint(FhevmType.euint8, await wick.bandOf(id), address, host);
    expect(after).to.be.lte(2n);
    await expect(fhevm.userDecryptEuint(FhevmType.euint8, await wick.bandOf(id), address, other)).to.be.rejected;
  });

  it("guards turns, the host, phases and pending reveals", async function () {
    const id = await newTable(3);
    await expect(wick.spark(id, 1)).to.be.revertedWithCustomError(wick, "NotYourTurn");
    await expect(wick.connect(other).spark(id, 0)).to.be.revertedWithCustomError(wick, "NotHost");
    await expect(wick.revealLog(id)).to.be.revertedWithCustomError(wick, "WrongPhase");
    await wick.hold(id, 0);
    expect((await wick.getTable(id)).turn).to.eq(1n);
    await wick.spark(id, 1);
    // Nothing else while the spark's bit is being unsealed.
    await expect(wick.hold(id, 1)).to.be.revertedWithCustomError(wick, "RevealPending");
    await finalizePending(wick, id, "LongWick.finalize");
    await expect(wick.createTable(1)).to.be.revertedWithCustomError(wick, "BadSeatCount");
    await expect(wick.createTable(7)).to.be.revertedWithCustomError(wick, "BadSeatCount");
  });

  it("refuses a replayed finalize and a forged proof", async function () {
    const id = await newTable();
    await wick.spark(id, 0);
    const { revealId, cleartexts, proof } = await decryptPending(wick, id);
    const flipped = cleartexts.slice(0, -1) + (cleartexts.endsWith("0") ? "1" : "0");
    await expect(wick.finalize(revealId, flipped, proof)).to.be.reverted;
    await wick.finalize(revealId, cleartexts, proof);
    await expect(wick.finalize(revealId, cleartexts, proof)).to.be.revertedWithCustomError(wick, "AlreadyFinalized");
    await expect(wick.finalize(999, cleartexts, proof)).to.be.revertedWithCustomError(wick, "UnknownReveal");
  });

});
