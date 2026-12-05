"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FleetProvider, useFleet, modeOf, MODES } from "@/lib/fleet";
import { Logo } from "@/components/Site";
import StockLogo from "@/components/StockLogo";
import { LayoutGrid, BadgeCheck, Flag, ArrowLeft } from "lucide-react";

/* eslint-disable @typescript-eslint/no-explicit-any */

export default function AppShell({ children }: { children: React.ReactNode }) {
  return <FleetProvider><Shell>{children}</Shell></FleetProvider>;
}

function Shell({ children }: { children: React.ReactNode }) {
  const { st, err } = useFleet();
  const path = (usePathname() ?? "").replace(/\.html$/, "").replace(/\/$/, "") || "/app";
  const ev = st?.events?.find((e: any) => Date.parse(e.time) > Date.now());

  const Item = ({ href, children: c }: { href: string; children: React.ReactNode }) => (
    <Link href={href} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] transition ${path === href ? "bg-pink-soft text-ink font-semibold" : "text-ink/70 hover:bg-surface"}`}>{c}</Link>
  );

  return (
    <div className="min-h-screen flex bg-surface">
      <aside className="hidden md:flex w-[248px] shrink-0 flex-col border-r border-line bg-white sticky top-0 h-screen p-4">
        <div className="px-2 py-2"><Logo badge={false} /></div>
        <nav className="mt-6 space-y-1">
          <div className="eyebrow px-3 pb-1 !text-[11px]">FLEET</div>
          <Item href="/app"><Ico><LayoutGrid size={17} /></Ico>Overview</Item>
          {(st?.fleet ?? [{ ticker: "TSLA" }, { ticker: "AMD" }]).map((f: any) => (
            <Item key={f.ticker} href={`/app/${f.ticker.toLowerCase()}`}>
              <span className="w-6 h-6 grid place-items-center"><StockLogo t={f.ticker} size={16} /></span>
              <span className="flex-1">{f.ticker} agent</span>
              {f.chain && <i className={`w-2 h-2 rounded-full ${MODES[modeOf(f)].dot}`} />}
            </Item>
          ))}
          <div className="eyebrow px-3 pt-5 pb-1 !text-[11px]">TRUST</div>
          <Item href="/app/identity"><Ico><BadgeCheck size={17} /></Ico>ENS license</Item>
          <Item href="/app/judge"><Ico><Flag size={17} /></Ico>Try to break it</Item>
        </nav>
        <div className="mt-auto rounded-2xl bg-surface p-4 text-[13px] space-y-1.5">
          <div className="flex items-center gap-2 font-medium"><i className={`w-2 h-2 rounded-full ${st ? "bg-pos live-dot" : "bg-warn"}`} />{st ? "Fleet online" : err ? "Waking server…" : "Connecting…"}</div>
          <div className="text-muted">{st?.nyTime ?? "–"} · {st ? st.session.replace("_", " ").toLowerCase() : "–"}</div>
          <Link href="/" className="flex items-center gap-1 text-muted hover:text-pink pt-1"><ArrowLeft size={13} /> Back to site</Link>
        </div>
      </aside>

      <div className="flex-1 min-w-0">
        <header className="sticky top-0 z-30 bg-white/85 backdrop-blur border-b border-line">
          <div className="px-5 md:px-8 h-16 flex items-center justify-between gap-4">
            <div className="md:hidden"><Logo /></div>
            <div className="hidden md:flex items-center gap-2 eyebrow">
              <i className="w-2 h-2 rounded-full bg-pos live-dot" /> LIVE · Robinhood Chain Testnet (46630) · ENS on Sepolia
            </div>
            <div className="flex items-center gap-2 text-[12px] sm:text-[13px]">
              <Chip className="hidden sm:inline-flex">{st?.nyTime ?? "…"}</Chip>
              <Chip>{st ? (st.marketOpen ? "Market open" : st.session === "WEEKEND" ? "Weekend" : "Market closed") : "…"}</Chip>
              <Chip className="hidden lg:inline-flex">Next: {ev ? `${ev.ticker} ${ev.type.toLowerCase()} · ${new Date(ev.time).toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : "none"}</Chip>
            </div>
          </div>
          <nav className="md:hidden flex gap-1 px-3 pb-2 overflow-x-auto text-[14px]">
            {[["/app", "Overview"], ...(st?.fleet ?? [{ ticker: "TSLA" }, { ticker: "AMD" }]).map((f: any) => [`/app/${f.ticker.toLowerCase()}`, f.ticker]), ["/app/identity", "ENS"], ["/app/judge", "Try it"]].map(([h, l]) => (
              <Link key={h} href={h} className={`px-3 py-1.5 rounded-full whitespace-nowrap ${path === h ? "bg-pink-soft font-semibold" : "text-muted"}`}>{l}</Link>
            ))}
          </nav>
        </header>
        <main className="px-5 md:px-8 py-8 max-w-[1240px]">
          {st ? children : <Waking err={err} />}
        </main>
      </div>
    </div>
  );
}

const Ico = ({ children }: { children: React.ReactNode }) => <span className="w-6 h-6 grid place-items-center text-pink">{children}</span>;
const Chip = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <span className={`inline-flex items-center rounded-full border border-line bg-white px-3 py-1 ${className}`}>{children}</span>
);

function Waking({ err }: { err: string | null }) {
  return (
    <div className="grid place-items-center py-32 text-center">
      <div className="w-12 h-12 rounded-full border-4 border-pink-mid border-t-pink animate-spin" />
      <h2 className="display text-[44px] mt-6">{err ? "Waking the fleet…" : "Loading the fleet…"}</h2>
      <p className="text-muted mt-2">{err ? "The free server may be asleep; this can take up to a minute." : "Reading Robinhood Chain and ENS."}</p>
    </div>
  );
}
