"use client";
import Link from "next/link";
import { useFleet, sayOf, MODES } from "@/lib/fleet";
import { usd } from "@/lib/fmt";
import AgentAvatar from "@/components/app/AgentAvatar";
import { ArrowRight, Wallet, Waves, Vault, Clock } from "lucide-react";
import StockLogo from "@/components/StockLogo";
import { Card, ModeChip, MoneySplit, DecisionFeed } from "@/components/app/Visuals";

/* eslint-disable @typescript-eslint/no-explicit-any */

export default function Overview() {
  const { st } = useFleet();
  const fleet: any[] = st.fleet;
  const total = fleet.reduce((s, f) => s + f.curfewHoldings.valueUsd, 0);
  const inPool = fleet.reduce((s, f) => s + (f.chain.position.valueUsd ?? 0), 0);
  const held = fleet.reduce((s, f) => s + f.pendingHeld.length, 0);
  const all = fleet.flatMap((f) => f.actions).sort((a, b) => Date.parse(b.at) - Date.parse(a.at));

  return (
    <div className="space-y-6">
      <div>
        <div className="eyebrow">OVERVIEW</div>
        <h1 className="display text-[52px] md:text-[64px] mt-1">Your <em>fleet</em>, right now.</h1>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat icon={<Wallet size={16} />} k="Managed by agents" v={usd(total, 0)} />
        <Stat icon={<Waves size={16} />} k="In the pool (at risk)" v={usd(inPool, 0)} sub={`${((inPool / (total || 1)) * 100).toFixed(1)}% of total`} accent />
        <Stat icon={<Vault size={16} />} k="Safe in vaults" v={usd(total - inPool, 0)} />
        <Stat icon={<Clock size={16} />} k="Waiting for your approval" v={String(held)} sub={held ? "held redeploys" : "nothing pending"} />
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        {fleet.map((f) => <AgentCard key={f.ticker} f={f} session={st.session} />)}
      </div>

      <div className="grid lg:grid-cols-[1.4fr_1fr] gap-5">
        <Card title="Latest decisions" sub="Both agents, newest first" right={<Link href="/app/judge" className="flex items-center gap-1 text-[13px] text-pink font-medium">Trigger one <ArrowRight size={14} /></Link>}>
          <DecisionFeed actions={all} limit={6} showTicker />
        </Card>
        <Card title="What the states mean">
          <ul className="space-y-4">
            {(Object.keys(MODES) as (keyof typeof MODES)[]).reverse().map((k) => (
              <li key={k} className="flex gap-3">
                <span className={`mt-1 w-2.5 h-2.5 rounded-full shrink-0 ${MODES[k].dot}`} />
                <div><div className="font-medium">{MODES[k].label}</div><div className="text-[13px] text-muted">{MODES[k].blurb}</div></div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}

function AgentCard({ f, session }: { f: any; session: string }) {
  return (
    <Link href={`/app/${f.ticker.toLowerCase()}`} className="group rounded-[22px] bg-white border border-line p-6 hover:border-pink hover:shadow-[0_20px_50px_-25px_rgba(255,55,199,.45)] transition block">
      <div className="flex gap-5">
        <AgentAvatar f={f} size={68} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <StockLogo t={f.ticker} size={18} />
            <span className="font-semibold text-[18px]">{f.ticker}</span>
            <span className="font-mono text-[12px] text-muted truncate">{f.ens.name}</span>
            <span className="ml-auto"><ModeChip f={f} /></span>
          </div>
          <p className="text-[15px] text-ink/80 mt-3 leading-relaxed">“{sayOf(f, session)}”</p>
        </div>
      </div>
      <div className="mt-5"><MoneySplit f={f} compact /></div>
      <div className="grid grid-cols-3 gap-3 mt-5 pt-5 border-t border-line text-[13px]">
        <Mini k="Real price" v={usd(f.chain.ref)} />
        <Mini k="Pool price" v={usd(f.chain.poolUsd)} />
        <Mini k="Gap" v={`${f.chain.divergenceBps.toFixed(0)} bps`} />
      </div>
      <div className="flex items-center gap-1 text-[13px] text-pink font-medium mt-4 group-hover:gap-2 transition-all">Open agent <ArrowRight size={14} /></div>
    </Link>
  );
}

const Stat = ({ k, v, sub, accent, icon }: { k: string; v: string; sub?: string; accent?: boolean; icon: React.ReactNode }) => (
  <div className={`rounded-[20px] border p-5 ${accent ? "bg-pink-soft border-pink-mid" : "bg-white border-line"}`}>
    <div className="flex items-center gap-2 text-[13px] text-muted"><span className={accent ? "text-pink" : "text-ink/50"}>{icon}</span>{k}</div>
    <div className={`display text-[40px] mt-1 ${accent ? "text-pink" : ""}`}>{v}</div>
    {sub && <div className="text-[12px] text-muted">{sub}</div>}
  </div>
);
const Mini = ({ k, v }: { k: string; v: string }) => (<div><div className="text-muted">{k}</div><div className="font-semibold text-[15px]">{v}</div></div>);
