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

## Setup
```
git clone --recursive https://github.com/Rohitamalraj/Curfew.git
cp .env.example .env            # fill RPCs, keys, API keys
cd contracts && forge test      # 23 tests
cd ../scripts && npm install    # Bloxchain SDK setup scripts
```

## Deployed (Robinhood Chain Testnet, 46630)
See [DEPLOYMENTS.md](DEPLOYMENTS.md) for every address and transaction.

## Progress
- [x] Contracts: TestUSDC, CurfewMandateRegistry, CurfewVault (+ tests)
- [x] Deployed: tUSDC, registry, TSLA/tUSDC and AMD/tUSDC v4 pools, passive control LPs
- [x] Bloxchain governed accounts (official BasicFactory), one per ticker
- [x] CurfewVault per ticker, bound to its account; mandates synced (v2: caps in quote token)
- [x] Bloxchain roles + vault whitelist; **allowed / held / rejected on-chain** (see DEPLOYMENTS.md)
- [ ] Agent (clock, calendar, prices, divergence, Groq LLM, executor), arb bot
- [ ] ENSv2 names + records, fast-path relayer, CCIP beacon/receiver
- [ ] Dashboard + judge panel

### One-way rule, where it lives
- `CurfewVault.widen` / `pull` / `emergencyPull`: risk-reducing, no mandate needed.
- `CurfewVault.redeploy` / `redeployLarge`: need an active mandate, cooldown, fresh reference price within `maxDeviationBps`, `minWidthTicks`, and a cap on **total position value** (not per call).
- `CurfewMandateRegistry.relayerTighten`: the fast-path relayer can only move fields in the safer direction and cannot change `version`.
