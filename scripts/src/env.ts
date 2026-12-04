import fs from "node:fs";
import { config } from "dotenv";
import { createPublicClient, createWalletClient, defineChain, http, fallback, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
config({ path: path.join(root, ".env") });

export const env = (k: string): string => {
  const v = process.env[k];
  if (!v) throw new Error(`missing env ${k}`);
  return v;
};

export const robinhoodTestnet = defineChain({
  id: 46630,
  name: "Robinhood Chain Testnet",
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  rpcUrls: { default: { http: [env("RPC_ROBINHOOD_TESTNET")] } },
  blockExplorers: { default: { name: "Blockscout", url: "https://explorer.testnet.chain.robinhood.com" } },
});

export const rhPublic = createPublicClient({
  chain: robinhoodTestnet,
  transport: fallback([http(env("RPC_ROBINHOOD_TESTNET"), { retryCount: 5 })]),
});

export const key = (name: string) => privateKeyToAccount(env(name) as Hex);

export const rhWallet = (name: string) =>
  createWalletClient({ account: key(name), chain: robinhoodTestnet, transport: http(env("RPC_ROBINHOOD_TESTNET"), { retryCount: 5 }) });

export const explorerTx = (h: string) => `https://explorer.testnet.chain.robinhood.com/tx/${h}`;

/** Upsert a non-secret KEY=value into the root .env (and process.env). */
export function setEnv(k: string, v: string) {
  const f = path.join(root, ".env");
  const txt = fs.readFileSync(f, "utf8");
  const re = new RegExp(`^${k}=.*$`, "m");
  fs.writeFileSync(f, re.test(txt) ? txt.replace(re, `${k}=${v}`) : txt.replace(/\n?$/, `\n${k}=${v}\n`));
  process.env[k] = v;
}
