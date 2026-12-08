import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ethers, fhevm, network } from "hardhat";
import { ALL, playRounds } from "./playRounds";

/*
 * One scripted full round of every game on Sepolia (PRD Phase 11 exit), recorded in docs/tx-hashes.md:
 *   npx hardhat run scripts/rounds.ts --network sepolia
 * It plays against packages/shared/src/addresses.sepolia.json; each reveal is public-decrypted through
 * Zama's relayer, then finalized. GAMES=LongWick,Wax plays only some. The dry run on the mock is
 * test/Rounds.ts (npx hardhat test test/Rounds.ts).
 */

async function main() {
  if (network.name === "hardhat") throw new Error("Pass --network sepolia. On the mock, run: npx hardhat test test/Rounds.ts");
  await fhevm.initializeCLIApi();
  const [player] = await ethers.getSigners();
  const file = join(__dirname, "..", "..", "shared", "src", `addresses.${network.name}.json`);
  const addresses: Record<string, string> = JSON.parse(readFileSync(file, "utf8")).contracts;
  console.log(`Rounds on ${network.name} as ${player.address}`);
  const sections = await playRounds(addresses, (process.env.GAMES ?? ALL.join(",")).split(","));
  const doc = [
    "# Transactions on Sepolia",
    "",
    `One scripted full round per game (\`packages/contracts/scripts/rounds.ts\`), played ${new Date().toISOString().slice(0, 10)}`,
    `from \`${player.address}\`. Addresses: \`packages/shared/src/addresses.sepolia.json\`.`,
    "",
    ...sections,
  ].join("\n");
  writeFileSync(join(__dirname, "..", "..", "..", "docs", "tx-hashes.md"), doc);
  console.log("Wrote docs/tx-hashes.md");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
