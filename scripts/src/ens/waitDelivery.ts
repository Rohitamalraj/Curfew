// Watch the CCIP receiver on Robinhood Chain until N messages have been handled (Received or Dropped).
//   npx tsx src/ens/waitDelivery.ts [N=2] [maxMin=60]
import { parseAbiItem, type Address } from "viem";
import { rhPublic, env, explorerTx } from "../env.js";
const N = Number(process.argv[2] ?? 2), MAX = Number(process.argv[3] ?? 60);
const recv = env("CCIP_RECEIVER") as Address;
const evs = [parseAbiItem("event Received(bytes32 indexed messageId, bytes32 indexed node, bool active, uint64 version)"),
             parseAbiItem("event Dropped(bytes32 indexed messageId, bytes32 indexed node, bytes reason)")];
const from = BigInt(process.env.FROM_BLOCK ?? (await rhPublic.getBlockNumber()) - 20_000n);
const t0 = Date.now();
for (;;) {
  const logs = (await Promise.all(evs.map((event) => rhPublic.getLogs({ address: recv, event, fromBlock: from }).catch(() => [])))).flat();
  if (logs.length >= N || Date.now() - t0 > MAX * 60000) {
    for (const l of logs as any[]) console.log(l.eventName, "msg", l.args.messageId, l.eventName === "Received" ? `active=${l.args.active} version=${l.args.version}` : `reason=${Buffer.from(l.args.reason.slice(2), "hex").toString().replace(/[^\x20-\x7e]/g, "")}`, explorerTx(l.transactionHash));
    console.log(`${logs.length}/${N} handled after ${((Date.now() - t0) / 60000).toFixed(1)} min`);
    break;
  }
  await new Promise((r) => setTimeout(r, 30_000));
}
