# Curfew

AI agents that provide tokenized-stock liquidity 24/7: they can always make your liquidity safer, never riskier without your permission, and their ENS name is their license to act.

See `Curfew Project Plan.md` for the full design.

## Layout
- `contracts/`: Foundry. `CurfewVault` (Uniswap-aware guard), `CurfewMandateRegistry` (ENS mandate mirror), `TestUSDC`.
- `agent/`, `relayer/`, `arbbot/`, `dashboard/`, `scripts/`: in progress.

## Bloxchain permission matrix (per ticker account)

| Vault function | Agent signer | Owner approver | Broadcaster | Result |
|---|---|---|---|---|
| `widen`, `pull`, `emergencyPull`, `redeploy` | sign meta request+approve | - | execute | **Instant** |
| `redeployLarge` | time-delay **request only** | sign meta approve/cancel | execute approve/cancel | **Held** (owner approves) |
| `returnToAccount` | - | sign meta request+approve | execute | Owner only |
| anything else / other targets | - | - | - | **Rejected** on-chain |

Each selector is whitelisted to that ticker's CurfewVault only. Setup: `scripts/src/configureAccounts.ts`.

## Agent

```
agent/src/
  main.ts       per-ticker loop: emergency (code) -> pre-event (LLM) -> headline (LLM, de-risk only)
                -> market-closed widen (code) -> settled redeploy (LLM: small instant + full size held)
  clock.ts      NYSE sessions, holidays, early closes
  calendar.ts   Finnhub earnings + data/events.json (owner/judge-scheduled)
  prices.ts     Hyperliquid xyz stock perps (24/7 reference), jump detection
  llm.ts        Groq (openai/gpt-oss-120b), strict JSON via zod
  policy.ts     validator: mandate caps, widths, cooldown, headline => de-risk only; sizes liquidity
  executor.ts   Bloxchain meta-tx (instant) / executeWithTimeLock (held); owner approve
  arbbot.ts     keeps pools at the reference via CurfewArbRouter.swapToPrice
  cli.ts        event | headline | approve | pending
  selftest.ts   LLM + policy scenarios against live chain state, nothing sent
```

```
cd agent
npx tsx src/main.ts            # run the fleet (DRY_RUN=1 to send nothing)
npx tsx src/arbbot.ts          # keep pools at the reference
npx tsx src/cli.ts event TSLA 10 EARNINGS HIGH "Q4 earnings"
npx tsx src/cli.ts headline AMD "some headline"
npx tsx src/cli.ts pending && npx tsx src/cli.ts approve TSLA <txId>
```

**The LLM decides; the contracts limit what it can decide.** Emergency pulls (pool vs reference divergence, sudden
reference jumps) are plain code and never wait for the LLM. Headlines are untrusted and can only lead to de-risking.

## Setup
```
git clone --recursive https://github.com/Rohitamalraj/Curfew.git
cp .env.example .env            # fill RPCs, keys, API keys
cd contracts && forge test      # 23 tests
npm install                     # workspace: scripts/ (setup) + agent/
```

## Deployed (Robinhood Chain Testnet, 46630)
See [DEPLOYMENTS.md](DEPLOYMENTS.md) for every address and transaction.

## Progress
- [x] Contracts: TestUSDC, CurfewMandateRegistry, CurfewVault (+ tests)
- [x] Deployed: tUSDC, registry, TSLA/tUSDC and AMD/tUSDC v4 pools, passive control LPs
- [x] Bloxchain governed accounts (official BasicFactory), one per ticker
- [x] CurfewVault per ticker, bound to its account; mandates synced (v3: caps in quote token, widen never adds idle funds)
- [x] Bloxchain roles + vault whitelist; **allowed / held / rejected on-chain** (see DEPLOYMENTS.md)
- [x] Agent (clock, calendar, prices, divergence, Groq LLM, policy validator, Bloxchain executor), arb bot, owner CLI
- [ ] ENSv2 names + records, fast-path relayer, CCIP beacon/receiver
- [ ] Dashboard + judge panel

### One-way rule, where it lives
- `CurfewVault.widen` / `pull` / `emergencyPull`: risk-reducing, no mandate needed.
- `CurfewVault.redeploy` / `redeployLarge`: need an active mandate, cooldown, fresh reference price within `maxDeviationBps`, `minWidthTicks`, and a cap on **total position value** (not per call).
- `CurfewMandateRegistry.relayerTighten`: the fast-path relayer can only move fields in the safer direction and cannot change `version`.
