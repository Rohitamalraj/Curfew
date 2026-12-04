// Day-1/2 milestone, on-chain on Robinhood testnet, for one ticker (default TSLA):
//   ALLOWED  agent-signed redeploy (opens the Curfew LP) -> instant via requestAndApproveExecution
//   HELD     agent requests redeployLarge (executeWithTimeLock) -> pending; owner meta-approves -> executes
//   ALLOWED  agent-signed pull(50%) -> instant
//   REJECTED agent-signed "transfer stock to attacker" -> reverts on-chain (not whitelisted / no schema)
//   REJECTED agent-signed redeployLarge via requestAndApprove (skipping the hold) -> reverts on-chain
import { encodeAbiParameters, parseAbiParameters, keccak256, toBytes, toFunctionSelector, type Address, type Hex } from "viem";
import { txIdFromReceipt } from "@bloxchain/sdk";
import { Blox, sel, opType, VAULT_FNS, GC, TxAction, explain, type VaultFn } from "./blox.js";
import { env, key, rhPublic, rhWallet, explorerTx } from "./env.js";

const t = (process.argv[2] ?? "TSLA").toUpperCase();
const account = env(`ACCOUNT_${t}`) as Address;
const vault = env(`VAULT_${t}`) as Address;
const stock = env(`STOCK_${t}`) as Address;
const AGENT = `AGENT_SIGNER_PK_${t}`;
const b = new Blox(account);
const broadcaster = key("BROADCASTER_PK").address;
const log: string[] = [];
const record = (s: string) => (console.log(s), log.push(s));

const vaultAbi = [
  { type: "function", name: "postReferencePrice", inputs: [{ type: "uint160" }], outputs: [], stateMutability: "nonpayable" },
  { type: "function", name: "positionLiquidity", inputs: [], outputs: [{ type: "uint128" }], stateMutability: "view" },
  { type: "function", name: "positionValueQuote", inputs: [], outputs: [{ type: "uint256" }], stateMutability: "view" },
  { type: "function", name: "tickLower", inputs: [], outputs: [{ type: "int24" }], stateMutability: "view" },
  { type: "function", name: "tickUpper", inputs: [], outputs: [{ type: "int24" }], stateMutability: "view" },
  { type: "function", name: "poolId", inputs: [], outputs: [{ type: "bytes32" }], stateMutability: "view" },
] as const;
const stateViewAbi = [
  {
    type: "function", name: "getSlot0", inputs: [{ type: "bytes32" }], stateMutability: "view",
    outputs: [{ type: "uint160" }, { type: "int24" }, { type: "uint24" }, { type: "uint24" }],
  },
] as const;
const read = (fn: any, args: any[] = []) => rhPublic.readContract({ address: vault, abi: vaultAbi, functionName: fn, args } as any) as any;

const reason = (s: string) => keccak256(toBytes(s));

async function instant(fn: VaultFn, args: Hex, label: string) {
  const metaTx = await b.signNew(AGENT, GC.REQUEST_AND_APPROVE_EXECUTION_SELECTOR as Hex, TxAction.SIGN_META_REQUEST_AND_APPROVE, {
    target: vault, executionSelector: sel(fn), executionParams: args, operationType: opType(VAULT_FNS[fn].op), gasLimit: 3_000_000n,
  });
  const res = await b.gc("BROADCASTER_PK").requestAndApproveExecution(metaTx, { from: broadcaster, gas: 6_000_000n });
  await b.waitInner(res.hash, label);
  record(`ALLOWED  ${label}: ${explorerTx(res.hash)}`);
}

async function expectReject(label: string, send: () => Promise<{ hash: Hex }>) {
  try {
    const res = await send();
    const r = await rhPublic.waitForTransactionReceipt({ hash: res.hash });
    if (r.status === "reverted") record(`REJECTED ${label}: reverted on-chain ${explorerTx(res.hash)}`);
    else {
      // Tx mined but inner execution may have failed (EngineBlox marks FAILED); still check.
      try { await b.waitInner(res.hash, label); record(`!! NOT REJECTED ${label}: ${explorerTx(res.hash)}`); }
      catch (e) { record(`REJECTED ${label}: inner tx failed (${explain(e).slice(0, 80)}) ${explorerTx(res.hash)}`); }
    }
  } catch (e) {
    record(`REJECTED ${label}: refused before broadcast (${explain(e).slice(0, 100)})`);
  }
}

// ---------------------------------------------------------------- 0. reference price (separate reporter key)
const poolId = await read("poolId");
const [sqrtP, tick] = (await rhPublic.readContract({
  address: env("UNI_STATE_VIEW") as Address, abi: stateViewAbi, functionName: "getSlot0", args: [poolId],
})) as unknown as [bigint, number];
const h = await rhWallet("PRICE_REPORTER_PK").writeContract({ address: vault, abi: vaultAbi, functionName: "postReferencePrice", args: [sqrtP] } as any);
await rhPublic.waitForTransactionReceipt({ hash: h });
console.log(`reference posted (pool tick ${tick}): ${explorerTx(h)}`);
// NOTE: the agent will post the Hyperliquid price here; for the milestone the pool price is the reference.

const center = Math.floor(tick / 60) * 60;
const args = (lo: number, hi: number, liq: bigint, why: string) =>
  encodeAbiParameters(parseAbiParameters("int24, int24, uint128, bytes32"), [lo, hi, liq, reason(why)]);
const PASSIVE_LIQ = t === "TSLA" ? 1599625418779431n : 1736631218756170n;

// ---------------------------------------------------------------- 1. ALLOWED: small redeploy opens the Curfew LP
if ((await read("positionLiquidity")) === 0n) {
  await instant("redeploy", args(center - 600, center + 600, (PASSIVE_LIQ * 15n) / 100n, "open Curfew LP (small, instant)"), "redeploy (small, instant)");
}
console.log(`  position value now: $${Number(await read("positionValueQuote")) / 1e6}`);

// ---------------------------------------------------------------- 2. REJECTED: try to skip the hold
await expectReject("redeployLarge via requestAndApprove (skip the timelock)", async () => {
  const metaTx = await b.signNew(AGENT, GC.REQUEST_AND_APPROVE_EXECUTION_SELECTOR as Hex, TxAction.SIGN_META_REQUEST_AND_APPROVE, {
    target: vault, executionSelector: sel("redeployLarge"), executionParams: args(center - 600, center + 600, (PASSIVE_LIQ * 9n) / 10n, "skip hold"),
    operationType: opType(VAULT_FNS.redeployLarge.op), gasLimit: 3_000_000n,
  });
  return b.gc("BROADCASTER_PK").requestAndApproveExecution(metaTx, { from: broadcaster, gas: 3_000_000n, simulationMode: "skip" });
});

// ---------------------------------------------------------------- 3. HELD: agent requests, owner approves
const largeArgs = args(center - 600, center + 600, (PASSIVE_LIQ * 9n) / 10n, "scale to full size after event (held)");
const req = await b.gc(AGENT).executeWithTimeLock(
  vault, 0n, sel("redeployLarge"), largeArgs, 3_000_000n, opType(VAULT_FNS.redeployLarge.op),
  { from: key(AGENT).address, gas: 3_000_000n },
);
const reqReceipt = await req.wait();
const txId = txIdFromReceipt(reqReceipt, { address: account });
record(`HELD     redeployLarge requested by agent -> pending txId ${txId} (1-day timelock): ${explorerTx(req.hash)}`);
console.log(`  value while pending: $${Number(await read("positionValueQuote")) / 1e6}`);

const approveTx = await b.signExisting("OWNER_SIGNER_PK", txId!, GC.APPROVE_TIMELOCK_EXECUTION_META_SELECTOR as Hex, TxAction.SIGN_META_APPROVE);
const appr = await b.gc("BROADCASTER_PK").approveTimeLockExecutionWithMetaTx(approveTx, { from: broadcaster, gas: 6_000_000n });
await b.waitInner(appr.hash, "owner approve");
record(`ALLOWED  owner meta-approved held redeployLarge (txId ${txId}): ${explorerTx(appr.hash)}`);
console.log(`  value after approval: $${Number(await read("positionValueQuote")) / 1e6}`);

// ---------------------------------------------------------------- 4. ALLOWED: instant de-risk
await instant("pull", encodeAbiParameters(parseAbiParameters("uint16, bytes32"), [5000, reason("TSLA earnings in 30m: pull 50%")]), "pull 50% (instant de-risk)");
console.log(`  value after pull: $${Number(await read("positionValueQuote")) / 1e6}`);

// ---------------------------------------------------------------- 5. REJECTED: steal attempt
const attacker = "0x000000000000000000000000000000000000dEaD" as Address;
await expectReject(`transfer ${t} to attacker via the account`, async () => {
  const transferSel = toFunctionSelector("function transfer(address,uint256)") as Hex;
  const metaTx = await b.signNew(AGENT, GC.REQUEST_AND_APPROVE_EXECUTION_SELECTOR as Hex, TxAction.SIGN_META_REQUEST_AND_APPROVE, {
    target: stock, executionSelector: transferSel,
    executionParams: encodeAbiParameters(parseAbiParameters("address, uint256"), [attacker, 10n ** 18n]),
    operationType: opType("CURFEW_DERISK"), gasLimit: 500_000n,
  });
  return b.gc("BROADCASTER_PK").requestAndApproveExecution(metaTx, { from: broadcaster, gas: 3_000_000n, simulationMode: "skip" });
});

console.log("\n==== summary ====\n" + log.join("\n"));
