"use client";
import { usd, ago } from "@/lib/fmt";
import { MODES, modeOf, stepOf, iconFor, STATUS_CHIP, type Fleet } from "@/lib/fleet";
import { ExternalLink, Waves, MoveHorizontal, ArrowDownToLine, ArrowUpFromLine, ChevronRight } from "lucide-react";

export const Ext = () => <ExternalLink size={12} className="inline -mt-0.5 ml-0.5" />;

/* eslint-disable @typescript-eslint/no-explicit-any */

export const Card = ({ title, sub, right, children, className = "" }: { title?: string; sub?: string; right?: React.ReactNode; children: React.ReactNode; className?: string }) => (
  <section className={`rounded-[22px] bg-white border border-line p-6 ${className}`}>
    {(title || right) && (
      <div className="flex items-start justify-between gap-4 mb-5">
        <div>{title && <h3 className="text-[17px] font-semibold">{title}</h3>}{sub && <p className="text-[13px] text-muted mt-0.5">{sub}</p>}</div>
        {right}
      </div>
    )}
    {children}
  </section>
);

export function ModeChip({ f }: { f: Fleet }) {
  const m = MODES[modeOf(f)];
  return <span className={`inline-flex items-center gap-1.5 text-[12px] font-semibold px-2.5 py-1 rounded-full ${m.chip}`}><i className={`w-1.5 h-1.5 rounded-full ${m.dot}`} />{m.label}</span>;
}

/** Where the money is: in the pool (at risk) vs in the vault (safe). */
export function MoneySplit({ f, compact = false }: { f: Fleet; compact?: boolean }) {
  const total = f.curfewHoldings.valueUsd || 0, pool = Math.min(f.chain.position.valueUsd ?? 0, total), safe = total - pool;
  const p = total ? (pool / total) * 100 : 0;
  return (
    <div>
      <div className="flex justify-between text-[13px] mb-2">
        <span><i className="inline-block w-2.5 h-2.5 rounded-sm bg-pink mr-1.5" />In the pool <b className="ml-1">{usd(pool, 0)}</b></span>
        <span>Safe in vault <b className="ml-1">{usd(safe, 0)}</b><i className="inline-block w-2.5 h-2.5 rounded-sm bg-surface-2 border border-line ml-1.5" /></span>
      </div>
      <div className={`${compact ? "h-2.5" : "h-4"} rounded-full bg-surface-2 overflow-hidden`}>
        <div className="h-full rounded-full bg-gradient-to-r from-pink to-[#ff8ad9] transition-all duration-1000" style={{ width: `${Math.max(p, 1.5)}%` }} />
      </div>
      {!compact && <div className="text-[12px] text-muted mt-1.5">{p.toFixed(1)}% of {usd(total, 0)} is exposed to traders right now</div>}
    </div>
  );
}

/** A price ruler: both LP ranges as bands, with the pool and the 24/7 reference price as markers. */
export function RangeRuler({ f }: { f: Fleet }) {
  const c = f.chain.position, p = f.passive;
  const vals = [c.lowerUsd, c.upperUsd, p?.lowerUsd, p?.upperUsd, f.chain.poolUsd, f.chain.ref].filter((v: any) => v && isFinite(v));
  const lo = Math.min(...vals) * 0.97, hi = Math.max(...vals) * 1.03;
  const x = (v: number) => `${((v - lo) / (hi - lo)) * 100}%`;
  const w = (a: number, b: number) => `${((b - a) / (hi - lo)) * 100}%`;
  const has = (c.valueUsd ?? 0) > 0.5 && c.lowerUsd;
  return (
    <div className="relative pt-8 pb-8">
      {/* markers */}
      {[{ v: f.chain.ref, l: "Real price (24/7)", c: "bg-ink" }, { v: f.chain.poolUsd, l: "Pool price", c: "bg-pink" }].map((m, i) => (
        <div key={m.l} className="absolute top-0 bottom-0 z-10" style={{ left: x(m.v) }}>
          <div className={`absolute ${i ? "bottom-0" : "top-0"} -translate-x-1/2 whitespace-nowrap text-[11px] font-mono px-1.5 py-0.5 rounded ${i ? "bg-pink-soft text-pink" : "bg-ink text-white"}`}>{m.l} {usd(m.v)}</div>
          <div className={`absolute top-6 bottom-6 w-[2px] -translate-x-1/2 ${m.c}`} />
        </div>
      ))}
      <div className="space-y-3">
        <Row label="Curfew agent">
          {has ? <div className="absolute inset-y-0 rounded-lg bg-pink/20 border-2 border-pink transition-all duration-1000" style={{ left: x(c.lowerUsd), width: w(c.lowerUsd, c.upperUsd) }} />
            : <div className="absolute inset-0 grid place-items-center text-[12px] text-muted">No range: liquidity pulled out</div>}
        </Row>
        <Row label="Passive LP">
          {p?.lowerUsd && <div className="absolute inset-y-0 rounded-lg bg-surface-2 border-2 border-[#c8c8c8]" style={{ left: x(p.lowerUsd), width: w(p.lowerUsd, p.upperUsd) }} />}
        </Row>
      </div>
      <div className="flex justify-between text-[11px] font-mono text-muted mt-2"><span>{usd(lo, 0)}</span><span>{usd(hi, 0)}</span></div>
    </div>
  );
}
const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex items-center gap-3"><div className="w-28 shrink-0 text-[13px] text-muted">{label}</div><div className="relative flex-1 h-9 rounded-lg bg-surface">{children}</div></div>
);

const STEPS = [
  { t: "Provide", d: "Liquidity in the pool, earning fees", I: Waves },
  { t: "Widen", d: "Risk ahead: stretch the range", I: MoveHorizontal },
  { t: "Pull", d: "Take liquidity back to the vault", I: ArrowDownToLine },
  { t: "Redeploy", d: "Calm again: return in steps", I: ArrowUpFromLine },
];
export function Lifecycle({ f }: { f: Fleet }) {
  const cur = stepOf(f), revoked = modeOf(f) === "revoked";
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
      {STEPS.map((s, i) => {
        const on = i === cur;
        return (
          <div key={s.t} className={`relative rounded-2xl p-4 border transition ${on ? "border-pink bg-pink-soft" : "border-line bg-white"}`}>
            <div className="flex items-center gap-2">
              <span className={`w-7 h-7 rounded-full grid place-items-center ${on ? "bg-pink text-white" : "bg-surface-2 text-muted"}`}><s.I size={14} strokeWidth={2.4} /></span>
              <span className={`font-semibold ${on ? "" : "text-ink/60"}`}>{s.t}</span>
              {on && <i className="ml-auto w-2 h-2 rounded-full bg-pink live-dot" />}
            </div>
            <p className="text-[12px] text-muted mt-2 leading-snug">{s.d}</p>
            {on && revoked && i === 2 && <p className="text-[12px] text-neg mt-1 font-medium">License revoked: redeploy blocked</p>}
            {i < 3 && <ChevronRight size={14} className="hidden md:block absolute -right-[11px] top-1/2 -translate-y-1/2 z-10 text-muted bg-surface rounded-full" />}
          </div>
        );
      })}
    </div>
  );
}

export function DecisionFeed({ actions, limit = 30, showTicker = false }: { actions: any[]; limit?: number; showTicker?: boolean }) {
  return (
    <ol className="relative">
      <div className="absolute left-[17px] top-2 bottom-2 w-px bg-line" />
      {actions.slice(0, limit).map((a, i) => {
        const Icon = iconFor(a.action);
        return (
        <li key={i} className="relative flex gap-4 pb-5 last:pb-0">
          <span className="relative z-10 w-9 h-9 shrink-0 rounded-full bg-white border border-line grid place-items-center text-pink"><Icon size={16} strokeWidth={2.2} /></span>
          <div className="min-w-0 flex-1 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium capitalize">{a.action.replaceAll("_", " ").toLowerCase()}</span>
              <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${STATUS_CHIP[a.status] ?? "bg-surface-2"}`}>{a.status}</span>
              {showTicker && <span className="font-mono text-[11px] text-muted">{a.ticker}</span>}
              <span className="text-[12px] text-muted ml-auto">{a.source} · {ago(a.at)}</span>
            </div>
            <p className="text-[14px] text-ink/75 mt-1 leading-relaxed">{a.reason}</p>
            {a.error && <p className="text-[12px] text-neg mt-1 line-clamp-2">{a.error}</p>}
            {a.url && <a href={a.url} target="_blank" rel="noreferrer" className="inline-block text-[13px] font-medium text-pink hover:underline mt-1">View transaction <Ext /></a>}
          </div>
        </li>
        );
      })}
    </ol>
  );
}

const money = (n: number) => `${n < 0 ? "−" : "+"}${usd(Math.abs(n), 2)}`;

/** Curfew LP vs passive LP in the same pool: exposure and loss to informed traders, normalized per $1,000. */
export function PnLCompare({ f }: { f: Fleet }) {
  const p = f.pnl;
  if (!p?.curfew || !p?.passive) return (
    <Card title="Curfew LP vs passive LP"><p className="text-muted">No comparison yet. Press “Reset P&L baseline” on the Try-to-break-it page to start one.</p></Card>
  );
  const side = (k: "curfew" | "passive") => {
    const x = p[k], loss = x.value - x.hodl, per1k = x.hodl ? (loss / x.hodl) * 1000 : 0;
    const exposed = k === "curfew" ? (f.chain.position.valueUsd ?? 0) / (f.curfewHoldings.valueUsd || 1) : 1;
    return { loss, per1k, pct: x.vsHodlPct, exposed, value: x.value };
  };
  const c = side("curfew"), q = side("passive");
  const exposureX = c.exposed > 0 ? q.exposed / c.exposed : Infinity;

  return (
    <Card title="Curfew LP vs passive LP" sub={`Same Uniswap pool, measured since ${new Date(p.since).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}`}>
      <div className="rounded-2xl bg-pink-soft p-5 flex flex-wrap items-end gap-x-8 gap-y-4">
        <div>
          <div className="eyebrow !text-[11px]">EXPOSED TO TRADERS RIGHT NOW</div>
          <div className="display text-[40px] leading-tight mt-1">
            {isFinite(exposureX) ? <>Curfew has <em>{exposureX.toFixed(exposureX >= 10 ? 0 : 1)}× less</em> money in the pool</> : <>Curfew has <em>nothing</em> in the pool</>}
          </div>
          <div className="text-[14px] text-muted mt-1">
            {usd(f.chain.position.valueUsd ?? 0, 0)} of {usd(f.curfewHoldings.valueUsd, 0)} ({(c.exposed * 100).toFixed(c.exposed < 0.1 ? 1 : 0)}%) vs the passive LP&apos;s {usd(q.value, 0)} (100%)
          </div>
        </div>
        <div className="ml-auto text-right">
          <div className="eyebrow !text-[11px]">RESULT VS JUST HOLDING, PER $1,000</div>
          <div className="text-[15px] mt-1"><span className="text-muted">Curfew</span> <b className={c.per1k < 0 ? "text-neg" : "text-pos"}>{money(c.per1k)}</b>
            <span className="text-muted ml-4">Passive</span> <b className={q.per1k < 0 ? "text-neg" : "text-pos"}>{money(q.per1k)}</b></div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4 mt-4">
        {([["Curfew agent", c, true], ["Passive LP (control)", q, false]] as const).map(([name, s, mine]) => (
          <div key={name} className={`rounded-2xl border p-5 ${mine ? "border-pink" : "border-line"}`}>
            <div className="flex items-center justify-between"><span className="font-semibold">{name}</span><span className="text-[13px] text-muted">value {usd(s.value, 0)}</span></div>
            <div className="mt-4">
              <div className="flex justify-between text-[13px]"><span className="text-muted">Share of money in the pool</span><b>{(s.exposed * 100).toFixed(s.exposed < 0.1 ? 1 : 0)}%</b></div>
              <div className="h-3 rounded-full bg-surface-2 mt-2 overflow-hidden"><div className={`h-full rounded-full transition-all duration-1000 ${mine ? "bg-pink" : "bg-[#b5b5b5]"}`} style={{ width: `${Math.max(s.exposed * 100, 1.5)}%` }} /></div>
            </div>
            <div className="mt-4 flex justify-between text-[13px]">
              <span className="text-muted">Result vs holding</span>
              <span><b className={s.per1k < 0 ? "text-neg" : "text-pos"}>{money(s.per1k)} / $1k</b> <span className="text-muted">({money(s.loss)} total)</span></span>
            </div>
          </div>
        ))}
      </div>
      <p className="text-[13px] text-muted mt-4">
        Why exposure is the number to watch: LPs lose when the real price moves and the pool lags (nights, weekends, earnings),
        because traders buy cheap from them. A passive LP is always 100% exposed to that. Curfew pulls most of its money out
        before those moments. The result vs holding can be positive in calm periods, when trades push the pool away from the
        real price; fees are excluded for both.
      </p>
    </Card>
  );
}
