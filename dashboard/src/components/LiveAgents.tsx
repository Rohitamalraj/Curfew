"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { getState } from "@/lib/api";
import { usd } from "@/lib/fmt";

/* eslint-disable @typescript-eslint/no-explicit-any */

/** Live "phone" card for the hero: the fleet as the API sees it right now. */
export function HeroDevice() {
  const st = useLive();
  const f = st?.fleet ?? [];
  return (
    <div className="relative w-[300px] md:w-[340px] rounded-[44px] bg-ink p-3 shadow-2xl rotate-[-4deg]">
      <div className="rounded-[34px] bg-white overflow-hidden">
        <div className="flex justify-between items-center px-6 pt-4 text-xs font-semibold"><span>{st?.nyTime?.split(" ")[1] ?? "9:41"} ET</span><span className="w-20 h-5 rounded-full bg-ink" /><span>46630</span></div>
        <div className="px-6 pt-5 pb-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted">Your fleet</span>
            <span className="text-[11px] font-semibold rounded-full bg-lime/40 text-forest px-2 py-0.5 flex items-center gap-1">
              <i className="live-dot inline-block w-1.5 h-1.5 rounded-full bg-pos" /> live
            </span>
          </div>
          <div>
            <div className="text-xs text-muted">Liquidity under management</div>
            <div className="display text-[44px] text-forest">{st ? usd(f.reduce((s: number, x: any) => s + (x.curfewHoldings?.valueUsd ?? 0), 0), 0) : "$—"}</div>
          </div>
          {(f.length ? f : [null, null]).map((x: any, i: number) => (
            <div key={i} className="rounded-2xl bg-sage-2 p-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[13px] font-semibold text-forest">{x?.ens?.name ?? "…"}</span>
                <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${x?.chain?.mandate?.activeNow === false ? "bg-neg/10 text-neg" : "bg-lime text-forest"}`}>
                  {x?.chain?.mandate?.activeNow === false ? "revoked" : "licensed"}
                </span>
              </div>
              <div className="text-[13px] text-ink mt-1 truncate">{x ? (x.ens.records["curfew.status"] ?? x.agent?.status ?? "–") : "Loading…"}</div>
              <div className="flex justify-between text-xs text-muted mt-1">
                <span>pool {usd(x?.chain?.poolUsd)}</span><span>{x ? `${x.chain.divergenceBps.toFixed(0)} bps off ref` : ""}</span>
              </div>
            </div>
          ))}
          <Link href="/app" className="btn btn-lime w-full">Watch them work</Link>
        </div>
      </div>
    </div>
  );
}

/** Two agent "story" cards, Wise-testimonial style. */
export function AgentCards() {
  const st = useLive();
  const f = st?.fleet ?? [];
  const tones = ["bg-lime text-forest", "bg-forest text-lime"];
  return (
    <div className="grid md:grid-cols-2 gap-5">
      {(f.length ? f : [null, null]).map((x: any, i: number) => {
        const last = x?.actions?.find((a: any) => a.status === "EXECUTED" || a.status === "REJECTED");
        return (
          <div key={i} className={`rounded-[32px] p-8 min-h-[320px] flex flex-col justify-between ${tones[i % 2]}`}>
            <div>
              <div className="font-mono text-sm opacity-70">{x?.ens?.name ?? "loading…"}</div>
              <p className="text-2xl md:text-[28px] font-semibold leading-tight mt-4">
                “{last?.reason ?? "Reading the calendar, the 24/7 reference price and the pool…"}”
              </p>
            </div>
            <div className="flex items-end justify-between mt-8 text-sm">
              <div>
                <div className="opacity-70">{last ? `${last.action.replaceAll("_", " ").toLowerCase()} · ${last.status.toLowerCase()}` : "–"}</div>
                <div className="font-semibold">In position: {usd(x?.chain?.position?.valueUsd, 0)}</div>
              </div>
              {last?.url && <a href={last.url} target="_blank" rel="noreferrer" className="underline font-semibold">View tx ↗</a>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function useLive() {
  const [st, setSt] = useState<any>(null);
  useEffect(() => {
    let on = true;
    const go = () => getState().then((s) => on && setSt(s)).catch(() => {});
    go(); const i = setInterval(go, 10000);
    return () => { on = false; clearInterval(i); };
  }, []);
  return st;
}
