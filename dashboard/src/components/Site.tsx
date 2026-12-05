import Link from "next/link";

export const GITHUB = "https://github.com/Rohitamalraj/Curfew";

/** The Curfew mark: a moon setting into a liquidity wave ("liquidity that sleeps"). Source: docs/brand/logo-mark.svg */
export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <defs>
        <mask id="cf-crescent"><rect width="64" height="64" fill="#fff" /><circle cx="41" cy="24" r="12.5" fill="#000" /></mask>
        <clipPath id="cf-horizon"><rect width="64" height="41" /></clipPath>
      </defs>
      <rect width="64" height="64" rx="16" fill="#ff37c7" />
      <g clipPath="url(#cf-horizon)"><circle cx="30" cy="32" r="15" fill="#fff" mask="url(#cf-crescent)" /></g>
      <circle cx="47" cy="14" r="2.2" fill="#fff" />
      <path d="M11 47c5.25-4.5 10.5-4.5 15.75 0s10.5 4.5 15.75 0 10.5-4.5 15.75 0" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ badge = true }: { badge?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5">
      <LogoMark size={36} />
      <span className="text-[22px] font-semibold tracking-tight">Curfew</span>
      {badge && <span className="eyebrow hidden lg:inline !text-[11px] border border-line rounded px-1.5 py-0.5">ENS-LICENSED</span>}
    </Link>
  );
}

export function Nav() {
  return (
    <header className="sticky top-0 z-40 bg-white/85 backdrop-blur border-b border-line">
      <div className="max-w-[1280px] mx-auto px-5 md:px-10 h-[72px] flex items-center justify-between">
        <Logo />
        <nav className="hidden md:flex gap-8 font-mono text-[14px] text-ink/80">
          <Link href="/app" className="hover:text-pink">Dashboard</Link>
          <Link href="/how-it-works" className="hover:text-pink">How it works</Link>
          <Link href="/proof" className="hover:text-pink">Proof</Link>
          <Link href="/#faq" className="hover:text-pink">FAQ</Link>
        </nav>
        <div className="flex items-center gap-2">
          <a href={GITHUB} target="_blank" rel="noreferrer" className="hidden sm:inline-flex font-mono text-[14px] px-3 py-2 hover:text-pink">GitHub</a>
          <Link href="/app" className="btn btn-pink !py-2 !px-4 text-[15px]">Launch app</Link>
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-line mt-auto bg-surface">
      <div className="max-w-[1280px] mx-auto px-5 md:px-10 py-14 grid gap-10 md:grid-cols-4">
        <div className="md:col-span-2 space-y-4">
          <Logo />
          <p className="text-muted max-w-sm text-[15px]">
            AI agents that provide tokenized-stock liquidity around the clock. Built for ETHGlobal Agentic Markets.
            Testnet only. Not financial advice.
          </p>
        </div>
        <FootCol title="Product" links={[["Live dashboard", "/app"], ["How it works", "/how-it-works"], ["On-chain proof", "/proof"]]} />
        <FootCol title="Built on" links={[["Bloxchain", "https://bloxchain.app"], ["ENS", "https://ens.domains"], ["Uniswap v4", "https://docs.uniswap.org"], ["Source code", GITHUB]]} />
      </div>
      <div className="border-t border-line">
        <div className="max-w-[1280px] mx-auto px-5 md:px-10 py-5 eyebrow flex flex-wrap gap-4 justify-between">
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
      <div className="font-semibold mb-3">{title}</div>
      <ul className="space-y-2 text-[15px] text-muted">
        {links.map(([l, h]) => (
          <li key={l}>{h.startsWith("http")
            ? <a href={h} target="_blank" rel="noreferrer" className="hover:text-pink">{l}</a>
            : <Link href={h} className="hover:text-pink">{l}</Link>}</li>
        ))}
      </ul>
    </div>
  );
}
