// Owner's mandate tool: the ENS name is the source of truth.
//   npx tsx src/ens/mandate.ts show   TSLA
//   npx tsx src/ens/mandate.ts set    TSLA [small=400] [large=5000] [cooldown=600] [dev=150] [minw=600] [maxw=24000] [active=true]
//   npx tsx src/ens/mandate.ts revoke TSLA      clears curfew.operator (the relayer freezes redeploys within seconds)
//   npx tsx src/ens/mandate.ts restore TSLA     sets curfew.operator back to the agent key (grant: via CCIP only)
// Writes both curfew.policy (human-readable JSON) and curfew.mandate (abi-encoded; what the CCIP beacon reads).
import { encodeAbiParameters, decodeAbiParameters, encodeFunctionData, type Address, type Hex } from "viem";
import { namehash, normalize } from "viem/ens";
import { ABI, ENS, sepPublic, send } from "./common.js";
import { dns } from "./setupTicker.js";
import { key, env } from "../env.js";

export type Policy = { active: boolean; maxRedeploySmall: bigint; maxRedeployLarge: bigint; cooldownSec: number; maxDeviationBps: number; minWidthTicks: number; maxWidthTicks: number };
export const MANDATE_TYPES = [{ type: "bool" }, { type: "uint128" }, { type: "uint128" }, { type: "uint32" }, { type: "uint16" }, { type: "int24" }, { type: "int24" }] as const;
export const encodeMandate = (p: Policy) => encodeAbiParameters(MANDATE_TYPES, [p.active, p.maxRedeploySmall, p.maxRedeployLarge, p.cooldownSec, p.maxDeviationBps, p.minWidthTicks, p.maxWidthTicks]);
const policyJson = (p: Policy) => JSON.stringify({ active: p.active, maxRedeploySmall: p.maxRedeploySmall.toString(), maxRedeployLarge: p.maxRedeployLarge.toString(),
  cooldownSec: p.cooldownSec, maxDeviationBps: p.maxDeviationBps, minWidthTicks: p.minWidthTicks, maxWidthTicks: p.maxWidthTicks, quoteDecimals: 6 });

const resolverAbi = [
  { type: "function", name: "text", stateMutability: "view", inputs: [{ type: "bytes32" }, { type: "string" }], outputs: [{ type: "string" }] },
  { type: "function", name: "data", stateMutability: "view", inputs: [{ type: "bytes32" }, { type: "string" }], outputs: [{ type: "bytes" }] },
  { type: "function", name: "resolve", stateMutability: "view", inputs: [{ type: "bytes" }, { type: "bytes" }], outputs: [{ type: "bytes" }] },
] as const;

/** Read the mandate the way the beacon does: via the name's resolver (resolve(dnsName, data)). */
export async function readMandate(T: string) {
  const name = `${T.toLowerCase()}.${env("ENS_PARENT")}`, node = namehash(name);
  const resolver = (await sepPublic.readContract({ address: env("ENS_SUBREGISTRY") as Address, abi: ABI.userRegistry, functionName: "getResolver", args: [T.toLowerCase()] })) as Address;
  const call = async (fn: "text" | "data", k: string) => {
    const out = await sepPublic.readContract({ address: resolver, abi: resolverAbi, functionName: "resolve", args: [dns(name), encodeFunctionData({ abi: resolverAbi, functionName: fn, args: [node, k] })] });
    return decodeAbiParameters([{ type: fn === "text" ? "string" : "bytes" }], out)[0] as string;
  };
  const operator = await call("text", "curfew.operator");
  const raw = (await call("data", "curfew.mandate")) as Hex;
  let policy: Policy | null = null;
  if (raw && raw.length === 2 + 7 * 64) {
    const d = decodeAbiParameters(MANDATE_TYPES, raw);
    policy = { active: d[0], maxRedeploySmall: d[1], maxRedeployLarge: d[2], cooldownSec: d[3], maxDeviationBps: d[4], minWidthTicks: d[5], maxWidthTicks: d[6] };
  }
  return { name, node, resolver, operator, policy };
}

async function writePolicy(T: string, p: Policy) {
  const { name, resolver } = await readMandate(T);
  const calls = [
    encodeFunctionData({ abi: ABI.resolver, functionName: "setText", args: [dns(name), "curfew.policy", policyJson(p)] }),
    encodeFunctionData({ abi: ABI.resolver, functionName: "setData", args: [dns(name), "curfew.mandate", encodeMandate(p)] }),
  ];
  await send("OWNER_PK", { address: resolver, abi: ABI.resolver, functionName: "multicall", args: [calls] });
}

if (process.argv[1]?.includes("mandate")) {
  const [cmd, t, ...kv] = process.argv.slice(2);
  const T = (t ?? "TSLA").toUpperCase();
  const cur = await readMandate(T);
  if (cmd === "show") {
    console.log(cur.name, "resolver", cur.resolver, "\n operator:", cur.operator || "(none: REVOKED)", "\n mandate:", cur.policy);
  } else if (cmd === "set") {
    const base: Policy = cur.policy ?? { active: true, maxRedeploySmall: 400_000_000n, maxRedeployLarge: 5_000_000_000n, cooldownSec: 600, maxDeviationBps: 150, minWidthTicks: 600, maxWidthTicks: 24_000 };
    for (const a of kv) {
      const [k, v] = a.split("=");
      if (k === "small") base.maxRedeploySmall = BigInt(Math.round(Number(v) * 1e6));
      else if (k === "large") base.maxRedeployLarge = BigInt(Math.round(Number(v) * 1e6));
      else if (k === "cooldown") base.cooldownSec = Number(v);
      else if (k === "dev") base.maxDeviationBps = Number(v);
      else if (k === "minw") base.minWidthTicks = Number(v);
      else if (k === "maxw") base.maxWidthTicks = Number(v);
      else if (k === "active") base.active = v === "true";
    }
    await writePolicy(T, base);
    console.log("mandate written", base);
  } else if (cmd === "revoke" || cmd === "restore") {
    const v = cmd === "revoke" ? "" : key(`AGENT_SIGNER_PK_${T}`).address;
    await send("OWNER_PK", { address: cur.resolver, abi: ABI.resolver, functionName: "setText", args: [dns(cur.name), "curfew.operator", v] });
    console.log(cmd === "revoke" ? "operator cleared" : `operator = ${v}`);
  } else console.log("usage: show|set|revoke|restore TICKER");
}
