// Permissionless CCIP sync: ask the Sepolia beacon to read <ticker>.curfew.eth and ship the mandate to Robinhood Chain.
//   npx tsx src/ens/sync.ts TSLA [AMD] [--wait]      (caller pays the fee in Sepolia LINK)
import { maxUint256, type Address } from "viem";
import { namehash } from "viem/ens";
import { sepPublic, send, erc20 } from "./common.js";
import { key, env, rhPublic } from "../env.js";

const PK = process.env.SYNC_PK ?? "OWNER_PK";
const me = key(PK).address;
const beacon = env("CCIP_BEACON") as Address, link = env("LINK_SEPOLIA") as Address;
const beaconAbi = [
  { type: "function", name: "sync", stateMutability: "nonpayable", inputs: [{ type: "string" }], outputs: [{ type: "bytes32" }] },
  { type: "function", name: "fee", stateMutability: "view", inputs: [{ type: "string" }], outputs: [{ type: "uint256" }] },
  { type: "event", name: "Synced", inputs: [{ name: "node", type: "bytes32", indexed: true }, { name: "label", type: "string" }, { name: "messageId", type: "bytes32" }, { name: "active", type: "bool" }, { name: "expiry", type: "uint64" }, { name: "version", type: "uint64" }] },
] as const;
const getAbi = [{ type: "function", name: "get", stateMutability: "view", inputs: [{ type: "bytes32" }], outputs: [{ type: "tuple", components: [
  { name: "active", type: "bool" }, { name: "expiry", type: "uint64" }, { name: "maxRedeploySmall", type: "uint128" }, { name: "maxRedeployLarge", type: "uint128" },
  { name: "cooldownSec", type: "uint32" }, { name: "maxDeviationBps", type: "uint16" }, { name: "minWidthTicks", type: "int24" }, { name: "maxWidthTicks", type: "int24" }, { name: "version", type: "uint64" }] }] }] as const;
export const rhMandate = (node: `0x${string}`) => rhPublic.readContract({ address: env("MANDATE_REGISTRY") as Address, abi: getAbi, functionName: "get", args: [node] });

const allowance = await sepPublic.readContract({ address: link, abi: [{ type: "function", name: "allowance", inputs: [{ type: "address" }, { type: "address" }], outputs: [{ type: "uint256" }], stateMutability: "view" }], functionName: "allowance", args: [me, beacon] }) as bigint;
if (allowance < 10n ** 20n) await send(PK, { address: link, abi: erc20, functionName: "approve", args: [beacon, maxUint256] });

const tickers = process.argv.slice(2).filter((a) => !a.startsWith("--")).map((t) => t.toUpperCase());
const sent: { T: string; node: `0x${string}`; version: bigint }[] = [];
for (const T of tickers) {
  const label = T.toLowerCase();
  const fee = await sepPublic.readContract({ address: beacon, abi: beaconAbi, functionName: "fee", args: [label] });
  console.log(`${T}: fee ${Number(fee) / 1e18} LINK`);
  const r = await send(PK, { address: beacon, abi: beaconAbi, functionName: "sync", args: [label] });
  const { decodeEventLog } = await import("viem");
  const ev = r.logs.map((l) => { try { return decodeEventLog({ abi: beaconAbi, ...l }); } catch { return null; } }).find((e) => e?.eventName === "Synced") as any;
  console.log(`  CCIP message ${ev.args.messageId}  active=${ev.args.active} version=${ev.args.version}`);
  console.log(`  track: https://ccip.chain.link/msg/${ev.args.messageId}`);
  sent.push({ T, node: namehash(`${label}.${env("ENS_PARENT")}`), version: ev.args.version });
}
if (process.argv.includes("--wait")) {
  const t0 = Date.now();
  for (const s of sent) {
    for (;;) {
      const m = await rhMandate(s.node).catch(() => null);
      if (m && m.version >= s.version) { console.log(`${s.T}: delivered on Robinhood Chain after ${((Date.now() - t0) / 60000).toFixed(1)} min  active=${m.active} version=${m.version}`); break; }
      await new Promise((r) => setTimeout(r, 20_000));
    }
  }
}
