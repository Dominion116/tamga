import type { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import { expect } from "chai";
import { ethers, fhevm } from "hardhat";
import { FhevmType } from "@fhevm/hardhat-plugin";
import type { Appraisal } from "../typechain-types";
import { decryptPending, finalizePending, measure } from "./helpers";

describe("Appraisal", function () {
  let host: HardhatEthersSigner;
  let other: HardhatEthersSigner;
  let game: Appraisal;
  let address: string;

  before(async function () {
    [host, other] = await ethers.getSigners();
  });

  beforeEach(async function () {
    if (!fhevm.isMock) this.skip();
    game = await (await ethers.getContractFactory("Appraisal")).deploy();
    address = await game.getAddress();
  });

  const finalize = (id: bigint) => finalizePending(game, id, "Appraisal.finalize");

  async function newTable(): Promise<bigint> {
    await measure("Appraisal.createTable", game.createTable());
    return game.tableCount();
  }

  /** Both cards as they truly are (the mock's debugger; nobody holding them could read their own). */
  async function truth(id: bigint): Promise<[bigint, bigint]> {
    const [wren, silas] = await game.cardsOf(id);
    return [await fhevm.debugger.decryptEuint(FhevmType.euint8, wren), await fhevm.debugger.decryptEuint(FhevmType.euint8, silas)];
  }

  /** The invariant (PRD §9.4): the courier is never granted her own card; she may read Silas's. */
  async function checkGrants(id: bigint) {
    expect(await game.wrenCardGrantedTo(id, host.address)).to.eq(false);
    expect(await game.silasCardGrantedTo(id, host.address)).to.eq(true);
    const [wren, silas] = await game.cardsOf(id);
    await expect(fhevm.userDecryptEuint(FhevmType.euint8, wren, address, host)).to.be.rejected;
    const read = await fhevm.userDecryptEuint(FhevmType.euint8, silas, address, host);
    expect(read).to.eq((await truth(id))[1]);
  }

  it("plays full hands: Silas's policy, her choices, the cards shown, never her own card granted", async function () {
    let seed = 7;
    const rand = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) % 3;
    for (let hand = 0; hand < 8; hand++) {
      const id = await newTable();
      await checkGrants(id);
      for (let round = 0; round < 3; round++) {
        const [wrenBefore] = await truth(id);
        await measure("Appraisal.silasMove", game.silasMove(id));
        const [silasMove] = await finalize(id);
        if (round < 2) expect(silasMove).to.eq(wrenBefore >= 9n ? 1n : 0n);
        else if (wrenBefore >= 9n) expect(silasMove).to.eq(1n);
        else if (wrenBefore >= 7n) expect(silasMove).to.eq(2n);
        else expect(silasMove).to.eq(0n);
        await checkGrants(id);

        const [wren, silas] = await truth(id);
        const choice = rand();
        await measure("Appraisal.wrenMove", game.wrenMove(id, choice));
        const swapped = (await game.handState(id)).swappedLast;
        expect(swapped).to.eq(choice === 1 && silasMove === 1n);
        const [wrenAfter, silasAfter] = await truth(id);
        if (swapped) expect([wrenAfter, silasAfter]).to.deep.eq([silas, wren]);
        if (choice === 0) expect([wrenAfter, silasAfter]).to.deep.eq([wren, silas]);
        expect(wrenAfter).to.be.lte(15n);
        await checkGrants(id);
      }
      const [wren, silas] = await truth(id);
      await measure("Appraisal.unseal", game.unseal(id));
      expect(await finalize(id)).to.deep.eq([wren, silas]);
      const state = await game.handState(id);
      const expected = wren > silas ? await game.RESULT_WON() : wren < silas ? await game.RESULT_LOST() : await game.RESULT_TIED();
      expect(state.result).to.eq(expected);
      expect((await game.getTable(id)).closed).to.eq(true);
    }
  });

  it("guards moves, the host, phases and pending reveals", async function () {
    const id = await newTable();
    await expect(game.wrenMove(id, 0)).to.be.revertedWithCustomError(game, "WrongPhase");
    await expect(game.unseal(id)).to.be.revertedWithCustomError(game, "WrongPhase");
    await expect(game.connect(other).silasMove(id)).to.be.revertedWithCustomError(game, "NotHost");
    await game.silasMove(id);
    await expect(game.wrenMove(id, 0)).to.be.revertedWithCustomError(game, "RevealPending");
    const { revealId, cleartexts, proof } = await decryptPending(game, id);
    await game.finalize(revealId, cleartexts, proof);
    await expect(game.finalize(revealId, cleartexts, proof)).to.be.revertedWithCustomError(game, "AlreadyFinalized");
    await expect(game.wrenMove(id, 3)).to.be.revertedWithCustomError(game, "BadMove");
    await expect(game.connect(other).wrenMove(id, 0)).to.be.revertedWithCustomError(game, "NotHost");
  });
});
