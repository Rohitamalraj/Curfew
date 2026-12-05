"use client";
import { useEffect, useState } from "react";
import { getState } from "@/lib/api";
import { usd } from "@/lib/fmt";

/* eslint-disable @typescript-eslint/no-explicit-any */

/** Live strip under the hero: reference vs pool per agent. */
export function PriceStrip() {
  const st = useLive();
  const f = st?.fleet ?? [];
  return (
    <div className="relative border-t border-line bg-white">
      <div className="max-w-[1280px] mx-auto px-5 md:px-10 py-4 flex flex-wrap items-center gap-x-10 gap-y-2 eyebrow">
        <span className="flex items-center gap-2"><i className="w-2 h-2 rounded-full bg-pos live-dot" /> LIVE · {st?.nyTime ?? "…"} · {st ? st.session.replace("_", " ").toLowerCase() : ""}</span>
        {f.map((x: any) => (
          <span key={x.ticker} className="flex gap-3">
            <b className="text-ink">{x.ticker}</b>
            <span>ref {usd(x.chain.ref)}</span>
            <span>pool {usd(x.chain.poolUsd)}</span>
            <span className="text-pink">{x.chain.divergenceBps.toFixed(0)} bps</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/** Each agent's latest decision, quoted. */
export function AgentCards() {
  const st = useLive();
  const f = st?.fleet ?? [];
  return (
    <div className="grid md:grid-cols-2 gap-5">
      {(f.length ? f : [null, null]).map((x: any, i: number) => {
        const last = x?.actions?.find((a: any) => a.status === "EXECUTED" || a.status === "REJECTED");
        return (
          <div key={i} className={`rounded-[24px] border border-line p-8 min-h-[300px] flex flex-col justify-between ${i === 0 ? "bg-pink-soft" : "bg-white"}`}>
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-sm font-semibold">{x?.ens?.name ?? "loading…"}</span>
                {last && <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${last.status === "REJECTED" ? "bg-neg/10 text-neg" : "bg-pink text-white"}`}>{last.status}</span>}
              </div>
              <p className="display text-[30px] md:text-[34px] leading-[1.1] mt-5">
                “{last?.reason ?? "Reading the calendar, the 24/7 reference price and the pool…"}”
              </p>
            </div>
            <div className="flex items-end justify-between mt-8 text-sm">
              <div className="text-muted">
                <div className="capitalize">{last ? last.action.replaceAll("_", " ").toLowerCase() : "–"}</div>
                <div className="text-ink font-medium">In position: {usd(x?.chain?.position?.valueUsd, 0)}</div>
              </div>
              {last?.url && <a href={last.url} target="_blank" rel="noreferrer" className="font-medium text-pink hover:underline">View tx ↗</a>}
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
