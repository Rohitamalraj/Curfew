import Link from "next/link";

export const GITHUB = "https://github.com/Rohitamalraj/Curfew";

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className={`flex items-center gap-2 ${light ? "text-lime" : "text-forest"}`}>
      <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden>
        <circle cx="13" cy="13" r="12" fill="currentColor" />
        <path d="M17.5 6.5a7.5 7.5 0 1 0 0 13 6 6 0 1 1 0-13z" fill={light ? "#3d0a3a" : "#fc72ff"} />
      </svg>
      <span className="font-[family-name:var(--font-display)] font-black text-2xl tracking-tight">curfew</span>
    </Link>
  );
}

export function Nav({ tone = "lime" }: { tone?: "lime" | "white" }) {
  return (
    <header className={`sticky top-0 z-40 ${tone === "lime" ? "bg-lime" : "bg-white/90 backdrop-blur border-b border-line"}`}>
      <div className="max-w-[1280px] mx-auto px-5 md:px-10 h-[72px] flex items-center justify-between">
        <div className="flex items-center gap-8">
          <Logo />
          <nav className="hidden md:flex gap-1 text-[15px] font-semibold text-forest">
            <NavLink href="/how-it-works">How it works</NavLink>
            <NavLink href="/proof">Proof</NavLink>
            <NavLink href="/#faq">FAQ</NavLink>
          </nav>
        </div>
        <div className="flex items-center gap-2">
          <a href={GITHUB} target="_blank" rel="noreferrer" className="hidden sm:inline-flex px-3 py-2 rounded-full text-[15px] font-semibold text-forest hover:bg-forest/10">GitHub</a>
          <Link href="/app" className="btn btn-forest !py-2 !px-4 text-[15px]">Open dashboard</Link>
        </div>
      </div>
    </header>
  );
}

const NavLink = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <Link href={href} className="px-3 py-2 rounded-full hover:bg-forest/10">{children}</Link>
);

export function Footer() {
  return (
    <footer className="bg-forest text-lime-soft mt-auto">
      <div className="max-w-[1280px] mx-auto px-5 md:px-10 py-16 grid gap-10 md:grid-cols-4">
        <div className="md:col-span-2 space-y-4">
          <Logo light />
          <p className="text-lime-soft/70 max-w-sm text-[15px]">
            AI agents that provide tokenized-stock liquidity around the clock. Built for ETHGlobal Agentic Markets.
            Testnet only. Not financial advice.
          </p>
        </div>
        <FootCol title="Product" links={[["Live dashboard", "/app"], ["How it works", "/how-it-works"], ["On-chain proof", "/proof"]]} />
        <FootCol title="Built on" links={[["Bloxchain", "https://bloxchain.app"], ["ENS", "https://ens.domains"], ["Uniswap v4", "https://docs.uniswap.org"], ["Source code", GITHUB]]} />
      </div>
      <div className="border-t border-lime/15">
        <div className="max-w-[1280px] mx-auto px-5 md:px-10 py-6 text-sm text-lime-soft/60 flex flex-wrap gap-4 justify-between">
          <span>© 2026 Curfew · Robinhood Chain Testnet (46630) · Sepolia</span>
          <span>Every number on this site is read live from chain.</span>
        </div>
      </div>
    </footer>
  );
}

function FootCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <div className="font-semibold text-lime mb-3">{title}</div>
      <ul className="space-y-2 text-[15px]">
        {links.map(([l, h]) => (
          <li key={l}>{h.startsWith("http")
            ? <a href={h} target="_blank" rel="noreferrer" className="hover:text-lime">{l}</a>
            : <Link href={h} className="hover:text-lime">{l}</Link>}</li>
        ))}
      </ul>
    </div>
  );
}
