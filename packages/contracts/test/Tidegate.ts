import type { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import { expect } from "chai";
import { ethers, fhevm } from "hardhat";
import { FhevmType } from "@fhevm/hardhat-plugin";
import type { MockConfidentialToken, Tidegate } from "../typechain-types";
import { decryptPending, finalizePending, measure, sealBool } from "./helpers";

describe("Tidegate", function () {
  let host: HardhatEthersSigner;
  let friend: HardhatEthersSigner;
  let gate: Tidegate;
  let address: string;
  let token: MockConfidentialToken;
  let tokenAddress: string;
  const PURSE = 50_000_000n;
  const FOREVER = 281474976710655n;

  before(async function () {
    [host, friend] = await ethers.getSigners();
  });

  beforeEach(async function () {
    if (!fhevm.isMock) this.skip();
    token = await (await ethers.getContractFactory("MockConfidentialToken")).deploy();
    tokenAddress = await token.getAddress();
    gate = await (await ethers.getContractFactory("Tidegate")).deploy(tokenAddress);
    address = await gate.getAddress();
    await token.mintPlain(host.address, PURSE);
    await token.mintPlain(address, PURSE);
    await token.connect(host).setOperator(address, FOREVER);
  });

  const coins = async () => fhevm.userDecryptEuint(FhevmType.euint64, await token.confidentialBalanceOf(host.address), tokenAddress, host);

  async function newTable(withFriend: boolean): Promise<bigint> {
    await measure("Tidegate.createTable", gate.createTable(withFriend));
    return gate.tableCount();
  }

  async function pack(id: bigint, piece: boolean) {
    const sealed = await sealBool(address, host, piece);
    await measure("Tidegate.pack", gate.pack(id, sealed.handle, sealed.proof, 1, 4));
  }

  const finalize = (id: bigint) => finalizePending(gate, id, "Tidegate.finalize");

  /** Plays Grell's run to the end: a piece in every crate, the toll always paid. */
  async function playGrell(id: bigint) {
    const P = { pack: await gate.PHASE_PACK(), inspector: await gate.PHASE_INSPECTOR(), toll: await gate.PHASE_TOLL(), inspect: await gate.PHASE_INSPECT() };
    for (let step = 0; step < 40; step++) {
      const t = await gate.getTable(id);
      if (t.closed) return;
      if (t.pendingReveal !== 0n) await finalize(id);
      else if (t.phase === P.pack) await pack(id, true);
      else if (t.phase === P.inspector) await measure("Tidegate.inspectorMove", gate.inspectorMove(id));
      else if (t.phase === P.toll) await measure("Tidegate.payToll", gate.payToll(id));
      else if (t.phase === P.inspect) await measure("Tidegate.inspect", gate.inspect(id));
      else throw new Error(`Stuck in phase ${t.phase}`);
    }
    throw new Error("The run never ended");
  }

  it("plays full runs against Grell, each ending won or lost", async function () {
    const results = new Set<bigint>();
    for (let i = 0; i < 6; i++) {
      const id = await newTable(false);
      await playGrell(id);
      const state = await gate.runState(id);
      expect([await gate.RESULT_WON(), await gate.RESULT_LOST()]).to.include(state.result);
      if (state.fines > 0n) expect(state.result).to.eq(await gate.RESULT_LOST());
      results.add(state.result);
    }
    expect(results.size).to.be.gte(1);
  });

  it("plays a friend's run in the open: tolled, then honest and inspected, won", async function () {
    const id = await newTable(true);
    await gate.connect(friend).joinSeat(id, 1);

    const COIN = await gate.COIN();
    const start = await coins();
    // Gate one: a piece, the toll paid. The piece is through, and nothing is unsealed yet.
    await pack(id, true);
    await gate.connect(friend).inspectorChoose(id, await gate.CALL_TOLL());
    await gate.payToll(id);
    expect(await coins()).to.eq(start - BigInt(await gate.TOLL()) * COIN);

    // Gate two: an honest crate, inspected. Its bit is unsealed, then the pieces through.
    await pack(id, false);
    await gate.connect(friend).inspectorChoose(id, await gate.CALL_INSPECT());
    await measure("Tidegate.inspect", gate.connect(friend).inspect(id));
    expect(await finalize(id)).to.deep.eq([0n]);
    expect(await finalize(id)).to.deep.eq([1n]);

    const state = await gate.runState(id);
    expect(state.result).to.eq(await gate.RESULT_WON());
    expect(state.tolls).to.eq(await gate.TOLL());
    expect(state.compensation).to.eq(await gate.COMPENSATION());
    expect((await gate.getTable(id)).closed).to.eq(true);
    // The toll went to the house, and the honest crate was paid back by it.
    expect(await coins()).to.eq(start - BigInt(await gate.TOLL()) * COIN + BigInt(await gate.COMPENSATION()) * COIN);
  });

  it("fines a lie that is inspected and ends the run", async function () {
    const id = await newTable(true);
    await gate.connect(friend).joinSeat(id, 1);
    const start = await coins();
    await pack(id, true);
    await gate.connect(friend).inspectorChoose(id, await gate.CALL_TOLL());
    await gate.refuseToll(id);
    await gate.connect(friend).inspect(id);
    expect(await finalize(id)).to.deep.eq([1n]);
    const state = await gate.runState(id);
    expect(state.result).to.eq(await gate.RESULT_LOST());
    expect(state.fines).to.eq(await gate.FINE());
    // The fine is paid in coins.
    expect(await coins()).to.eq(start - BigInt(await gate.FINE()) * (await gate.COIN()));
    await expect(gate.pack(id, ethers.ZeroHash, "0x", 0, 0)).to.be.revertedWithCustomError(gate, "TableIsClosed");
  });

  it("lets the smuggler read the crate, and nobody else", async function () {
    const id = await newTable(true);
    await gate.connect(friend).joinSeat(id, 1);
    await pack(id, true);
    const [piece, pieces] = await gate.crateOf(id);
    expect(await fhevm.userDecryptEbool(piece, address, host)).to.eq(true);
    expect(await fhevm.userDecryptEuint(FhevmType.euint8, pieces, address, host)).to.eq(0n);
    await expect(fhevm.userDecryptEbool(piece, address, friend)).to.be.rejected;
  });

  it("guards the inspector's seat, the host, phases and pending reveals", async function () {
    const grell = await newTable(false);
    // Grell's tell is being unsealed: nothing else until it is.
    const sealed = await sealBool(address, host, true);
    await expect(gate.pack(grell, sealed.handle, sealed.proof, 1, 1)).to.be.revertedWithCustomError(gate, "RevealPending");
    await finalize(grell);
    await expect(gate.connect(friend).pack(grell, sealed.handle, sealed.proof, 1, 1)).to.be.reverted;
    await expect(gate.inspectorMove(grell)).to.be.revertedWithCustomError(gate, "WrongPhase");
    await pack(grell, true);
    await expect(gate.inspectorChoose(grell, 0)).to.be.revertedWithCustomError(gate, "NotTheInspector");

    const open = await newTable(true);
    await gate.connect(friend).joinSeat(open, 1);
    await pack(open, false);
    await expect(gate.inspectorMove(open)).to.be.revertedWithCustomError(gate, "FriendInspects");
    await expect(gate.inspectorChoose(open, 0)).to.be.revertedWithCustomError(gate, "NotTheInspector");
    await expect(gate.connect(friend).inspectorChoose(open, 3)).to.be.revertedWithCustomError(gate, "BadCall");
    await gate.connect(friend).inspectorChoose(open, await gate.CALL_INSPECT());
    await expect(gate.inspect(open)).to.be.revertedWithCustomError(gate, "NotTheInspector");
    await expect(gate.payToll(open)).to.be.revertedWithCustomError(gate, "WrongPhase");
    await expect(gate.connect(friend).joinSeat(open, 1)).to.be.revertedWithCustomError(gate, "SeatTaken");
  });

  it("refuses a replayed finalize", async function () {
    const id = await newTable(false);
    const { revealId, cleartexts, proof } = await decryptPending(gate, id);
    await gate.finalize(revealId, cleartexts, proof);
    await expect(gate.finalize(revealId, cleartexts, proof)).to.be.revertedWithCustomError(gate, "AlreadyFinalized");
  });
});
