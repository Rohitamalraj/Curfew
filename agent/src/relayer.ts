// Fast-path relayer: watches each agent's ENS mandate on Sepolia and mirrors REVOKES and TIGHTENINGS to Robinhood
// Chain within seconds. It can only reduce authority (the registry enforces that), so the worst a compromised relayer
// can do is freeze redeploys. Grants and loosening only travel the trust-minimized CCIP path (beacon.sync).
//   npx tsx src/relayer.ts [--once]
import type { Address } from "viem";
import { readMandate, type Policy } from "../../scripts/src/ens/mandate.js";
import { rhPublic, rhWallet, key, env, explorerTx } from "../../scripts/src/env.js";
import { TICKERS } from "./config.js";
import { logAction } from "./log.js";
import { rhSerial } from "./queue.js";

const LOOP_SEC = Number(process.env.RELAYER_LOOP_SEC ?? 8);
const reg = env("MANDATE_REGISTRY") as Address;
const gateway = env("CCIP_RECEIVER") as Address; // stamps fast-path actions so stale in-flight CCIP grants are dropped
const w = rhWallet("RELAYER_PK");
const M = { type: "tuple", components: [
  { name: "active", type: "bool" }, { name: "expiry", type: "uint64" }, { name: "maxRedeploySmall", type: "uint128" }, { name: "maxRedeployLarge", type: "uint128" },
  { name: "cooldownSec", type: "uint32" }, { name: "maxDeviationBps", type: "uint16" }, { name: "minWidthTicks", type: "int24" }, { name: "maxWidthTicks", type: "int24" }, { name: "version", type: "uint64" }] } as const;
const abi = [
  { type: "function", name: "get", stateMutability: "view", inputs: [{ type: "bytes32" }], outputs: [M] },
  { type: "function", name: "relayerRevoke", stateMutability: "nonpayable", inputs: [{ type: "bytes32" }], outputs: [] },
  { type: "function", name: "relayerTighten", stateMutability: "nonpayable", inputs: [{ type: "bytes32" }, M], outputs: [] },
] as const;

type OnChain = Awaited<ReturnType<typeof getRh>>;
const getRh = (node: `0x${string}`) => rhPublic.readContract({ address: reg, abi, functionName: "get", args: [node] });
const min = <T extends number | bigint>(a: T, b: T) => (a < b ? a : b);
const max = <T extends number | bigint>(a: T, b: T) => (a > b ? a : b);

/** Pure decision: what (if anything) the fast path may do. Exported for the self-test. */
export function plan(operator: string, expectedOperator: string, p: Policy | null, cur: OnChain):
  { kind: "NONE" } | { kind: "REVOKE"; why: string } | { kind: "TIGHTEN"; m: OnChain; why: string } {
  if (!cur.active) return { kind: "NONE" };
  if (!operator) return { kind: "REVOKE", why: "curfew.operator cleared on ENS" };
  if (operator.toLowerCase() !== expectedOperator.toLowerCase()) return { kind: "REVOKE", why: `curfew.operator changed to ${operator}` };
  if (!p) return { kind: "REVOKE", why: "curfew.mandate missing or malformed" };
  if (!p.active) return { kind: "REVOKE", why: "curfew.mandate active=false" };
  const m = { ...cur,
    maxRedeploySmall: min(cur.maxRedeploySmall, p.maxRedeploySmall), maxRedeployLarge: min(cur.maxRedeployLarge, p.maxRedeployLarge),
    cooldownSec: max(cur.cooldownSec, p.cooldownSec), maxDeviationBps: min(cur.maxDeviationBps, p.maxDeviationBps),
    minWidthTicks: max(cur.minWidthTicks, p.minWidthTicks) };
  const changed = (["maxRedeploySmall", "maxRedeployLarge", "cooldownSec", "maxDeviationBps", "minWidthTicks"] as const).filter((k) => m[k] !== cur[k]);
  return changed.length ? { kind: "TIGHTEN", m, why: `tightened ${changed.join(", ")} on ENS` } : { kind: "NONE" };
}

async function tick(T: string) {
  const ens = await readMandate(T);
  const cur = await getRh(ens.node);
  const d = plan(ens.operator, key(`AGENT_SIGNER_PK_${T}`).address, ens.policy, cur);
  if (d.kind === "NONE") return;
  const t0 = Date.now();
  const hash = await rhSerial(async () => {
    const h = d.kind === "REVOKE"
      ? await w.writeContract({ address: gateway, abi, functionName: "relayerRevoke", args: [ens.node] })
      : await w.writeContract({ address: gateway, abi, functionName: "relayerTighten", args: [ens.node, d.m] });
    const r = await rhPublic.waitForTransactionReceipt({ hash: h });
    if (r.status !== "success") throw new Error(`reverted ${explorerTx(h)}`);
    return h;
  });
  const msg = `${d.why}: mirrored to Robinhood Chain in ${((Date.now() - t0) / 1000).toFixed(1)}s (fast path)`;
  logAction({ ticker: T, action: `RELAYER_${d.kind}`, status: "EXECUTED", source: "relayer", reason: msg, tx: hash, url: explorerTx(hash) });
  console.log(`  ${T} ${d.kind}: ${msg}  ${explorerTx(hash)}`);
}

export async function startRelayer(once = false) {
  console.log(`relayer ${key("RELAYER_PK").address}: ${TICKERS.join(", ")} every ${LOOP_SEC}s (revoke/tighten only)`);
  for (;;) {
    for (const T of TICKERS) await tick(T).catch((e) => console.error(`${T} relayer: ${(e as Error).message.slice(0, 160)}`));
    if (once) break;
    await new Promise((r) => setTimeout(r, LOOP_SEC * 1000));
  }
}
if (process.argv[1]?.endsWith("relayer.ts")) startRelayer(process.argv.includes("--once"));
