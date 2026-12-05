import Link from "next/link";
import { Nav, Footer, GITHUB } from "@/components/Site";
import AgentStage from "@/components/AgentStage";
import { AgentCards, PriceStrip } from "@/components/LiveAgents";
import { Reveal, MaskLines, Stagger, Item, CountUp, Tilt, ScrollProgress, Drift } from "@/components/Motion";

export default function Landing() {
  return (
    <>
      <ScrollProgress />
      <Nav />

      {/* Hero: pitch on the left, the agents at work on the right */}
      <section className="relative overflow-hidden">
        <Drift className="absolute -top-40 right-[-10%] w-[700px] h-[700px] rounded-full bg-pink-soft blur-3xl opacity-70 pointer-events-none" />
        <div className="relative max-w-[1280px] mx-auto px-5 md:px-10 pt-8 pb-14 grid lg:grid-cols-[1.05fr_1fr] gap-14 items-center">
          <div>
            <Reveal><span className="eyebrow inline-flex items-center gap-2 border border-line rounded-full px-3 py-1.5 bg-white">
              <i className="w-2 h-2 rounded-full bg-pos live-dot" /> AI liquidity agents on Uniswap v4 · Robinhood Chain
            </span></Reveal>
            <h1 className="display text-[60px] sm:text-[80px] lg:text-[88px] mt-5">
              <MaskLines delay={0.1} lines={[<>Liquidity that <em key="a">sleeps</em></>, <>when Wall Street <em key="b">does</em>.</>]} />
            </h1>
            <Reveal delay={0.35}><p className="text-[19px] leading-[1.6] text-ink/75 max-w-xl mt-7">
              Tokenized stocks trade 24/7, but the market behind them doesn&apos;t. Curfew&apos;s AI agents pull your
              Uniswap liquidity before earnings and off-hours shocks, and put it back once prices settle.
              Making it <span className="text-ink font-medium">safer</span> is always instant. Making it{" "}
              <span className="text-ink font-medium">riskier</span> needs your <span className="font-mono text-[16px] text-ink">.eth</span> license.
            </p></Reveal>
            <Reveal delay={0.5}><div className="flex flex-wrap items-center gap-3 mt-9">
              <Link href="/app" className="btn btn-ink text-[17px] !px-6 !py-3.5">Launch the dashboard →</Link>
              <Link href="/app/judge" className="btn btn-ghost text-[17px] !px-6 !py-3.5">Try to break it</Link>
              <Link href="/how-it-works" className="px-3 text-[16px] text-muted hover:text-pink">How it works ↓</Link>
            </div></Reveal>
            <Reveal delay={0.65}><ul className="eyebrow grid sm:grid-cols-2 gap-x-6 gap-y-2 mt-10">
              {["One agent per stock, one ENS name each", "Bloxchain governed accounts", "Prompt-injection proof", "Revoke in ~1 second, on-chain"].map((t) => (
                <li key={t} className="flex gap-2"><span className="text-pink">▪</span>{t}</li>
              ))}
            </ul></Reveal>
          </div>
          <Reveal delay={0.25} y={40}><Tilt max={5}><AgentStage /></Tilt></Reveal>
        </div>
        <PriceStrip />
      </section>

      {/* Problem */}
      <section className="max-w-[1280px] mx-auto px-5 md:px-10 py-24 grid md:grid-cols-2 gap-12 items-center">
        <Reveal>
          <div className="eyebrow">The problem</div>
          <h2 className="display text-[56px] md:text-[76px] mt-3">Off-hours is <em>open season</em>.</h2>
          <p className="text-lg text-muted mt-6 max-w-lg">
            When earnings land after the bell, the pool still trades at yesterday&apos;s price. Informed traders pick
            off whoever is providing liquidity. Passive LPs pay for it.
          </p>
        </Reveal>
        <Stagger className="grid grid-cols-2 gap-4" gap={0.12}>
          <Item><BigStat value="$9.65M" label="lost to impermanent loss by LPs in 656 tokenized-stock pools" /></Item>
          <Item><BigStat value="$7.3M" label="earned in fees over the same four weeks" /></Item>
          <Item className="col-span-2"><BigStat wide value="32 hrs" label="a week the stock market is actually open. The pool never closes." /></Item>
        </Stagger>
      </section>

      {/* Feature trio */}
      <section className="bg-surface border-y border-line">
        <div className="max-w-[1280px] mx-auto px-5 md:px-10 py-24">
          <Reveal>
          <div className="eyebrow">How it&apos;s built</div>
          <h2 className="display text-[52px] md:text-[72px] mt-3 max-w-3xl">One agent per stock. <em>Three locks</em> on every move.</h2>
          </Reveal>
          <Stagger className="grid md:grid-cols-3 gap-5 mt-12" gap={0.15}>
            <Item><Feature n="01" title="Uniswap v4 vault" sponsor="Uniswap"
              body="Each agent runs one LP position. It can widen, pull and redeploy, but the vault caps size, deviation from the reference price, range width and cooldown." />
            </Item><Item><Feature n="02" title="Bloxchain governed account" sponsor="Bloxchain"
              body="The agent's key can call only whitelisted vault functions. Small redeploys are instant; full-size ones wait in a time-lock for the owner. Transfers out are impossible." />
            </Item><Item><Feature n="03" title="ENS name = license" sponsor="ENS"
              body="tsla.curfew.eth holds the mandate. Revoke it and the agent can only de-risk within a second. Restoring risk travels the slow, safe way over Chainlink CCIP." /></Item>
          </Stagger>
        </div>
      </section>

      {/* Agents, live */}
      <section className="max-w-[1280px] mx-auto px-5 md:px-10 py-24">
        <Reveal className="flex flex-wrap items-end justify-between gap-6 mb-10">
          <div>
            <div className="eyebrow">Live</div>
            <h2 className="display text-[56px] md:text-[76px] mt-3">In their <em>own words</em>.</h2>
            <p className="text-lg text-muted mt-3">The latest decision from each agent, with its transaction.</p>
          </div>
          <Link href="/app" className="btn btn-ghost">See every decision →</Link>
        </Reveal>
        <Reveal delay={0.1}><AgentCards /></Reveal>
      </section>

      {/* Built on */}
      <section className="border-y border-line overflow-hidden py-7 bg-white">
        <div className="flex gap-14 whitespace-nowrap marquee w-max display text-[34px] text-ink/70">
          {[...Array(2)].flatMap((_, k) => ["Uniswap v4", "Bloxchain", "ENSv2", "Chainlink CCIP", "Robinhood Chain", "Hyperliquid", "Sepolia"].map((s) => <span key={s + k}>{s} <span className="text-pink">✦</span></span>))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="max-w-[1280px] mx-auto px-5 md:px-10 py-24 grid md:grid-cols-[1fr_1.4fr] gap-12">
        <Reveal>
          <div className="eyebrow">FAQ</div>
          <h2 className="display text-[56px] md:text-[76px] mt-3">Questions, <em>answered</em>.</h2>
        </Reveal>
        <Reveal delay={0.1} className="divide-y divide-line border-y border-line">
          {FAQ.map(([q, a]) => (
            <details key={q} className="py-6">
              <summary className="flex justify-between items-center gap-6 text-[19px] font-medium">
                {q}<span className="faq-plus transition-transform text-2xl leading-none text-pink">+</span>
              </summary>
              <p className="text-muted text-[17px] mt-3 max-w-2xl">{a}</p>
            </details>
          ))}
        </Reveal>
      </section>

      {/* CTA */}
      <section className="px-5 md:px-10 pb-20">
        <Reveal y={40} className="max-w-[1280px] mx-auto rounded-[32px] border border-line bg-pink-soft px-6 py-20 text-center">
          <h2 className="display text-[56px] md:text-[88px]">Try to <em>break it</em>.</h2>
          <p className="text-lg text-muted mt-5 max-w-xl mx-auto">
            Schedule earnings, trade against the pool, inject a malicious headline or revoke the license.
            Every button is a real transaction.
          </p>
          <div className="flex flex-wrap gap-3 justify-center mt-8">
            <Link href="/app/judge" className="btn btn-pink text-[17px] !px-6 !py-3.5">Open the judge panel</Link>
            <a href={GITHUB} target="_blank" rel="noreferrer" className="btn btn-ghost text-[17px] !px-6 !py-3.5">Read the code</a>
          </div>
        </Reveal>
      </section>

      <Footer />
    </>
  );
}

const FAQ: [string, string][] = [
  ["What does Curfew actually do?", "It runs one AI agent per tokenized stock. Each manages a Uniswap v4 liquidity position: widening and pulling before risky moments like earnings or weekends, and redeploying in steps once prices settle."],
  ["Can the AI lose my money on a whim?", "Not in one move. Risk-reducing actions are always allowed. Adding risk is capped by the vault and by the ENS mandate; anything big is held for the owner's approval in a Bloxchain time-lock."],
  ["What if someone tricks the agent with a fake headline?", "Headlines are treated as untrusted. They can only ever push the agent toward de-risking. Even if the model obeyed a malicious instruction, the governed account rejects transfers on-chain."],
  ["Why is an ENS name the license?", "The owner writes the mandate (caps, cooldown, operator) as records on the agent's ENS name. Clear the operator and a relayer mirrors the revoke on-chain in about a second. Re-granting risk only travels via Chainlink CCIP, so a stale grant can't undo a revoke."],
  ["Is this real money?", "No. It runs on Robinhood Chain Testnet and Sepolia with test tokens. Every number on the dashboard is read live from those chains."],
];

const BigStat = ({ value, label, wide }: { value: string; label: string; wide?: boolean }) => (
  <div className={`rounded-[24px] border border-line p-6 ${wide ? "col-span-2 bg-pink-soft" : "bg-white"}`}>
    <div className={`display text-[56px] md:text-[68px] ${wide ? "text-pink" : ""}`}><CountUp value={value} /></div>
    <div className="text-[15px] mt-2 text-muted">{label}</div>
  </div>
);

const Feature = ({ n, title, body, sponsor }: { n: string; title: string; body: string; sponsor: string }) => (
  <div className="h-full rounded-[24px] bg-white border border-line p-8 min-h-[320px] flex flex-col hover:border-pink hover:shadow-[0_24px_60px_-30px_rgba(255,55,199,.5)] transition">
    <div className="flex justify-between eyebrow"><span className="text-pink">{n}</span><span>{sponsor}</span></div>
    <h3 className="display text-[40px] mt-auto">{title}</h3>
    <p className="text-[16px] mt-4 text-muted">{body}</p>
  </div>
);
