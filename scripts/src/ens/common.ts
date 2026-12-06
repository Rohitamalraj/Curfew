// ENSv2 Sepolia: addresses (docs.ens.domains/learn/deployments#sepolia-ensv2), clients and ABIs.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createPublicClient, createWalletClient, http, fallback, type Abi, type Address } from "viem";
import { sepolia } from "viem/chains";
import { key, env } from "../env.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const abi = (n: string) => JSON.parse(fs.readFileSync(path.join(here, "../../abi/ens", `${n}.json`), "utf8")).abi as Abi;

export const ENS = {
  ethRegistrar: "0xf633e7fc17e2bbe0d0965d18ec1821dcb754a3d3",
  ethRegistry: "0xd4ebcbbdf463c9c45784603db0ddd499bc44a8b4",
  factory: "0xda70306c98e97ece36f997a21368e53298572991",
  resolverImpl: "0x115eb53f0c60696633855f90b138178fb40b2b2c",
  userRegistryImpl: "0x0822d199699f0a9d378617817a1439663234a126",
  universalResolver: "0xeEeEEEeE14D718C2B47D9923Deab1335E144EeEe",
} as const satisfies Record<string, Address>;

export const ABI = {
  registrar: abi("ETHRegistrar"), registry: abi("ETHRegistry"), resolver: abi("PermissionedResolverImpl"),
  factory: abi("VerifiableFactory"), userRegistry: abi("UserRegistryImpl"), oracle: abi("RentOracle"),
};
export const erc20 = [
  { type: "function", name: "balanceOf", inputs: [{ type: "address" }], outputs: [{ type: "uint256" }], stateMutability: "view" },
  { type: "function", name: "decimals", inputs: [], outputs: [{ type: "uint8" }], stateMutability: "view" },
  { type: "function", name: "approve", inputs: [{ type: "address" }, { type: "uint256" }], outputs: [{ type: "bool" }], stateMutability: "nonpayable" },
  { type: "function", name: "mint", inputs: [{ type: "address" }, { type: "uint256" }], outputs: [], stateMutability: "nonpayable" },
] as const;

const sepTransport = () => fallback([
  http(env("RPC_SEPOLIA"), { retryCount: 2, retryDelay: 500 }),
  http(process.env.RPC_SEPOLIA_PUBLIC || "https://ethereum-sepolia-rpc.publicnode.com", { retryCount: 5, retryDelay: 1000 }),
]);
export const sepPublic = createPublicClient({ chain: sepolia, transport: sepTransport() });
export const sepWallet = (pk: string) => createWalletClient({ chain: sepolia, transport: sepTransport(), account: key(pk) });
export const sepTx = (h: string) => `https://sepolia.etherscan.io/tx/${h}`;

export async function send(pk: string, req: any) {
  const hash = await sepWallet(pk).writeContract(req);
  const r = await sepPublic.waitForTransactionReceipt({ hash });
  if (r.status !== "success") throw new Error(`reverted ${sepTx(hash)}`);
  console.log("  ok", sepTx(hash));
  return r;
}

// Permissioned resolver roles (docs.ens.domains/ensv2/enhanced-access-control)
export const R = { SET_ADDRESS: 1n, SET_TEXT: 1n << 4n, SET_CONTENTHASH: 1n << 8n, SET_DATA: 1n << 24n };
export const admin = (r: bigint) => r << 128n;
// Registry roles
export const REG = { REGISTRAR: 1n, RENEW: 1n << 16n, SET_SUBREGISTRY: 1n << 20n, SET_RESOLVER: 1n << 24n, CAN_TRANSFER_ADMIN: (1n << 28n) << 128n };
