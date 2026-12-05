"use client";
import { useCallback, useEffect, useState } from "react";
import { getState, getHistory } from "@/lib/api";
import { resolveAgent } from "@/lib/ens";
import { usd, pct, short, ago, RH, SEP } from "@/lib/fmt";
import PriceChart from "@/components/PriceChart";
import JudgePanel from "@/components/JudgePanel";
import { Nav, Footer } from "@/components/Site";

/* eslint-disable @typescript-eslint/no-explicit-any */
type State = any;

const STATUS_TONE: Record<string, string> = {
  EXECUTED: "bg-lime text-forest", APPROVED: "bg-lime text-forest", HELD: "bg-warn/40 text-[#4a3b1c]",
  REJECTED: "bg-neg/10 text-neg", FAILED: "bg-neg/10 text-neg", INPUT: "bg-sky/50 text-[#0b4c72]", DECIDED: "bg-sage text-ink",
};

export default function Dashboard() {
  const [st, setSt] = useState<State | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [sel, setSel] = useState<string>("TSLA");
  const [hist, setHist] = useState<any[]>([]);

  const refresh = useCallback(async () => {
    try { setSt(await getState()); setErr(null); } catch (e) { setErr((e as Error).message); }
    getHistory(sel).then(setHist).catch(() => {});
  }, [sel]);

  useEffect(() => { refresh(); const i = setInterval(refresh, 6000); return () => clearInterval(i); }, [refresh]);

  return (
    <>
      <Nav tone="white" />
      {!st ? (
        <main className="flex-1 grid place-items-center p-10 text-center">
          <div>
            <div className="display text-forest text-5xl">{err ? "Waking the fleet…" : "Loading the fleet…"}</div>
            <p className="text-muted mt-4">{err ? `The free server may be asleep; this can take up to a minute. (${err})` : "Reading Robinhood Chain and ENS."}</p>
          </div>
        </main>
      ) : <Body st={st} sel={sel} setSel={setSel} hist={hist} refresh={refresh} />}
      <Footer />
    </>
  );
}

function Body({ st, sel, setSel, hist, refresh }: { st: State; sel: string; setSel: (s: string) => void; hist: any[]; refresh: () => void }) {
  const f = st.fleet.find((x: any) => x.ticker === sel) ?? st.fleet[0];
  const ev = st.events.find((e: any) => Date.parse(e.time) > Date.now());
  return (
    <main className="bg-sage-2 flex-1">
      <section className="bg-lime">
        <div className="max-w-[1280px] mx-auto px-5 md:px-10 py-10 flex flex-wrap items-end justify-between gap-6">
          <div>
            <div className="text-forest/80 font-semibold flex items-center gap-2"><i className="live-dot inline-block w-2 h-2 rounded-full bg-pos" /> Live fleet</div>
            <h1 className="display text-forest text-[56px] md:text-[88px] mt-2">Dashboard</h1>
          </div>
          <div className="flex flex-wrap gap-3">
            <Pill label="New York" value={st.nyTime} />
            <Pill label="Session" value={st.session.replace("_", " ").toLowerCase()} />
            <Pill label="Next event" value={ev ? `${ev.ticker} ${ev.type.toLowerCase()} · ${new Date(ev.time).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "America/New_York" })} ET` : "none scheduled"} />
          </div>
        </div>
      </section>

      <div className="max-w-[1280px] mx-auto px-5 md:px-10 py-8 space-y-6">
        <section className="grid md:grid-cols-2 gap-5">
          {st.fleet.map((x: any) => <FleetCard key={x.ticker} f={x} active={x.ticker === f.ticker} onClick={() => setSel(x.ticker)} />)}
        </section>

        <section className="grid lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-5">
            <Card title={`${f.ticker}: reference vs pool`} right={<span className="text-sm text-muted">divergence {f.chain.divergenceBps.toFixed(0)} bps</span>}>
              <PriceChart data={hist} />
              <Legend />
            </Card>
            <PnL f={f} />
            <ActionLog f={f} />
          </div>
          <div className="space-y-5">
            <div id="judge" className="scroll-mt-24">
              <JudgePanel ticker={f.ticker} pending={f.pendingHeld} operatorSet={!!f.ens.records["curfew.operator"]} onDone={refresh} />
            </div>
            <EnsCard f={f} />
            <Mandate f={f} />
            <Trust st={st} f={f} />
          </div>
        </section>
      </div>
    </main>
  );
}

function FleetCard({ f, active, onClick }: { f: any; active: boolean; onClick: () => void }) {
  const status = f.ens.records["curfew.status"] ?? f.agent?.status ?? "–";
  const on = f.chain.mandate.activeNow;
  return (
    <button onClick={onClick} className={`text-left rounded-[28px] p-6 transition ${active ? "bg-forest text-lime-soft ring-4 ring-lime" : "bg-white hover:shadow-lg"}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className={`font-mono text-sm ${active ? "text-lime" : "text-forest"}`}>{f.ens.name}</div>
          <div className={`display text-[34px] mt-2 ${active ? "text-white" : "text-ink"}`}>{status}</div>
        </div>
        <span className={`shrink-0 text-xs font-semibold px-3 py-1 rounded-full ${on ? "bg-lime text-forest" : "bg-neg text-white"}`}>{on ? "Licensed" : "Revoked: de-risk only"}</span>
      </div>
      <div className="grid grid-cols-4 gap-3 mt-5">
        <Stat k="Reference" v={usd(f.chain.ref)} />
        <Stat k="Pool" v={usd(f.chain.poolUsd)} />
        <Stat k="In position" v={usd(f.chain.position.valueUsd, 0)} />
        <Stat k="Idle" v={usd(f.curfewHoldings.valueUsd - f.chain.position.valueUsd, 0)} />
      </div>
      {f.pendingHeld.length > 0 && <div className="mt-4 text-sm font-semibold rounded-full bg-warn text-[#4a3b1c] px-3 py-1 w-fit">{f.pendingHeld.length} held redeploy awaiting owner approval</div>}
    </button>
  );
}

function PnL({ f }: { f: any }) {
  const p = f.pnl;
  return (
    <Card title="Curfew LP vs passive LP" right={p ? <span className="text-sm text-muted">since {new Date(p.since).toLocaleTimeString()}</span> : null}>
      {!p ? <p className="text-muted">Press “Reset P&L baseline” in the judge panel to start a comparison.</p> : (
        <div className="grid grid-cols-2 gap-4">
          {(["curfew", "passive"] as const).map((k) => {
            const x = p[k];
            return (
              <div key={k} className={`rounded-3xl p-5 ${k === "curfew" ? "bg-lime" : "bg-sage-2"}`}>
                <div className="text-sm font-semibold text-forest/80">{k === "curfew" ? "Curfew LP (agent)" : "Passive LP (control)"}</div>
                <div className={`display text-[48px] mt-2 ${x && x.vsHodlPct < 0 ? "text-neg" : "text-forest"}`}>{x ? pct(x.vsHodlPct, 3) : "–"}</div>
                <div className="text-sm text-forest/70">value {usd(x?.value)} · hold {usd(x?.hodl)}</div>
              </div>
            );
          })}
        </div>
      )}
      <p className="text-sm text-muted mt-3">Loss vs holding is what informed traders take from LPs. Valued at the 24/7 reference price; uncollected fees excluded for both.</p>
    </Card>
  );
}

function ActionLog({ f }: { f: any }) {
  return (
    <Card title="What the agent did, and why">
      <ul className="divide-y divide-line max-h-[32rem] overflow-auto -mx-2">
        {f.actions.map((a: any, i: number) => (
          <li key={i} className="py-3 px-2 flex gap-3">
            <span className={`shrink-0 h-fit text-[11px] font-bold px-2 py-1 rounded-full ${STATUS_TONE[a.status] ?? "bg-sage"}`}>{a.status}</span>
            <div className="min-w-0">
              <div className="font-semibold capitalize">{a.action.replaceAll("_", " ").toLowerCase()} <span className="text-sm font-normal text-muted normal-case">· {a.source} · {ago(a.at)}</span></div>
              <div className="text-[15px] text-ink/80">{a.reason}</div>
              {a.error && <div className="text-sm text-neg truncate">{a.error}</div>}
              {a.url && <a href={a.url} target="_blank" rel="noreferrer" className="text-sm font-semibold text-forest underline">transaction ↗</a>}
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
    <Card title="Identity">
      <a href={`https://sepolia.app.ens.domains/${f.ens.name}`} target="_blank" rel="noreferrer" className="font-mono font-semibold text-forest underline">{f.ens.name}</a>
      <p className="text-sm text-muted mb-3">Resolved in your browser from ENSv2 on Sepolia.</p>
      {!live ? <p className="text-muted">{e ?? "Resolving…"}</p> : (
        <dl className="space-y-1.5 text-[15px]">
          <Row k="operator (owner)" v={live["curfew.operator"] ? <a className="underline" target="_blank" rel="noreferrer" href={`${RH}/address/${live["curfew.operator"]}`}>{short(live["curfew.operator"])}</a> : <span className="text-neg font-semibold">cleared (revoked)</span>} />
          <Row k="status (agent)" v={live["curfew.status"]} />
          <Row k="vault" v={vault && <a className="underline" target="_blank" rel="noreferrer" href={`${RH}/address/${vault}`}>{short(vault)}</a>} />
          <Row k="governed account" v={account && <a className="underline" target="_blank" rel="noreferrer" href={`${RH}/address/${account}`}>{short(account)}</a>} />
        </dl>
      )}
      <p className="text-sm text-muted mt-3">The agent key may write only <code>curfew.status</code> and <code>curfew.report</code>.</p>
    </Card>
  );
}

function Mandate({ f }: { f: any }) {
  const m = f.chain.mandate, e = f.ens.mandate;
  return (
    <Card title="Mandate">
      <table className="w-full text-[15px]">
        <thead><tr className="text-sm text-muted"><th className="text-left font-normal"></th><th className="text-right font-normal">ENS</th><th className="text-right font-normal">enforced</th></tr></thead>
        <tbody>
          <TR k="active" a={e ? String(e.active && !!f.ens.records["curfew.operator"]) : "–"} b={String(m.activeNow)} />
          <TR k="instant cap" a={e ? usd(Number(e.maxRedeploySmall) / 1e6, 0) : "–"} b={usd(m.maxRedeploySmall, 0)} />
          <TR k="held cap" a={e ? usd(Number(e.maxRedeployLarge) / 1e6, 0) : "–"} b={usd(m.maxRedeployLarge, 0)} />
          <TR k="cooldown" a={e ? `${e.cooldownSec}s` : "–"} b={`${m.cooldownSec}s`} />
          <TR k="max deviation" a={e ? `${e.maxDeviationBps} bps` : "–"} b={`${m.maxDeviationBps} bps`} />
          <TR k="min width" a={e ? `${e.minWidthTicks} ticks` : "–"} b={`${m.minWidthTicks} ticks`} />
        </tbody>
      </table>
      <p className="text-sm text-muted mt-3">Expires {new Date(m.expiry * 1000).toLocaleDateString()} · version {m.version}</p>
    </Card>
  );
}

function Trust({ st, f }: { st: State; f: any }) {
  return (
    <section className="rounded-[28px] bg-forest text-lime-soft p-6">
      <h3 className="display text-[28px] text-lime">Who can change it</h3>
      <ul className="space-y-3 mt-4 text-[15px]">
        <li><b className="text-lime">Safer, in seconds.</b> The relayer mirrors ENS revokes and tightenings; the registry rejects anything else from it.
          {f.chain.fastPathAt > 0 && <span className="block text-sm opacity-70">last fast-path {new Date(f.chain.fastPathAt * 1000).toLocaleString()}</span>}</li>
        <li><b className="text-lime">Riskier, only via CCIP.</b> The Sepolia beacon reads ENS itself and sends it over Chainlink CCIP. Grants older than a revoke are dropped.</li>
      </ul>
      <dl className="text-sm space-y-1.5 mt-4 opacity-90">
        <Row k="registry (46630)" v={<a className="underline" target="_blank" rel="noreferrer" href={`${RH}/address/${st.trust.registry}`}>{short(st.trust.registry)}</a>} />
        <Row k="CCIP receiver" v={<a className="underline" target="_blank" rel="noreferrer" href={`${RH}/address/${st.trust.receiver}`}>{short(st.trust.receiver)}</a>} />
        <Row k="CCIP beacon (Sepolia)" v={<a className="underline" target="_blank" rel="noreferrer" href={`${SEP}/address/${st.trust.beacon}`}>{short(st.trust.beacon)}</a>} />
      </dl>
    </section>
  );
}

const Legend = () => (
  <div className="flex flex-wrap gap-4 text-sm text-muted mt-3">
    <span><i className="inline-block w-4 h-1 rounded bg-[#e08a00] align-middle mr-1.5" />reference (24/7)</span>
    <span><i className="inline-block w-4 h-1 rounded bg-forest align-middle mr-1.5" />Uniswap v4 pool</span>
    <span><i className="inline-block w-4 h-3 rounded bg-lime align-middle mr-1.5" />Curfew range</span>
    <span><i className="inline-block w-4 h-3 rounded bg-[#b9bfb4]/60 align-middle mr-1.5" />passive range</span>
  </div>
);
const Card = ({ title, right, children }: { title: string; right?: React.ReactNode; children: React.ReactNode }) => (
  <section className="rounded-[28px] bg-white p-6">
    <div className="flex items-center justify-between gap-3 mb-4"><h3 className="display text-[28px] text-ink">{title}</h3>{right}</div>
    {children}
  </section>
);
const Pill = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-2xl bg-white/70 px-4 py-2">
    <div className="text-xs font-semibold text-forest/70">{label}</div>
    <div className="font-semibold text-forest">{value}</div>
  </div>
);
const Stat = ({ k, v }: { k: string; v: string }) => (<div><div className="text-xs opacity-70">{k}</div><div className="font-semibold">{v}</div></div>);
const Row = ({ k, v }: { k: string; v: React.ReactNode }) => (<div className="flex justify-between gap-3"><dt className="opacity-70">{k}</dt><dd className="text-right truncate">{v ?? "–"}</dd></div>);
const TR = ({ k, a, b }: { k: string; a: string; b: string }) => (
  <tr className="border-t border-line"><td className="py-1.5 text-muted">{k}</td><td className="text-right">{a}</td><td className={`text-right font-semibold ${a !== b && a !== "–" ? "text-[#b86700]" : ""}`}>{b}</td></tr>
);
