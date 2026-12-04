// Prove: names resolve via the ENSv2 Universal Resolver, and EAC scoping holds on-chain.
//   npx tsx src/ens/verify.ts
import { type Address } from "viem";
import { normalize } from "viem/ens";
import { ENS, ABI, sepPublic, send } from "./common.js";
import { dns } from "./setupTicker.js";
import { key, env } from "../env.js";

const P = env("ENS_PARENT");
for (const T of ["TSLA", "AMD"]) {
  const name = `${T.toLowerCase()}.${P}`;
  const t = (k: string) => sepPublic.getEnsText({ name: normalize(name), key: k, universalResolverAddress: ENS.universalResolver });
  console.log(`${name}: operator=${await t("curfew.operator")} status=${await t("curfew.status")} vault=${await t("curfew.vault")}`);
  console.log(`   policy=${await t("curfew.policy")}`);
}

// EAC demo with the TSLA agent key
const tsla = `tsla.${P}`, amd = `amd.${P}`;
const agent = key("AGENT_SIGNER_PK_TSLA");
const tryWrite = async (resolver: Address, name: string, k: string) => {
  try {
    await sepPublic.simulateContract({ account: agent, address: resolver, abi: ABI.resolver, functionName: "setText", args: [dns(name), k, "x"] });
    return "ALLOWED";
  } catch (e: any) { return `REVERTS (${e.cause?.data?.errorName ?? e.shortMessage?.slice(0, 60)})`; }
};
console.log("\nTSLA agent key ->");
console.log("  set tsla curfew.status   :", await tryWrite(env("ENS_RESOLVER_TSLA") as Address, tsla, "curfew.status"));
console.log("  set tsla curfew.operator :", await tryWrite(env("ENS_RESOLVER_TSLA") as Address, tsla, "curfew.operator"));
console.log("  set tsla curfew.policy   :", await tryWrite(env("ENS_RESOLVER_TSLA") as Address, tsla, "curfew.policy"));
console.log("  set amd  curfew.status   :", await tryWrite(env("ENS_RESOLVER_AMD") as Address, amd, "curfew.status"));
console.log("real write:");
await send("AGENT_SIGNER_PK_TSLA", { address: env("ENS_RESOLVER_TSLA") as Address, abi: ABI.resolver, functionName: "setText", args: [dns(tsla), "curfew.status", "MONITORING (ENS identity live)"] });
