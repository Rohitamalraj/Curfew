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
