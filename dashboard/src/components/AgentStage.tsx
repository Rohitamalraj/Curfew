"use client";
import { useEffect, useState } from "react";
import { getState } from "@/lib/api";
import { usd } from "@/lib/fmt";

/* eslint-disable @typescript-eslint/no-explicit-any */

// One agent per stock, drawn as a 3D cube next to the Uniswap pool (the pink ring).
// The loop acts out what the real agents do: provide -> widen before earnings -> pull -> redeploy in steps.
const PHASES = [
  { tag: "Market open", doing: "Providing liquidity", range: 110, lift: 0, flow: "in" },
  { tag: "Earnings in 2 min", doing: "Widening the range", range: 210, lift: 0, flow: "" },
  { tag: "Earnings now", doing: "Pulled 80% to safety", range: 210, lift: 70, flow: "out" },
  { tag: "Price settled", doing: "Redeploying in steps", range: 130, lift: 18, flow: "in" },
] as const;

const AGENTS = [
  { ticker: "TSLA", x: 95, y: 120, offset: 0 },
  { ticker: "AMD", x: 315, y: 300, offset: 2 },
];
const POOL = 210;

export default function AgentStage() {
  const [tick, setTick] = useState(0);
  const [st, setSt] = useState<any>(null);
  const [focus, setFocus] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 3200);
    const load = () => getState().then(setSt).catch(() => {});
    load(); const l = setInterval(load, 15000);
    return () => { clearInterval(t); clearInterval(l); };
  }, []);

  const phaseOf = (i: number) => PHASES[(tick + AGENTS[i].offset) % PHASES.length];
  const fleet = (t: string) => st?.fleet?.find((f: any) => f.ticker === t);
  const a = AGENTS[focus], p = phaseOf(focus), f = fleet(a.ticker);

  return (
    <div className="relative">
      {/* card behind, like a stack */}
      <div className="absolute -top-5 left-10 right-6 h-24 rounded-[28px] bg-white border border-line rotate-[2deg]" />
      <div className="relative rounded-[28px] bg-white border border-line shadow-[0_30px_80px_-30px_rgba(19,19,19,.25)] p-5">
        <div className="flex gap-2">
          {AGENTS.map((x, i) => (
            <button key={x.ticker} onClick={() => setFocus(i)}
              className={`flex items-center gap-2 rounded-full pl-2 pr-4 py-2 border transition ${i === focus ? "border-pink bg-pink-soft" : "border-line hover:border-ink/20"}`}>
              <span className="w-8 h-8 rounded-full bg-white border border-line grid place-items-center font-mono text-[11px] font-bold">{x.ticker[0]}</span>
              <span className="font-mono text-sm font-semibold">{x.ticker}</span>
              <span className="text-sm text-muted">{usd(fleet(x.ticker)?.chain?.poolUsd)}</span>
            </button>
          ))}
        </div>

        <div className="stage h-[330px] mt-2">
          <div className="plane">
            <div className="grid-floor" />
            <div className="pool" />
            {AGENTS.map((x, i) => {
              const ph = phaseOf(i);
              const dx = `${x.x - POOL}px`, dy = `${x.y - POOL}px`;
              return (
                <div key={x.ticker} className="slot" style={{ left: 0, top: 0 }}>
                  {ph.flow && [0, 1, 2, 3].map((k) => (
                    <span key={k} className={`flow ${ph.flow === "in" ? "in" : "out"}`}
                      style={{ left: POOL, top: POOL, animationDelay: `${k * 0.4}s`, ["--dx" as string]: dx, ["--dy" as string]: dy }} />
                  ))}
                  <div className="slot" style={{ left: x.x, top: x.y }}>
                    <div className="range" style={{ width: ph.range, height: ph.range }} />
                    <div className="shadow-blob" style={{ transform: `scale(${1 - ph.lift / 140})`, opacity: 1 - ph.lift / 120 }} />
                    <div className="cube" style={{ transform: `translateZ(${ph.lift}px)` }}>
                      <div className="cube-bob" style={{ animationDelay: `${i * 0.8}s` }}>
                        <div className="face n" />
                        <div className="face w" />
                        <div className="face s" />
                        <div className="face e" />
                        <div className="face top">{x.ticker}</div>
                      </div>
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
          <Tile k="Mandate" v={f ? (f.chain.mandate.activeNow ? "🔓 Licensed by ENS" : "🔒 De-risk only") : "…"} />
        </div>
        <p className="eyebrow mt-4 !text-[12px]">Illustration of the agent loop · prices and status live from Robinhood Chain</p>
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
