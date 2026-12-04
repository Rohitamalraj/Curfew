"use client";
import { useCallback, useEffect, useState } from "react";
import { getState, getHistory } from "@/lib/api";
import { resolveAgent } from "@/lib/ens";
import { usd, pct, short, ago, RH, SEP } from "@/lib/fmt";
import PriceChart from "@/components/PriceChart";
import JudgePanel from "@/components/JudgePanel";

/* eslint-disable @typescript-eslint/no-explicit-any */
type State = any;

const STATUS_TONE: Record<string, string> = {
  EXECUTED: "text-emerald-300 bg-emerald-500/10", HELD: "text-amber-300 bg-amber-500/10", APPROVED: "text-emerald-300 bg-emerald-500/10",
  REJECTED: "text-red-300 bg-red-500/10", FAILED: "text-red-300 bg-red-500/10", INPUT: "text-sky-300 bg-sky-500/10", DECIDED: "text-slate-300 bg-slate-500/10",
};

export default function Home() {
  const [st, setSt] = useState<State | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [sel, setSel] = useState<string>("TSLA");
  const [hist, setHist] = useState<any[]>([]);

  const refresh = useCallback(async () => {
    try { setSt(await getState()); setErr(null); } catch (e) { setErr((e as Error).message); }
    getHistory(sel).then(setHist).catch(() => {});
  }, [sel]);

  useEffect(() => { refresh(); const i = setInterval(refresh, 6000); return () => clearInterval(i); }, [refresh]);

  if (!st) return <main className="p-10 text-slate-400">{err ? `Can't reach the Curfew API (${err}).` : "Loading the fleet…"}</main>;
  const f = st.fleet.find((x: any) => x.ticker === sel) ?? st.fleet[0];

  return (
    <main className="max-w-7xl mx-auto w-full p-4 md:p-6 space-y-5">
      <Header st={st} />

      <section className="grid md:grid-cols-2 gap-4">
        {st.fleet.map((x: any) => <FleetCard key={x.ticker} f={x} active={x.ticker === f.ticker} onClick={() => setSel(x.ticker)} />)}
      </section>

      <section className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <Card title={`${f.ticker} · reference vs pool, with LP ranges`} right={<span className="text-xs text-slate-400">divergence {f.chain.divergenceBps.toFixed(0)} bps</span>}>
            <PriceChart data={hist} />
            <Legend />
          </Card>
          <PnL f={f} />
          <ActionLog f={f} />
        </div>
        <div className="space-y-4">
          <JudgePanel ticker={f.ticker} pending={f.pendingHeld} operatorSet={!!f.ens.records["curfew.operator"]} onDone={refresh} />
          <EnsCard f={f} />
          <Mandate f={f} />
          <Trust st={st} f={f} />
        </div>
      </section>
      <footer className="text-xs text-slate-500 pb-6">
        Curfew · Bloxchain governed accounts · ENSv2 mandates · Uniswap v4 on Robinhood Chain Testnet ·{" "}
        <a className="underline" href="https://github.com/Rohitamalraj/Curfew" target="_blank" rel="noreferrer">source</a>
      </footer>
    </main>
  );
}

function Header({ st }: { st: State }) {
  const ev = st.events.find((e: any) => Date.parse(e.time) > Date.now());
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Curfew</h1>
        <p className="text-sm text-slate-400 max-w-2xl">AI agents that provide tokenized-stock liquidity 24/7: they can always make it safer, never riskier without permission, and their ENS name is their license to act.</p>
      </div>
      <div className="flex gap-3 text-sm">
        <Pill label="New York" value={st.nyTime} />
        <Pill label="Session" value={st.session.replace("_", " ").toLowerCase()} tone={st.marketOpen ? "green" : "amber"} />
        <Pill label="Next event" value={ev ? `${ev.ticker} ${ev.type.toLowerCase()} · ${new Date(ev.time).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "America/New_York" })} ET` : "none scheduled"} />
      </div>
    </header>
  );
}

function FleetCard({ f, active, onClick }: { f: any; active: boolean; onClick: () => void }) {
  const status = f.ens.records["curfew.status"] ?? f.agent?.status ?? "–";
  const on = f.chain.mandate.activeNow;
  return (
    <button onClick={onClick} className={`text-left rounded-xl border p-4 transition ${active ? "border-emerald-500/50 bg-slate-900" : "border-slate-800 bg-slate-900/50 hover:border-slate-600"}`}>
      <div className="flex items-center justify-between">
        <div>
          <div className="font-mono text-emerald-300">{f.ens.name}</div>
          <div className="text-lg font-semibold mt-0.5">{status}</div>
        </div>
        <span className={`text-xs px-2 py-1 rounded-full ${on ? "bg-emerald-500/15 text-emerald-300" : "bg-red-500/15 text-red-300"}`}>{on ? "mandate active" : "mandate revoked: de-risk only"}</span>
      </div>
      <div className="grid grid-cols-4 gap-2 mt-3 text-sm">
        <Stat k="Reference" v={usd(f.chain.ref)} />
        <Stat k="Pool" v={usd(f.chain.poolUsd)} />
        <Stat k="In position" v={usd(f.chain.position.valueUsd, 0)} />
        <Stat k="Idle in vault" v={usd(f.curfewHoldings.valueUsd - f.chain.position.valueUsd, 0)} />
      </div>
      {f.pendingHeld.length > 0 && <div className="mt-2 text-xs text-amber-300">{f.pendingHeld.length} held redeploy awaiting owner approval</div>}
    </button>
  );
}

function PnL({ f }: { f: any }) {
  const p = f.pnl;
  return (
    <Card title="Curfew LP vs passive LP (same pool)" right={p ? <span className="text-xs text-slate-400">since {new Date(p.since).toLocaleTimeString()} · vs holding the same tokens</span> : null}>
      {!p ? <p className="text-sm text-slate-400">Press “Reset P&L baseline” in the judge panel to start a comparison.</p> : (
        <div className="grid grid-cols-2 gap-3">
          {(["curfew", "passive"] as const).map((k) => {
            const x = p[k];
            return (
              <div key={k} className="rounded-lg bg-slate-950/60 p-3">
                <div className="text-xs uppercase tracking-wide text-slate-400">{k === "curfew" ? "Curfew LP (agent)" : "Passive LP (control)"}</div>
                <div className={`text-2xl font-semibold ${x && x.vsHodlPct < 0 ? "text-red-300" : "text-emerald-300"}`}>{x ? pct(x.vsHodlPct, 3) : "–"}</div>
                <div className="text-xs text-slate-400">value {usd(x?.value)} · hold {usd(x?.hodl)}</div>
              </div>
            );
          })}
        </div>
      )}
      <p className="text-xs text-slate-500 mt-2">Loss vs holding is what informed traders take from LPs. Values at the 24/7 reference price; uncollected fees not included for either side.</p>
    </Card>
  );
}

function ActionLog({ f }: { f: any }) {
  return (
    <Card title="What the agent did, and why">
      <ul className="divide-y divide-slate-800 max-h-[28rem] overflow-auto">
        {f.actions.map((a: any, i: number) => (
          <li key={i} className="py-2 text-sm flex gap-3">
            <span className={`shrink-0 h-fit text-[11px] px-1.5 py-0.5 rounded ${STATUS_TONE[a.status] ?? "bg-slate-700/30"}`}>{a.status}</span>
            <div className="min-w-0">
              <div className="font-medium">{a.action.replaceAll("_", " ").toLowerCase()} <span className="text-xs text-slate-500">· {a.source} · {ago(a.at)}</span></div>
              <div className="text-slate-300">{a.reason}</div>
              {a.error && <div className="text-xs text-red-300 truncate">{a.error}</div>}
              {a.url && <a href={a.url} target="_blank" rel="noreferrer" className="text-xs text-sky-300 underline">transaction ↗</a>}
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function EnsCard({ f }: { f: any }) {
  const [live, setLive] = useState<Record<string, string | null> | null>(null);
  const [e, setE] = useState<string | null>(null);
  useEffect(() => { setLive(null); resolveAgent(f.ens.name).then(setLive).catch((x) => setE(String(x))); }, [f.ens.name, f.ens.records["curfew.operator"], f.ens.records["curfew.status"]]); // eslint-disable-line react-hooks/exhaustive-deps
  const vault = live?.["curfew.vault"]?.split(":")[2];
  const account = live?.["curfew.account"]?.split(":")[2];
  return (
    <Card title="Identity (resolved in your browser)">
      <a href={`https://sepolia.app.ens.domains/${f.ens.name}`} target="_blank" rel="noreferrer" className="font-mono text-emerald-300 underline">{f.ens.name}</a>
      <p className="text-xs text-slate-500 mb-2">ENSv2 on Sepolia via the Universal Resolver. The dashboard finds the vault and account from these records.</p>
      {!live ? <p className="text-sm text-slate-400">{e ?? "Resolving…"}</p> : (
        <dl className="text-sm space-y-1">
          <Row k="operator (owner-set)" v={live["curfew.operator"] ? <a className="underline" target="_blank" rel="noreferrer" href={`${RH}/address/${live["curfew.operator"]}`}>{short(live["curfew.operator"])}</a> : <span className="text-red-300">cleared (revoked)</span>} />
          <Row k="status (agent-written)" v={live["curfew.status"]} />
          <Row k="vault" v={vault && <a className="underline" target="_blank" rel="noreferrer" href={`${RH}/address/${vault}`}>{short(vault)}</a>} />
          <Row k="governed account" v={account && <a className="underline" target="_blank" rel="noreferrer" href={`${RH}/address/${account}`}>{short(account)}</a>} />
        </dl>
      )}
      <p className="text-xs text-slate-500 mt-2">EAC: the agent key may write only <code>curfew.status</code> and <code>curfew.report</code>; operator and policy belong to the owner.</p>
    </Card>
  );
}

function Mandate({ f }: { f: any }) {
  const m = f.chain.mandate, e = f.ens.mandate;
  return (
    <Card title="Mandate: ENS vs enforced on 46630">
      <table className="w-full text-sm">
        <thead><tr className="text-xs text-slate-400"><th className="text-left font-normal"></th><th className="text-right font-normal">ENS</th><th className="text-right font-normal">on-chain</th></tr></thead>
        <tbody>
          <TR k="active" a={e ? String(e.active && !!f.ens.records["curfew.operator"]) : "–"} b={String(m.activeNow)} />
          <TR k="instant cap" a={e ? usd(Number(e.maxRedeploySmall) / 1e6, 0) : "–"} b={usd(m.maxRedeploySmall, 0)} />
          <TR k="held cap" a={e ? usd(Number(e.maxRedeployLarge) / 1e6, 0) : "–"} b={usd(m.maxRedeployLarge, 0)} />
          <TR k="cooldown" a={e ? `${e.cooldownSec}s` : "–"} b={`${m.cooldownSec}s`} />
          <TR k="max deviation" a={e ? `${e.maxDeviationBps} bps` : "–"} b={`${m.maxDeviationBps} bps`} />
          <TR k="min width" a={e ? `${e.minWidthTicks} ticks` : "–"} b={`${m.minWidthTicks} ticks`} />
        </tbody>
      </table>
      <p className="text-xs text-slate-500 mt-2">Expires {new Date(m.expiry * 1000).toLocaleDateString()} (the name&apos;s expiry) · version {m.version}</p>
    </Card>
  );
}

function Trust({ st, f }: { st: State; f: any }) {
  return (
    <Card title="Who can change the mandate">
      <ul className="text-sm space-y-2">
        <li><b className="text-emerald-300">Safer, in seconds:</b> the relayer mirrors ENS revokes and tightenings. The registry rejects anything else from it.
          {f.chain.fastPathAt > 0 && <span className="block text-xs text-slate-400">last fast-path action {new Date(f.chain.fastPathAt * 1000).toLocaleString()}</span>}</li>
        <li><b className="text-amber-300">Riskier, only via CCIP:</b> anyone can call the beacon on Sepolia; it reads ENS itself and sends it over Chainlink CCIP. A grant read before a revoke is dropped.</li>
      </ul>
      <dl className="text-xs space-y-1 mt-3 text-slate-400">
        <Row k="registry (46630)" v={<a className="underline" target="_blank" rel="noreferrer" href={`${RH}/address/${st.trust.registry}`}>{short(st.trust.registry)}</a>} />
        <Row k="CCIP receiver (46630)" v={<a className="underline" target="_blank" rel="noreferrer" href={`${RH}/address/${st.trust.receiver}`}>{short(st.trust.receiver)}</a>} />
        <Row k="CCIP beacon (Sepolia)" v={<a className="underline" target="_blank" rel="noreferrer" href={`${SEP}/address/${st.trust.beacon}`}>{short(st.trust.beacon)}</a>} />
      </dl>
    </Card>
  );
}

const Legend = () => (
  <div className="flex flex-wrap gap-4 text-xs text-slate-400 mt-2">
    <span><i className="inline-block w-3 h-0.5 bg-amber-500 align-middle mr-1" />reference (Hyperliquid, 24/7)</span>
    <span><i className="inline-block w-3 h-0.5 bg-sky-400 align-middle mr-1" />Uniswap v4 pool</span>
    <span><i className="inline-block w-3 h-2 bg-emerald-500/40 align-middle mr-1" />Curfew LP range</span>
    <span><i className="inline-block w-3 h-2 bg-slate-500/40 align-middle mr-1" />passive LP range</span>
  </div>
);
const Card = ({ title, right, children }: { title: string; right?: React.ReactNode; children: React.ReactNode }) => (
  <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
    <div className="flex items-center justify-between mb-2"><h3 className="font-semibold">{title}</h3>{right}</div>
    {children}
  </section>
);
const Pill = ({ label, value, tone }: { label: string; value: string; tone?: "green" | "amber" }) => (
  <div className="rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-1.5">
    <div className="text-[10px] uppercase tracking-wide text-slate-500">{label}</div>
    <div className={tone === "green" ? "text-emerald-300" : tone === "amber" ? "text-amber-300" : ""}>{value}</div>
  </div>
);
const Stat = ({ k, v }: { k: string; v: string }) => (<div><div className="text-[11px] text-slate-500">{k}</div><div className="font-medium">{v}</div></div>);
const Row = ({ k, v }: { k: string; v: React.ReactNode }) => (<div className="flex justify-between gap-3"><dt className="text-slate-400">{k}</dt><dd className="text-right truncate">{v ?? "–"}</dd></div>);
const TR = ({ k, a, b }: { k: string; a: string; b: string }) => (
  <tr className="border-t border-slate-800"><td className="py-1 text-slate-400">{k}</td><td className="text-right">{a}</td><td className={`text-right ${a !== b && a !== "–" ? "text-amber-300" : ""}`}>{b}</td></tr>
);
