# Curfew

AI agents that provide tokenized-stock liquidity 24/7: they can always make your liquidity safer, never riskier without your permission, and their ENS name is their license to act.

**Live demo:** https://curfew-beryl.vercel.app (site + dashboard + judge panel at /app). API and agents: https://curfew-demo.onrender.com (free instance; first load may take ~1 min if it was asleep)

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
  ens.ts        publishes curfew.status / curfew.report to the agent's ENS name (agent key, EAC-scoped)
  relayer.ts    fast path: mirrors ENS revokes / tightenings to 46630 in seconds (never grants)
  revokeDemo.ts live proof: revoke on ENS -> redeploy fails on-chain, pull still works
  selftest.ts   LLM + policy scenarios against live chain state, nothing sent
```

```
cd agent
npx tsx src/main.ts            # run the fleet (DRY_RUN=1 to send nothing)
npx tsx src/arbbot.ts          # keep pools at the reference
npx tsx src/cli.ts event TSLA 10 EARNINGS HIGH "Q4 earnings"
npx tsx src/cli.ts headline AMD "some headline"
npx tsx src/cli.ts pending && npx tsx src/cli.ts approve TSLA <txId>
npx tsx src/relayer.ts         # fast-path revoke/tighten mirror
```

## ENS: the name is the license
```
cd scripts
npx tsx src/ens/mandate.ts show TSLA                 # operator + mandate, read like the beacon reads it
npx tsx src/ens/mandate.ts revoke TSLA               # clear curfew.operator -> relayer freezes redeploys in seconds
npx tsx src/ens/mandate.ts set TSLA small=200 large=3000
npx tsx src/ens/mandate.ts restore TSLA && npx tsx src/ens/sync.ts TSLA   # grants only via CCIP
npx tsx src/ens/setupTicker.ts NFLX                  # spawn a fleet member (subname + own resolver + EAC)
```
`<ticker>.curfew.eth` holds the mandate (owner-written) and the agent's live status (agent-written, EAC-limited to
`curfew.status`/`curfew.report`). Safer changes reach Robinhood Chain in seconds (relayer); riskier ones only via
Chainlink CCIP from a permissionless beacon that reads ENS directly.

**The LLM decides; the contracts limit what it can decide.** Emergency pulls (pool vs reference divergence, sudden
reference jumps) are plain code and never wait for the LLM. Headlines are untrusted and can only lead to de-risking.

## Setup
```
git clone --recursive https://github.com/Rohitamalraj/Curfew.git
cp .env.example .env            # fill RPCs, keys, API keys
cd contracts && forge test --skip script   # 41 tests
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
- [x] ENSv2: curfew.eth fleet subtree, per-agent resolvers, EAC-scoped status/report, ENSIP-26/28 records
- [x] Cross-chain mandate: CCIP beacon (Sepolia) -> receiver (46630) with revoke barrier; fast-path relayer; live revoke proof
- [x] Dashboard + judge panel (local; hosting next)

### One-way rule, where it lives
- `CurfewVault.widen` / `pull` / `emergencyPull`: risk-reducing, no mandate needed.
- `CurfewVault.redeploy` / `redeployLarge`: need an active mandate, cooldown, fresh reference price within `maxDeviationBps`, `minWidthTicks`, and a cap on **total position value** (not per call).
- `CurfewMandateRegistry.relayerTighten`: the fast-path relayer can only move fields in the safer direction and cannot change `version`.
- `CurfewMandateReceiver`: grants arrive only over CCIP from the beacon, which reads ENS itself; a grant read before the latest revoke is dropped.

## Dashboard + judge panel
```
cd agent && npx tsx src/server.ts                 # API :8787 + agent + relayer + arb bot (one process)
cd dashboard && npm i && NEXT_PUBLIC_API_URL=http://localhost:8787 npm run dev
```
The dashboard resolves each agent's ENS name in the browser (Universal Resolver on Sepolia) and finds the vault and
governed account from its records. Judge panel: informed-trader swap, schedule event, inject headline, approve held
redeploy, revoke/restore the ENS mandate, agent-edits-own-policy (EAC rejects), transfer-to-attacker (Bloxchain rejects).
Optional `JUDGE_TOKEN` on the server gates the panel (set `localStorage.judgeToken` in the browser).

## Uniswap v4 integration (where to verify)
- [contracts/src/CurfewVault.sol](contracts/src/CurfewVault.sol): L137 `widen`, L154 `pull`, L158 `emergencyPull` (risk-reducing);
  L165/L170 `redeploy`/`redeployLarge` → L253 `_redeploy` (mandate, cooldown, fresh reference, deviation, total-value cap);
  L236–240 `DECREASE_LIQUIDITY`+`TAKE_PAIR`; L281 `_reMintFreed` (widen can't add exposure); L295 `_exitAll`
  (`BURN_POSITION`+`TAKE_PAIR`); L304 `_mint` (`MINT_POSITION`+`SETTLE_PAIR` via Permit2); L206/L215 `getSlot0` valuation
  and deviation.
- [contracts/src/CurfewArbRouter.sol](contracts/src/CurfewArbRouter.sol): L44 `swapToPrice`, L55 `swapExactIn`, L72 `unlockCallback` → `PoolManager.swap`.

Submission write-up and video script: [docs/SUBMISSION.md](docs/SUBMISSION.md).
