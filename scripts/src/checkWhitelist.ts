import type { Address } from "viem";
import { Blox, VAULT_FNS, sel, type VaultFn } from "./blox.js";
import { env } from "./env.js";
for (const t of process.argv.length > 2 ? process.argv.slice(2).map((s) => s.toUpperCase()) : ["TSLA", "AMD"]) {
  const g = new Blox(env(`ACCOUNT_${t}`) as Address).gc("OWNER_PK");
  for (const f of Object.keys(VAULT_FNS) as VaultFn[]) console.log(t, f.padEnd(16), (await g.getFunctionWhitelistTargets(sel(f))).join(","));
}
