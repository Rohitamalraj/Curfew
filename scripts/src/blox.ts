// Thin helpers over @bloxchain/sdk for Curfew's governed accounts.
import {
  GuardController,
  RuntimeRBAC,
  MetaTransactionSigner,
  TxAction,
  GuardConfigActionType,
  RoleConfigActionType,
  GUARD_CONTROLLER_FUNCTION_SELECTORS as GC,
  GUARD_CONTROLLER_OPERATION_TYPES,
  RUNTIME_RBAC_FUNCTION_SELECTORS as RB,
  RUNTIME_RBAC_OPERATION_TYPES,
  guardConfigBatchExecutionParams,
  roleConfigBatchExecutionParams,
  encodeRegisterFunction,
  encodeAddTargetToWhitelist,
  encodeCreateRole,
  encodeAddWallet,
  encodeAddFunctionToRole,
  waitForTransactionAndAssertInner,
  explainError,
  type MetaTransaction,
} from "@bloxchain/sdk";
import { keccak256, toBytes, toFunctionSelector, type Address, type Hex } from "viem";
import { rhPublic, rhWallet, key, env, robinhoodTestnet, explorerTx } from "./env.js";

export { TxAction, GC };

export const GUARD_DEFS = "0xc3978841885f8c6f7b408b7264c63842d66d0b2c" as Address;
export const RBAC_DEFS = "0xebf95ea80e5a5576f49b1458babbe5694e01c895" as Address;

export const roleHash = (name: string) => keccak256(toBytes(name)) as Hex;
export const ROLE = {
  AGENT: roleHash("CURFEW_AGENT_SIGNER"),
  OWNER_APPROVER: roleHash("CURFEW_OWNER_APPROVER"),
  BROADCASTER: roleHash("BROADCASTER_ROLE"),
};

/** CurfewVault functions governed by the account, with the Bloxchain actions each schema supports. */
const INSTANT = [TxAction.SIGN_META_REQUEST_AND_APPROVE, TxAction.EXECUTE_META_REQUEST_AND_APPROVE];
const HELD = [
  TxAction.EXECUTE_TIME_DELAY_REQUEST,
  TxAction.EXECUTE_TIME_DELAY_APPROVE,
  TxAction.EXECUTE_TIME_DELAY_CANCEL,
  TxAction.SIGN_META_APPROVE,
  TxAction.SIGN_META_CANCEL,
  TxAction.EXECUTE_META_APPROVE,
  TxAction.EXECUTE_META_CANCEL,
];
export const VAULT_FNS = {
  widen: { sig: "widen(int24,int24,bytes32)", op: "CURFEW_DERISK", actions: INSTANT },
  pull: { sig: "pull(uint16,bytes32)", op: "CURFEW_DERISK", actions: INSTANT },
  emergencyPull: { sig: "emergencyPull(bytes32)", op: "CURFEW_DERISK", actions: INSTANT },
  redeploy: { sig: "redeploy(int24,int24,uint128,bytes32)", op: "CURFEW_REDEPLOY", actions: INSTANT },
  // Schema has NO request-and-approve action: it can never be made instant, whatever the role config.
  redeployLarge: { sig: "redeployLarge(int24,int24,uint128,bytes32)", op: "CURFEW_REDEPLOY_LARGE", actions: HELD },
  returnToAccount: { sig: "returnToAccount(address,uint256)", op: "CURFEW_RETURN", actions: INSTANT },
} as const;
export type VaultFn = keyof typeof VAULT_FNS;
export const sel = (fn: VaultFn) => toFunctionSelector(`function ${VAULT_FNS[fn].sig}`) as Hex;
export const opType = (op: string) => keccak256(toBytes(op)) as Hex;

const bitmap = (actions: readonly number[]) => actions.reduce((b, a) => b | (1 << a), 0);

export class Blox {
  constructor(public account: Address) {}

  gc(signerEnv = "OWNER_PK") {
    return new GuardController(rhPublic as any, rhWallet(signerEnv) as any, this.account, robinhoodTestnet);
  }
  rbac(signerEnv = "BROADCASTER_PK") {
    return new RuntimeRBAC(rhPublic as any, rhWallet(signerEnv) as any, this.account, robinhoodTestnet);
  }
  signer(signerEnv: string) {
    return new MetaTransactionSigner(rhPublic as any, rhWallet(signerEnv) as any, this.account, robinhoodTestnet);
  }

  /** Build + sign a "new" meta-tx (request-and-approve style). */
  async signNew(
    signerEnv: string,
    handlerSelector: Hex,
    action: number,
    tx: { target: Address; executionSelector: Hex; executionParams: Hex; operationType: Hex; gasLimit: bigint },
  ): Promise<MetaTransaction> {
    const signerAddr = key(signerEnv).address;
    const params = await this.gc(signerEnv).createMetaTxParams(this.account, handlerSelector, action as any, 3600n, 0n, signerAddr);
    const s = this.signer(signerEnv);
    const unsigned = await s.createUnsignedMetaTransactionForNew(
      { requester: signerAddr, value: 0n, ...tx } as any,
      params,
    );
    return s.signMetaTransaction(unsigned, signerAddr, env(signerEnv) as Hex);
  }

  /** Sign a meta-tx for an existing (pending) txId, e.g. owner approving a held redeployLarge. */
  async signExisting(signerEnv: string, txId: bigint, handlerSelector: Hex, action: number): Promise<MetaTransaction> {
    const signerAddr = key(signerEnv).address;
    const g = this.gc(signerEnv);
    const params = await g.createMetaTxParams(this.account, handlerSelector, action as any, 3600n, 0n, signerAddr);
    const unsigned = await g.generateUnsignedMetaTransactionForExisting(txId, params);
    return this.signer(signerEnv).signMetaTransaction(unsigned, signerAddr, env(signerEnv) as Hex);
  }

  async waitInner(hash: Hex, label: string) {
    const r = await waitForTransactionAndAssertInner(rhPublic as any, hash);
    console.log(`  ✓ ${label}  ${explorerTx(hash)}`);
    return r;
  }

  // ------------------------------------------------------------------ config batches (owner signs, broadcaster sends)

  async guardBatch(actions: { actionType: number; data: Hex }[], label: string) {
    const executionParams = guardConfigBatchExecutionParams(rhPublic as any, GUARD_DEFS, actions as any);
    const metaTx = await this.signNew("OWNER_PK", GC.GUARD_CONFIG_BATCH_META_SELECTOR as Hex, TxAction.SIGN_META_REQUEST_AND_APPROVE, {
      target: this.account,
      executionSelector: GC.GUARD_CONFIG_BATCH_EXECUTE_SELECTOR as Hex,
      executionParams,
      operationType: GUARD_CONTROLLER_OPERATION_TYPES.CONTROLLER_CONFIG_BATCH as Hex,
      gasLimit: 0n,
    });
    const res = await this.gc("BROADCASTER_PK").guardConfigBatchRequestAndApprove(metaTx, {
      from: key("BROADCASTER_PK").address,
      gas: 15_000_000n,
    });
    return this.waitInner(res.hash, label);
  }

  async roleBatch(actions: { actionType: number; data: Hex }[], label: string) {
    const executionParams = roleConfigBatchExecutionParams(rhPublic as any, RBAC_DEFS, actions as any);
    const metaTx = await this.signNew("OWNER_PK", RB.ROLE_CONFIG_BATCH_META_SELECTOR as Hex, TxAction.SIGN_META_REQUEST_AND_APPROVE, {
      target: this.account,
      executionSelector: RB.ROLE_CONFIG_BATCH_EXECUTE_SELECTOR as Hex,
      executionParams,
      operationType: RUNTIME_RBAC_OPERATION_TYPES.ROLE_CONFIG_BATCH as Hex,
      gasLimit: 0n,
    });
    const res = await this.rbac("BROADCASTER_PK").roleConfigBatchRequestAndApprove(metaTx, {
      from: key("BROADCASTER_PK").address,
      gas: 4_000_000n,
    });
    return this.waitInner(res.hash, label);
  }

  // ------------------------------------------------------------------ action encoders

  registerFn = (fn: VaultFn) => ({
    actionType: GuardConfigActionType.REGISTER_FUNCTION,
    data: encodeRegisterFunction(rhPublic as any, GUARD_DEFS, VAULT_FNS[fn].sig, VAULT_FNS[fn].op, [...VAULT_FNS[fn].actions] as any),
  });
  whitelist = (fn: VaultFn, target: Address) => ({
    actionType: GuardConfigActionType.ADD_TARGET_TO_WHITELIST,
    data: encodeAddTargetToWhitelist(rhPublic as any, GUARD_DEFS, sel(fn), target),
  });
  createRole = (name: string, max: bigint) => ({
    actionType: RoleConfigActionType.CREATE_ROLE,
    data: encodeCreateRole(rhPublic as any, RBAC_DEFS, name, max),
  });
  addWallet = (role: Hex, wallet: Address) => ({
    actionType: RoleConfigActionType.ADD_WALLET,
    data: encodeAddWallet(rhPublic as any, RBAC_DEFS, role, wallet),
  });
  grant = (role: Hex, selector: Hex, actions: number[]) => ({
    actionType: RoleConfigActionType.ADD_FUNCTION_TO_ROLE,
    data: encodeAddFunctionToRole(rhPublic as any, RBAC_DEFS, role, {
      functionSelector: selector,
      grantedActionsBitmap: bitmap(actions),
      handlerForSelectors: [selector],
    } as any),
  });
}

// Curfew vault custom errors, so inner Bloxchain failures read as plain English.
const VAULT_ERRORS: Record<string, string> = Object.fromEntries(
  ["NotAccount()", "NotReporter()", "MandateInactive()", "NoPosition()", "NotWider()", "TooWide()", "TooNarrow()", "BadTicks()",
   "BadBps()", "CooldownActive(uint256)", "StaleReference()", "PriceDeviation(uint256)", "CapExceeded(uint256,uint256)", "NotPoolToken()",
   "ExposureIncreased(uint256,uint256)"].map((sig) => [toFunctionSelector(sig), sig]),
);
const nameVaultErrors = (s: string) => s.replace(/0x[0-9a-f]{8}/gi, (m) => (VAULT_ERRORS[m.toLowerCase()] ? `${m} ${VAULT_ERRORS[m.toLowerCase()]}` : m));

export const explain = (e: unknown) => {
  let out: string;
  try {
    const x = explainError(e);
    out = `${x.kind ?? ""} ${x.errorName ?? ""} ${x.message ?? ""}`.trim();
  } catch {
    out = String((e as any)?.shortMessage ?? (e as any)?.message ?? e);
  }
  return nameVaultErrors(out);
};
