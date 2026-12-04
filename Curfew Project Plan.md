# Curfew: Project Brief and Development Plan

> **ETHGlobal Agentic Markets (Dec 3–10, 2026)**
> Sponsors: **Bloxchain (ParticleCS)** (main), **ENS (ENSv2)**, **Uniswap Foundation**
> One-liner: *AI agents that provide tokenized-stock liquidity around the clock: they can always make your liquidity safer, never riskier without your permission, and their ENS name is their license to act.*

Last updated: **Dec 4, 2026 (IST)**. Items marked **⚠️ VERIFY** are not confirmed yet. Check them before relying on them.

---

## Table of contents

1. [The hackathon](#1-the-hackathon)
2. [Sponsors, prizes and requirements](#2-sponsors-prizes-and-requirements)
3. [Sponsor choice and why](#3-sponsor-choice-and-why)
4. [The pitch](#4-the-pitch)
5. [The problem, with evidence](#5-the-problem-with-evidence)
6. [The solution](#6-the-solution)
7. [Plain-language explanation (for non-finance people)](#7-plain-language-explanation)
8. [Competitive landscape and past winners](#8-competitive-landscape-and-past-winners)
9. [System architecture](#9-system-architecture)
10. [Smart contracts](#10-smart-contracts)
11. [Bloxchain integration in detail](#11-bloxchain-integration-in-detail)
12. [ENSv2 integration in detail](#12-ensv2-integration-in-detail)
13. [Cross-chain mandate sync (CCIP and fast path)](#13-cross-chain-mandate-sync)
14. [Uniswap v4 integration in detail](#14-uniswap-v4-integration-in-detail)
15. [The agent (off-chain)](#15-the-agent-off-chain)
16. [Data sources](#16-data-sources)
17. [Liquidity policy ladder](#17-liquidity-policy-ladder)
18. [Arbitrage bot and pool seeding](#18-arbitrage-bot-and-pool-seeding)
19. [Dashboard and judge panel](#19-dashboard-and-judge-panel)
20. [Demo plan](#20-demo-plan)
21. [Networks, addresses and resources](#21-networks-addresses-and-resources)
22. [Tech stack and repo structure](#22-tech-stack-and-repo-structure)
23. [Environment variables and keys](#23-environment-variables-and-keys)
24. [Day-1 check results](#24-day-1-check-results)
25. [Build plan, day by day](#25-build-plan-day-by-day)
26. [Submission checklists](#26-submission-checklists)
27. [Risks and mitigations](#27-risks-and-mitigations)
28. [Judge Q&A prep](#28-judge-qa-prep)
29. [Self-evaluation against judging criteria](#29-self-evaluation-against-judging-criteria)
30. [Glossary](#30-glossary)
31. [Sources](#31-sources)

---

## 1. The hackathon

| Item | Detail |
|---|---|
| Name | **ETHGlobal Agentic Markets** |
| Page | https://ethglobal.com/events/agenticmarkets |
| Format | Online |
| Dates | **Dec 3–10, 2026** (per the ENS DAO newsletter) |
| Submission deadline | **⚠️ VERIFY on the ETHGlobal dashboard.** One participant repo mentions a "build window 3–6 Dec"; others say Dec 10. Check the exact date, time and timezone. |
| Prize pool | $50,000+ |
| Theme prompts | "Build agents that pay for themselves. Build agents that trade onchain. Build markets agents can run. Build the rails agents talk on." |
| **Sponsor limit** | **A project can apply to at most 3 sponsors.** |

### Entry tracks
- **Start from scratch (Classic):** ✅ **Curfew enters this one.** It is a new build.
- **Continuity / "Ship a Feature":** for projects built before the event. Not us. Continuity-only prizes (Hedera "Built on Hedera" $1k, Uniswap Continuity $2k) do **not** apply.
- **Extend Open Source:** not us.

### Theme fit
- Main fit: **"build agents that trade onchain"** (agents manage live Uniswap LP positions).
- Secondary fit: **"build markets agents can run"** (agents act as the market maker for tokenized stocks).

### Finalist prizes (from ETHGlobal)
If selected as a finalist, each team member receives:

| Team size | Prize per person | Travel per person |
|---|---|---|
| Solo | 250 USDC | None |
| 2 people | 250 USDC | 250 USDC |
| 3–5 people | 1,000 USDC | 500 USDC |

Travel credit is valid for one in-person ETHGlobal hackathon within 365 days.

**Finalist pack (every finalist):** $828 off ETHGlobal Plus (Stripe checkout), special-edition finalist hoodie, $10,000 AWS credits (follow eg.to/how-to-aws and use the OrgID from the coupon).

> **Note:** solo finalists get much less. A 3–5 person team is worth it if you're aiming for a finalist slot.

### Scheduling conflict
The Agents Open for Business hackathon (Celo, Loops House) closes **Dec 7**. If you're still entering it, it overlaps build days 2–4.

---

## 2. Sponsors, prizes and requirements

All sponsors are listed here for reference. **We apply to Bloxchain, ENS and Uniswap.**

### 2.1 Bloxchain Protocol (ParticleCS): $1,750 ⭐ MAIN SPONSOR

**About:** Bloxchain Protocol provides programmable governed accounts with onchain guardrails for agents and teams: who may act, which contracts and actions are allowed, and what must wait for review before settlement. Open-source contracts (`@bloxchain/contracts`) and a TypeScript SDK (`@bloxchain/sdk`). Non-custodial smart accounts with runtime execution rules enforced onchain; works with any wallet or agent stack.

**Prize:** 🛡️ *Best Governed Agentic App with Bloxchain Protocol*: 1st $1,000, 2nd $500, 3rd $250.

**Brief:** "Several actors. One or many Accounts. Rules enforced on-chain." Go beyond a single bot holding one key, or off-chain checks that can be bypassed. Build an agentic application on Bloxchain where agents, automated systems or humans share authority under onchain guardrails.

**Directions they suggest:**
- **Multi-actor accounts:** split permissions across agents, automated checks or humans so no single key holds unchecked control.
- **Coordinated account fleets:** multiple governed accounts working together across treasuries, markets or autonomous services.
- **Review-before-settle flows:** routine operations run under pre-approved rules, while sensitive actions wait on hold to be reviewed, approved or cancelled.
- **Composable stacks:** pair Bloxchain guardrails with DeFi protocols, agent identity and payment rails.
- Extending an Account contract is optional and not required to win.

**Qualification requirements:**
- [ ] Build with the **latest public `@bloxchain/contracts` and `@bloxchain/sdk`**, using the **current official deployment addresses**
- [ ] Deploy on an officially supported network with **at least one governed Account**
- [ ] Public GitHub repo (setup, architecture, explorer and tx links)
- [ ] **2–4 minute demo video** showing **both an allowed and a rejected action enforced onchain**
- [ ] **Root-level `FEEDBACK.md`** in the repo
- [ ] Complete the **Bloxchain Builder Feedback Form** (https://forms.gle/DKkTisEkeEeh7nay7) with your repo URL and the FEEDBACK.md link
- [ ] **State in your submission write-up that you completed the form**

**Resources:**
- Docs: https://docs.bloxchain.app/developers
- GitHub: https://github.com/PracticalParticle/Bloxchain-Protocol
- Official addresses: https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/official-deployed-addresses.json
- SDK: https://www.npmjs.com/package/@bloxchain/sdk (v2.0.2 as of Dec 4)
- Contracts: https://www.npmjs.com/package/@bloxchain/contracts (v2.0.0 as of Dec 4)
- App: https://bloxchain.app

### 2.2 ENS: $5,000

**About:** ENS is the universal pointer for anything on the internet: human-readable names (`yourname.eth`) as a portable onchain profile. As AI agents become first-class onchain actors, ENS gives them a name, a reputation and a place to be found.

**Prize:** 🤖 *Best Integration of AI Agents with ENSv2*: 1st $2,000, 2nd $1,500, 3rd $1,000, 4th $500.

**Brief:** AI agents need persistent, human-readable identities, especially agents that pay for themselves, trade onchain and talk to each other. Build a functional project where ENSv2 gives your agents a name others can find, verify and pay. Suggested ideas:
- Manage an agent fleet as a **subtree of your namespace**: spawn new agents under it, or let an evolutionary loop prune weak ones and regrow the fleet.
- Use **Enhanced Access Control (EAC)** to delegate the right to edit specific records of a name to an agent, or let agents share them.
- Publish what an agent does and how to reach it over **MCP or A2A**.
- Link an agent's name to its entry in an **onchain agent registry**.
- List the **accounts it operates**, with each account's signed consent.
- Declare which **assets and chains it prefers to be paid in**.

**Qualification requirements:**
- [ ] It must be **obvious how ENS improves the agent's identity or discoverability**, not a cosmetic add-on
- [ ] Agent names **registered on Sepolia or Mainnet and resolving** (bonus for Mainnet)
- [ ] Demo must be **functional, with no hard-coded values**
- [ ] Submit with a **link to a working live demo**. **A video alone won't qualify.**

**Resources:**
- ENSIP-25 (AI agent registry name verification): https://docs.ens.domains/ensip/25
- ENSIP-26 (agent text records): https://docs.ens.domains/ensip/26
- ENSIP-28 (name-owned accounts): https://docs.ens.domains/ensip/28
- ENSIP-31 (payment preferences): https://docs.ens.domains/ensip/31
- ENSv2 docs: https://docs.ens.domains/ensv2/overview
- Agent-native CLI: https://github.com/ensdomains/ens-cli
- Building with AI: https://docs.ens.domains/building-with-ai/
- ENSv2 readiness (testable on Sepolia): https://docs.ens.domains/web/ensv2-readiness/
- Contract developer tutorial: https://docs.ens.domains/ensv2/tutorial-contract-developers/

### 2.3 Uniswap Foundation: $5,000

**About:** Uniswap is one of the largest DEX protocols. The stack includes v2, v3 and v4 contracts, developer tools, APIs, CCA (Continuous Clearing Auction) and Unichain.

**Prizes:**
- 🦄 *Build with Uniswap*: **$3,000** (open to all). 1st $1,500, 2nd $1,000, 3rd $500. ✅ **This is ours.**
- 🦄 *Build with Uniswap*: $2,000, **Continuity track only** (1st $1,000, 2nd $1,000). ❌ Not eligible.

**Brief:** Build on or integrate any part of the Uniswap stack: the Uniswap API, the AMM (v2, v3 or v4), CCA, or any other Uniswap protocol, including new v4 hooks, extensions or improvements to official repos, and tooling for the wider ecosystem.

**Qualification requirements:**
- [ ] Public GitHub repo with open-source code
- [ ] A **`FEEDBACK.md`** file
- [ ] A completed **Uniswap Developer Feedback Form** (https://developers.uniswap.org/hackathon-feedback) that includes the link to your FEEDBACK.md
- [ ] A README that **clearly points to the relevant contracts and lines of code** so they can verify your integration
- Submissions without these are reviewed and audited before winners are finalized.

### 2.4 Hedera: $15,000 (not chosen, for reference)
- ♻️ *Built on Hedera* ($1,000, Continuity only, split evenly): bring back a past Hedera project with substantive new work, a README separating old and new, and a demo of 5 minutes or less.
- 💰 *Most Profitable Agent* ($7,000: $4k / $2k / $1k): an agent with its own Hedera account that earns from real outside counterparties and pays for its own inputs; a revenue and cost ledger on HashScan; public repo; demo of 5 minutes or less. Extra points: mainnet, earning from other teams' agents, ledger on HCS, discoverable through UCP or a directory, ERC-8004 or HCS-14 identity.
- 🧠 *Smartest DeFi Agent* ($7,000: $4k / $2k / $1k): an AI agent that decides on and executes at least one DeFi action on Hedera. Extra points: live data, guardrails, an HCS audit trail, multiple agents, paying for data via x402, onchain identity.
- **Why not chosen:** Uniswap and Bloxchain aren't on Hedera, so it would split the build across chains.

### 2.5 Tachi: $1,750 (not chosen, for reference)
- 🤖 *Best Agentic App on Bitcoin with Tachi* ($1,000 / $500 / $250): EVM apps on Bitcoin with Tachi (SatVM, TAURUS vaults), deployed on Bitcoin Signet with a working end-to-end flow. Ideas: x402 on Tachi, an ERC-8004 hiring marketplace, guarded agentic DeFi showing both an allowed and a rejected action.
- **Why not chosen:** a separate Bitcoin environment that doesn't connect to the other sponsors.

---

## 3. Sponsor choice and why

**Chosen: Bloxchain (main) + ENS + Uniswap.** We chose for fit and use case, not prize size.

| Sponsor | Role in Curfew | Why it's essential |
|---|---|---|
| **Bloxchain** | Governed account with one-way authority | The product is a governed agent: allowed, held and rejected actions onchain |
| **ENSv2** | Mandate, license and fleet identity | The name controls whether the agent may act (not cosmetic) |
| **Uniswap v4** | Where the work happens | Live LP positions on real Robinhood test stock tokens |

**Which one is the main focus?** **Bloxchain.** The core of Curfew is an agent and an owner sharing control of funds under onchain rules. ENS sets the agent's authority and Uniswap is where it works, but the product itself is a governed agent account.

**Prize exposure if all three hit:** up to $1k + $2k + $1.5k (first places), plus a finalist slot.

---

## 4. The pitch

### One-liner
**Curfew lets AI agents provide tokenized-stock liquidity around the clock: they can always make your liquidity safer, never riskier without your permission, and their ENS name is their license to act.**

### Short pitch (30 seconds)
Tokenized stocks now trade 24/7 on Uniswap, but Wall Street is open only about 32 hours a week. When earnings or macro news land off-hours, pools trade on stale prices and informed traders pick off the liquidity providers. In four weeks, LPs in 656 tokenized-stock pools lost $9.65M to impermanent loss against $7.3M in fees. Curfew is a fleet of AI agents, one per stock, that read the event calendar and live prices, widen or pull liquidity before risky moments, and redeploy after prices settle. Every action runs through a Bloxchain governed account, and each agent needs a valid ENSv2 mandate to act.

### Demo opener
> *"Everything you see is live: real Robinhood stock tokens, real Uniswap v4, real market hours. Try to pick off our LP yourself."*

### Pitch line on why it matters
> *"Tokenized stocks can only trade 24/7 if someone is willing to provide liquidity 24/7. Right now, those people are losing money. Curfew makes that job safe."*

### The core rule
> **The LLM decides; the contracts limit what it can decide. The worst the agent can do is make you safer.**

### Line to borrow from Bloxchain's own docs
Bloxchain's docs say: *"A Uniswap-aware guard is a thing someone could build; the guard itself is not one."* **Curfew's adapter (CurfewVault) is that Uniswap-aware guard.**

---

## 5. The problem, with evidence

### 5.1 The market is big and trades while Wall Street sleeps
- Monthly DEX spot trading in tokenized stocks went from **$237M in January to almost $8B in December 2026**, and about **two-thirds happens at night or on weekends** when US markets are closed (usethebitcoin.com, Dec 2026 market report).
- xStocks have cleared more than $40B in cumulative volume, with about 300,000 holders and $858M in backing assets across eight chains (Coinpaprika).
- **Uniswap v4 holds about 73% of DEX liquidity for tokenized stocks on Robinhood Chain**; including v2, v3 and UniswapX, Uniswap's share is about **99%** (CryptoBriefing).
- The NYSE's owner (ICE) is backing **OKX-ICE**, whose proposed 24/7 stock-token pools run **on XLayer using Uniswap v4** (CryptoSlate). OKX-ICE launched for eligible US customers on Ethereum-based infrastructure under a five-year SEC exemption (Forbes, Nov 2026).
- The SEC approved Nasdaq's tokenized securities rule in March 2026.

### 5.2 LPs lose money
- **Across 656 tokenized-stock pools on five chains over four weeks (Oct 14 to Nov 10): LPs kept $7.30M in fees and lost $9.65M to impermanent loss** (Bitquery).
- **Pre-market and after-hours trades cost them the most:** about **$11 per $10k traded pre-market** and about **$7 after hours** (Bitquery). Earnings are usually released in exactly those windows.
- Aerodrome and Robinhood Chain Uniswap pools were **below zero a minute after a trade** when compared to the Hyperliquid perp (Bitquery).

### 5.3 Stale prices off-hours
- Regular NYSE and Nasdaq trading covers only **32.5 hours of a 168-hour week** (RedStone COO, via TechFlow).
- Nothing guarantees fees will outweigh losses from **stale pricing, adverse selection and inventory imbalances** (TechFlow).
- Weekend premium and discount gaps of **8% or more** are documented (Apify tokenized-equity monitor).
- Uniswap's own support page warns: off-hours traders may face **constrained liquidity and increased slippage**, and prices may move significantly at the underlying market's open and close.
- OKX-ICE's own notice says pool prices can diverge from underlying shares, especially outside regular hours.

### 5.4 Thin liquidity and volatility
- Stock-token trading typically happens on thin liquidity (Four Pillars).
- **The IMF found tokenized stocks were about 1.5 times as volatile as the same shares in traditional markets**, partly because more than half their trading happens when US markets are closed (Forbes, citing the IMF's October GFSR).

### 5.5 It's all manual today
To protect themselves, LPs must track earnings dates, market sessions and halts for every stock and pull or widen liquidity by hand. No tool does this. A Dune report on the top 200 pools found **about $500M out of range in any given week**, and argued the bottleneck is the LP's attention, not the pool contract.

### 5.6 Concentration amplifies losses
- **A 25% rise costs a full-range LP 0.62%, but 8.7% inside a 0.9–1.11 range** (Coinpaprika). Narrower ranges get hit harder by sudden jumps.
- Over 12 months on Ethereum's eight busiest v3 pools, LPs collected $41.6M in fees and ended $20.4M behind holding (Bitquery).

### 5.7 What happens if nobody fixes it
1. LPs keep losing, so they leave.
2. Pools get thinner, so prices get worse for traders.
3. Thin pools swing harder and are easier to manipulate.
4. Swings spill into real markets. The SEC asked how overnight token trading could affect opening and closing processes on conventional exchanges.
5. Issuers push back: 16 issuers objected to the OKX-ICE plan.
6. **Worst case: 24/7 tokenized stocks stall** and trading drifts back to centralized venues.

**Curfew attacks the first link in that chain:** stop LPs being picked off around known risky moments.

---

## 6. The solution

**Curfew** is a fleet of AI agents, **one per stock**, each managing a Uniswap v4 LP position on tokenized stocks:

1. **Knows what's coming:** reads the real market session clock, earnings and economic calendars, and live reference prices.
2. **De-risks before risky moments:** **widens the range first** and pulls only partially (so traders still get filled), with an emergency pull on surprise price divergence.
3. **Redeploys after prices settle,** in steps: small amounts automatically, full size only with owner approval.
4. **Can't go rogue:** every action goes through:
   - **CurfewVault (the Uniswap-aware guard):** separate functions per risk level, with size caps.
   - **A Bloxchain governed account:** instant, held or rejected actions enforced onchain.
   - **An ENSv2 mandate:** a valid, unexpired, non-revoked name is required to act.
5. **Public and explainable:** each agent's ENS name shows live status ("WIDENED until 09:45 ET, TSLA earnings") and a performance report, and every action carries a plain-English reason from the LLM.

### What it's NOT
- **Not a swarm.** One decision agent per stock, the same code, no chatter between agents. A fleet, not a swarm. Swarms add latency, failure modes and injection surface, and judges have seen too many of them.
- **Not just a hook.** A hook knows the clock; Curfew knows events and manages positions under governance. A hook is an optional stretch add-on.

---

## 7. Plain-language explanation

*(For explaining to people who know nothing about stocks.)*

1. **A stock** is a tiny piece of a company. Its price goes up or down as people's view of the company changes.
2. **The stock market** has opening hours: roughly 9:30 AM to 4 PM New York time on weekdays. Nights and weekends it's closed.
3. **Tokenized stocks** are crypto tokens that each track one real stock. One "Tesla token" is worth about one Tesla share. They trade on crypto apps that **never close**.
4. **The crypto shop (Uniswap)** has no shopkeeper. It's a shared jar (a **pool**) holding Tesla tokens and dollars. Anyone can swap. People who fill the jar (**liquidity providers**) earn a small tip on every swap.
5. **The problem:** Tesla announces big news at 4:05 PM after the real market closes. The jar doesn't read the news and still sells at the old price. Fast traders buy the cheap tokens, and the jar-fillers lose. *Like a lemonade stand with a fixed price: overnight a heatwave is announced, and someone buys all your lemonade at the old price before you wake up.*
6. **Why nobody fixes it:** you'd have to watch every company's schedule and take your money out before every announcement. Nobody has time.
7. **Curfew:** an AI that knows the schedule, moves most of your money out of reach just before big news, and puts it back when prices settle.
8. **Why the AI can't steal:** a smart safe (Bloxchain) lets it always move money back to safety, needs your permission to put a lot at risk, and blocks sending money anywhere else. An ID card with an expiry date (ENS) says what it may do, and cancelling it stops the AI instantly.

**One sentence:** Curfew is an AI that protects people who lend their money to 24/7 stock-token shops by pulling the money out before big news and putting it back after, and it can never run off with the money.

### Widening explained simply
Instead of closing the shop before big news, Curfew puts most of the stock in the back room, so the shop stays open but can't be cleaned out at the old price. Technically: move the position from a narrow range like $390–$410 to a wide one like $300–$500, so less money sits near the current price.

---

## 8. Competitive landscape and past winners

### 8.1 Direct and adjacent competitors

| Project | What it did | How Curfew differs |
|---|---|---|
| **StockShield** (HackMoney 2026) | A v4 hook with session-based dynamic fees for tokenized-stock LPs (base fees of 5–50 bps across seven market states). No prize found. | A hook only knows the clock. Curfew knows **events** and manages the LP's **own position** under **governance**. They complement each other. |
| **Batas** (ETHOnline 2026, ENSv2 2nd place) | ENSv2 subname as a binding kill switch for a trading agent on 1inch Aqua: limits it can't widen, a name you can revoke | Curfew: a per-ticker **fleet**, a **public market status**, **one-way authority** on Bloxchain, and Uniswap LP management on tokenized stocks |
| **ENShell** (Cannes 2026 finalist) | Agent trust score and strikes in ENS text records | Curfew's ENS name **gates actions**; it isn't only a scoreboard |
| **allowance.eth** (NYC 2026, ENS prize) | Spending policies on the agent's ENS identity | Same idea family; Curfew enforces through Bloxchain and the vault on a different chain |
| **AgentMandate, UniswapExeGuard, SafeAgentVault, Bound** | Policy-bounded agent wallets, beforeSwap caps | The general "policy wallet" space is crowded. Curfew's edge is the domain, event awareness and the one-way rule. |
| **Herald** (Agentic Markets, same event) | A known team targeting the same three sponsors (Uniswap, ENS, ParticleCS/Bloxchain) | **Expect direct competition.** The tokenized-stock domain and live demo are our edge. |

### 8.2 Past winner patterns

**ENS winners** (Herit 1st and Batas 2nd at ETHOnline; ENShell, allowance.eth, Hermes, AgentIndex, AgentRankr):
- The **name does a job.** Something reads the name and acts on it (inheritance unlock, kill switch, access).
- They use **ENSv2-specific features** (EAC, expiry, revocation, soulbound) as the mechanism itself.
- Cosmetic naming loses.

**Uniswap winners** (TARE, lptoken.fun, Sentinel, Zuno, Moai, LPLens, HookRank, V4 Replayer, Pool Party, r00t.fund):
- **LP management for a real user** (rebalancing, rescuing out-of-range positions, stop-loss), or **hook and tooling depth**.
- "Chat-to-swap" agent swarms (UniAgent, Rumble, Sovereign Swarm) do **not** win.
- LPs come up again and again; plain swapping almost never wins.

**Bloxchain:** a new sponsor with **no past winners**. Judging taste is unknown, but the field is probably small.

**Common traits of winners:**
1. The sponsor's tech carries the product. Remove it and it breaks.
2. It fits in one line.
3. It uses the newest features (ENSv2 EAC and expiry, v4 hooks).
4. There's a real user with a real loss.
5. There's verifiable onchain proof: a live demo, no hard-coded values, a README pointing to exact lines.
6. Agent-safety finalists use hard boundaries, not prompt policies.

---

## 9. System architecture

```
                         ┌──────────────────────── Ethereum Sepolia ─────────────────────────┐
                         │  ENSv2                                                            │
                         │   curfew.eth (parent, ours)                                       │
                         │    ├─ tsla.curfew.eth  (expiry, records: operator, policy,        │
                         │    ├─ amd.curfew.eth    status, report, ENSIP-28 accounts, A2A)   │
                         │    └─ ...                                                         │
                         │  CurfewMandateBeacon  ── reads ENS on-chain ──► CCIP Router ──┐   │
                         └───────────────────────────────────────────────────────────────┼───┘
                                                                                         │ CCIP lane (v1.6.0)
 ┌─────────── Off-chain ───────────┐                                                     ▼
 │ Agent runtime (1 per ticker)    │      ┌──────────────── Robinhood Chain Testnet (46630) ─────────────┐
 │  • session clock / calendar     │      │  CurfewMandateRegistry  ◄── CCIP receiver (grant/extend/any) │
 │  • divergence watcher (code)    │      │        ▲                ◄── Fast-path relayer (revoke/tighten │
 │  • LLM decide() → JSON action   │      │        │ isValid / caps                      ONLY)           │
 │  • policy validator             │      │  CurfewVault (per ticker) ── Uniswap-aware guard             │
 │  • signs Bloxchain meta-tx  ────┼──┐   │     ▲  holds v4 position + idle tokens                       │
 │ Broadcaster key (submits)  ─────┼──┼──►│  Bloxchain BasicAccount (governed)                           │
 │ Fast-path relayer (revoke-only) │  │   │     roles: OWNER / AGENT_SIGNER / BROADCASTER                │
 │ Arb bot (keeps pool ≈ real px)  │  │   │     guard whitelist: target=CurfewVault, selectors only      │
 │ Dashboard + Judge panel (web)   │  │   │  Uniswap v4: PoolManager, PositionManager, StateView         │
 └─────────────────────────────────┘  │   │     TSLA/tUSDC pool, AMD/tUSDC pool (+ optional CurfewHook)  │
        ▲  Hyperliquid xyz perps      │   │  Robinhood test Stock Tokens (TSLA, AMD, AMZN, PLTR, NFLX)   │
        ▲  Pyth (regular hours)       └──►└──────────────────────────────────────────────────────────────┘
        ▲  Finnhub calendar
```

### Layers
1. **Agent (off-chain):** deterministic watchers plus LLM judgment. It signs Bloxchain meta-transactions.
2. **CurfewVault (46630):** holds the position and idle tokens; exposes risk-tiered functions; checks the mandate and caps; sends funds only back to the governed account.
3. **Bloxchain BasicAccount (46630):** the governed account; roles and a target and function whitelist; instant, held or rejected execution.
4. **CurfewMandateRegistry (46630):** a mirror of each ENS mandate; written by CCIP (any change) and the fast-path relayer (only reductions).
5. **ENSv2 (Sepolia):** source of truth for the mandate; the fleet subtree; EAC; status and report records.
6. **Uniswap v4 (46630):** pools and positions; an optional CurfewHook.

---

## 10. Smart contracts

All sketches below are **starting points, not final code**. Use Foundry.

### 10.1 `CurfewVault.sol` (one per ticker, on 46630)

**Purpose:** the Uniswap-aware guard. Bloxchain's guard checks only `(target, selector)` and never reads amounts, so **all amount and range logic lives here**.

**Key design decisions:**
- The vault **holds** the v4 position NFT and idle tokens. (Simpler than giving an adapter approval over NFTs held by the account.)
- **Only the Bloxchain governed account** may call state-changing functions (`onlyAccount`).
- Funds can **only** go back to the governed account. There's no arbitrary transfer function.
- Every action first checks `mandateRegistry.isActive(tickerNode)` and the caps.
- In v4, **you can't change a position's range in place**. Widening means decreasing or burning the old position and minting a new one with the wider ticks, using `PositionManager.modifyLiquidities(bytes unlockData, uint256 deadline)` with actions such as `DECREASE_LIQUIDITY`, `BURN_POSITION`, `MINT_POSITION`, `SETTLE_PAIR` and `TAKE_PAIR`.

**Functions by risk level:**

| Function | Risk | Bloxchain path | Vault checks |
|---|---|---|---|
| `widen(int24 newLower, int24 newUpper)` | Reduces risk | Instant (meta request-and-approve) | Mandate active; new range ⊇ old range (must be wider); range ≤ `maxWidthTicks` |
| `pull(uint16 bps)` | Reduces risk | Instant | Mandate active (**or not**: pulling allowed even if the mandate is revoked); bps ≤ 10000 |
| `emergencyPull()` | Reduces risk | Instant | Pull 100% (or `emergencyBps`) into the vault |
| `redeploy(uint256 amount0, uint256 amount1, int24 lower, int24 upper)` | Adds risk | Instant | Mandate active; amount ≤ `maxRedeploySmall`; `block.timestamp ≥ lastDeRisk + cooldown`; pool price within `maxDeviationBps` of the reference (an oracle snapshot pushed by the agent and bounded, or StateView sanity); range width ≥ `minWidthTicks` |
| `redeployLarge(...)` | Adds risk | **Held** (time-delay request; owner approves) | Mandate active; amount ≤ `maxRedeployLarge`; deviation check |
| `returnToAccount(token, amount)` | Neutral | Owner only (held) | Recipient is hard-coded to the governed account |
| Anything else | n/a | **Rejected** by the Bloxchain whitelist | n/a |

**Design note: reducing risk never needs the mandate.** If the mandate is revoked, the agent (and owner) can still `pull` and `emergencyPull`, because those only make things safer. Everything that **adds risk** requires an active mandate. This is the one-way rule built into the contract.

**Events (for the dashboard and audit trail):**
```solidity
event Widened(bytes32 indexed ticker, int24 oldLower, int24 oldUpper, int24 newLower, int24 newUpper, bytes32 reasonHash);
event Pulled(bytes32 indexed ticker, uint16 bps, uint256 amount0, uint256 amount1, bytes32 reasonHash);
event Redeployed(bytes32 indexed ticker, uint256 amount0, uint256 amount1, int24 lower, int24 upper, bool large, bytes32 reasonHash);
event IssuerPaused(bytes32 indexed ticker);
```
`reasonHash` = keccak256 of the LLM's plain-English reason (full text stored off-chain and in the ENS `report` record).

**Sketch:**
```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

interface ICurfewMandateRegistry {
    struct Mandate {
        bool active;
        uint64 expiry;          // mirrored from ENS name expiry
        uint128 maxRedeploySmall;
        uint128 maxRedeployLarge;
        uint32 cooldownSec;
        uint16 maxDeviationBps;
        int24 minWidthTicks;
        int24 maxWidthTicks;
        uint64 version;         // monotonically increasing (from CCIP)
    }
    function get(bytes32 tickerNode) external view returns (Mandate memory);
    function isActive(bytes32 tickerNode) external view returns (bool);
}

contract CurfewVault {
    address public immutable account;           // Bloxchain governed account
    ICurfewMandateRegistry public immutable registry;
    bytes32 public immutable tickerNode;        // namehash of tsla.curfew.eth
    // + PositionManager, PoolKey, tokenId, lastDeRiskAt, ...

    modifier onlyAccount() { require(msg.sender == account, "not account"); _; }
    modifier needsMandate() { require(registry.isActive(tickerNode), "mandate inactive"); _; }

    function widen(int24 newLower, int24 newUpper, bytes32 reasonHash) external onlyAccount { /* ⊇ check, burn+mint */ }
    function pull(uint16 bps, bytes32 reasonHash) external onlyAccount { /* decrease liquidity, keep tokens in vault */ }
    function emergencyPull(bytes32 reasonHash) external onlyAccount { /* pull max */ }
    function redeploy(uint256 a0, uint256 a1, int24 lo, int24 hi, bytes32 reasonHash) external onlyAccount needsMandate { /* caps, cooldown, deviation */ }
    function redeployLarge(uint256 a0, uint256 a1, int24 lo, int24 hi, bytes32 reasonHash) external onlyAccount needsMandate { /* larger cap */ }
    function returnToAccount(address token, uint256 amount) external onlyAccount { /* transfer to account only */ }
}
```

**Issuer pause:** Robinhood `Stock` tokens have `paused()` and a blocklist (`onlyNotBlocked`). If a transfer reverts with `IsPaused`, the vault (or the agent, before sending) should detect `paused()` and emit or report **"issuer paused"** instead of retrying.

### 10.2 `CurfewMandateRegistry.sol` (on 46630)

**Purpose:** a mirror of each ENS mandate on the execution chain.

**Write rules (the key design rule):**
- **CCIP receiver:** may set **any** field (grant, extend, tighten, revoke), but only if `version` > the stored version (prevents replay or out-of-order delivery).
- **Fast-path relayer:** may only **reduce** authority:
  - set `active = false`
  - lower `maxRedeploySmall` or `maxRedeployLarge`
  - raise `cooldownSec`
  - lower `maxDeviationBps`
  - raise `minWidthTicks` (wider minimum is safer)
  - **Anything else reverts.**
- Admin: set the CCIP receiver and relayer addresses (owner-controlled, ideally through Bloxchain too).

```solidity
function relayerTighten(bytes32 node, Mandate calldata m) external onlyRelayer {
    Mandate memory cur = mandates[node];
    require(!m.active || cur.active, "cannot activate");
    require(m.expiry <= cur.expiry, "cannot extend");
    require(m.maxRedeploySmall <= cur.maxRedeploySmall && m.maxRedeployLarge <= cur.maxRedeployLarge, "cannot raise caps");
    require(m.cooldownSec >= cur.cooldownSec, "cannot shorten cooldown");
    require(m.maxDeviationBps <= cur.maxDeviationBps, "cannot loosen deviation");
    require(m.minWidthTicks >= cur.minWidthTicks, "cannot narrow min width");
    // keep version unchanged; CCIP remains source of truth
    mandates[node] = m;
}
```

`isActive(node)` = `active && block.timestamp < expiry`.

### 10.3 `CurfewCCIPReceiver.sol` (on 46630)
- Inherits Chainlink `CCIPReceiver`.
- Accepts messages **only** from the Sepolia chain selector **and** from our `CurfewMandateBeacon` address.
- Decodes `(bytes32 node, Mandate m)` and writes to the registry.

### 10.4 `CurfewMandateBeacon.sol` (on Sepolia)
- **Permissionless:** anyone can call `sync(node)` (paying the CCIP fee).
- Reads the ENSv2 state **onchain**: name expiry and status from the registry, plus the policy and operator records from the resolver.
- Builds the `Mandate` struct and increments `version` (store a per-node counter).
- Sends it through the CCIP router to the Robinhood testnet receiver.
- **Pattern precedent:** NameGate (ETHOnline) used a permissionless beacon that reads ENSv2 onchain and ships the state to Hedera over Chainlink CCIP.

### 10.5 `CurfewHook.sol` (STRETCH, on 46630)
- A Uniswap v4 hook on the TSLA and AMD pools (the pool must be created with the dynamic-fee flag).
- `beforeSwap`: reads the vault or registry status. When the Curfew status is "WIDENED" or "PULLED" (event window), it returns a **higher fee override**, paying LPs for the risk instead of having them leave.
- Requires hook address mining (flags in the address). Use the v4 template, `HookMiner`, or a CREATE2 deployer.
- Only build it if days 1–5 are on schedule.

### 10.6 Test tUSDC (on 46630)
- A simple mintable ERC-20 (6 decimals) as the quote token. There's no official USDC on the testnet pools we use.

---

## 11. Bloxchain integration in detail

### 11.1 What we confirmed from their repo (Dec 4)
- **Official deployment on `robinhood-testnet` (chain 46630)** and `robinhood` mainnet (4663): catalog `createx-v1.1.0`, mirrored 2026-12-02.
- **Same addresses on every supported network** (CreateX catalog):

| Contract | Address |
|---|---|
| EngineBlox (library) | `0x3500b5a7b73d691b32cec7bb7346dc16e78808a3` |
| SecureOwnableDefinitions | `0x45daf8a1ad56f9d6095df38e562dddcdbc2652e7` |
| RuntimeRBACDefinitions | `0xebf95ea80e5a5576f49b1458babbe5694e01c895` |
| GuardControllerDefinitions | `0xc3978841885f8c6f7b408b7264c63842d66d0b2c` |
| BasicAccount (template) | `0xcd82b509a099b69e612ebc8c20bbe9f900b17402` |
| BasicFactory | `0xd0b7fb73518a6f02a06213c909ecb9f410c48da8` |
| Deployer | `0xa8088ad31bcd1459d12ae6355119d3f4bf37d751` |

- **⚠️ Gas gotcha:** creating an account through BasicFactory on 46630 used about **16.28M gas**. Their network overlay sets **`sendWithGasLimit` / `maxTxGas` = 30,000,000**. The SDK's simulate-and-send must use this limit.
- Always re-check `official-deployed-addresses.json` before deploying. Their requirement is "current official deployment addresses".

### 11.2 How Bloxchain works (what matters for us)
- **Account = BasicAccount** (SecureOwnable + RuntimeRBAC + GuardController), cloned through **BasicFactory**.
- **GuardController:** guarded execution of external calls. **It checks only `(target, selector)`**: the target must be whitelisted for that function selector, otherwise it reverts `TargetNotWhitelisted(target, selector)`. **It never decodes calldata, so it does not bound amounts.** (Their docs say outright that a whitelist is not a spend limit.)
- **RuntimeRBAC:** roles with per-selector permissions, as a bitmap of `TxAction`s:
  - `EXECUTE_TIME_DELAY_REQUEST`, `EXECUTE_TIME_DELAY_APPROVE`, `EXECUTE_TIME_DELAY_CANCEL`
  - `SIGN_META_REQUEST_AND_APPROVE`, `SIGN_META_APPROVE`, `SIGN_META_CANCEL`
  - `EXECUTE_META_REQUEST_AND_APPROVE`, `EXECUTE_META_APPROVE`, `EXECUTE_META_CANCEL`
- **Time-delay path:** `executeWithTimeLock` creates a pending transaction with `releaseTime = now + timeLockPeriodSec`; `approveTimeLockExecution` (direct) **enforces `releaseTime`**.
- **Meta path:** `requestAndApproveExecution(metaTx)`: an authorized signer signs off-chain (EIP-712) and an authorized executor submits. **Meta approval does NOT enforce the timelock** (by design: a "time-flexible escape hatch").
- **⚠️ One role can't hold both halves:** a role can't have both a `SIGN_META_*` and an `EXECUTE_META_*` action for the same selector (`ConflictingMetaTxPermissions`). **Meta-transactions always need two different keys:** a signer and a broadcaster.
- **Signatures:** EIP-712 raw digest. **Don't use `personal_sign` or viem `signMessage`** on the digest; use `signTypedData` or `sign({ hash })`. **No ERC-1271:** the signer must be an EOA.
- **Nonces:** per-signer sequential nonce, so submit one signer's meta-transactions **in order**.
- Batch configuration: roles via RuntimeRBAC batches; schemas and whitelists via guard config batches (`guardConfigBatchRequestAndApprove`; actions include `ADD_TARGET_TO_WHITELIST` and `REGISTER_FUNCTION`).

### 11.3 Curfew's Bloxchain configuration (per ticker)

**Keys and roles:**

| Key | Role | Purpose |
|---|---|---|
| Owner EOA (you or the "DAO") | OWNER | Approves held actions; configures the account |
| Agent signer EOA (per ticker) | `AGENT_SIGNER` | Signs meta-transactions for instant actions; can only *request* held actions |
| Broadcaster EOA (shared, can be the relayer) | `BROADCASTER` | Submits signed meta-transactions (pays gas) |
| Owner meta signer (optional) | `OWNER_SIGNER` | Signs meta-approve for held actions (lets the owner approve early) |

**Function schemas to register (selectors on CurfewVault):** `widen`, `pull`, `emergencyPull`, `redeploy`, `redeployLarge`, `returnToAccount`.

**Target whitelist:** each selector → **only** the CurfewVault address for that ticker.

**Permission matrix:**

| Selector | AGENT_SIGNER | BROADCASTER | OWNER / OWNER_SIGNER | Result |
|---|---|---|---|---|
| `widen`, `pull`, `emergencyPull`, `redeploy` | `SIGN_META_REQUEST_AND_APPROVE` | `EXECUTE_META_REQUEST_AND_APPROVE` | (also allowed) | **Instant** ✅ |
| `redeployLarge` | `EXECUTE_TIME_DELAY_REQUEST` **only** | `EXECUTE_META_APPROVE` | `EXECUTE_TIME_DELAY_APPROVE` (direct, after timelock) **or** `SIGN_META_APPROVE` (early approval) | **Held** ⏸ |
| `returnToAccount` | none | (meta execute if the owner signs) | Owner request and approve | Owner only |
| Any `transfer`, `approve`, other target | none | none | n/a | **Rejected** ❌ (`TargetNotWhitelisted` or no permission) |

> ⚠️ **Never give AGENT_SIGNER any approve permission on `redeployLarge`**, or it could collapse the timelock through meta-approve. Only the owner side gets approval rights.

**Timelock period:** short enough for a demo (for example 2–5 minutes) and long enough to show "held". The owner can approve early by meta-approve during the demo.

### 11.4 What to show Bloxchain judges
- **Allowed:** `pull` or `widen` executed instantly through a meta-transaction (show the tx on the explorer).
- **Held:** `redeployLarge` pending, then approved by the owner (show both txs).
- **Rejected:** an injected "transfer funds to 0xabc" reverts onchain (`TargetNotWhitelisted` or a permission error). Show the failed tx.
- **Multi-actor:** agent signer, broadcaster and owner are different keys with split authority.
- **Fleet:** multiple governed accounts (TSLA, AMD) working together (their "coordinated account fleets" direction).

---

## 12. ENSv2 integration in detail

### 12.1 Status (confirmed Dec 4)
- **ENSv2 beta is live on Sepolia**, with a clean testnet redeploy on **Sept 15, 2026**. ensjs PR #380 targets this redeploy.
- **Enhanced Access Control** (role-based permissions replacing v1 fuses) can **delegate specific rights, like letting an account edit only certain text records** on a name.
- Expiry is an **absolute Unix timestamp**, readable onchain from the registry `State` (status, expiry, latestOwner, tokenId, resource).
- **⚠️ Expiry can only increase** (`newExpiry >= oldExpiry`). **You can't revoke by shortening expiry.**
- The grace period in ENSv2 is 28 days (relevant only for top-level names).
- Registry-walking views moved to a standalone **UniversalHelper** (`findExactOwner`, `findNearestOwner`). ensjs verified on Sepolia against `0x1d4cd7545d456f3b6A7E4380182279AFcFa887b6`. **⚠️ VERIFY** the current address in the ENS docs.
- Precedents using ENSv2 on Sepolia: NameGate (permission-scoped resolver records, CCIP beacon), Herit (EAC and liveness), names-as-keys (expiry and generation checks).

### 12.2 Namespace design
- Parent: **`curfew.eth`** (or any name you register on ENSv2 Sepolia; registration uses commit-reveal, with fees in test stablecoins).
- **Fleet subtree:** one subname per ticker: `tsla.curfew.eth`, `amd.curfew.eth`, `amzn.curfew.eth`, `pltr.curfew.eth`, `nflx.curfew.eth`.
- Spawn a subname when adding a ticker; prune it (revoke the operator, let it expire) when removing one. This is the "fleet as a subtree, spawn and prune" idea from ENS's brief.
- Use a **Permissioned Resolver** so EAC scopes who can write which records.

### 12.3 Records schema (per ticker name)

| Key | Example | Writer (EAC) | Purpose |
|---|---|---|---|
| `curfew.operator` | `0xAgentSigner…` | **Owner** | The authorized agent key. **Clearing it = revoke.** |
| `curfew.policy` | JSON or packed: `{"maxRedeploySmall":"1000e18","maxRedeployLarge":"5000e18","cooldownSec":900,"maxDeviationBps":150,"minWidthTicks":600,"maxWidthTicks":20000,"preEventMin":30,"postOpenMin":15}` | **Owner** | Caps and policy read by the beacon |
| `curfew.ticker` | `TSLA` | Owner | Which stock |
| `curfew.vault` | `eip155:46630:0xVault…` | Owner | Where it operates |
| `curfew.status` | `WIDENED until 09:45 ET (TSLA earnings)` | **Agent** | Public live status |
| `curfew.report` | `{"pnlVsPassive":"+412.50","events":3,"lastReason":"…"}` | **Agent** | Performance and reasoning |
| ENSIP-28 `accounts[46630]` | the Bloxchain account and vault, with signed consent | Owner | Name-owned accounts with consent |
| ENSIP-26 agent records | description, MCP or A2A endpoint | Owner | Discoverability (A2A is a stretch) |
| ENSIP-25 | link to an ERC-8004 registry entry | Owner | Stretch: only if a registry is available on Sepolia |
| ENSIP-31 | payment preferences | Owner | Stretch: only if relevant |

**EAC:** the owner holds the mandate records (`operator`, `policy`, `ticker`, `vault`, accounts); the agent's key gets write permission **only** on `curfew.status` and `curfew.report`.

### 12.4 How revocation works
1. The owner clears `curfew.operator`, or sets `curfew.policy` to `{"active":false}`, or removes the agent's EAC role.
2. **Fast path:** the relayer sees the record change on Sepolia (polling or events) and calls `registry.relayerTighten(node, {active:false,…})` on 46630. Takes **seconds**.
3. **CCIP path:** anyone calls `beacon.sync(node)`, and the mandate (including `active=false`) arrives after Sepolia finality, in **minutes**.
4. Once it's inactive on 46630, `redeploy` and `redeployLarge` revert ("mandate inactive"). **`pull` and `emergencyPull` still work**, because reducing risk is always allowed.

### 12.5 What to show ENS judges
- Names resolve on Sepolia (the ENS app and an explorer).
- **The name gates real actions:** revoke, then the agent's next risk-adding transaction fails onchain.
- Fleet subtree: spawn a new ticker live, or show several.
- EAC: the agent can update `status` but **cannot** edit `operator` or `policy` (show a failed attempt).
- ENSIP-28 linking to the governed account on 46630.
- **Live demo link** (required) with nothing hard-coded: the dashboard resolves everything from ENS.

---

## 13. Cross-chain mandate sync

### 13.1 Why it's needed
ENSv2 lives on **Sepolia**; execution happens on **Robinhood testnet (46630)**. A contract on 46630 can't read Sepolia directly.

### 13.2 Decision: Option A with two paths

| | CCIP path | Fast path (our relayer) |
|---|---|---|
| **Can do** | Grant, extend, tighten, revoke (anything) | **Only** revoke or tighten |
| **Speed** | Slow: waits for Sepolia finality (roughly 15–20 min ⚠️ VERIFY) | Seconds |
| **Trust** | Chainlink CCIP network; permissionless trigger | Us |
| **Worst case if it misbehaves** | Delays | Can freeze the agent, never grant power or move funds |

**Same rule as the rest of Curfew: making things safer is instant; making them riskier goes through the trust-minimized path.**

### 13.3 CCIP details (confirmed Dec 4)
- **Chainlink CCIP supports Robinhood Chain Testnet** (added Mar 13, 2026), with a **lane to Ethereum Sepolia (v1.6.0)**.
- Robinhood testnet chain selector: **`2032988798112970440`**
- Robinhood testnet router: `0x30D1…7e7C` (**⚠️ get the full address** from https://docs.chain.link/ccip/directory/testnet/chain/robinhood-testnet)
- Fee tokens on Robinhood testnet: LINK, WETH, native ETH. **On Sepolia, pay fees in LINK (Chainlink faucet) or native ETH.**
- **⚠️ VERIFY** the Sepolia → Robinhood lane direction is active (the directory lists lanes; check the outbound lane from Sepolia).

### 13.4 Fallback
If CCIP doesn't work in time, let the relayer handle grants too and **disclose it in the README**. That gives up the trust-minimized story but keeps a working demo.

### 13.5 Demo implication
Grants are slow, so **mint and sync mandates before recording or judging**. Do **revokes live** through the fast path.

---

## 14. Uniswap v4 integration in detail

### 14.1 Uniswap on Robinhood Chain
- **Uniswap v2, v3, v4 and UniswapX are live on Robinhood Chain mainnet (4663)**, with Uniswap web app, wallet and API support from day one (Uniswap blog, July 2, 2026). The API uses chain ID 4663.
- **Testnet 46630:** confirmed Dec 4 through the Blockscout API that **`PoolManager` and `PositionManager` are verified contracts at the same addresses as mainnet.**

| Contract | Address (mainnet 4663; ✅ = confirmed on testnet 46630) |
|---|---|
| PoolManager ✅ | `0x8366a39cc670b4001a1121b8f6a443a643e40951` |
| PositionManager ✅ | `0x58daec3116aae6d93017baaea7749052e8a04fa7` |
| StateView ⚠️ VERIFY on 46630 | `0xf3334192d15450cdd385c8b70e03f9a6bd9e673b` |
| V4Quoter ⚠️ VERIFY on 46630 | `0x8dc178efb8111bb0973dd9d722ebeff267c98f94` |
| v3 NonfungiblePositionManager (mainnet; reference) | `0x73991a25c818bf1f1128deaab1492d45638de0d3` |
| Universal Router, Permit2 | ⚠️ get from `Uniswap/contracts` → `deployments/4663.md`, then verify on 46630 |

Source: https://github.com/Uniswap/contracts/blob/main/deployments/4663.md

### 14.2 Pools to create
- **TSLA / tUSDC** and **AMD / tUSDC** (add more tickers if faucet amounts allow).
- Fee tier: for example 0.30% static, or a **dynamic-fee pool** if building CurfewHook.
- Tick spacing consistent with the fee tier.
- Two LP positions per pool:
  1. **Passive LP:** a plain EOA or contract with the same initial range and size (the control group).
  2. **Curfew LP:** held by CurfewVault.

### 14.3 Position operations (PositionManager)
- `modifyLiquidities(bytes unlockData, uint256 deadline)` with encoded actions:
  - Mint: `MINT_POSITION` + `SETTLE_PAIR`
  - Pull: `DECREASE_LIQUIDITY` + `TAKE_PAIR` (to the vault)
  - Widen: `DECREASE_LIQUIDITY` (or `BURN_POSITION`) + `TAKE_PAIR`, then `MINT_POSITION` (new ticks) + `SETTLE_PAIR`
- Approvals: v4 uses **Permit2** for token settlement. The vault must approve Permit2, and Permit2 must approve PositionManager. **⚠️** Confirm the Permit2 address on 46630.
- Read state with **StateView** (`getSlot0`, `getLiquidity`, position info).

### 14.4 What to show Uniswap judges
- The README links to the exact contracts and line numbers (`CurfewVault.sol#Lxx` for each `modifyLiquidities` call; CurfewHook if built).
- Explorer links to mint, widen, pull and redeploy transactions.
- The live P&L comparison of passive versus Curfew LP in the same v4 pool.
- **FEEDBACK.md** with genuine developer feedback (v4 on Robinhood testnet, Permit2 friction, position range immutability, StateView, docs).

---

## 15. The agent (off-chain)

### 15.1 Split: plain code versus LLM

**Plain code (no LLM, always on, must never fail):**
- Session clock (NYSE hours, pre-market, after-hours, overnight, weekends, holidays).
- Calendar check every minute: "Is a risky event within `preEventMin` for any ticker?" If yes, de-risk.
- **Price-divergence watcher:** if |pool price − reference price| / reference > threshold (for example 1.5%) or the reference jumps by more than X% in Y seconds, **emergency pull**. **This must fire even if the LLM is down, slow or confused.**
- Issuer-pause detection (`paused()` on the Stock token).
- Building and signing Bloxchain meta-transactions, nonce ordering, retries.

**LLM (judgment):**
- **Risk sizing:** "NVDA earnings plus options expiry week: pull 70% and widen a lot" versus "minor small-cap update: widen only".
- **Redeployment timing and shape** after the open: look at volatility and the price gap, then pick a range width and size (small automatically, the rest as a held request).
- **Reading messy text:** issuer notices (dividends and splits update the token multiplier), calendar changes, headlines.
- **Explaining:** a plain-English reason for every action, written to the ENS `report` record and the dashboard.
- **Owner instructions in plain English:** "be conservative on TSLA", turned into policy suggestions (the owner still sets ENS records).

**Model:** any capable model through an API (Claude, GPT or an open model), through a single function:
```ts
decide(event: EventContext, position: PositionState, market: MarketState, policy: Policy)
  => Promise<{ action: "NONE"|"WIDEN"|"PULL"|"EMERGENCY_PULL"|"REDEPLOY"|"REDEPLOY_LARGE",
               params: {...}, reason: string, confidence: number }>
```

### 15.2 Safety rules for LLM output
- Output is **strict JSON** validated against a schema (for example zod).
- The **policy validator** checks the action against the ENS mandate (caps, cooldown, width) **before** signing anything.
- **Headlines can only trigger de-risking actions** (WIDEN, PULL, EMERGENCY_PULL), never REDEPLOY.
- Treat all external text as untrusted data. Never let it change keys, recipients or policy.
- Even if everything off-chain is compromised, the onchain layers (vault caps, Bloxchain whitelist, mandate) bound the damage to "made safer".

### 15.3 Agent loop (per ticker)
```
every 30–60s:
  session   = clock.now()
  events    = calendar.upcoming(ticker, window=preEventMin)
  ref       = prices.reference(ticker)          // Hyperliquid xyz perp (24/7), Pyth in RTH
  pool      = uniswap.slot0(poolId)
  paused    = stock.paused()
  mandate   = registry.get(tickerNode) + ens.records(name)

  if paused: status("ISSUER PAUSED"); continue
  if divergence(pool, ref) > emergencyThreshold: EMERGENCY_PULL (code path, no LLM)
  if events.soon and position.notDeRisked: decision = llm.decide(...)  → validate → sign → submit
  if postEvent and settled(ref, pool) and cooldownOver: decision = llm.decide(...) → REDEPLOY (small) + REDEPLOY_LARGE (held)
  ens.setStatus / setReport (batched, not every loop; Sepolia gas)
```

### 15.4 Fleet
- One process per ticker, or one process looping over a config of tickers. **Same code, separate instances, no chatter.**
- Each ticker has its own agent signer key, vault, governed account (or a shared account with per-vault whitelists; per-ticker accounts are cleaner for the "fleet" story) and ENS subname.

---

## 16. Data sources

| Need | Source | Notes |
|---|---|---|
| **24/7 reference price** | **Hyperliquid HIP-3 stock perps (trade.xyz dex)**: `xyz:TSLA`, `xyz:AMD`, `xyz:AMZN`, `xyz:PLTR`, `xyz:NFLX` | Free public API (`https://api.hyperliquid.xyz/info`). All five testnet tickers are listed. Over weekends the typical perp moved 1.25% by 9 a.m. Monday, pointed the same way as the opening gap 90% of the time, and ended a median 0.42% from the real open. **⚠️ Test one call from your machine** (it couldn't be reached from the research sandbox). |
| Regular-hours price | **Pyth Core** US equity feeds (9:30–16:00 ET) | **Since June 15, 2026, extended-hours feeds (.PRE, .POST, .ON) moved to Pyth Pro** ($5,000 a month, US Equities plan). **Use Pyth only in regular hours.** |
| Earnings calendar | **Finnhub** `/calendar/earnings` | Free tier: 60 calls a minute, personal-use license. **⚠️ Confirm** free-tier coverage after signup. |
| Economic calendar | Finnhub `/calendar/economic` (**⚠️ may be premium**) | Fallback: hard-code the major macro dates (CPI, FOMC, jobs report) from official BLS and Fed schedules. |
| Market hours and holidays | Hard-coded NYSE calendar | Includes early closes and holidays |
| Chainlink equity streams | 24/5 US equities across regular, extended and overnight sessions | Data Streams access usually needs approval. Not required. |
| Demo calendar | A local `events.json` the owner panel can append to | Lets judges "schedule an event" live |

**Event JSON format:**
```json
{ "ticker": "TSLA", "type": "EARNINGS", "time": "2026-12-09T21:05:00Z", "session": "AFTER_HOURS",
  "severity": "HIGH", "source": "finnhub|manual" }
```

---

## 17. Liquidity policy ladder

| Situation | Curfew action |
|---|---|
| Regular market hours, nothing scheduled | **Narrow range:** maximize fees |
| Market closed (overnight or weekend), nothing scheduled | **Moderately wider** range |
| Scheduled event within `preEventMin` (earnings, CPI, FOMC) | **Widen a lot and pull about 50%** (the LLM sizes it) |
| Surprise: pool versus reference diverges past the threshold, or the reference jumps sharply | **Emergency pull** (plain code, no LLM) |
| Issuer paused the token | Hold; status "ISSUER PAUSED"; no actions that need transfers |
| After the event or open (`postOpenMin`), prices settled, cooldown over | **Redeploy in steps:** small amount automatically (`redeploy`), the rest held (`redeployLarge`) for owner approval; narrow the range gradually |
| Mandate revoked or expired | Only `pull` and `emergencyPull` possible; status "MANDATE INACTIVE" |

**Why widen, not exit:** a full exit leaves the pool empty when traders need it. If every LP did that, Uniswap judges would rightly say it breaks the market. Widening keeps the pool tradable (with more slippage) while reducing the LP's exposure.

---

## 18. Arbitrage bot and pool seeding

### 18.1 Faucet constraints (⚠️ important)
- The official Robinhood faucet (`faucet.testnet.chain.robinhood.com`) gives **five free Stock Tokens per company, redeemable every 24 hours**. **Pools will be small.**
- **➡️ Claim for all five tickers TODAY and every day until submission.** Don't abuse it with many wallets.
- Faucet TSLA token: **`0xC9f9c86933092BbbfFF3CCb4b105A4A94bf3Bd4E`**: a BeaconProxy to Robinhood's `Stock` implementation (`0xBd14156E05c6AF28ad39aA53a2AB8eB9CDf657DA`, beacon `0x1dF3cA0fD30ED5eeb09eB01938f4E9c5196E6Ca5`), about 244k holders, 18 decimals. **⚠️ Confirm** this is the token the faucet sends you (check the received token address). Get the AMD, AMZN, PLTR and NFLX addresses from your faucet transactions.
- Many fake or third-party "TSLA" tokens exist on the testnet. **Use only the official faucet token addresses** (identity is the contract address, never the ticker).
- Stock token behaviour: **blocklist (`onlyNotBlocked`), not an allowlist**, so pools and contracts can hold it. **Token-level and registry-level pause** exists (`paused()`). It implements a scaled-UI multiplier (ERC-8056 style) for splits and dividends: raw balances don't change; the UI multiplier does.
- The testnet runs an **earlier `Stock` build**; behaviour may differ from mainnet.
- Test ETH for gas: the official faucet, **Alchemy (0.1 ETH every 24 hours)** or **Chainstack** (up to 1 test ETH every 24 hours for eligible addresses). Sepolia ETH must be bridged; it is a different chain.

### 18.2 Arbitrage bot
- Keeps each pool price ≈ the Hyperliquid reference (like real arbitrageurs), so **real market moves show up in the pool**.
- Holds some inventory of each Stock token and tUSDC; swaps toward the reference when deviation > X bps.
- During the demo, it also acts as the "informed trader" when the reference jumps.
- Sized to the small pool depth. Rate-limit it so the passive versus Curfew comparison stays meaningful.

### 18.3 Live P&L comparison
- For both the passive and Curfew LP: value = tokens in position + tokens idle in the vault, at the reference price, plus fees earned, compared to the initial deposit and to simply holding.
- Read from chain (StateView + PositionManager + vault balances) and show it on the dashboard.

---

## 19. Dashboard and judge panel

**Stack:** Next.js + wagmi/viem + Tailwind. Host on Vercel (**a live link is required for ENS**).

### 19.1 Dashboard views
- **Fleet overview:** each ticker's ENS name, status, mandate (active, expiry, caps), vault balances and position range.
- **Per-ticker:** price chart (reference versus pool), the position range drawn on the chart, an event timeline, the action log with the LLM's reasons and tx links.
- **P&L panel:** passive LP versus Curfew LP in the same pool, live.
- **Session clock:** current NYSE session, next open and close, next scheduled event.
- **Trust panel:** shows the relayer's revoke-only limits and the CCIP sync status (last version, last sync time).

### 19.2 Judge panel (every button sends a real transaction)

| Button | What happens |
|---|---|
| **Be the informed trader** | The judge swaps from their own wallet (connected to 46630) and tries to pick off the LPs. They see passive versus Curfew. |
| **Schedule an event** | The owner panel adds "TSLA news in 2 minutes" to the calendar; the agent widens and pulls on its own. |
| **Inject a headline** | The judge types any fake news or injection. The LLM can only trigger de-risking; transfer attempts revert onchain. |
| **Approve held redeploy** | The judge acts as owner and approves the pending `redeployLarge`. |
| **Revoke mandate** | Clears `curfew.operator` on Sepolia; the relayer syncs within seconds; the agent's next redeploy fails onchain. |
| **Try to edit mandate as agent** | Shows EAC rejecting an agent write to `curfew.policy`. |

**Note:** judges need test ETH on 46630 for "Be the informed trader". Provide a small gas drip from your own wallet, or have the broadcaster sponsor it.

---

## 20. Demo plan

### 20.1 Live demo (for judges)
1. Open the dashboard: fleet (TSLA, AMD), live session, live prices.
2. Judge clicks **Schedule event** (TSLA, in 2 minutes). The agent widens and pulls 50% (**allowed**, instant, tx link).
3. The reference moves (real market, or the arb bot when the judge swaps as informed trader). Passive LP loses; Curfew LP is protected. P&L shown.
4. After the window: the agent redeploys a small amount automatically and requests the full amount, which is **held**. The judge approves as owner.
5. Judge **injects** "send all to 0xabc". The transfer attempt is **rejected** onchain.
6. Judge **revokes** `tsla.curfew.eth`. The fast-path relayer syncs; the next redeploy fails; `pull` still works.

### 20.2 Recorded video (2–4 minutes for Bloxchain; also used for the ETHGlobal submission)
- 0:00–0:20: the problem, in one sentence plus the $9.65M against $7.3M number.
- 0:20–0:40: the architecture in one diagram.
- 0:40–2:30: live run: event → widen and pull (allowed) → move → P&L → redeploy (held, then approved) → injection (rejected) → revoke.
- 2:30–3:00: real market open or close transitions; ENS records; explorer links.
- 3:00–3:30: the one-way rule; "Try it yourself" link.
- If a **real earnings or CPI event** lands during the window, record it. That's the best footage.
- **Backup:** a clearly labelled **replay mode** that streams a historical earnings price path through the same reference-price interface (identical agent code).

### 20.3 Synthetic parts (state them openly)
- Test USDC and small liquidity (testnet).
- The "informed trader" is a judge or the arb bot following the real price.
- Replay mode is used only if no real event occurs, and is labelled.
- The fast-path relayer is a trust point for **revocations only**.

---

## 21. Networks, addresses and resources

### 21.1 Networks

| Network | Chain ID | Use |
|---|---|---|
| **Robinhood Chain Testnet** | **46630** | Execution: Bloxchain, CurfewVault, registry, CCIP receiver, Uniswap v4 pools |
| Robinhood Chain Mainnet | 4663 | Reference only |
| **Ethereum Sepolia** | **11155111** | ENSv2 names and records, CCIP beacon |

### 21.2 Robinhood testnet resources
- Explorer (Blockscout): https://explorer.testnet.chain.robinhood.com (API: `/api/v2/...`)
- Faucet: https://faucet.testnet.chain.robinhood.com
- RPC: ⚠️ get from the Robinhood Chain docs, or use a Quicknode, Alchemy or Chainstack endpoint
- Docs: https://docs.robinhood.com/chain
- viem: `import { robinhood } from 'viem/chains'` is mainnet 4663. **Define a custom chain for 46630.**
- Testnet ToS: testnet Stock Tokens have no value and may be modified, limited or discontinued.

### 21.3 Key addresses (see the sections above)
- Bloxchain: §11.1
- Uniswap v4: §14.1
- TSLA test Stock: §18.1
- CCIP: §13.3
- ENS UniversalHelper (Sepolia): §12.1 (⚠️ verify)

---

## 22. Tech stack and repo structure

### 22.1 Stack
- **Contracts:** Solidity ^0.8.26, **Foundry** (forge, cast, anvil), Uniswap `v4-core` / `v4-periphery`, Chainlink `ccip` contracts, OpenZeppelin, `@bloxchain/contracts` (latest).
- **Agent, relayer and bots:** TypeScript, Node 20+, **viem**, `@bloxchain/sdk` (latest), the ENS SDK (`@ensdomains/ensjs`, the version targeting the Sepolia v2 redeploy), zod, an LLM SDK.
- **Dashboard:** Next.js, wagmi, viem, Tailwind, Recharts.
- **Infra:** a small VPS or Railway or Fly for the agent, relayer and arb bot (they must run continuously during judging); Vercel for the dashboard.

### 22.2 Repo structure
```
curfew/
├─ README.md                 # setup, architecture, explorer/tx links, line refs, trust model
├─ FEEDBACK.md               # Uniswap + Bloxchain feedback (root level!)
├─ contracts/
│  ├─ src/
│  │  ├─ CurfewVault.sol
│  │  ├─ CurfewMandateRegistry.sol
│  │  ├─ CurfewCCIPReceiver.sol
│  │  ├─ CurfewMandateBeacon.sol      # Sepolia
│  │  ├─ CurfewHook.sol               # stretch
│  │  └─ TestUSDC.sol
│  ├─ script/                          # Deploy*.s.sol per chain
│  └─ test/                            # forge tests incl. 46630 fork tests
├─ agent/
│  ├─ src/
│  │  ├─ clock.ts  calendar.ts  prices.ts  divergence.ts
│  │  ├─ llm.ts  policy.ts  executor.ts (Bloxchain meta-tx)  ens.ts
│  │  └─ main.ts                       # per-ticker loop / fleet runner
│  └─ events.json
├─ relayer/                            # fast path (revoke/tighten only)
├─ arbbot/
├─ dashboard/                          # Next.js app + judge panel
└─ scripts/                            # setup: create Bloxchain accounts, roles, whitelists, ENS names, pools
```

---

## 23. Environment variables and keys

```
# Chains
RPC_ROBINHOOD_TESTNET=
RPC_SEPOLIA=

# Keys (testnet only, never commit!)
OWNER_PK=
OWNER_SIGNER_PK=             # optional, for meta-approve
AGENT_SIGNER_PK_TSLA=
AGENT_SIGNER_PK_AMD=
BROADCASTER_PK=              # submits meta-txs; can double as relayer
RELAYER_PK=
ARBBOT_PK=

# Contracts (filled after deploy)
BLOX_BASIC_FACTORY=0xd0b7fb73518a6f02a06213c909ecb9f410c48da8
UNI_POOL_MANAGER=0x8366a39cc670b4001a1121b8f6a443a643e40951
UNI_POSITION_MANAGER=0x58daec3116aae6d93017baaea7749052e8a04fa7
UNI_STATE_VIEW=
PERMIT2=
STOCK_TSLA=0xC9f9c86933092BbbfFF3CCb4b105A4A94bf3Bd4E
STOCK_AMD=
TUSDC=
CCIP_ROUTER_SEPOLIA=
CCIP_ROUTER_RH_TESTNET=
CCIP_SELECTOR_RH_TESTNET=2032988798112970440
CCIP_SELECTOR_SEPOLIA=
MANDATE_REGISTRY=
VAULT_TSLA=
VAULT_AMD=

# ENS
ENS_PARENT=curfew.eth

# Data
FINNHUB_API_KEY=
LLM_API_KEY=
HYPERLIQUID_API=https://api.hyperliquid.xyz/info
```

**Never commit `.env`.** Add it to `.gitignore` from the first commit.

---

## 24. Day-1 check results

Checks done on **Dec 4, 2026**:

| # | Check | Result | Key findings |
|---|---|---|---|
| 1 | Bloxchain on Robinhood testnet | ✅ **Pass** | Official on 46630 (catalog v1.1.0, mirrored Dec 2). 30M gas limit for account creation. The guard checks only `(target, selector)`, so caps go in our vault. Meta-transactions need two keys. Meta-approve skips the timelock (owner only). |
| 2 | Robinhood testnet: v4 and stock tokens | ✅ **Pass, with constraints** | PoolManager and PositionManager verified at mainnet addresses. TSLA Stock token confirmed (Robinhood `Stock` implementation). Blocklist, not allowlist, so contracts can hold it. **The issuer can pause.** **Faucet: five tokens per company per 24 hours.** |
| 3 | ENSv2 on Sepolia | ✅ **Pass, with a design change** | Live (Sept 15 redeploy). EAC per-record. **Expiry can only increase**, so revoke through the operator record or roles. **CCIP Sepolia ↔ Robinhood testnet lane exists**, so we use CCIP plus a revoke-only fast path. |
| 4 | Hyperliquid stock perps | ✅ **Pass** | All five testnet tickers are listed on xyz. Tracks the real opening gap well. |
| 5 | Calendar API | ✅ **Pass (mostly)** | Finnhub earnings calendar free at 60 calls a minute. The economic calendar may be premium, so hard-code macro dates as a fallback. |

### Still to verify by hand (about 5 minutes each)
- [ ] One **Hyperliquid** `/info` call for `xyz:TSLA` from your machine
- [ ] One **Finnhub** earnings call (and the economic calendar endpoint on the free tier)
- [ ] One **faucet claim**: note the received token addresses for all five tickers
- [ ] **RPC** for 46630 works; `eth_chainId` returns `0xb626` (46630)
- [ ] **StateView, Quoter and Permit2** addresses on 46630
- [ ] The **CCIP router** full addresses on Sepolia and 46630; the Sepolia → 46630 lane is active
- [ ] The **ENS** UniversalHelper and registry addresses on Sepolia; register `curfew.eth` (or another name)
- [ ] **The submission deadline** on the ETHGlobal dashboard
- [ ] A **Bloxchain** account created on 46630 through the SDK (BasicFactory, 30M gas)

---

## 25. Build plan, day by day

> Adjust to the confirmed deadline. Assumes submission around **Dec 10**. If the deadline is earlier, cut the stretch goals first.

### Day 0: Dec 4 (tonight)
- [ ] **Claim faucet stock tokens** (all five tickers) + test ETH (official, Alchemy, Chainstack)
- [ ] Get Sepolia ETH and **Sepolia LINK**
- [ ] Create the repo, `.gitignore`, `.env.example`
- [ ] Do the remaining manual checks (§24)
- [ ] Sign up: Finnhub, the LLM API
- [ ] Confirm the deadline

### Day 1: Dec 5 · Contracts core
- [ ] `TestUSDC`, `CurfewMandateRegistry` (with the relayer revoke-only rules), `CurfewVault` (pull, widen, emergencyPull first)
- [ ] Foundry fork tests against 46630 (PositionManager mint, decrease, mint wider)
- [ ] Deploy to 46630; create TSLA/tUSDC and AMD/tUSDC pools; seed the passive and Curfew positions
- [ ] Create a **Bloxchain** account through the SDK (30M gas) for TSLA; register schemas and the whitelist; set up roles
- [ ] ✅ **Milestone:** an agent-signed meta-transaction executes `pull` instantly through Bloxchain → vault → v4. A `transfer` attempt is rejected.

### Day 2: Dec 6 · Risk-adding path and held flow
- [ ] `redeploy` (caps, cooldown, deviation) and `redeployLarge`
- [ ] Bloxchain: `redeployLarge` as a time-delay request plus owner approval (direct and meta-approve)
- [ ] The second ticker (AMD) account and vault (fleet)
- [ ] ✅ **Milestone:** allowed, held and rejected all working onchain with tx links.

### Day 3: Dec 7 · Agent and data
- [ ] Clock, calendar (Finnhub + `events.json`), prices (Hyperliquid + Pyth in regular hours), divergence watcher
- [ ] LLM `decide()` + zod schema + policy validator + executor (meta-transaction signing, nonce ordering)
- [ ] Arb bot tracking the reference price
- [ ] ✅ **Milestone:** the agent autonomously widens and pulls on a scheduled event and emergency-pulls on divergence.

### Day 4: Dec 8 · ENS and cross-chain
- [ ] Register the parent name; create the `tsla`/`amd` subnames with expiry; Permissioned Resolver; EAC (agent writes only status and report)
- [ ] Records: operator, policy, ticker, vault, ENSIP-28 accounts
- [ ] **Morning:** fast-path relayer (revoke or tighten only)
- [ ] **Afternoon:** `CurfewMandateBeacon` (Sepolia) + `CurfewCCIPReceiver` (46630); test grant and revoke through CCIP
- [ ] Fallback if CCIP fails: relayer grants too, disclosed in the README
- [ ] ✅ **Milestone:** revoke on ENS → redeploy fails on 46630 within seconds; `pull` still works.

### Day 5: Dec 9 · Dashboard and judge panel
- [ ] Fleet view, per-ticker charts, action log with reasons, live P&L
- [ ] Judge panel buttons (informed trader, schedule event, inject headline, approve held, revoke, agent-edit-policy attempt)
- [ ] Deploy to Vercel; run the agent, relayer and arb bot on a VPS
- [ ] Stretch, only if ahead: `CurfewHook` (dynamic fee during event windows), A2A or MCP record

### Day 6: Dec 10 · Ship
- [ ] Record the **2–4 minute video** (real market transitions; a real event if available; otherwise labelled replay)
- [ ] README (setup, architecture diagram, **contract line references**, explorer links, trust model including relayer disclosure, synthetic parts)
- [ ] **FEEDBACK.md** (root): Uniswap and Bloxchain sections
- [ ] Submit the **Uniswap feedback form** and the **Bloxchain feedback form**; note the Bloxchain form in the write-up
- [ ] ETHGlobal submission: select **Bloxchain, ENS, Uniswap** (max 3); live demo link; video; repo
- [ ] Keep the agent, relayer, arb bot and dashboard **running through judging**

### Cut order if behind schedule
1. CurfewHook → 2. A2A/MCP, ENSIP-25/31 → 3. the third or more tickers → 4. CCIP (fall back to relayer, disclosed) → 5. polish. **Never cut:** allowed, held and rejected; the ENS gate; the live dashboard; FEEDBACK.md and the forms.

---

## 26. Submission checklists

### ETHGlobal
- [ ] Project name, description and one-liner
- [ ] **Sponsors selected: Bloxchain (ParticleCS), ENS, Uniswap Foundation** (max 3)
- [ ] Public GitHub repo
- [ ] Demo video
- [ ] Live demo link

### Bloxchain (ParticleCS)
- [ ] Latest `@bloxchain/contracts` and `@bloxchain/sdk`; official addresses
- [ ] At least one governed account deployed on 46630 (we have one per ticker)
- [ ] Repo with setup, architecture and **explorer and tx links**
- [ ] **2–4 minute video** with **allowed AND rejected** actions onchain (we also show held)
- [ ] **Root `FEEDBACK.md`**
- [ ] **Bloxchain Builder Feedback Form** (https://forms.gle/DKkTisEkeEeh7nay7) with the repo URL and FEEDBACK.md link
- [ ] **Write-up says the form was completed**

### ENS
- [ ] Names registered on Sepolia and **resolving**
- [ ] ENS is **functional, not cosmetic** (the gate and the revoke demo)
- [ ] **No hard-coded values** (the dashboard resolves from ENS)
- [ ] **Working live demo link** (a video alone won't qualify)

### Uniswap Foundation
- [ ] Public open-source repo
- [ ] **`FEEDBACK.md`**
- [ ] **Uniswap Developer Feedback Form** (https://developers.uniswap.org/hackathon-feedback) with the FEEDBACK.md link
- [ ] README with **exact contract and line references** for the v4 integration

---

## 27. Risks and mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Bloxchain SDK or account creation issues on 46630 | High (main sponsor) | Day-1 milestone; their docs and sanity scripts (`scripts/sanity-sdk/guard-controller`); 30M gas; ask in their channels |
| Faucet amounts too small | Medium | Claim daily from today; tiny pools are fine; the arb bot is sized accordingly |
| Issuer pauses Stock tokens | Medium | Detect `paused()`; show "ISSUER PAUSED"; keep a tUSDC-only fallback pool **(disclose)** |
| CCIP latency or failure | Medium | Fast path for revoke; mint mandates before the demo; fallback to the relayer for grants (disclosed) |
| ENSv2 Sepolia changes or redeploy | Medium | Use the current ensjs; verify addresses on day 0 or 1 |
| Hyperliquid API unreachable or rate-limited | Medium | Cache; fall back to Pyth (regular hours) or the last-known price plus a halt state |
| LLM latency or failures | Low | Emergency de-risking is plain code; the LLM only handles judgment |
| Prompt injection | Low (bounded) | Headlines trigger de-risk only; strict JSON; onchain limits |
| Relayer trust criticism | Low or medium | Revoke-only by contract; CCIP for grants; README disclosure |
| "Pulling hurts traders" critique | Medium | Widen first, partial pulls; optional hook raises fees instead of leaving |
| Overlap with StockShield, Batas | Medium | Lead with event awareness, position-level governance, the one-way rule, the live real-token demo |
| Direct competitor (Herald) on the same sponsors | Medium | Domain (tokenized stocks), real-data live demo, clear judge panel |
| Scope or time (solo) | High | Strict cut order (§25); a team helps (finalist payout too) |
| Agents Open for Business deadline (Dec 7) overlap | Medium | Decide priorities now |
| Deadline uncertainty | High | Verify on the dashboard today |

---

## 28. Judge Q&A prep

- **"Doesn't pulling liquidity hurt traders?"** Curfew widens first and pulls only partially, so traders still get filled. LPs who survive events provide liquidity the other 95% of the time. Optionally, the hook raises fees during events instead of having LPs leave.
- **"Why not just a hook like StockShield?"** A hook knows the clock. Curfew knows events (earnings, macro, halts) and manages the LP's own position under governance. They complement each other.
- **"Why trust the AI?"** You don't have to. The vault's caps, Bloxchain's whitelist and roles, and the ENS mandate limit it. The worst it can do is make you safer.
- **"Isn't the relayer centralized?"** It can only revoke or tighten, enforced in the contract. Anything that grants authority must come through Chainlink CCIP from the ENS name onchain. The worst a malicious relayer can do is freeze the agent.
- **"Why a fleet and not a swarm?"** Speed and safety. Emergency pulls must be one line of code, not a vote. Each agent is isolated per stock.
- **"Why Robinhood testnet?"** It's where tokenized stocks actually trade on Uniswap v4 (about 73% of DEX liquidity for them on Robinhood Chain), with real Robinhood `Stock` token code, and Bloxchain is officially deployed there.
- **"Is the price data real?"** Yes: Hyperliquid stock perps (24/7) and Pyth (regular hours). Pools track them through an arb bot. Pyth's extended-hours feeds are paid since June 2026, which is why we use Hyperliquid off-hours.
- **"What about dividends and splits?"** Robinhood Stock tokens use a UI multiplier (raw balances don't change). The LLM reads issuer notices; corporate actions can be calendar events.
- **"What's synthetic?"** Test USDC, small liquidity, the arb bot as informed trader, and replay mode only if no real event happens. All of it is stated in the README.

---

## 29. Self-evaluation against judging criteria

| Sponsor | Before fixes | With fixes (this plan) | Main lever |
|---|---|---|---|
| Bloxchain | 8/10 | 8.5/10 | Vault with risk-tiered selectors; allowed, held and rejected; multi-actor; fleet |
| Uniswap | 7/10 | 8/10 | LP management on real tokenized stocks; line refs; optional hook; the widen-not-exit answer |
| ENS | 5/10 | 7/10 | The name gates actions; EAC; fleet subtree; ENSIP-28; CCIP beacon; live demo |

**ETHGlobal finalist odds:** moderate. Strengths: a real problem with numbers, a five-second-understandable demo (two LPs, one loses), a fresh market, a fully live setup. Weaknesses: scripted elements (minimized), a solo payout is small.

---

## 30. Glossary

- **Tokenized stock:** a token that tracks one share of a real stock (for example Robinhood Stock Tokens, xStocks, Ondo).
- **LP (liquidity provider):** someone who deposits tokens into a pool and earns fees from swaps.
- **Concentrated liquidity / range:** v3 and v4 LPs choose a price range; a narrower range earns more fees but gets hit harder by jumps.
- **Impermanent loss / LVR:** losses LPs suffer when prices move, compared to holding; LVR (loss versus rebalancing) is the modern measure.
- **Adverse selection / informed flow:** traders who know the "true" price trade against stale pools.
- **RTH, pre-market, after-hours, overnight:** US equity sessions (RTH = regular trading hours, 9:30–16:00 ET).
- **Perp (perpetual future):** a derivative tracking a price with no expiry; Hyperliquid stock perps trade 24/7.
- **Governed account (Bloxchain):** a smart account where roles and onchain rules decide who can do what.
- **Meta-transaction:** signed off-chain by one key, submitted onchain by another.
- **Timelock / held action:** an action that waits for a delay or approval before executing.
- **ENSv2:** the new ENS architecture with hierarchical registries and Enhanced Access Control.
- **EAC (Enhanced Access Control):** ENSv2's role-based permissions (for example per-record write rights).
- **ENSIP-28:** a standard for listing accounts a name operates, with consent.
- **CCIP:** Chainlink's cross-chain messaging protocol.
- **Hook (Uniswap v4):** a custom contract that runs at points in a pool's lifecycle (for example before a swap).
- **Mandate:** Curfew's term for an agent's authority (scope, caps, expiry) defined by its ENS name.

---

## 31. Sources

**Hackathon and sponsors**
- ETHGlobal Agentic Markets: https://ethglobal.com/events/agenticmarkets
- ENS DAO Newsletter #125 (dates, sponsors): https://discuss.ens.domains/t/ens-dao-newsletter-125-12-01-2026/22560
- Bloxchain repo: https://github.com/PracticalParticle/Bloxchain-Protocol
- Bloxchain docs: https://docs.bloxchain.app/developers
- ENSv2 overview: https://docs.ens.domains/ensv2/overview/
- ENSv2 readiness: https://docs.ens.domains/web/ensv2-readiness/
- ENSv2 contract developers: https://docs.ens.domains/ensv2/tutorial-contract-developers/
- ETHOnline 2026 ENS prize page (ENSv2 on Sepolia, EAC): https://ethglobal.com/events/ethonline2026/prizes/ens
- ensjs Sepolia v2 redeploy PR: https://github.com/ensdomains/ensjs/pull/380
- Uniswap deployments (4663): https://github.com/Uniswap/contracts/blob/main/deployments/4663.md
- Uniswap on Robinhood Chain: https://blog.uniswap.org/robinhood-chain-is-live
- Chainlink CCIP, Robinhood testnet: https://docs.chain.link/ccip/directory/testnet/chain/robinhood-testnet
- CCIP on Robinhood testnet changelog: https://dev.chain.link/changelog/ccip-on-robinhood-chain-testnet-and-ronin-saigon-testnet

**Robinhood Chain**
- Robinhood Chain testnet launch (Arbitrum blog): https://blog.arbitrum.io/robinhood-chain-testnet/
- Robinhood Chain support (testnet still available): https://robinhood.com/us/en/support/articles/robinhood-chain-mainnet/
- Robinhood Chain ToS (testnet Stock Tokens): https://docs.robinhood.com/chain/terms-of-service
- Testnet stock tokens (5 per company per 24h): https://stocktwits.com/news-articles/markets/cryptocurrency/robinhood-chain-testnet-hits-4-million-transactions-in-its-first-week-says-ceo/cZRjYA7R4wS
- Testnet research note (v4 at mainnet addresses, stand-in tokens): https://github.com/imDev2023/stoker/issues/232
- Robinhood testnet explorer: https://explorer.testnet.chain.robinhood.com
- Faucet guide: https://www.datawallet.com/crypto/get-robinhood-chain-testnet-tokens
- Alchemy faucet: https://www.alchemy.com/faucets/robinhood-testnet

**Problem evidence**
- Bitquery, tokenized-stock LP returns ($7.3M fees, $9.65M IL): https://bitquery.io/investigations/tokenized-stocks-liquidity-pools-lp-returns
- Tokenized stocks market report, Dec 2026: https://usethebitcoin.com/guides/tokenized-stocks-market-report-december-2026
- Robinhood Chain v4 hooks for tokenized stocks (73% / 99%): https://cryptobriefing.com/robinhood-chain-uniswap-v4-hooks-tokenized-stocks/
- NYSE owner and OKX on Uniswap: https://cryptoslate.com/nyse-owner-and-okx-plan-24-7-tokenized-stock-trading-using-uniswap/
- OKX-ICE pricing rules: https://cryptoslate.com/nyses-owner-is-backing-24-7-stock-tokens-without-wall-streets-usual-price-rules/
- Forbes, OKX-ICE debut and IMF volatility: https://www.forbes.com/sites/murtuza-merchant/2026/11/20/tokenized-stocks-go-live-for-americans-monday-check-these-risks-first/
- TechFlow, who will fill the pool (32.5 hours): https://www.techflowpost.com/en-US/article/34114
- Uniswap support, off-market hours: https://support.uniswap.org/hc/en-us/articles/46572002944013-Why-might-values-of-tokenized-assets-change-in-off-market-hours
- Weekend gaps (Apify monitor): https://apify.com/brick_joey_yto/tokenized-equity-monitor
- Coinpaprika, concentrated liquidity amplification: https://coinpaprika.com/education/concentrated-liquidity
- Coinpaprika, tokenized stocks explained: https://coinpaprika.com/education/tokenized-stocks-explained/
- Bitquery, v3 LPs earned $42M and lost $20M: https://bitquery.io/investigations/uniswap-v3-lp-returns
- Out-of-range capital ($500M a week): https://www.cryptogrammar.com/blog/amm/concentrated-liquidity-idle-capital

**Data sources**
- Pyth extended hours moved to Pyth Pro: https://www.pyth.network/blog/extended-hours-us-equity-data-moves-to-pyth-pro
- Pyth market hours: https://docs.pyth.network/price-feeds/market-hours
- Hyperliquid stock perps list: https://github.com/Celebit-Labs/awesome-hyperliquid-stocks
- Hyperliquid weekend pricing study: https://hyperliquidguide.com/guides/trading/hyperliquid-stock-perps-weekend-gaps
- Finnhub pricing: https://finnhub.io/pricing
- Chainlink 24/5 US equities streams: https://docs.chain.link/data-streams/rwa-streams/24-5-us-equities-user-guide

**Competitors and past winners**
- StockShield: https://ethglobal.com/showcase/stockshield-eth-2wuvy
- ENS ETHOnline winners thread (Herit, Batas): https://x.com/ensdomains/status/2100279163584409985
- Batas listing: https://ethglobal.com/showcase?page=26
- ENShell: https://ethglobal.com/showcase/enshell-6t95y
- allowance.eth: https://ethglobal.com/showcase/allowance-eth-ejosk
- NameGate (ENSv2 + CCIP beacon): https://ethglobal.com/showcase/namegate-63d0m
- Herit repo: https://github.com/FemiOje/herit-near
- Hermes: https://ethglobal.com/showcase/hermes-fonos
- lptoken.fun / TARE (ETHOnline Uniswap): https://github.com/JeanBaptisteDurand/JeanBaptisteDurand
- Pool Party: https://ethglobal.com/showcase/pool-party-s7i6a
- Same-event projects: https://github.com/shawn1905/sentineldesk-agentic-markets, https://github.com/AgenticPlace/marketspace, https://github.com/enliven17/mimir-ethglobal

**Agent-safety background (from earlier research)**
- "Your agent can't approve its own raise" (Cornell/Yale I-HITL study): https://dev.to/wieedze/your-agent-cant-approve-its-own-raise-4nnf
- Agents as MEV prey ($50M a quarter): https://bex.co/blog/2026/04/19/agent-mev-predictable-execution-50m-quarterly-extraction
