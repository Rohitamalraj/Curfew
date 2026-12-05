# Builder Feedback

## Uniswap v4
- Local testing: `PosmTestSetup` deploys PositionManager via `vm.getCode`, so consumers must force-compile `PositionManager`/`PositionDescriptor` with via-IR and pin OpenZeppelin to v4-core's copy (latest OZ needs solc ^0.8.31). Not documented.
- Token sort order is easy to forget: our first vault measured caps in `currency1`, which for TSLA/tUSDC on Robinhood testnet is the stock (tUSDC sorts lower). A "quote currency" note in the v4-periphery docs would help.
- Because ranges are immutable, "widen" = burn + mint. Easy trap: re-minting with the contract's whole balance instead of the amounts the burn released silently adds exposure. A periphery example of a safe re-range would help.
- Position ranges are immutable: "widen" means BURN_POSITION + MINT_POSITION, with a new tokenId each time.

## Bloxchain
What worked well
- `BasicFactory.cloneBloxDeterministic` + `basicFactorySendGasLimit(network)` worked first time on Robinhood testnet (~16.2M gas per account).
- The guard-controller sanity scripts (`scripts/sanity-sdk/guard-controller`) were the best documentation: the ERC20 mint 3-step flow mapped 1:1 onto our held `redeployLarge`.
- Registering a schema **without** `SIGN_META_REQUEST_AND_APPROVE` is a strong guarantee: our `redeployLarge` can never be made instant by a later role mistake. We show this rejection on-chain.
- `waitForTransactionAndAssertInner` is essential: the outer tx succeeds while the inner execution can be FAILED; the decoded inner revert (with raw data) let us find our own vault bug in minutes.

Friction
- `BasicAccount.MIN_TIME_LOCK_PERIOD` is 1 day. Fine for production, but not obvious until `InvalidTimeLockPeriod`. A note in getting-started would help hackathon builders (meta-approve is the way to show "held, then approved" quickly).
- Permissions must be granted on **both** the execution selector and the handler selector (`requestAndApproveExecution`, `executeWithTimeLock`, `approveTimeLockExecutionWithMetaTx`). This is only discoverable from the sanity tests.
- `BROADCASTER_ROLE` already holds the handler grants, so including them in a role batch reverts the **whole batch** with `ResourceAlreadyExists`. An "add if missing" mode, or a read helper listing a role's grants, would remove a lot of retry logic.
- Gas for `guardConfigBatchRequestAndApprove`: registering 6 schemas used ~3M gas and ran out at a 3M limit with an undecodable revert. Documenting typical gas per action would help.
- `encodeAddFunctionToRole`'s `handlerForSelectors` semantics (self vs handler) need a sentence in the API reference.

## ENSv2 (Sepolia)
- **What worked well:** commit-reveal registration, `VerifiableFactory` proxies for both the subregistry and resolvers,
  and `grantSetterRoles` for per-key EAC were all straightforward once the signatures were known. Being able to say
  "this key may write only `curfew.status` and `curfew.report`" is exactly what agent identities need.
- **Gotcha: EAC setter grants are per resolver instance, not per name.** A shared resolver would let one agent write
  another agent's status. We deploy one PermissionedResolver per fleet member. A per-name scope (or a factory helper
  "resolver per subname") would make fleets much simpler.
- **Gotcha:** resolver setters take the DNS-encoded name (`packetToBytes`), not the namehash, and there are no plain
  getters; reading on-chain (our CCIP beacon) goes through `resolve(dnsName, abi.encodeCall(text/data, ...))`.
- **Docs:** the Sepolia deployments table and `/web/ensv2-readiness` list different test USDC addresses; only one is
  accepted by the rent oracle (`isPaymentToken`). Some page snippets still use mainnet clients.
- **Expiry can only increase**, so revocation has to be a record (we clear `curfew.operator`), not a shorter expiry.
  An explicit "suspend" role/flag on a name would be a cleaner primitive for agent licenses.

## Chainlink CCIP (Sepolia -> Robinhood Chain Testnet)
- Lane works; ~0.057 LINK per message, ~20 min to Robinhood Chain (Sepolia finality).
- The CCIP directory pages for these chains returned 404; addresses came from the docs repo JSON.
- Design lesson worth sharing: with a slow trusted path and a fast revoke path, an **in-flight grant can land after a
  revoke and undo it**. Our receiver stamps fast-path actions and drops CCIP messages read from the source before that
  stamp. This happened live in our demo (the stale TSLA grant was dropped).
