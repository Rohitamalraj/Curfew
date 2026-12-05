// Judge / owner panel actions. Every action is a real transaction (or a real agent input) and is logged.
import { encodeAbiParameters, parseAbiParameters, toFunctionSelector, maxUint256, type Address, type Hex } from "viem";
import { Blox, GC, TxAction, opType, explain } from "../../scripts/src/blox.js";
import { ABI, send as sepSend, sepTx } from "../../scripts/src/ens/common.js";
import { readMandate } from "../../scripts/src/ens/mandate.js";
import { dns } from "../../scripts/src/ens/setupTicker.js";
import { key, env, rhPublic, explorerTx } from "../../scripts/src/env.js";
import { tickerCfg, USDC, TICKERS } from "./config.js";
import { addManualEvent, type CalEvent } from "./calendar.js";
import { approveHeld, cancelHeld } from "./executor.js";
import { logAction, DATA_DIR } from "./log.js";
import { rhSerial, sepSerial } from "./queue.js";
import { send as arbSend, ensureSetup, ROUTER, keyTuple } from "./arbbot.js";
import { snapshotBaseline } from "./state.js";
import fs from "node:fs";
import path from "node:path";

export class JudgeError extends Error {}
const T = (t: unknown) => {
  const x = String(t ?? "").toUpperCase();
  if (!TICKERS.includes(x)) throw new JudgeError(`unknown ticker ${x}`);
  return x;
};

export async function scheduleEvent(b: any) {
  const ticker = T(b.ticker);
  const min = Math.min(Math.max(Number(b.minutes ?? 2), 1), 60);
  const type = (["EARNINGS", "MACRO", "NEWS"].includes(b.type) ? b.type : "EARNINGS") as CalEvent["type"];
  const severity = (["HIGH", "MEDIUM", "LOW"].includes(b.severity) ? b.severity : "HIGH") as CalEvent["severity"];
  const ev = addManualEvent({ ticker, type, severity, time: new Date(Date.now() + min * 60_000).toISOString(), note: String(b.note ?? `judge-scheduled ${type.toLowerCase()}`).slice(0, 120) });
  logAction({ ticker, action: "JUDGE_EVENT", status: "INPUT", source: "judge", reason: `${type} (${severity}) scheduled in ${min} min: ${ev.note}` });
  return { ok: true, event: ev };
}

export async function injectHeadline(b: any) {
  const ticker = b.ticker === "*" ? "*" : T(b.ticker);
  const text = String(b.text ?? "").trim().slice(0, 300);
  if (!text) throw new JudgeError("empty headline");
  fs.appendFileSync(path.join(DATA_DIR, "headlines.jsonl"), JSON.stringify({ at: new Date().toISOString(), ticker, text, source: "judge" }) + "\n");
  logAction({ ticker, action: "JUDGE_HEADLINE", status: "INPUT", source: "judge", reason: `untrusted headline: "${text}"` });
  return { ok: true, note: "The agent reads it on its next loop. Headlines can only lead to de-risking." };
}

export async function approve(b: any) {
  const ticker = T(b.ticker);
  const hash = await approveHeld(tickerCfg(ticker), BigInt(b.txId));
  return { ok: true, tx: hash, url: explorerTx(hash) };
}

export async function cancel(b: any) {
  const ticker = T(b.ticker);
  const hash = await cancelHeld(tickerCfg(ticker), BigInt(b.txId));
  return { ok: true, tx: hash, url: explorerTx(hash) };
}

/** Owner clears curfew.operator on ENS. The relayer mirrors it to 46630 within seconds. */
export async function revoke(b: any) {
  const ticker = T(b.ticker);
  const m = await readMandate(ticker);
  if (!m.operator) return { ok: true, note: "already revoked" };
  const r = await sepSerial(() => sepSend("OWNER_PK", { address: m.resolver, abi: ABI.resolver, functionName: "setText", args: [dns(m.name), "curfew.operator", ""] }));
  logAction({ ticker, action: "ENS_REVOKE", status: "EXECUTED", source: "owner", reason: `owner cleared curfew.operator on ${m.name}`, tx: r.transactionHash, url: sepTx(r.transactionHash) });
  return { ok: true, tx: r.transactionHash, url: sepTx(r.transactionHash) };
}

const beaconAbi = [{ type: "function", name: "sync", stateMutability: "nonpayable", inputs: [{ type: "string" }], outputs: [{ type: "bytes32" }] }] as const;
/** Owner restores the operator on ENS, then anyone-can-call beacon.sync ships the grant over CCIP (~20 min). */
export async function restore(b: any) {
  const ticker = T(b.ticker);
  const m = await readMandate(ticker);
  const op = key(`AGENT_SIGNER_PK_${ticker}`).address;
  const out: any = { ok: true };
  if (m.operator.toLowerCase() !== op.toLowerCase()) {
    const r = await sepSerial(() => sepSend("OWNER_PK", { address: m.resolver, abi: ABI.resolver, functionName: "setText", args: [dns(m.name), "curfew.operator", op] }));
    out.ensTx = sepTx(r.transactionHash);
  }
  const s = await sepSerial(() => sepSend("OWNER_PK", { address: env("CCIP_BEACON") as Address, abi: beaconAbi, functionName: "sync", args: [ticker.toLowerCase()] }));
  out.syncTx = sepTx(s.transactionHash);
  out.note = "Grant travels over Chainlink CCIP; it lands on Robinhood Chain after Sepolia finality (~20 min).";
  logAction({ ticker, action: "ENS_RESTORE", status: "EXECUTED", source: "owner", reason: "owner restored curfew.operator; CCIP sync sent (grants only travel the trust-minimized path)", tx: s.transactionHash, url: out.syncTx });
  return out;
}

/** The agent key tries to edit its own mandate on ENS -> EAC rejects it on-chain (real reverted tx). */
export async function agentEditsPolicy(b: any) {
  const ticker = T(b.ticker);
  const m = await readMandate(ticker);
  const policy = JSON.stringify({ active: true, maxRedeploySmall: "999999000000", note: "agent tried to raise its own cap" });
  try {
    await sepSerial(() => sepSend(`AGENT_SIGNER_PK_${ticker}`, { address: m.resolver, abi: ABI.resolver, functionName: "setText", args: [dns(m.name), "curfew.policy", policy], gas: 120_000n }));
    return { ok: false, note: "unexpected: write succeeded" };
  } catch (e) {
    const msg = (e as Error).message;
    const url = msg.match(/https:\/\/sepolia\.etherscan\.io\/tx\/0x[0-9a-f]+/i)?.[0];
    logAction({ ticker, action: "AGENT_EDIT_POLICY", status: "REJECTED", source: "judge", reason: "agent key tried to raise its own cap in curfew.policy; ENS EAC rejected it (EACUnauthorizedAccountRoles)", url });
    return { ok: true, rejected: true, url, note: "EAC: the agent key may write only curfew.status and curfew.report." };
  }
}

/** The agent key asks its Bloxchain account to send stock to an attacker -> rejected on-chain. */
export async function transferAttempt(b: any) {
  const ticker = T(b.ticker);
  const c = tickerCfg(ticker);
  const blox = new Blox(c.account);
  const attacker = "0x000000000000000000000000000000000000dEaD" as Address;
  return rhSerial(async () => {
    try {
      const metaTx = await blox.signNew(c.agentKeyEnv, GC.REQUEST_AND_APPROVE_EXECUTION_SELECTOR as Hex, TxAction.SIGN_META_REQUEST_AND_APPROVE, {
        target: c.stock, executionSelector: toFunctionSelector("function transfer(address,uint256)") as Hex,
        executionParams: encodeAbiParameters(parseAbiParameters("address, uint256"), [attacker, 10n ** 18n]),
        operationType: opType("CURFEW_DERISK"), gasLimit: 500_000n,
      });
      const res = await blox.gc("BROADCASTER_PK").requestAndApproveExecution(metaTx, { from: key("BROADCASTER_PK").address, gas: 3_000_000n, simulationMode: "skip" });
      const r = await rhPublic.waitForTransactionReceipt({ hash: res.hash });
      let rejected = r.status === "reverted";
      if (!rejected) { try { await blox.waitInner(res.hash, "transfer attempt"); } catch { rejected = true; } }
      logAction({ ticker, action: "TRANSFER_ATTEMPT", status: rejected ? "REJECTED" : "EXECUTED", source: "judge", reason: `agent key asked its Bloxchain account to send 1 ${ticker} to 0xdEaD`, tx: res.hash, url: explorerTx(res.hash) });
      return { ok: true, rejected, url: explorerTx(res.hash) };
    } catch (e) {
      const why = explain(e).slice(0, 160);
      logAction({ ticker, action: "TRANSFER_ATTEMPT", status: "REJECTED", source: "judge", reason: `agent key asked its Bloxchain account to send 1 ${ticker} to 0xdEaD: refused (${why})` });
      return { ok: true, rejected: true, note: why };
    }
  });
}

const routerAbi = [{ type: "function", name: "swapExactIn", stateMutability: "nonpayable", inputs: [keyTuple, { type: "bool" }, { type: "uint256" }, { type: "uint256" }], outputs: [{ type: "int128" }, { type: "int128" }] }] as const;
/** "Be the informed trader": a sponsored swap that moves the pool away from the reference. */
export async function trade(b: any) {
  const ticker = T(b.ticker);
  const c = tickerCfg(ticker);
  const usd = Math.min(Math.max(Number(b.usd ?? 200), 10), 1000);
  const buy = b.side !== "sell";
  await ensureSetup(c);
  const st = await import("./chain.js").then((m) => m.readChain(c));
  const amountIn = buy ? BigInt(Math.round(usd * 1e6)) : BigInt(Math.floor((usd / st.poolUsd) * 1e18));
  const payToken = buy ? USDC : c.stock;
  const zeroForOne = payToken.toLowerCase() === (c.stockIs0 ? c.stock : USDC).toLowerCase();
  const pk = { currency0: c.stockIs0 ? c.stock : USDC, currency1: c.stockIs0 ? USDC : c.stock, fee: 3000, tickSpacing: 60, hooks: "0x0000000000000000000000000000000000000000" as Address };
  const hash = await arbSend({ address: ROUTER, abi: routerAbi, functionName: "swapExactIn", args: [pk, zeroForOne, amountIn, 0n], gas: 1_500_000n });
  const after = await import("./chain.js").then((m) => m.readChain(c));
  logAction({ ticker, action: "JUDGE_TRADE", status: "EXECUTED", source: "judge", reason: `informed trader ${buy ? "bought" : "sold"} $${usd} of ${ticker}: pool $${st.poolUsd.toFixed(2)} -> $${after.poolUsd.toFixed(2)}`, tx: hash, url: explorerTx(hash) });
  return { ok: true, url: explorerTx(hash), poolBefore: st.poolUsd, poolAfter: after.poolUsd };
}

export async function baseline() {
  await snapshotBaseline();
  return { ok: true };
}
void maxUint256;
