"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useFleet, agentOf, modeOf, sayOf, MODES } from "@/lib/fleet";
import { getHistory } from "@/lib/api";
import { usd, short, RH } from "@/lib/fmt";
import AgentAvatar from "./AgentAvatar";
import { ExternalLink, ArrowRight } from "lucide-react";
import StockLogo from "@/components/StockLogo";
import PriceChart from "@/components/PriceChart";
import { Card, ModeChip, MoneySplit, RangeRuler, Lifecycle, DecisionFeed, PnLCompare } from "./Visuals";

/* eslint-disable @typescript-eslint/no-explicit-any */

export default function AgentDetail({ ticker }: { ticker: string }) {
  const { st } = useFleet();
  const f = agentOf(st, ticker);
  const [hist, setHist] = useState<any[]>([]);
  useEffect(() => {
    const go = () => getHistory(ticker).then(setHist).catch(() => {});
    go(); const i = setInterval(go, 15000); return () => clearInterval(i);
  }, [ticker]);
  if (!f) return <p className="text-muted">No agent for {ticker}.</p>;
  const m = modeOf(f);

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-[26px] bg-white border border-line overflow-hidden">
        <div className="grid md:grid-cols-[220px_1fr]">
          <div className="bg-pink-soft grid place-items-center py-8 relative">
            <div className="absolute inset-0 opacity-60" style={{ backgroundImage: "radial-gradient(circle at 50% 80%, #ffc6ec, transparent 60%)" }} />
            <div className="relative"><AgentAvatar f={f} size={124} /></div>
          </div>
          <div className="p-7">
            <div className="flex flex-wrap items-center gap-3">
              <span className="w-10 h-10 rounded-full border border-line grid place-items-center"><StockLogo t={f.ticker} size={22} /></span>
              <h1 className="display text-[48px] leading-none">{f.ticker} <em>agent</em></h1>
              <ModeChip f={f} />
            </div>
            <a href={`${st.links.ensApp}/${f.ens.name}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-mono text-[14px] text-pink hover:underline mt-2">{f.ens.name} <ExternalLink size={13} /></a>
            <p className="text-[18px] leading-relaxed text-ink/80 mt-4 max-w-2xl">“{sayOf(f, st.session)}”</p>
            <p className="text-[13px] text-muted mt-2">{MODES[m].blurb}</p>
            <div className="flex flex-wrap gap-2 mt-5 text-[13px]">
              <LinkChip href={`${RH}/address/${f.vault}`}>Vault {short(f.vault)}</LinkChip>
              <LinkChip href={`${RH}/address/${f.account}`}>Bloxchain account {short(f.account)}</LinkChip>
              <Link href="/app/identity" className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-1.5 hover:border-pink">ENS license <ArrowRight size={13} /></Link>
            </div>
          </div>
        </div>
      </section>

      <Card title="Where the agent is in its loop" sub="Lit step = what it is doing right now, derived from the live position">
        <Lifecycle f={f} />
      </Card>

      <div className="grid lg:grid-cols-[1.5fr_1fr] gap-5">
        <Card title="Liquidity ranges" sub="Price window where each LP's money sits. Outside the window, it can't be traded against.">
          <RangeRuler f={f} />
        </Card>
        <Card title="Where the money is">
          <MoneySplit f={f} />
          <div className="grid grid-cols-2 gap-3 mt-5 text-[13px]">
            <Box k="Stock in vault" v={`${f.chain.idle.stock.toFixed(3)} ${f.ticker}`} />
            <Box k="Cash in vault" v={usd(f.chain.idle.usdc, 0)} />
            <Box k="Instant redeploy cap" v={usd(f.chain.mandate.maxRedeploySmall, 0)} />
            <Box k="Held (needs owner)" v={`${f.pendingHeld.length} pending`} />
          </div>
        </Card>
      </div>

      <PnLCompare f={f} />

      <Card title="Price history" sub="Real 24/7 price vs the Uniswap pool, with both LP ranges shaded">
        <PriceChart data={hist} />
        <div className="flex flex-wrap gap-5 text-[12px] text-muted mt-3">
          <span><i className="inline-block w-4 h-[3px] rounded bg-[#7b61ff] align-middle mr-1.5" />real price (24/7)</span>
          <span><i className="inline-block w-4 h-[3px] rounded bg-ink align-middle mr-1.5" />Uniswap pool</span>
          <span><i className="inline-block w-4 h-3 rounded bg-pink/20 border border-pink align-middle mr-1.5" />Curfew range</span>
          <span><i className="inline-block w-4 h-3 rounded bg-surface-2 border border-[#c8c8c8] align-middle mr-1.5" />passive range</span>
        </div>
      </Card>

      <Card title="Every decision, and why" sub="Reasons are written by the agent; outcomes are enforced on-chain">
        <DecisionFeed actions={f.actions} />
      </Card>
    </div>
  );
}

const LinkChip = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-1.5 font-mono text-[12px] hover:border-pink">{children} <ExternalLink size={12} /></a>
);
const Box = ({ k, v }: { k: string; v: string }) => (<div className="rounded-xl bg-surface p-3"><div className="text-muted">{k}</div><div className="font-semibold mt-0.5">{v}</div></div>);
