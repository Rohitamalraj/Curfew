// One-command onboarding of a new fleet member. Idempotent: re-run after any failure and it resumes.
//   npx tsx src/addTicker.ts AMZN [--stock=3] [--arb=1] [--no-wait]
//
//   0. checks    stock token in .env, owner holds enough, Hyperliquid has a 24/7 reference price
//   1. key       fresh agent signer key, written to .env (never printed)
//   2. account   Bloxchain BasicAccount via the official factory (deterministic index)
//   3. pool+vault forge script AddTicker.s.sol: v4 pool at the reference price, CurfewVault, vault funding,
//                passive control LP from the owner
//   4. configure Bloxchain schemas, whitelist (this vault only), roles, permission matrix
//   5. ENS       <t>.curfew.eth: own resolver, records, ENSIP-28 consent, agent may write status/report only
//   6. mandate   default limits written to ENS by the owner
//   7. arb bot   a little stock so it can keep the new pool honest
//   8. CCIP      permissionless beacon sync ships the mandate to Robinhood Chain (~20 min)
//   9. fleet     AGENT_TICKERS updated
import { spawnSync } from "node:child_process";
import { config } from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseEther, parseUnits, formatEther, zeroHash, type Address, type Hex } from "viem";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import official from "@bloxchain/contracts/official-deployed-addresses.json" with { type: "json" };
import { BasicFactory, resolveOfficialNetwork, getOfficialBasicMint, basicFactorySendGasLimit } from "@bloxchain/sdk";
import { env, key, setEnv, rhPublic, rhWallet, robinhoodTestnet, explorerTx } from "./env.js";

// Fixed order = deterministic account index and resolver salt (TSLA and AMD already took 0 and 1).
const ORDER = ["TSLA", "AMD", "AMZN", "PLTR", "NFLX"];
const T = (process.argv[2] ?? "").toUpperCase();
const arg = (k: string, d: number) => Number(process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1] ?? d);
const STOCK = arg("stock", 3), ARB = arg("arb", 1);
const WAIT = !process.argv.includes("--no-wait");
const here = path.dirname(fileURLToPath(import.meta.url));
const scriptsDir = path.resolve(here, ".."), contractsDir = path.resolve(here, "../../contracts");

const erc20 = [
  { type: "function", name: "balanceOf", stateMutability: "view", inputs: [{ type: "address" }], outputs: [{ type: "uint256" }] },
  { type: "function", name: "transfer", stateMutability: "nonpayable", inputs: [{ type: "address" }, { type: "uint256" }], outputs: [{ type: "bool" }] },
] as const;

const step = (n: number, s: string) => console.log(`\n[${n}] ${s}`);
const run = (cmd: string, args: string[], cwd: string, extraEnv: Record<string, string> = {}) => {
  const r = spawnSync(cmd, args, { cwd, env: { ...process.env, ...extraEnv }, encoding: "utf8", shell: process.platform === "win32" });
  const out = (r.stdout ?? "") + (r.stderr ?? "");
  if (r.status !== 0) { console.log(out.slice(-3000)); throw new Error(`${cmd} ${args[0]} failed`); }
  return out;
};
const tsx = (file: string, ...args: string[]) => {
  const out = run("npx", ["tsx", file, ...args], scriptsDir);
  console.log(out.trim().split("\n").map((l) => "    " + l).join("\n"));
  config({ path: path.resolve(scriptsDir, "../.env"), override: true, quiet: true }); // pick up what the child wrote
};

if (!ORDER.includes(T)) throw new Error(`usage: npx tsx src/addTicker.ts <${ORDER.slice(2).join("|")}>`);
const idx = ORDER.indexOf(T);
const owner = key("OWNER_PK").address;
const stock = env(`STOCK_${T}`) as Address;
console.log(`Onboarding ${T} (index ${idx}) as ${T.toLowerCase()}.${env("ENS_PARENT")}`);

// ---------------------------------------------------------------- 0. checks
step(0, "pre-checks");
const mids = await fetch(process.env.HYPERLIQUID_API ?? "https://api.hyperliquid.xyz/info", {
  method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ type: "allMids", dex: "xyz" }),
}).then((r) => r.json()) as Record<string, string>;
const ref = Number(mids[`xyz:${T}`]);
if (!(ref > 0)) throw new Error(`no Hyperliquid reference price for xyz:${T}; the agent could not judge this pool`);
const need = parseEther(String(STOCK * 2 + ARB));
const have = (await rhPublic.readContract({ address: stock, abi: erc20, functionName: "balanceOf", args: [owner] })) as bigint;
const vaultDone = !!process.env[`VAULT_${T}`];
if (!vaultDone && have < need) throw new Error(`owner holds ${formatEther(have)} ${T}, needs ${formatEther(need)} (--stock=${STOCK} x2 + --arb=${ARB})`);
console.log(`    reference $${ref}   owner holds ${formatEther(have)} ${T}`);

// ---------------------------------------------------------------- 1. agent key
step(1, "agent signer key");
if (!process.env[`AGENT_SIGNER_PK_${T}`]) setEnv(`AGENT_SIGNER_PK_${T}`, generatePrivateKey());
const agent = privateKeyToAccount(env(`AGENT_SIGNER_PK_${T}`) as Hex).address;
console.log(`    agent ${agent}  (key saved to .env, not shown)`);

// ---------------------------------------------------------------- 2. Bloxchain account
step(2, "Bloxchain account");
{
  const network = resolveOfficialNetwork(official as any, robinhoodTestnet.id);
  const { factory: fa } = getOfficialBasicMint(network);
  const factory = new BasicFactory(rhPublic as any, rhWallet("OWNER_PK") as any, fa, robinhoodTestnet, basicFactorySendGasLimit(network));
  const index = BigInt(idx);
  const predicted = await factory.predictClone({ deployer: owner, initialOwner: owner, index, salt: zeroHash } as any) as Address;
  const code = await rhPublic.getCode({ address: predicted });
  if (!code || code === "0x") {
    const res: any = await factory.cloneBloxDeterministic({
      initialOwner: owner, broadcaster: key("BROADCASTER_PK").address, recovery: key("OWNER_SIGNER_PK").address,
      timeLockPeriodSec: 86_400n, index, salt: zeroHash,
    } as any, { from: owner } as any);
    const hash = res?.hash ?? res;
    await rhPublic.waitForTransactionReceipt({ hash });
    console.log(`    created ${explorerTx(hash)}`);
  } else console.log("    already exists");
  setEnv(`ACCOUNT_${T}`, predicted);
  console.log(`    ACCOUNT_${T}=${predicted}`);
}

// ---------------------------------------------------------------- 3. pool, vault, funding, passive LP
step(3, "Uniswap v4 pool + CurfewVault + passive LP");
if (!vaultDone) {
  const out = run("forge", ["script", "script/AddTicker.s.sol:AddTicker", "--rpc-url", "robinhood_testnet", "--broadcast", "--slow"], contractsDir, {
    ADD_LABEL: T.toLowerCase(), ADD_STOCK: stock, ADD_ACCOUNT: env(`ACCOUNT_${T}`),
    ADD_PRICE_E6: String(Math.round(ref * 1e6)),
    ADD_VAULT_STOCK: parseEther(String(STOCK)).toString(), ADD_PASSIVE_STOCK: parseEther(String(STOCK)).toString(),
  });
  const vault = out.match(/VAULT=(0x[0-9a-fA-F]{40})/)?.[1];
  const passive = out.match(/PASSIVE_TOKEN=(\d+)/)?.[1];
  if (!vault || !passive || !/ONCHAIN EXECUTION COMPLETE/i.test(out)) { console.log(out.slice(-3000)); throw new Error("forge script did not complete"); }
  if (/POOL_INIT=1/.test(out)) console.log(`    pool initialised at $${ref}`);
  setEnv(`VAULT_${T}`, vault);
  setEnv(`PASSIVE_TOKEN_${T}`, passive);
} else console.log("    vault already deployed");
console.log(`    VAULT_${T}=${env(`VAULT_${T}`)}   PASSIVE_TOKEN_${T}=${env(`PASSIVE_TOKEN_${T}`)}`);

// ---------------------------------------------------------------- 4. Bloxchain permissions
step(4, "Bloxchain schemas, whitelist, roles, permissions");
tsx("src/configureAccounts.ts", T);

// ---------------------------------------------------------------- 5-6. ENS license + mandate
step(5, `ENS name ${T.toLowerCase()}.${env("ENS_PARENT")}`);
tsx("src/ens/setupTicker.ts", T);
step(6, "mandate on ENS (default limits)");
tsx("src/ens/mandate.ts", "set", T);

// ---------------------------------------------------------------- 7. arb bot inventory
step(7, "arb bot inventory + agent gas");
{
  const bot = key("ARBBOT_PK").address;
  const bal = (await rhPublic.readContract({ address: stock, abi: erc20, functionName: "balanceOf", args: [bot] })) as bigint;
  const want = parseUnits(String(ARB), 18);
  if (ARB > 0 && bal < want / 2n) {
    const h = await rhWallet("OWNER_PK").writeContract({ address: stock, abi: erc20, functionName: "transfer", args: [bot, want] });
    await rhPublic.waitForTransactionReceipt({ hash: h });
    console.log(`    sent ${ARB} ${T} to the arb bot`);
  } else console.log(`    arb bot holds ${formatEther(bal)} ${T}`);
  // The agent key files held redeployLarge requests itself, so it pays its own Robinhood gas.
  if ((await rhPublic.getBalance({ address: agent })) < parseEther("0.00025")) {
    const h = await rhWallet("OWNER_PK").sendTransaction({ to: agent, value: parseEther("0.0005") });
    await rhPublic.waitForTransactionReceipt({ hash: h });
    console.log("    sent 0.0005 ETH to the agent key for held-request gas");
  }
}

// ---------------------------------------------------------------- 8. CCIP grant
step(8, `CCIP sync${WAIT ? " (waiting for delivery, ~20 min)" : ""}`);
tsx("src/ens/sync.ts", T, ...(WAIT ? ["--wait"] : []));

// ---------------------------------------------------------------- 9. fleet list
step(9, "fleet");
const fleet = (process.env.AGENT_TICKERS ?? "TSLA,AMD").split(",").map((s) => s.trim().toUpperCase()).filter(Boolean);
if (!fleet.includes(T)) fleet.push(T);
setEnv("AGENT_TICKERS", fleet.join(","));

console.log(`\nDone. ${T} is onboarded. Add these to Render (Environment), then redeploy:
  AGENT_TICKERS=${fleet.join(",")}
  ACCOUNT_${T}=${env(`ACCOUNT_${T}`)}
  VAULT_${T}=${env(`VAULT_${T}`)}
  PASSIVE_TOKEN_${T}=${env(`PASSIVE_TOKEN_${T}`)}
  ENS_RESOLVER_${T}=${env(`ENS_RESOLVER_${T}`)}
  STOCK_${T}=${stock}
  AGENT_SIGNER_PK_${T}=<copy from your local .env>`);
