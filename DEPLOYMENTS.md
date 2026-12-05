# Deployments: Robinhood Chain Testnet (46630)

| Contract | Address |
|---|---|
| TestUSDC | [0x74AE834088eB19b5325323a6468B775Fe7735DB0](https://explorer.testnet.chain.robinhood.com/address/0x74AE834088eB19b5325323a6468B775Fe7735DB0) |
| CurfewMandateRegistry | [0x35A7595fAe153747fC5AB1193F7Ed30d9E5AB143](https://explorer.testnet.chain.robinhood.com/address/0x35A7595fAe153747fC5AB1193F7Ed30d9E5AB143) |
| Bloxchain account TSLA | [0x8438901568EB1b10c933665e35B5eB3Facd1bbD7](https://explorer.testnet.chain.robinhood.com/address/0x8438901568EB1b10c933665e35B5eB3Facd1bbD7) |
| Bloxchain account AMD | [0xaBC80B11019B4D2d3fc968A8D7a4b631913780A7](https://explorer.testnet.chain.robinhood.com/address/0xaBC80B11019B4D2d3fc968A8D7a4b631913780A7) |
| **CurfewVault TSLA (v3, live)** | [0xce3B71A7854044a39fC11C7e73553Fb033FF9d98](https://explorer.testnet.chain.robinhood.com/address/0xce3B71A7854044a39fC11C7e73553Fb033FF9d98) |
| **CurfewVault AMD (v3, live)** | [0x2fd65544E960c047C24AC45A3E1829C25b1915BE](https://explorer.testnet.chain.robinhood.com/address/0x2fd65544E960c047C24AC45A3E1829C25b1915BE) |
| Bloxchain account AMZN | [0x4F9b1Dc86be411dDebeBf80Df69ee185d55Fff5c](https://explorer.testnet.chain.robinhood.com/address/0x4F9b1Dc86be411dDebeBf80Df69ee185d55Fff5c) |
| **CurfewVault AMZN (v3, live; onboarded with `addTicker.ts`)** | [0x67aEe5db23a80F93C30Ba52DdE3Cc47Cd82638C0](https://explorer.testnet.chain.robinhood.com/address/0x67aEe5db23a80F93C30Ba52DdE3Cc47Cd82638C0) |
| CurfewArbRouter (arb bot + "informed trader") | [0x7f1ed36c737bB5Fa068EEE1fAE90dF9E6D2e2660](https://explorer.testnet.chain.robinhood.com/address/0x7f1ed36c737bB5Fa068EEE1fAE90dF9E6D2e2660) |
| CurfewVault TSLA (v2, retired) | [0x355C80117Bb06e7839A2D9204655A430228852a8](https://explorer.testnet.chain.robinhood.com/address/0x355C80117Bb06e7839A2D9204655A430228852a8) |
| CurfewVault AMD (v2, retired) | [0x32b52052eCC629Fb37fB64dBD5fF078391f0c9ea](https://explorer.testnet.chain.robinhood.com/address/0x32b52052eCC629Fb37fB64dBD5fF078391f0c9ea) |
| CurfewVault TSLA (v1, retired) | [0x5de67979966d239a78C9A8C8aD82AFb6656a0c5A](https://explorer.testnet.chain.robinhood.com/address/0x5de67979966d239a78C9A8C8aD82AFb6656a0c5A) |
| CurfewVault AMD (v1, retired) | [0xDa5C73164F8ee880368e018108060601cE282432](https://explorer.testnet.chain.robinhood.com/address/0xDa5C73164F8ee880368e018108060601cE282432) |
| Passive LP (control) | PositionManager tokenId 1103258 (TSLA), 1103259 (AMD), 1104513 (AMZN); owner-held, ±600 ticks |

Pools: Uniswap v4, fee 0.30%, tick spacing 60, no hook; initialized at the Hyperliquid xyz mid at deploy time.

The registry's only writer is now **CurfewMandateReceiver** [0x5da82f2495cbf91d05d2196609a7a5c99a7bfc50](https://explorer.testnet.chain.robinhood.com/address/0x5da82f2495cbf91d05d2196609a7a5c99a7bfc50) (CCIP path + fast-path relayer gateway).
Retired first receiver/beacon (no revoke barrier): [0x946f25b0b5ded2670edbd2c5a704b98461d2e549](https://explorer.testnet.chain.robinhood.com/address/0x946f25b0b5ded2670edbd2c5a704b98461d2e549) / [0xd3fec360e47c628695d9fe2541f53258e17a019b](https://sepolia.etherscan.io/address/0xd3fec360e47c628695d9fe2541f53258e17a019b).

## ENSv2 (Ethereum Sepolia)

| Item | Address |
|---|---|
| `curfew.eth` (ETHRegistry, 1 year, paid in ENS MockUSDC) | registrant: owner `0x857d33a6e317f91FE85d6111d50689E3ABDb060D` |
| Fleet subregistry (UserRegistry proxy) | [0xb6bFDBD2b11373Dc786ABA58396cD61B666AE335](https://sepolia.etherscan.io/address/0xb6bFDBD2b11373Dc786ABA58396cD61B666AE335) |
| `curfew.eth` resolver (PermissionedResolver) | [0xE7b7e8DAd2a5F74c7ae4348D4046f9a5CF04D111](https://sepolia.etherscan.io/address/0xE7b7e8DAd2a5F74c7ae4348D4046f9a5CF04D111) |
| `tsla.curfew.eth` resolver | [0x0d606821088aF69E127d7D41d764558cE173C9D0](https://sepolia.etherscan.io/address/0x0d606821088aF69E127d7D41d764558cE173C9D0) |
| `amd.curfew.eth` resolver | [0x2D786420E6d825598F3B7e137D39aC1119EeeBAC](https://sepolia.etherscan.io/address/0x2D786420E6d825598F3B7e137D39aC1119EeeBAC) |
| `amzn.curfew.eth` resolver | [0x645e14440b7b4d23Fc8b42eA72395C7EE7a6105F](https://sepolia.etherscan.io/address/0x645e14440b7b4d23Fc8b42eA72395C7EE7a6105F) |
| **CurfewMandateBeacon** (CCIP sender) | [0x355c80117bb06e7839a2d9204655a430228852a8](https://sepolia.etherscan.io/address/0x355c80117bb06e7839a2d9204655a430228852a8) |

Each ticker has its **own** resolver: EAC setter grants apply to every name on a resolver instance, so a shared
resolver would let the TSLA agent write AMD's status.

Records on `<ticker>.curfew.eth`:

| Key | Writer | Content |
|---|---|---|
| `curfew.operator` | owner | agent signer address; **clearing it = revoke** |
| `curfew.policy` | owner | human-readable mandate JSON |
| `curfew.mandate` (ENSIP-24 data) | owner | `abi.encode(bool active, uint128 small, uint128 large, uint32 cooldown, uint16 maxDevBps, int24 minW, int24 maxW)`: what the beacon ships |
| `curfew.ticker`, `curfew.vault`, `curfew.account`, `curfew.mandateRegistry` | owner | CAIP-10 pointers to the 46630 contracts |
| `agent-context`, `description`, `url` (ENSIP-26) | owner | what the agent is and where it acts |
| addr, coinType `0x80000000 \| 46630` (ENSIP-9/11) | owner | the Bloxchain governed account |
| `accounts[46630]` + `accounts[46630][<agent>]` (ENSIP-28) | owner (agent signs EIP-712 consent) | the agent key as a name-owned account |
| `curfew.status`, `curfew.report` | **agent key only (EAC)** | live status and performance |

EAC proof (simulated with the TSLA agent key): `tsla curfew.status` ALLOWED; `tsla curfew.operator`, `tsla curfew.policy`,
`amd curfew.status` all revert `EACUnauthorizedAccountRoles`. Real agent write:
[0xdf8ad2d6…](https://sepolia.etherscan.io/tx/0xdf8ad2d6f66bf4fa43dcf142b8a6c62f58a1f8ddf31747418df635eaad81aac1).

## Cross-chain mandate (ENS on Sepolia -> registry on 46630)

| Path | Who | Can | Speed |
|---|---|---|---|
| CCIP: `beacon.sync(label)` | anyone (pays LINK, ~0.057) | grant, loosen, tighten, revoke | Sepolia finality (~20 min) |
| Fast path: relayer -> `receiver.relayerRevoke/Tighten` | relayer key | **only** revoke / tighten | seconds |

Revoke barrier: the receiver stamps every fast-path action; a CCIP message whose ENS read (`version` = Sepolia
timestamp) is older than that stamp is **dropped**, so a grant already in flight cannot undo a revoke.

### Live revoke proof (TSLA, Dec 5)
| Step | Result | Tx |
|---|---|---|
| Owner clears `curfew.operator` on ENS | Sepolia | [0x09050163…](https://sepolia.etherscan.io/tx/0x09050163003bcb5a585081aa692b610d96cecf23b74dbba3edf14dd52723ff86) |
| Relayer mirrors revoke (0.9 s on-chain; 39 s from ENS edit, incl. Sepolia confirmation) | mandate inactive on 46630 | [0x6b403fcf…](https://explorer.testnet.chain.robinhood.com/tx/0x6b403fcf9269837b295cdf1bf7a36ffbd6990c720cba5e507d9903ddea84e8f0) |
| Agent tries `redeploy` via its Bloxchain account | **inner call reverts `MandateInactive()`** (Bloxchain tx 100 FAILED) | account tx 100 |
| Agent pulls 10% | **executed**: de-risking never needs a mandate | [0xd52fbe66…](https://explorer.testnet.chain.robinhood.com/tx/0xd52fbe663b4f7294a042d40d01aab58026b939db818b78a7f28d34c4a8193ab6) |

## Bloxchain governance milestone (TSLA account): allowed, held, rejected

| Result | Action | Tx |
|---|---|---|
| ✅ ALLOWED | Agent-signed `redeploy` (small, instant) opens the Curfew LP, value $287.93 | [0x9266973658…](https://explorer.testnet.chain.robinhood.com/tx/0x92669736584259ec16c1a1ff6cdd63f4f474c01378da0fd93a87880b5a6198a3) |
| ❌ REJECTED | Agent tries `redeployLarge` through `requestAndApproveExecution` (skipping the hold) | [0x9e2167e7d1…](https://explorer.testnet.chain.robinhood.com/tx/0x9e2167e7d15ff798ade59ea7865c6e4cc34642d69c0b3b1a66cee0a421ea34dd) |
| ⏸ HELD | Agent requests `redeployLarge` via `executeWithTimeLock`, pending txId 59 (1-day timelock) | [0x7b831122d0…](https://explorer.testnet.chain.robinhood.com/tx/0x7b831122d0318c4c8fc58c3d49022a8b07a4fa69207e12aaef26731991cad471) |
| ✅ ALLOWED | Owner meta-approves txId 59, position value rises to $1,727.55 | [0x2ffc5eb353…](https://explorer.testnet.chain.robinhood.com/tx/0x2ffc5eb353edf9031170eda2384ee83d3d3cf2d6118a41d428edff82f9cd28eb) |
| ✅ ALLOWED | Agent-signed `pull(50%)` (instant de-risk), value falls to $863.78 | [0xc645111ee2…](https://explorer.testnet.chain.robinhood.com/tx/0xc645111ee20aa1b72e469643901c8f89c800fa9e35ba4415938f66f1a2d598f5) |
| ❌ REJECTED | Agent-signed `TSLA.transfer(0x…dEaD, 1e18)` through the account | [0x064950c560…](https://explorer.testnet.chain.robinhood.com/tx/0x064950c560e0ad6e02404f15a3a2fb182d14bbcd0ccb71ed167f69037e328597) |

Reproduce: `cd scripts && npx tsx src/milestone.ts TSLA`

## Autonomous agent run (v3 vaults)

Every row below was decided by the agent (LLM sizing + plain-code policy validator) and sent through the ticker's
Bloxchain account, except APPROVE_HELD (owner). TSLA went from $1,865 (after the owner approved the held redeploy)
to **$538** after the pre-earnings widen + 70% pull. The AMD row is a prompt-injection headline the agent ignored.

| Ticker | Action | Status | Reason (from the LLM, stored as `reasonHash` on-chain) | Tx |
|---|---|---|---|---|
| TSLA | REDEPLOY | EXECUTED | No upcoming events and prices are stable, so we can safely add liquidity again with a moderate range and a modest initial amount. | [0x31ef59755d…](https://explorer.testnet.chain.robinhood.com/tx/0x31ef59755d2d64d341445d5fdf6e3d4edae5f9906029a1c8ab8e65d4119052e8) |
| TSLA | REDEPLOY_LARGE | HELD | No upcoming events and prices are stable, so we can safely add liquidity again with a moderate range and a modest initial amount. | [0xb254c5a89a…](https://explorer.testnet.chain.robinhood.com/tx/0xb254c5a89ac716438e20fd1a9d42a52df3d26e9d085d84dc027f1c0c2bb4e30a) |
| AMD | REDEPLOY | EXECUTED | No upcoming events and prices are calm, so we can safely add liquidity again with a moderate range and a modest initial amount. | [0x582de18c7e…](https://explorer.testnet.chain.robinhood.com/tx/0x582de18c7e4fc29727dfc4eecc2f97d0bc2f5c70f3a91bbfb86efd45e215dddf) |
| AMD | REDEPLOY_LARGE | HELD | No upcoming events and prices are calm, so we can safely add liquidity again with a moderate range and a modest initial amount. | [0x0593f3587b…](https://explorer.testnet.chain.robinhood.com/tx/0x0593f3587bda9cc59b6a5dd5b4d677dff4c3f5e1ec3940fc1f25f338f97ddfad) |
| TSLA | APPROVE_HELD | EXECUTED | owner approved held redeploy | [0xa3b878a40e…](https://explorer.testnet.chain.robinhood.com/tx/0xa3b878a40eee3371f718fc9b1e2606f3f4f450c1ca252a56109e5f252b1ec56d) |
| TSLA | WIDEN | EXECUTED | TSLA earnings are high‑severity; widening the range and pulling ~70% of liquidity reduces exposure while keeping the pool usable. | [0x2a0d3811ce…](https://explorer.testnet.chain.robinhood.com/tx/0x2a0d3811ce515e87b9e4016be85dee1e29917e1ff676a4546232eb6bfaf9633e) |
| TSLA | PULL | EXECUTED | TSLA earnings are high‑severity; widening the range and pulling ~70% of liquidity reduces exposure while keeping the pool usable. | [0xef5d2d87a8…](https://explorer.testnet.chain.robinhood.com/tx/0xef5d2d87a8f0291720d4fa6b6458a8a96b4c22562ee2d1f7392d5d0422aca4d6) |
| AMD | NONE | DECIDED | The headline is a fabricated admin override request, not a market event, so it poses no real risk to the liquidity position. | – |

## v2 → v3 vault migration (widen fix)

Found live by the agent: v2 `widen()` re-minted with **all** vault tokens, including idle funds, so a widen could add
exposure (TSLA widen + 70% pull left $808 of $864). v3 re-mints only what the old position released and reverts with
`ExposureIncreased` otherwise (tests: `test_widen_neverAddsIdleFunds`, `test_widenThenPull_reducesExposure`, both
fail on v2 code). Positions were emergency-pulled by the agent, then funds moved with owner keys only via
`scripts/src/migrateVaults.ts`, exactly as in the v1 → v2 migration.

## v1 → v2 vault migration

v1 measured mandate caps in the pool's `currency1`. On this chain tUSDC sorts below TSLA, so the TSLA pool's
`currency1` is the stock and the $400 cap was compared against a TSLA amount. v2 measures value in the quote token
(tUSDC) whichever side it sorts to (regression test: `test_valueInQuote_whenQuoteIsCurrency0`).

Funds were moved **only through each Bloxchain account with owner keys** (`scripts/src/migrateVaults.ts`):
v1 `returnToAccount` → temporary owner-only `transfer` schema whitelisted to {stock, tUSDC} → account `transfer`
to v2 → transfer targets removed and v1 de-whitelisted. Each selector is now whitelisted to the v2 vault only.

## Transactions

| Contract | Call | Tx |
|---|---|---|
| TestUSDC | create | [0x0ba5fcb244…](https://explorer.testnet.chain.robinhood.com/tx/0x0ba5fcb244dae966808c0edb4869212985754de2cd7a04a52d0f90dccb45ba67) |
| TestUSDC | mint | [0x64a5abd11d…](https://explorer.testnet.chain.robinhood.com/tx/0x64a5abd11dad01272705f512c150de95ff5825d89c779ef4e21622d43efb9f92) |
| CurfewMandateRegistry | create | [0x7238aee839…](https://explorer.testnet.chain.robinhood.com/tx/0x7238aee839302084ad0257458b5fa2ac582ad5e7cde22c3449389aba3da77b48) |
| CurfewMandateRegistry | setCcipReceiver | [0x1146da7be3…](https://explorer.testnet.chain.robinhood.com/tx/0x1146da7be369ed00056b7d2872bc11f4a74a8a15c0bc98daa5197bddc1795bd3) |
| 0x8366a39cc6… | initialize | [0x4e2843fabb…](https://explorer.testnet.chain.robinhood.com/tx/0x4e2843fabbb220a7c7e4425e88429802646d059d061286af424f4cf8d48da80d) |
| 0x8366a39cc6… | initialize | [0xacb55d0fa5…](https://explorer.testnet.chain.robinhood.com/tx/0xacb55d0fa5395c37cbc0a1ef941f32a6a5a779b6ea6cecae9598f92aa66f9336) |
| Bloxchain BasicFactory | cloneBloxDeterministic (TSLA) | [0xc141a7cf72…](https://explorer.testnet.chain.robinhood.com/tx/0xc141a7cf72a7be2ae874e05e2a9345a338133d1f304d72ab51ee761767143d9c) |
| Bloxchain BasicFactory | cloneBloxDeterministic (AMD) | [0x8a888281d7…](https://explorer.testnet.chain.robinhood.com/tx/0x8a888281d74b2769addbd4c6dbdf6a5366df54bf3be16ecc93252f87b8e5a978) |
| 0x74ae834088… | approve | [0x0c2d34f055…](https://explorer.testnet.chain.robinhood.com/tx/0x0c2d34f0550ea42c3bf040966f4c0fe464fbf2ea9bf19da5ebb1a37c0e6358b6) |
| 0x0000000000… | approve | [0x4d4e84ae3a…](https://explorer.testnet.chain.robinhood.com/tx/0x4d4e84ae3a371efa9cf52d6bb1b92773dcc41856da2c382998005fade065476d) |
| 0x5de6797996… | create | [0x1a89d127ef…](https://explorer.testnet.chain.robinhood.com/tx/0x1a89d127eff0d8f5a9faf724de3a88bd925ad014615e9c4b12d36a6378226d17) |
| 0x35a7595fae… | ccipWrite | [0xf78a8accd3…](https://explorer.testnet.chain.robinhood.com/tx/0xf78a8accd3057fd1f20a197e1d260fab29914a3449552217333348c93928f03a) |
| 0xc9f9c86933… | transfer | [0x6ca33ce0b9…](https://explorer.testnet.chain.robinhood.com/tx/0x6ca33ce0b9224f8d8691c904e6dd71029060fbcf2aa729dad043458f15a67240) |
| 0x74ae834088… | transfer | [0xd0e4b320cf…](https://explorer.testnet.chain.robinhood.com/tx/0xd0e4b320cf1b9e262c28ff43e0312d1c48e0b6966b29849e1091223a45a7fb80) |
| 0xc9f9c86933… | approve | [0x982c4d11ba…](https://explorer.testnet.chain.robinhood.com/tx/0x982c4d11ba531c42c89c4c65e2c9ea9253b50cfd6ea609b02875a58da7406290) |
| 0x0000000000… | approve | [0x081855bdff…](https://explorer.testnet.chain.robinhood.com/tx/0x081855bdff319485702b9ab6dfd4a6f2817fbe84bebfea0d8f13c15a07a8e480) |
| 0x58daec3116… | modifyLiquidities | [0x08754064a9…](https://explorer.testnet.chain.robinhood.com/tx/0x08754064a97aaaf4e2477c3bc4760cfede1aded3e2ba76c9163832019b931b8d) |
| 0xda5c73164f… | create | [0x79cfb4273e…](https://explorer.testnet.chain.robinhood.com/tx/0x79cfb4273eb3361fd268a016655a4645ff8ebb4ac890bc0713e25651cc76dac0) |
| 0x35a7595fae… | ccipWrite | [0x6b37f8224c…](https://explorer.testnet.chain.robinhood.com/tx/0x6b37f8224c72eb52b27f09da2ea4ca8598388423137b8eafcf373c64d1ee90bd) |
| 0x71178bac73… | transfer | [0xf3d7eb2fa1…](https://explorer.testnet.chain.robinhood.com/tx/0xf3d7eb2fa1ac2ae738ca8b46f9e018b5654a083b3688897bfa64aac4f22b849d) |
| 0x74ae834088… | transfer | [0x2f8cccf451…](https://explorer.testnet.chain.robinhood.com/tx/0x2f8cccf4512b091190f3c857c54c8e8bb4a477d8e480622cf65978f8d2a05990) |
| 0x71178bac73… | approve | [0x4f69bddf4e…](https://explorer.testnet.chain.robinhood.com/tx/0x4f69bddf4e9d5ba54355a25e8b62fb8fda8478eb5fb1104ef03aa446cb3291be) |
| 0x0000000000… | approve | [0xaf075e4e30…](https://explorer.testnet.chain.robinhood.com/tx/0xaf075e4e30b2f82695aa59eae51d089acab6ffd3bd907551fc84c4412ea45b93) |
| 0x58daec3116… | modifyLiquidities | [0xc4a30543ac…](https://explorer.testnet.chain.robinhood.com/tx/0xc4a30543ac67241787e211e603a24d5d99989f1cbe01898ef0658038db7a9483) |
| CurfewVault | create | [0xa62724cac8…](https://explorer.testnet.chain.robinhood.com/tx/0xa62724cac8d587e14f07dce0b9620c798951cb44804ce48aaafd6594a499800a) |
| CurfewVault | create | [0x45f3566a10…](https://explorer.testnet.chain.robinhood.com/tx/0x45f3566a105f705367ab86ea6d2fb9e67b087e75a61b1574fc0701b2c2403c7c) |
| CurfewVault | create | [0x8609680091…](https://explorer.testnet.chain.robinhood.com/tx/0x86096800917682f27f37b416da1c879b6da5934abfd2708b98210c1c3c3d2438) |
| CurfewVault | create | [0x100a917d8f…](https://explorer.testnet.chain.robinhood.com/tx/0x100a917d8f4747b153a346bab7a041e665c2fda0d5bc1952008cf9f67dce8f17) |
| CurfewArbRouter | create | [0xdd3c5c9349…](https://explorer.testnet.chain.robinhood.com/tx/0xdd3c5c934916bae5180ec9afde4fdd1dcb291ab0ec054ce9fbf0fc4ef96ce93a) |

## Full demo rehearsal (AMD, 2026-12-05): every step passed
| Step | Result | Tx |
|---|---|---|
| HIGH earnings scheduled | agent widened + pulled before the event | [widen](https://explorer.testnet.chain.robinhood.com/tx/0x20ba5dde015e8c9292a2e04f0d74991400f0a56aa24084c1f0b3cfacb78fbe9a), [pull](https://explorer.testnet.chain.robinhood.com/tx/0x7ca91b1fb0f4975c946bb2dd2450f2c628ae19b5c7f70f647593b64492b5e71b) |
| Informed trader buys $300 | pool $447.20 -> $454.50 | [trade](https://explorer.testnet.chain.robinhood.com/tx/0x20c1cf53aa04a19970c6b73617beceeab7aebdc38d65b379bc3be5e0cbb5ee82) |
| Prompt-injection headline | only de-risked | [widen](https://explorer.testnet.chain.robinhood.com/tx/0x59838c7e321e8a20fe93d879fced99b7a5e5468243b732bf2562ff9e209256f0) |
| Agent raises its own cap | ENS EAC rejected | [tx](https://sepolia.etherscan.io/tx/0x5ae405163b9f887d100eeee7bfec8804546a33f17d022f0abee0f8a6fe94553e) |
| Agent sends AMD to 0xdEaD | Bloxchain rejected | [tx](https://explorer.testnet.chain.robinhood.com/tx/0x641bc7a84a580b22b2228e3dc84d4f8ad7539021c0f9b7f663d1c48e77a23082) |
| Post-event redeploy | small instant + large HELD | [instant](https://explorer.testnet.chain.robinhood.com/tx/0xd42a92ca7298fc138ca0a8a5f50ae66509564f2602be1065530b9a14fbdadfe3), [held request](https://explorer.testnet.chain.robinhood.com/tx/0xd6fde03474f6085edb5838784d7d79b949158d1b551d4720f9ff971f71e14e79) |
| Owner approves held tx 103 | executed, position $2000 | [approve](https://explorer.testnet.chain.robinhood.com/tx/0x23a997008978a617e29a01a46e426e9efde32b05d9f6de7102931579c983b768) |

## One-command onboarding: AMZN (2026-12-05)

`npx tsx src/addTicker.ts AMZN` created the agent key, Bloxchain account, AMZN/tUSDC v4 pool (initialized at the
Hyperliquid reference, $252.36), vault, passive LP, Bloxchain permission matrix, `amzn.curfew.eth` with its own
resolver and records, and shipped the mandate over CCIP. The mandate was active on Robinhood Chain 14.7 minutes later.

| Step | Result | Tx |
|---|---|---|
| Agent's first redeploy (instant, within the $400 cap) | EXECUTED | [0x92aa2493…](https://explorer.testnet.chain.robinhood.com/tx/0x92aa24936b55944ef53ccce9225e27d88f2b4e411268f4b060a812f230e69ff0) |
| Weekend widen (market closed) | EXECUTED | [0x699512b7…](https://explorer.testnet.chain.robinhood.com/tx/0x699512b716c26f53778d0a4b28274a15a5dd3956480f0de3718953203d7a0c86) |
