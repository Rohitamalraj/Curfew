# Deployments: Robinhood Chain Testnet (46630)

| Contract | Address |
|---|---|
| TestUSDC | [0x74AE834088eB19b5325323a6468B775Fe7735DB0](https://explorer.testnet.chain.robinhood.com/address/0x74AE834088eB19b5325323a6468B775Fe7735DB0) |
| CurfewMandateRegistry | [0x35A7595fAe153747fC5AB1193F7Ed30d9E5AB143](https://explorer.testnet.chain.robinhood.com/address/0x35A7595fAe153747fC5AB1193F7Ed30d9E5AB143) |
| Bloxchain account TSLA | [0x8438901568EB1b10c933665e35B5eB3Facd1bbD7](https://explorer.testnet.chain.robinhood.com/address/0x8438901568EB1b10c933665e35B5eB3Facd1bbD7) |
| Bloxchain account AMD | [0xaBC80B11019B4D2d3fc968A8D7a4b631913780A7](https://explorer.testnet.chain.robinhood.com/address/0xaBC80B11019B4D2d3fc968A8D7a4b631913780A7) |
| CurfewVault TSLA | [0x5de67979966d239a78C9A8C8aD82AFb6656a0c5A](https://explorer.testnet.chain.robinhood.com/address/0x5de67979966d239a78C9A8C8aD82AFb6656a0c5A) |
| CurfewVault AMD | [0xDa5C73164F8ee880368e018108060601cE282432](https://explorer.testnet.chain.robinhood.com/address/0xDa5C73164F8ee880368e018108060601cE282432) |
| Passive LP (control) | PositionManager tokenId 1103258 (TSLA), 1103259 (AMD); owner-held, ±600 ticks |

Pools: Uniswap v4, fee 0.30%, tick spacing 60, no hook; initialized at the Hyperliquid xyz mid at deploy time.

Bootstrap note: the owner key is temporarily the registry's CCIP receiver until CurfewCCIPReceiver is deployed.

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
