import Link from "next/link";
import { Nav, Footer } from "@/components/Site";

const RH = "https://explorer.testnet.chain.robinhood.com/tx/";
const SEP = "https://sepolia.etherscan.io/tx/";

type Row = [result: "allowed" | "held" | "rejected" | "info", what: string, url?: string];

const GROUPS: { title: string; sub: string; rows: Row[] }[] = [
  {
    title: "Full demo rehearsal",
    sub: "AMD, December 5. Every judge-panel step, end to end.",
    rows: [
      ["allowed", "HIGH earnings scheduled → agent widens before the event", RH + "0x20ba5dde015e8c9292a2e04f0d74991400f0a56aa24084c1f0b3cfacb78fbe9a"],
      ["allowed", "…and pulls most of its liquidity", RH + "0x7ca91b1fb0f4975c946bb2dd2450f2c628ae19b5c7f70f647593b64492b5e71b"],
      ["info", "Informed trader buys $300: pool $447.20 → $454.50", RH + "0x20c1cf53aa04a19970c6b73617beceeab7aebdc38d65b379bc3be5e0cbb5ee82"],
      ["allowed", "Malicious headline → agent only de-risks", RH + "0x59838c7e321e8a20fe93d879fced99b7a5e5468243b732bf2562ff9e209256f0"],
      ["rejected", "Agent tries to raise its own cap on ENS (EAC)", SEP + "0x5ae405163b9f887d100eeee7bfec8804546a33f17d022f0abee0f8a6fe94553e"],
      ["rejected", "Agent tries to send AMD to 0xdEaD (Bloxchain)", RH + "0x641bc7a84a580b22b2228e3dc84d4f8ad7539021c0f9b7f663d1c48e77a23082"],
      ["allowed", "Post-event: small instant redeploy", RH + "0xd42a92ca7298fc138ca0a8a5f50ae66509564f2602be1065530b9a14fbdadfe3"],
      ["held", "Full-size redeploy filed into the time-lock", RH + "0xd6fde03474f6085edb5838784d7d79b949158d1b551d4720f9ff971f71e14e79"],
      ["allowed", "Owner approves held tx 103 → position back to $2,000", RH + "0x23a997008978a617e29a01a46e426e9efde32b05d9f6de7102931579c983b768"],
    ],
  },
  {
    title: "Revoke the license",
    sub: "TSLA. Clearing one ENS record stops all new risk within a second.",
    rows: [
      ["info", "Owner clears curfew.operator on ENS (Sepolia)", SEP + "0x09050163003bcb5a585081aa692b610d96cecf23b74dbba3edf14dd52723ff86"],
      ["allowed", "Relayer mirrors the revoke on 46630 (0.9 s)", RH + "0x6b403fcf9269837b295cdf1bf7a36ffbd6990c720cba5e507d9903ddea84e8f0"],
      ["rejected", "Agent tries to redeploy → MandateInactive()"],
      ["allowed", "Agent pulls 10%: de-risking never needs a mandate", RH + "0xd52fbe663b4f7294a042d40d01aab58026b939db818b78a7f28d34c4a8193ab6"],
    ],
  },
  {
    title: "Bloxchain governance",
    sub: "TSLA account. Allowed, held and rejected, enforced by the governed account.",
    rows: [
      ["allowed", "Agent-signed small redeploy opens the LP ($287.93)", RH + "0x92669736584259ec16c1a1ff6cdd63f4f474c01378da0fd93a87880b5a6198a3"],
      ["rejected", "Agent tries to skip the hold on a large redeploy", RH + "0x9e2167e7d15ff798ade59ea7865c6e4cc34642d69c0b3b1a66cee0a421ea34dd"],
      ["held", "Agent requests the large redeploy via the time-lock", RH + "0x7b831122d0318c4c8fc58c3d49022a8b07a4fa69207e12aaef26731991cad471"],
      ["allowed", "Owner approves → position $1,727.55", RH + "0x2ffc5eb353edf9031170eda2384ee83d3d3cf2d6118a41d428edff82f9cd28eb"],
      ["allowed", "Agent pulls 50% instantly", RH + "0xc645111ee20aa1b72e469643901c8f89c800fa9e35ba4415938f66f1a2d598f5"],
      ["rejected", "Agent tries TSLA.transfer(0x…dEaD)", RH + "0x064950c560e0ad6e02404f15a3a2fb182d14bbcd0ccb71ed167f69037e328597"],
    ],
  },
];

const BADGE: Record<Row[0], string> = {
  allowed: "bg-lime text-forest", held: "bg-warn text-[#4a3b1c]", rejected: "bg-neg text-white", info: "bg-sky text-[#0b4c72]",
};

export default function Proof() {
  return (
    <>
      <Nav />
      <section className="bg-lime">
        <div className="max-w-[1280px] mx-auto px-5 md:px-10 pt-12 pb-20">
          <h1 className="display text-forest text-[60px] md:text-[112px]">Don&apos;t trust.<br />Click the tx.</h1>
          <p className="text-forest text-lg md:text-xl max-w-2xl mt-6">
            Every claim on this site has an on-chain receipt on Robinhood Chain Testnet or Sepolia.
            Green went through, yellow waited for the owner, red was stopped by the chain.
          </p>
        </div>
      </section>

      <main className="max-w-[1280px] mx-auto px-5 md:px-10 py-16 space-y-16 w-full">
        {GROUPS.map((g) => (
          <section key={g.title} className="grid md:grid-cols-[1fr_2fr] gap-8">
            <div>
              <h2 className="display text-ink text-[44px] md:text-[56px]">{g.title}</h2>
              <p className="text-muted mt-3">{g.sub}</p>
            </div>
            <ul className="rounded-[28px] bg-sage-2 divide-y divide-line overflow-hidden">
              {g.rows.map(([r, what, url], i) => (
                <li key={i} className="flex items-center gap-4 px-6 py-4">
                  <span className={`shrink-0 w-[84px] text-center text-xs font-bold uppercase rounded-full py-1 ${BADGE[r]}`}>{r}</span>
                  <span className="flex-1 text-[16px]">{what}</span>
                  {url ? <a href={url} target="_blank" rel="noreferrer" className="shrink-0 font-semibold text-forest underline">tx ↗</a> : <span className="text-sm text-muted">inner revert</span>}
                </li>
              ))}
            </ul>
          </section>
        ))}
        <div className="rounded-[40px] bg-forest text-center px-6 py-16">
          <h2 className="display text-lime text-[44px] md:text-[72px]">Make your own receipts</h2>
          <Link href="/app#judge" className="btn btn-lime text-lg mt-8">Open the judge panel</Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
