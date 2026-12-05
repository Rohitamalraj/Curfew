// Top up an agent signer with Robinhood test ETH (it pays its own gas when filing held redeployLarge requests).
//   npx tsx src/fundAgent.ts AMZN [eth=0.0005]
import { parseEther, formatEther } from "viem";
import { key, rhPublic, rhWallet, explorerTx } from "./env.js";

const T = (process.argv[2] ?? "").toUpperCase(), amt = process.argv[3] ?? "0.0005";
const agent = key(`AGENT_SIGNER_PK_${T}`).address;
const before = await rhPublic.getBalance({ address: agent });
console.log(`${T} agent ${agent}: ${formatEther(before)} ETH`);
if (before >= parseEther(amt) / 2n) { console.log("already funded"); process.exit(0); }
const hash = await rhWallet("OWNER_PK").sendTransaction({ to: agent, value: parseEther(amt) });
await rhPublic.waitForTransactionReceipt({ hash });
console.log(`sent ${amt} ETH  ${explorerTx(hash)}\nnow ${formatEther(await rhPublic.getBalance({ address: agent }))} ETH`);
