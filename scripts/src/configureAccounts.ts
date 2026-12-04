// Configure each ticker's Bloxchain account:
//   1. register CurfewVault function schemas, whitelist each selector -> that ticker's vault ONLY
//   2. roles: CURFEW_AGENT_SIGNER (agent key), CURFEW_OWNER_APPROVER (owner signer), BROADCASTER_ROLE
//   3. permission matrix (plan §11.3): instant de-risk + small redeploy; held redeployLarge; owner-only return
// Idempotent: re-running skips what already exists.
import type { Address, Hex } from "viem";
import { Blox, ROLE, VAULT_FNS, sel, GC, TxAction, explain, type VaultFn } from "./blox.js";
import { env, key } from "./env.js";

const T = TxAction;
const TICKERS = (process.argv.length > 2 ? process.argv.slice(2).map((s) => s.toUpperCase()) : ["TSLA", "AMD"]) as string[];
const INSTANT_FNS: VaultFn[] = ["widen", "pull", "emergencyPull", "redeploy"];
const RA = GC.REQUEST_AND_APPROVE_EXECUTION_SELECTOR as Hex;
const TL = GC.EXECUTE_WITH_TIMELOCK_SELECTOR as Hex;
const AP = GC.APPROVE_TIMELOCK_EXECUTION_META_SELECTOR as Hex;
const CA = GC.CANCEL_TIMELOCK_EXECUTION_META_SELECTOR as Hex;

for (const t of TICKERS) {
  const account = env(`ACCOUNT_${t}`) as Address;
  const vault = env(`VAULT_${t}`) as Address;
  const agent = key(`AGENT_SIGNER_PK_${t}`).address;
  const ownerSigner = key("OWNER_SIGNER_PK").address;
  const broadcaster = key("BROADCASTER_PK").address;
  const b = new Blox(account);
  const g = b.gc("OWNER_PK");
  console.log(`\n=== ${t}  account ${account}  vault ${vault}`);

  // ---------------------------------------------------------------- 1. schemas + whitelist
  const supported = new Set((await g.getSupportedFunctions()).map((s) => s.toLowerCase()));
  const fns = Object.keys(VAULT_FNS) as VaultFn[];
  const toRegister = fns.filter((f) => !supported.has(sel(f).toLowerCase()));
  if (toRegister.length) await b.guardBatch(toRegister.map(b.registerFn), `register ${toRegister.join(", ")}`);
  else console.log("  · schemas already registered");

  const toWhitelist: VaultFn[] = [];
  for (const f of fns) {
    const targets = await g.getFunctionWhitelistTargets(sel(f)).catch(() => [] as Address[]);
    if (!targets.some((a) => a.toLowerCase() === vault.toLowerCase())) toWhitelist.push(f);
  }
  if (toWhitelist.length) await b.guardBatch(toWhitelist.map((f) => b.whitelist(f, vault)), `whitelist -> vault: ${toWhitelist.join(", ")}`);
  else console.log("  · whitelist already set");

  // ---------------------------------------------------------------- 2. roles + wallets
  const roleExists = async (r: Hex) => g.getRole(r).then(() => true, () => false);
  const roleActions: { actionType: number; data: Hex }[] = [];
  if (!(await roleExists(ROLE.AGENT))) roleActions.push(b.createRole("CURFEW_AGENT_SIGNER", 1n), b.addWallet(ROLE.AGENT, agent));
  if (!(await roleExists(ROLE.OWNER_APPROVER)))
    roleActions.push(b.createRole("CURFEW_OWNER_APPROVER", 2n), b.addWallet(ROLE.OWNER_APPROVER, ownerSigner));
  if (!(await g.hasRole(ROLE.BROADCASTER, broadcaster).catch(() => false))) roleActions.push(b.addWallet(ROLE.BROADCASTER, broadcaster));
  if (roleActions.length) await b.roleBatch(roleActions, "create roles + wallets");
  else console.log("  · roles already exist");

  // ---------------------------------------------------------------- 3. permission matrix
  const grants: [string, Hex, Hex, number[]][] = [
    // Agent: sign instant de-risk/redeploy; may only REQUEST the held redeployLarge.
    ...INSTANT_FNS.map((f) => [`agent sign ${f}`, ROLE.AGENT, sel(f), [T.SIGN_META_REQUEST_AND_APPROVE]] as [string, Hex, Hex, number[]]),
    ["agent sign handler requestAndApprove", ROLE.AGENT, RA, [T.SIGN_META_REQUEST_AND_APPROVE]],
    ["agent request redeployLarge", ROLE.AGENT, sel("redeployLarge"), [T.EXECUTE_TIME_DELAY_REQUEST]],
    ["agent handler executeWithTimeLock", ROLE.AGENT, TL, [T.EXECUTE_TIME_DELAY_REQUEST]],
    // Owner approver: approve/cancel held redeploys; sign returnToAccount.
    ["owner approve redeployLarge", ROLE.OWNER_APPROVER, sel("redeployLarge"), [T.SIGN_META_APPROVE, T.SIGN_META_CANCEL]],
    ["owner handler approveMeta", ROLE.OWNER_APPROVER, AP, [T.SIGN_META_APPROVE]],
    ["owner handler cancelMeta", ROLE.OWNER_APPROVER, CA, [T.SIGN_META_CANCEL]],
    ["owner sign returnToAccount", ROLE.OWNER_APPROVER, sel("returnToAccount"), [T.SIGN_META_REQUEST_AND_APPROVE]],
    ["owner sign handler requestAndApprove", ROLE.OWNER_APPROVER, RA, [T.SIGN_META_REQUEST_AND_APPROVE]],
    // Broadcaster: submit only.
    ...[...INSTANT_FNS, "returnToAccount" as VaultFn].map(
      (f) => [`broadcaster exec ${f}`, ROLE.BROADCASTER, sel(f), [T.EXECUTE_META_REQUEST_AND_APPROVE]] as [string, Hex, Hex, number[]],
    ),
    ["broadcaster handler requestAndApprove", ROLE.BROADCASTER, RA, [T.EXECUTE_META_REQUEST_AND_APPROVE]],
    ["broadcaster exec approve/cancel redeployLarge", ROLE.BROADCASTER, sel("redeployLarge"), [T.EXECUTE_META_APPROVE, T.EXECUTE_META_CANCEL]],
    ["broadcaster handler approveMeta", ROLE.BROADCASTER, AP, [T.EXECUTE_META_APPROVE]],
    ["broadcaster handler cancelMeta", ROLE.BROADCASTER, CA, [T.EXECUTE_META_CANCEL]],
  ];

  // Try all at once; if the batch fails (e.g. a handler grant already exists), fall back one by one.
  try {
    await b.roleBatch(grants.map(([, r, s, a]) => b.grant(r, s, a)), `grant ${grants.length} permissions`);
  } catch (e) {
    console.log(`  batch failed (${explain(e).slice(0, 120)}); applying individually`);
    for (const [label, r, s, a] of grants) {
      try {
        await b.roleBatch([b.grant(r, s, a)], label);
      } catch (e2) {
        const m = explain(e2);
        console.log(`  · ${label}: ${/Exists/i.test(m) ? "already granted" : "FAILED " + m.slice(0, 160)}`);
      }
    }
  }
}
console.log("\ndone");
