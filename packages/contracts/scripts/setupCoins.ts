import { ethers } from "hardhat";

/*
 * Sets up the games' coins on Sepolia from the deployer (which is also the API faucet's wallet):
 *   - mints test USDT (Zama's mock, which anyone may mint) and lets the cUSDT wrapper take it, so the faucet can
 *     wrap a drip of cUSDT for each new player;
 *   - wraps cUSDT straight into each game contract: its house purse, which pays the computer players' stakes and the prizes.
 *   TOKEN=0x… (the cUSDT wrapper) HOUSE='0xGame:50,0xOther:20' (whole cUSDT) npx hardhat run scripts/setupCoins.ts --network sepolia
 */

const ERC20 = ["function mint(address to, uint256 amount)", "function balanceOf(address) view returns (uint256)", "function approve(address spender, uint256 amount) returns (bool)", "function allowance(address owner, address spender) view returns (uint256)"];
const WRAPPER = ["function underlying() view returns (address)", "function wrap(address to, uint256 amount) returns (bytes32)"];
const UNIT = 1_000_000n; // 6 decimals

async function main() {
  const [me] = await ethers.getSigners();
  if (!me) throw new Error("No deployer: npx hardhat vars set DEPLOYER_PRIVATE_KEY");
  const tokenAddress = process.env.TOKEN;
  if (!tokenAddress) throw new Error("Set TOKEN to the cUSDT wrapper address");
  const wrapper = new ethers.Contract(tokenAddress, WRAPPER, me);
  const usdt = new ethers.Contract(await wrapper.underlying(), ERC20, me);
  console.log(`Deployer ${me.address}; cUSDT ${tokenAddress}; test USDT ${await usdt.getAddress()}`);

  const want = 1_000_000n * UNIT; // the mock's cap is 1,000,000 a call
  if ((await usdt.balanceOf(me.address)) < want / 2n) {
    await (await usdt.mint(me.address, want)).wait();
    console.log("  minted 1,000,000 test USDT");
  }
  if ((await usdt.allowance(me.address, tokenAddress)) < want) {
    await (await usdt.approve(tokenAddress, ethers.MaxUint256)).wait();
    console.log("  the wrapper may take the test USDT");
  }
  for (const entry of (process.env.HOUSE ?? "").split(",").filter(Boolean)) {
    const [address, whole] = entry.split(":");
    if (!address || !whole) throw new Error(`HOUSE entries look like 0xGame:50, got ${entry}`);
    const tx = await wrapper.wrap(address, BigInt(whole) * UNIT);
    await tx.wait();
    console.log(`  house purse ${address}: +${whole} cUSDT  ${tx.hash}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
