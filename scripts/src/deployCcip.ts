// Deploy the CCIP mandate path: receiver on Robinhood Chain, beacon on Sepolia (address predicted from the owner's
// Sepolia nonce so each side can be immutable), then make the receiver the registry's only writer (CCIP + relayer gateway).
//   npx tsx src/deployCcip.ts
import fs from "node:fs";
import path from "node:path";
import { getContractAddress, type Address, type Hex } from "viem";
import { rhPublic, rhWallet, key, env, setEnv, explorerTx } from "./env.js";
import { sepPublic, sepWallet, sepTx, ENS } from "./ens/common.js";

const art = (f: string, c: string) => {
  const j = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, `../../contracts/out/${f}/${c}.json`), "utf8"));
  return { abi: j.abi, bytecode: j.bytecode.object as Hex };
};
const owner = key("OWNER_PK").address;
const regAbi = [
  { type: "function", name: "setCcipReceiver", inputs: [{ type: "address" }], outputs: [], stateMutability: "nonpayable" },
  { type: "function", name: "setRelayer", inputs: [{ type: "address" }], outputs: [], stateMutability: "nonpayable" },
  { type: "function", name: "ccipReceiver", inputs: [], outputs: [{ type: "address" }], stateMutability: "view" },
  { type: "function", name: "relayer", inputs: [], outputs: [{ type: "address" }], stateMutability: "view" },
] as const;

if (!process.env.CCIP_RECEIVER) {
  const nonce = await sepPublic.getTransactionCount({ address: owner, blockTag: "pending" });
  const beaconAt = getContractAddress({ from: owner, nonce: BigInt(nonce) });
  const R = art("CurfewMandateReceiver.sol", "CurfewMandateReceiver");
  const h = await rhWallet("OWNER_PK").deployContract({ abi: R.abi, bytecode: R.bytecode,
    args: [env("CCIP_ROUTER_RH_TESTNET"), BigInt(env("CCIP_SELECTOR_SEPOLIA")), beaconAt, key("RELAYER_PK").address, env("MANDATE_REGISTRY")] });
  const r = await rhPublic.waitForTransactionReceipt({ hash: h });
  console.log("receiver", r.contractAddress, explorerTx(h));
  setEnv("CCIP_RECEIVER", r.contractAddress!);
  setEnv("CCIP_BEACON_PREDICTED", beaconAt);
}
if (!process.env.CCIP_BEACON) {
  const B = art("CurfewMandateBeacon.sol", "CurfewMandateBeacon");
  const nonce = await sepPublic.getTransactionCount({ address: owner, blockTag: "pending" });
  if (getContractAddress({ from: owner, nonce: BigInt(nonce) }).toLowerCase() !== env("CCIP_BEACON_PREDICTED").toLowerCase())
    throw new Error("owner Sepolia nonce moved since the receiver was deployed; redeploy the receiver (unset CCIP_RECEIVER)");
  const h = await sepWallet("OWNER_PK").deployContract({ abi: B.abi, bytecode: B.bytecode,
    args: [env("CCIP_ROUTER_SEPOLIA"), env("LINK_SEPOLIA"), BigInt(env("CCIP_SELECTOR_RH_TESTNET")), env("CCIP_RECEIVER"), ENS.ethRegistry, env("ENS_PARENT").replace(/\.eth$/, "")] });
  const r = await sepPublic.waitForTransactionReceipt({ hash: h });
  console.log("beacon", r.contractAddress, sepTx(h));
  setEnv("CCIP_BEACON", r.contractAddress!);
}
const reg = env("MANDATE_REGISTRY") as Address;
const w = rhWallet("OWNER_PK");
for (const [fn, want] of [["setCcipReceiver", env("CCIP_RECEIVER")], ["setRelayer", env("CCIP_RECEIVER")]] as const) {
  const cur = (await rhPublic.readContract({ address: reg, abi: regAbi, functionName: fn === "setCcipReceiver" ? "ccipReceiver" : "relayer" })) as Address;
  if (cur.toLowerCase() === want.toLowerCase()) { console.log(fn, "already", want); continue; }
  const h = await w.writeContract({ address: reg, abi: regAbi, functionName: fn, args: [want as Address] });
  await rhPublic.waitForTransactionReceipt({ hash: h });
  console.log(fn, want, explorerTx(h));
}
