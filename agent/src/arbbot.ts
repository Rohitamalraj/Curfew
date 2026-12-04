// Arb bot: keeps each pool near the Hyperliquid reference, like real arbitrageurs, so real market moves reach the
// pool (and both the passive and the Curfew LP feel them). Rate-limited per swap so the comparison stays readable.
//   npx tsx src/arbbot.ts [--once]
import { maxUint256, type Address } from "viem";
import { rhPublic, rhWallet, key, env, explorerTx } from "../../scripts/src/env.js";
import { TICKERS, tickerCfg, USDC, type TickerCfg } from "./config.js";
import { readChain, usdToSqrtPriceX96 } from "./chain.js";
import { referencePrices, divergenceBps } from "./prices.js";
import { rhSerial } from "./queue.js";

const ROUTER = env("ARB_ROUTER") as Address;
const MIN_BPS = Number(process.env.ARB_MIN_BPS ?? 25);
const MAX_USD = Number(process.env.ARB_MAX_USD ?? 300); // per swap
const LOOP_SEC = Number(process.env.ARB_LOOP_SEC ?? 20);
const me = key("ARBBOT_PK").address;
const w = rhWallet("ARBBOT_PK");

const erc20 = [
  { type: "function", name: "balanceOf", inputs: [{ type: "address" }], outputs: [{ type: "uint256" }], stateMutability: "view" },
  { type: "function", name: "allowance", inputs: [{ type: "address" }, { type: "address" }], outputs: [{ type: "uint256" }], stateMutability: "view" },
  { type: "function", name: "approve", inputs: [{ type: "address" }, { type: "uint256" }], outputs: [{ type: "bool" }], stateMutability: "nonpayable" },
  { type: "function", name: "mint", inputs: [{ type: "address" }, { type: "uint256" }], outputs: [], stateMutability: "nonpayable" },
] as const;
const keyTuple = { type: "tuple", components: [
  { name: "currency0", type: "address" }, { name: "currency1", type: "address" }, { name: "fee", type: "uint24" },
  { name: "tickSpacing", type: "int24" }, { name: "hooks", type: "address" }] } as const;
const routerAbi = [
  { type: "function", name: "swapToPrice", stateMutability: "nonpayable", inputs: [keyTuple, { type: "uint160" }, { type: "uint256" }],
    outputs: [{ type: "int128" }, { type: "int128" }] },
] as const;

const bal = (t: Address) => rhPublic.readContract({ address: t, abi: erc20, functionName: "balanceOf", args: [me] }) as Promise<bigint>;

export const send = (req: any) => rhSerial(() => sendRaw(req));
async function sendRaw(req: any) {
  const hash = await w.writeContract(req);
  const r = await rhPublic.waitForTransactionReceipt({ hash });
  if (r.status !== "success") throw new Error(`reverted ${explorerTx(hash)}`);
  return hash;
}

async function ensureSetup(c: TickerCfg) {
  for (const t of [c.stock, USDC]) {
    const a = (await rhPublic.readContract({ address: t, abi: erc20, functionName: "allowance", args: [me, ROUTER] })) as bigint;
    if (a < 10n ** 30n) await send({ address: t, abi: erc20, functionName: "approve", args: [ROUTER, maxUint256] });
  }
  if ((await bal(USDC)) < 20_000n * 10n ** 6n) await send({ address: USDC, abi: erc20, functionName: "mint", args: [me, 100_000n * 10n ** 6n] });
}

async function arb(c: TickerCfg, ref: number) {
  const s = await readChain(c);
  const div = divergenceBps(s.poolUsd, ref);
  if (div < MIN_BPS) return console.log(`${c.ticker.padEnd(5)} pool $${s.poolUsd.toFixed(2)} ref $${ref.toFixed(2)} div ${div.toFixed(0)}bps  ok`);

  const target = usdToSqrtPriceX96(ref, c.stockIs0);
  const raisesRaw = target > s.sqrtPriceX96; // raw price up => buy token0 with token1
  // Which token do we pay? Price of the stock must go up if ref > pool: we pay tUSDC to buy stock.
  const payStock = ref < s.poolUsd;
  const payToken = payStock ? c.stock : USDC;
  const have = await bal(payToken);
  const cap = payStock ? BigInt(Math.floor((MAX_USD / ref) * 1e18)) : BigInt(MAX_USD * 1e6);
  const maxIn = have < cap ? have : cap;
  if (maxIn === 0n) return console.log(`${c.ticker.padEnd(5)} div ${div.toFixed(0)}bps but no ${payStock ? c.ticker : "tUSDC"} inventory to sell`);

  const key = { currency0: c.stockIs0 ? c.stock : USDC, currency1: c.stockIs0 ? USDC : c.stock, fee: 3000, tickSpacing: 60, hooks: "0x0000000000000000000000000000000000000000" as Address };
  const hash = await send({ address: ROUTER, abi: routerAbi, functionName: "swapToPrice", args: [key, target, maxIn], gas: 1_500_000n });
  const after = await readChain(c);
  console.log(`${c.ticker.padEnd(5)} pool $${s.poolUsd.toFixed(2)} -> $${after.poolUsd.toFixed(2)} (ref $${ref.toFixed(2)}, ${payStock ? "sold stock" : "bought stock"}, ${raisesRaw ? "raw up" : "raw down"})  ${explorerTx(hash)}`);
}

export async function startArb(once = false) {
const cfgs = TICKERS.map(tickerCfg);
for (const c of cfgs) await ensureSetup(c);
console.log(`arb bot ${me}: ${TICKERS.join(", ")}  min ${MIN_BPS}bps  max $${MAX_USD}/swap`);
for (;;) {
  try {
    const refs = await referencePrices();
    for (const c of cfgs) await arb(c, refs[c.ticker]).catch((e) => console.error(`${c.ticker} arb error: ${(e as Error).message.slice(0, 200)}`));
  } catch (e) {
    console.error(`arb loop: ${(e as Error).message}`);
  }
  if (once) break;
  await new Promise((r) => setTimeout(r, LOOP_SEC * 1000));
}
}
export { ensureSetup, me as arbAddress, ROUTER, keyTuple };
if (process.argv[1]?.endsWith("arbbot.ts")) startArb(process.argv.includes("--once"));
