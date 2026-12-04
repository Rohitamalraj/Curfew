// NYSE session clock (America/New_York). Pure code, no network.
export type Session = "PRE_MARKET" | "REGULAR" | "AFTER_HOURS" | "OVERNIGHT" | "WEEKEND" | "HOLIDAY";

// NYSE full-day holidays and early closes (13:00 ET). Source: NYSE holiday calendar; re-check yearly.
const HOLIDAYS = new Set([
  "2026-01-01", "2026-01-19", "2026-02-16", "2026-04-03", "2026-05-25", "2026-06-19", "2026-07-03",
  "2026-09-07", "2026-11-26", "2026-12-25",
  "2027-01-01", "2027-01-18", "2027-02-15", "2027-03-26", "2027-05-31", "2027-06-18", "2027-07-05",
  "2027-09-06", "2027-11-25", "2027-12-24",
]);
const EARLY_CLOSE = new Set(["2026-11-27", "2026-12-24", "2027-11-26"]);

function nyParts(d: Date) {
  const f = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", weekday: "short", hour12: false,
  });
  const p = Object.fromEntries(f.formatToParts(d).map((x) => [x.type, x.value]));
  const hour = Number(p.hour) % 24;
  return { date: `${p.year}-${p.month}-${p.day}`, weekday: p.weekday as string, minutes: hour * 60 + Number(p.minute) };
}

export function session(d = new Date()): Session {
  const { date, weekday, minutes } = nyParts(d);
  if (weekday === "Sat" || weekday === "Sun") return "WEEKEND";
  if (HOLIDAYS.has(date)) return "HOLIDAY";
  const close = EARLY_CLOSE.has(date) ? 13 * 60 : 16 * 60;
  if (minutes >= 4 * 60 && minutes < 9 * 60 + 30) return "PRE_MARKET";
  if (minutes >= 9 * 60 + 30 && minutes < close) return "REGULAR";
  if (minutes >= close && minutes < 20 * 60) return "AFTER_HOURS";
  return "OVERNIGHT";
}

export const isMarketOpen = (s: Session) => s === "REGULAR";

export function nyTime(d = new Date()) {
  return d.toLocaleString("en-US", { timeZone: "America/New_York", hour: "2-digit", minute: "2-digit", weekday: "short", hour12: false }) + " ET";
}
