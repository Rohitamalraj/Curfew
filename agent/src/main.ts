// Curfew agent: one decision loop per ticker (a fleet, not a swarm: same code, no chatter).
//
//   every loop:
//     read chain + Hyperliquid reference + calendar
//     issuer paused?               -> hold, report
//     divergence / reference jump  -> EMERGENCY PULL (plain code, never waits for the LLM)
//     event within preEventMin     -> LLM sizes widen/pull -> policy validator -> Bloxchain
//     injected headline            -> LLM, de-risk only
//     market closed, nothing due   -> code widens to the "closed" width
//     after the event, settled     -> LLM sizes redeploy: small now (instant), full size held for the owner
import fs from "node:fs";
import path from "node:path";
import { TICKERS, CFG, tickerCfg, type TickerCfg } from "./config.js";
import { readChain, type ChainState } from "./chain.js";
import { session, isMarketOpen, nyTime, type Session } from "./clock.js";
import { allEvents, eventsNear, nextEvent, type CalEvent } from "./calendar.js";
import { referencePrices, recentJumpBps, divergenceBps } from "./prices.js";
import { decide, type Trigger } from "./llm.js";
import { validate, type Plan } from "./policy.js";
import { execute, postReference } from "./executor.js";
import { logAction, writeStatus, takeHeadlines, DATA_DIR } from "./log.js";
import { publish } from "./ens.js";

type Mode = "NORMAL" | "DERISKED" | "EMERGENCY";
interface TState { mode: Mode; eventId?: string; eventTime?: string; eventLabel?: string; heldPending?: boolean; heldAt?: number; retryAfter?: number }

const STATE_FILE = path.join(DATA_DIR, "state.json");
const state: Record<string, TState> = (() => { try { return JSON.parse(fs.readFileSync(STATE_FILE, "utf8")); } catch { return {}; } })();
const HELD_TTL_MS = 30 * 60_000;
const save = () => fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));

async function runPlans(c: TickerCfg, plans: Plan[], reason: string, source: "code" | "llm") {
  let ok = true;
  for (const p of plans) ok = (await execute(c, p, reason, source)) && ok;
  return ok;
}

function context(c: TickerCfg, s: ChainState, ref: number, sess: Session, events: CalEvent[], extra: Record<string, unknown> = {}) {
  return {
    ticker: c.ticker,
    nyTime: nyTime(),
    session: sess,
    referencePriceUsd: ref,
    poolPriceUsd: +s.poolUsd.toFixed(4),
    divergenceBps: +divergenceBps(s.poolUsd, ref).toFixed(1),
    referenceMove5mBps: +recentJumpBps(c.ticker, 300).toFixed(1),
    position: {
      valueUsd: +s.positionValueUsd.toFixed(2),
      rangeWidthTicks: s.liquidity > 0n ? s.tickUpper - s.tickLower : 0,
      hasLiquidity: s.liquidity > 0n,
    },
    vaultFunds: {
      // everything the agent manages: position + idle tokens in the vault, at the reference price
      totalUsd: +(s.positionValueUsd + (Number(s.idleStock) / 1e18) * ref + Number(s.idleUsdc) / 1e6).toFixed(2),
      idleUsd: +((Number(s.idleStock) / 1e18) * ref + Number(s.idleUsdc) / 1e6).toFixed(2),
    },
    limits: {
      instantRedeployCapUsd: Number(s.mandate.maxRedeploySmall) / 1e6,
      heldRedeployCapUsd: Number(s.mandate.maxRedeployLarge) / 1e6,
      minWidthTicks: s.mandate.minWidthTicks,
      maxWidthTicks: s.mandate.maxWidthTicks,
    },
    events: events.map((e) => ({ type: e.type, time: e.time, severity: e.severity, note: e.note })),
    ...extra,
  };
}

/** Returns true only if at least one plan executed successfully. */
async function llmStep(c: TickerCfg, trigger: Trigger, s: ChainState, ctx: Record<string, unknown>) {
  const st = state[c.ticker];
  if (st.retryAfter && Date.now() < st.retryAfter) return false;
  try {
    const d = await decide(trigger, ctx);
    const v = validate(d, trigger, s, c);
    for (const r of v.rejected) logAction({ ticker: c.ticker, action: d.action, status: "REJECTED", source: "policy", reason: `${d.reason} | policy: ${r}` });
    if (!v.plans.length) {
      if (d.action === "NONE") logAction({ ticker: c.ticker, action: "NONE", status: "DECIDED", source: "llm", reason: d.reason });
      return false;
    }
    // One open held request per vault. After HELD_TTL it is treated as stale (sized for old prices) and may be re-filed.
    const heldOpen = st.heldPending && Date.now() - (st.heldAt ?? 0) < HELD_TTL_MS;
    const plans = v.plans.filter((p) => !(p.kind === "REDEPLOY_LARGE" && heldOpen));
    const ok = await runPlans(c, plans, d.reason, "llm");
    if (plans.some((p) => p.kind === "REDEPLOY_LARGE")) Object.assign(st, { heldPending: true, heldAt: Date.now() });
    if (!ok) st.retryAfter = Date.now() + 5 * 60_000;
    return ok;
  } catch (e) {
    console.warn(`  [llm] ${c.ticker} ${trigger}: ${(e as Error).message}`);
    st.retryAfter = Date.now() + 2 * 60_000;
    return false;
  }
}

async function tickOnce(c: TickerCfg, refs: Record<string, number>, events: CalEvent[]) {
  const st = (state[c.ticker] ??= { mode: "NORMAL" });
  const ref = refs[c.ticker];
  if (!ref) throw new Error(`no reference price for ${c.ticker}`);
  const s = await readChain(c);
  const sess = session();
  const div = divergenceBps(s.poolUsd, ref);
  const jump = recentJumpBps(c.ticker, CFG.jumpWindowSec);
  const hasPos = s.liquidity > 0n;
  const soon = eventsNear(events, c.ticker, CFG.preEventMin, 0);
  const recent = eventsNear(events, c.ticker, 0, CFG.postEventMin);

  let label = "";
  if (s.paused) {
    label = "ISSUER PAUSED";
  } else if (hasPos && (div >= CFG.emergencyBps || jump >= CFG.jumpBps)) {
    // ---------------------------------------------------------------- emergency: plain code
    const why = div >= CFG.emergencyBps
      ? `Emergency pull: pool price $${s.poolUsd.toFixed(2)} is ${(div / 100).toFixed(2)}% away from the live reference $${ref.toFixed(2)}.`
      : `Emergency pull: the reference price moved ${(jump / 100).toFixed(2)}% in the last ${CFG.jumpWindowSec / 60} minutes.`;
    await runPlans(c, [{ kind: "EMERGENCY_PULL" }], why, "code");
    st.mode = "EMERGENCY";
  } else if (soon.length && hasPos && st.mode === "NORMAL") {
    // ---------------------------------------------------------------- pre-event de-risk
    const ev = soon[0];
    const ok = await llmStep(c, "PRE_EVENT", s, context(c, s, ref, sess, soon));
    if (ok) Object.assign(st, { mode: "DERISKED", eventId: ev.id, eventTime: ev.time, eventLabel: `${c.ticker} ${ev.type.toLowerCase()}` });
  } else {
    const headlines = takeHeadlines(c.ticker);
    if (headlines.length && hasPos) {
      // ---------------------------------------------------------------- untrusted text: de-risk only
      const ok = await llmStep(c, "HEADLINE", s, context(c, s, ref, sess, soon, { headlines }));
      if (ok && st.mode === "NORMAL") Object.assign(st, { mode: "DERISKED", eventTime: new Date().toISOString(), eventLabel: "headline" });
    } else if (st.mode === "NORMAL" && hasPos && !isMarketOpen(sess) && s.tickUpper - s.tickLower < CFG.closedMinWidthTicks) {
      // ---------------------------------------------------------------- market closed: moderately wider
      const ok = await runPlans(c, validate({ action: "WIDEN", params: { widthTicks: CFG.closedMinWidthTicks }, reason: "x", confidence: 1 }, "PRE_EVENT", s, c).plans,
        `Market is ${sess.toLowerCase().replace("_", " ")}: widening the range so stale off-hours prices can't drain it.`, "code");
      void ok;
    } else if ((st.mode !== "NORMAL" || !hasPos) && !soon.length && !recent.length && s.mandateActive
      && div < s.mandate.maxDeviationBps && jump < CFG.jumpBps / 2
      && Date.now() / 1000 >= s.lastDeRiskAt + s.mandate.cooldownSec) {
      // ---------------------------------------------------------------- settled: redeploy in steps
      await postReference(c, ref);
      const ok = await llmStep(c, hasPos ? "POST_EVENT" : "IDLE_REDEPLOY", s, context(c, s, ref, sess, [], {
        lastEvent: st.eventLabel ?? null, idle: { stock: Number(s.idleStock) / 1e18, usdc: Number(s.idleUsdc) / 1e6 },
      }));
      if (ok) Object.assign(st, { mode: "NORMAL", eventId: undefined, eventLabel: undefined });
    }
  }

  // ---------------------------------------------------------------- status (dashboard + ENS curfew.status/report)
  const after = await readChain(c).catch(() => s);
  if (!label) {
    if (!after.mandateActive) label = "MANDATE INACTIVE (de-risk only)";
    else if (st.mode === "EMERGENCY") label = "PULLED (price divergence)";
    else if (st.mode === "DERISKED") {
      const until = st.eventTime ? nyTime(new Date(Date.parse(st.eventTime) + CFG.postEventMin * 60_000)) : "";
      label = `WIDENED until ${until} (${st.eventLabel})`;
    } else label = after.liquidity > 0n ? (isMarketOpen(sess) ? "ACTIVE" : `ACTIVE, wide (${sess.toLowerCase()})`) : "IDLE";
  }
  // Held request executed (owner approved): position is now above the instant cap.
  if (st.heldPending && after.positionValueUsd > (Number(after.mandate.maxRedeploySmall) / 1e6) * 1.05) st.heldPending = false;
  const nx = nextEvent(events, c.ticker);
  writeStatus(c.ticker, {
    status: label, mode: st.mode, session: sess, ref, pool: after.poolUsd, divergenceBps: div,
    positionValueUsd: after.positionValueUsd, range: [after.tickLower, after.tickUpper], liquidity: after.liquidity,
    mandateActive: after.mandateActive, heldPending: !!st.heldPending,
    nextEvent: nx ? { type: nx.type, time: nx.time, note: nx.note } : null,
  });
  publish(c.ticker, label, after.positionValueUsd);
  console.log(`${c.ticker.padEnd(5)} ${sess.padEnd(11)} ref $${ref.toFixed(2)} pool $${after.poolUsd.toFixed(2)} div ${div.toFixed(0)}bps  pos $${after.positionValueUsd.toFixed(0)}  ${label}`);
  save();
}

export async function loop() {
  const cfgs = TICKERS.map(tickerCfg);
  console.log(`Curfew agent: ${TICKERS.join(", ")}  loop ${CFG.loopSec}s${CFG.dryRun ? "  (DRY RUN: nothing is sent)" : ""}`);
  const once = process.argv.includes("--once");
  for (;;) {
    try {
      const [refs, events] = await Promise.all([referencePrices(), allEvents(TICKERS)]);
      for (const c of cfgs) {
        try { await tickOnce(c, refs, events); }
        catch (e) { console.error(`${c.ticker} loop error: ${(e as Error).message}`); }
      }
    } catch (e) {
      console.error(`loop error: ${(e as Error).message}`);
    }
    if (once) break;
    await new Promise((r) => setTimeout(r, CFG.loopSec * 1000));
  }
}

if (process.argv[1]?.endsWith("main.ts")) loop();
