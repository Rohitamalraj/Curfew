// Append-only action log + per-ticker status snapshot (read by the dashboard, mirrored to ENS on Day 4).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { redact } from "./redact.js";

export const DATA_DIR = process.env.DATA_DIR ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../data");
fs.mkdirSync(DATA_DIR, { recursive: true });

export function logAction(entry: Record<string, unknown>) {
  if (typeof entry.error === "string") entry = { ...entry, error: redact(entry.error) };
  const line = { at: new Date().toISOString(), ...entry };
  fs.appendFileSync(path.join(DATA_DIR, "actions.jsonl"), JSON.stringify(line) + "\n");
  const tag = String(entry.status ?? "").padEnd(8);
  console.log(`  [${tag}] ${entry.ticker} ${entry.action}: ${entry.reason ?? ""}${entry.url ? "  " + entry.url : ""}${entry.error ? "  ERR " + entry.error : ""}`);
}

export function writeStatus(ticker: string, status: Record<string, unknown>) {
  const file = path.join(DATA_DIR, "status.json");
  let all: Record<string, unknown> = {};
  try { all = JSON.parse(fs.readFileSync(file, "utf8")); } catch {}
  all[ticker] = { at: new Date().toISOString(), ...status };
  fs.writeFileSync(file, JSON.stringify(all, (_, v) => (typeof v === "bigint" ? v.toString() : v), 2));
}

/** Headlines injected by the owner panel / judges: data/headlines.jsonl, consumed once. */
export function takeHeadlines(ticker: string): string[] {
  const file = path.join(DATA_DIR, "headlines.jsonl");
  if (!fs.existsSync(file)) return [];
  const lines = fs.readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
  const mine = lines.filter((h) => !(h.consumedBy ?? []).includes(ticker) && (h.ticker === ticker || h.ticker === "*"));
  if (!mine.length) return [];
  for (const h of mine) h.consumedBy = [...(h.consumedBy ?? []), ticker];
  fs.writeFileSync(file, lines.map((l) => JSON.stringify(l)).join("\n") + "\n");
  return mine.map((h) => String(h.text));
}
