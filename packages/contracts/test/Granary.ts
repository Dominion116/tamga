import type { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import { expect } from "chai";
import { ethers, fhevm } from "hardhat";
import { FhevmType } from "@fhevm/hardhat-plugin";
import type { Granary } from "../typechain-types";
import { decryptPending, finalizePending, measure, seal8, sealBool } from "./helpers";

describe("Granary", function () {
  let host: HardhatEthersSigner;
  let other: HardhatEthersSigner;
  let granary: Granary;
  let address: string;

  before(async function () {
    [host, other] = await ethers.getSigners();
  });

  beforeEach(async function () {
    if (!fhevm.isMock) this.skip();
    granary = await (await ethers.getContractFactory("Granary")).deploy();
    address = await granary.getAddress();
  });

  const finalize = (id: bigint) => finalizePending(granary, id, "Granary.finalize");
  /** The stock is granted to nobody: the mock's debugger reads it, for the invariant. */
  const stock = async (id: bigint) => fhevm.debugger.decryptEuint(FhevmType.euint16, await granary.stockOf(id));

  async function newGranary(influence = 0): Promise<bigint> {
    await measure("Granary.createGranary", granary.createGranary(influence));
    return granary.tableCount();
  }

  async function take(id: bigint, sacks: number) {
    const sealed = await seal8(address, host, sacks);
    await measure("Granary.take", granary.take(id, sealed.handle, sealed.proof));
  }

  /** Plays the nights to the end at a fixed take; checks the stock never wraps. Returns the mornings. */
  async function playNights(id: bigint, sacks: number) {
    const mornings: bigint[][] = [];
    let before = await stock(id);
    for (let night = 0; night < 5; night++) {
      await take(id, sacks);
      await measure("Granary.npcTakes", granary.npcTakes(id));
      await measure("Granary.dawn", granary.dawn(id));
      const values = await finalize(id);
      mornings.push(values);
      const after = await stock(id);
      // Invariant: never below zero (no wrap), at most what was there plus the largest regrowth.
      expect(after).to.be.lte(before + 26n);
      if (values[0] === 0n) {
        expect(after).to.eq(0n);
        break;
      }
      before = after;
    }
    return mornings;
  }

  it("plays the five nights to an end, and the stock never wraps", async function () {
    const W = await granary.RESULT_WON();
    const S = await granary.RESULT_STARVED();
    for (const sacks of [2, 10, 10, 2]) {
      const id = await newGranary(sacks === 2 ? 7 : 0);
      const mornings = await playNights(id, sacks);
      const { result } = await granary.nightsState(id);
      expect([W, S]).to.include(result);
      if (result === W) {
        expect(mornings).to.have.length(5);
        expect(mornings[4]).to.have.length(3);
        expect(mornings[4][2]).to.eq(0n);
      }
      mornings.forEach((m) => expect(m[1]).to.be.lte(2n));
      expect((await granary.getTable(id)).closed).to.eq(true);
    }
  });

  it("keeps the pantry by the host's own lamp, clamps the take and counts hungry nights", async function () {
    const id = await newGranary();
    await take(id, 200);
    expect(await fhevm.userDecryptEuint(FhevmType.euint8, await granary.pantryOf(id), address, host)).to.eq(8n);
    await expect(fhevm.userDecryptEuint(FhevmType.euint8, await granary.pantryOf(id), address, other)).to.be.rejected;
    await expect(fhevm.userDecryptEuint(FhevmType.euint16, await granary.stockOf(id), address, host)).to.be.rejected;

    // Hungry: a first take of 8 keeps 6, then nothing: 4, 2, 0, and the fifth night goes hungry.
    const hungry = await newGranary();
    await take(hungry, 8);
    await granary.npcTakes(hungry);
    await granary.dawn(hungry);
    const [survived] = await finalize(hungry);
    if (survived === 0n) return;
    for (let night = 1; night < 5; night++) {
      await take(hungry, 0);
      await granary.npcTakes(hungry);
      await granary.dawn(hungry);
      const values = await finalize(hungry);
      if (values[0] === 0n) return;
      if (night === 4) {
        expect(values[2]).to.eq(1n);
        expect((await granary.nightsState(hungry)).result).to.eq(await granary.RESULT_HUNGRY());
      }
    }
  });

  it("guards the order of the night and pending reveals", async function () {
    const id = await newGranary();
    await expect(granary.npcTakes(id)).to.be.revertedWithCustomError(granary, "WrongPhase");
    await expect(granary.dawn(id)).to.be.revertedWithCustomError(granary, "WrongPhase");
    const sealed = await seal8(address, host, 3);
    await expect(granary.connect(other).take(id, sealed.handle, sealed.proof)).to.be.reverted;
    await take(id, 3);
    const again = await seal8(address, host, 3);
    await expect(granary.take(id, again.handle, again.proof)).to.be.revertedWithCustomError(granary, "AlreadyCast");
    await granary.npcTakes(id);
    await granary.dawn(id);
    await expect(granary.dawn(id)).to.be.revertedWithCustomError(granary, "RevealPending");
    const { revealId, cleartexts, proof } = await decryptPending(granary, id);
    await granary.finalize(revealId, cleartexts, proof);
    await expect(granary.finalize(revealId, cleartexts, proof)).to.be.revertedWithCustomError(granary, "AlreadyFinalized");
  });

  describe("the Lantern Vote", function () {
    async function newVote(trust: number): Promise<bigint> {
      await measure("Granary.createVote", granary.createVote(trust));
      return granary.tableCount();
    }

    async function vote(id: bigint, yes: boolean) {
      const sealed = await sealBool(address, host, yes);
      await measure("Granary.castBallot", granary.castBallot(id, sealed.handle, sealed.proof));
      for (let seat = 1; seat < 8; seat++) await measure("Granary.npcBallot", granary.npcBallot(id, seat));
      await measure("Granary.tally", granary.tally(id));
      return finalize(id);
    }

    it("passes with full trust and fails with none; only the count is unsealed", async function () {
      const passed = await newVote(16);
      expect(await vote(passed, true)).to.deep.eq([8n]);
      expect((await granary.voteState(passed)).result).to.eq(await granary.RESULT_PASSED());

      const failed = await newVote(0);
      expect(await vote(failed, true)).to.deep.eq([1n]);
      expect((await granary.voteState(failed)).result).to.eq(await granary.RESULT_FAILED());
      expect((await granary.getTable(failed)).closed).to.eq(true);
    });

    it("lets the host read their own ballot, and nobody else", async function () {
      const id = await newVote(8);
      const sealed = await sealBool(address, host, false);
      await granary.castBallot(id, sealed.handle, sealed.proof);
      expect(await fhevm.userDecryptEbool(await granary.ballotOf(id), address, host)).to.eq(false);
      await expect(fhevm.userDecryptEbool(await granary.ballotOf(id), address, other)).to.be.rejected;
    });

    it("guards trust, seats, double ballots and the count", async function () {
      await expect(granary.createVote(17)).to.be.revertedWithCustomError(granary, "BadTrust");
      const id = await newVote(8);
      await expect(granary.npcBallot(id, 1)).to.be.revertedWithCustomError(granary, "WrongPhase");
      const sealed = await sealBool(address, host, true);
      await granary.castBallot(id, sealed.handle, sealed.proof);
      await expect(granary.npcBallot(id, 0)).to.be.revertedWithCustomError(granary, "BadSeat");
      await expect(granary.npcBallot(id, 8)).to.be.revertedWithCustomError(granary, "BadSeat");
      await granary.npcBallot(id, 3);
      await expect(granary.npcBallot(id, 3)).to.be.revertedWithCustomError(granary, "AlreadyCast");
      await expect(granary.tally(id)).to.be.revertedWithCustomError(granary, "WrongPhase");
    });
  });
});
