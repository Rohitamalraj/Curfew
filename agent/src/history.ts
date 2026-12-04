// Price / range history for the dashboard chart: sampled every 20s, kept on disk (data/history.jsonl).
import fs from "node:fs";
import path from "node:path";
import { DATA_DIR } from "./log.js";

const FILE = path.join(DATA_DIR, "history.jsonl");
const MAX = 6 * 3600 / 20; // ~6h per ticker
export type Point = { t: number; ref: number; pool: number; lo: number | null; hi: number | null; pLo: number | null; pHi: number | null; curfew: number; passive: number | null; active: boolean };
const mem: Record<string, Point[]> = {};

try {
  for (const l of fs.readFileSync(FILE, "utf8").split("\n").filter(Boolean)) {
    const { k, ...p } = JSON.parse(l);
    (mem[k] ??= []).push(p);
  }
  for (const k in mem) mem[k] = mem[k].slice(-MAX);
} catch {}

export function record(state: any) {
  const lines: string[] = [];
  for (const f of state.fleet) {
    const hasPos = f.chain.position.liquidity !== "0";
    const p: Point = {
      t: Date.now(), ref: f.chain.ref, pool: f.chain.poolUsd,
      lo: hasPos ? Math.min(f.chain.position.lowerUsd, f.chain.position.upperUsd) : null,
      hi: hasPos ? Math.max(f.chain.position.lowerUsd, f.chain.position.upperUsd) : null,
      pLo: f.passive ? Math.min(f.passive.lowerUsd, f.passive.upperUsd) : null, pHi: f.passive ? Math.max(f.passive.lowerUsd, f.passive.upperUsd) : null,
      curfew: f.curfewHoldings.valueUsd, passive: f.passive?.valueUsd ?? null, active: f.chain.mandate.activeNow,
    };
    (mem[f.ticker] ??= []).push(p);
    if (mem[f.ticker].length > MAX) mem[f.ticker].shift();
    lines.push(JSON.stringify({ k: f.ticker, ...p }));
  }
  fs.appendFileSync(FILE, lines.join("\n") + "\n");
  // compact occasionally
  if (Math.random() < 0.01) fs.writeFileSync(FILE, Object.entries(mem).flatMap(([k, ps]) => ps.map((p) => JSON.stringify({ k, ...p }))).join("\n") + "\n");
}

export const history = (ticker: string) => mem[ticker.toUpperCase()] ?? [];
