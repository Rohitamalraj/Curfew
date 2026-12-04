// 24/7 reference price: Hyperliquid HIP-3 stock perps on the trade.xyz dex (xyz:TSLA ...).
const HL = process.env.HYPERLIQUID_API ?? "https://api.hyperliquid.xyz/info";

let last: { at: number; mids: Record<string, number> } = { at: 0, mids: {} };
const history: Record<string, { t: number; px: number }[]> = {};

export async function referencePrices(): Promise<Record<string, number>> {
  if (Date.now() - last.at < 5_000) return last.mids;
  const res = await fetch(HL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type: "allMids", dex: "xyz" }),
  });
  if (!res.ok) throw new Error(`hyperliquid ${res.status}`);
  const j = (await res.json()) as Record<string, string>;
  const mids: Record<string, number> = {};
  for (const [k, v] of Object.entries(j)) if (k.startsWith("xyz:")) mids[k.slice(4)] = Number(v);
  last = { at: Date.now(), mids };
  const now = Date.now();
  for (const [t, px] of Object.entries(mids)) {
    (history[t] ??= []).push({ t: now, px });
    history[t] = history[t].filter((h) => now - h.t < 30 * 60_000);
  }
  return mids;
}

/** Largest move (bps) of the reference within the last windowSec. */
export function recentJumpBps(ticker: string, windowSec: number): number {
  const h = (history[ticker] ?? []).filter((x) => Date.now() - x.t <= windowSec * 1000);
  if (h.length < 2) return 0;
  const now = h[h.length - 1].px;
  return Math.max(...h.map((x) => Math.abs(now - x.px) / x.px)) * 10_000;
}

export const divergenceBps = (pool: number, ref: number) => (Math.abs(pool - ref) / ref) * 10_000;
