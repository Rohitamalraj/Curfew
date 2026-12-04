// Live proof that the ENS name is the agent's license:
//   1. owner clears curfew.operator on tsla.curfew.eth (Sepolia)
//   2. relayer mirrors the revoke to Robinhood Chain (seconds)
//   3. the agent tries a risk-ADDING redeploy through its Bloxchain account -> fails on-chain (mandate inactive)
//   4. the agent can still REDUCE risk (pull) -> succeeds
//   npx tsx src/revokeDemo.ts [TSLA]
import { execSync } from "node:child_process";
import { tickerCfg } from "./config.js";
import { readChain } from "./chain.js";
import { execute } from "./executor.js";
import { DATA_DIR } from "./log.js";
import fs from "node:fs";
import path from "node:path";

const T = (process.argv[2] ?? "TSLA").toUpperCase();
const c = tickerCfg(T);
const run = (cmd: string, cwd: string) => execSync(cmd, { cwd, encoding: "utf8" }).split("\n").filter((l) => l && !l.includes("inject")).join("\n");
const lastLog = () => JSON.parse(fs.readFileSync(path.join(DATA_DIR, "actions.jsonl"), "utf8").trim().split("\n").pop()!);
const root = path.resolve(import.meta.dirname, "../..");

console.log(`\n[1] Owner revokes on ENS (${T.toLowerCase()}.curfew.eth: clear curfew.operator)`);
const t0 = Date.now();
console.log(run(`npx tsx src/ens/mandate.ts revoke ${T}`, path.join(root, "scripts")));
console.log(`\n[2] Relayer mirrors it to Robinhood Chain`);
console.log(run(`npx tsx src/relayer.ts --once`, path.join(root, "agent")));
const s = await readChain(c);
console.log(`    mandate active on 46630: ${s.mandateActive}   (ENS edit -> enforced: ${((Date.now() - t0) / 1000).toFixed(0)}s)`);

console.log(`\n[3] Agent tries to ADD risk (redeploy)`);
await execute(c, { kind: "REDEPLOY", lower: s.tickLower, upper: s.tickUpper, liquidity: 1_000_000n, valueUsd: 1 },
  "Revoke demo: attempting a redeploy after the owner revoked the ENS mandate (must fail).", "code");
const a = lastLog();
console.log(`    ${a.status}: ${a.error ?? a.url}`);

console.log(`\n[4] Agent REDUCES risk (pull 10%) - always allowed`);
await execute(c, { kind: "PULL", bps: 1000 }, "Revoke demo: de-risking is always allowed, even with the mandate revoked.", "code");
const b = lastLog();
console.log(`    ${b.status}: ${b.url ?? b.error}`);
