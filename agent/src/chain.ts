// On-chain reads: vault position, pool price, mandate, token state.
import type { Address, Hex } from "viem";
import { rhPublic, env } from "../../scripts/src/env.js";
import type { TickerCfg } from "./config.js";
import { USDC } from "./config.js";

export const vaultAbi = [
  { type: "function", name: "postReferencePrice", inputs: [{ type: "uint160" }], outputs: [], stateMutability: "nonpayable" },
  { type: "function", name: "positionLiquidity", inputs: [], outputs: [{ type: "uint128" }], stateMutability: "view" },
  { type: "function", name: "positionValueQuote", inputs: [], outputs: [{ type: "uint256" }], stateMutability: "view" },
  { type: "function", name: "tickLower", inputs: [], outputs: [{ type: "int24" }], stateMutability: "view" },
  { type: "function", name: "tickUpper", inputs: [], outputs: [{ type: "int24" }], stateMutability: "view" },
  { type: "function", name: "tokenId", inputs: [], outputs: [{ type: "uint256" }], stateMutability: "view" },
  { type: "function", name: "lastDeRiskAt", inputs: [], outputs: [{ type: "uint64" }], stateMutability: "view" },
  { type: "function", name: "poolId", inputs: [], outputs: [{ type: "bytes32" }], stateMutability: "view" },
  { type: "function", name: "tickerNode", inputs: [], outputs: [{ type: "bytes32" }], stateMutability: "view" },
] as const;

const registryAbi = [
  {
    type: "function", name: "get", stateMutability: "view", inputs: [{ type: "bytes32" }],
    outputs: [{
      type: "tuple", components: [
        { name: "active", type: "bool" }, { name: "expiry", type: "uint64" },
        { name: "maxRedeploySmall", type: "uint128" }, { name: "maxRedeployLarge", type: "uint128" },
        { name: "cooldownSec", type: "uint32" }, { name: "maxDeviationBps", type: "uint16" },
        { name: "minWidthTicks", type: "int24" }, { name: "maxWidthTicks", type: "int24" }, { name: "version", type: "uint64" },
      ],
    }],
  },
  { type: "function", name: "isActive", inputs: [{ type: "bytes32" }], outputs: [{ type: "bool" }], stateMutability: "view" },
] as const;

const stateViewAbi = [
  { type: "function", name: "getSlot0", inputs: [{ type: "bytes32" }], stateMutability: "view",
    outputs: [{ type: "uint160" }, { type: "int24" }, { type: "uint24" }, { type: "uint24" }] },
] as const;

const erc20Abi = [
  { type: "function", name: "balanceOf", inputs: [{ type: "address" }], outputs: [{ type: "uint256" }], stateMutability: "view" },
  { type: "function", name: "paused", inputs: [], outputs: [{ type: "bool" }], stateMutability: "view" },
] as const;

export interface Mandate {
  active: boolean; expiry: bigint; maxRedeploySmall: bigint; maxRedeployLarge: bigint; cooldownSec: number;
  maxDeviationBps: number; minWidthTicks: number; maxWidthTicks: number; version: bigint;
}

export interface ChainState {
  sqrtPriceX96: bigint;
  tick: number;
  poolUsd: number;
  liquidity: bigint;
  tickLower: number;
  tickUpper: number;
  positionValueUsd: number;
  idleStock: bigint;
  idleUsdc: bigint;
  lastDeRiskAt: number;
  mandate: Mandate;
  mandateActive: boolean;
  paused: boolean;
}

const r = (address: Address, abi: any, functionName: string, args: any[] = []) =>
  rhPublic.readContract({ address, abi, functionName, args } as any) as Promise<any>;

export async function readChain(c: TickerCfg): Promise<ChainState> {
  const v = c.vault;
  const [poolId, node] = await Promise.all([r(v, vaultAbi, "poolId"), r(v, vaultAbi, "tickerNode")]);
  const registry = env("MANDATE_REGISTRY") as Address;
  const [slot0, liquidity, lo, hi, value, idleStock, idleUsdc, lastDeRisk, mandate, active, paused] = await Promise.all([
    r(env("UNI_STATE_VIEW") as Address, stateViewAbi, "getSlot0", [poolId]),
    r(v, vaultAbi, "positionLiquidity"),
    r(v, vaultAbi, "tickLower"),
    r(v, vaultAbi, "tickUpper"),
    r(v, vaultAbi, "positionValueQuote"),
    r(c.stock, erc20Abi, "balanceOf", [v]),
    r(USDC, erc20Abi, "balanceOf", [v]),
    r(v, vaultAbi, "lastDeRiskAt"),
    r(registry, registryAbi, "get", [node]),
    r(registry, registryAbi, "isActive", [node]),
    r(c.stock, erc20Abi, "paused").catch(() => false),
  ]);
  const [sqrtPriceX96, tick] = slot0 as [bigint, number];
  return {
    sqrtPriceX96, tick: Number(tick), poolUsd: tickToUsd(Number(tick), c.stockIs0),
    liquidity, tickLower: Number(lo), tickUpper: Number(hi), positionValueUsd: Number(value) / 1e6,
    idleStock, idleUsdc, lastDeRiskAt: Number(lastDeRisk),
    mandate: { ...mandate, cooldownSec: Number(mandate.cooldownSec), maxDeviationBps: Number(mandate.maxDeviationBps),
      minWidthTicks: Number(mandate.minWidthTicks), maxWidthTicks: Number(mandate.maxWidthTicks) },
    mandateActive: active, paused,
  };
}

// ---------------------------------------------------------------- price <-> tick (stock 18 dec, tUSDC 6 dec)

/** raw pool price (currency1 raw per currency0 raw) -> USD per stock token */
export const rawToUsd = (p: number, stockIs0: boolean) => (stockIs0 ? p * 1e12 : 1e12 / p);
export const usdToRaw = (usd: number, stockIs0: boolean) => (stockIs0 ? usd / 1e12 : 1e12 / usd);
export const tickToUsd = (tick: number, stockIs0: boolean) => rawToUsd(Math.pow(1.0001, tick), stockIs0);
export const usdToTick = (usd: number, stockIs0: boolean) => Math.log(usdToRaw(usd, stockIs0)) / Math.log(1.0001);

export function usdToSqrtPriceX96(usd: number, stockIs0: boolean): bigint {
  const s = Math.sqrt(usdToRaw(usd, stockIs0));
  // split to keep precision: s * 2^96 = (s * 2^48) * 2^48
  return BigInt(Math.round(s * 2 ** 48)) * 2n ** 48n;
}

export const alignDown = (t: number, s: number) => Math.floor(t / s) * s;
export const alignUp = (t: number, s: number) => Math.ceil(t / s) * s;

/** Token amounts for liquidity L in [lo, hi] at current tick, raw units (float math, for sizing only). */
export function amountsForLiquidity(L: number, tick: number, lo: number, hi: number) {
  const sp = Math.pow(1.0001, tick / 2), sa = Math.pow(1.0001, lo / 2), sb = Math.pow(1.0001, hi / 2);
  if (tick <= lo) return { a0: L * (sb - sa) / (sa * sb), a1: 0 };
  if (tick >= hi) return { a0: 0, a1: L * (sb - sa) };
  return { a0: L * (sb - sp) / (sp * sb), a1: L * (sp - sa) };
}

export type Hex32 = Hex;
