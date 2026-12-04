// Register curfew.eth on ENSv2 Sepolia with its own subregistry (fleet subtree) and a parent resolver.
// Idempotent: each step checks chain state / .env first.   npx tsx src/ens/setupParent.ts
import { encodeAbiParameters, encodeFunctionData, keccak256, toHex, parseEventLogs, type Address } from "viem";
import { namehash } from "viem/ens";
import { ENS, ABI, R, REG, admin, sepPublic, send, erc20 } from "./common.js";
import { key, env, setEnv } from "../env.js";

const PK = "OWNER_PK";
const owner = key(PK).address;
const LABEL = env("ENS_PARENT").replace(/\.eth$/, "");
const NAME = `${LABEL}.eth`;
const USDC: Address = "0x240b0316df57887dbbe58b586508b19e633a14aa"; // MockUSDC (ENSv2 Sepolia payment token)
const YEAR = 365n * 86400n;

export const RESOLVER_OWNER_ROLES =
  R.SET_ADDRESS | R.SET_TEXT | R.SET_CONTENTHASH | R.SET_DATA |
  admin(R.SET_ADDRESS | R.SET_TEXT | R.SET_CONTENTHASH | R.SET_DATA);
const REGISTRY_OWNER_ROLES =
  REG.REGISTRAR | REG.RENEW | REG.SET_SUBREGISTRY | REG.SET_RESOLVER | (1n << 12n) /* UNREGISTER */ |
  admin(REG.REGISTRAR | REG.RENEW | REG.SET_SUBREGISTRY | REG.SET_RESOLVER | (1n << 12n)) | REG.CAN_TRANSFER_ADMIN;

/** Deploy a proxy through the ENSv2 VerifiableFactory; returns its address. */
export async function deployProxy(pk: string, impl: Address, salt: bigint, data: `0x${string}`): Promise<Address> {
  const r = await send(pk, { address: ENS.factory, abi: ABI.factory, functionName: "deployProxy", args: [impl, salt, data] });
  const ev = parseEventLogs({ abi: ABI.factory, logs: r.logs, eventName: "ProxyDeployed" })[0] as any;
  return ev.args.proxyAddress;
}

export async function deployResolver(pk: string, version: bigint, grants: { account: Address; roleBitmap: bigint }[]) {
  const salt = BigInt(keccak256(encodeAbiParameters([{ type: "bytes32" }, { type: "address" }, { type: "uint256" }],
    [keccak256(toHex("OwnedResolver")), key(pk).address, version])));
  const init = encodeFunctionData({ abi: ABI.resolver, functionName: "initialize", args: [grants, []] });
  return deployProxy(pk, ENS.resolverImpl, salt, init);
}

async function main() {
  console.log(`owner ${owner}  name ${NAME}`);
  // 1. parent resolver
  if (!process.env.ENS_PARENT_RESOLVER) {
    console.log("deploy parent resolver");
    setEnv("ENS_PARENT_RESOLVER", await deployResolver(PK, 0n, [{ account: owner, roleBitmap: RESOLVER_OWNER_ROLES }]));
  }
  // 2. subregistry for the fleet subtree
  if (!process.env.ENS_SUBREGISTRY) {
    console.log("deploy subregistry");
    const salt = BigInt(keccak256(encodeAbiParameters([{ type: "bytes32" }, { type: "bytes32" }, { type: "uint256" }],
      [keccak256(toHex("UserRegistry")), namehash(NAME), 0n])));
    const init = encodeFunctionData({ abi: ABI.userRegistry, functionName: "initialize", args: [[{ account: owner, roleBitmap: REGISTRY_OWNER_ROLES }]] });
    setEnv("ENS_SUBREGISTRY", await deployProxy(PK, ENS.userRegistryImpl, salt, init));
  }
  const resolver = env("ENS_PARENT_RESOLVER") as Address, sub = env("ENS_SUBREGISTRY") as Address;
  console.log(`resolver ${resolver}  subregistry ${sub}`);

  // 3. commit / reveal
  const available = await sepPublic.readContract({ address: ENS.ethRegistrar, abi: ABI.registrar, functionName: "isAvailable", args: [LABEL] });
  if (available) {
    const [base, prem] = (await sepPublic.readContract({ address: ENS.ethRegistrar, abi: ABI.registrar, functionName: "getRegisterPrice", args: [LABEL, YEAR, USDC] })) as bigint[];
    const cost = base + prem;
    const bal = (await sepPublic.readContract({ address: USDC, abi: erc20, functionName: "balanceOf", args: [owner] })) as bigint;
    if (bal < cost) await send(PK, { address: USDC, abi: erc20, functionName: "mint", args: [owner, 100n * 10n ** 6n] });
    await send(PK, { address: USDC, abi: erc20, functionName: "approve", args: [ENS.ethRegistrar, cost * 2n] });
    const secret = keccak256(toHex(`${owner}:${Date.now()}:${Math.random()}`));
    const c = await sepPublic.readContract({ address: ENS.ethRegistrar, abi: ABI.registrar, functionName: "makeCommitment",
      args: [LABEL, owner, secret, sub, resolver, YEAR, `0x${"00".repeat(32)}`] });
    console.log("commit");
    await send(PK, { address: ENS.ethRegistrar, abi: ABI.registrar, functionName: "commit", args: [c] });
    console.log("waiting 75s (MIN_COMMITMENT_AGE 60s)");
    await new Promise((r) => setTimeout(r, 75_000));
    console.log(`register (${Number(cost) / 1e6} USDC)`);
    await send(PK, { address: ENS.ethRegistrar, abi: ABI.registrar, functionName: "register",
      args: [LABEL, owner, secret, sub, resolver, YEAR, USDC, `0x${"00".repeat(32)}`] });
  } else console.log(`${NAME} already registered`);

  console.log("subregistry:", await sepPublic.readContract({ address: ENS.ethRegistry, abi: ABI.registry, functionName: "getSubregistry", args: [LABEL] }),
    " resolver:", await sepPublic.readContract({ address: ENS.ethRegistry, abi: ABI.registry, functionName: "getResolver", args: [LABEL] }));
}
if (process.argv[1]?.includes("setupParent")) await main();
