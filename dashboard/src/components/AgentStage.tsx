"use client";
import { useEffect, useState } from "react";
import { getState } from "@/lib/api";
import { usd } from "@/lib/fmt";
import Robot from "./Robot";
import StockLogo from "./StockLogo";

/* eslint-disable @typescript-eslint/no-explicit-any */

// The live agents (TSLA, AMD) act out the real loop around the Uniswap pool (pink ring):
// walk in and provide -> raise a shield before earnings (widen) -> step back with the liquidity (pull) -> walk back in (redeploy).
const PHASES = [
  { tag: "Market open", doing: "Providing liquidity", range: 110, dist: 0.45, flow: "in", shield: false },
  { tag: "Earnings in 2 min", doing: "Widening the range", range: 200, dist: 0.6, flow: "", shield: true },
  { tag: "Earnings now", doing: "Pulled 80% to safety", range: 200, dist: 1, flow: "out", shield: true },
  { tag: "Price settled", doing: "Redeploying in steps", range: 130, dist: 0.65, flow: "in", shield: false },
] as const;

const AGENTS = [
  { ticker: "TSLA", hx: 70, hy: 150, offset: 0 },
  { ticker: "AMD", hx: 340, hy: 290, offset: 2 },
];
const MINIS = ["AMZN", "NFLX", "PLTR"];
const POOL = 210;

export default function AgentStage() {
  const [tick, setTick] = useState(0);
  const [st, setSt] = useState<any>(null);
  const [focus, setFocus] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 3400);
    const load = () => getState().then(setSt).catch(() => {});
    load(); const l = setInterval(load, 15000);
    return () => { clearInterval(t); clearInterval(l); };
  }, []);

  const phaseOf = (i: number) => PHASES[(tick + AGENTS[i].offset) % PHASES.length];
  const fleet = (t: string) => st?.fleet?.find((f: any) => f.ticker === t);
  const a = AGENTS[focus], p = phaseOf(focus), f = fleet(a.ticker);

  return (
    <div className="relative">
      <div className="absolute -top-4 left-10 right-6 h-24 rounded-[28px] bg-white border border-line rotate-[2deg]" />
      <div className="relative rounded-[28px] bg-white border border-line shadow-[0_30px_80px_-30px_rgba(19,19,19,.25)] p-5">
        <div className="flex gap-2">
          {AGENTS.map((x, i) => (
            <button key={x.ticker} onClick={() => setFocus(i)}
              className={`flex items-center gap-2 rounded-full pl-1.5 pr-4 py-1.5 border transition ${i === focus ? "border-pink bg-pink-soft" : "border-line hover:border-ink/20"}`}>
              <span className="w-9 h-9 rounded-full bg-white border border-line grid place-items-center"><StockLogo t={x.ticker} size={20} /></span>
              <span className="font-mono text-sm font-semibold">{x.ticker}</span>
              <span className="text-sm text-muted">{usd(fleet(x.ticker)?.chain?.poolUsd)}</span>
            </button>
          ))}
        </div>

        <div className="stage h-[340px] mt-2">
          <div className="plane">
            <div className="grid-floor" />
            <div className="pool" />

            {/* background agents wandering the floor */}
            {MINIS.map((t, i) => (
              <div key={t} className={`slot wander wander-${i}`} style={{ left: POOL, top: POOL }}>
                <div className="billboard"><div className="opacity-70"><Robot t={t} size={44} walking delay={i * 0.3} /></div></div>
              </div>
            ))}

            {AGENTS.map((x, i) => {
              const ph = phaseOf(i);
              const px = POOL + (x.hx - POOL) * ph.dist, py = POOL + (x.hy - POOL) * ph.dist;
              const dx = `${px - POOL}px`, dy = `${py - POOL}px`;
              return (
                <div key={x.ticker} className="slot" style={{ left: 0, top: 0 }}>
                  {ph.flow && [0, 1, 2, 3].map((k) => (
                    <span key={k} className={`flow ${ph.flow === "in" ? "in" : "out"}`}
                      style={{ left: POOL, top: POOL, animationDelay: `${k * 0.4}s`, ["--dx" as string]: dx, ["--dy" as string]: dy }} />
                  ))}
                  <div className="slot agent-move" style={{ left: px, top: py }}>
                    <div className="range" style={{ width: ph.range, height: ph.range }} />
                    <div className="shadow-blob" />
                    <div className="billboard">
                      <Robot t={x.ticker} size={84} walking={ph.flow !== ""} shield={ph.shield} delay={i * 0.5} />
                      <div className="agent-tag">{x.ticker.toLowerCase()}.curfew.eth</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="absolute left-4 top-3 eyebrow flex items-center gap-2">
            <i className="live-dot inline-block w-2 h-2 rounded-full bg-pink" /> {a.ticker.toLowerCase()}.curfew.eth · {p.tag}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <Tile k="Doing now" v={p.doing} />
          <Tile k="Status (live)" v={f ? (f.ens.records["curfew.status"] ?? f.agent?.status ?? "–") : "…"} />
          <Tile k="Mandate" v={f ? (f.chain.mandate.activeNow ? "Licensed by ENS" : "De-risk only") : "…"} />
        </div>
        <p className="eyebrow mt-4 !text-[12px]">Illustration of the agent loop · TSLA and AMD prices and status live from Robinhood Chain</p>
      </div>
    </div>
  );
}

const Tile = ({ k, v }: { k: string; v: string }) => (
  <div className="rounded-2xl bg-surface px-4 py-3 min-w-0">
    <div className="eyebrow !text-[12px]">{k}</div>
    <div className="text-[14px] font-medium leading-snug mt-0.5">{v}</div>
  </div>
);
