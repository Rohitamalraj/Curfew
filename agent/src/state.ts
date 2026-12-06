// Dashboard state: everything a viewer needs, resolved from ENS first (the name says where the agent operates),
// then read live from Robinhood Chain. No contract address in here is hard-coded: vault/account come from
// <ticker>.curfew.eth text records.
import fs from "node:fs";
import path from "node:path";
import { decodeAbiParameters, type Address } from "viem";
import { normalize, namehash } from "viem/ens";
import { sepPublic, ENS } from "../../scripts/src/ens/common.js";
import { readMandate } from "../../scripts/src/ens/mandate.js";
import { rhPublic, env } from "../../scripts/src/env.js";
import { TICKERS, tickerCfg, USDC, CFG } from "./config.js";
import { readChain, amountsForLiquidity, tickToUsd } from "./chain.js";
import { session, nyTime, isMarketOpen } from "./clock.js";
import { allEvents, nextEvent } from "./calendar.js";
import { referencePrices } from "./prices.js";
import { DATA_DIR } from "./log.js";

const posmAbi = [
  { type: "function", name: "getPositionLiquidity", stateMutability: "view", inputs: [{ type: "uint256" }], outputs: [{ type: "uint128" }] },
  { type: "function", name: "positionInfo", stateMutability: "view", inputs: [{ type: "uint256" }], outputs: [{ type: "uint256" }] },
] as const;
const erc20 = [{ type: "function", name: "balanceOf", stateMutability: "view", inputs: [{ type: "address" }], outputs: [{ type: "uint256" }] }] as const;
const recvAbi = [{ type: "function", name: "fastPathAt", stateMutability: "view", inputs: [{ type: "bytes32" }], outputs: [{ type: "uint64" }] }] as const;

const int24 = (x: bigint) => { const v = Number(x & 0xffffffn); return v >= 0x800000 ? v - 0x1000000 : v; };
const readJson = (f: string, d: any) => { try { return JSON.parse(fs.readFileSync(path.join(DATA_DIR, f), "utf8")); } catch { return d; } };
const readLines = (f: string) => { try { return fs.readFileSync(path.join(DATA_DIR, f), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
const caip = (s: string | null) => (s?.split(":")[2] ?? null) as Address | null;

/** Holdings in human units: { stock, usdc } */
type Hold = { stock: number; usdc: number };
const val = (h: Hold, px: number) => h.stock * px + h.usdc;

async function passive(T: string, stockIs0: boolean, tick: number): Promise<Hold & { lo: number; hi: number; tokenId: string } | null> {
  const id = process.env[`PASSIVE_TOKEN_${T}`];
  if (!id) return null;
  const posm = env("UNI_POSITION_MANAGER") as Address;
  const [L, info] = await Promise.all([
    rhPublic.readContract({ address: posm, abi: posmAbi, functionName: "getPositionLiquidity", args: [BigInt(id)] }),
    rhPublic.readContract({ address: posm, abi: posmAbi, functionName: "positionInfo", args: [BigInt(id)] }),
  ]);
  const lo = int24(info >> 8n), hi = int24(info >> 32n);
  const a = amountsForLiquidity(Number(L), tick, lo, hi);
  const [s, u] = stockIs0 ? [a.a0, a.a1] : [a.a1, a.a0];
  return { stock: s / 1e18, usdc: u / 1e6, lo, hi, tokenId: id };
}

async function ensView(T: string) {
  const name = `${T.toLowerCase()}.${env("ENS_PARENT")}`;
  const text = (key: string) => sepPublic.getEnsText({ name: normalize(name), key, universalResolverAddress: ENS.universalResolver }).catch(() => null);
  const keys = ["curfew.operator", "curfew.policy", "curfew.status", "curfew.report", "curfew.vault", "curfew.account", "curfew.ticker", "agent-context", "description"];
  const vals = await Promise.all(keys.map(text));
  const r = Object.fromEntries(keys.map((k, i) => [k, vals[i]]));
  const m = await readMandate(T).catch(() => null);
  return { name, node: namehash(name), resolver: m?.resolver ?? null, records: r, mandate: m?.policy ? { ...m.policy, maxRedeploySmall: m.policy.maxRedeploySmall.toString(), maxRedeployLarge: m.policy.maxRedeployLarge.toString() } : null };
}

// ---------------------------------------------------------------- P&L baseline (reset from the judge panel)
export function resetBaseline(snap: Record<string, { curfew: Hold; passive: Hold | null; ref: number }>) {
  fs.writeFileSync(path.join(DATA_DIR, "baseline.json"), JSON.stringify({ at: new Date().toISOString(), tickers: snap }, null, 2));
}

let cache: { at: number; data: any } | null = null;
export async function buildState(force = false) {
  if (!force && cache && Date.now() - cache.at < 10_000) return cache.data;
  const [refs, events] = await Promise.all([referencePrices().catch(() => ({} as Record<string, number>)), allEvents(TICKERS).catch(() => [])]);
  const status = readJson("status.json", {});
  const actions = readLines("actions.jsonl");
  const baseline = readJson("baseline.json", null);
  const sess = session();

  const fleet = await Promise.all(TICKERS.map(async (T) => {
    const ens = await ensView(T);
    const cfg = { ...tickerCfg(T) };
    // ENS is the source of truth for where the agent operates.
    const ensVault = caip(ens.records["curfew.vault"]), ensAccount = caip(ens.records["curfew.account"]);
    if (ensVault) cfg.vault = ensVault;
    if (ensAccount) cfg.account = ensAccount;
    const s = await readChain(cfg);
    const ref = refs[T] ?? s.poolUsd;
    const pas = await passive(T, cfg.stockIs0, s.tick).catch(() => null);
    const curfewPos = amountsForLiquidity(Number(s.liquidity), s.tick, s.tickLower, s.tickUpper);
    const [cs, cu] = cfg.stockIs0 ? [curfewPos.a0, curfewPos.a1] : [curfewPos.a1, curfewPos.a0];
    const curfew: Hold = { stock: cs / 1e18 + Number(s.idleStock) / 1e18, usdc: cu / 1e6 + Number(s.idleUsdc) / 1e6 };
    const fastAt = await rhPublic.readContract({ address: env("CCIP_RECEIVER") as Address, abi: recvAbi, functionName: "fastPathAt", args: [ens.node] }).catch(() => 0n);

    const b = baseline?.tickers?.[T];
    const pnl = (now: Hold | null, base: Hold | null) => (now && base ? { value: val(now, ref), hodl: val(base, ref), vsHodlPct: (val(now, ref) / val(base, ref) - 1) * 100 } : null);
    const nx = nextEvent(events, T);
    return {
      ticker: T, ens, vault: cfg.vault, account: cfg.account, stock: cfg.stock, quote: USDC,
      agent: status[T] ?? null,
      chain: {
        poolUsd: s.poolUsd, ref, divergenceBps: (Math.abs(s.poolUsd - ref) / ref) * 1e4, tick: s.tick,
        position: { liquidity: s.liquidity.toString(), lower: s.tickLower, upper: s.tickUpper, lowerUsd: tickToUsd(cfg.stockIs0 ? s.tickLower : s.tickUpper, cfg.stockIs0), upperUsd: tickToUsd(cfg.stockIs0 ? s.tickUpper : s.tickLower, cfg.stockIs0), valueUsd: s.positionValueUsd },
        idle: { stock: Number(s.idleStock) / 1e18, usdc: Number(s.idleUsdc) / 1e6 },
        lastDeRiskAt: s.lastDeRiskAt,
        mandate: { ...s.mandate, expiry: Number(s.mandate.expiry), maxRedeploySmall: Number(s.mandate.maxRedeploySmall) / 1e6, maxRedeployLarge: Number(s.mandate.maxRedeployLarge) / 1e6, version: s.mandate.version.toString(), activeNow: s.mandateActive },
        fastPathAt: Number(fastAt),
      },
      passive: pas ? { ...pas, valueUsd: val(pas, ref), lowerUsd: tickToUsd(cfg.stockIs0 ? pas.lo : pas.hi, cfg.stockIs0), upperUsd: tickToUsd(cfg.stockIs0 ? pas.hi : pas.lo, cfg.stockIs0) } : null,
      curfewHoldings: { ...curfew, valueUsd: val(curfew, ref) },
      pnl: baseline ? { since: baseline.at, baseRef: b?.ref ?? null, curfew: pnl(curfew, b?.curfew ?? null), passive: pnl(pas, b?.passive ?? null) } : null,
      nextEvent: nx ? { type: nx.type, time: nx.time, note: nx.note, severity: nx.severity } : null,
      actions: actions.filter((a) => a.ticker === T).slice(-40).reverse(),
      pendingHeld: (() => {
        const approved = new Set(actions.filter((a) => a.action === "APPROVE_HELD" || a.action === "CANCEL_HELD").map((a) => `${a.txId}`));
        return actions.filter((a) => a.ticker === T && a.status === "HELD" && a.txId && !approved.has(`${a.txId}`) && Date.now() - Date.parse(a.at) < 23 * 3600_000).map((a) => ({ txId: a.txId, at: a.at, url: a.url, reason: a.reason }));
      })(),
    };
  }));

  const data = {
    at: new Date().toISOString(), nyTime: nyTime(), session: sess, marketOpen: isMarketOpen(sess),
    parent: env("ENS_PARENT"),
    trust: { registry: env("MANDATE_REGISTRY"), receiver: env("CCIP_RECEIVER"), beacon: env("CCIP_BEACON"), relayerLimits: "revoke / tighten only (enforced by CurfewMandateRegistry)" },
    links: { rh: "https://explorer.testnet.chain.robinhood.com", sepolia: "https://sepolia.etherscan.io", ensApp: "https://sepolia.app.ens.domains" },
    events: events.filter((e: any) => Date.parse(e.time) > Date.now() - 6 * 3600_000).slice(0, 20),
    loopSec: CFG.loopSec,
    fleet,
  };
  cache = { at: Date.now(), data };
  return data;
}

export async function snapshotBaseline() {
  const st = await buildState(true);
  resetBaseline(Object.fromEntries(st.fleet.map((f: any) => [f.ticker, { curfew: { stock: f.curfewHoldings.stock, usdc: f.curfewHoldings.usdc }, passive: f.passive ? { stock: f.passive.stock, usdc: f.passive.usdc } : null, ref: f.chain.ref }])));
  return buildState(true);
}
