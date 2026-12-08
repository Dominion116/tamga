import type { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import { expect } from "chai";
import { ethers, fhevm } from "hardhat";
import { FhevmType } from "@fhevm/hardhat-plugin";
import type { Wax } from "../typechain-types";
import { measure } from "./helpers";

const DAY = 24 * 60 * 60;

describe("Wax", function () {
  let owner: HardhatEthersSigner;
  let minter: HardhatEthersSigner;
  let alice: HardhatEthersSigner;
  let bob: HardhatEthersSigner;
  let wax: Wax;
  let address: string;

  before(async function () {
    [owner, minter, alice, bob] = await ethers.getSigners();
  });

  beforeEach(async function () {
    if (!fhevm.isMock) this.skip();
    wax = await (await ethers.getContractFactory("Wax")).deploy(owner.address);
    address = await wax.getAddress();
    await wax.setMinter(minter.address);
  });

  const balance = async (who: HardhatEthersSigner) =>
    fhevm.userDecryptEuint(FhevmType.euint64, await wax.confidentialBalanceOf(who.address), address, who);

  async function burn(who: HardhatEthersSigner, amount: bigint) {
    const enc = await fhevm.createEncryptedInput(address, who.address).add64(amount).encrypt();
    await measure("Wax.burn", wax.connect(who).burn(enc.handles[0], enc.inputProof));
  }

  async function supply(): Promise<bigint> {
    await wax.discloseSupply();
    return fhevm.userDecryptEuint(FhevmType.euint64, await wax.confidentialTotalSupply(), address, owner);
  }

  it("drips five Wax a day per address, from the minter or the owner only", async function () {
    await measure("Wax.drip", wax.connect(minter).drip(alice.address));
    expect(await balance(alice)).to.eq(5_000_000n);
    await expect(wax.connect(minter).drip(alice.address)).to.be.revertedWithCustomError(wax, "TooSoon");
    await expect(wax.connect(bob).drip(bob.address)).to.be.revertedWithCustomError(wax, "NotMinter");
    await wax.drip(bob.address);

    await ethers.provider.send("evm_increaseTime", [DAY]);
    await ethers.provider.send("evm_mine", []);
    await wax.connect(minter).drip(alice.address);
    expect(await balance(alice)).to.eq(10_000_000n);
    expect(await wax.minted()).to.eq(15_000_000n);
    expect(await wax.decimals()).to.eq(6n);
  });

  it("keeps supply equal to minted less burned, and burns nothing past a balance", async function () {
    await wax.connect(minter).drip(alice.address);
    await wax.connect(minter).drip(bob.address);
    await burn(alice, 3_000_000n);
    expect(await balance(alice)).to.eq(2_000_000n);
    // More than she has: the sealed burn takes nothing (ERC-7984 never reverts on a sealed shortfall).
    await burn(alice, 9_000_000n);
    expect(await balance(alice)).to.eq(2_000_000n);
    await burn(bob, 5_000_000n);
    expect(await balance(bob)).to.eq(0n);
    expect(await supply()).to.eq((await wax.minted()) - 8_000_000n);
  });

  it("keeps balances sealed, and the supply to the owner", async function () {
    await wax.connect(minter).drip(alice.address);
    await expect(fhevm.userDecryptEuint(FhevmType.euint64, await wax.confidentialBalanceOf(alice.address), address, bob)).to.be
      .rejected;
    await expect(wax.connect(alice).discloseSupply()).to.be.revertedWithCustomError(wax, "OwnableUnauthorizedAccount");
    await expect(wax.connect(alice).setMinter(alice.address)).to.be.revertedWithCustomError(wax, "OwnableUnauthorizedAccount");
  });
});
