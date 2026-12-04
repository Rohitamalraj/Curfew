// Publish the agent's live status and report to its own ENS name (tsla.curfew.eth ...), signed by the agent key.
// EAC on the ticker's resolver lets this key write ONLY curfew.status and curfew.report.
import fs from "node:fs";
import path from "node:path";
import type { Address } from "viem";
import { ABI, send } from "../../scripts/src/ens/common.js";
import { dns } from "../../scripts/src/ens/setupTicker.js";
import { env } from "../../scripts/src/env.js";
import { CFG } from "./config.js";
import { DATA_DIR } from "./log.js";
import { sepSerial } from "./queue.js";

const last: Record<string, { status?: string; reportAt?: number }> = {};
const REPORT_EVERY_MS = 15 * 60_000;

export const ensName = (ticker: string) => `${ticker.toLowerCase()}.${env("ENS_PARENT")}`;

function report(ticker: string, positionValueUsd: number) {
  const f = path.join(DATA_DIR, "actions.jsonl");
  const rows = fs.existsSync(f) ? fs.readFileSync(f, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((r) => r.ticker === ticker) : [];
  const done = rows.filter((r) => ["EXECUTED", "HELD", "APPROVED"].includes(r.status));
  const lastR = [...done].reverse()[0];
  return JSON.stringify({
    positionValueUsd: Number(positionValueUsd.toFixed(2)), actions: done.length,
    deRisks: done.filter((r) => /WIDEN|PULL/.test(r.action)).length, redeploys: done.filter((r) => /REDEPLOY/.test(r.action)).length,
    rejected: rows.filter((r) => r.status === "REJECTED").length,
    lastAction: lastR ? { action: lastR.action, at: lastR.at, reason: String(lastR.reason ?? "").slice(0, 160) } : null,
    updated: new Date().toISOString(),
  });
}

/** Fire-and-forget; never blocks or breaks the risk loop. */
export function publish(ticker: string, status: string, positionValueUsd: number) {
  if (CFG.dryRun || process.env.ENS_PUBLISH === "0") return;
  const s = (last[ticker] ??= {});
  const resolver = process.env[`ENS_RESOLVER_${ticker}`] as Address | undefined;
  if (!resolver) return;
  const name = ensName(ticker);
  const writes: [string, string][] = [];
  if (s.status !== status) writes.push(["curfew.status", status]);
  if (!s.reportAt || Date.now() - s.reportAt > REPORT_EVERY_MS || writes.length) writes.push(["curfew.report", report(ticker, positionValueUsd)]);
  if (!writes.length) return;
  const prev = { ...s };
  s.status = status; s.reportAt = Date.now();
  (async () => {
    for (const [k, v] of writes)
      await sepSerial(() => send(`AGENT_SIGNER_PK_${ticker}`, { address: resolver, abi: ABI.resolver, functionName: "setText", args: [dns(name), k, v] }));
  })().catch((e) => { Object.assign(s, prev); console.error(`${ticker} ens publish: ${(e as Error).message.slice(0, 120)}`); });
}
