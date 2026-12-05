// Executes validated plans through the ticker's Bloxchain account.
//   instant: agent signs meta-tx (requestAndApproveExecution), broadcaster submits
//   held:    agent calls executeWithTimeLock(redeployLarge); owner approves later (dashboard / judge panel)
// Calls are awaited one at a time, so each agent key's meta-tx nonces stay in order.
import { encodeAbiParameters, keccak256, parseAbiParameters, toBytes, type Hex } from "viem";
import { txIdFromReceipt } from "@bloxchain/sdk";
import { Blox, sel, opType, VAULT_FNS, GC, TxAction, explain, type VaultFn } from "../../scripts/src/blox.js";
import { key, rhPublic, rhWallet, explorerTx } from "../../scripts/src/env.js";
import { vaultAbi, usdToSqrtPriceX96 } from "./chain.js";
import { CFG, type TickerCfg } from "./config.js";
import type { Plan } from "./policy.js";
import { logAction } from "./log.js";
import { rhSerial } from "./queue.js";

const broadcaster = () => key("BROADCASTER_PK").address;
const enc = (types: string, vals: unknown[]) => encodeAbiParameters(parseAbiParameters(types), vals as any);

function callFor(p: Plan, reasonHash: Hex): { fn: VaultFn; args: Hex } {
  switch (p.kind) {
    case "WIDEN": return { fn: "widen", args: enc("int24, int24, bytes32", [p.lower, p.upper, reasonHash]) };
    case "PULL": return { fn: "pull", args: enc("uint16, bytes32", [p.bps, reasonHash]) };
    case "EMERGENCY_PULL": return { fn: "emergencyPull", args: enc("bytes32", [reasonHash]) };
    case "REDEPLOY": return { fn: "redeploy", args: enc("int24, int24, uint128, bytes32", [p.lower, p.upper, p.liquidity, reasonHash]) };
    case "REDEPLOY_LARGE": return { fn: "redeployLarge", args: enc("int24, int24, uint128, bytes32", [p.lower, p.upper, p.liquidity, reasonHash]) };
  }
}

/** Fresh reference price for the vault's redeploy deviation check, posted by the separate reporter key. */
export const postReference = (c: TickerCfg, usd: number) => rhSerial(() => postReferenceRaw(c, usd));
async function postReferenceRaw(c: TickerCfg, usd: number) {
  if (CFG.dryRun) return;
  const hash = await rhWallet("PRICE_REPORTER_PK").writeContract({
    address: c.vault, abi: vaultAbi, functionName: "postReferencePrice", args: [usdToSqrtPriceX96(usd, c.stockIs0)],
  } as any);
  await rhPublic.waitForTransactionReceipt({ hash });
}

export const execute = (c: TickerCfg, p: Plan, reason: string, source: "code" | "llm") => rhSerial(() => executeRaw(c, p, reason, source));
async function executeRaw(c: TickerCfg, p: Plan, reason: string, source: "code" | "llm"): Promise<boolean> {
  const reasonHash = keccak256(toBytes(reason));
  const { fn, args } = callFor(p, reasonHash);
  const base = { ticker: c.ticker, action: p.kind, reason, reasonHash, source, plan: jsonable(p) };
  if (CFG.dryRun) {
    logAction({ ...base, status: "DRY_RUN" });
    return true;
  }
  const b = new Blox(c.account);
  try {
    if (fn === "redeployLarge") {
      const res = await b.gc(c.agentKeyEnv).executeWithTimeLock(
        c.vault, 0n, sel(fn), args, 3_000_000n, opType(VAULT_FNS[fn].op), { from: key(c.agentKeyEnv).address, gas: 3_000_000n },
      );
      const receipt = await res.wait();
      const txId = txIdFromReceipt(receipt, { address: c.account });
      logAction({ ...base, status: "HELD", txId: txId?.toString(), tx: res.hash, url: explorerTx(res.hash) });
      return true;
    }
    const metaTx = await b.signNew(c.agentKeyEnv, GC.REQUEST_AND_APPROVE_EXECUTION_SELECTOR as Hex, TxAction.SIGN_META_REQUEST_AND_APPROVE, {
      target: c.vault, executionSelector: sel(fn), executionParams: args, operationType: opType(VAULT_FNS[fn].op), gasLimit: 3_000_000n,
    });
    const res = await b.gc("BROADCASTER_PK").requestAndApproveExecution(metaTx, { from: broadcaster(), gas: 6_000_000n });
    await b.waitInner(res.hash, `${c.ticker} ${p.kind}`);
    logAction({ ...base, status: "EXECUTED", tx: res.hash, url: explorerTx(res.hash) });
    return true;
  } catch (e) {
    logAction({ ...base, status: "FAILED", error: explain(e).slice(0, 300) });
    return false;
  }
}

/** Owner approval of a held request (used by the owner panel / judge "approve held redeploy"). */
export const approveHeld = (c: TickerCfg, txId: bigint) => rhSerial(() => approveHeldRaw(c, txId));
async function approveHeldRaw(c: TickerCfg, txId: bigint) {
  // The held redeployLarge executes now, and the vault only adds risk against a reference < 5 min old
  // (StaleReference otherwise). Post the live 24/7 reference first; the vault's deviation check still applies.
  const { referencePrices } = await import("./prices.js");
  await postReferenceRaw(c, (await referencePrices())[c.ticker]);
  const b = new Blox(c.account);
  const metaTx = await b.signExisting("OWNER_SIGNER_PK", txId, GC.APPROVE_TIMELOCK_EXECUTION_META_SELECTOR as Hex, TxAction.SIGN_META_APPROVE);
  const res = await b.gc("BROADCASTER_PK").approveTimeLockExecutionWithMetaTx(metaTx, { from: broadcaster(), gas: 6_000_000n });
  try {
    await b.waitInner(res.hash, `${c.ticker} approve held ${txId}`);
  } catch (e) {
    // Bloxchain records the held tx as FAILED (consumed): it leaves the pending list; the agent files a new one later.
    logAction({ ticker: c.ticker, action: "APPROVE_HELD", status: "FAILED", txId: txId.toString(), source: "owner", tx: res.hash, url: explorerTx(res.hash),
      reason: "owner approved, but the vault refused to add risk", error: explain(e).slice(0, 300) });
    throw e;
  }
  logAction({ ticker: c.ticker, action: "APPROVE_HELD", status: "EXECUTED", txId: txId.toString(), source: "owner", tx: res.hash, url: explorerTx(res.hash), reason: "owner approved held redeploy" });
  return res.hash;
}

/** Owner veto of a held request: Bloxchain cancels the time-locked tx; nothing executes. */
export const cancelHeld = (c: TickerCfg, txId: bigint) => rhSerial(() => cancelHeldRaw(c, txId));
async function cancelHeldRaw(c: TickerCfg, txId: bigint) {
  const b = new Blox(c.account);
  const metaTx = await b.signExisting("OWNER_SIGNER_PK", txId, GC.CANCEL_TIMELOCK_EXECUTION_META_SELECTOR as Hex, TxAction.SIGN_META_CANCEL);
  const res = await b.gc("BROADCASTER_PK").cancelTimeLockExecutionWithMetaTx(metaTx, { from: broadcaster(), gas: 6_000_000n });
  await b.waitInner(res.hash, `${c.ticker} cancel held ${txId}`);
  logAction({ ticker: c.ticker, action: "CANCEL_HELD", status: "CANCELLED", txId: txId.toString(), source: "owner", tx: res.hash, url: explorerTx(res.hash), reason: "owner vetoed held redeploy" });
  return res.hash;
}

const jsonable = (p: Plan) => JSON.parse(JSON.stringify(p, (_, v) => (typeof v === "bigint" ? v.toString() : v)));
