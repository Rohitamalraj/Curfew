// Wait until <ticker>.curfew.eth's mandate is active on Robinhood Chain.   npx tsx src/waitMandate.ts AMZN [maxMin=40]
import type { Address } from "viem";
import { namehash } from "viem/ens";
import { rhPublic, env } from "./env.js";

const T = (process.argv[2] ?? "AMZN").toUpperCase(), MAX = Number(process.argv[3] ?? 40);
const abi = [{ type: "function", name: "get", stateMutability: "view", inputs: [{ type: "bytes32" }], outputs: [{ type: "tuple", components: [
  { name: "active", type: "bool" }, { name: "expiry", type: "uint64" }, { name: "maxRedeploySmall", type: "uint128" }, { name: "maxRedeployLarge", type: "uint128" },
  { name: "cooldownSec", type: "uint32" }, { name: "maxDeviationBps", type: "uint16" }, { name: "minWidthTicks", type: "int24" }, { name: "maxWidthTicks", type: "int24" }, { name: "version", type: "uint64" }] }] }] as const;
const node = namehash(`${T.toLowerCase()}.${env("ENS_PARENT")}`), t0 = Date.now();
for (;;) {
  const m = await rhPublic.readContract({ address: env("MANDATE_REGISTRY") as Address, abi, functionName: "get", args: [node] }).catch(() => null);
  if (m?.active) {
    console.log(`${T} mandate ACTIVE on Robinhood Chain after ${((Date.now() - t0) / 60000).toFixed(1)} min: version ${m.version}, instant cap $${Number(m.maxRedeploySmall) / 1e6}, expiry ${new Date(Number(m.expiry) * 1000).toISOString()}`);
    break;
  }
  if (Date.now() - t0 > MAX * 60000) { console.log(`${T}: not delivered after ${MAX} min`); process.exit(1); }
  await new Promise((r) => setTimeout(r, 30_000));
}
