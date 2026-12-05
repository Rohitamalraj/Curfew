import Link from "next/link";
import { Nav, Footer } from "@/components/Site";

const STEPS: { tag: string; title: string; body: string; tone: string }[] = [
  { tag: "Before the bell", title: "Read the clock", tone: "bg-white",
    body: "Each agent tracks NYSE sessions and holidays, the earnings calendar and owner-scheduled events. It also follows a 24/7 reference price from Hyperliquid stock perps." },
  { tag: "Risk ahead", title: "Widen and pull", tone: "bg-lime",
    body: "Minutes before earnings, or as the market closes for the weekend, the agent widens its Uniswap v4 range and pulls most of the liquidity. These moves are always instant." },
  { tag: "Things settle", title: "Redeploy in steps", tone: "bg-white",
    body: "Once the pool is back near the reference, the agent puts a small amount back instantly. The full size waits in a Bloxchain time-lock until the owner approves it." },
  { tag: "Owner says stop", title: "Revoke the name", tone: "bg-forest text-lime",
    body: "Clear the operator record on tsla.curfew.eth. A relayer mirrors it on-chain in about a second, and from then on the agent can only de-risk." },
];

const LAYERS: [string, string, string][] = [
  ["CurfewVault", "Uniswap v4", "Holds the LP position. Caps size, price deviation, range width and cooldown, and checks the mandate on every risk-adding call."],
  ["Governed account", "Bloxchain", "The agent's key can only call whitelisted vault functions. Big redeploys are time-locked for the owner. Anything else, transfers included, is rejected."],
  ["Mandate on ENS", "ENSv2 · Sepolia", "The owner writes the operator and policy as records on the agent's name. The agent may write only its status and report."],
  ["Cross-chain mirror", "Chainlink CCIP", "Revokes and tightenings go fast through a relayer that can do nothing else. Grants only travel via CCIP, and any grant older than a revoke is dropped."],
];

export default function HowItWorks() {
  return (
    <>
      <Nav />
      <section className="bg-lime">
        <div className="max-w-[1280px] mx-auto px-5 md:px-10 pt-12 pb-20 text-center">
          <h1 className="display text-forest text-[60px] md:text-[112px]">Safer is instant.<br />Riskier is earned.</h1>
          <p className="text-forest text-lg md:text-xl max-w-2xl mx-auto mt-6">
            Curfew gives an AI agent real control over liquidity, and makes sure the dangerous direction always needs a human.
          </p>
        </div>
      </section>

      <main className="w-full">
        <section className="bg-sage-2">
          <div className="max-w-[1280px] mx-auto px-5 md:px-10 py-20 grid md:grid-cols-2 gap-5">
            {STEPS.map((s, i) => (
              <div key={s.title} className={`rounded-[32px] p-8 min-h-[300px] flex flex-col ${s.tone}`}>
                <div className="flex justify-between text-sm font-semibold opacity-70"><span>Step {i + 1}</span><span>{s.tag}</span></div>
                <h2 className="display text-[44px] md:text-[56px] mt-auto">{s.title}</h2>
                <p className="text-[17px] mt-4 opacity-85">{s.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="max-w-[1280px] mx-auto px-5 md:px-10 py-24">
          <h2 className="display text-ink text-[52px] md:text-[80px]">Four layers,<br />no single point of trust</h2>
          <div className="mt-12 divide-y divide-line border-y border-line">
            {LAYERS.map(([name, on, body]) => (
              <div key={name} className="grid md:grid-cols-[1fr_1fr_2fr] gap-4 py-8 items-baseline">
                <h3 className="display text-[32px] text-forest">{name}</h3>
                <span className="text-sm font-semibold rounded-full bg-lime text-forest px-3 py-1 w-fit">{on}</span>
                <p className="text-[17px] text-muted">{body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="px-3 md:px-4 pb-4">
          <div className="max-w-[1440px] mx-auto rounded-[40px] bg-forest px-6 py-20 text-center">
            <h2 className="display text-lime text-[52px] md:text-[88px]">See it live</h2>
            <div className="flex flex-wrap gap-3 justify-center mt-8">
              <Link href="/app" className="btn btn-lime text-lg">Open the dashboard</Link>
              <Link href="/proof" className="btn text-lg bg-white/10 text-lime hover:bg-white/20">Check the receipts</Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
