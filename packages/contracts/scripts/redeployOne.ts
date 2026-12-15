import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import hre, { ethers, network } from "hardhat";

/*
 * Redeploys one game contract and patches only its address (and deploy transaction) in the shared
 * addresses file, leaving every other contract as it was:
 *   GAME=Tidegate npx hardhat run scripts/redeployOne.ts --network sepolia
 * Games that play for coins take the confidential token: ARGS='["0x…"]' (JSON constructor arguments).
 * Then verifies it on Etherscan (needs `npx hardhat vars set ETHERSCAN_API_KEY`).
 */

async function main() {
  const name = process.env.GAME;
  if (!name) throw new Error("Set GAME to the contract to redeploy, for example GAME=Tidegate");
  if (network.name === "hardhat" || network.name === "localhost") throw new Error("Run this on a live network: --network sepolia");
  const [deployer] = await ethers.getSigners();
  if (!deployer) throw new Error("No deployer: npx hardhat vars set DEPLOYER_PRIVATE_KEY");
  console.log(`Deploying ${name} to ${network.name} from ${deployer.address}`);

  const args = process.env.ARGS ? (JSON.parse(process.env.ARGS) as unknown[]) : [];
  const contract = await (await ethers.getContractFactory(name)).deploy(...args);
  const tx = contract.deploymentTransaction();
  await contract.waitForDeployment();
  const address = await contract.getAddress();
  console.log(`  ${name} ${address}  ${tx?.hash ?? ""}`);

  const file = join(__dirname, "..", "..", "shared", "src", `addresses.${network.name}.json`);
  const record = JSON.parse(readFileSync(file, "utf8")) as { contracts: Record<string, string>; deployTx: Record<string, string>; deployedAt: string };
  if (!(name in record.contracts)) throw new Error(`${name} is not in ${file}`);
  record.contracts[name] = address;
  record.deployTx[name] = tx?.hash ?? "";
  writeFileSync(file, JSON.stringify(record, null, 2) + "\n");
  console.log(`Patched ${file}`);

  console.log("Waiting a minute before verifying…");
  await new Promise((r) => setTimeout(r, 60_000));
  try {
    await hre.run("verify:verify", { address, constructorArguments: args });
  } catch (error) {
    const message = (error as Error).message;
    if (/already verified/i.test(message)) console.log("  already verified");
    else console.error(`  not verified: ${message}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
