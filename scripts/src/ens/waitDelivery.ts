import { namehash } from "viem/ens";
import { rhPublic, env } from "../env.js";
const getAbi = [{ type: "function", name: "get", stateMutability: "view", inputs: [{ type: "bytes32" }], outputs: [{ type: "tuple", components: [
  { name: "active", type: "bool" }, { name: "expiry", type: "uint64" }, { name: "maxRedeploySmall", type: "uint128" }, { name: "maxRedeployLarge", type: "uint128" },
  { name: "cooldownSec", type: "uint32" }, { name: "maxDeviationBps", type: "uint16" }, { name: "minWidthTicks", type: "int24" }, { name: "maxWidthTicks", type: "int24" }, { name: "version", type: "uint64" }] }] }] as const;
const want = BigInt(process.argv[2]); const t0 = Date.now();
for (const T of ["tsla", "amd"]) for (;;) {
  const m = await rhPublic.readContract({ address: env("MANDATE_REGISTRY") as `0x${string}`, abi: getAbi, functionName: "get", args: [namehash(`${T}.curfew.eth`)] }).catch(() => null);
  if (m && m.version >= want) { console.log(T, "delivered after", ((Date.now() - t0) / 60000).toFixed(1), "min", m); break; }
  if (Date.now() - t0 > 55 * 60000) { console.log(T, "not delivered after 55 min", m?.version); break; }
  await new Promise((r) => setTimeout(r, 30_000));
}
