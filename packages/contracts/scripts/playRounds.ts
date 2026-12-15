import type { ContractTransactionResponse } from "ethers";
import { ethers, fhevm, network } from "hardhat";
import type { Appraisal, GiftRing, Granary, Lanternfall, LongWick, Tidegate, Wax } from "../typechain-types";
import { plan } from "./lanternPlan";

/*
 * One full round of every game, every transaction recorded as a Markdown table row. Played on
 * Sepolia by scripts/rounds.ts, and on the FHEVM mock by test/Rounds.ts (the dry run).
 */

export const ALL = ["Wax", "LongWick", "Tidegate", "Granary", "LanternVote", "Lanternfall", "Appraisal", "GiftRing"];

interface Revealing {
  getTable(id: bigint): Promise<{ pendingReveal: bigint; closed: boolean; phase: bigint; turn: bigint }>;
  revealHandles(revealId: bigint): Promise<string[]>;
  finalize(revealId: bigint, cleartexts: string, proof: string): Promise<ContractTransactionResponse>;
  tableCount(): Promise<bigint>;
}

const live = network.name !== "hardhat" && network.name !== "localhost";
const explorer = (hash: string) => (network.name === "sepolia" ? `[\`${hash.slice(0, 10)}…\`](https://sepolia.etherscan.io/tx/${hash})` : `\`${hash.slice(0, 10)}…\``);
/** Quiet on the mock (the dry run in the tests), chatty on Sepolia. */
const log = (...args: unknown[]) => live && console.log(...args);
const sections: string[] = [];
let rows: string[] = [];
let gas = 0n;
let txCount = 0;
/** Gas used by each game's round (title → gas, transactions), for docs/contracts-gas.md. */
export const gasByGame = new Map<string, { gas: bigint; txs: number }>();

async function send(label: string, sent: Promise<ContractTransactionResponse>) {
  const tx = await sent;
  const receipt = await tx.wait();
  if (!receipt || receipt.status !== 1) throw new Error(`${label} failed: ${tx.hash}`);
  rows.push(`| ${rows.length + 1} | ${label} | ${explorer(tx.hash)} |`);
  gas += receipt.gasUsed;
  txCount += 1;
  log(`  ${label.padEnd(28)} ${tx.hash}`);
  return receipt;
}

/** Public-decrypts the pending reveal (retrying while the coprocessor catches up) and finalizes it. */
async function finalize(c: Revealing, id: bigint, label: string): Promise<bigint[]> {
  const { pendingReveal } = await c.getTable(id);
  const handles = [...(await c.revealHandles(pendingReveal))];
  let result: Awaited<ReturnType<typeof fhevm.publicDecrypt>> | undefined;
  for (let attempt = 0; !result; attempt++) {
    try {
      result = await fhevm.publicDecrypt(handles);
    } catch (error) {
      if (!live || attempt >= 30) throw error;
      await new Promise((r) => setTimeout(r, 5_000));
    }
  }
  await send(`${label}: finalize`, c.finalize(pendingReveal, result.abiEncodedClearValues, result.decryptionProof));
  return handles.map((h) => {
    const v = (result!.clearValues as Record<string, bigint | boolean | string>)[h];
    return typeof v === "boolean" ? (v ? 1n : 0n) : BigInt(v as bigint | string);
  });
}

async function created(c: Revealing, label: string, sent: Promise<ContractTransactionResponse>) {
  await send(label, sent);
  return c.tableCount();
}

function section(title: string, address: string, outcome: string) {
  sections.push(`## ${title}\n\nContract \`${address}\`. ${outcome}\n\n| # | Step | Transaction |\n|---:|---|---|\n${rows.join("\n")}\n`);
  gasByGame.set(title, { gas, txs: txCount });
  gas = 0n;
  txCount = 0;
  rows = [];
}

/** A game that plays for coins: the player holds some and lets the game move them (the house purse is funded on the mock). */
async function coinsFor(addresses: Record<string, string>, game: string, user: string) {
  if (!addresses.Token) return;
  const token = await ethers.getContractAt("MockConfidentialToken", addresses.Token);
  if (!live) {
    await token.mintPlain(user, 50_000_000n);
    await token.mintPlain(addresses[game]!, 50_000_000n);
  }
  await send("setOperator (the game may move the player's coins)", token.setOperator(addresses[game]!, 281474976710655n));
}

/** Plays the picked games against `addresses` (contract name → address); returns one section each. */
export async function playRounds(addresses: Record<string, string>, pick: string[] = ALL): Promise<string[]> {
  sections.length = 0;
  gasByGame.clear();
  rows = [];
  gas = 0n;
  txCount = 0;
  const [player] = await ethers.getSigners();
  const user = player.address;

  if (pick.includes("Wax")) {
    const wax = (await ethers.getContractAt("Wax", addresses.Wax)) as unknown as Wax;
    log("Wax");
    await send("drip (5 Wax to the player)", wax.drip(user));
    section("Wax", addresses.Wax, "The owner drips 5 sealed Wax to the player.");
  }

  if (pick.includes("LongWick")) {
    const wick = (await ethers.getContractAt("LongWick", addresses.LongWick)) as unknown as LongWick;
    log("The Long Wick");
    await coinsFor(addresses, "LongWick", user);
    const id = await created(wick, "createTable (3 seats)", wick.createTable(3));
    let burst = 0n;
    while (burst === 0n) {
      const { turn } = await wick.getTable(id);
      await send(`spark (seat ${turn})`, wick.spark(id, turn));
      [burst] = await finalize(wick, id, "spark");
    }
    await send("revealLog", wick.revealLog(id));
    const [length, ...burns] = await finalize(wick, id, "revealLog");
    const { winner } = await wick.wickState(id);
    section("The Long Wick", addresses.LongWick, `Table ${id}: the wick (${length}) burst at seat ${winner} after ${burns.length} sparks.`);
  }

  if (pick.includes("Tidegate")) {
    const gate = (await ethers.getContractAt("Tidegate", addresses.Tidegate)) as unknown as Tidegate;
    log("The Tidegate");
    await coinsFor(addresses, "Tidegate", user);
    const id = await created(gate, "createTable (Grell inspects)", gate.createTable(false));
    for (let step = 0; step < 40; step++) {
      const t = await gate.getTable(id);
      if (t.closed) break;
      if (t.pendingReveal !== 0n) await finalize(gate, id, "reveal");
      else if (t.phase === 1n) {
        const enc = await fhevm.createEncryptedInput(addresses.Tidegate, user).addBool(true).encrypt();
        await send("pack (a piece, sealed)", gate.pack(id, enc.handles[0], enc.inputProof, 1, 4));
      } else if (t.phase === 2n) await send("inspectorMove (Grell)", gate.inspectorMove(id));
      else if (t.phase === 3n) await send("payToll", gate.payToll(id));
      else if (t.phase === 4n) await send("inspect", gate.inspect(id));
    }
    const state = await gate.runState(id);
    section("The Tidegate", addresses.Tidegate, `Table ${id}: ${state.result === 1n ? "won" : "lost"} at gate ${state.gate + 1n}.`);
  }

  if (pick.includes("Granary")) {
    const granary = (await ethers.getContractAt("Granary", addresses.Granary)) as unknown as Granary;
    log("Granary Nights");
    const id = await created(granary, "createGranary (talked to all)", granary.createGranary(7));
    for (let night = 0; night < 5; night++) {
      const enc = await fhevm.createEncryptedInput(addresses.Granary, user).add8(3).encrypt();
      await send(`take (night ${night + 1}, sealed)`, granary.take(id, enc.handles[0], enc.inputProof));
      await send("npcTakes", granary.npcTakes(id));
      await send("dawn", granary.dawn(id));
      const [survived] = await finalize(granary, id, "dawn");
      if (survived === 0n) break;
    }
    const { result } = await granary.nightsState(id);
    section("Granary Nights", addresses.Granary, `Table ${id}: ${["", "won", "won, hungry", "starved"][Number(result)]}.`);
  }

  if (pick.includes("LanternVote")) {
    const granary = (await ethers.getContractAt("Granary", addresses.Granary)) as unknown as Granary;
    log("The Lantern Vote");
    const id = await created(granary, "createVote (trust 12)", granary.createVote(12));
    const enc = await fhevm.createEncryptedInput(addresses.Granary, user).addBool(true).encrypt();
    await send("castBallot (sealed)", granary.castBallot(id, enc.handles[0], enc.inputProof));
    for (let seat = 1; seat < 8; seat++) await send(`npcBallot (seat ${seat})`, granary.npcBallot(id, seat));
    await send("tally", granary.tally(id));
    const [yes] = await finalize(granary, id, "tally");
    section("The Lantern Vote", addresses.Granary, `Table ${id}: ${yes} of 8 yes, ${yes >= 5n ? "passed" : "failed"}.`);
  }

  if (pick.includes("Lanternfall")) {
    const game = (await ethers.getContractAt("Lanternfall", addresses.Lanternfall)) as unknown as Lanternfall;
    log("Lanternfall");
    const id = await created(game, "createTable", game.createTable());
    for (let floor = 0; floor < 3; floor++) {
      for (const dir of plan(floor, "stairs")) {
        const enc = await fhevm.createEncryptedInput(addresses.Lanternfall, user).add8(dir).encrypt();
        await send(`move (floor ${floor + 1}, sealed)`, game.move(id, enc.handles[0], enc.inputProof));
        await finalize(game, id, "move");
      }
    }
    const { captures } = await game.runState(id);
    section("Lanternfall", addresses.Lanternfall, `Table ${id}: three floors crossed, caught ${captures} times.`);
  }

  if (pick.includes("Appraisal")) {
    const game = (await ethers.getContractAt("Appraisal", addresses.Appraisal)) as unknown as Appraisal;
    log("The Appraisal");
    const id = await created(game, "createTable", game.createTable());
    for (let round = 0; round < 3; round++) {
      await send(`silasMove (round ${round + 1})`, game.silasMove(id));
      const [move] = await finalize(game, id, "silasMove");
      await send(move === 1n ? "wrenMove (trade)" : "wrenMove (refuse)", game.wrenMove(id, move === 1n ? 1 : 0));
    }
    await send("unseal", game.unseal(id));
    const [wren, silas] = await finalize(game, id, "unseal");
    section("The Appraisal", addresses.Appraisal, `Table ${id}: her card ${wren}, Silas's ${silas}.`);
  }

  if (pick.includes("GiftRing")) {
    const ring = (await ethers.getContractAt("GiftRing", addresses.GiftRing)) as unknown as GiftRing;
    log("The Gift Ring");
    await coinsFor(addresses, "GiftRing", user);
    const id = await created(ring, "createTable (8 seats)", ring.createTable());
    for (let b = 0; b < 4; b++) await send(`form (batch ${b + 1})`, ring.form(id));
    const gift = await fhevm.createEncryptedInput(addresses.GiftRing, user).add8(3).encrypt();
    await send("gift (sealed)", ring.gift(id, gift.handles[0], gift.inputProof));
    await send("npcGifts", ring.npcGifts(id));
    await send("morning", ring.morning(id));
    const guess = await fhevm.createEncryptedInput(addresses.GiftRing, user).add8(1).encrypt();
    await send("guess (sealed)", ring.guess(id, guess.handles[0], guess.inputProof));
    await send("npcGuesses", ring.npcGuesses(id));
    await send("unsealRing", ring.unsealRing(id));
    const values = await finalize(ring, id, "unsealRing");
    section("The Gift Ring", addresses.GiftRing, `Table ${id}: the ring ${values.slice(0, 8).join(" → ")} → ${values[0]}.`);
  }

  return [...sections];
}
