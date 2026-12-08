import { writeFileSync } from "node:fs";
import { join } from "node:path";
import type { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import type { ContractTransactionResponse } from "ethers";
import { fhevm } from "hardhat";

/*
 * Shared by every test: finalize the pending reveal the way the game will (public decryption
 * off-chain, then finalize on-chain), and measure each transaction's HCU against the limits.
 */

/** Sepolia's per-transaction limits (HCULimit.sol in @fhevm/host-contracts). */
export const HCU_LIMIT = 20_000_000;
export const HCU_DEPTH_LIMIT = 5_000_000;
/** PRD §9.4: every public function's worst case stays under 80% of both. */
export const BUDGET = 0.8;

interface Usage {
  global: number;
  depth: number;
}

const worst = new Map<string, Usage>();

/** Any contract with the SealedTable reveal surface. */
export interface Revealing {
  getTable(tableId: bigint): Promise<{ pendingReveal: bigint }>;
  revealHandles(revealId: bigint): Promise<string[]>;
  finalize(revealId: bigint, cleartexts: string, proof: string): Promise<ContractTransactionResponse>;
}

/** Sends a transaction, waits for it, and records its HCU under `label` (Contract.function). */
export async function measure(label: string, sent: Promise<ContractTransactionResponse>) {
  const tx = await sent;
  const receipt = await tx.wait();
  if (!receipt) throw new Error(`${label}: no receipt`);
  const { globalHCU, maxHCUDepth } = fhevm.computeTransactionHCU(receipt);
  const seen = worst.get(label);
  if (!seen || globalHCU > seen.global || maxHCUDepth > seen.depth) {
    worst.set(label, { global: Math.max(globalHCU, seen?.global ?? 0), depth: Math.max(maxHCUDepth, seen?.depth ?? 0) });
  }
  return receipt;
}

/** Public-decrypts the table's pending reveal and finalizes it. Returns the clear values. */
export async function finalizePending(contract: Revealing, tableId: bigint, label: string): Promise<bigint[]> {
  const { pendingReveal } = await contract.getTable(tableId);
  if (pendingReveal === 0n) throw new Error("No reveal pending");
  const handles = await contract.revealHandles(pendingReveal);
  const result = await fhevm.publicDecrypt([...handles]);
  await measure(label, contract.finalize(pendingReveal, result.abiEncodedClearValues, result.decryptionProof));
  return handles.map((h) => {
    const v = (result.clearValues as Record<string, bigint | boolean | string>)[h];
    return typeof v === "boolean" ? (v ? 1n : 0n) : BigInt(v as bigint | string);
  });
}

/** The pending reveal's raw decryption, without finalizing (for replay tests). */
export async function decryptPending(contract: Revealing, tableId: bigint) {
  const { pendingReveal } = await contract.getTable(tableId);
  const handles = await contract.revealHandles(pendingReveal);
  const result = await fhevm.publicDecrypt([...handles]);
  return { revealId: pendingReveal, cleartexts: result.abiEncodedClearValues, proof: result.decryptionProof };
}

/** One sealed uint8 input, from `user` to `contract`. */
export async function seal8(contract: string, user: HardhatEthersSigner, value: number) {
  const enc = await fhevm.createEncryptedInput(contract, user.address).add8(value).encrypt();
  return { handle: enc.handles[0], proof: enc.inputProof };
}

/** One sealed bool input, from `user` to `contract`. */
export async function sealBool(contract: string, user: HardhatEthersSigner, value: boolean) {
  const enc = await fhevm.createEncryptedInput(contract, user.address).addBool(value).encrypt();
  return { handle: enc.handles[0], proof: enc.inputProof };
}

export function hcuReport(): { label: string; global: number; depth: number }[] {
  return [...worst.entries()].map(([label, u]) => ({ label, ...u })).sort((a, b) => a.label.localeCompare(b.label));
}

const pct = (n: number, of: number) => `${((100 * n) / of).toFixed(1)}%`;

// After every test file has run: the HCU table, written to docs/contracts-hcu.md (PRD §9.4).
after(function () {
  const rows = hcuReport();
  // Only a full, uninstrumented run writes the table: a single file or coverage would clobber it.
  const all = ["LongWick", "Tidegate", "Granary", "Lanternfall", "Appraisal", "GiftRing", "Wax"];
  if (!fhevm.isMock || process.env.SOLIDITY_COVERAGE || !all.every((c) => rows.some((r) => r.label.startsWith(`${c}.`)))) return;
  const lines = [
    "# HCU per transaction (measured)",
    "",
    "Written by `packages/contracts` tests (`npx hardhat test`): the worst case seen for each public",
    `function on the FHEVM mock, against Sepolia's limits of ${HCU_LIMIT.toLocaleString("en")} HCU and`,
    `${HCU_DEPTH_LIMIT.toLocaleString("en")} depth per transaction. The budget is ${BUDGET * 100}% of each.`,
    "",
    "| Function | HCU | % of limit | Depth | % of limit |",
    "|---|---:|---:|---:|---:|",
    ...rows.map((r) => `| \`${r.label}\` | ${r.global.toLocaleString("en")} | ${pct(r.global, HCU_LIMIT)} | ${r.depth.toLocaleString("en")} | ${pct(r.depth, HCU_DEPTH_LIMIT)} |`),
    "",
  ];
  writeFileSync(join(__dirname, "..", "..", "..", "docs", "contracts-hcu.md"), lines.join("\n"));
});
