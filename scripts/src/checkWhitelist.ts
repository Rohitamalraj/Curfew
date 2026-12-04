import type { Address } from "viem";
import { Blox, VAULT_FNS, sel, type VaultFn } from "./blox.js";
import { env } from "./env.js";
for (const t of ["TSLA", "AMD"]) {
  const g = new Blox(env(`ACCOUNT_${t}`) as Address).gc("OWNER_PK");
  for (const f of Object.keys(VAULT_FNS) as VaultFn[]) console.log(t, f.padEnd(16), (await g.getFunctionWhitelistTargets(sel(f))).join(","));
}
