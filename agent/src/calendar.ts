// Event calendar: Finnhub earnings (cached) + owner/judge-scheduled events in data/events.json.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export interface CalEvent {
  id: string;
  ticker: string; // or "*" for macro events affecting every ticker
  type: "EARNINGS" | "CPI" | "FOMC" | "JOBS" | "NEWS" | "OTHER";
  time: string; // ISO
  session?: string;
  severity: "LOW" | "MEDIUM" | "HIGH";
  source: "finnhub" | "manual" | "macro";
  note?: string;
}

const DATA = process.env.DATA_DIR ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../data");
const EVENTS_FILE = path.join(DATA, "events.json");
let finnhubCache: { at: number; events: CalEvent[] } = { at: 0, events: [] };

export function manualEvents(): CalEvent[] {
  try {
    return JSON.parse(fs.readFileSync(EVENTS_FILE, "utf8"));
  } catch {
    return [];
  }
}

/** Owner panel / judge "schedule an event" appends here. */
export function addManualEvent(e: Omit<CalEvent, "id" | "source">) {
  const all = manualEvents();
  const ev: CalEvent = { ...e, id: `manual-${Date.now()}`, source: "manual" };
  all.push(ev);
  fs.mkdirSync(DATA, { recursive: true });
  fs.writeFileSync(EVENTS_FILE, JSON.stringify(all, null, 2));
  return ev;
}

async function finnhubEarnings(tickers: string[]): Promise<CalEvent[]> {
  const key = process.env.FINNHUB_API_KEY;
  if (!key) return [];
  if (Date.now() - finnhubCache.at < 60 * 60_000) return finnhubCache.events;
  const from = new Date(Date.now() - 2 * 86400_000).toISOString().slice(0, 10);
  const to = new Date(Date.now() + 60 * 86400_000).toISOString().slice(0, 10);
  const out: CalEvent[] = [];
  for (const t of tickers) {
    try {
      const res = await fetch(`https://finnhub.io/api/v1/calendar/earnings?from=${from}&to=${to}&symbol=${t}&token=${key}`);
      const j: any = await res.json();
      for (const e of j.earningsCalendar ?? []) {
        // bmo = before market open (~07:00 ET), amc = after market close (~16:05 ET)
        const hh = e.hour === "bmo" ? "12:00" : e.hour === "amc" ? "21:05" : "13:30"; // UTC (EST offset)
        out.push({
          id: `finnhub-${t}-${e.date}`, ticker: t, type: "EARNINGS", time: `${e.date}T${hh}:00Z`,
          session: e.hour === "bmo" ? "PRE_MARKET" : e.hour === "amc" ? "AFTER_HOURS" : "REGULAR",
          severity: "HIGH", source: "finnhub", note: `Q${e.quarter} ${e.year} EPS est ${e.epsEstimate}`,
        });
      }
    } catch (err) {
      console.warn(`[calendar] finnhub ${t} failed: ${(err as Error).message}`);
    }
  }
  finnhubCache = { at: Date.now(), events: out };
  return out;
}

export async function allEvents(tickers: string[]): Promise<CalEvent[]> {
  return [...(await finnhubEarnings(tickers)), ...manualEvents()];
}

/** Events for a ticker within [now - pastMin, now + aheadMin]. */
export function eventsNear(events: CalEvent[], ticker: string, aheadMin: number, pastMin: number, now = Date.now()) {
  return events.filter((e) => {
    if (e.ticker !== ticker && e.ticker !== "*") return false;
    const t = Date.parse(e.time);
    return t >= now - pastMin * 60_000 && t <= now + aheadMin * 60_000;
  });
}

export const nextEvent = (events: CalEvent[], ticker: string, now = Date.now()) =>
  events
    .filter((e) => (e.ticker === ticker || e.ticker === "*") && Date.parse(e.time) > now)
    .sort((a, b) => Date.parse(a.time) - Date.parse(b.time))[0];
