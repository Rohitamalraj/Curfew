// Resolved in the viewer's browser, straight from ENSv2 on Sepolia: nothing here comes from our server.
import { createPublicClient, http } from "viem";
import { sepolia } from "viem/chains";
import { normalize } from "viem/ens";

const client = createPublicClient({ chain: sepolia, transport: http(process.env.NEXT_PUBLIC_SEPOLIA_RPC ?? "https://ethereum-sepolia-rpc.publicnode.com") });
const UNIVERSAL_RESOLVER = "0xeEeEEEeE14D718C2B47D9923Deab1335E144EeEe"; // ENS UpgradableUniversalResolverProxy

export const KEYS = ["curfew.operator", "curfew.status", "curfew.vault", "curfew.account", "curfew.policy", "agent-context"] as const;

export async function resolveAgent(name: string) {
  const vals = await Promise.all(KEYS.map((key) =>
    client.getEnsText({ name: normalize(name), key, universalResolverAddress: UNIVERSAL_RESOLVER }).catch(() => null)));
  return Object.fromEntries(KEYS.map((k, i) => [k, vals[i]])) as Record<(typeof KEYS)[number], string | null>;
}
