// Curfew backend: runs the fleet (agent loop, fast-path relayer, arb bot) and serves the dashboard API.
//   npx tsx src/server.ts            PORT=8787  WORKERS=agent,relayer,arb (default all)  JUDGE_TOKEN=optional
import http from "node:http";
import { buildState } from "./state.js";
import * as J from "./judge.js";
import { loop as agentLoop } from "./main.js";
import { startRelayer } from "./relayer.js";
import { startArb } from "./arbbot.js";
import { record, history } from "./history.js";

const PORT = Number(process.env.PORT ?? 8787);
const WORKERS = (process.env.WORKERS ?? "agent,relayer,arb").split(",").map((s) => s.trim());
const ORIGIN = process.env.CORS_ORIGIN ?? "*";

const actions: Record<string, (b: any) => Promise<any>> = {
  event: J.scheduleEvent, headline: J.injectHeadline, approve: J.approve, revoke: J.revoke, restore: J.restore,
  "agent-edit-policy": J.agentEditsPolicy, "transfer-attempt": J.transferAttempt, trade: J.trade, baseline: J.baseline,
};
// Per-action cooldowns keep a public demo from being drained (seconds).
const COOLDOWN: Record<string, number> = { trade: 20, revoke: 30, restore: 60, "agent-edit-policy": 20, "transfer-attempt": 20, event: 10, headline: 10, approve: 10, baseline: 10 };
const lastAt: Record<string, number> = {};

const json = (res: http.ServerResponse, code: number, body: unknown) => {
  res.writeHead(code, { "Content-Type": "application/json", "Access-Control-Allow-Origin": ORIGIN, "Access-Control-Allow-Headers": "content-type, x-judge-token", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" });
  res.end(JSON.stringify(body, (_, v) => (typeof v === "bigint" ? v.toString() : v)));
};
const readBody = (req: http.IncomingMessage) => new Promise<any>((ok) => {
  let s = ""; req.on("data", (d) => { s += d; if (s.length > 10_000) req.destroy(); });
  req.on("end", () => { try { ok(JSON.parse(s || "{}")); } catch { ok({}); } });
});

http.createServer(async (req, res) => {
  try {
    if (req.method === "OPTIONS") return json(res, 204, {});
    const url = new URL(req.url ?? "/", "http://x");
    if (req.method === "GET" && url.pathname === "/api/health") return json(res, 200, { ok: true, workers: WORKERS });
    if (req.method === "GET" && url.pathname === "/api/state") return json(res, 200, await buildState());
    if (req.method === "GET" && url.pathname === "/api/history") return json(res, 200, history(url.searchParams.get("ticker") ?? ""));
    const m = url.pathname.match(/^\/api\/judge\/([a-z-]+)$/);
    if (req.method === "POST" && m && actions[m[1]]) {
      if (process.env.JUDGE_TOKEN && req.headers["x-judge-token"] !== process.env.JUDGE_TOKEN) return json(res, 401, { error: "judge token required" });
      const body = await readBody(req);
      const k = `${m[1]}:${body.ticker ?? ""}`;
      const wait = (lastAt[k] ?? 0) + (COOLDOWN[m[1]] ?? 10) * 1000 - Date.now();
      if (wait > 0) return json(res, 429, { error: `cooldown: try again in ${Math.ceil(wait / 1000)}s` });
      lastAt[k] = Date.now();
      console.log(`judge ${m[1]} ${JSON.stringify(body).slice(0, 200)}`);
      return json(res, 200, await actions[m[1]](body));
    }
    json(res, 404, { error: "not found" });
  } catch (e) {
    const msg = (e as Error).message ?? String(e);
    json(res, e instanceof J.JudgeError ? 400 : 500, { error: msg.slice(0, 400) });
  }
}).listen(PORT, () => console.log(`curfew api on :${PORT}  workers: ${WORKERS.join(", ")}`));

const supervise = (name: string, fn: () => Promise<unknown>) => {
  const run = () => fn().catch((e) => console.error(`${name} crashed: ${(e as Error).message}`)).finally(() => setTimeout(run, 10_000));
  run();
};
if (WORKERS.includes("agent")) supervise("agent", () => agentLoop());
if (WORKERS.includes("relayer")) supervise("relayer", () => startRelayer());
if (WORKERS.includes("arb")) supervise("arb", () => startArb());

const sample = () => buildState(true).then(record).catch((e) => console.error(`history: ${(e as Error).message.slice(0, 120)}`));
sample();
setInterval(sample, 20_000);
