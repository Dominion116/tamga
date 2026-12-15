import type { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import { expect } from "chai";
import { ethers, fhevm } from "hardhat";
import { FhevmType } from "@fhevm/hardhat-plugin";
import type { GiftRing, MockConfidentialToken } from "../typechain-types";
import { decryptPending, finalizePending, measure, seal8 } from "./helpers";

describe("GiftRing", function () {
  let host: HardhatEthersSigner;
  let other: HardhatEthersSigner;
  let ring: GiftRing;
  let address: string;
  let token: MockConfidentialToken;
  let tokenAddress: string;
  const PURSE = 50_000_000n;
  const FOREVER = 281474976710655n;

  before(async function () {
    [host, other] = await ethers.getSigners();
  });

  beforeEach(async function () {
    if (!fhevm.isMock) this.skip();
    token = await (await ethers.getContractFactory("MockConfidentialToken")).deploy();
    tokenAddress = await token.getAddress();
    ring = await (await ethers.getContractFactory("GiftRing")).deploy(tokenAddress);
    address = await ring.getAddress();
    await token.mintPlain(host.address, PURSE);
    await token.mintPlain(address, PURSE);
    await token.connect(host).setOperator(address, FOREVER);
  });

  async function formed(): Promise<bigint> {
    await measure("GiftRing.createTable", ring.createTable());
    const id = await ring.tableCount();
    for (let b = 0; b < 4; b++) await measure(`GiftRing.form`, ring.form(id));
    return id;
  }

  /** The sealed order, read by the mock's debugger (granted to nobody until the morning unseal). */
  async function order(id: bigint): Promise<number[]> {
    const handles = await ring.orderOf(id);
    const seats: number[] = [];
    // One at a time: the mock coprocessor cannot answer reads in parallel.
    for (const h of handles) seats.push(Number(await fhevm.debugger.decryptEuint(FhevmType.euint8, h)));
    return seats;
  }

  /** One cycle through all eight seats, and nobody gives to themselves. */
  function expectOneCycle(seats: number[]) {
    expect([...seats].sort()).to.deep.eq([0, 1, 2, 3, 4, 5, 6, 7]);
    const next = new Map<number, number>();
    seats.forEach((s, k) => next.set(s, seats[(k + 1) % 8]));
    let at = 0;
    for (let i = 0; i < 8; i++) {
      const to = next.get(at)!;
      expect(to).to.not.eq(at);
      at = to;
      if (i < 7) expect(at).to.not.eq(0);
    }
    expect(at).to.eq(0);
  }

  it("plays a full ring: formed, gifts, the morning, guesses, unsealed and scored", async function () {
    const id = await formed();
    const seats = await order(id);
    expectOneCycle(seats);
    const k = seats.indexOf(0);
    const receiver = seats[(k + 1) % 8];
    const giver = seats[(k + 7) % 8];

    const [receiverHandle] = await ring.hostLinksOf(id);
    expect(await fhevm.userDecryptEuint(FhevmType.euint8, receiverHandle, address, host)).to.eq(BigInt(receiver));
    await expect(fhevm.userDecryptEuint(FhevmType.euint8, receiverHandle, address, other)).to.be.rejected;

    const coins = async () => fhevm.userDecryptEuint(FhevmType.euint64, await token.confidentialBalanceOf(host.address), tokenAddress, host);
    const start = await coins();
    const gift = await seal8(address, host, 9);
    await measure("GiftRing.gift", ring.gift(id, gift.handle, gift.proof));
    // A gift of 9 is clamped to 5 coins, and they leave the player's balance.
    expect(await coins()).to.eq(start - 5n * (await ring.COIN()));
    await measure("GiftRing.npcGifts", ring.npcGifts(id));
    await measure("GiftRing.morning", ring.morning(id));
    const [, receivedHandle] = await ring.hostLinksOf(id);
    const received = await fhevm.userDecryptEuint(FhevmType.euint8, receivedHandle, address, host);
    expect(received).to.be.gte(1n).and.lte(4n);
    // The present from the giver arrives as coins.
    expect(await coins()).to.eq(start - 5n * (await ring.COIN()) + received * (await ring.COIN()));

    const g = await seal8(address, host, giver);
    await measure("GiftRing.guess", ring.guess(id, g.handle, g.proof));
    await measure("GiftRing.npcGuesses", ring.npcGuesses(id));
    await measure("GiftRing.unsealRing", ring.unsealRing(id));
    const values = await finalizePending(ring, id, "GiftRing.finalize");
    expect(values.slice(0, 8).map(Number)).to.deep.eq(seats);
    expect(values[8]).to.eq(BigInt(giver));

    const state = await ring.ringState(id);
    expect(state.order.map(Number)).to.deep.eq(seats);
    expect(state.scores.reduce((a, b) => a + b, 0n)).to.eq(8n);
    expect(state.scores[0]).to.be.gte(1n); // the host guessed right
    expect((await ring.getTable(id)).closed).to.eq(true);
  });

  // 200 seeds (PRD §9.4); 20 under coverage, where instrumentation makes each form ~4× slower.
  const SEEDS = process.env.SOLIDITY_COVERAGE ? 20 : 200;

  it(`forms one cycle with no self-gifts, over ${SEEDS} seeds`, async function () {
    for (let seed = 0; seed < SEEDS; seed++) {
      const id = await formed();
      expectOneCycle(await order(id));
      expect((await ring.getTable(id)).phase).to.eq(await ring.PHASE_GIFTS());
    }
  });

  it("guards the order of the evening and morning", async function () {
    await ring.createTable();
    const id = await ring.tableCount();
    const gift = await seal8(address, host, 0);
    await expect(ring.gift(id, gift.handle, gift.proof)).to.be.revertedWithCustomError(ring, "WrongPhase");
    for (let b = 0; b < 4; b++) await ring.form(id);
    await expect(ring.form(id)).to.be.revertedWithCustomError(ring, "WrongPhase");
    await expect(ring.npcGifts(id)).to.be.revertedWithCustomError(ring, "WrongPhase");
    await expect(ring.connect(other).gift(id, gift.handle, gift.proof)).to.be.reverted;
    await ring.gift(id, gift.handle, gift.proof);
    const again = await seal8(address, host, 3);
    await expect(ring.gift(id, again.handle, again.proof)).to.be.revertedWithCustomError(ring, "AlreadyDone");
    await expect(ring.morning(id)).to.be.revertedWithCustomError(ring, "WrongPhase");
    await ring.npcGifts(id);
    await expect(ring.connect(other).morning(id)).to.be.revertedWithCustomError(ring, "NotHost");
    await ring.morning(id);
    await expect(ring.npcGuesses(id)).to.be.revertedWithCustomError(ring, "WrongPhase");
    const g = await seal8(address, host, 1);
    await ring.guess(id, g.handle, g.proof);
    await ring.npcGuesses(id);
    await ring.unsealRing(id);
    await expect(ring.unsealRing(id)).to.be.revertedWithCustomError(ring, "RevealPending");
    const { revealId, cleartexts, proof } = await decryptPending(ring, id);
    await ring.finalize(revealId, cleartexts, proof);
    await expect(ring.finalize(revealId, cleartexts, proof)).to.be.revertedWithCustomError(ring, "AlreadyFinalized");
  });
});
