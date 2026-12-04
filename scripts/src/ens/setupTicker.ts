// Spawn a fleet member: <ticker>.curfew.eth with its OWN permissioned resolver (EAC grants are per resolver instance,
// so each agent key can only ever write its own name), mandate records written by the owner, and EAC setter grants
// that let the agent key write ONLY curfew.status and curfew.report.   npx tsx src/ens/setupTicker.ts TSLA AMD
import { encodeAbiParameters, encodeFunctionData, toHex, parseEther, type Address, type Hex } from "viem";
import { namehash, packetToBytes } from "viem/ens";
import { ENS, ABI, REG, admin, sepPublic, sepWallet, send } from "./common.js";
import { deployResolver, RESOLVER_OWNER_ROLES } from "./setupParent.js";
import { key, env, setEnv, rhPublic } from "../env.js";

const PK = "OWNER_PK";
const owner = key(PK).address;
const PARENT = env("ENS_PARENT");
const SUB = env("ENS_SUBREGISTRY") as Address;
const RH = 46630;
export const AGENT_KEYS = ["curfew.status", "curfew.report"] as const;
const mandateAbi = [{ type: "function", name: "get", stateMutability: "view", inputs: [{ type: "bytes32" }], outputs: [{ type: "tuple", components: [
  { name: "active", type: "bool" }, { name: "expiry", type: "uint64" }, { name: "maxRedeploySmall", type: "uint128" },
  { name: "maxRedeployLarge", type: "uint128" }, { name: "cooldownSec", type: "uint32" }, { name: "maxDeviationBps", type: "uint16" },
  { name: "minWidthTicks", type: "int24" }, { name: "maxWidthTicks", type: "int24" }, { name: "version", type: "uint64" }] }] }] as const;

export const dns = (name: string) => toHex(packetToBytes(name));
const setText = (name: string, k: string, v: string) => encodeFunctionData({ abi: ABI.resolver, functionName: "setText", args: [dns(name), k, v] });

async function ticker(T: string, idx: number) {
  const label = T.toLowerCase(), name = `${label}.${PARENT}`, node = namehash(name);
  const agent = key(`AGENT_SIGNER_PK_${T}`);
  const rk = `ENS_RESOLVER_${T}`;
  console.log(`\n== ${name}  agent ${agent.address}`);

  if (!process.env[rk]) {
    console.log("deploy resolver");
    setEnv(rk, await deployResolver(PK, BigInt(idx + 1), [{ account: owner, roleBitmap: RESOLVER_OWNER_ROLES }]));
  }
  const resolver = env(rk) as Address;

  // subname in the fleet subregistry, expiring with the parent
  const exists = (await sepPublic.readContract({ address: SUB, abi: ABI.userRegistry, functionName: "getResolver", args: [label] })) as Address;
  if (exists.toLowerCase() !== resolver.toLowerCase()) {
    const parentState = (await sepPublic.readContract({ address: ENS.ethRegistry, abi: ABI.registry, functionName: "getState",
      args: [BigInt(namehash(PARENT)) ] }).catch(() => null)) as any;
    const expiry = BigInt(Math.floor(Date.now() / 1000) + 300 * 86400);
    console.log("register subname, expiry", new Date(Number(expiry) * 1000).toISOString(), parentState ? "" : "");
    const roles = REG.SET_RESOLVER | REG.SET_SUBREGISTRY | admin(REG.SET_RESOLVER | REG.SET_SUBREGISTRY) | REG.CAN_TRANSFER_ADMIN;
    await send(PK, { address: SUB, abi: ABI.userRegistry, functionName: "register", args: [label, owner, "0x0000000000000000000000000000000000000000", resolver, roles, expiry] });
  }

  // mandate records (owner-only): mirror the live on-chain mandate on Robinhood Chain
  const m = await rhPublic.readContract({ address: env("MANDATE_REGISTRY") as Address, abi: mandateAbi, functionName: "get", args: [node] });
  const policy = { active: m.active, maxRedeploySmall: m.maxRedeploySmall.toString(), maxRedeployLarge: m.maxRedeployLarge.toString(),
    cooldownSec: m.cooldownSec, maxDeviationBps: m.maxDeviationBps, minWidthTicks: m.minWidthTicks, maxWidthTicks: m.maxWidthTicks, quoteDecimals: 6 };
  const vault = env(`VAULT_${T}`), account = env(`ACCOUNT_${T}`);
  const texts: [string, string][] = [
    ["curfew.operator", agent.address],
    ["curfew.policy", JSON.stringify(policy)],
    ["curfew.ticker", T],
    ["curfew.vault", `eip155:${RH}:${vault}`],
    ["curfew.account", `eip155:${RH}:${account}`],
    ["curfew.mandateRegistry", `eip155:${RH}:${env("MANDATE_REGISTRY")}`],
    ["description", `Curfew risk agent for ${T}/USD Uniswap v4 liquidity on Robinhood Chain. De-risks instantly; adding risk needs this name's mandate.`],
    ["url", "https://github.com/Rohitamalraj/Curfew"],
    ["agent-context", `Curfew agent for ${T}. Manages one Uniswap v4 LP position (vault ${vault}) through a Bloxchain governed account (${account}) on chain ${RH}. Mandate: curfew.operator + curfew.policy on this name, mirrored to ${env("MANDATE_REGISTRY")}. Live status in curfew.status, performance in curfew.report.`],
    ["curfew.status", "INITIALIZING"],
  ];
  const calls: Hex[] = texts.map(([k, v]) => setText(name, k, v));
  // ENSIP-9/11 address record for chain 46630 -> the governed account
  calls.push(encodeFunctionData({ abi: ABI.resolver, functionName: "setAddress", args: [dns(name), 0x80000000n | BigInt(RH), account as Hex] }));
  // ENSIP-28 name-owned account: the agent signer on 46630, with its EIP-712 consent
  const expiresAt = BigInt(Math.floor(Date.now() / 1000) + 365 * 86400);
  const sig = await agent.signTypedData({
    domain: { name: "ENS Name Owned Accounts", version: "1", chainId: 11155111 },
    types: { Consent: [{ name: "node", type: "bytes32" }, { name: "accountChainId", type: "uint256" }, { name: "account", type: "address" }, { name: "expiresAt", type: "uint256" }] },
    primaryType: "Consent", message: { node, accountChainId: BigInt(RH), account: agent.address, expiresAt },
  });
  calls.push(encodeFunctionData({ abi: ABI.resolver, functionName: "setData", args: [dns(name), `accounts[${RH}]`, encodeAbiParameters([{ type: "address" }], [agent.address])] }));
  calls.push(encodeFunctionData({ abi: ABI.resolver, functionName: "setData", args: [dns(name), `accounts[${RH}][${agent.address.toLowerCase()}]`, encodeAbiParameters([{ type: "uint256" }, { type: "bytes" }], [expiresAt, sig])] }));
  console.log(`write ${calls.length} records`);
  await send(PK, { address: resolver, abi: ABI.resolver, functionName: "multicall", args: [calls] });

  // EAC: agent may write only curfew.status / curfew.report
  for (const k of AGENT_KEYS) {
    console.log("grant agent", k);
    await send(PK, { address: resolver, abi: ABI.resolver, functionName: "grantSetterRoles", args: [setText("", k, ""), agent.address] });
  }
  // agent gas on Sepolia
  if ((await sepPublic.getBalance({ address: agent.address })) < parseEther("0.001")) {
    const h = await sepWallet(PK).sendTransaction({ to: agent.address, value: parseEther("0.003") });
    await sepPublic.waitForTransactionReceipt({ hash: h });
  }
}

if (process.argv[1]?.includes("setupTicker")) {
const list = process.argv.slice(2).length ? process.argv.slice(2) : ["TSLA", "AMD"];
for (const [i, T] of list.entries()) await ticker(T.toUpperCase(), ["TSLA", "AMD", "AMZN", "PLTR", "NFLX"].indexOf(T.toUpperCase()));
}
