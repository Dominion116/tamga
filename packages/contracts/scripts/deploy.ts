import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import hre, { ethers, network } from "hardhat";

/*
 * Deploys Wax and the six sealed games (PRD §9), then writes their addresses:
 *   npx hardhat run scripts/deploy.ts --network sepolia
 * On Sepolia it writes packages/shared/src/addresses.sepolia.json and verifies each contract on
 * Etherscan (needs `npx hardhat vars set ETHERSCAN_API_KEY`). WAX_MINTER (an address, usually the
 * API faucet's) is made the Wax minter if set. On the in-process hardhat network it is a dry run.
 */

const GAMES = ["LongWick", "Tidegate", "Granary", "Lanternfall", "Appraisal", "GiftRing"] as const;

async function main() {
  const [deployer] = await ethers.getSigners();
  if (!deployer) throw new Error("No deployer: npx hardhat vars set DEPLOYER_PRIVATE_KEY");
  const live = network.name !== "hardhat" && network.name !== "localhost";
  console.log(`Deploying to ${network.name} from ${deployer.address}`);

  const deployed: { name: string; address: string; args: unknown[]; tx: string }[] = [];
  async function deploy(name: string, args: unknown[] = []) {
    const contract = await (await ethers.getContractFactory(name)).deploy(...args);
    const tx = contract.deploymentTransaction();
    await contract.waitForDeployment();
    const address = await contract.getAddress();
    deployed.push({ name, address, args, tx: tx?.hash ?? "" });
    console.log(`  ${name.padEnd(12)} ${address}  ${tx?.hash ?? ""}`);
    return contract;
  }

  const wax = await deploy("Wax", [deployer.address]);
  for (const name of GAMES) await deploy(name);

  const minter = process.env.WAX_MINTER;
  if (minter) {
    if (!ethers.isAddress(minter)) throw new Error(`WAX_MINTER is not an address: ${minter}`);
    const tx = await (wax as unknown as { setMinter(a: string): Promise<{ hash: string; wait(): Promise<unknown> }> }).setMinter(minter);
    await tx.wait();
    console.log(`  Wax minter → ${minter}  ${tx.hash}`);
  }

  const record = {
    chainId: Number((await ethers.provider.getNetwork()).chainId),
    deployedAt: new Date().toISOString(),
    deployer: deployer.address,
    contracts: Object.fromEntries(deployed.map((d) => [d.name, d.address])),
    deployTx: Object.fromEntries(deployed.map((d) => [d.name, d.tx])),
  };
  if (!live) {
    console.log("Dry run on the hardhat network: nothing written.");
    return;
  }
  const out = join(__dirname, "..", "..", "shared", "src", `addresses.${network.name}.json`);
  mkdirSync(join(out, ".."), { recursive: true });
  writeFileSync(out, JSON.stringify(record, null, 2) + "\n");
  console.log(`Wrote ${out}`);

  // Etherscan needs a few blocks before it can see the bytecode.
  console.log("Waiting a minute before verifying…");
  await new Promise((r) => setTimeout(r, 60_000));
  for (const d of deployed) {
    try {
      await hre.run("verify:verify", { address: d.address, constructorArguments: d.args });
    } catch (error) {
      const message = (error as Error).message;
      if (/already verified/i.test(message)) console.log(`  ${d.name} already verified`);
      else console.error(`  ${d.name} not verified: ${message}`);
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
