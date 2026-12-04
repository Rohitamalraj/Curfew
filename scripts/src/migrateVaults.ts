// Move funds from the previous vault (VAULT_<T>_PREV) to the current one (VAULT_<T>), entirely through each
// Bloxchain account and only with OWNER keys:
//   1. prev.returnToAccount(token, bal)          owner-approver signs, broadcaster submits (recipient hard-coded)
//   2. temporarily whitelist ERC20 transfer -> {stock, tUSDC}, owner-approver only
//   3. account.transfer(next, bal)                owner-approver signs
//   4. remove the transfer targets again and de-whitelist prev for every vault selector
// The agent key never holds any permission used here.
import { encodeAbiParameters, parseAbiParameters, toFunctionSelector, type Address, type Hex } from "viem";
import {
  GuardConfigActionType, encodeRemoveTargetFromWhitelist, encodeRegisterFunction, encodeAddTargetToWhitelist,
} from "@bloxchain/sdk";
import { Blox, ROLE, VAULT_FNS, sel, opType, GC, TxAction, GUARD_DEFS, explain, type VaultFn } from "./blox.js";
import { env, key, rhPublic } from "./env.js";

const RA = GC.REQUEST_AND_APPROVE_EXECUTION_SELECTOR as Hex;
const TRANSFER_SIG = "transfer(address,uint256)";
const TRANSFER = toFunctionSelector(`function ${TRANSFER_SIG}`) as Hex;
const erc20 = [{ type: "function", name: "balanceOf", inputs: [{ type: "address" }], outputs: [{ type: "uint256" }], stateMutability: "view" }] as const;
const bal = (token: Address, who: Address) => rhPublic.readContract({ address: token, abi: erc20, functionName: "balanceOf", args: [who] }) as Promise<bigint>;
const broadcaster = key("BROADCASTER_PK").address;

async function ownerCall(b: Blox, target: Address, selector: Hex, params: Hex, op: string, label: string) {
  const metaTx = await b.signNew("OWNER_SIGNER_PK", RA, TxAction.SIGN_META_REQUEST_AND_APPROVE, {
    target, executionSelector: selector, executionParams: params, operationType: opType(op), gasLimit: 1_000_000n,
  });
  const res = await b.gc("BROADCASTER_PK").requestAndApproveExecution(metaTx, { from: broadcaster, gas: 3_000_000n });
  await b.waitInner(res.hash, label);
}

for (const t of ["TSLA", "AMD"]) {
  const account = env(`ACCOUNT_${t}`) as Address;
  const prev = env(`VAULT_${t}_PREV`) as Address;
  const next = env(`VAULT_${t}`) as Address;
  const tokens = [env(`STOCK_${t}`), env("TUSDC")] as Address[];
  const b = new Blox(account);
  const g = b.gc("OWNER_PK");
  console.log(`\n=== ${t}: ${prev} -> ${next}`);

  // 1. prev -> account
  for (const tok of tokens) {
    const amt = await bal(tok, prev);
    if (amt === 0n) continue;
    await ownerCall(b, prev, sel("returnToAccount"), encodeAbiParameters(parseAbiParameters("address, uint256"), [tok, amt]),
      VAULT_FNS.returnToAccount.op, `prev.returnToAccount ${tok.slice(0, 8)} ${amt}`);
  }

  // 2. owner-only treasury transfer, whitelisted to the two tokens
  const supported = new Set((await g.getSupportedFunctions()).map((s) => s.toLowerCase()));
  const guard: { actionType: number; data: Hex }[] = [];
  if (!supported.has(TRANSFER)) guard.push({
    actionType: GuardConfigActionType.REGISTER_FUNCTION,
    data: encodeRegisterFunction(rhPublic as any, GUARD_DEFS, TRANSFER_SIG, "CURFEW_TREASURY", [TxAction.SIGN_META_REQUEST_AND_APPROVE, TxAction.EXECUTE_META_REQUEST_AND_APPROVE] as any),
  });
  for (const tok of tokens) guard.push({ actionType: GuardConfigActionType.ADD_TARGET_TO_WHITELIST, data: encodeAddTargetToWhitelist(rhPublic as any, GUARD_DEFS, TRANSFER, tok) });
  await b.guardBatch(guard, "temporarily whitelist transfer -> stock, tUSDC");
  for (const [label, role, action] of [
    ["owner sign transfer", ROLE.OWNER_APPROVER, TxAction.SIGN_META_REQUEST_AND_APPROVE],
    ["broadcaster exec transfer", ROLE.BROADCASTER, TxAction.EXECUTE_META_REQUEST_AND_APPROVE],
  ] as const) {
    try { await b.roleBatch([b.grant(role, TRANSFER, [action])], label); }
    catch (e) { console.log(`  · ${label}: ${/Exists/i.test(explain(e)) ? "already granted" : explain(e)}`); }
  }

  // 3. account -> next
  for (const tok of tokens) {
    const amt = await bal(tok, account);
    if (amt === 0n) continue;
    await ownerCall(b, tok, TRANSFER, encodeAbiParameters(parseAbiParameters("address, uint256"), [next, amt]),
      "CURFEW_TREASURY", `account.transfer ${tok.slice(0, 8)} -> next ${amt}`);
  }

  // 4. lock it back down
  const remove = [
    ...tokens.map((tok) => ({ actionType: GuardConfigActionType.REMOVE_TARGET_FROM_WHITELIST, data: encodeRemoveTargetFromWhitelist(rhPublic as any, GUARD_DEFS, TRANSFER, tok) })),
    ...(Object.keys(VAULT_FNS) as VaultFn[]).map((f) => ({ actionType: GuardConfigActionType.REMOVE_TARGET_FROM_WHITELIST, data: encodeRemoveTargetFromWhitelist(rhPublic as any, GUARD_DEFS, sel(f), prev) })),
  ];
  await b.guardBatch(remove, "remove transfer targets + de-whitelist prev vault");

  for (const tok of tokens) console.log(`  next ${tok.slice(0, 8)} balance: ${await bal(tok, next)}`);
}
