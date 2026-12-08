/*
 * Writes the ABIs the game needs into packages/shared/src/abis.ts, from Hardhat's artifacts:
 *   npx hardhat compile && node scripts/exportAbis.js
 * Each ABI is `as const`, so viem types every call. Wax keeps only what the game uses.
 */
const { readFileSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");

const GAMES = ["LongWick", "Tidegate", "Granary", "Lanternfall", "Appraisal", "GiftRing"];
const WAX_ONLY = new Set(["drip", "confidentialBalanceOf", "confidentialTotalSupply", "minted", "lastDrip", "decimals", "Dripped"]);

const artifact = (name) => JSON.parse(readFileSync(join(__dirname, "..", "artifacts", "contracts", `${name}.sol`, `${name}.json`), "utf8")).abi;
const camel = (name) => name[0].toLowerCase() + name.slice(1);

const parts = [
  "// Written by packages/contracts/scripts/exportAbis.js from the compiled contracts. Do not edit.",
  "",
];
for (const name of GAMES) {
  // The constant getters (PHASE_*, REVEAL_*…) and the ZamaEthereumConfig getter are mirrored in the game, not called.
  const abi = artifact(name).filter((item) => item.name !== "confidentialProtocolId" && !/^[A-Z0-9_]+$/.test(item.name ?? ""));
  parts.push(`export const ${camel(name)}Abi = ${JSON.stringify(abi)} as const;`, "");
}
const wax = artifact("Wax").filter((item) => WAX_ONLY.has(item.name) || item.type === "error");
parts.push(`export const waxAbi = ${JSON.stringify(wax)} as const;`, "");

const out = join(__dirname, "..", "..", "shared", "src", "abis.ts");
writeFileSync(out, parts.join("\n"));
console.log(`Wrote ${out}`);
