"use client";
import { useEffect, useState } from "react";
import { useFleet } from "@/lib/fleet";
import { resolveAgent } from "@/lib/ens";
import { usd, short, RH, SEP } from "@/lib/fmt";
import AgentAvatar from "@/components/app/AgentAvatar";
import { ExternalLink, ArrowRight, Check, X, Minus } from "lucide-react";
import { Card } from "@/components/app/Visuals";

/* eslint-disable @typescript-eslint/no-explicit-any */

export default function Identity() {
  const { st } = useFleet();
  return (
    <div className="space-y-6">
      <div>
        <div className="eyebrow">ENS LICENSE</div>
        <h1 className="display text-[52px] md:text-[64px] mt-1">The name is the <em>license</em>.</h1>
        <p className="text-muted text-[17px] mt-3 max-w-2xl">Each agent acts under an ENS name on Sepolia. The owner writes its limits there; clear one record and the agent loses the right to add risk within seconds.</p>
      </div>

      <div className="grid xl:grid-cols-2 gap-5">
        {st.fleet.map((f: any) => <License key={f.ticker} f={f} links={st.links} />)}
      </div>

      <Card title="How a change travels" sub="Making things safer is fast. Making them riskier only takes the slow, verifiable path.">
        <Flow st={st} />
      </Card>

      <Card title="Who is allowed to do what" sub="Enforced by contracts, not by the agent's good behaviour">
        <Matrix />
      </Card>
    </div>
  );
}

function License({ f, links }: { f: any; links: any }) {
  const [live, setLive] = useState<Record<string, string | null> | null>(null);
  useEffect(() => { resolveAgent(f.ens.name).then(setLive).catch(() => setLive(null)); }, [f.ens.name, f.ens.records["curfew.operator"]]); // eslint-disable-line react-hooks/exhaustive-deps
  const m = f.chain.mandate, on = m.activeNow;
  const op = (live?.["curfew.operator"] ?? f.ens.records["curfew.operator"]) || null;
  return (
    <section className="relative rounded-[24px] bg-white border border-line overflow-hidden">
      <div className="flex">
        <div className="w-[92px] sm:w-[130px] shrink-0 bg-pink-soft flex flex-col items-center justify-center gap-3 py-6">
          <AgentAvatar f={f} size={76} />
          <span className="font-mono text-[12px] font-semibold">{f.ticker}</span>
        </div>
        <div className="flex-1 p-6 min-w-0">
          <div className="eyebrow !text-[11px]">AGENT LICENSE · ENSv2 SEPOLIA</div>
          <a href={`${links.ensApp}/${f.ens.name}`} target="_blank" rel="noreferrer" className="block font-mono text-[18px] sm:text-[22px] font-semibold mt-1 pr-24 hover:text-pink truncate">{f.ens.name}</a>
          <div className={`absolute right-5 top-5 rotate-[8deg] border-2 rounded-lg px-3 py-1 font-mono text-[13px] font-bold tracking-wider ${on ? "border-pos text-pos" : "border-neg text-neg"}`}>{on ? "LICENSED" : "REVOKED"}</div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-3 mt-5 text-[14px]">
            <Field k="Operator (agent key)" v={op ? <a className="font-mono hover:text-pink" target="_blank" rel="noreferrer" href={`${RH}/address/${op}`}>{short(op)} <ExternalLink size={12} className="inline -mt-0.5" /></a> : <span className="text-neg font-medium">cleared</span>} />
            <Field k="Status (written by agent)" v={live?.["curfew.status"] ?? f.ens.records["curfew.status"] ?? "–"} />
            <Field k="Instant redeploy cap" v={usd(m.maxRedeploySmall, 0)} />
            <Field k="Held cap (owner approves)" v={usd(m.maxRedeployLarge, 0)} />
            <Field k="Cooldown" v={`${Math.round(m.cooldownSec / 60)} min`} />
            <Field k="Max gap from real price" v={`${(m.maxDeviationBps / 100).toFixed(1)}%`} />
            <Field k="Valid until" v={new Date(m.expiry * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} />
            <Field k="Version" v={<span className="font-mono">{m.version}</span>} />
          </dl>

          <div className="flex flex-wrap gap-2 mt-5">
            <Pill href={`${links.ensApp}/${f.ens.name}`}>Open in ENS app</Pill>
            <Pill href={`${SEP}/address/${f.ens.resolver}`}>Resolver</Pill>
            <Pill href={`${RH}/address/${f.vault}`}>Vault</Pill>
            <Pill href={`${RH}/address/${f.account}`}>Bloxchain account</Pill>
          </div>
          <p className="text-[12px] text-muted mt-4">{live ? "Records resolved live in your browser from ENS." : "Resolving in your browser…"} The agent key can write only its status and report.</p>
        </div>
      </div>
    </section>
  );
}

function Flow({ st }: { st: any }) {
  const N = ({ t, s, href, tone = "" }: { t: string; s: string; href?: string; tone?: string }) => {
    const inner = <><div className="font-semibold text-[14px]">{t}</div><div className="text-[12px] text-muted mt-0.5">{s}</div></>;
    const cls = `block rounded-2xl border p-4 text-center min-w-[150px] ${tone || "border-line bg-white"} ${href ? "hover:border-pink" : ""}`;
    return href ? <a href={href} target="_blank" rel="noreferrer" className={cls}>{inner}</a> : <div className={cls}>{inner}</div>;
  };
  const Arrow = ({ label }: { label?: string }) => (
    <div className="flex flex-col items-center justify-center px-1 text-muted"><span className="text-[11px] whitespace-nowrap">{label}</span><ArrowRight size={18} /></div>
  );
  return (
    <div className="overflow-x-auto">
      <div className="flex items-center gap-2 min-w-[880px]">
        <N t="Owner" s="edits the ENS name" tone="border-ink bg-ink text-white [&_div]:!text-white/80" />
        <Arrow />
        <N t="ENS records" s="Sepolia" href={`${st.links.ensApp}/${st.parent}`} />
        <div className="flex flex-col gap-3 flex-1">
          <div className="flex items-center gap-2"><Arrow label="seconds" /><N t="Relayer" s="can only revoke or tighten" tone="border-pos/40 bg-pos/5" /></div>
          <div className="flex items-center gap-2"><Arrow label="~20 min" /><N t="CCIP beacon" s="reads ENS itself, any change" href={`${SEP}/address/${st.trust.beacon}`} tone="border-warn/50 bg-warn/10" /></div>
        </div>
        <Arrow />
        <N t="Mandate registry" s="Robinhood Chain" href={`${RH}/address/${st.trust.registry}`} tone="border-pink bg-pink-soft" />
        <Arrow />
        <N t="Vault" s="checks it on every risky call" />
      </div>
      <p className="text-[13px] text-muted mt-4">A grant that was read from ENS before a revoke is dropped when it arrives, so an old message can never undo a revoke.</p>
    </div>
  );
}

function Matrix() {
  const rows: [string, string[]][] = [
    ["Widen or pull liquidity (safer)", ["✓", "✓", "–", "–"]],
    ["Redeploy a small amount", ["✓", "✓ if licensed", "–", "–"]],
    ["Redeploy full size", ["✓ approves", "requests only", "–", "–"]],
    ["Change limits on ENS", ["✓", "✗ rejected", "–", "–"]],
    ["Revoke on-chain", ["✓", "–", "✓ mirror only", "–"]],
    ["Grant risk on-chain", ["✓", "–", "✗", "✓ via CCIP"]],
    ["Move funds anywhere else", ["✓", "✗ rejected", "✗", "✗"]],
  ];
  const tone = (v: string) => v.startsWith("✓") ? "text-pos" : v.startsWith("✗") ? "text-neg" : "text-muted";
  const cell = (v: string) => {
    const I = v.startsWith("✓") ? Check : v.startsWith("✗") ? X : Minus, rest = v.slice(1).trim();
    return <span className="inline-flex items-center gap-1"><I size={15} strokeWidth={2.6} />{rest && <span className="text-[12px] font-normal">{rest}</span>}</span>;
  };
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-[14px] min-w-[640px]">
        <thead><tr className="text-left text-muted text-[12px]"><th className="font-normal pb-3">Action</th>{["Owner", "Agent key", "Relayer", "Anyone"].map((h) => <th key={h} className="font-normal pb-3 text-center">{h}</th>)}</tr></thead>
        <tbody>
          {rows.map(([a, v]) => (
            <tr key={a} className="border-t border-line"><td className="py-3 pr-4">{a}</td>{v.map((x, i) => <td key={i} className={`py-3 text-center font-medium ${tone(x)}`}>{cell(x)}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const Field = ({ k, v }: { k: string; v: React.ReactNode }) => (<div className="min-w-0"><dt className="text-[12px] text-muted">{k}</dt><dd className="font-medium truncate">{v}</dd></div>);
const Pill = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-1.5 text-[13px] hover:border-pink hover:text-pink">{children} <ExternalLink size={12} /></a>
);
