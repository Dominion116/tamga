import type { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import { expect } from "chai";
import { ethers, fhevm } from "hardhat";
import { FhevmType } from "@fhevm/hardhat-plugin";
import type { Lanternfall } from "../typechain-types";
import { decryptPending, finalizePending, measure, seal8 } from "./helpers";
import { DOWN, LEFT, PELL, ROUTES, STAY, UP, plan, stepOf, wardenAt } from "../scripts/lanternPlan";

describe("Lanternfall", function () {
  let host: HardhatEthersSigner;
  let other: HardhatEthersSigner;
  let game: Lanternfall;
  let address: string;

  before(async function () {
    [host, other] = await ethers.getSigners();
  });

  beforeEach(async function () {
    if (!fhevm.isMock) this.skip();
    game = await (await ethers.getContractFactory("Lanternfall")).deploy();
    address = await game.getAddress();
  });

  async function newRun(): Promise<bigint> {
    await measure("Lanternfall.createTable", game.createTable());
    return game.tableCount();
  }

  async function position(id: bigint): Promise<[bigint, bigint]> {
    const [x, y] = await game.positionOf(id);
    return [
      await fhevm.userDecryptEuint(FhevmType.euint8, x, address, host),
      await fhevm.userDecryptEuint(FhevmType.euint8, y, address, host),
    ];
  }

  async function move(id: bigint, dir: number) {
    const sealed = await seal8(address, host, dir);
    await measure("Lanternfall.move", game.move(id, sealed.handle, sealed.proof));
    return finalizePending(game, id, "Lanternfall.finalize");
  }

  it("mirrors the wardens' routes", async function () {
    for (let floor = 0; floor < 3; floor++) {
      for (let w = 0; w < ROUTES[floor].length; w++) {
        for (let turn = 0; turn < 40; turn += 3) {
          const [x, y] = await game.wardenAt(floor, w, turn);
          expect([Number(x), Number(y)]).to.deep.eq(wardenAt(floor, w, turn));
        }
      }
    }
  });

  it("crosses all three floors uncaught, her place always on the floor", async function () {
    const id = await newRun();
    for (let floor = 0; floor < 3; floor++) {
      const path = plan(floor, "stairs");
      let [x, y] = [0, 11];
      for (const dir of path) {
        const values = await move(id, dir);
        expect(values[0]).to.eq(0n);
        [x, y] = stepOf(x, y, dir);
        const state = await game.runState(id);
        if (state.floor === BigInt(floor) && !(await game.getTable(id)).closed) {
          const [px, py] = await position(id);
          expect([px, py]).to.deep.eq([BigInt(x), BigInt(y)]);
          expect(px).to.be.lte(11n);
          expect(py).to.be.lte(11n);
        }
      }
      const state = await game.runState(id);
      if (floor < 2) expect(state.floor).to.eq(BigInt(floor + 1));
    }
    const t = await game.getTable(id);
    expect(t.closed).to.eq(true);
    expect(t.phase).to.eq(await game.PHASE_DONE());
    expect((await game.runState(id)).captures).to.eq(0n);
  });

  it("is caught by a warden, and starts the floor again", async function () {
    const id = await newRun();
    // Up the left edge to the stairs on floor 0, then get caught on floor 1 and drop back.
    for (const dir of plan(0, "stairs")) await move(id, dir);
    expect((await game.runState(id)).floor).to.eq(1n);
    const path = plan(1, "caught");
    let last: bigint[] = [];
    for (const dir of path) last = await move(id, dir);
    expect(last[0]).to.eq(1n);
    const state = await game.runState(id);
    expect(state.captures).to.eq(1n);
    expect(state.floor).to.eq(0n);
    expect(state.turn).to.eq(0n);
    expect(await position(id)).to.deep.eq([0n, 11n]);
  });

  it("lets Inspector Pell look away on the last floor", async function () {
    const id = await newRun();
    for (const dir of plan(0, "stairs")) await move(id, dir);
    for (const dir of plan(1, "stairs")) await move(id, dir);
    const path = plan(2, "pell");
    for (const dir of path.slice(0, -1)) await move(id, dir);
    const sealed = await seal8(address, host, path[path.length - 1]);
    await game.move(id, sealed.handle, sealed.proof);
    const { revealId, cleartexts, proof } = await decryptPending(game, id);
    await expect(game.finalize(revealId, cleartexts, proof)).to.emit(game, "PellLookedAway").withArgs(id);
    expect((await game.runState(id)).pellPassed).to.eq(true);
  });

  it("clamps steps at the edges and unseals her quarter every fifth turn", async function () {
    const id = await newRun();
    await move(id, LEFT);
    await move(id, DOWN);
    expect(await position(id)).to.deep.eq([0n, 11n]);
    await move(id, 9); // not a direction: she stands still
    await move(id, STAY);
    const values = await move(id, STAY);
    const state = await game.runState(id);
    expect(state.turn).to.eq(5n);
    expect(state.sighting).to.eq(true);
    expect(state.quadrant).to.eq(2n);
    expect(values[values.length - 1]).to.eq(2n);
  });

  it("keeps her place from anyone else, and guards the host and pending reveals", async function () {
    const id = await newRun();
    const [x] = await game.positionOf(id);
    await expect(fhevm.userDecryptEuint(FhevmType.euint8, x, address, other)).to.be.rejected;
    const sealed = await seal8(address, other, UP);
    await expect(game.connect(other).move(id, sealed.handle, sealed.proof)).to.be.revertedWithCustomError(game, "NotHost");
    const mine = await seal8(address, host, UP);
    await game.move(id, mine.handle, mine.proof);
    const again = await seal8(address, host, UP);
    await expect(game.move(id, again.handle, again.proof)).to.be.revertedWithCustomError(game, "RevealPending");
    const { revealId, cleartexts, proof } = await decryptPending(game, id);
    await game.finalize(revealId, cleartexts, proof);
    await expect(game.finalize(revealId, cleartexts, proof)).to.be.revertedWithCustomError(game, "AlreadyFinalized");
  });
});
